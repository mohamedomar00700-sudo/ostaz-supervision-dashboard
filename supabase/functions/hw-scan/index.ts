// 🔒 فحص ملفات الواجب قبل ما توصل للمعلم: جيميناي بيقرا كل الكلام اللي في الصور/PDF ويفرّغ التسجيلات الصوتية،
// ولو فيه أي بيانات تواصل (رقم بأي شكل، إيميل، لينك، حساب سوشيال، QR، "كلمني"…) → flagged ويروح للمشرف يراجعه
import { createClient } from 'npm:@supabase/supabase-js@2';
import { encodeBase64 } from 'jsr:@std/encoding@1/base64';
import { sendWebPush } from './webpush.js';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'Content-Type': 'application/json' } });
const MIME: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', heif: 'image/heif', pdf: 'application/pdf',
  mp3: 'audio/mp3', m4a: 'audio/mp4', mp4: 'audio/mp4', aac: 'audio/aac', webm: 'audio/webm', ogg: 'audio/ogg', wav: 'audio/wav' };

let _models: string[] | null = null;
async function flashModels(k: string) {
  if (_models) return _models;
  try { const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': k } });
    const j = await r.json(), ver = (n: string) => Number((n.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || 0);
    _models = (j.models || []).filter((m: any) => (m.supportedGenerationMethods || []).includes('generateContent')).map((m: any) => String(m.name).replace(/^models\//, ''))
      .filter((n: string) => /^gemini-[\d.]+-flash(-\d+)?$/.test(n)).sort((a: string, b: string) => ver(b) - ver(a));
  } catch { _models = []; }
  return _models!;
}

const PROMPT = `You are the safety checker of an online tutoring academy. Students upload homework (photos, PDFs, voice notes) that will be shown to their tutor.
STRICT RULE: tutors and families must NEVER exchange contact details or arrange contact outside the academy.
Look at EVERY attached file carefully: read all handwritten/printed text in images and PDFs (including margins, corners, stickers, small text), and transcribe every voice note fully (Arabic/Egyptian/Gulf dialect or English).
Set "flag" = true if ANY of these appears anywhere:
- a phone number in ANY form: digits (Latin or Arabic-Indic ٠١٢), spelled out in words ("zero one one…", "زيرو واحد…", "صفر"), split across lines/spaces/dashes, written vertically, mixed with letters, or dictated in audio, or partial numbers that look like a phone prefix + digits;
- an email address (even written as "at"/"dot"), a website/link/URL, a QR code or barcode;
- any social/messaging account or app mention used for contact: WhatsApp, Telegram, Instagram, Snapchat, Facebook, TikTok, Messenger, Viber, IMO, Botim, "@username";
- requests or offers to communicate or meet privately: "call me", "add me", "send me on WhatsApp", "كلمني", "رقمي", "ابعتلي على الخاص", private lessons, paying directly, home addresses;
- anything that tries to hide such information (codes, reversed digits, hints like "my number starts with 010").
Do NOT flag ordinary homework content: math numbers, equations, page/exercise numbers, dates, scores, prices in a word problem, short numbers.
Return JSON only. "reason" and "summary" must be short Egyptian Arabic. "evidence" = the exact suspicious text/words (or "" if none). "summary" = one line describing what the homework contains.`;
const SCHEMA = { type: 'OBJECT', properties: { flag: { type: 'BOOLEAN' }, reason: { type: 'STRING' }, evidence: { type: 'STRING' }, summary: { type: 'STRING' } }, required: ['flag', 'reason', 'evidence', 'summary'] };

Deno.serve(async (req) => {
  const { data: rows } = await db.from('app_secrets').select('key,value');
  const cfg = Object.fromEntries((rows || []).map((r: any) => [r.key, r.value])) as Record<string, string>;
  if (!cfg.cron_secret || req.headers.get('x-cron-secret') !== cfg.cron_secret) return json({ error: 'forbidden' }, 403);
  const body = await req.json().catch(() => ({}));
  // @ts-ignore EdgeRuntime
  EdgeRuntime.waitUntil(scan(cfg, String(body.id || '')));
  return json({ ok: true, queued: true }, 202);
});

async function scan(cfg: Record<string, string>, id: string) {
  const { data: h } = await db.from('homework_submissions').select('id,files,status,scan_status,scan_tries,note').eq('id', id).maybeSingle();
  if (!h || h.scan_status !== 'pending' || !(h.files || []).length) return;
  await db.from('homework_submissions').update({ scan_tries: (h.scan_tries || 0) + 1, scanned_at: new Date().toISOString() }).eq('id', id);
  try {
    const parts: any[] = [{ text: PROMPT + (h.note ? `\n\nStudent note: ${h.note}` : '') }];
    let total = 0;
    for (const f of h.files) {
      const { data: blob, error } = await db.storage.from('homework').download(f);
      if (error || !blob) throw new Error('download ' + f);
      const buf = new Uint8Array(await blob.arrayBuffer()); total += buf.length;
      if (total > 18e6) return await done(id, true, 'الملفات كبيرة على الفحص التلقائي — محتاجة مراجعة يدوية', '');
      const ext = (f.split('.').pop() || '').toLowerCase();
      parts.push({ text: `File: ${f.split('/').pop()}` }, { inline_data: { mime_type: MIME[ext] || blob.type || 'application/octet-stream', data: encodeBase64(buf) } });
    }
    const k = Deno.env.get('GEMINI_API_KEY') || cfg.gemini_api_key;
    const models = [...new Set([cfg.saqqour_model, ...(await flashModels(k))].filter(Boolean))].slice(0, 3);
    let last = '';
    for (const m of models) for (let tr = 0; tr < 2; tr++) {
      const think = /gemini-3/.test(m) ? { thinkingLevel: 'low' } : /2\.5-flash/.test(m) ? { thinkingBudget: 1024 } : null;
      let r: Response;
      try { r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: 'POST', signal: AbortSignal.timeout(90000),
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': k },
        body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { responseMimeType: 'application/json', responseSchema: SCHEMA, temperature: 0, ...(think ? { thinkingConfig: think } : {}) } }) });
      } catch { last += ` | ${m}: timeout`; break; }
      if (r.status === 429 || r.status === 503) { last += ` | ${m}: ${r.status}`; await new Promise(res => setTimeout(res, 5000)); continue; }
      if (!r.ok) { last += ` | ${m}: ${r.status} ${(await r.text()).slice(0, 120)}`; break; }
      const j = await r.json(), t = j?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || '').join('') || '';
      let o: any; try { o = JSON.parse(t); } catch { last += ` | ${m}: bad json`; break; }
      return await done(id, !!o.flag, o.flag ? `${o.reason || 'فيه بيانات تواصل'}${o.evidence ? ` — «${String(o.evidence).slice(0, 200)}»` : ''}` : (o.summary || 'سليم'), m);
    }
    throw new Error(last || 'gemini failed');
  } catch (e) {
    await db.from('homework_submissions').update({ scan_note: 'خطأ في الفحص: ' + String((e as Error).message || e).slice(0, 300) }).eq('id', id);
  }
}
async function done(id: string, flag: boolean, note: string, model: string) {
  await db.from('homework_submissions').update({ scan_status: flag ? 'flagged' : 'clean', scan_note: note.slice(0, 500), scanned_at: new Date().toISOString() }).eq('id', id).eq('scan_status', 'pending');
  if (flag) { // 🔔 إشعار للمشرفين
    try {
      const { data: rows } = await db.from('app_secrets').select('key,value').in('key', ['vapid_public', 'vapid_private', 'vapid_subject']);
      const S = Object.fromEntries((rows || []).map((r: any) => [r.key, r.value]));
      const { data: h } = await db.from('homework_submissions').select('students(name), tutors(name)').eq('id', id).maybeSingle();
      const { data: sups } = await db.from('supervisors').select('id').eq('active', true);
      const { data: subs } = await db.from('push_subscriptions').select('*').in('user_id', (sups || []).map((x: any) => x.id));
      const payload = JSON.stringify({ title: `⚠️ واجب محتاج مراجعة — ${(h as any)?.students?.name || ''}`, body: `${note.slice(0, 200)}\nالواجب اتوقف ومش هيوصل لـ${(h as any)?.tutors?.name || 'المعلم'} غير لما تعدّيه.`, tag: 'hwf-' + id, url: './?hwreview=1', requireInteraction: true });
      await Promise.all((subs || []).map((s: any) => sendWebPush({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { publicKey: S.vapid_public, privateKey: S.vapid_private, subject: S.vapid_subject }, { ttl: 86400, urgency: 'high' }).catch(() => null)));
    } catch { /* */ }
  }
  console.log('hw-scan', id, flag ? 'FLAG' : 'clean', model, note.slice(0, 120));
}
