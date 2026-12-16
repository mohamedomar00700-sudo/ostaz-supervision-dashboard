// 🎯 تمرين بعد الحصة: من تقرير المعلم ("اتشرح إيه") → 7 أسئلة اختيار من متعدد → Gemini يحلّها تاني لوحده
// ونسيب بس الأسئلة اللي الحل التاني طابق إجابتها (عشان مفيش سؤال إجابته غلط) → 5 أسئلة مسودة يراجعها المعلم
import { createClient } from 'npm:@supabase/supabase-js@2';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'Content-Type': 'application/json' } });
const EN_SUBJ = /إنجليزي|انجليزي|ماث|ساينس|فيزكس|كيمستري|بيولوجي|english|math|science|physics|chemistry|biology/i;

let _models: string[] | null = null;
async function flashModels(cfg: Record<string, string>) { // نفس طريقة صقّور: الموديلات المتاحة فعلاً للمفتاح
  if (_models) return _models;
  try { const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': Deno.env.get('GEMINI_API_KEY') || cfg.gemini_api_key } });
    const j = await r.json(), ver = (n: string) => Number((n.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || 0);
    _models = (j.models || []).filter((m: any) => (m.supportedGenerationMethods || []).includes('generateContent')).map((m: any) => String(m.name).replace(/^models\//, ''))
      .filter((n: string) => /^gemini-[\d.]+-flash(-lite)?(-\d+)?$/.test(n)).sort((a: string, b: string) => (/-lite/.test(a) ? 1 : 0) - (/-lite/.test(b) ? 1 : 0) || ver(b) - ver(a));
  } catch { _models = []; }
  return _models!;
}
async function gemini(cfg: Record<string, string>, prompt: string, schema: unknown, temperature: number) {
  const models = [...new Set([cfg.saqqour_model, ...(await flashModels(cfg))].filter(Boolean))].slice(0, 3);
  let last = '';
  for (const m of models) for (let tr = 0; tr < 2; tr++) {
    const think = /gemini-3/.test(m) || m === 'gemini-flash-latest' ? { thinkingLevel: 'low' } : /2\.5-flash/.test(m) ? { thinkingBudget: 512 } : null;
    let r: any;
    try { r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': Deno.env.get('GEMINI_API_KEY') || cfg.gemini_api_key }, signal: AbortSignal.timeout(55000),
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', responseSchema: schema, temperature, ...(think ? { thinkingConfig: think } : {}) } }) });
    } catch (e) { last += ` | ${m}: timeout`; break; }
    if (r.status === 429 || r.status === 503) { last += ` | ${m}: ${r.status}`; await new Promise(res => setTimeout(res, 6000)); continue; } // زحمة → نستنى ونعيد
    if (!r.ok) { last += ` | ${m}: ${r.status} ${(await r.text()).slice(0, 100)}`; break; }
    const j = await r.json(); const t = j?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || '').join('') || '';
    try { return JSON.parse(t); } catch { last += ` | ${m}: bad json`; break; }
  }
  throw new Error(last || 'gemini failed');
}

const GEN_SCHEMA = { type: 'OBJECT', properties: {
  title: { type: 'STRING', description: 'عنوان قصير للتمرين (3–6 كلمات)' },
  topic: { type: 'STRING', description: 'الدرس في جملة قصيرة' },
  usable: { type: 'BOOLEAN', description: 'false لو التقرير مفيهوش محتوى دراسي يتعمل عليه أسئلة' },
  questions: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
    q: { type: 'STRING' }, options: { type: 'ARRAY', items: { type: 'STRING' } }, answer: { type: 'INTEGER', description: 'رقم الاختيار الصح من 0' }, explain: { type: 'STRING' } },
    required: ['q', 'options', 'answer', 'explain'] } } }, required: ['title', 'topic', 'usable', 'questions'] };
const SOLVE_SCHEMA = { type: 'OBJECT', properties: { answers: { type: 'ARRAY', items: { type: 'INTEGER' } } }, required: ['answers'] };

function shuffle<T>(a: T[]) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

Deno.serve(async (req) => {
  const { data: rows } = await db.from('app_secrets').select('key,value');
  const cfg = Object.fromEntries((rows || []).map((r: any) => [r.key, r.value])) as Record<string, string>;
  if (!cfg.cron_secret || req.headers.get('x-cron-secret') !== cfg.cron_secret) return json({ error: 'forbidden' }, 403);
  const body = await req.json().catch(() => ({}));
  // بنرد على طول ونكمّل الشغل في الخلفية (Gemini ممكن ياخد دقيقة)
  // @ts-ignore EdgeRuntime
  EdgeRuntime.waitUntil(body.stage === 'verify' ? verify(cfg, String(body.session_id || '')) : work(cfg, String(body.session_id || '')));
  return json({ ok: true, queued: true }, 202);
});

async function work(cfg: Record<string, string>, session_id: string) {
  const sid = session_id, t0 = Date.now();
  const mark = (n: string) => db.from('practice_sets').update({ note: `⏳ ${n} (${Math.round((Date.now() - t0) / 1000)}ث)` }).eq('session_id', sid);
  try {
    await mark('بدأ');
    const { data: s } = await db.from('sessions').select('id,student_id,tutor_id,subject,group_key,scheduled_at').eq('id', session_id).maybeSingle();
    const { data: rep } = await db.from('session_reports').select('topics,homework,level,absent_ids,attended').eq('session_id', session_id).maybeSingle();
    if (!s || !rep) throw new Error('no session/report');
    let ids = [s.student_id];
    if (s.group_key) { const { data: g } = await db.from('sessions').select('student_id').eq('group_key', s.group_key); ids = [...new Set((g || []).map((x: any) => x.student_id))]; }
    ids = ids.filter(x => !(rep.absent_ids || []).includes(x));
    const { data: sts } = await db.from('students').select('id,name,grade_level,curriculum,family_id').in('id', ids);
    const st = (sts || [])[0];
    const { data: fam } = st ? await db.from('families').select('country').eq('id', st.family_id).maybeSingle() : { data: null };
    const subject = s.subject || '', grade = st?.grade_level || '', curr = st?.curriculum || '';
    // المادة بالإنجليزي: اسمها إنجليزي/ماث/ساينس… أو مصطلحات التقرير إنجليزي (علوم متقدم/Inspire) — إلا لو مادة عربي/دين
    const latin = (String(rep.topics).match(/[A-Za-z]/g) || []).length, letters = (String(rep.topics).match(/[A-Za-z\u0600-\u06FF]/g) || []).length || 1;
    const arOnly = /عربي|إسلامية|اسلامية|دين|قرآن|قران/.test(subject);
    const english = !arOnly && (EN_SUBJ.test(subject) || latin / letters > 0.25 || (/علوم|رياضيات|فيزياء|كيمياء|أحياء/.test(subject) && /متقدم|inspire|أمريكي|امريكي|بريطاني|international/i.test(grade + ' ' + curr) && latin > 0));
    const lang = english ? 'English (the subject is taught in English)' : 'العربية الفصحى البسيطة';

    await mark('بيكتب الأسئلة');
    const gen = await gemini(cfg, `إنت مدرس خبير بتعمل تمرين قصير لطالب بعد حصة أونلاين.
الطالب: ${grade || 'غير محدد'} — المنهج: ${curr || 'غير محدد'} — البلد: ${fam?.country || ''}
المادة: ${subject}
اللي المعلم شرحه في الحصة (من تقريره): """${String(rep.topics).slice(0, 2500)}"""
${rep.homework ? `الواجب: """${String(rep.homework).slice(0, 500)}"""` : ''}

اعمل 7 أسئلة اختيار من متعدد على نفس الدرس ده بالظبط، مناسبة لسن ومستوى الطالب:
- لغة الأسئلة والاختيارات والشرح: ${lang}.
- كل سؤال ليه 4 اختيارات مختلفة وواحد بس صح بشكل قاطع (مفيش "كل ما سبق" ولا "لا شيء مما سبق"، ومفيش سؤال رأي).
- نوّع: فهم، تطبيق، مثال جديد شبه اللي اتشرح. ابعد عن الأسئلة اللي محتاجة صورة أو رسم.
- الاختيارات الغلط تكون أخطاء شائعة منطقية مش هزار.
- explain: سطر واحد بيشرح ليه الإجابة دي صح بأسلوب لطيف ومشجّع للطفل.
- لو مسائل حسابية: اتأكد من الحساب خطوة بخطوة قبل ما تحدد الإجابة.
- title: عنوان جذاب قصير للتمرين. topic: الدرس في جملة.
- لو التقرير بيقول "قطعة/نص/قصة عن كذا" وإنت ماعندكش النص نفسه: ما تسألش عن تفاصيل القصة (أسماء، أحداث)، اعمل أسئلة على المهارة اللي اتدرّست (مفردات الموضوع، قواعد، فهم جملة قصيرة تكتبها إنت جوه السؤال).
- لو التقرير مفيهوش محتوى دراسي واضح (مثلاً "تعارف" أو "مراجعة عامة" من غير تفاصيل) حط usable=false.`, GEN_SCHEMA, 0.7);

    const clean = (gen.questions || []).filter((q: any) => q && typeof q.q === 'string' && Array.isArray(q.options) && q.options.length === 4
      && new Set(q.options.map((o: string) => String(o).trim())).size === 4 && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4
      && !/كل ما سبق|لا شيء مما سبق|all of the above|none of the above/i.test(q.options.join(' ')));
    if (!gen.usable || clean.length < 3) {
      await db.from('practice_sets').update({ status: 'failed', note: gen.usable ? 'أسئلة قليلة' : 'التقرير مفيهوش محتوى يتعمل عليه أسئلة' }).eq('session_id', session_id);
      return;
    }

    // المرحلة التانية (التحقق) في نداء لوحده عشان الوقت — Gemini ساعات بيبقى بطيء
    await db.from('practice_sets').update({ questions: clean, title: String(gen.title || '').slice(0, 80), topic: String(gen.topic || '').slice(0, 200), subject, grade, student_ids: ids,
      note: `🧪 بيتأكد من ${clean.length} أسئلة (${Math.round((Date.now() - t0) / 1000)}ث)` }).eq('session_id', sid);
    await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/practice-gen`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-cron-secret': cfg.cron_secret }, body: JSON.stringify({ session_id: sid, stage: 'verify' }) });
  } catch (e) {
    const msg = String((e as Error)?.message || e); console.error('practice-gen', sid, msg);
    if (sid) await db.from('practice_sets').update({ status: 'failed', note: 'خطأ: ' + msg.slice(0, 300) }).eq('session_id', sid);
  }
}

// ✅ تحقق: نسأل Gemini يحل الأسئلة من غير ما يشوف الإجابات — ونسيب بس اللي اتفق فيه الحلّين
async function verify(cfg: Record<string, string>, session_id: string) {
  const sid = session_id, t0 = Date.now();
  try {
    const { data: row } = await db.from('practice_sets').select('questions,note').eq('session_id', sid).maybeSingle();
    const clean = (row?.questions || []) as any[];
    if (clean.length < 3) throw new Error('مفيش أسئلة للتحقق');
    const solve = await gemini(cfg, `حل الأسئلة دي بدقة (فكّر خطوة بخطوة جواك) ورجّع رقم الاختيار الصح لكل سؤال بالترتيب (من 0 لـ 3).
${clean.map((q: any, i: number) => `${i + 1}) ${q.q}\n${q.options.map((o: string, k: number) => `   ${k}. ${o}`).join('\n')}`).join('\n')}`, SOLVE_SCHEMA, 0);
    const verified = clean.filter((q: any, i: number) => (solve.answers || [])[i] === q.answer).slice(0, 5);
    if (verified.length < 3) {
      await db.from('practice_sets').update({ status: 'failed', note: `التحقق: ${verified.length} بس اتأكدوا` }).eq('session_id', session_id);
      return;
    }
    const questions = verified.map((q: any) => { const right = q.options[q.answer]; const opts = shuffle([...q.options]);
      return { q: String(q.q).trim(), options: opts.map((o: string) => String(o).trim()), answer: opts.indexOf(right), explain: String(q.explain || '').trim() }; });
    await db.from('practice_sets').update({ status: 'draft', questions, note: `اتولّد ${clean.length} واتأكد ${verified.length} — التحقق ${Math.round((Date.now() - t0) / 1000)}ث` }).eq('session_id', session_id);
  } catch (e) {
    const msg = String((e as Error)?.message || e); console.error('practice-gen', sid, msg);
    if (sid) await db.from('practice_sets').update({ status: 'failed', note: 'خطأ: ' + msg.slice(0, 300) }).eq('session_id', sid);
  }
}
