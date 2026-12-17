// Supabase Edge Function: request-nudges — تذكيرات الطلبات (بتتنادى من تريجرز قاعدة البيانات والكرون بسر الكرون)
// tutor_request_nudge: المعلمة فكّرت الإشراف بطلب مستني → إشعار للمشرفين
// tutor_nudge: الإشراف فكّر المعلمة بحاجة → إشعار للمعلمة
// tutor_thanks: ولي أمر شكر المعلم من البوابة → إشعار للمعلم
// tomorrow_empty: كرون 9 بالليل — تذكير المعلمين يسجلوا حصص بكرة
// stale_requests: ملخص يومي بالطلبات اللي مستنية أكتر من 3 أيام → إشعار للمشرفين
import { createClient } from 'npm:@supabase/supabase-js@2';
import { sendWebPush } from './webpush.js';

const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json' } });
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } });
const KIND: Record<string, string> = { reschedule: 'تأجيل / تغيير معاد', cancel: 'إلغاء حصة', absent: 'الطالب ماحضرش', extend: 'الحصة اتمدت', remove_student: 'إيقاف طالب', other: 'طلب', payment_info: 'تغيير رقم التحويل', add_session: 'حصة إضافية', swap_student: 'حضر أخ/أخت بداله', new_student: 'حصة مع طالب جديد' };
// صيغة الكلام عن المعلم/ة: tutors.gender، ولو فاضي نخمّن من الاسم (زي isMaleTutor في اللوحة)
const MALE_RE = /^(محمود|البيومي|عبد ?الرحمن|أحمد|احمد|محمد|مصطفى|مصطفي|عمر|علي|حسن|حسين|إبراهيم|ابراهيم|خالد|يوسف|كريم|طارق|هشام|عمرو|مستر)/;
const bareName = (n: string) => String(n || '').replace(/\(.*?\)/g, '').replace(/^\s*(أ\.|أ\/|ا\.|أستاذة?|استاذة?|مس|مستر)\s*/, '').trim();
const isMale = (t: any) => t?.gender ? t.gender === 'm' : /^\s*مستر/.test(t?.name || '') || MALE_RE.test(bareName(t?.name));
const tg = (t: any, f: string, m: string) => (isMale(t) ? m : f);

async function push(subs: any[], payload: object, vapid: any) {
  const r = await Promise.all((subs || []).map(async (s) => {
    try {
      const x = await sendWebPush({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), vapid, { ttl: 3600, urgency: 'high' });
      if (x.status === 404 || x.status === 410) await admin.from('push_subscriptions').delete().eq('id', s.id);
      else if (x.ok) await admin.from('push_subscriptions').update({ last_ok_at: new Date().toISOString() }).eq('id', s.id);
      return x.ok;
    } catch { return false; }
  }));
  return r.filter(Boolean).length;
}
// cat: requests | relay | joined | storage — كل مشرف يقدر يقفل نوع من الإعدادات (notify_prefs[cat] = false)
async function supSubs(cat?: string) {
  const { data: sups } = await admin.from('supervisors').select('id,notify_prefs').eq('active', true);
  const ids = (sups || []).filter((x: any) => !cat || (x.notify_prefs || {})[cat] !== false).map((x: any) => x.id);
  if (!ids.length) return [];
  const { data } = await admin.from('push_subscriptions').select('*').in('user_id', ids);
  return data || [];
}
const daysAgo = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / 864e5);

Deno.serve(async (req) => {
  try {
    const { data: rows } = await admin.from('app_secrets').select('key,value');
    const S = Object.fromEntries((rows || []).map((r: any) => [r.key, r.value]));
    if (!S.cron_secret || req.headers.get('x-cron-secret') !== S.cron_secret) return json({ error: 'forbidden' }, 403);
    const vapid = { publicKey: S.vapid_public, privateKey: S.vapid_private, subject: S.vapid_subject };
    const body = await req.json().catch(() => ({}));

    if (body.action === 'tutor_request_nudge') {
      const { data: r } = await admin.from('tutor_requests').select('*, tutors(name,gender), students(name)').eq('id', body.id).maybeSingle();
      if (!r || r.status !== 'pending') return json({ sent: 0 });
      const d = daysAgo(r.created_at);
      return json({ sent: await push(await supSubs('requests'), {
        title: `🔔 ${r.tutors?.name || 'معلمة'} ${tg(r.tutors, 'بتفكّرك', 'بيفكّرك')} بطلب`,
        body: `${KIND[r.kind] || 'طلب'} — ${r.students?.name || (r.kind === 'new_student' ? r.old_value || '' : r.new_value || '')}\nمستني ${d ? 'من ' + d + ' يوم' : 'من النهارده'}. افتح الطلب وردّ عليه.`,
        tag: 'req-n-' + r.id, url: './?req=1', requireInteraction: true }, vapid) });
    }

    if (body.action === 'tutor_nudge') {
      const { data: n } = await admin.from('tutor_nudges').select('*, tutors(name,user_id)').eq('id', body.id).maybeSingle();
      if (!n?.tutors?.user_id) return json({ sent: 0 });
      const { data: subs } = await admin.from('push_subscriptions').select('*').eq('user_id', n.tutors.user_id);
      return json({ sent: await push(subs || [], { title: '🔔 تذكير من الإشراف', body: String(n.message).slice(0, 300), tag: 'nudge-' + n.id, url: './', requireInteraction: true }, vapid) });
    }

    if (body.action === 'tutor_thanks') { // 💐 ولي أمر شكر المعلم على حصة — الاسم الأول للطالب بس
      const { data: r } = await admin.from('report_thanks').select('session_id, tutors(user_id,gender), sessions(subject, scheduled_at, students(name))').eq('session_id', body.id).maybeSingle();
      const uid = (r as any)?.tutors?.user_id; if (!uid) return json({ sent: 0 });
      const s: any = (r as any).sessions || {}, stu = String(s.students?.name || '').split(' ')[0];
      const day = s.scheduled_at ? new Date(s.scheduled_at).toLocaleDateString('ar-EG', { weekday: 'long', timeZone: 'Africa/Cairo' }) : '';
      const { data: subs } = await admin.from('push_subscriptions').select('*').eq('user_id', uid);
      return json({ sent: await push(subs || [], { title: '💐 وصلك شكر من ولي أمر', body: `ولي أمر ${stu} بيشكرك على حصة ${s.subject || ''}${day ? ' يوم ' + day : ''} 🌷`, tag: 'thx-' + body.id, url: './', requireInteraction: false }, vapid) });
    }

    if (body.action === 'tomorrow_empty') { // 9 بالليل: بكرة فاضي بس الأسبوع اللي فات كان فيه حصص → "سجّلي حصص بكرة"
      const { data: ts } = await admin.rpc('tutors_tomorrow_empty');
      let sent = 0;
      for (const t of (ts || []) as any[]) {
        const m = t.gender === 'm';
        const { data: subs } = await admin.from('push_subscriptions').select('*').eq('user_id', t.user_id);
        if (!subs?.length) continue;
        sent += await push(subs, { title: '📌 حصص بكرة', body: `جدولك بكرة لسه فاضي، والأسبوع اللي فات كان عندك ${t.last_week} ${t.last_week === 1 ? 'حصة' : 'حصص'} في نفس اليوم.\n${m ? 'سجّل حصصك' : 'سجّلي حصصك'} من البوابة عشان التذكيرات توصل للطلاب في معادها 🌷`, tag: 'tmr-empty', url: './', requireInteraction: false }, vapid);
      }
      return json({ tutors: (ts || []).length, sent });
    }

    if (body.action === 'tutor_nudge_reply') {
      const { data: n } = await admin.from('tutor_nudges').select('*, tutors(name,gender)').eq('id', body.id).maybeSingle();
      if (!n?.reply) return json({ sent: 0 });
      return json({ sent: await push(await supSubs('requests'), {
        title: `💬 ${n.tutors?.name || 'المعلمة'} ${tg(n.tutors, 'ردّت', 'ردّ')} على تذكيرك`,
        body: `${String(n.reply).slice(0, 250)}\n— على: ${String(n.message).slice(0, 80)}`,
        tag: 'nudge-r-' + n.id, url: n.request_id ? './?req=1' : './', requireInteraction: true }, vapid) });
    }

    if (body.action === 'tutor_joined') {
      const { data: t } = await admin.from('tutors').select('name,gender,user_id').eq('id', body.id).maybeSingle();
      if (!t?.user_id) return json({ sent: 0 });
      const m = isMale(t);
      const { count } = await admin.from('tutors').select('id', { count: 'exact', head: true }).not('user_id', 'is', null);
      return json({ sent: await push(await supSubs('joined'), {
        title: `🎉 ${t.name} ${m ? 'دخل' : 'دخلت'} بوابة المعلمين`,
        body: `${m ? 'حسابه اتربط بملفه' : 'حسابها اتربط بملفها'} — بقى عندنا ${count || 0} على البوابة.\nلو ${m ? 'محتاج' : 'محتاجة'} مساعدة في أول يوم ${m ? 'كلّمه' : 'كلّمها'} على الجروب.`,
        tag: 'joined-' + body.id, url: './', requireInteraction: false }, vapid) });
    }

    if (body.action === 'storage_check') { // فحص المساحة: إنذار للمشرفين من 60%
      const { data: u, error } = await admin.rpc('db_usage');
      if (error || !u) return json({ error: error?.message || 'no data' }, 500);
      const dbP = u.db_mb / u.db_limit_mb, fP = u.files_mb / u.files_limit_mb, p = Math.max(dbP, fP);
      if (p < 0.6 && !body.force) return json({ ok: true, ...u });
      const lvl = p >= 0.85 ? '🚨' : p >= 0.75 ? '⚠️' : '📦';
      return json({ ...u, sent: await push(await supSubs('storage'), {
        title: `${lvl} مساحة قاعدة البيانات ${Math.round(p * 100)}%`,
        body: `القاعدة: ${u.db_mb} من ${u.db_limit_mb} MB · الملفات: ${u.files_mb} من ${u.files_limit_mb} MB\nأكبر جدول: ${u.top?.[0]?.t} (${u.top?.[0]?.mb} MB) — ابعت لصقّور/Claude يشوف ينضّف إيه قبل ما تتملي.`,
        tag: 'storage', url: './', requireInteraction: p >= 0.75 }, vapid) });
    }

    if (body.action === 'relay_new') { // المعلم رفع ملف / بعت حاجة للأسرة من البوابة
      const { data: r } = await admin.from('relay_tasks').select('*, tutors(name,gender), students(name)').eq('id', body.id).maybeSingle();
      if (!r) return json({ sent: 0 });
      return json({ sent: await push(await supSubs('relay'), {
        title: `📎 ${r.tutors?.name || 'المعلم'} ${tg(r.tutors, 'بعتت', 'بعت')} ${r.category === 'material' ? 'ملف' : 'رسالة'} لولي أمر ${r.students?.name || ''}`,
        body: `${String(r.description || '').slice(0, 160)}\nمن مركز الترحيل دوس "📲 توصيل".`, tag: 'relay-' + r.id, url: './', requireInteraction: false }, vapid) });
    }

    if (body.action === 'level_alert') { // تقريرين ورا بعض "محتاج متابعة" لنفس الطالب
      const { data: r } = await admin.from('session_reports').select('focus, sessions(subject, students(name), tutors(name,gender))').eq('id', body.id).maybeSingle();
      const se: any = (r as any)?.sessions; if (!se) return json({ sent: 0 });
      return json({ sent: await push(await supSubs('followup'), {
        title: `⚠️ ${se.students?.name || 'طالب'} محتاج متابعة — حصتين ورا بعض`,
        body: `${se.subject || ''} مع ${se.tutors?.name || 'المعلم'}${r?.focus ? ' — ' + String(r.focus).slice(0, 120) : ''}\nكلّم ${tg(se.tutors, 'المعلمة', 'المعلم')} وطمّن ولي الأمر بخطة.`,
        tag: 'lvl-' + body.id, url: './', requireInteraction: false }, vapid) });
    }

    if (body.action === 'stale_requests') {
      const { data: rs } = await admin.from('tutor_requests').select('id,created_at,tutors(name)').eq('status', 'pending').lt('created_at', new Date(Date.now() - 3 * 864e5).toISOString()).order('created_at');
      if (!rs?.length) return json({ sent: 0, stale: 0 });
      const byT: Record<string, number> = {};
      rs.forEach((r: any) => { const k = r.tutors?.name || 'معلمة'; byT[k] = (byT[k] || 0) + 1; });
      return json({ stale: rs.length, sent: await push(await supSubs('requests'), {
        title: `⏰ ${rs.length} ${rs.length === 1 ? 'طلب' : 'طلبات'} من المعلمات مستنية أكتر من 3 أيام`,
        body: `${Object.entries(byT).map(([k, v]) => `${k} (${v})`).join('، ')}\nأقدمهم من ${daysAgo(rs[0].created_at)} يوم — ردّ عليهم أو اسأل المعلمة.`,
        tag: 'stale-req', url: './?req=1', requireInteraction: false }, vapid) });
    }
    return json({ error: 'unknown action' }, 400);
  } catch (e) { return json({ error: String((e as any)?.message || e).slice(0, 300) }, 500); }
});
