// صلاحيات صقّور ومفاتيحه — ملف صغير لوحده
import { createClient } from 'npm:@supabase/supabase-js@2';
export const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
export const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } });
export async function loadConfig(): Promise<Record<string, any>> {
  const { data } = await admin.from('app_secrets').select('key,value');
  return Object.fromEntries((data || []).map((r: any) => [r.key, r.value]));
}
export async function checkCaller(req: Request, S: Record<string, any>) {
  const cron = req.headers.get('x-cron-secret');
  if (cron && S.cron_secret && cron === S.cron_secret) return null;
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const { data: { user } } = await admin.auth.getUser(token);
  if (!user) return { status: 401, error: 'لازم تسجل دخول' };
  const { data: sup } = await admin.from('supervisors').select('active,role').eq('id', user.id).maybeSingle();
  if (!sup?.active) return { status: 403, error: 'الحساب ده مش مشرف مفعّل' };
  (req as any)._role = sup.role; // admin = صاحب الأكاديمية/الإدارة → صقّور بيقدر يسجّل فلوس وبيانات تواصل
  return null;
}
export const aiCred = (S: Record<string, any>) => Deno.env.get('GEMINI_API_KEY') || S.gemini_api_key || '';
export const gHeaders = (k: string) => ({ 'x-goog-api-key': k });
export const saveModel = (m: string) => { admin.from('app_secrets').upsert({ key: 'saqqour_model', value: m }).then(() => {}, () => {}); };
