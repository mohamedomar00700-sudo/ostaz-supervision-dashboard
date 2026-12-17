// 🎯 تمرين بعد الحصة: من تقرير المعلم ("اتشرح إيه") → 8 أسئلة متنوعة (اختيار، صح/غلط، أكمل الفراغ، وصّل، رتّب الكلمات، اكتب الإجابة، اسمع واختار)
// → Gemini يحلّها تاني لوحده ونسيب بس اللي الحل التاني طابق إجابتها (عشان مفيش سؤال إجابته غلط) → 5–7 أسئلة مسودة يراجعها المعلم
// شكل كل نوع مكتوب في supabase/migrations/20261217_practice_v2.sql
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

const TYPES = ['mcq', 'tf', 'fill', 'match', 'order', 'type', 'listen'];
const GEN_SCHEMA = { type: 'OBJECT', properties: {
  title: { type: 'STRING', description: 'عنوان قصير للتمرين (3–6 كلمات)' },
  topic: { type: 'STRING', description: 'الدرس في جملة قصيرة' },
  usable: { type: 'BOOLEAN', description: 'false لو التقرير مفيهوش محتوى دراسي يتعمل عليه أسئلة' },
  questions: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
    type: { type: 'STRING', enum: TYPES },
    q: { type: 'STRING', description: 'نص السؤال/التعليمات اللي الطالب بيشوفها' },
    options: { type: 'ARRAY', items: { type: 'STRING' }, description: 'mcq/fill/listen: 4 اختيارات' },
    answer: { type: 'INTEGER', description: 'mcq/fill/listen: رقم الاختيار الصح من 0 — tf: 0 لو العبارة صح و1 لو غلط' },
    pairs: { type: 'ARRAY', items: { type: 'OBJECT', properties: { a: { type: 'STRING' }, b: { type: 'STRING' } }, required: ['a', 'b'] }, description: 'match: 4 أزواج' },
    words: { type: 'ARRAY', items: { type: 'STRING' }, description: 'order: كلمات الجملة الصح بالترتيب' },
    extra: { type: 'ARRAY', items: { type: 'STRING' }, description: 'order: 1–2 كلمة زيادة مش في الجملة' },
    accept: { type: 'ARRAY', items: { type: 'STRING' }, description: 'type: كل الصيغ المقبولة للإجابة' },
    say: { type: 'STRING', description: 'listen: الكلمة/الجملة الإنجليزي اللي هتتقري بصوت' },
    explain: { type: 'STRING' } },
    required: ['type', 'q', 'explain'] } } }, required: ['title', 'topic', 'usable', 'questions'] };
const SOLVE_SCHEMA = { type: 'OBJECT', properties: { answers: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
  i: { type: 'INTEGER' }, choice: { type: 'INTEGER' }, match: { type: 'ARRAY', items: { type: 'INTEGER' } }, text: { type: 'STRING' } }, required: ['i'] } } }, required: ['answers'] };

function shuffle<T>(a: T[]) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// نفس تطبيع السيرفر (_prac_norm): من غير تشكيل، أ=ا، ة=ه، ى=ي، أرقام هندي = عادي، من غير ترقيم
const norm = (t: string) => String(t || '').toLowerCase()
  .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
  .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/٫/g, '.').replace(/،/g, ',')
  .replace(/[\u064B-\u0652\u0640]/g, '').replace(/(?<![0-9])[.,]|[.,](?![0-9])/g, ' ').replace(/[\s!?؟:;"'()\-]+/g, ' ').trim();
const S = (x: unknown, n = 300) => String(x ?? '').trim().slice(0, n);
const uniq = (a: string[]) => new Set(a.map(norm)).size === a.length;
const BAD_OPT = /كل ما سبق|لا شيء مما سبق|all of the above|none of the above/i;

// سؤال Gemini → الشكل النهائي (بالترتيب المتلخبط) أو null لو مش سليم
function build(q: any, english: boolean): any | null {
  if (!q || typeof q.q !== 'string' || !q.q.trim()) return null;
  const t = TYPES.includes(q.type) ? q.type : 'mcq', explain = S(q.explain, 220), base = { type: t, q: S(q.q), explain };
  if (t === 'mcq' || t === 'fill' || t === 'listen') {
    const o = (q.options || []).map((x: unknown) => S(x, 120));
    if (o.length !== 4 || o.some((x: string) => !x) || !uniq(o) || !Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3 || BAD_OPT.test(o.join(' '))) return null;
    if (t === 'fill' && !/_{2,}|\.\.\./.test(q.q)) return null;
    if (t === 'listen' && (!english || !S(q.say, 120) || !/[A-Za-z]/.test(q.say))) return null;
    const right = o[q.answer], opts = shuffle([...o]);
    return { ...base, ...(t === 'fill' ? { q: S(q.q).replace(/\.{3,}|_{2,}/, '___') } : {}), ...(t === 'listen' ? { say: S(q.say, 120) } : {}), options: opts, answer: opts.indexOf(right) };
  }
  if (t === 'tf') {
    if (q.answer !== 0 && q.answer !== 1) return null;
    return { ...base, options: english ? ['True', 'False'] : ['صح', 'غلط'], answer: q.answer };
  }
  if (t === 'match') {
    const P = (q.pairs || []).map((p: any) => ({ a: S(p?.a, 40), b: S(p?.b, 40) })).filter((p: any) => p.a && p.b).slice(0, 5);
    if (P.length < 3 || !uniq(P.map((p: any) => p.a)) || !uniq(P.map((p: any) => p.b))) return null;
    const left = shuffle(P.map((p: any) => p.a)), right = shuffle(P.map((p: any) => p.b));
    return { ...base, left, right, answer: left.map((a: string) => right.indexOf(P.find((p: any) => p.a === a).b)) };
  }
  if (t === 'order') {
    const w = (q.words || []).map((x: unknown) => S(x, 24)).filter(Boolean);
    if (w.length < 3 || w.length > 10) return null;
    const ex = (q.extra || []).map((x: unknown) => S(x, 24)).filter((x: string) => x && !w.map(norm).includes(norm(x))).slice(0, 2);
    const tokens = shuffle([...w, ...ex]), used = new Set<number>();
    const answer = w.map(x => { const k = tokens.findIndex((y, j) => y === x && !used.has(j)); used.add(k); return k; });
    return { ...base, tokens, answer };
  }
  if (t === 'type') {
    const acc = [...new Set((q.accept || []).map((x: unknown) => S(x, 40)).filter((x: string) => norm(x)))].slice(0, 6);
    if (!acc.length) return null;
    return { ...base, accept: acc };
  }
  return null;
}
// صياغة السؤال للحل التاني (من غير ما نوري الإجابة)
function forSolver(q: any, i: number) {
  const n = i + 1;
  if (q.type === 'match') return `${n}) [وصّل] ${q.q}\n   يمين: ${q.left.map((x: string, k: number) => `${k}. ${x}`).join(' | ')}\n   شمال: ${q.right.map((x: string, k: number) => `${k}. ${x}`).join(' | ')}\n   → match: لكل عنصر في "يمين" بالترتيب، رقم العنصر المناسب له من "شمال"`;
  if (q.type === 'order') return `${n}) [رتّب] ${q.q}\n   الكلمات: ${q.tokens.join(' / ')}\n   → text: الجملة الصح كاملة (فيه كلمات زيادة ممكن ماتستخدمهاش)`;
  if (q.type === 'type') return `${n}) [اكتب] ${q.q}\n   → text: الإجابة بس (رقم أو كلمة أو كلمتين)`;
  if (q.type === 'listen') return `${n}) [اسمع] الطالب هيسمع: "${q.say}" — ${q.q}\n${q.options.map((o: string, k: number) => `   ${k}. ${o}`).join('\n')}\n   → choice`;
  return `${n}) ${q.q}\n${q.options.map((o: string, k: number) => `   ${k}. ${o}`).join('\n')}\n   → choice`;
}
function agrees(q: any, a: any) {
  if (!a) return false;
  if (q.type === 'match') return Array.isArray(a.match) && a.match.length === q.answer.length && a.match.every((x: number, k: number) => x === q.answer[k]);
  if (q.type === 'order') return norm(a.text) === norm(q.answer.map((k: number) => q.tokens[k]).join(' '));
  if (q.type === 'type') return q.accept.some((x: string) => norm(x) === norm(a.text));
  return a.choice === q.answer;
}
// تنويع: نسيب 7 بالكتير (نوع من كل شكل الأول)، من غير ما نوع واحد ياخد أكتر من 2 (إلا لو مفيش غيره)، وبالترتيب من الأسهل للأصعب
const ORDER = ['tf', 'mcq', 'listen', 'fill', 'match', 'order', 'type'];
const PRI = ['match', 'order', 'type', 'listen', 'fill', 'tf', 'mcq'];
function pick(qs: any[], max = 7) {
  const out: any[] = [], cnt: Record<string, number> = {}, byPri = [...qs].sort((a, b) => PRI.indexOf(a.type) - PRI.indexOf(b.type));
  for (const lim of [1, 2, 9]) for (const q of byPri) { if (out.length >= max) break; if (!out.includes(q) && (cnt[q.type] || 0) < lim) { out.push(q); cnt[q.type] = (cnt[q.type] || 0) + 1; } }
  return out.sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type));
}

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
    const langSubj = /عربي|إنجليزي|انجليزي|english|french|فرنساوي|فرنسي|ألماني|german/i.test(subject);
    const gen = await gemini(cfg, `إنت مدرس خبير بتعمل تمرين قصير ممتع لطالب بعد حصة أونلاين (زي تطبيقات تعلم اللغات: كل سؤال شكل مختلف).
الطالب: ${grade || 'غير محدد'} — المنهج: ${curr || 'غير محدد'} — البلد: ${fam?.country || ''}
المادة: ${subject}
اللي المعلم شرحه في الحصة (من تقريره): """${String(rep.topics).slice(0, 2500)}"""
${rep.homework ? `الواجب: """${String(rep.homework).slice(0, 500)}"""` : ''}

اعمل 8 أسئلة على نفس الدرس ده بالظبط، مناسبة لسن ومستوى الطالب، بالأنواع دي (type):
- 2 mcq: سؤال و4 اختيارات (options) وواحد بس صح (answer).
- 1 tf: عبارة (q) والطالب يقول صح ولا غلط — answer = 0 لو العبارة صح، 1 لو غلط. ما تحطش options.
- 1 fill: جملة فيها فراغ مكتوب ___ (3 شرط) و4 اختيارات للكلمة الناقصة.
- 1 match: q = تعليمات قصيرة ("وصّل كل كلمة بمعناها" مثلاً) و pairs = 4 أزواج قصيرة (a ↔ b) زي كلمة↔معنى، مسألة↔ناتجها، مصطلح↔مثال. كل طرف كلمة أو كلمتين.
- 1 order: q = تعليمات ("رتّب الكلمات وكوّن جملة صح" أو ترجمة جملة)، words = كلمات الجملة الصح بالترتيب (3–8 كلمات)، extra = كلمة أو اتنين زيادة غلط.
- 1 type: سؤال إجابته رقم أو كلمة واحدة أو اتنين بالكتير، والطالب يكتبها بنفسه. accept = كل الصيغ المقبولة (مثلاً "12" و"١٢" و"اثنا عشر"، أو "0.5" و"1/2").
- ${english && langSubj ? '1 listen: say = كلمة أو جملة إنجليزي قصيرة هتتقري للطالب بصوت، q = "اسمع واختار اللي سمعته" أو "اسمع واختار المعنى"، و4 اختيارات.' : '1 mcq زيادة.'}
قواعد:
- لغة الأسئلة والاختيارات والشرح: ${lang}.
- كل سؤال إجابته قاطعة وواحدة بس (مفيش "كل ما سبق" ولا "لا شيء مما سبق"، ومفيش سؤال رأي).
- نوّع: فهم، تطبيق، مثال جديد شبه اللي اتشرح. ابعد عن الأسئلة اللي محتاجة صورة أو رسم.
- الاختيارات الغلط تكون أخطاء شائعة منطقية مش هزار.
- explain: سطر واحد بيشرح ليه الإجابة دي صح بأسلوب لطيف ومشجّع للطفل.
- لو مسائل حسابية: اتأكد من الحساب خطوة بخطوة قبل ما تحدد الإجابة. في order للرياضيات ممكن ترتيب خطوات حل قصيرة أو أرقام من الأصغر للأكبر.
- title: عنوان جذاب قصير للتمرين. topic: الدرس في جملة.
- لو التقرير بيقول "قطعة/نص/قصة عن كذا" وإنت ماعندكش النص نفسه: ما تسألش عن تفاصيل القصة (أسماء، أحداث)، اعمل أسئلة على المهارة اللي اتدرّست (مفردات الموضوع، قواعد، فهم جملة قصيرة تكتبها إنت جوه السؤال).
- لو التقرير مفيهوش محتوى دراسي واضح (مثلاً "تعارف" أو "مراجعة عامة" من غير تفاصيل) حط usable=false.`, GEN_SCHEMA, 0.7);

    const clean = (gen.questions || []).map((q: any) => build(q, english)).filter(Boolean);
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
    const clean = ((row?.questions || []) as any[]).map(q => (q && !q.type ? { ...q, type: 'mcq' } : q)); // أسئلة قديمة من غير type = اختيار من متعدد
    if (clean.length < 3) throw new Error('مفيش أسئلة للتحقق');
    const solve = await gemini(cfg, `حل الأسئلة دي بدقة (فكّر خطوة بخطوة جواك). لكل سؤال رجّع i (رقمه من 1) ومعاه حسب نوعه:
choice = رقم الاختيار الصح (من 0)، أو match = أرقام التوصيل، أو text = الإجابة/الجملة.
${clean.map(forSolver).join('\n')}`, SOLVE_SCHEMA, 0);
    const byI: Record<number, any> = {}; (solve.answers || []).forEach((a: any) => { if (a && Number.isInteger(a.i)) byI[a.i] = a; });
    const verified = clean.filter((q: any, i: number) => q && q.type && agrees(q, byI[i + 1]));
    if (verified.length < 3) {
      await db.from('practice_sets').update({ status: 'failed', note: `التحقق: ${verified.length} بس اتأكدوا` }).eq('session_id', session_id);
      return;
    }
    const questions = pick(verified);
    await db.from('practice_sets').update({ status: 'draft', questions, note: `اتولّد ${clean.length} واتأكد ${verified.length} — التحقق ${Math.round((Date.now() - t0) / 1000)}ث` }).eq('session_id', session_id);
  } catch (e) {
    const msg = String((e as Error)?.message || e); console.error('practice-gen', sid, msg);
    if (sid) await db.from('practice_sets').update({ status: 'failed', note: 'خطأ: ' + msg.slice(0, 300) }).eq('session_id', sid);
  }
}
