// Supabase Edge Function: weekly-backup — نسخة احتياطية من بيانات الأكاديمية (JSON مضغوط) في Storage: backups/
// بتتنادى من الكرون (x-cron-secret) أو من أدمن من الإعدادات ("نسخة دلوقتي"). بنحتفظ بآخر 12 نسخة.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } });
// كل جداول البيانات — من غير الأسرار وسجلات التنبيهات واشتراكات الإشعارات
const TABLES = ['families', 'students', 'student_subjects', 'tutors', 'tutor_subjects', 'sessions', 'session_reports', 'session_acks',
  'family_transactions', 'tutor_payouts', 'expenses', 'family_history', 'finance_history', 'fx_rates', 'tutor_requests', 'tutor_nudges',
  'tutor_availability', 'tutor_busy', 'tutor_invites', 'occasions', 'relay_tasks', 'leads', 'parent_links', 'student_grade_log', 'supervisors', 'saqqour_log'];
const KEEP = 12;

async function dump(t: string) {
  const out: any[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await admin.from(t).select('*').range(from, from + 999);
    if (error) return { error: error.message, rows: out };
    out.push(...(data || []));
    if (!data || data.length < 1000) return { rows: out };
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const { data: sec } = await admin.from('app_secrets').select('value').eq('key', 'cron_secret').maybeSingle();
    const cron = req.headers.get('x-cron-secret');
    let by = 'cron';
    if (!(cron && sec?.value && cron === sec.value)) {
      const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
      const { data: { user } } = await admin.auth.getUser(token);
      if (!user) return json({ error: 'لازم تسجل دخول' }, 401);
      const { data: sup } = await admin.from('supervisors').select('active,role,name').eq('id', user.id).maybeSingle();
      if (!sup?.active || sup.role !== 'admin') return json({ error: 'النسخة الاحتياطية للأدمن بس' }, 403);
      by = sup.name || 'admin';
    }
    const at = new Date();
    const data: Record<string, any[]> = {}, counts: Record<string, number> = {}, errors: Record<string, string> = {};
    for (const t of TABLES) { const r = await dump(t); data[t] = r.rows; counts[t] = r.rows.length; if (r.error) errors[t] = r.error; }
    const body = JSON.stringify({ app: 'ostaz-online', version: 1, created_at: at.toISOString(), by, counts, errors, data });
    const gz = await new Response(new Blob([body]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
    const name = `ostaz-backup-${at.toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json.gz`;
    const { error: upErr } = await admin.storage.from('backups').upload(name, new Uint8Array(gz), { contentType: 'application/gzip', upsert: true });
    if (upErr) return json({ error: upErr.message }, 500);
    // نسيب آخر KEEP نسخ
    const { data: list } = await admin.storage.from('backups').list('', { limit: 100, sortBy: { column: 'name', order: 'desc' } });
    const old = (list || []).filter(f => f.name.startsWith('ostaz-backup-')).slice(KEEP).map(f => f.name);
    if (old.length) await admin.storage.from('backups').remove(old);
    return json({ ok: true, name, kb: Math.round(gz.byteLength / 1024), raw_kb: Math.round(body.length / 1024), counts, errors, removed: old.length });
  } catch (e) { return json({ error: String((e as any)?.message || e).slice(0, 300) }, 500); }
});
