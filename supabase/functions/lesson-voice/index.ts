// 🔊 صوت صقّور — أصوات مايكروسوفت العصبية (نفس أصوات القراءة بصوت عالٍ في Edge) — بيحفظ mp3 لكل جملة في lesson-audio/v
// بيشتغل كل دقيقة من pg_cron لحد ما كل جمل الرحلات تاخد صوت، وأي درس جديد بياخد صوته لوحده
import { createClient } from 'npm:@supabase/supabase-js@2';
import { synth } from './edge.ts';
const AR_VOICE = 'ar-EG-ShakirNeural', EN_VOICE = 'en-US-GuyNeural';
// نفس حساب التطبيق بالظبط (js/lesson.js)
const clean = (s: string) => String(s || '').replace(/^[#\-•\s]+/, '').trim();
const norm = (s: string) => String(s || '').replace(/[•→↔✓✗⚡🔊]/g, ' ').replace(/\s+/g, ' ').trim();
const fnv = (s: string) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16); };
const isEn = (t: string) => /[a-z]/i.test(t) && !/[\u0600-\u06FF]/.test(t);
function lines(c: any): string[] {
  const out: string[] = [];
  String(c.summary || '').split('\n').forEach((r: string) => { const l = r.trim(); if (!l || l.startsWith('#')) return; out.push(clean(l)); });
  String(c.example || '').split('\n').map((x: string) => x.trim()).filter(Boolean).forEach((x: string) => out.push(x));
  (c.questions || []).forEach((q: any) => { if (q.q) out.push(q.q); if (q.why) out.push(q.why); });
  return [...new Set(out.map(norm).filter(Boolean))];
}
Deno.serve(async (req) => {
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: sec } = await sb.from('app_secrets').select('value').eq('key', 'cron_secret').maybeSingle();
  if (!sec?.value || req.headers.get('x-cron-secret') !== sec.value) return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401 });
  let body: any = {}; try { body = await req.json(); } catch (_) {}
  const win = Math.floor(Date.now() / 1000); const { data: tk } = await sb.from('tts_tokens').select('tok').eq('win', win - win % 300).maybeSingle();
  if (!tk?.tok) return new Response(JSON.stringify({ ok: false, reason: 'no_token' }), { headers: { 'Content-Type': 'application/json' } });
  const gec = tk.tok;
  if (body.test) { try { const b = await synth(body.test, isEn(body.test) ? EN_VOICE : AR_VOICE, gec);
      if (body.save) await sb.storage.from('lesson-audio').upload(`test/${body.save}.mp3`, b, { contentType: 'audio/mpeg', upsert: true });
      return new Response(JSON.stringify({ ok: true, bytes: b.length })); } catch (e) { return new Response(JSON.stringify({ ok: false, err: String(e) })); } }
  const { data: cs, error } = await sb.from('curriculum_content').select('lesson_id,summary,example,questions').eq('status', 'live');
  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  const { data: have } = await sb.from('curriculum_audio').select('lesson_id,k');
  const rowDone = new Set((have || []).map((h: any) => h.lesson_id + '/' + h.k)), fileDone = new Set((have || []).map((h: any) => h.k));
  const need: { lid: string; t: string; k: string }[] = [];
  for (const c of cs || []) for (const t of lines(c)) { const k = fnv(t); if (!rowDone.has(c.lesson_id + '/' + k)) need.push({ lid: c.lesson_id, t, k }); }
  let made = 0, linked = 0; const fails: string[] = []; const t0 = Date.now();
  for (const it of need) {
    if (Date.now() - t0 > (body.budget || 100000)) break;
    const voice = isEn(it.t) ? EN_VOICE : AR_VOICE;
    if (!fileDone.has(it.k)) {
      try { const buf = await synth(it.t, voice, gec, isEn(it.t) ? '-8%' : '-4%');
        if (buf.length < 800) throw new Error('small');
        const up = await sb.storage.from('lesson-audio').upload(`v/${it.k}.mp3`, buf, { contentType: 'audio/mpeg', upsert: true, cacheControl: '31536000' });
        if (up.error) throw new Error(up.error.message); fileDone.add(it.k); made++;
      } catch (e) { fails.push(String(e).slice(0, 80)); if (fails.length > 5) break; continue; }
    }
    await sb.from('curriculum_audio').upsert({ lesson_id: it.lid, k: it.k, voice }); linked++;
  }
  return new Response(JSON.stringify({ ok: true, made, linked, pending: need.length - linked, fails }), { headers: { 'Content-Type': 'application/json' } });
});
