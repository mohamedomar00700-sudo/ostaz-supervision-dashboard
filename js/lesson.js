/* ================= 🗺️ رحلة الدرس — أستاذ أونلاين =================
   الدرس بيتحوّل لرحلة قصيرة مع صقّور (بدل صفحة شرح وامتحان تقليدي):
   1) مشهد البداية: مهمة الرحلة وجوايزها
   2) محطات الشرح: صقّور بيحكي فكرة فكرة بصوته، وكل فكرة بتتكتب في «كشكول الرحلة»
   3) سؤال سريع بعد كل محطة (يا تكسب ⚡ يا تتعلم منه)
   4) «شوف صقّور بيحلّها»: المثال المحلول بيتحل خطوة خطوة قدامك
   5) تحدي آخر الرحلة على محرك التمرين نفسه (كومبو + شرارات + وصّل + …)
   6) النهاية: نجوم + نقط ⚡ بتتحسب في رحلة الطالب (أول مرة في اليوم)
   بيستخدم من learn.js: lSay, lSfx, lHaptic, lSparks, lFloat, lConfetti, lCountUp, lShuffle, lQuizOpen, lQRender, lScene, lEn, sMascot */

const LES_THEME = {
  math: { sky: 'les-sky-math', ic: '🧮', world: 'مدينة الأرقام', en: 'Number City' },
  sci: { sky: 'les-sky-sci', ic: '🔬', world: 'معمل الاكتشافات', en: 'Discovery Lab' },
  en: { sky: 'les-sky-en', ic: '🌍', world: 'English Adventure', en: 'English Adventure' },
  ar: { sky: 'les-sky-ar', ic: '📜', world: 'بلاد الضاد', en: 'Arabic' },
};
const lesVoiceOn = v => { try { if (v !== undefined) localStorage.setItem('les_voice', v ? '1' : '0'); return localStorage.getItem('les_voice') !== '0'; } catch (e) { return true; } };
const lesClean = s => String(s || '').replace(/^[#\-•\s]+/, '').trim();

// نلاقي مادة الدرس من خريطة المنهج اللي اتحمّلت
function lesSubjOf(id) {
  const all = [...(P.scur || []), ...Object.values(P.cur || {}).flat(), ...((typeof state !== 'undefined' && state.curAdmin) || [])];
  for (const t of all) for (const u of (t.units || [])) if ((u.lessons || []).some(l => l.id === id)) return t.subject_key;
  return null;
}

// كلمة: تعريفها → لعبة وصّل
function lesPairs(summary) {
  const out = [];
  String(summary || '').split('\n').forEach(line => {
    const s = lesClean(line), m = s.match(/^([^:→=]{2,28})\s*(?::|→)\s*(.{3,70})$/);
    if (m && !/\d\s*$/.test(m[1]) && !/^(step|الخطوة)/i.test(m[1])) out.push([m[1].trim(), m[2].trim().replace(/\.$/, '')]);
  });
  return out;
}

function lesBuild(d) {
  const secs = []; let cur = null;
  String(d.summary || '').split('\n').forEach(raw => {
    const line = raw.trim(); if (!line) return;
    if (line.startsWith('#')) { cur = { title: lesClean(line), lines: [] }; secs.push(cur); return; }
    if (!cur) { cur = { title: '', lines: [] }; secs.push(cur); }
    cur.lines.push(lesClean(line));
  });
  // المحطة الطويلة تتقسم (4 أفكار بالكتير في المحطة)
  const cards = [];
  secs.forEach(s => { for (let i = 0; i < s.lines.length; i += 4) cards.push({ k: 'card', title: s.title, lines: s.lines.slice(i, i + 4) }); });
  const qs = (d.questions || []).map(q => ({ ...q, type: q.type || 'mcq' }));
  const nCheck = Math.min(cards.length, Math.max(1, Math.floor(qs.length / 2)));
  const checks = qs.slice(0, nCheck), boss = qs.slice(nCheck);
  // لعبة وصّل من الكلمات والتعريفات (لو فيه 3 على الأقل)
  const pairs = lShuffle(lesPairs(d.summary)).slice(0, 4);
  if (pairs.length >= 3) {
    const right = lShuffle(pairs.map((p, i) => ({ t: p[1], i })));
    boss.splice(Math.min(2, boss.length), 0, { type: 'match', q: lEn(pairs[0][0]) ? 'Match each word with its meaning' : 'اربط كل كلمة بمعناها', left: pairs.map(p => p[0]), right: right.map(r => r.t), answer: pairs.map((_, i) => right.findIndex(r => r.i === i)), why: '' });
  }
  const steps = [{ k: 'hook' }];
  cards.forEach((c, i) => { steps.push(c); if (checks[i]) steps.push({ k: 'check', q: checks[i] }); });
  if (d.example) steps.push({ k: 'example', lines: String(d.example).split('\n').map(x => x.trim()).filter(Boolean) });
  if (boss.length) steps.push({ k: 'boss', qs: boss });
  return steps;
}

function lesStart(d, opt = {}) {
  lesLoadVoices();
  const subj = opt.subj || lesSubjOf(d.id) || (d.lang === 'en' ? 'en' : 'sci');
  window._lp = { d, subj, th: LES_THEME[subj] || LES_THEME.sci, steps: lesBuild(d), i: 0, line: 0, ok: 0, n: 0, wrong: [], xp: 0, st: P.mode === 'student', admin: !!opt.admin, t0: Date.now() };
  let el = document.getElementById('les'); if (!el) { el = document.createElement('div'); el.id = 'les'; document.body.appendChild(el); }
  el.className = 'les ' + window._lp.th.sky; document.body.style.overflow = 'hidden';
  lesRender();
}
function lesClose() {
  lesStopAudio();
  document.getElementById('les')?.remove(); document.body.style.overflow = ''; window._lp = null;
  if (P.mode === 'student' && typeof studentRefresh === 'function') studentRefresh(); else if (typeof parentRender === 'function' && document.getElementById('view-parent') && !document.getElementById('view-parent').classList.contains('hidden')) parentRender();
}
const lesDir = L => L.d.lang === 'en' ? 'ltr' : 'rtl';
const lesSayTxt = s => String(s || '').replace(/[•→↔✓✗⚡🔊]/g, ' ').replace(/\s+/g, ' ').trim();
// بصمة الجملة — نفس الحساب اللي في السيرفر (lesson-voice) علشان نلاقي ملف الصوت بتاعها
// نطق مصري أوضح للصوت بس (النص اللي بيظهر للطالب زي ما هو) — لازم تطابق PRON في supabase/functions/voice-upload
const PRON_W = { 'زي': 'زَيّ', 'تقدر': 'تِقدر', 'يقدر': 'يِقدر', 'نقدر': 'نِقدر', 'أقدر': 'أَقدر', 'تقدرش': 'تِقدرش', 'يقدروش': 'يِقدروش', 'تقدروا': 'تِقدروا', 'يقدروا': 'يِقدروا',
  'معاك': 'مَعاك', 'معاكي': 'مَعاكي', 'معايا': 'مَعايا', 'معاه': 'مَعاه', 'معاها': 'مَعاها', 'معانا': 'مَعانا', 'معاكم': 'مَعاكم', 'معاهم': 'مَعاهم' };
// ب المضارع المصري (بيكتب / بتنقل / بنشوف) → بِ — ما عدا أسماء بتبدأ بنفس الحروف
const PRON_NOT = /^(بين|بينما|بينه|بينها|بينهم|بينهما|بيننا|بينكم|بيت|بيوت|بيئ.*|بيد|بيض.*|بيان.*|بيع|بيه|بي|بنت|بنات|بناء|بنية|بنك|بنوك|بنزين|بنفس.*|بنمط|بنتيجة|بتاع.*|بترتيب|بتركيز|بتول)$/;
const pronWord = w => { const m = w.match(/^([وف]?)(.*)$/), p = m[1], x = m[2];
  if (PRON_W[x]) return p + PRON_W[x];
  if (/^ب[تين][\u0621-\u064A]{2,}$/.test(x) && !PRON_NOT.test(x)) return p + 'بِ' + x.slice(1);
  return w; };
const lesPron = s => String(s || '').replace(/[\u0621-\u064A]+/g, pronWord);
const lesKey = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16); };
// 🎉 جمل صقّور الثابتة — مكتوبة من غير شدّة/علامات تعجب وكلمات واضحة علشان صوت مايكروسوفت ينطقها صح.
// (آخر الرحلة / تشغيل الصوت / وصّل) — ليها أصوات متسجّلة برضه (نفس القايمة في voice-upload)
const LES_UI = {
  star3: ['برافو عليك، خلصت الرحلة زي البطل.', 'ممتاز، ولا غلطة واحدة.', 'ثلاث نجوم، أنا فخور بيك.'],
  good: ['شغل حلو، كمل كده.', 'كويس جدا، المرة الجاية هتجيبها كلها.', 'برافو، جرب تاني علشان تاخد ثلاث نجوم.'],
  misc: ['أنا معاك', 'اربط كل كلمة بمعناها', 'Match each word with its meaning'],
  ok: ['برافو', 'هايل', 'عاش يا بطل', 'ممتاز', 'صح كده', 'إجابة جميلة'],
  bad: ['قريبة، شوف كده', 'مش مشكلة، تعالى نشوف', 'ولا يهمك، ركز معايا'],
  combo: ['ثلاثة ورا بعض، إنت نار']
};
const LES_UI_K = new Set(Object.values(LES_UI).flat().map(t => lesKey(lesPron(lesSayTxt(t)))));
const lesRnd = a => a[Math.floor(Math.random() * a.length)];
// 🎙️ لو الجملة ليها صوت بشري متسجّل → نشغّله (أوضح بكتير، وبيشتغل والموبايل صامت)
// قايمة الأصوات الجاهزة (بتتولّد على GitHub بأصوات مايكروسوفت وبتتحفظ جوه موقع التطبيق في audio/v)
function lesLoadVoices() {
  if (window._lesVoices || window._lesVoicesP) return;
  window._lesVoicesP = fetch('audio/index.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : []).then(a => { window._lesVoices = new Set(a || []); }).catch(() => { window._lesVoices = new Set(); });
}
function lesTryAudio(text) {
  const L = window._lp, t = lesSayTxt(text); if (!L || !t) return false;
  const k = lesKey(lesPron(t)), gh = window._lesVoices?.has(k), sb = (L.d.audio || []).includes(k) || LES_UI_K.has(k); if (!gh && !sb) return false;
  window._lesU = null; try { window.speechSynthesis?.cancel(); } catch (e) {}
  const a = window._lesAud ||= new Audio(); try { a.pause(); } catch (e) {}
  a.src = gh ? `audio/v/${k}.mp3` : `${SUPABASE_URL}/storage/v1/object/public/lesson-audio/v/${k}.mp3`; a.playbackRate = 1;
  const my = a.src; a.onerror = () => { if (a.src === my) lesSpeak(t); }; // لو الملف مش موجود → صوت الموبايل
  a.onplay = () => lesTalk(true); a.onpause = () => lesTalk(false); a.onended = () => { lesTalk(false); lesKara(1); lesThen(); };
  a.ontimeupdate = () => { if (a.duration) lesKara(a.currentTime / a.duration); };
  const p = a.play(); if (p && p.catch) p.catch(() => {}); window._lesVoiceOk = true; return true;
}
function lesStopAudio() { try { window._lesAud?.pause(); } catch (e) {} try { window.speechSynthesis?.cancel(); } catch (e) {} }
// 🔊 صوت صقّور — متظبط للآيفون: لازم يبدأ من ضغطة إيد، وما ينفعش نوقف ونبدأ في نفس اللحظة
function lesSpeak(text) {
  const ss = window.speechSynthesis; if (!ss || !text) return;
  const go = () => { try { ss.resume?.(); } catch (e) {}
    const u = new SpeechSynthesisUtterance(text), en = /[a-z]/i.test(text) && !/[\u0600-\u06FF]/.test(text);
    u.lang = en ? 'en-US' : 'ar-SA'; u.rate = en ? 0.9 : 0.95;
    const vs = ss.getVoices(), v = vs.find(x => x.lang && x.lang.toLowerCase().startsWith(en ? 'en' : 'ar')); if (v) u.voice = v;
    let started = false; u.onstart = () => { started = true; window._lesVoiceOk = true; lesTalk(true); lesKaraTimer(text); };
    u.onend = u.onerror = () => { if (window._lesU !== u) return; lesTalk(false); lesKara(1); lesThen(); }; // جملة اتلغت بسبب جملة جديدة ما تكمّلش السلسلة
    u.onboundary = e => { if (e.charIndex) lesKara(e.charIndex / text.length, true); };
    window._lesU = u; ss.speak(u); // نحتفظ بيه علشان الآيفون ما يرميهوش
    if (!window._lesVoiceOk && !window._lesVoiceTip) setTimeout(() => { if (!started && !window._lesVoiceOk && !window._lesVoiceTip && lesVoiceOn() && window._lp) { window._lesVoiceTip = 1;
      showToast(vs.length && !v && !en ? '🔇 الموبايل مفيهوش صوت عربي — من الإعدادات ← تسهيلات الاستخدام ← المحتوى المنطوق ← الأصوات ضيف العربي' : '🔇 لو صوت صقّور مش طالع: اتأكد إن الموبايل مش على الصامت وإن الصوت عالي'); } }, 2500); };
  if (ss.speaking || ss.pending) { window._lesU = null; ss.cancel(); setTimeout(go, 120); } else go();
}
// then: جملة تتقال بعد ما دي تخلص (مثلاً «قريبة» وبعدها الشرح)
function lesThen() { const f = window._lesThen; window._lesThen = null; if (f) setTimeout(f, 250); }
function lesNarrate(text, then) { window._lesThen = then || null; if (!lesVoiceOn()) return lesKara(1); if (!lesTryAudio(text)) lesSpeak(lesSayTxt(text));
  clearTimeout(window._lesKaraSafe); window._lesKaraSafe = setTimeout(() => { if (!window._lesTalking) lesKara(1); }, 1800); } // لو الصوت ما اشتغلش → الكلام كله يبان

/* ================= 👨‍🏫 صقّور المعلم: سبورة + عصاية + منقار بيتكلم + الكلمة بتنوّر وهو بيقولها ================= */
function lesTalk(on) { window._lesTalking = on; document.getElementById('les-prof')?.classList.toggle('talk', !!on); }
// الكلمات بتنوّر بالتدريج مع الصوت (الكلمة الطويلة بتاخد وقت أطول)
function lesKara(p, exact) {
  const ws = [...document.querySelectorAll('#les-say .l-w')]; if (!ws.length) return;
  const tot = ws.reduce((a, w) => a + w.textContent.length + 2, 0); let acc = 0; const lead = exact ? 0 : 0.04;
  ws.forEach(w => { const st = acc / tot; acc += w.textContent.length + 2; const on = p >= 1 || st <= p + lead; w.classList.toggle('lit', on); w.classList.toggle('cur', on && p < 1 && acc / tot > p + lead); });
}
// صوت الموبايل مش دايمًا بيقول هو فين في الجملة → نقدّر بالوقت
function lesKaraTimer(text) {
  clearInterval(window._lesKT); const t0 = Date.now(), dur = Math.max(1200, String(text).split(/\s+/).length * 430);
  window._lesKT = setInterval(() => { const p = (Date.now() - t0) / dur; if (p >= 1 || !window._lesTalking) { clearInterval(window._lesKT); return; } lesKara(p); }, 120);
}
// حركة صقّور حسب الجملة
function lesMood(line, i) {
  const t = String(line || '');
  if (/⚠|خلي بالك|خد بالك|انتبه|احذر|ممنوع|مش بـ|غلط شائع|careful|remember|don't|never|note/i.test(t)) return 'sq-warn';
  if (/[?؟]|تعرف|تخيّل|تخيل|ليه|إزاي|did you know|imagine|why/i.test(t)) return 'sq-wow';
  if (/✓|=|برافو|great|يعني|الخلاصة|so /i.test(t) && i) return 'sq-point';
  return i % 2 ? 'sq-point' : 'sq-wave';
}
function lesProf(mood, sz = 112) { return `<div class="les-prof" id="les-prof">${sMascot(sz, mood)}<div class="les-stick" id="les-stick"><i></i></div></div>`; }
// العصاية: من جناح صقّور للسطر اللي بيتشرح
function lesAim(sel) {
  const cls = document.getElementById('les-class'), st = document.getElementById('les-stick'), sv = document.querySelector('#les-prof .sq-svg'), tg = cls && cls.querySelector(sel);
  if (!cls || !st || !sv || !tg) return;
  const c = (st.offsetParent || cls).getBoundingClientRect(), r = sv.getBoundingClientRect(), g = tg.getBoundingClientRect();
  const left = g.left + g.width / 2 < r.left + r.width / 2;
  const x0 = (left ? r.left + r.width * .2 : r.left + r.width * .8) - c.left, y0 = r.top + r.height * .64 - c.top;
  const tx = (left ? g.right - g.width * .28 : g.left + g.width * .28) - c.left, ty = g.bottom - 5 - c.top; // ركن السطر من ناحية صقّور — من غير ما تغطي الكلام
  const dx = tx - x0, dy = ty - y0, len = Math.min(Math.hypot(dx, dy) - 2, 260), ang = Math.atan2(dy, dx) * 180 / Math.PI;
  st.style.cssText = `left:${x0}px;top:${y0}px;width:${Math.max(40, len)}px;transform:rotate(${ang}deg)`;
  st.classList.remove('tap'); void st.offsetWidth; st.classList.add('tap');
}

// شريط الرحلة: نقطة لكل محطة
function lesPath(L) {
  const ic = { hook: '🚩', card: '📖', check: '⚡', example: '✏️', boss: '👾' };
  return `<div class="les-path">${L.steps.map((s, i) => `<i class="${i < L.i ? 'done' : i === L.i ? 'now' : ''}">${ic[s.k]}</i>`).join('<b></b>')}</div>`;
}
function lesTop(L) {
  return `<div class="les-top"><button class="les-x" onclick="lesClose()" aria-label="إغلاق">✕</button>${lesPath(L)}
    <button class="les-vo ${lesVoiceOn() ? 'on' : ''}" onclick="lesVoiceOn(!lesVoiceOn()); this.classList.toggle('on', lesVoiceOn()); this.textContent = lesVoiceOn() ? '🔊' : '🔇'; lesStopAudio(); if (lesVoiceOn()) lesNarrate('أنا معاك')" title="صوت صقّور">${lesVoiceOn() ? '🔊' : '🔇'}</button>
    <span class="les-xp">⚡<b>${L.xp}</b></span></div>`;
}

function lesRender() {
  const L = window._lp, el = document.getElementById('les'); if (!L || !el) return;
  const s = L.steps[L.i]; if (!s) return lesEnd();
  if (s.k === 'boss') return lesBoss(s);
  const dir = lesDir(L), en = dir === 'ltr', k = (P.data?.kids || [])[0], nm = k ? String(k.name || '').split(/[\s(]/)[0] : '';
  let body = '';
  if (s.k === 'hook') {
    const nCards = L.steps.filter(x => x.k === 'card').length, nQ = L.steps.reduce((a, x) => a + (x.k === 'check' ? 1 : x.k === 'boss' ? x.qs.length : 0), 0);
    body = `<div class="les-hook">
      <div class="les-world">${L.th.ic} ${esc(L.th.world)}</div>
      <div class="les-hero">${sMascot(170, 'sq-fly')}</div>
      <div class="les-bub" dir="rtl">أهلاً${nm ? ` يا ${esc(nm)}` : ''}! 👋 أنا صقّور، ودي رحلة النهارده:<br><b dir="${dir}" class="les-ttl">${esc(L.d.title)}</b></div>
      <div class="les-mission">
        <div><span>📖</span><b>${nCards}</b><small>محطات شرح</small></div>
        <div><span>✏️</span><b>1</b><small>مثال محلول</small></div>
        <div><span>👾</span><b>${nQ}</b><small>تحديات</small></div></div>
      <button class="s-btn s-btn-go les-go" onclick="lesNext()">يلا نبدأ الرحلة 🚀</button>
      ${L.st ? '' : `<div class="sub small" style="text-align:center;margin-top:8px">👀 وضع المعاينة — النتيجة مش بتتسجل</div>`}</div>`;
    el.innerHTML = lesTop(L) + body; lSfx('whoosh'); setTimeout(() => lSfx('chirp'), 350); return;
  }
  if (s.k === 'card') {
    const shown = s.lines.slice(0, L.line + 1), last = L.line + 1 >= s.lines.length, no = L.steps.slice(0, L.i + 1).filter(x => x.k === 'card').length, left = s.lines.length - shown.length;
    body = `<div class="les-stage">
      <div class="les-station">المحطة ${no} · ${L.line + 1}/${s.lines.length}</div>
      <div class="les-class" id="les-class">
        <div class="les-bd" dir="${dir}">
          ${s.title ? `<div class="les-bd-h">${esc(s.title)}</div>` : ''}
          ${shown.map((x, i) => i === L.line ? `<div class="les-ln now" id="les-say">${lesFmt(x)}</div>` : `<div class="les-ln">${lesFmt(x)}</div>`).join('')}
          ${left ? `<div class="les-ln ghost">${'• '.repeat(Math.min(left, 3)).trim()}</div>` : ''}
          <div class="les-tray"><i></i><i></i><i></i></div></div>
        ${lesProf(lesMood(s.lines[L.line], L.line))}</div>
      <div class="les-btns"><button class="s-btn s-btn-soft" onclick="lesAgain()">🔊 ${en ? 'Again' : 'تاني'}</button>
        <button class="s-btn s-btn-go les-go" onclick="lesNext()">${last ? 'فهمت ✓' : 'كمّل ⬅'}</button></div></div>`;
    el.innerHTML = lesTop(L) + body; lesPrep(); lSfx(L.line ? 'pop' : 'flip');
    requestAnimationFrame(() => lesAim('.les-ln.now')); lesNarrate(s.lines[L.line]); return;
  }
  if (s.k === 'check') {
    const q = s.q, qen = lEn(q.q);
    body = `<div class="les-stage"><div class="les-station">⚡ سؤال سريع</div>
      <div class="les-talk"><div class="les-m" id="les-m">${sMascot(84, 'sq-wave')}</div><div class="les-bub big" dir="${qen ? 'ltr' : 'rtl'}">${esc(q.q)}</div></div>
      <div class="les-opts" dir="${qen ? 'ltr' : 'rtl'}">${q.options.map((o, i) => `<button class="les-opt" style="--d:${i * 70}ms" data-k="${i}" onclick="lesPick(${i})">${esc(o)}</button>`).join('')}</div>
      <div id="les-fb"></div></div>`;
    el.innerHTML = lesTop(L) + body; lSfx('pop'); lesNarrate(q.q); return;
  }
  if (s.k === 'example') {
    const shown = s.lines.slice(0, L.line + 1), last = L.line + 1 >= s.lines.length;
    body = `<div class="les-stage"><div class="les-station">✏️ ${en ? 'Watch Saqqour solve it' : 'شوف صقّور بيحلّها'}</div>
      <div class="les-class ex" id="les-class"><div class="les-board" dir="${dir}">${shown.map((x, i) => `<div class="les-step ${i === L.line ? 'new' : ''} ${last && i === shown.length - 1 ? 'final' : ''}"><span>${i + 1}</span>${lesFmt(x)}</div>`).join('')}
        ${last ? '' : `<div class="les-step ghost"><span>${shown.length + 1}</span>…</div>`}</div>
        <div class="les-ex-row">${lesProf(last ? 'sq-cheer' : 'sq-point', 96)}<div class="les-bub" dir="rtl">${last ? 'وصلنا للإجابة! 🎯 جاهز للتحدي الأخير؟' : 'بص على الخطوة دي كويس… 👀'}</div></div></div>
      <div class="les-btns"><button class="s-btn s-btn-go les-go" onclick="lesNext()">${last ? 'للتحدي 👾' : 'الخطوة اللي بعدها ⬅'}</button></div></div>`;
    el.innerHTML = lesTop(L) + body; lSfx(last ? 'win' : 'tick');
    requestAnimationFrame(() => lesAim('.les-step.new')); lesNarrate(s.lines[L.line]); if (last) lSparks(document.querySelector('.les-step.final'), 18); return;
  }
}
// **كلمة** = تمييز، وأي رقم/معادلة بتفضل زي ما هي
function lesFmt(t) { return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(→|←)/g, '<span class="les-ar">$1</span>'); }
function lesAgain() { const L = window._lp, s = L.steps[L.i]; lSfx('tap'); lesKara(0); lesAim(s.k === 'card' ? '.les-ln.now' : '.les-step.new'); lesNarrate(s.lines[L.line]); }
// السطر اللي بيتشرح: كلمة كلمة — مع الصوت بتنوّر وهو بيقولها، ومن غير صوت بتتكتب لوحدها
function lesPrep() {
  const el = document.getElementById('les-say'); if (!el) return;
  lesType(el); if (lesVoiceOn() && !lReduced()) { el.classList.add('kara'); lesKara(0); }
}
function lesType(el) {
  if (!el || lReduced()) return; let i = 0;
  const walk = n => [...n.childNodes].forEach(c => { if (c.nodeType === 3) { const f = document.createDocumentFragment();
    c.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) return f.appendChild(document.createTextNode(w)); const sp = document.createElement('span'); sp.className = 'l-w'; sp.style.animationDelay = (i++ * 55) + 'ms'; sp.textContent = w; f.appendChild(sp); });
    c.replaceWith(f); } else if (c.nodeType === 1) walk(c); });
  walk(el);
}
function lesNext() {
  const L = window._lp; if (!L) return; const s = L.steps[L.i];
  if ((s.k === 'card' || s.k === 'example') && L.line + 1 < s.lines.length) { L.line++; return lesRender(); }
  if (s.k === 'card') { L.xp += 1; lFloat(document.querySelector('.les-go'), '+1 ⚡'); }
  L.i++; L.line = 0; lHaptic(15); lesRender();
}
// 🎉 رد صقّور على الإجابة: الصح → كلمة تشجيع سريعة (والشرح مكتوب)، الغلط → «قريبة» وبعدها الشرح بصوته، 3 ورا بعض → احتفال كبير
function lesSayResult(ok, why, combo) {
  if (combo) return lesNarrate(LES_UI.combo[0]);
  if (ok) return lesNarrate(lesRnd(LES_UI.ok));
  const L = window._lp, mark = L && `${L.i}:${window._sq?.i ?? ''}`; // لو الطالب كمّل قبل الشرح، ما نقولوش في السؤال اللي بعده
  lesNarrate(lesRnd(LES_UI.bad), why ? () => { const M = window._lp; if (M && `${M.i}:${window._sq?.i ?? ''}` === mark) lesNarrate(why); } : null);
}
function lesComboShow(n) {
  const L = window._lp, el = document.getElementById('les'); if (!L || !el) return;
  const ov = document.createElement('div'); ov.className = 'les-combo'; ov.onclick = () => ov.remove();
  ov.innerHTML = `<div class="les-combo-in">${sMascot(190, 'sq-cheer sq-fly')}<b>🔥 ${n} ورا بعض!</b><small>إنت نار يا بطل</small></div>`;
  el.appendChild(ov); lSfx('combo'); lHaptic([30, 40, 30, 40, 80]); lConfetti(ov.firstElementChild, 70);
  setTimeout(() => ov.classList.add('out'), 1700); setTimeout(() => ov.remove(), 2100);
}
function lesWhy() { const L = window._lp, q = L?.steps[L.i]?.q; if (q?.why) { lSfx('tap'); lesNarrate(q.why); } }
function lesPick(k) {
  const L = window._lp, s = L.steps[L.i], q = s.q; if (s.done) return; s.done = true;
  const ok = k === q.answer; L.n++; if (ok) { L.ok++; L.xp += 2; L.streak = (L.streak || 0) + 1; } else { L.wrong.push(L.i); L.streak = 0; }
  const combo = ok && L.streak >= 3 && L.streak % 3 === 0 ? L.streak : 0;
  document.querySelectorAll('.les-opt').forEach(b => { const i = Number(b.dataset.k); b.disabled = true; b.classList.add(i === q.answer ? 'ok' : i === k ? 'bad' : 'dim'); });
  document.getElementById('les-m').innerHTML = sMascot(84, ok ? 'sq-cheer' : 'sq-sad');
  const qen = lEn(q.q);
  document.getElementById('les-fb').innerHTML = `<div class="s-quiz-fb l-fb ${ok ? 'ok' : 'bad'}"><b>${ok ? lPick(L_PRAISE, q.q) : lPick(L_ENC, q.q)}</b>
    ${q.why ? `<div class="small les-why" dir="${qen ? 'ltr' : 'rtl'}">💡 ${esc(q.why)} ${ok ? `<button class="les-why-b" onclick="lesWhy()" aria-label="اسمع الشرح">🔊</button>` : ''}</div>` : ''}<button class="s-btn s-btn-go" onclick="lesNext()">كمّل الرحلة ⬅</button></div>`;
  if (ok) { lSfx('ok'); lSparks(document.querySelector('.les-opt.ok'), 18); lFloat(document.querySelector('.les-opt.ok'), '+2 ⚡'); lHaptic(20); }
  else { lSfx('bad'); lHaptic(120); const e = document.getElementById('les'); e?.classList.remove('l-shake'); void e?.offsetWidth; e?.classList.add('l-shake'); }
  const xp = document.querySelector('.les-xp b'); if (xp) xp.textContent = L.xp;
  setTimeout(() => lesSayResult(ok, q.why, combo), ok ? 150 : 400); if (combo) setTimeout(() => lesComboShow(combo), 350);
}
// 👾 التحدي الأخير — على محرك التمرين بتاع التطبيق (كومبو، شرارات، وصّل…)
function lesBoss(s) {
  const L = window._lp; lesStopAudio();
  const set = { id: 'les:' + L.d.id, title: L.d.title, questions: s.qs };
  window._sq = { mode: 'lesson', items: s.qs.map((_, qi) => ({ set, qi })), i: 0, combo: 0, best: 0, ok: 0, n: 0, t0: Date.now(), sel: null, wrong: [] };
  document.getElementById('les').style.display = 'none';
  lQuizOpen(); lQRender(); lScene({ k: 'intro' });
}
// المحرك بينده دي لما التحدي يخلص
async function lesBossDone(st) {
  const L = window._lp; if (!L) return;
  L.ok += st.ok; L.n += st.n; L.best = st.best; L.xp += st.ok * 2;
  st.wrong.forEach(it => L.wrong.push(100 + it.qi));
  const q = document.getElementById('s-quiz'); if (q) q.classList.add('hidden'); window._sq = null;
  const el = document.getElementById('les'); if (el) el.style.display = '';
  L.i = L.steps.length; lesEnd();
}
async function lesEnd() {
  const L = window._lp, el = document.getElementById('les'); if (!L || !el) return;
  lesStopAudio();
  const total = L.n || 1, pct = Math.round(100 * L.ok / total), stars = pct >= 90 ? 3 : pct >= 60 ? 2 : 1;
  let xp = 0, saved = false;
  if (L.st && !PORTAL_PREVIEW && !L.saved) {
    L.saved = true;
    try { const { data } = await sb.rpc('student_lesson_done', { p_token: P.token, p_lesson: L.d.id, p_score: L.ok, p_total: L.n, p_wrong: L.wrong });
      if (data?.ok) { saved = true; xp = data.xp || 0; if (xp) (P.act ||= { log: [], ans: [] }).log.push({ k: 'lesson', n: L.ok, xp, at: new Date().toISOString() }); } } catch (e) {}
  }
  const secs = Math.round((Date.now() - L.t0) / 1000), head = stars === 3 ? 'خلّصت الرحلة كبطل! 🏆' : stars === 2 ? 'رحلة حلوة جداً 👏' : 'خلّصت الرحلة 💪 — المرة الجاية أحسن';
  el.innerHTML = `<div class="les-end">
    <div class="les-badge ${stars === 3 ? 'gold' : ''}">${L.th.ic}</div>
    <div class="l-end-m">${sMascot(120, 'sq-cheer')}</div>
    <div class="s-quiz-stars">${[1, 2, 3].map(i => `<span class="${i <= stars ? 'on' : ''}" style="animation-delay:${i * 0.25}s">⭐</span>`).join('')}</div>
    <h2>${head}</h2><div class="sub" dir="${lesDir(L)}">${esc(L.d.title)}</div>
    <div class="l-stats">
      <div class="l-sc acc" style="--i:0"><small>إجابات صح</small><b><span data-to="${L.ok}">0</span>/${L.n}</b></div>
      <div class="l-sc xp" style="--i:1"><small>نقط الرحلة</small><b><span data-to="${L.st ? xp : L.xp}">0</span>⚡</b></div>
      <div class="l-sc time" style="--i:2"><small>الوقت</small><b>${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}</b></div>
      ${L.best >= 2 ? `<div class="l-sc combo" style="--i:3"><small>أطول كومبو</small><b>🔥<span data-to="${L.best}">0</span></b></div>` : ''}</div>
    <div class="sub small">${L.st ? (saved && !xp ? 'النقط بتتحسب لأول مرة في اليوم — بس كل مرة بتذاكر فيها الدرس بيثبت أكتر 🧠' : stars === 3 ? 'ماما وبابا هيشوفوا إنك خلّصت الدرس ده ⭐' : 'الغلط بيعلّم — جرّب الرحلة تاني وهتجيبها كلها 💪') : '👀 معاينة — النتيجة مش بتتسجل'}</div>
    <div class="l-end-btns"><button class="s-btn s-btn-soft" onclick="lesStart(window._lp.d, {subj: window._lp.subj, admin: window._lp.admin})">🔁 الرحلة تاني</button>
      <button class="s-btn s-btn-go" onclick="lesClose()">تمام 🎉</button></div>
    ${lesTeaserEnd(L)}
    ${L.st ? `<button class="les-flag" onclick="pLessonFlag()">⚠️ لقيت غلط في الدرس؟ قولّنا</button>` : ''}</div>`;
  el.querySelectorAll('[data-to]').forEach((s, i) => setTimeout(() => lCountUp(s, Number(s.dataset.to)), 400 + i * 150));
  lSfx(stars === 3 ? 'level' : 'win'); if (stars >= 2) lConfetti(el.firstElementChild, stars === 3 ? 60 : 30); lHaptic([30, 40, 60]);
  lesNarrate(lesRnd(stars === 3 ? LES_UI.star3 : LES_UI.good));
}

/* ================= 🛤️ قسم المذاكرة: طريق واحد لكل مادة + طريق تمارين الحصص ================= */
// فوق: سويتش [🎯 تمارين حصصي] [🧮 رياضيات] [🔬 علوم]… — وتحت: الطريق بنفس شكل ديولينجو
const LES_SUBJ_NAME = { math: 'رياضيات', sci: 'علوم', en: 'إنجليزي', ar: 'عربي' };
// u173: المذاكرة متقسّمة بالمادة — جوه كل مادة: تمارين حصصها + رحلات منهجها (بدل ما تمارين كل المواد تبقى في طريق واحد)
const lSubjKey = x => { x = String(x || ''); return /عرب|arab/i.test(x) ? 'ar' : /إنج|انج|engl/i.test(x) ? 'en' : /رياض|math/i.test(x) ? 'math' : /علوم|scien|فيزي|كيمي|أحياء|physic|chem|bio/i.test(x) ? 'sci' : 'o:' + x.trim(); };
function lesGuideHtml(who) {
  const me = who !== 'p';
  return `<details class="s-card les-guide"><summary>🧭 إيه الفرق بين الواجب والتمارين والرحلات؟</summary>
    <div class="lg-row"><span>📸</span><div><b>الواجب</b><small>اللي ${me ? 'المعلم طلبه منك' : 'المعلم بيطلبه'} في الحصة — بيتحل في الكراسة ويتصوّر ويتبعت للمعلم يصحّحه.</small></div></div>
    <div class="lg-row"><span>🎯</span><div><b>تمارين الحصص</b><small>أسئلة أونلاين على اللي اتشرح في ${me ? 'حصتك' : 'الحصة'} بالظبط — بتنزل بعد كل حصة من تقرير المعلم.</small></div></div>
    <div class="lg-row"><span>🗺️</span><div><b>رحلات المنهج</b><small>${me ? 'دروس كتاب المدرسة بالترتيب بشرح صقّور — تراجع منها أي درس في أي وقت.' : 'دروس كتاب المدرسة بالترتيب بشرح صقّور — مرجع للمراجعة في أي وقت، حتى لو الحصص نفسها تأسيس.'} الدروس اللي اتشرحت في الحصة بتتعلّم ✅.</small></div></div>
  </details>`;
}
function lesStudyHtml() {
  const tracks = (P.scur || []).filter(t => t.total), prac = P.practice || [];
  const pendOf = k => prac.some(x => lSubjKey(x.subject) === k && (x.answers || []).length < (x.questions || []).length);
  const keys = [...new Set([...prac.map(x => lSubjKey(x.subject)), ...tracks.map(t => t.subject_key)])];
  if (!keys.length) return sBackHtml(true) + (typeof lPathHtml === 'function' ? lPathHtml() : '');
  const trk = k => tracks.find(t => t.subject_key === k);
  const rank = k => pendOf(k) ? 0 : trk(k) && !trk(k).locked ? 1 : prac.some(x => lSubjKey(x.subject) === k) ? 2 : 3;
  keys.sort((a, b) => rank(a) - rank(b));
  const name = k => k.startsWith('o:') ? k.slice(2) : LES_SUBJ_NAME[k] || k, ic = k => { const t = trk(k); return t && t.locked && !prac.some(x => lSubjKey(x.subject) === k) ? '🔒' : (LES_THEME[k] || {}).ic || '📘'; };
  if (!keys.includes(P.sRoad)) P.sRoad = keys[0];
  const k = P.sRoad, mine = prac.filter(x => lSubjKey(x.subject) === k), t = trk(k);
  const sw = keys.length > 1 ? `<div class="les-sw">${keys.map(x => `<button class="${x === k ? 'on' : ''}" onclick="P.sRoad=${jsq(x)}; lSfx('tap'); parentRender()">${ic(x)} ${esc(name(x))}${pendOf(x) ? '<i></i>' : ''}</button>`).join('')}</div>` : '';
  const prHtml = mine.length && typeof lPathHtml === 'function' ? `<div class="les-sec">🎯 تمارين حصص ${esc(name(k))} <small>على اللي اتشرح في الحصة</small></div>${lPathHtml(mine)}` : '';
  const mapHtml = t ? `<div class="les-sec">🗺️ رحلات منهج ${esc(name(k))} <small>كتاب المدرسة بالترتيب</small></div>${lesMapHtml(t)}` : '';
  return sw + lesGuideHtml() + (prHtml || mapHtml ? prHtml + mapHtml : '');
}
function lesMapHtml(t) {
  if (!t) return '';
  const th = LES_THEME[t.subject_key] || LES_THEME.sci, best = t.best || {}, all = (t.units || []).flatMap(u => u.lessons || []);
  const ready = all.filter(l => l.has), doneN = ready.filter(l => best[l.id] != null).length;
  const cur = t.locked ? ready.find(l => l.id === t.sample && best[l.id] == null) || null : (ready.find(l => l.done && best[l.id] == null) || ready.find(l => best[l.id] == null));
  const xs = [0, 46, 70, 46, 0, -46, -70, -46]; let j = 0;
  const node = l => { const b = best[l.id], me = l === cur, st = b == null ? 0 : b >= 90 ? 3 : b >= 60 ? 2 : 1, off = xs[j++ % 8], free = t.locked && l.id === t.sample, can = l.has && (!t.locked || free);
    const tapd = can ? `lSfx('tap'); pLessonOpen(${jsq(l.id)})` : t.locked ? `showToast('🔒 الرحلات بتتفتح أول ما حصص المادة دي ترجع')` : `showToast('الرحلة دي بتتجهّز وهتنزل قريب 🛠️')`;
    return `<div class="lp-row" style="--x:${off}px">
      ${me ? `<div class="lp-tip">${free ? 'رحلة مجانية 🎁 جرّبها' : l.done ? 'اتشرحت في الحصة — ذاكرها 👇' : 'رحلتك الجاية 👇'}</div>` : ''}
      <button class="lp-node ${st ? 'done' : can ? 'open' : 'lock'} ${me ? 'cur' : ''} ${st === 3 ? 'gold' : ''}" onclick="${tapd}" aria-label="${esc(l.title)}">
        ${me ? '<i class="lp-ring"></i>' : ''}<span class="lp-ic">${st ? (st === 3 ? '👑' : '✓') : free ? '🎁' : can ? (me ? '★' : th.ic) : t.locked ? '🔒' : '🔜'}</span>
        ${st ? `<span class="lp-stars">${'<b>★</b>'.repeat(st)}${'<b class="o">★</b>'.repeat(3 - st)}</span>` : ''}</button>
      ${me ? `<span class="lp-mascot">${sMascot(70, 'sq-wave')}</span>` : ''}
      <div class="lp-lbl"><b dir="auto">${esc(l.title)}</b><small>${l.done ? '✅ اتشرح في الحصة' : can ? '' : t.locked ? '' : 'قريباً'}</small></div></div>`; };
  const html = (t.units || []).map((u, i) => { const [c1, c2] = L_UNIT_COL[i % L_UNIT_COL.length], ls = u.lessons || [], nd = ls.filter(l => best[l.id] != null).length, won = ls.length && ls.every(l => (best[l.id] ?? 0) >= 60);
    return `<div class="lp-unit" style="--c:${c1};--d:${c2}">
      <div class="lp-banner"><div><small>${u.no < 90 ? `الوحدة ${u.no}` : 'إضافي'}</small><b dir="auto">${esc(u.title)}</b><span>${nd} من ${ls.length} رحلات</span></div><span class="lp-bn-ic">${won ? '🏆' : th.ic}</span></div>
      ${ls.map(node).join('')}
      <div class="lp-row" style="--x:${xs[j++ % 8]}px"><div class="lp-node trophy ${won ? 'won' : ''}" onclick="lSfx('${won ? 'win' : 'tap'}'); showToast(${jsq(won ? 'كسبت كاس الوحدة دي 🏆' : 'خلّص رحلات الوحدة دي (2 نجمة على الأقل) وتكسب الكاس 🏆')})"><span class="lp-ic">🏆</span></div></div></div>`; }).join('');
  return `<div class="s-card lp les-map ${th.sky}-soft"><div class="l-card-h"><b>${th.ic} ${esc(th.world)}</b><span class="sub small">${doneN}/${ready.length || all.length} رحلات</span></div>
    ${t.locked ? `<div class="p-cur-lock small">${t.taking ? '🔒 باقي الرحلات بتتفتح أول ما حصص المادة دي ترجع — قول لبابا وماما 🙂' : '🔒 المادة دي لسه مش معاك في الأكاديمية — جرّب الرحلة المجانية 🎁 ولو عجبتك قول لبابا وماما'}</div>` : `<div class="l-pbar"><span style="width:${ready.length ? Math.round(doneN / ready.length * 100) : 0}%"></span><em>${ready.length ? (doneN === ready.length ? 'خلّصت كل الرحلات 🎉' : `كل رحلة: شرح بصوت صقّور + أسئلة سريعة + تحدي ⚡`) : 'الرحلات بتتجهّز وهتنزل قريب 🛠️'}</em></div>`}
    <div class="lp-path">${html}</div></div>`;
}

// 🎁 بعد الرحلة المجانية: دعوة لطيفة للاشتراك
function lesTeaserEnd(L) {
  const all = [...(P.scur || []), ...Object.entries(P.cur || {}).flatMap(([kid, ts]) => ts.map(t => ({ ...t, kid })))];
  const t = all.find(x => x.locked && x.sample === L.d.id);
  if (!t && !L.d.demo) return '';
  const nh = t ? (t.units || []).reduce((a, u) => a + (u.lessons || []).filter(l => l.has).length, 0) : 0;
  if (L.st) return `<div class="les-cta">🎁 دي كانت رحلة مجانية!${nh ? ` فيه <b>${nh - 1}</b> رحلة تانية مستنياك` : ''} — قول لبابا وماما يفتحوها لك 🔓</div>`;
  return `<div class="les-cta">🎁 دي كانت رحلة مجانية من ${nh ? `<b>${nh}</b> رحلة` : 'رحلات منهج المدرسة'} — مع الحصص بتتفتح كلها، ومعاها تمرين بعد كل حصة وتقرير المعلم.
    <button class="s-btn s-btn-go" style="margin-top:10px;width:100%" onclick="lesClose(); setTimeout(() => pUnlock(${jsq(t?.kid || null)}, ${jsq(t?.subject_key || null)}, ${t?.taking ? 'true' : 'false'}), 250)">🔓 عايزين نفتحها</button></div>`;
}

/* ✨ الطالب مالوش حصص دلوقتي: نوريه اللي مستنيه + رحلة مجانية بدل صفحة فاضية */
function sBackHtml(study) {
  const k = (P.data?.kids || [])[0] || {}, g = k.gender === 'f', nm = String(k.name || '').split(/[\s(]/)[0];
  const t = (P.scur || []).find(x => x.locked && x.sample), nh = t ? (t.units || []).reduce((a, u) => a + (u.lessons || []).filter(l => l.has).length, 0) : 0;
  return `<div class="s-card s-back"><div class="s-back-top"><div>${sMascot(96, 'sq-wave')}</div>
      <div class="les-bub" dir="rtl">${study ? '' : `وحشتني${nm ? ` يا ${esc(nm)}` : ''}! 🥺<br>`}مستنياك هنا رحلات مذاكرة ممتعة 👇</div></div>
    <div class="s-back-g">
      <div><span>🗺️</span><b>رحلات دروس منهجك</b><small>شرح بصوتي وأسئلة وتحدي</small></div>
      <div><span>🎯</span><b>تمرين بعد كل حصة</b><small>زي اللعبة وبنقط ⚡</small></div>
      <div><span>🏆</span><b>أوسمة وكاسات</b><small>وشهادة كل شهر</small></div></div>
    <button class="s-btn s-btn-go" style="width:100%;margin-top:12px" onclick="${t ? `pLessonOpen(${jsq(t.sample)})` : 'sDemoLesson()'}">🎁 ${g ? 'جرّبي' : 'جرّب'} رحلة مجانية${nh > 1 ? ` (من ${nh} رحلة)` : ''}</button>
    <div class="sub small" style="text-align:center;margin-top:8px">ولو عجبتك ${g ? 'قولي' : 'قول'} لبابا وماما يرجّعوا الحصص 🙂</div></div>`;
}
async function sDemoLesson() {
  let d; try { const r = await sb.rpc('student_demo_lesson', { p_token: P.token }); d = r.data; } catch (e) {}
  if (!d) return showToast('الرحلة مش متاحة دلوقتي', true);
  pLessonShuffle(d); lesStart(d, { subj: 'sci' });
}
