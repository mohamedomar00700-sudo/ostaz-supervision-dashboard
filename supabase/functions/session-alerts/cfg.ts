// تحميل الإعدادات والمفاتيح من app_secrets (ملف صغير لوحده)
import { createClient } from 'npm:@supabase/supabase-js@2';
export const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } });
export async function loadCfg(admin: any) {
  const { data, error } = await admin.from('app_secrets').select('key,value');
  if (error) return { err: error.message, S: {} as any, vapid: null as any };
  const S: any = Object.fromEntries((data || []).map((r: any) => [r.key, r.value]));
  return { err: null, S, vapid: { publicKey: S.vapid_public, privateKey: S.vapid_private, subject: S.vapid_subject } };
}
export const isCron = (req: Request, S: any) => !!S.cron_secret && req.headers.get('x-cron-secret') === S.cron_secret;
export const ackKey = (S: any) => S.cron_secret;
export async function userOf(req: Request) { const t = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, ''); const { data } = await admin.auth.getUser(t); return data?.user || null; }
