// Supabase Edge Function: saqqour-ai — صقّور الذكي
// المشرفة بتكتب بالعامية ("بكرة حمدة علوم مع سمر 4"، "كله تمام ما عدا خولة اتلغت")
// → Gemini بيحوّل الكلام لعمليات مقترحة على الحصص → التطبيق بيعرضها كارت تأكيد → المشرفة تأكد → التطبيق ينفّذ.
// الفانكشن دي ما بتكتبش أي حاجة في الحصص — بتقترح بس. التنفيذ من التطبيق بصلاحيات المشرفة نفسها.
import { admin, CORS, loadConfig, checkCaller, aiCred, gHeaders, saveModel } from './env.ts';
import { AR_DAYS, CANCEL_REASONS, SCHEMA } from './schema.ts';
import { systemPrompt, ADMIN_RULES } from './prompt.ts'; // الصلاحيات والمفاتيح في ملف صغير لوحده

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const TZ = 'Africa/Cairo';

// ---------- وقت القاهرة ----------
function cairoParts(d: Date) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'long' })
    .formatToParts(d).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour === '24' ? '00' : p.hour}:${p.minute}`, weekday: p.weekday };
}
function cairoOffset(date: string) { // "+02:00" أو "+03:00" (التوقيت الصيفي)
  const probe = new Date(`${date}T12:00:00Z`);
  const s = new Intl.DateTimeFormat('en-US', { timeZone: TZ, timeZoneName: 'shortOffset' }).formatToParts(probe).find(x => x.type === 'timeZoneName')?.value || 'GMT+2';
  const m = s.match(/GMT([+-])(\d+)(?::(\d+))?/); if (!m) return '+02:00';
  return `${m[1]}${m[2].padStart(2, '0')}:${(m[3] || '00').padStart(2, '0')}`;
}
const toIso = (date: string, time: string) => new Date(`${date}T${time.length === 5 ? time : time.padStart(5, '0')}:00${cairoOffset(date)}`).toISOString();
// موديلات Flash المتاحة على المفتاح ده (الأحدث الأول) — عشان لو جوجل وقفت موديل ما نقعش
let _models: string[] | null = null;
async function flashModels(key: string) {
  if (_models) return _models;
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: gHeaders(key) });
    const j = await r.json();
    const ver = (n: string) => Number((n.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || 0);
    _models = (j.models || []).filter((m: any) => (m.supportedGenerationMethods || []).includes('generateContent'))
      .map((m: any) => String(m.name).replace(/^models\//, ''))
      .filter((n: string) => /^gemini-[\d.]+-flash(-lite)?(-\d+)?$/.test(n))
      .sort((a: string, b: string) => (/-lite/.test(a) ? 1 : 0) - (/-lite/.test(b) ? 1 : 0) || ver(b) - ver(a)); // الـ lite في الآخر كاحتياطي أسرع
  } catch { _models = []; }
  return _models!;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const S = await loadConfig();
    const denied = await checkCaller(req, S); // مشرف مفعّل بس (أو تجربة من السيرفر)
    if (denied) return json({ error: denied.error }, denied.status);

    const body = await req.json().catch(() => ({}));
    const isAdmin = (req as any)._role === 'admin';
    // 📎 مرفقات (صورة إيصال / PDF / سكرين) — للإدارة بس، 3 ملفات بحد أقصى ~5MB للواحد
    const files = isAdmin && Array.isArray(body.files) ? body.files.filter((f: any) => f && /^(image\/(png|jpe?g|webp|heic|heif)|application\/pdf)$/.test(String(f.mime || '')) && typeof f.data === 'string' && f.data.length < 7_000_000).slice(0, 3) : [];
    const text = (String(body.text || '').trim() || (files.length ? 'شوف المرفق ده وقولّي أسجّل إيه' : '')).slice(0, 14000);
    if (!text) return json({ error: 'اكتب حاجة الأول' }, 400);
    const history: { role: string; text: string }[] = Array.isArray(body.history) ? body.history.slice(-6) : [];

    const gk = aiCred(S);
    if (!gk) return json({ error: 'إعداد Gemini ناقص' }, 500);

    // ---------- البيانات اللي صقّور بيشتغل عليها ----------
    const now = new Date(), nowC = cairoParts(now);
    const from = new Date(now.getTime() - 4 * 864e5), to = new Date(now.getTime() + 9 * 864e5);
    const [{ data: families }, { data: students }, { data: tutors }, { data: plans }, { data: recent }, { data: win }] = await Promise.all([
      admin.from('families').select('id,name,currency,country'),
      admin.from('students').select('id,name,family_id,grade_level,default_price'),
      admin.from('tutors').select('id,name,default_rate_egp,subject_label'),
      admin.from('student_subjects').select('student_id,tutor_id,subject,tutor_rate_egp,rate_confirmed'),
      admin.from('sessions').select('student_id,tutor_id,subject,tutor_cost_egp,student_price,kind,scheduled_at,status,family_block,duration_minutes,actual_minutes')
        .in('status', ['done', 'scheduled']).gte('scheduled_at', new Date(now.getTime() - 45 * 864e5).toISOString()).order('scheduled_at', { ascending: false }).limit(3000),
      admin.from('sessions').select('id,student_id,tutor_id,subject,scheduled_at,duration_minutes,actual_minutes,status,kind,family_block,created_by,notes,tutor_cost_egp,created_at,group_name')
        .gte('scheduled_at', from.toISOString()).lt('scheduled_at', to.toISOString()).neq('status', 'cancelled_by_academy').order('scheduled_at'),
    ]);
    const { data: lastWeek } = await admin.from('sessions').select('student_id,tutor_id,subject,scheduled_at,duration_minutes,actual_minutes,status,family_block,group_name')
      .gte('scheduled_at', new Date(now.getTime() - 11 * 864e5).toISOString()).lt('scheduled_at', from.toISOString()).in('status', ['done', 'scheduled', 'cancelled_by_student', 'cancelled_by_tutor']).order('scheduled_at').limit(800);
    const { data: groupsRaw } = await admin.from('sessions').select('student_id,tutor_id,group_name,group_rate_egp,scheduled_at').not('group_key', 'is', null)
      .gte('scheduled_at', new Date(now.getTime() - 400 * 864e5).toISOString()).neq('status', 'cancelled_by_academy').limit(2000);
    const winIds = (win || []).map((s: any) => s.id);
    const repSet = new Set<string>(), repNo = new Set<string>();
    for (let i = 0; i < winIds.length; i += 300) { const { data: rr } = await admin.from('session_reports').select('session_id,attended').in('session_id', winIds.slice(i, i + 300)); (rr || []).forEach((x: any) => { if (x.attended !== false) repSet.add(x.session_id); else repNo.add(x.session_id); }); }
    const famBy = new Map((families || []).map(f => [f.id, f]));
    // المادة بقت في خانة لوحدها — نرجّعها جنب الاسم جوه صقور بس عشان يفرّق بين الأسامي المتكررة (إيمان عربي / إيمان علوم)
    (tutors || []).forEach((t: any) => { if (t.subject_label) t.name = `${t.name} (${t.subject_label})`; });
    const { data: sups } = await admin.from('supervisors').select('id,name');
    const supName = (id: string | null, notes?: string | null) => (id && (sups || []).find((x: any) => x.id === id)?.name) || (/صقّور/.test(notes || '') ? 'صقّور' : 'محمد عمر (الإدارة)');
    const activeStu = new Set((recent || []).map(r => r.student_id)), activeTut = new Set((recent || []).map(r => r.tutor_id));
    (win || []).forEach(s => { activeStu.add(s.student_id); activeTut.add(s.tutor_id); });
    (plans || []).forEach(p => { activeStu.add(p.student_id); if (p.tutor_id) activeTut.add(p.tutor_id); });

    // أكواد قصيرة بدل الـ UUID (أوفر وما يخترعش)
    const sCode = new Map<string, string>(), sId = new Map<string, string>(), tCode = new Map<string, string>(), tId = new Map<string, string>(), xCode = new Map<string, string>(), xId = new Map<string, string>();
    const stuList = (students || []); // كل الطلاب (حتى اللي لسه ما خدوش حصص زي شيماء)
    stuList.forEach((s, i) => { sCode.set(s.id, 'S' + (i + 1)); sId.set('S' + (i + 1), s.id); });
    const tutList = (tutors || []);
    tutList.forEach((t, i) => { tCode.set(t.id, 'T' + (i + 1)); tId.set('T' + (i + 1), t.id); });
    (win || []).forEach((s, i) => { xCode.set(s.id, 'X' + (i + 1)); xId.set('X' + (i + 1), s.id); });
    const stuBy = new Map((students || []).map(s => [s.id, s])), tutBy = new Map((tutors || []).map(t => [t.id, t]));

    // مين بيدرّس مين + آخر سعر لكل طالب×معلم
    const pair = new Map<string, { subj: Set<string>; rate?: number; price?: number; last?: string; tent?: boolean }>();
    (recent || []).forEach(r => { if (!r.student_id || !r.tutor_id) return; const k = r.student_id + '|' + r.tutor_id; const x = pair.get(k) || { subj: new Set() };
      if (r.subject) x.subj.add(r.subject); if (!x.last || r.scheduled_at > x.last) x.last = r.scheduled_at; if (x.rate == null && r.kind !== 'trial' && Number(r.tutor_cost_egp) > 0) x.rate = Number(r.tutor_cost_egp);
      if (x.price == null && r.kind !== 'trial' && Number(r.student_price) > 0) x.price = Number(r.student_price); pair.set(k, x); });
    (plans || []).forEach(p => { if (!p.tutor_id) return; const k = p.student_id + '|' + p.tutor_id; const x = pair.get(k) || { subj: new Set() };
      if (p.subject) x.subj.add(p.subject); if (p.tutor_rate_egp != null && Number(p.tutor_rate_egp) > 0) x.rate = Number(p.tutor_rate_egp); /* السعر الثابت المتسجل للطالب×المعلم هو الأساس — مش آخر حصة (عشان غلطة في حصة ما تتنقلش للي بعدها) */ if (p.rate_confirmed === false) x.tent = true; pair.set(k, x); });

    const stuLines = stuList.map(s => `${sCode.get(s.id)}: ${s.name} — ${famBy.get(s.family_id)?.name || ''}${s.grade_level ? ' — ' + s.grade_level : ''}`).join('\n');
    const tutLines = tutList.map(t => `${tCode.get(t.id)}: ${t.name}`).join('\n');
    const pairLines = [...pair.entries()].filter(([k]) => { const [a, b] = k.split('|'); return sCode.has(a) && tCode.has(b); })
      .sort((p1, p2) => String(p2[1].last || '').localeCompare(String(p1[1].last || '')))
      .map(([k, x]) => { const [a, b] = k.split('|'); return `${sCode.get(a)} ${stuBy.get(a)?.name} ← ${tCode.get(b)} ${tutBy.get(b)?.name}: ${[...x.subj].join('، ') || '؟'}${x.last ? ' — آخر حصة ' + cairoParts(new Date(x.last)).date : ' — (خطة)'}`; }).join('\n');
    // الجروبات (كل طالب بيدفع لوحده والمعلم بسعر الجروب)
    const grp = new Map<string, { name: string; tutor: string; members: Set<string>; rate: number; last: string }>();
    (groupsRaw || []).forEach((g: any) => { const k = (g.group_name || '') + '|' + g.tutor_id; const x = grp.get(k) || { name: g.group_name || 'جروب', tutor: g.tutor_id, members: new Set(), rate: Number(g.group_rate_egp || 0), last: g.scheduled_at };
      x.members.add(g.student_id); if (g.scheduled_at > x.last) x.last = g.scheduled_at; grp.set(k, x); });
    const grpLines = [...grp.values()].map(g => `${g.name} مع ${tCode.get(g.tutor) || '?'} ${tutBy.get(g.tutor)?.name || ''}: ${[...g.members].map(m => (sCode.get(m) || '?') + ' ' + (stuBy.get(m)?.name || '')).join(' + ')}`).join('\n');
    const STAT: Record<string, string> = { scheduled: 'مجدولة', done: 'تمت', cancelled_by_student: 'ملغية (طالب)', cancelled_by_tutor: 'ملغية (معلم)', in_progress: 'جارية' };
    const winLines = (win || []).map(s => { const c = cairoParts(new Date(s.scheduled_at));
      return `${xCode.get(s.id)}: ${c.date} (${AR_DAYS[c.weekday] || ''}) ${c.time} — ${sCode.get(s.student_id) || '?'} ${stuBy.get(s.student_id)?.name || ''} مع ${tCode.get(s.tutor_id) || '?'} ${tutBy.get(s.tutor_id)?.name || ''} — ${s.subject || ''} — ${s.actual_minutes || s.duration_minutes} د — ${STAT[s.status] || s.status}${s.kind === 'trial' ? ' — تجريبية' : ''}${s.family_block ? ' — حصة أسرة' : ''}${s.group_name ? ' — ' + s.group_name : ''}${repSet.has(s.id) ? ' — ✍️ فيها تقرير' : repNo.has(s.id) ? ' — 🚫 المعلم كاتب تقرير إنها ماتعملتش' : ''}`; }).join('\n');

    const nz0 = (x: string) => String(x || '').replace(/[ًٌٍَُِّْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, '');
    const txt0 = nz0(text + ' ' + history.map(h => h.text || '').join(' '));
    const lwStu = new Set((students || []).filter((s: any) => { const n = nz0(s.name); return n.length > 1 && txt0.includes(n); }).map((s: any) => s.id));
    const lwLines = (lastWeek || []).filter((s: any) => lwStu.has(s.student_id)).map((s: any) => { const c = cairoParts(new Date(s.scheduled_at));
      return `${c.date} (${AR_DAYS[c.weekday] || ''}) ${c.time} — ${sCode.get(s.student_id) || '?'} ${stuBy.get(s.student_id)?.name || ''} مع ${tCode.get(s.tutor_id) || '?'} ${tutBy.get(s.tutor_id)?.name || ''} — ${s.subject || ''} — ${s.actual_minutes || s.duration_minutes} د${s.family_block ? ' — حصة أسرة' : ''}${s.group_name ? ' — ' + s.group_name : ''}${String(s.status).startsWith('cancelled') ? ' — (اتلغت)' : ''}`; }).join('\n');
    // 💰 للإدارة بس: الأسر (رصيد وعملة) والمعلمين (المستحق وطرق التحويل) وآخر الدفعات/التحويلات — عشان صقّور يسجّل فلوس وبيانات تواصل
    const fCode = new Map<string, string>(), fId = new Map<string, string>();
    (families || []).forEach((f: any, i: number) => { fCode.set(f.id, 'F' + (i + 1)); fId.set('F' + (i + 1), f.id); });
    let finBlock = '', famBal = new Map<string, number>(), tutDue = new Map<string, number>(), tutFull = new Map<string, any>(), recentTx: any[] = [], recentPo: any[] = [];
    if (isAdmin) {
      const since = new Date(now.getTime() - 10 * 864e5).toISOString();
      const [{ data: fb }, { data: tb }, { data: tfull }, { data: ffull }, { data: tx }, { data: po }] = await Promise.all([
        admin.from('family_balances').select('family_id,paid,consumed'),
        admin.from('tutor_balances').select('*'),
        admin.from('tutors').select('id,name,phone,whatsapp_group,meeting_link,pay_methods,vodafone_cash,bank_account'),
        admin.from('families').select('id,name,whatsapp,whatsapp_group,acquisition,no_cash_pickup'),
        admin.from('family_transactions').select('family_id,type,amount,currency,received_egp,method,created_at').gte('created_at', since).order('created_at', { ascending: false }).limit(60),
        admin.from('tutor_payouts').select('tutor_id,total_egp,method,paid_at,created_at').eq('paid', true).gte('created_at', since).order('created_at', { ascending: false }).limit(60),
      ]);
      (fb || []).forEach((b: any) => famBal.set(b.family_id, Math.round((Number(b.consumed) - Number(b.paid)) * 100) / 100));
      (tb || []).forEach((b: any) => tutDue.set(b.tutor_id, Math.round((Number(b.earned_egp) - Number(b.paid_egp)) * 100) / 100));
      (tfull || []).forEach((t: any) => tutFull.set(t.id, t)); recentTx = tx || []; recentPo = po || [];
      const ffBy = new Map((ffull || []).map((f: any) => [f.id, f]));
      const payTxt = (t: any) => { const a = Array.isArray(t?.pay_methods) ? t.pay_methods : []; const L = a.map((m: any) => `${m.t === 'instapay' ? 'InstaPay' : m.t === 'bank' ? 'بنك' : 'محفظة'} ${m.v}${m.pref ? '⭐' : ''}`); if (!L.length && t?.vodafone_cash) L.push('محفظة ' + t.vodafone_cash); return L.join('، ') || 'مفيش طريقة تحويل متسجلة'; };
      const famLines = (families || []).map((f: any) => { const x: any = ffBy.get(f.id) || {}; const d = famBal.get(f.id) || 0;
        return `${fCode.get(f.id)}: ${f.name} — ${f.country || ''} ${f.currency} — ${d > 0.009 ? 'عليها ' + d : d < -0.009 ? 'ليها ' + (-d) : 'متسوّية'}${x.whatsapp_group ? ' — جروب ✓' : ' — مفيش جروب'}${x.no_cash_pickup ? ' — 💵 بتحوّل كاش بالجنيه' : ''}`; }).join('\n');
      const tutFinLines = tutList.map((t: any) => { const f = tutFull.get(t.id) || {}; const d = tutDue.get(t.id) || 0;
        return `${tCode.get(t.id)}: ${t.name} — المستحق ${d} ج — ${payTxt(f)}${f.phone ? ' — رقم ' + f.phone : ''}${f.whatsapp_group ? ' — جروب ✓' : ''}${f.meeting_link ? ' — لينك حصة ✓' : ''}`; }).join('\n');
      const txLines = recentTx.map((x: any) => `${cairoParts(new Date(x.created_at)).date}: ${fCode.get(x.family_id) || '?'} ${famBy.get(x.family_id)?.name || ''} — ${x.type === 'discount' ? 'خصم' : x.type === 'refund' ? 'استرداد' : 'دفعة'} ${x.amount} ${x.currency}${x.received_egp ? ' = ' + x.received_egp + ' ج' : ''}${x.method ? ' — ' + x.method : ''}`).join('\n');
      const poLines = recentPo.map((x: any) => `${cairoParts(new Date(x.created_at)).date}: ${tCode.get(x.tutor_id) || '?'} ${tutBy.get(x.tutor_id)?.name || ''} — ${x.total_egp} ج${x.method ? ' — ' + x.method : ''}`).join('\n');
      finBlock = `\n\n# 💰 الأسر (للإدارة بس — الرصيد = عليها/ليها بعملتها)\n${famLines}\n\n# 💰 المعلمين: المستحق لسه ماتحوّلش + طرق التحويل\n${tutFinLines}\n\n# دفعات الأسر آخر 10 أيام (عشان ما تتسجلش مرتين)\n${txLines || '—'}\n\n# تحويلات المعلمين آخر 10 أيام (عشان ما تتسجلش مرتين)\n${poLines || '—'}`;
    }
    const dataBlock = `# الطلاب\n${stuLines}\n\n# المعلمين\n${tutLines}\n\n# مين بيدرّس مين (الأحدث فوق — آخر 45 يوم + الخطط)\n${pairLines}\n\n# الجروبات\n${grpLines || '—'}\n\n# الأسبوع اللي فات (للمواعيد الثابتة — مش للتعديل)\n${lwLines || '—'}\n\n# حصص الفترة (من 4 أيام لـ 9 أيام جاية)\n${winLines || '—'}${finBlock}`;

    const contents = [
      { role: 'user', parts: [{ text: dataBlock }] },
      { role: 'model', parts: [{ text: '{"questions":[],"add_sessions":[],"status_changes":[],"updates":[],"reply":"تمام، البيانات قدامي."}' }] },
      ...history.map(h => ({ role: h.role === 'model' ? 'model' : 'user', parts: [{ text: String(h.text || '').slice(0, 3000) }] })),
      { role: 'user', parts: [{ text }, ...files.map((f: any) => ({ inlineData: { mimeType: f.mime, data: f.data } }))] },
    ];
    // آخر موديل نجح الأول (متخزن في app_secrets) — الموديلات الأحدث عليها ضغط (503) أو حد مجاني (429)
    const models = [Deno.env.get('GEMINI_MODEL'), S.saqqour_model, ...(await flashModels(gk)), 'gemini-flash-latest'].filter((m, i, a) => m && a.indexOf(m) === i) as string[];
    if (body.list_models) return json({ models });
    let out: any = null, lastErr = '';
    const t0 = Date.now();
    for (const m of models.slice(0, 9)) {
      const left = 120000 - (Date.now() - t0); if (left < 15000) { lastErr = lastErr || 'Gemini بطيء جداً دلوقتي'; break; }
      const think = /gemini-3/.test(m) || m === 'gemini-flash-latest' ? { thinkingLevel: 'low' } : /2\.5-flash/.test(m) ? { thinkingBudget: 0 } : null;
      let r: Response, j: any;
      for (const useThink of think ? [true, false] : [false]) {
        try {
          r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
            method: 'POST', headers: { 'Content-Type': 'application/json', ...gHeaders(gk) }, signal: AbortSignal.timeout(Math.min(m === models[0] ? 55000 : 35000, left)),
            body: JSON.stringify({ systemInstruction: { parts: [{ text: systemPrompt(nowC, [S.saqqour_rules || '', isAdmin ? (S.saqqour_admin_rules || ADMIN_RULES) : ''].filter(Boolean).join('\n')) }] }, contents,
              generationConfig: { temperature: 0.1, responseMimeType: 'application/json', responseSchema: SCHEMA, ...(useThink ? { thinkingConfig: think } : {}) } }),
          });
          j = await r.json().catch(() => ({}));
        } catch (e) { r = new Response(null, { status: 504 }); j = { error: { message: 'timeout ' + m } }; }
        if (useThink && r.status === 400 && /think/i.test(j?.error?.message || '')) continue; // الموديل مش بيدعم الإعداد ده → جرّب من غيره
        break;
      }
      if (!r!.ok) { lastErr = j?.error?.message || `HTTP ${r!.status}`; console.error('saqqour gemini', m, r!.status, lastErr.slice(0, 200)); if (r!.status === 404 || r!.status === 429 || r!.status >= 500 || /model|not (found|available|supported)|overload|unavailable/i.test(lastErr)) continue; break; }
      const t = j?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || '').join('') || '';
      try { out = JSON.parse(t); } catch { lastErr = 'رد مش مفهوم من Gemini'; }
      if (out && m !== S.saqqour_model) saveModel(m);
      break;
    }
    if (!out) return json({ error: /quota|rate|exhaust/i.test(lastErr) ? 'وصلنا للحد المجاني بتاع Gemini دلوقتي — جرّب كمان شوية' : /timeout|بطيء|overload|unavailable|high demand/i.test(lastErr) ? 'جوجل (Gemini) مضغوط دلوقتي ومش بيرد — ابعت تاني كمان دقيقة' : 'Gemini: ' + lastErr }, 502);

    // ---------- تحقق + تكملة الأسعار والقيم ----------
    const warnings: string[] = []; const already: any[] = [];
    const extraChoices: any[] = []; const seenRateQ = new Set<string>(); let blocked = 0;
    const saidNewAll = /جديد/.test(text);
    const confirmed = /قصدي|فعلاً —|فعلا —/.test(text); // رد على سؤال من صقّور → ما نسألش تاني
    const bare = (n: string) => String(n || '').replace(/^(أ|د|م)\.\s*/, '').replace(/\s*\(.*?\)/g, '').trim();
    const tTitle = (n: string) => (/^د\./.test(n) ? 'د. ' : 'مس ') + bare(n);
    const winBy = new Map((win || []).map(s => [s.id, s]));
    // 🔁 المواعيد الثابتة: «كل يوم / ثابت / كل أسبوع» → الموديل بيرجّع حصة واحدة + repeat_until (+ أيام) والسيستم بيفردها
    // (17/12: «سجل ميعاد ثابت … كل يوم» اتسجّل يوم واحد بس من غير ما حد ياخد باله)
    const RECUR = /كل\s*يوم|يومي|يوميا|(?<!ال)ثابت|كل\s*(اسبوع|أسبوع|سبت|احد|أحد|اتنين|اثنين|تلات|ثلاث|اربع|أربع|خميس|جمع)/;
    const hasEnd = /لحد|لغاية|لغايه|حتى|لمدة|لمده|اسابيع|أسابيع|شهر/.test(text);
    { const exp: any[] = [];
      const recurAsk = RECUR.test(text) && !hasEnd && !confirmed;
      for (const a of (out.add_sessions || [])) {
        if (a.repeat_until && /^\d{4}-\d{2}-\d{2}$/.test(a.repeat_until) && /^\d{4}-\d{2}-\d{2}$/.test(a.date || '')) {
          const days = Array.isArray(a.repeat_weekdays) && a.repeat_weekdays.length ? new Set(a.repeat_weekdays.map(Number)) : null;
          let d = new Date(a.date + 'T12:00:00Z'); const end = new Date(a.repeat_until + 'T12:00:00Z'); let n = 0;
          while (d <= end && n < 70) { const ds = d.toISOString().slice(0, 10);
            if (!days || days.has(d.getUTCDay())) { exp.push({ ...a, date: ds, repeat_until: null, repeat_weekdays: null }); n++; }
            d = new Date(d.getTime() + 864e5); }
        } else if (recurAsk) { a._recurAsk = true; exp.push(a); } else exp.push(a);
      }
      if (recurAsk && exp.some((a: any) => a._recurAsk)) {
        out.add_sessions = exp.filter((a: any) => !a._recurAsk); blocked++;
        const eom = (() => { const d = new Date(nowC.date + 'T12:00:00Z'); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).toISOString().slice(0, 10); })();
        const fmt = (s: string) => `${Number(s.slice(8))}/${Number(s.slice(5, 7))}`;
        const p4 = new Date(new Date(nowC.date + 'T12:00:00Z').getTime() + 27 * 864e5).toISOString().slice(0, 10);
        warnings.push('🔁 دي مواعيد ثابتة — قولّي لحد إمتى علشان أسجّلها كلها مرة واحدة (ما سجّلتش حاجة لسه) 👇');
        extraChoices.push({ question: 'المواعيد الثابتة دي لحد إمتى؟', options: [`${text.slice(0, 900)}\nلحد آخر الشهر (${fmt(eom)})`, `${text.slice(0, 900)}\nلمدة 4 أسابيع (لحد ${fmt(p4)})`] });
      } else out.add_sessions = exp;
      if ((out.add_sessions || []).length >= 8) warnings.push(`🔁 هيتسجّل ${(out.add_sessions || []).length} حصة (مواعيد ثابتة) — راجع الأيام قبل ما تأكد`);
    }
    const raw = [...(out.add_sessions || []).map((a: any) => ({ ...a, op: 'add_session' })), ...(out.status_changes || []).map((a: any) => ({ ...a, op: 'set_status' })), ...(out.updates || []).map((a: any) => ({ ...a, op: 'update_session' }))];
    const nz = (x: string) => String(x || '').replace(/[ًٌٍَُِّْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, '');
    const textN = nz(text);
    // مفتاح موحّد للمادة (رياضيات/ماث/Math → math …) + مواد كل معلمة (من خانة المادة + اللي درّسته فعلاً)
    const subjKey = (x: string) => { const s = nz(String(x || '')).toLowerCase();
      if (/رياض|ماث|math/.test(s)) return 'math'; if (/انجليز|english/.test(s)) return 'eng'; if (/عربي|arabic/.test(s)) return 'ar';
      if (/فيزي|physic/.test(s)) return 'phy'; if (/كيمي|chem/.test(s)) return 'chem'; if (/احيا|bio/.test(s)) return 'bio';
      if (/علوم|ساينس|scien/.test(s)) return 'sci'; if (/قران|quran/.test(s)) return 'quran'; if (/اسلام|islam/.test(s)) return 'isl';
      if (/سوشيال|دراسات|social/.test(s)) return 'soc'; if (/ict|كمبيوتر|حاسب/.test(s)) return 'ict'; return ''; };
    const SCI = new Set(['sci', 'phy', 'chem', 'bio']);
    const subjOk = (set: Set<string>, k: string) => set.has(k) || (SCI.has(k) && set.has('sci')) || (k === 'sci' && [...set].some(x => SCI.has(x)));
    const _ts = new Map<string, Set<string>>();
    const tutorSubs = (id: string) => { if (_ts.has(id)) return _ts.get(id)!; const set = new Set<string>();
      String(tutBy.get(id)?.subject_label || '').split(/[،,]\s*|\s+و\s*/).forEach(x => { const k = subjKey(x); if (k) set.add(k); });
      for (const [k, v] of pair) if (k.endsWith('|' + id)) v.subj.forEach(x => { const kk = subjKey(x); if (kk) set.add(kk); });
      _ts.set(id, set); return set; };
    const NICK: Record<string, string[]> = { 'فاطمة': ['فطوم', 'فطومة', 'فاطمه'], 'عبد الرحمن': ['عبده', 'بودي'], 'محمد': ['حمودي', 'مودي'], 'عبد الله': ['عبودي'] };
    const nameParts = (n: string) => [n, String(n).replace(/\s*\(.*?\)\s*/g, ' ').trim(), ...((String(n).match(/\(([^)]+)\)/g) || []).map(x => x.replace(/[()]/g, '')))].map(nz).filter(x => x.length > 1);
    const mentioned = (st: any) => !!st && (nameParts(st.name).some(x => textN.includes(x)) || (NICK[st.name] || []).some(n => textN.includes(nz(n))) || (() => { const f = famBy.get(st.family_id); const fn = nz(String(f?.name || '').replace(/^أسرة\s*/, '').replace(/\(.*?\)/g, '').trim()); return fn.length > 3 && textN.includes(fn); })());
    let actions = raw.map((a: any) => {
      const r: any = { op: a.op, note: a.note || null };
      if (a.op === 'add_session') {
        const st = stuBy.get(sId.get(a.student) || ''), tu = tutBy.get(tId.get(a.tutor) || '');
        if (!st || !tu || !a.date || !a.time) { warnings.push(`حصة ناقصة بيانات اتشالت (${a.student || '?'} / ${a.tutor || '?'} / ${a.date || '?'} ${a.time || '?'})`); return null; }
        // ===== قبل ما نسجّل: أي احتمالين → نسأل، ما نخمّنش =====
        // الردود على أسئلة صقّور (فيها "قصدي" / "فعلاً") بتعدّي من غير ما نسأل تاني
        const when = `${a.date === nowC.date ? 'النهارده' : a.date.slice(8) + '/' + Number(a.date.slice(5, 7))} الساعة ${a.time}`;
        const subjTxt = a.subject ? ' ' + a.subject : '';
        const first = (n: string) => nz(bare(n).split(/\s+/)[0]);
        const teaches = (tid: string) => [...pair.entries()].filter(([k]) => k.endsWith('|' + tid)).sort((x, y) => String(y[1].last || '').localeCompare(String(x[1].last || ''))).map(([k]) => stuBy.get(k.split('|')[0])?.name).filter(Boolean).slice(0, 2) as string[];
        const tDesc = (t: any) => { const ns = teaches(t.id); return `${tTitle(t.name)}${t.subject_label ? ' (' + t.subject_label + ')' : ''}${ns.length ? ' اللي بتدّي ' + ns.join(' و') : ''}`; };
        const sDesc = (x: any) => `${x.name} (${famBy.get(x.family_id)?.name || ''}${x.grade_level ? '، ' + x.grade_level : ''})`;
        const ask = (warn: string, question: string, opts: string[]) => { warnings.push('❓ ' + warn + ' — ما سجّلتهاش، اختار من تحت أو اكتب قصدك 👇'); extraChoices.push({ question, options: [...new Set(opts)].slice(0, 4) }); blocked++; return null; };
        if (!confirmed) {
          // 1) اسم الطالب متكرر (مريم/مريم) والمعلمة مش بتدّي اللي اتختار بالذات
          // بالاسم الأول مش الاسم كامل: "سلطان" و"سلطان محسن" احتمالين (عبد/أبو + الكلمة اللي بعدها اسم أول واحد)
          const fName = (n: string) => { const w = bare(n).split(/\s+/); return nz(/^(عبد|ابو|أبو)$/.test(w[0]) && w[1] ? w[0] + w[1] : w[0]); };
          const twins = stuList.filter((x: any) => x.id !== st.id && fName(x.name) === fName(st.name));
          const fullTyped = bare(st.name).includes(' ') && fName(st.name) !== nz(st.name) && nz0(text).includes(nz(st.name)); // كتب "سلطان محسن" بالكامل
          const onlyMinePaired = pair.has(st.id + '|' + tu.id) && !twins.some((x: any) => pair.has(x.id + '|' + tu.id));
          if (twins.length && !fullTyped && !onlyMinePaired) {
            const all = [st, ...twins];
            return ask(`فيه أكتر من طالب اسمه ${st.name}`, `${st.name}${subjTxt} مع ${tTitle(tu.name)} ${when} — أنهي ${st.name}؟`,
              all.slice(0, 3).map((x: any) => `قصدي ${sDesc(x)}${subjTxt} مع ${tTitle(tu.name)} ${when}`));
          }
          // 2) المادة مش من مواد المعلمة دي خالص
          const want = subjKey(a.subject || '');
          const tuSubs = tutorSubs(tu.id);
          if (a.subject && want && tuSubs.size && !subjOk(tuSubs, want)) {
            const opts: string[] = [];
            [...pair.entries()].filter(([k]) => k.startsWith(st.id + '|')).sort((x, y) => String(y[1].last || '').localeCompare(String(x[1].last || ''))).slice(0, 2)
              .forEach(([k, v]) => { const t0 = tutBy.get(k.split('|')[1]); if (t0) opts.push(`قصدي ${st.name} ${[...v.subj][0] || ''} مع ${tTitle(t0.name)} (المعتادة) ${when}`); });
            tutList.filter((x: any) => x.id !== tu.id && first(x.name) === first(tu.name) && subjOk(tutorSubs(x.id), want)).slice(0, 1)
              .forEach((x: any) => opts.push(`قصدي ${st.name} ${a.subject} مع ${tTitle(x.name)} ${when}`));
            opts.push(`${st.name} ${a.subject} مع ${tTitle(tu.name)} فعلاً — مادة جديدة معاها ${when}`);
            return ask(`${st.name}: "${a.subject}" مع ${tTitle(tu.name)} — ${tTitle(tu.name)} مش بتدّي ${a.subject} عندنا`, `${st.name}${subjTxt} مع ${tTitle(tu.name)} ${when} — قصدك إيه؟`, opts);
          }
          if (!pair.has(st.id + '|' + tu.id)) {
            // 3) اسم المعلمة متكرر (سمر / سمر صلاح / سمر حمادة) والاسم الكامل ما اتكتبش، والمعلمة دي أول مرة مع الطالب
            const tuFull = nz(bare(tu.name));
            const fullWritten = bare(tu.name).split(/\s+/).length > 1 && textN.includes(tuFull);
            const sakes = tutList.filter((x: any) => x.id !== tu.id && first(x.name) === first(tu.name));
            if (sakes.length && !fullWritten) {
              return ask(`${st.name}: فيه أكتر من معلمة اسمها ${bare(tu.name).split(/\s+/)[0]}`, `${st.name}${subjTxt} ${when} — مع أنهي مس ${bare(tu.name).split(/\s+/)[0]}؟`,
                [tu, ...sakes].slice(0, 3).map((x: any) => `قصدي ${st.name}${subjTxt} ${when} مع ${tDesc(x)}`));
            }
            // 4) المعلمة عمرها ما درّست الطالب وفيه معلمة تانية بتدّيه نفس المادة
            const sn = (x: string) => String(x || '').replace(/\s/g, '');
            const regular = [...pair.entries()].filter(([k, v]) => k.startsWith(st.id + '|') && (!a.subject || [...v.subj].some(x => sn(x) === sn(a.subject))));
            if (regular.length && !/جديد/.test(text)) {
              const alts = regular.map(([k]) => tutBy.get(k.split('|')[1])).filter(Boolean).slice(0, 2) as any[];
              return ask(`${st.name}: ${tTitle(tu.name)} عمرها ما درّستله${subjTxt}`, `${st.name}${subjTxt} ${when}: مع ${tTitle(tu.name)} ولا المعتادة؟`,
                [...alts.map((x: any) => `قصدي ${st.name}${subjTxt} مع ${tTitle(x.name)} (المعتادة) ${when}`), `${st.name}${subjTxt} مع ${tTitle(tu.name)} فعلاً — معلمة جديدة للطالب ${when}`]);
            }
            // 5) يمكن الطالب غلط: أخ/أخت في نفس الأسرة هو اللي بياخد مع المعلمة دي
            const sn0 = (x: string) => String(x || '').replace(/\s/g, '');
            const sib = stuList.filter((x: any) => x.family_id === st.family_id && x.id !== st.id && pair.has(x.id + '|' + tu.id) && (!a.subject || [...pair.get(x.id + '|' + tu.id)!.subj].some(y => sn0(y) === sn0(a.subject))));
            if (sib.length && textN.includes(nz(sib[0].name))) {
              return ask(`${tTitle(tu.name)}: ${st.name} عمره ما خد معاها، بس ${sib[0].name} بياخد`, `${tTitle(tu.name)}${subjTxt} ${when}: لـ ${st.name} ولا ${sib[0].name}؟`,
                [`قصدي ${sib[0].name}${subjTxt} مع ${tTitle(tu.name)} ${when}`, `${st.name}${subjTxt} مع ${tTitle(tu.name)} فعلاً — أول مرة معاها ${when}`]);
            }
          }
        }
        const tuF = tu, st2 = st;
        const fam = famBy.get(st2.family_id); const p = pair.get(st2.id + '|' + tuF.id);
        const kind = a.kind === 'trial' || a.kind === 'revision' ? a.kind : 'regular';
        const dur = Number(a.duration_minutes) || (kind === 'trial' ? 30 : 60);
        const subject = a.subject || (p ? [...p.subj][0] : null) || null;
        const status = a.status === 'done' ? 'done' : 'scheduled';
        Object.assign(r, {
          student_id: st2.id, tutor_id: tuF.id, student_name: st2.name, tutor_name: tuF.name, family_name: fam?.name || '',
          subject, kind, family_block: !!a.family_block, scheduled_at: toIso(a.date, a.time), date: a.date, time: a.time,
          duration_minutes: dur, actual_minutes: status === 'done' ? (Number(a.actual_minutes) || dur) : null, status,
          student_currency: fam?.currency || 'AED',
          student_price: kind === 'trial' ? 0 : (a.student_price != null ? Number(a.student_price) : Number(st2.default_price ?? p?.price ?? 0)),
          tutor_cost_egp: a.tutor_rate_egp != null ? Number(a.tutor_rate_egp) : kind === 'trial' ? 0 : Number(p?.rate ?? tuF.default_rate_egp ?? 0),
        });
        // متسجلة بالفعل؟ (نفس الطالب أو حصة أسرة لأخ مع نفس المعلم، في حدود ساعة، ومش ملغية) → ما نقترحهاش تاني
        const near = (win || []).filter(s => (s.student_id === st2.id || ((s.family_block || a.family_block) && s.tutor_id === tuF.id && stuBy.get(s.student_id)?.family_id === st2.family_id)) && !String(s.status).startsWith('cancelled') && Math.abs(new Date(s.scheduled_at).getTime() - new Date(r.scheduled_at).getTime()) <= 30 * 60e3);
        const sn2 = (x: string) => String(x || '').replace(/\s/g, '');
        const same = near.find(s => s.tutor_id === tuF.id) || near.find(s => subject && sn2(s.subject) === sn2(subject)); // حصة تانية لنفس الطالب بمادة ومعلم مختلفين مش تكرار
        if (same && same.tutor_id === tuF.id && same.status === 'scheduled' && ((!!a.family_block && !same.family_block) || (Number(a.duration_minutes) && same.duration_minutes !== dur))) {
          // متسجلة بس ناقصها حاجة (حصة أسرة / المدة) → نقترح تعديلها بدل ما نقول "متسجلة بالفعل"
          const c2 = cairoParts(new Date(same.scheduled_at)); const patch: any = {};
          if (!!a.family_block && !same.family_block) patch.family_block = true;
          if (Number(a.duration_minutes) && same.duration_minutes !== dur) patch.duration_minutes = dur;
          return { op: 'update_session', note: r.note, session_id: same.id, student_name: stuBy.get(same.student_id)?.name || st2.name, tutor_name: tuF.name, subject: same.subject, date: c2.date, time: c2.time,
            old: { status: same.status, scheduled_at: same.scheduled_at, duration_minutes: same.duration_minutes, actual_minutes: same.actual_minutes, tutor_id: same.tutor_id, subject: same.subject }, patch };
        }
        // نفس الطالب مع نفس المعلم في نفس اليوم ومتسجلة بالفعل (والمشرفة ما قالتش "حصة تانية") → غالباً نفس الحصة، ما نكررهاش
        if (!same) {
          const dayOf = (iso: string) => cairoParts(new Date(iso)).date;
          const sameDay = (win || []).find(s => s.student_id === st2.id && s.tutor_id === tuF.id && !String(s.status).startsWith('cancelled') && dayOf(s.scheduled_at) === a.date);
          if (sameDay && !/تان[يىيه]|تاني[هة]|كمان حصه|كمان حصة/.test(text)) {
            const c3 = cairoParts(new Date(sameDay.scheduled_at));
            warnings.push(`${st2.name} مع ${tuF.name}: فيه حصة متسجلة بالفعل نفس اليوم الساعة ${c3.time} (${sameDay.actual_minutes || sameDay.duration_minutes} دقيقة) — ما ضفتهاش تاني. لو دي فعلاً حصة تانية اكتب "حصة تانية" والساعة.`);
            already.push({ student_name: st2.name, tutor_name: tuF.name, subject: sameDay.subject, date: c3.date, time: c3.time, minutes: sameDay.actual_minutes || sameDay.duration_minutes, by: supName(sameDay.created_by, sameDay.notes), at: sameDay.created_at, session_id: sameDay.id, differs: true });
            return null;
          }
        }
        if (same) { const c2 = cairoParts(new Date(same.scheduled_at)); already.push({ student_name: st2.name, tutor_name: tutBy.get(same.tutor_id)?.name || '', subject: same.subject, date: c2.date, time: c2.time, minutes: same.actual_minutes || same.duration_minutes, by: supName(same.created_by, same.notes), at: same.created_at, session_id: same.id, differs: same.tutor_id !== tuF.id || c2.time !== a.time || (same.duration_minutes !== dur) }); return null; }
        // ===== سعر المعلمة =====
        const saidTemp = /مؤقت|مش مؤكد|مش متأكد(ة)? من السعر|مش معايا السعر/.test(text);
        if (kind !== 'trial' && saidTemp && (p?.rate == null || p?.tent)) {
          r.rate_tentative = true;
          warnings.push(`💰 ${st2.name} مع ${tTitle(tuF.name)}: اتسجلت بسعر ${r.tutor_cost_egp} ج مؤقتاً — هتفضل متعلّمة "سعر مؤقت" لحد ما حد يأكد السعر.`);
        } else if (kind !== 'trial' && a.tutor_rate_egp == null) {
          const tn = tTitle(tuF.name), def = Number(tuF.default_rate_egp || 0);
          const saidRate = confirmed ? Number((text.match(/بسعر\s*(\d{2,4})/) || [])[1] || 0) : 0;
          if (saidRate) { r.tutor_cost_egp = saidRate; }
          else if (p?.tent) { r.rate_tentative = true; warnings.push(`💰 ${st2.name} مع ${tn}: السعر لسه مؤقت (${r.tutor_cost_egp} ج) — مش مؤكد. أكّده من "أسعار مؤقتة" أول ما تعرفه.`); }
          else if (p?.rate == null) {
            {
              // أول حصة للطالب مع المعلمة ومفيش سعر → نسأل: سعر معروف، أو نسجّلها بالمعتاد مؤقتاً عشان الشغل ما يقفش
              const others = [...new Set([...pair.entries()].filter(([k, v]) => k.endsWith('|' + tuF.id) && v.rate != null && !v.tent).map(([, v]) => Number(v.rate)))].sort((x, y) => x - y);
              const opts = [...new Set([...others, def].filter(x => x > 0))].slice(0, 2);
              const base = `قصدي ${st2.name}${subject ? ' ' + subject : ''} مع ${tn} ${when}`;
              return ask(`${st2.name} مع ${tn}: أول حصة ليهم ومفيش سعر متفق عليه`, `سعر ${tn} مع ${st2.name}${subject ? ' (' + subject + ')' : ''} كام؟`,
                [...opts.map(x => `${base} — بسعر ${x} جنيه`), `${base} — بسعرها المعتاد مؤقتاً (السعر لسه مش مؤكد)`]);
            }
          }
        }
        return r;
      }
      const sid = xId.get(a.session || ''); const s = sid && winBy.get(sid);
      if (!s) { warnings.push(`حصة مش معروفة (${a.session || '?'}) اتشالت`); return null; }
      const c = cairoParts(new Date(s.scheduled_at));
      { // المشرفة قالت يوم واحد (امبارح/النهارده/بكرة) والحصة في يوم تاني → ما نلمسهاش
        const dw = [['امبارح', -1], ['امبارحه', -1], ['النهارده', 0], ['النهاردة', 0], ['انهارده', 0], ['اليوم', 0], ['بكره', 1], ['بكرة', 1]].filter(([w]) => new RegExp('(^|\\s)' + w + '(\\s|$|[،,.:؟?])').test(text));
        const offs = [...new Set(dw.map(x => x[1]))];
        if (offs.length === 1 && !confirmed) { const want = cairoParts(new Date(now.getTime() + Number(offs[0]) * 864e5)).date;
          if (c.date !== want) { warnings.push(`ما لمستش حصة ${stuBy.get(s.student_id)?.name || ''} (${c.date.slice(8)}/${Number(c.date.slice(5, 7))}) لأنها مش في اليوم اللي اتكتب — لو هي المقصودة اكتب تاريخها.`); return null; } }
      }
      Object.assign(r, { session_id: s.id, student_name: stuBy.get(s.student_id)?.name || '', tutor_name: tutBy.get(s.tutor_id)?.name || '', subject: s.subject,
        date: c.date, time: c.time, old: { status: s.status, scheduled_at: s.scheduled_at, duration_minutes: s.duration_minutes, actual_minutes: s.actual_minutes, tutor_id: s.tutor_id, subject: s.subject } });
      if (a.op === 'set_status') {
        if (!a.status) return null;
        r.status = a.status;
        if (a.status === 'done') r.actual_minutes = Number(a.actual_minutes) || s.actual_minutes || s.duration_minutes;
        if (a.status.startsWith('cancelled')) { r.cancel_reason = CANCEL_REASONS.includes(a.cancel_reason) ? a.cancel_reason : 'أخرى'; }
        if (a.status.startsWith('cancelled') && repSet.has(s.id) && !confirmed) { // المعلم كاتب تقرير إنها اتعملت → نتأكد الأول
          const nm = stuBy.get(s.student_id)?.name || '', tn = tTitle(tutBy.get(s.tutor_id)?.name || ''), dd = `${c.date.slice(8)}/${Number(c.date.slice(5, 7))}`;
          warnings.push(`❓ ${nm} مع ${tn} يوم ${dd}: المعلم كاتب تقرير إنها اتعملت — ما لغيتهاش لحد ما تأكد 👇`);
          extraChoices.push({ question: `${nm} ${s.subject || ''} مع ${tn} يوم ${dd}: المعلم كاتب تقرير إنها اتعملت. اتلغت فعلاً؟`, options: [`قصدي ${nm} ${s.subject || ''} مع ${tn} يوم ${dd} اتلغت فعلاً (${r.cancel_reason})`, `لا، حصة ${nm} يوم ${dd} اتعملت — سيبها`] }); blocked++; return null;
        }
        if (r.status === s.status && !(a.status === 'done' && a.actual_minutes && a.actual_minutes !== (s.actual_minutes || s.duration_minutes))) { // مفيش تغيير
          if (a.report_no) already.push({ student_name: r.student_name, tutor_name: r.tutor_name, subject: s.subject, date: c.date, time: c.time, minutes: s.actual_minutes || s.duration_minutes, by: supName(s.created_by, s.notes), at: s.created_at, session_id: s.id, differs: false });
          return null;
        }
        return r;
      }
      if (a.op === 'update_session' && (a.date || a.time || a.tutor) && !mentioned(stuBy.get(s.student_id))) {
        warnings.push(`ما نقلتش حصة ${stuBy.get(s.student_id)?.name || ''} مع ${tutBy.get(s.tutor_id)?.name || ''} لأن اسمها مش مكتوب في الرسالة.`); return null;
      }
      if (a.op === 'update_session') {
        const patch: any = {};
        if (a.date || a.time) patch.scheduled_at = toIso(a.date || c.date, a.time || c.time);
        if (a.duration_minutes) patch.duration_minutes = Number(a.duration_minutes);
        if (a.actual_minutes) patch.actual_minutes = Number(a.actual_minutes);
        if (a.tutor && tId.get(a.tutor) && tId.get(a.tutor) !== s.tutor_id) {
          const nt = tId.get(a.tutor)!;
          // ما نغيّرش لمعلم عمره ما درّس الطالب لو المعلم الحالي هو اللي بيدرّسه (لخبطة أسماء زي فطوم/فاطمة)
          const sn9 = (x: string) => String(x || '').replace(/\s/g, '');
          const newSubj = a.subject || s.subject;
          // نفس المادة كانت مع المعلمة الحالية؟ لو المادة جديدة على الطالب أو قالت "جديدة" → يتغيّر عادي
          const sameSubjBefore = [...(pair.get(s.student_id + '|' + s.tutor_id)?.subj || [])].some(x => sn9(x) === sn9(newSubj));
          const sNm = stuBy.get(s.student_id)?.name || '', ntNm = tutBy.get(nt)?.name || '', curNm = tutBy.get(s.tutor_id)?.name || '';
          if (!pair.has(s.student_id + '|' + nt) && pair.has(s.student_id + '|' + s.tutor_id) && sameSubjBefore && !saidNewAll) {
            r._blocked = true;
            warnings.push(`${sNm}: ما غيّرتش المعلمة لـ ${ntNm} لأنها عمرها ما درّستله ${newSubj || ''} — اختار من تحت 👇`);
            extraChoices.push({ question: `${sNm} ${newSubj || ''} (${c.date.slice(8)}/${Number(c.date.slice(5, 7))}): تتغيّر لـ ${tTitle(ntNm)} ولا تفضل مع ${tTitle(curNm)}؟`, options: [`غيّر حصة ${sNm} ${newSubj || ''} يوم ${c.date} لـ ${tTitle(ntNm)} — معلمة جديدة معاها`, `سيب ${sNm} مع ${tTitle(curNm)}`] });
          } else {
            if (!pair.has(s.student_id + '|' + nt)) warnings.push(`${sNm}: أول مرة مع ${ntNm}${newSubj ? ' في ' + newSubj : ''} — اتأكد إنها المعلمة الصح والسعر.`); patch.tutor_id = nt; r.new_tutor_name = tutBy.get(nt)?.name; const p = pair.get(s.student_id + '|' + nt); patch.tutor_cost_egp = s.kind === 'trial' ? 0 : Number(p?.rate ?? tutBy.get(nt)?.default_rate_egp ?? 0); }
        }
        if (a.subject && String(a.subject).replace(/\s/g, '') !== String(s.subject || '').replace(/\s/g, '')) patch.subject = a.subject;
        if (a.tutor_rate_egp != null) patch.tutor_cost_egp = Number(a.tutor_rate_egp);
        if (r._blocked) return null; // مستنيين المشرفة تختار — ما نغيّرش المادة لوحدها
        // نشيل اللي مش بيغيّر حاجة فعلاً
        if (patch.scheduled_at && new Date(patch.scheduled_at).getTime() === new Date(s.scheduled_at).getTime()) delete patch.scheduled_at;
        if (patch.duration_minutes && patch.duration_minutes === s.duration_minutes) delete patch.duration_minutes;
        if (patch.actual_minutes && patch.actual_minutes === (s.actual_minutes || s.duration_minutes)) delete patch.actual_minutes;
        if (patch.tutor_cost_egp != null && !patch.tutor_id && Number(patch.tutor_cost_egp) === Number(s.tutor_cost_egp)) delete patch.tutor_cost_egp;
        if (!Object.keys(patch).length) { already.push({ student_name: r.student_name, tutor_name: r.tutor_name, subject: s.subject, date: c.date, time: c.time, minutes: s.actual_minutes || s.duration_minutes, by: supName(s.created_by, s.notes), at: s.created_at, session_id: s.id, differs: false }); return null; }
        // حصة اتعملت/اتلغت في يوم تاني ما تتنقلش ليوم جديد — دي غالباً حصة جديدة النهارده
        if (patch.scheduled_at && s.status !== 'scheduled' && cairoParts(new Date(patch.scheduled_at)).date !== c.date) {
          const n = cairoParts(new Date(patch.scheduled_at)); const st0 = stuBy.get(s.student_id); const fam0 = famBy.get(st0?.family_id); const p0 = pair.get(s.student_id + '|' + s.tutor_id);
          warnings.push(`${st0?.name || ''} مع ${tutBy.get(s.tutor_id)?.name || ''}: حصة ${c.date} ${s.status === 'done' ? 'اتعملت خلاص' : 'اتقفلت'} فما نقلتهاش — جهزت حصة جديدة يوم ${n.date} بدلها.`);
          return { op: 'add_session', note: r.note, student_id: s.student_id, tutor_id: s.tutor_id, student_name: st0?.name || '', tutor_name: tutBy.get(s.tutor_id)?.name || '', family_name: fam0?.name || '',
            subject: patch.subject || s.subject, kind: s.kind === 'trial' ? 'regular' : (s.kind || 'regular'), family_block: !!s.family_block, scheduled_at: patch.scheduled_at, date: n.date, time: n.time,
            duration_minutes: patch.duration_minutes || s.duration_minutes, actual_minutes: null, status: 'scheduled', student_currency: fam0?.currency || 'AED',
            student_price: Number(st0?.default_price ?? p0?.price ?? 0), tutor_cost_egp: Number(patch.tutor_cost_egp ?? p0?.rate ?? s.tutor_cost_egp ?? 0) };
        }
        r.patch = patch; if (patch.scheduled_at) { const n = cairoParts(new Date(patch.scheduled_at)); r.new_date = n.date; r.new_time = n.time; }
        return r;
      }
      return null;
    }).filter(Boolean);

    // ---------- دمج الإخوات اللي بقوا مع نفس المعلم في نفس الوقت → حصة أسرة واحدة ----------
    try {
      const startOf = (x: any) => x.op === 'add_session' ? (x.status === 'scheduled' ? x.scheduled_at : null) : null;
      type M = { kind: 'exist' | 'add'; s?: any; act?: any; start: number; dur: number; fb: boolean; stu: string };
      const virt: M[] = [];
      const byAct = new Map<string, any>(); actions.forEach((x: any) => { if (x.session_id) byAct.set(x.session_id, x); });
      (win || []).forEach((w: any) => {
        if (w.status !== 'scheduled' || w.group_name) return;
        const act = byAct.get(w.id); if (act && act.op === 'set_status') return;
        const start = new Date(act?.patch?.scheduled_at || w.scheduled_at).getTime();
        virt.push({ kind: 'exist', s: w, act, start, dur: act?.patch?.duration_minutes || w.duration_minutes, fb: !!(act?.patch?.family_block || w.family_block), stu: w.student_id });
      });
      actions.forEach((x: any) => { const t = startOf(x); if (t) virt.push({ kind: 'add', act: x, start: new Date(t).getTime(), dur: x.duration_minutes, fb: !!x.family_block, stu: x.student_id }); });
      const grpM = new Map<string, M[]>();
      virt.forEach(v => { const st = stuBy.get(v.stu); const tu = v.s?.tutor_id || v.act?.tutor_id; if (!st || !tu) return; const k = st.family_id + '|' + tu + '|' + v.start; (grpM.get(k) || grpM.set(k, []).get(k)!).push(v); });
      for (const [k, list] of grpM) {
        const kids = new Set(list.map(v => v.stu));
        if (list.length < 2 || kids.size < 2 || !list.some(v => v.act)) continue; // لازم يكون فيه إخوات ومن ضمنهم حاجة من الرسالة دي
        const [famId, tuId] = k.split('|');
        const prim = list.find(v => v.kind === 'exist' && v.fb) || list.find(v => v.kind === 'exist') || list[0];
        const hist = (recent || []).filter((r: any) => r.family_block && r.tutor_id === tuId && stuBy.get(r.student_id)?.family_id === famId && r.status === 'done').sort((a: any, b: any) => String(b.scheduled_at).localeCompare(String(a.scheduled_at)))[0];
        const dur = Number(hist?.actual_minutes || hist?.duration_minutes) || (prim.fb ? prim.dur : list.reduce((n, v) => n + (Number(v.dur) || 60), 0));
        const names = [...kids].map(id => stuBy.get(id)?.name).join(' و');
        const tuN = tutBy.get(tuId)?.name || '';
        for (const v of list) {
          if (v === prim) continue;
          if (v.kind === 'add') { actions = actions.filter((x: any) => x !== v.act); continue; }
          actions = actions.filter((x: any) => x !== v.act);
          const c0 = cairoParts(new Date(v.s.scheduled_at));
          actions.push({ op: 'set_status', session_id: v.s.id, student_name: stuBy.get(v.s.student_id)?.name || '', tutor_name: tuN, subject: v.s.subject, date: c0.date, time: c0.time, status: 'cancelled_by_academy', cancel_reason: 'اتسجلت بالغلط', note: 'اتدمجت في حصة أسرة واحدة',
            old: { status: v.s.status, scheduled_at: v.s.scheduled_at, duration_minutes: v.s.duration_minutes, actual_minutes: v.s.actual_minutes, tutor_id: v.s.tutor_id, subject: v.s.subject } });
        }
        if (prim.kind === 'add') { prim.act.family_block = true; prim.act.duration_minutes = dur; }
        else {
          const w = prim.s; let act = prim.act;
          if (!act) { const c0 = cairoParts(new Date(w.scheduled_at)); act = { op: 'update_session', note: null, session_id: w.id, student_name: stuBy.get(w.student_id)?.name || '', tutor_name: tuN, subject: w.subject, date: c0.date, time: c0.time,
            old: { status: w.status, scheduled_at: w.scheduled_at, duration_minutes: w.duration_minutes, actual_minutes: w.actual_minutes, tutor_id: w.tutor_id, subject: w.subject }, patch: {} }; actions.push(act); }
          act.patch = act.patch || {};
          if (!w.family_block) act.patch.family_block = true;
          if (w.duration_minutes !== dur) act.patch.duration_minutes = dur;
          if (!Object.keys(act.patch).length) actions = actions.filter((x: any) => x !== act);
        }
        warnings.push(`${names} مع ${tuN}: دمجتهم في حصة أسرة واحدة (${dur} دقيقة${hist ? ' زي آخر مرة' : ''}) بدل حصص منفصلة.`);
      }
    } catch (e) { console.error('merge', e); }

    // ---------- تقارير المعلمات: "رقم الحصة" لازم يساوي عدّنا من بعد آخر حساب للمعلمة ----------
    try {
      const rep = raw.filter((a: any) => Number(a.report_no) > 0).map((a: any) => {
        if (a.op === 'add_session') return { stu: sId.get(a.student), tu: tId.get(a.tutor), date: a.date, n: Number(a.report_no) };
        const s0 = winBy.get(xId.get(a.session || '') || ''); return s0 ? { stu: s0.student_id, tu: s0.tutor_id, date: cairoParts(new Date(s0.scheduled_at)).date, n: Number(a.report_no) } : null;
      }).filter((x: any) => x && x.stu && x.tu && x.date);
      if (rep.length) {
        const tuIds = [...new Set(rep.map((x: any) => x.tu))];
        const [{ data: pos }, { data: dn }] = await Promise.all([
          admin.from('tutor_payouts').select('tutor_id,period_end,paid_at').eq('paid', true).in('tutor_id', tuIds),
          admin.from('sessions').select('id,student_id,tutor_id,scheduled_at,status').in('tutor_id', tuIds).in('status', ['done', 'scheduled']).gte('scheduled_at', new Date(now.getTime() - 120 * 864e5).toISOString()),
        ]);
        const cut: Record<string, string> = {};
        (pos || []).forEach((p: any) => { const d = p.period_end || (p.paid_at && cairoParts(new Date(p.paid_at)).date); if (d && (!cut[p.tutor_id] || d > cut[p.tutor_id])) cut[p.tutor_id] = d; });
        const month1 = nowC.date.slice(0, 8) + '01';
        // الحصص اللي هتبقى "تمت" بعد تنفيذ الكارت ده
        const willDone = new Set(actions.filter((x: any) => x.op === 'set_status' && x.status === 'done').map((x: any) => x.session_id));
        const adds = actions.filter((x: any) => x.op === 'add_session');
        const seen = new Set<string>();
        for (const x of rep.sort((a: any, b: any) => a.date.localeCompare(b.date) || a.n - b.n)) {
          const k = x.stu + '|' + x.tu; if (seen.has(k + x.n)) continue; seen.add(k + x.n);
          const c0 = cut[x.tu];
          const inRange = (d: string) => (c0 ? d > c0 : d >= month1) && d <= x.date;
          const have = (dn || []).filter((s: any) => s.student_id === x.stu && s.tutor_id === x.tu && (s.status === 'done' || willDone.has(s.id)) && inRange(cairoParts(new Date(s.scheduled_at)).date)).length
            + adds.filter((a: any) => a.student_id === x.stu && a.tutor_id === x.tu && inRange(a.date)).length;
          if (have === x.n) continue;
          const sn = stuBy.get(x.stu)?.name || '', tn = tutBy.get(x.tu)?.name || '';
          const from = c0 ? `من بعد آخر حساب (${c0.slice(8)}/${Number(c0.slice(5, 7))})` : 'من أول الشهر';
          warnings.push(have < x.n
            ? `🔢 ${sn} مع ${tn}: التقرير بيقول الحصة رقم ${x.n} — وعندنا ${have} بس ${from}. غالباً فيه ${x.n - have === 1 ? 'حصة ناقصة' : (x.n - have) + ' حصص ناقصين'} ما اتسجلتش قبل دي — راجع التقارير اللي فاتت.`
            : `🔢 ${sn} مع ${tn}: التقرير بيقول الحصة رقم ${x.n} — وعندنا ${have} ${from}. يا إما المعلمة بدأت العدّ من بدري، يا إما فيه حصة متسجلة زيادة.`);
        }
      }
    } catch (e) { console.error('report_no', e); }

    // ---------- مراجعة سطر بسطر: كل سطر فيه طالب لازم يتعمل له حاجة، والساعة ليها مصدر ----------
    // (17/12: "فطوم — إنجليزي — مس حنين" اتشال من غير أي تنبيه لأن الموديل افتكره نفس حصة الوليد مع نفس المعلمة،
    //  وساعات اتحطت من غير ما تتقال ولا تكون في الجدول)
    try {
      const isQ = /[؟?]/.test(text) && !actions.length;
      const TUT_RX = /(^|\s)(مس|ميس|مستر|استاذ|أستاذ|الاستاذ|الأستاذ|استاذه|أستاذة|أ\.|د\.|دكتور|دكتوره|دكتورة)\s*\S+(\s+(?!—|-|–)\S+)?/g;
      const words = (l: string) => l.split(/[\s—–\-،,.:;()]+/).map(nz).filter(Boolean).map(w => [w, w.replace(/^ال/, ''), w.replace(/^و/, ''), w.replace(/^وال/, '')]).flat();
      const stuOf = (l: string) => { const ln = nz(l), ws = new Set(words(l));
        return stuList.filter((st: any) => nameParts(st.name).some(x => x.length > 1 && (ws.has(x) || (x.length > 4 && ln.includes(x)))) || (NICK[bare(st.name)] || []).some(n => ws.has(nz(n)))); };
      const MONEY = /حول|حوّل|تحويل|درهم|ريال|جنيه|وصل|انستا|محفظ|رسوم|راتب|مرتب|خصم|دفع|حوال|ويسترن|تاب ?تاب|taptap|برق|جروب|لينك|رقم|chat\.whatsapp|https?:|01\d{9}|\+?20\d{9,}/i;
      const lines = isQ ? [] : text.split(/\n+/).map(l => l.trim()).filter(l => l.length > 3 && !/^(حصص|جدول|تقرير)\s/.test(l) && !MONEY.test(l));
      const hasTime = (l: string) => /[0-9٠-٩]|الصبح|صباح|الضهر|الظهر|العصر|المغرب|العشا|بليل|بالليل|مساء|الساعه|الساعة|الثابت|زي كل|نفس معاد|نفس ميعاد/.test(l);
      const askedTxt = (warnings.join('\n') + '\n' + [...extraChoices, ...(out.choices || [])].map((c: any) => (c?.question || '') + ' ' + (c?.options || []).join(' ')).join('\n') + '\n' + (out.questions || []).join('\n'));
      const sameStu = (x: any, st: any) => x.student_id === st.id || nz(x.student_name || '') === nz(st.name);
      const subjMatch = (lk: string, s: string) => !lk || !subjKey(s) || subjKey(s) === lk || (SCI.has(lk) && SCI.has(subjKey(s)));
      const knownTimes = (sid: string, tid: string) => new Set([...(recent || []), ...(lastWeek || []), ...(win || [])].filter((r: any) => r.student_id === sid && r.tutor_id === tid).map((r: any) => cairoParts(new Date(r.scheduled_at)).time));
      const missed: string[] = [];
      for (const l of lines) {
        const sts = stuOf(l.replace(TUT_RX, ' '));
        if (!sts.length) continue;
        const lk = subjKey(l);
        for (const st of sts) {
          const acts = actions.filter((x: any) => sameStu(x, st) && subjMatch(lk, x.subject || ''));
          const done = acts.length || already.some((x: any) => nz(x.student_name || '') === nz(st.name) && subjMatch(lk, x.subject || ''))
            || askedTxt.includes(bare(st.name).split(' ')[0]) || nameParts(st.name).some(x => nz(askedTxt).includes(x)) || (out.new_students || []).some((n: any) => nz(n?.name || '') === nz(st.name));
          if (!done) { missed.push(l); continue; }
          // ساعة من غير مصدر: السطر مفيهوش ساعة، ومش في مواعيد الطالب مع المعلم ده قبل كده → نسأل بدل ما نخمّن
          if (!confirmed && !hasTime(l)) for (const a of acts.filter((x: any) => x.op === 'add_session')) {
            if (knownTimes(a.student_id, a.tutor_id).has(a.time)) continue;
            const kt = [...knownTimes(a.student_id, a.tutor_id)].sort();
            const dd = a.date === nowC.date ? 'النهارده' : `يوم ${a.date.slice(8)}/${Number(a.date.slice(5, 7))}`;
            const base = `قصدي ${a.student_name} ${a.subject || ''} مع ${tTitle(a.tutor_name)} ${dd}`;
            actions = actions.filter((x: any) => x !== a); blocked++;
            warnings.push(`❓ ${a.student_name} مع ${tTitle(a.tutor_name)}: الساعة ما اتقالتش ومش لاقيها في مواعيدهم — ما سجّلتهاش، اختار الساعة أو اكتبها 👇`);
            extraChoices.push({ question: `${a.student_name} ${a.subject || ''} مع ${tTitle(a.tutor_name)} ${dd}: الساعة كام؟`, options: [...new Set([a.time, ...kt.slice(-2)])].slice(0, 3).map(t => `${base} الساعة ${t} (${a.duration_minutes} دقيقة)`) });
          }
        }
      }
      for (const l of [...new Set(missed)].slice(0, 4)) {
        blocked++;
        warnings.push(`⚠️ السطر ده ما اتعملّوش أي حاجة: «${l.slice(0, 120)}» — ما اتسجلش. دوس تحت أسجّله لوحده 👇`);
        extraChoices.push({ question: `«${l.slice(0, 80)}» ما اتسجلش — أسجّله؟`, options: [`سجّل السطر ده لوحده — حصة مستقلة للطالب ده (مش نفس حصة أخوه/أخته): ${l.slice(0, 200)}`] });
      }
    } catch (e) { console.error('line-check', e); }

    // ---------- 💰 عمليات الإدارة: دفعات الأسر، تحويلات المعلمين، مصروفات، خصومات، بيانات تواصل ----------
    if (isAdmin) try {
      const recentDays = (d: string) => (now.getTime() - new Date(d).getTime()) / 864e5;
      for (const o of (out.admin_ops || []).slice(0, 12)) {
        const fam = o.family ? famBy.get(fId.get(o.family) || '') : null, tu = o.tutor ? tutBy.get(tId.get(o.tutor) || '') : null;
        const base: any = { op: o.kind, note: o.note || null };
        if (o.kind === 'family_payment' || o.kind === 'family_discount') {
          if (!fam || !(Number(o.amount) > 0)) { warnings.push('💰 ما قدرتش أحدد الأسرة أو المبلغ في دفعة — اكتبها تاني باسم الأسرة والمبلغ'); continue; }
          const due = famBal.get(fam.id) || 0;
          const a: any = { ...base, family_id: fam.id, family_name: fam.name, currency: fam.currency, amount: Math.round(Number(o.amount) * 100) / 100, due_before: due,
            received_egp: o.kind === 'family_payment' && Number(o.received_egp) > 0 ? Number(o.received_egp) : null, method: o.method || null, recv_how: o.recv_how || 'direct', paid_date: /^\d{4}-\d{2}-\d{2}$/.test(o.date || '') ? o.date : nowC.date };
          const dup = recentTx.find((x: any) => x.family_id === fam.id && Math.abs(Number(x.amount) - a.amount) < 0.01 && x.type === (o.kind === 'family_discount' ? 'discount' : 'payment') && recentDays(x.created_at) < 4);
          if (dup) { a._unchk = true; warnings.push(`⚠️ ${fam.name}: فيه ${o.kind === 'family_discount' ? 'خصم' : 'دفعة'} ${a.amount} ${fam.currency} متسجلة يوم ${cairoParts(new Date(dup.created_at)).date} — غالباً اتسجلت قبل كده (من محادثة تانية؟). شلت علامة ✓`); }
          if (o.kind === 'family_payment' && a.amount > due + 1 && due >= 0) warnings.push(`💰 ${fam.name} دافعة ${a.amount} ${fam.currency} وعليها ${due} بس — الزيادة هتبقى رصيد ليها. اتأكد من المبلغ.`);
          if (o.kind === 'family_payment' && a.recv_how === 'cash_egp') warnings.push(`💵 ${fam.name}: الحوالة دي استلام كاش بالجنيه — هعلّم الأسرة علشان الفواتير الجاية تطلب التحويل على الحساب أو المحفظة.`);
          actions.push(a);
        } else if (o.kind === 'tutor_payout') {
          if (!tu || !(Number(o.amount) > 0)) { warnings.push('💰 ما قدرتش أحدد المعلم أو المبلغ في تحويل — اكتبه تاني باسم المعلم والمبلغ'); continue; }
          const due = tutDue.get(tu.id) || 0, amt = Math.round(Number(o.amount) * 100) / 100;
          const a: any = { ...base, tutor_id: tu.id, tutor_name: tu.name, amount: amt, due_before: due, fee_egp: Number(o.fee_egp) > 0 ? Number(o.fee_egp) : null, method: o.method || null, dest: o.dest || null, paid_date: /^\d{4}-\d{2}-\d{2}$/.test(o.date || '') ? o.date : nowC.date };
          const dup = recentPo.find((x: any) => x.tutor_id === tu.id && Math.abs(Number(x.total_egp) - amt) < 5.01 && recentDays(x.created_at) < 4);
          if (dup) { a._unchk = true; warnings.push(`⚠️ ${tu.name}: فيه تحويل ${dup.total_egp} ج متسجل يوم ${cairoParts(new Date(dup.created_at)).date} — غالباً اتسجل قبل كده. شلت علامة ✓`); }
          else if (due <= 0.5) { a._unchk = true; warnings.push(`⚠️ ${tu.name} حسابها متسوّي (مفيش مستحق) — التحويل ده هيبقى مقدّم. شلت علامة ✓، علّمها لو ده مقصود.`); }
          else if (amt > due + 5.01) warnings.push(`💰 ${tu.name}: المستحق ${due} ج والتحويل ${amt} ج — الفرق ${Math.round((amt - due) * 100) / 100} هيبقى مقدّم ليها. اتأكد.`);
          else if (amt < due - 0.5) warnings.push(`💰 ${tu.name}: المستحق ${due} ج والتحويل ${amt} ج — هيفضل ليها ${Math.round((due - amt) * 100) / 100} ج (تحويل جزئي على أقدم الحصص).`);
          actions.push(a);
        } else if (o.kind === 'expense') {
          if (!(Number(o.amount) > 0)) continue;
          actions.push({ ...base, category: ['salary', 'fees', 'marketing', 'rounding', 'other'].includes(o.category) ? o.category : 'other', payee: o.payee || tu?.name || '', amount: Math.round(Number(o.amount) * 100) / 100,
            period_month: /^\d{4}-\d{2}$/.test(o.period_month || '') ? o.period_month + '-01' : nowC.date.slice(0, 8) + '01', paid_date: /^\d{4}-\d{2}-\d{2}$/.test(o.date || '') ? o.date : nowC.date });
        } else if (o.kind === 'tutor_contact') {
          if (!tu) { warnings.push('📇 ما عرفتش المعلم اللي بياناته اتبعتت — اكتب اسمه'); continue; }
          const f = tutFull.get(tu.id) || {}; const patch: any = {};
          const ph = String(o.phone || '').replace(/[^\d+]/g, '').replace(/^\+/, ''); if (ph.length >= 10) patch.phone = ph.replace(/^0(?=1\d{9}$)/, '20');
          const grpL = String(o.whatsapp_group || '').match(/https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]+/); if (grpL) patch.whatsapp_group = grpL[0];
          if (/^https?:\/\//.test(o.meeting_link || '') && !/chat\.whatsapp/.test(o.meeting_link)) patch.meeting_link = o.meeting_link.trim();
          if (o.new_name && String(o.new_name).trim().length > 2) patch.name = /^(أ|د|م)\./.test(o.new_name.trim()) ? o.new_name.trim() : 'أ. ' + String(o.new_name).trim().replace(/^(مس|ميس|مستر)\s*/, '');
          let payAdd: any = null; const pn = String(o.pay_number || '').replace(/[^\d]/g, '');
          if (pn.length >= 10 && ['wallet', 'instapay', 'bank'].includes(o.pay_type)) payAdd = { t: o.pay_type, v: pn };
          if (!Object.keys(patch).length && !payAdd) continue;
          actions.push({ ...base, tutor_id: tu.id, tutor_name: tu.name, patch, pay_add: payAdd, old: { phone: f.phone || null, whatsapp_group: f.whatsapp_group || null, meeting_link: f.meeting_link || null, name: tu.name.replace(/\s*\(.*?\)$/, ''), pay_methods: f.pay_methods || null } });
        } else if (o.kind === 'family_contact') {
          if (!fam) { warnings.push('📇 ما عرفتش الأسرة اللي بياناتها اتبعتت — اكتب اسمها'); continue; }
          const patch: any = {};
          const ph = String(o.phone || '').replace(/[^\d]/g, ''); if (ph.length >= 9) patch.whatsapp = ph;
          const grpL = String(o.whatsapp_group || '').match(/https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]+/); if (grpL) patch.whatsapp_group = grpL[0];
          if (o.acquisition) patch.acquisition = String(o.acquisition).slice(0, 120);
          if (!Object.keys(patch).length) continue;
          actions.push({ ...base, family_id: fam.id, family_name: fam.name, patch });
        }
      }
    } catch (e) { console.error('admin_ops', e); }

    // ---------- حصص عدّى ميعادها ولسه «مجدولة» في نفس اليوم اللي اتكلمنا عنه ومش في الرسالة ----------
    try {
      const days = new Set(actions.filter((a: any) => (a.op === 'set_status' || (a.op === 'add_session' && a.status === 'done')) && a.date && a.date <= nowC.date).map((a: any) => a.date));
      const touched = new Set(actions.map((a: any) => a.session_id).filter(Boolean));
      const open = (win || []).filter((x: any) => x.status === 'scheduled' && new Date(x.scheduled_at).getTime() < now.getTime() && days.has(cairoParts(new Date(x.scheduled_at)).date) && !touched.has(x.id) && !mentioned(stuBy.get(x.student_id)));
      if (open.length && !/الباقي|كله تمام/.test(text)) warnings.push(`📌 لسه مفتوحة في نفس اليوم ومش في رسالتك: ${open.slice(0, 6).map((x: any) => `${stuBy.get(x.student_id)?.name || ''} ${x.subject || ''} مع ${tTitle(tutBy.get(x.tutor_id)?.name || '')} ${cairoParts(new Date(x.scheduled_at)).time}`).join('، ')}${open.length > 6 ? ' …' : ''} — اتعملت ولا اتلغت؟`);
    } catch (e) { console.error('open-check', e); }

    const tutNames = (tutors || []).map((t: any) => nz(String(t.name).replace(/^(أ|د|م)\.\s*/, '').replace(/\s*\(.*?\)/g, '')));
    const newTutors = (out.new_tutors || []).filter((t: any) => t?.name && !tutNames.includes(nz(String(t.name).replace(/^(مس|ميس|مستر|أ\.|د\.)\s*/, '')))).slice(0, 5);
    const stuNames = new Set((students || []).flatMap((x: any) => nameParts(x.name)));
    const newStudents = (out.new_students || []).filter((x: any) => x?.name && !stuNames.has(nz(x.name))).slice(0, 5)
      .map((x: any) => ({ name: x.name, family_hint: x.family_hint || null, grade: x.grade || null, subject: x.subject || null, trial: !!x.trial, tutor_name: x.tutor ? tutBy.get(tId.get(x.tutor) || '')?.name || null : null }));
    const choices = [...extraChoices, ...(out.choices || [])].filter((c: any) => c?.question && Array.isArray(c.options) && c.options.length).slice(0, 8).map((c: any) => ({ question: c.question, options: c.options.slice(0, 4) }));
    // الرد ما يقولش "هسجّل" لحاجة اتوقفت عشان محتاجة تأكيد
    let reply = out.reply || '';
    if (blocked) reply = actions.length ? `جهزت الباقي في الكارت، بس فيه ${blocked === 1 ? 'حاجة' : blocked + ' حاجات'} محتاج أتأكد منها منك قبل ما أسجّلها 👇` : `محتاج أتأكد منك من ${blocked === 1 ? 'حاجة' : blocked + ' حاجات'} قبل ما أسجّل 👇`;
    return json({ reply, questions: out.questions || [], choices, new_tutors: newTutors, new_students: newStudents, actions, warnings, already, ...(body.debug ? { raw: out } : {}) });
  } catch (e) {
    return json({ error: String(e?.message || e).slice(0, 300) }, 500);
  }
});
