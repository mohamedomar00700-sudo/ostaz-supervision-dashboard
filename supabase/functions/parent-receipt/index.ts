// Supabase Edge Function: parent-receipt — ولي الأمر بيرفع إيصال التحويل من البوابة (لينك الأسرة هو الصلاحية)
// الصورة بتتحفظ في receipts/<family>/… وبتتسجل "دفعة مستنية تأكيد" + إشعار للمشرفين
import { createClient } from 'npm:@supabase/supabase-js@2';
import { sendWebPush } from './webpush.js';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const fd = await req.formData();
    const token = String(fd.get('token') || ''), file = fd.get('file') as File | null;
    const amount = Number(fd.get('amount') || 0) || null, currency = String(fd.get('currency') || '').slice(0, 5) || null, note = String(fd.get('note') || '').slice(0, 300) || null;
    if (!/^[A-Za-z0-9_-]{10,80}$/.test(token)) return json({ error: 'اللينك مش صحيح' }, 400);
    const { data: link } = await admin.from('parent_links').select('id,family_id,revoked,families(name)').eq('token', token).maybeSingle();
    if (!link || link.revoked) return json({ error: 'اللينك ده مش شغال — اطلبوا لينك جديد من الإشراف' }, 403);
    if (!file || !file.size) return json({ error: 'اختار صورة الإيصال' }, 400);
    if (file.size > 10 * 1048576) return json({ error: 'الصورة أكبر من 10 ميجا' }, 400);
    if (!/^(image\/|application\/pdf)/.test(file.type || '')) return json({ error: 'ارفع صورة أو PDF بس' }, 400);
    // حماية من التكرار: 5 إيصالات في الساعة بالكتير لكل أسرة
    const { count } = await admin.from('payment_claims').select('id', { count: 'exact', head: true }).eq('family_id', link.family_id).gte('created_at', new Date(Date.now() - 3600e3).toISOString());
    if ((count || 0) >= 5) return json({ error: 'اترفع إيصالات كتير — استنوا شوية أو كلّموا الإشراف' }, 429);
    const ext = (file.name.match(/\.[a-z0-9]{1,5}$/i) || [file.type === 'application/pdf' ? '.pdf' : '.jpg'])[0].toLowerCase();
    const path = `${link.family_id}/${Date.now()}${ext}`;
    const up = await admin.storage.from('receipts').upload(path, new Uint8Array(await file.arrayBuffer()), { contentType: file.type });
    if (up.error) return json({ error: up.error.message }, 500);
    const { data: claim, error } = await admin.from('payment_claims').insert({ family_id: link.family_id, link_id: link.id, amount, currency, note, file_path: path }).select('id').single();
    if (error) return json({ error: error.message }, 500);
    // إشعار للمشرفين
    const { data: rows } = await admin.from('app_secrets').select('key,value');
    const S = Object.fromEntries((rows || []).map((r: any) => [r.key, r.value]));
    const { data: sups } = await admin.from('supervisors').select('id,notify_prefs').eq('active', true);
    const ids = (sups || []).filter((x: any) => (x.notify_prefs || {}).claims !== false).map((x: any) => x.id);
    const { data: subs } = ids.length ? await admin.from('push_subscriptions').select('*').in('user_id', ids) : { data: [] };
    const vapid = { publicKey: S.vapid_public, privateKey: S.vapid_private, subject: S.vapid_subject };
    const payload = JSON.stringify({ title: `💳 ${(link as any).families?.name || 'أسرة'} رفعت إيصال دفع`, body: `${amount ? amount + ' ' + (currency || '') + ' — ' : ''}راجعه وأكّده من "دفعات مستنية تأكيد".`, tag: 'claim-' + claim.id, url: './', requireInteraction: true });
    await Promise.all((subs || []).map((s: any) => sendWebPush({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, vapid, { ttl: 86400, urgency: 'high' }).catch(() => null)));
    return json({ ok: true });
  } catch (e) { return json({ error: String((e as any)?.message || e).slice(0, 300) }, 500); }
});
