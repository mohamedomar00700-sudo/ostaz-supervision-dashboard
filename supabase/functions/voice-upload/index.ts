// 📥 استلام أصوات صقّور الجاهزة (بتتولّد بره — Colab أو GitHub — بأصوات مايكروسوفت) وحفظها في lesson-audio/v
// محمي بكود مؤقت (app_secrets: voice_upload_code + voice_upload_until)، وبيقبل بس بصمات جمل موجودة فعلاً في الرحلات
import { createClient } from 'npm:@supabase/supabase-js@2';
const clean = (s: string) => String(s || '').replace(/^[#\-•\s]+/, '').trim();
const norm = (s: string) => String(s || '').replace(/[•→↔✓✗⚡🔊]/g, ' ').replace(/\s+/g, ' ').trim();
const PRON_W: Record<string, string> = { 'زي': 'زَيّ', 'تقدر': 'تِقدر', 'يقدر': 'يِقدر', 'نقدر': 'نِقدر', 'أقدر': 'أَقدر', 'تقدرش': 'تِقدرش', 'يقدروش': 'يِقدروش', 'تقدروا': 'تِقدروا', 'يقدروا': 'يِقدروا',
  'معاك': 'مَعاك', 'معاكي': 'مَعاكي', 'معايا': 'مَعايا', 'معاه': 'مَعاه', 'معاها': 'مَعاها', 'معانا': 'مَعانا', 'معاكم': 'مَعاكم', 'معاهم': 'مَعاهم' };
// ب المضارع المصري (بيكتب / بتنقل / بنشوف) → بِ — ما عدا أسماء بتبدأ بنفس الحروف
const PRON_NOT = /^(بين|بينما|بينه|بينها|بينهم|بينهما|بيننا|بينكم|بيت|بيوت|بيئ.*|بيد|بيض.*|بيان.*|بيع|بيه|بي|بنت|بنات|بناء|بنية|بنك|بنوك|بنزين|بنفس.*|بنمط|بنتيجة|بتاع.*|بترتيب|بتركيز|بتول)$/;
const pronWord = (w: string) => { const m = w.match(/^([وف]?)(.*)$/)!, p = m[1], x = m[2];
  if (PRON_W[x]) return p + PRON_W[x];
  if (/^ب[تين][\u0621-\u064A]{2,}$/.test(x) && !PRON_NOT.test(x)) return p + 'بِ' + x.slice(1);
  return w; };
const pron = (s: string) => String(s || '').replace(/[\u0621-\u064A]+/g, pronWord); // لازم تطابق js/lesson.js
const fnv = (s: string) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16); };
const isEn = (t: string) => /[a-z]/i.test(t) && !/[\u0600-\u06FF]/.test(t);
function lines(c: any): string[] {
  const out: string[] = [];
  String(c.summary || '').split('\n').forEach((r: string) => { const l = r.trim(); if (!l || l.startsWith('#')) return; out.push(clean(l)); });
  String(c.example || '').split('\n').map((x: string) => x.trim()).filter(Boolean).forEach((x: string) => out.push(x));
  (c.questions || []).forEach((q: any) => { if (q.q) out.push(q.q); if (q.why) out.push(q.why); });
  return [...new Set(out.map(norm).filter(Boolean))];
}
// جمل صقّور الثابتة (لازم تفضل نفس القايمة اللي في js/lesson.js → LES_UI)
const UI = ["برافو عليك، خلصت الرحلة زي البطل.","ممتاز، ولا غلطة واحدة.","ثلاث نجوم، أنا فخور بيك.","شغل حلو، كمل كده.","كويس جدا، المرة الجاية هتجيبها كلها.","برافو، جرب تاني علشان تاخد ثلاث نجوم.","أنا معاك","اربط كل كلمة بمعناها","Match each word with its meaning","برافو","هايل","عاش يا بطل","ممتاز","صح كده","إجابة جميلة","قريبة، شوف كده","مش مشكلة، تعالى نشوف","ولا يهمك، ركز معايا","ثلاثة ورا بعض، إنت نار"].map(norm);
const J = (o: any, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });
Deno.serve(async (req) => {
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: s } = await sb.from('app_secrets').select('key,value').in('key', ['voice_upload_code', 'voice_upload_until']);
  const m = Object.fromEntries((s || []).map((x: any) => [x.key, x.value]));
  if (!m.voice_upload_code || req.headers.get('x-upload-code') !== m.voice_upload_code || !(new Date(m.voice_upload_until) > new Date())) return J({ error: 'unauthorized' }, 401);
  const { data: cs } = await sb.from('curriculum_content').select('lesson_id,summary,example,questions').eq('status', 'live');
  const where: Record<string, string[]> = {}, text: Record<string, string> = {};
  for (const c of cs || []) for (const t0 of lines(c)) { const t = pron(t0), k = fnv(t); (where[k] ||= []).push(c.lesson_id); text[k] = t; }
  const done = new Set<string>(); // بالصفحات — السيرفر بيرجّع 1000 صف بالكتير في المرة
  for (let i = 0; ; i += 1000) { const { data: h } = await sb.from('curriculum_audio').select('k').order('k').range(i, i + 999); (h || []).forEach((x: any) => done.add(x.k)); if (!h || h.length < 1000) break; }
  for (const t0 of UI) { const t = pron(t0), k = fnv(t); where[k] ||= []; text[k] = t;
    if (req.method === 'GET') { const { data: f } = await sb.storage.from('lesson-audio').list('v', { search: k }); if ((f || []).some((x: any) => x.name === `${k}.mp3`)) done.add(k); } }
  if (req.method === 'GET') return J({ todo: Object.keys(text).filter(k => !done.has(k)).map(k => ({ k, t: text[k], v: isEn(text[k]) ? 'en-US-GuyNeural' : 'ar-EG-ShakirNeural' })) });
  const k = req.headers.get('x-key') || '';
  if (!where[k]) return J({ error: 'unknown key' }, 400);
  const buf = new Uint8Array(await req.arrayBuffer());
  const mp3 = buf.length > 1000 && buf.length < 600000 && ((buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0));
  if (!mp3) return J({ error: 'bad audio' }, 400);
  const up = await sb.storage.from('lesson-audio').upload(`v/${k}.mp3`, buf, { contentType: 'audio/mpeg', upsert: true, cacheControl: '31536000' });
  if (up.error) return J({ error: up.error.message }, 500);
  const voice = isEn(text[k]) ? 'en-US-GuyNeural' : 'ar-EG-ShakirNeural';
  if (where[k].length) await sb.from('curriculum_audio').upsert(where[k].map(lid => ({ lesson_id: lid, k, voice })));
  return J({ ok: true });
});
