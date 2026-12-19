/* ================= 🎮 تجربة الطالب v2 — أستاذ أونلاين =================
   - تمرين بعد الحصة بأشكال كتير: اختيار، صح/غلط، أكمل الفراغ، وصّل، رتّب الكلمات، اكتب الإجابة، اسمع واختار
     (التصحيح على السيرفر: student_practice_answer2 — الطالب مايشوفش الإجابة قبل ما يجاوب)
   - صقّور بيتفاعل مع كل إجابة + كومبو + شاشة نهاية فيها أرقام + "صحّح غلطاتك"
   - مراجعة سريعة متباعدة (اللي غلطت فيه يرجعلك بدري، واللي عرفته يرجع بعد أيام أطول)
   - سلسلة الأيام (مع يوم راحة أسبوعي) + 3 مهام كل يوم + صندوق مكافأة + تحدي الشهر وميدالية تتجمع
   - ألعاب الدرس: من أسئلة الطالب نفسها، تتفتح بعد التمرين، 3 مرات في اليوم بالكتير
   - مفيش ترتيب ولا مقارنة بين الطلاب: كل طالب بيتنافس مع نفسه بس
   بيشتغل بعد parent.js (بيستخدم P و sb و esc و jsq و fmt و pDayKey و sMascot و sSoundOn) */

/* ---------- أدوات ---------- */
const L_TYPES = { mcq: 'اختار الإجابة الصح', tf: 'صح ولا غلط؟', fill: 'كمّل الجملة', match: 'وصّل كل حاجة باللي يناسبها', order: 'رتّب الكلمات', type: 'اكتب الإجابة', listen: 'اسمع واختار' };
const L_TYPES_EN = { mcq: 'Choose the right answer', tf: 'True or false?', fill: 'Complete the sentence', match: 'Match the pairs', order: 'Put the words in order', type: 'Type the answer', listen: 'Listen and choose' };
const lType = q => q?.type || 'mcq';
const lEn = s => /[A-Za-z]{3}/.test(String(s || ''));
const lToday = () => pDayKey(new Date().toISOString(), P.tz);
const lDayOf = iso => pDayKey(iso, P.tz);
const lAddDays = (key, n) => { const d = new Date(key + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const lReduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
const lLS = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const lNorm = t => String(t ?? '').toLowerCase().replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
  .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/٫/g, '.').replace(/،/g, ',')
  .replace(/[\u064B-\u0652\u0640]/g, '').replace(/(?<![0-9])[.,]|[.,](?![0-9])/g, ' ').replace(/[\s!?؟:;"'()\-]+/g, ' ').trim();
const lShuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const lHash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const lPick = (arr, seed) => arr[lHash(seed) % arr.length];
function lHaptic(p) { try { navigator.vibrate?.(p); } catch (e) {} }

/* أصوات (من غير ملفات — WebAudio) */
// 🍏 الآيفون: الصوت لازم يتفتح من لمسة، وزرار الصامت بيكتم WebAudio — audioSession = playback بيخلي الأصوات تشتغل (زي الفيديو)
function lAudioUnlock() {
  try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) {}
  try {
    const A = window._sAC ||= new (window.AudioContext || window.webkitAudioContext)();
    if (A.state !== 'running') A.resume();
    if (!window._lAudioPrimed) { const b = A.createBuffer(1, 1, 22050), s = A.createBufferSource(); s.buffer = b; s.connect(A.destination); s.start(0); window._lAudioPrimed = true; }
  } catch (e) {}
}
['touchend', 'pointerdown', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, lAudioUnlock, { capture: true, passive: true }));
function lSfx(kind) {
  if (typeof sSoundOn === 'function' && !sSoundOn()) return;
  try {
    const A = window._sAC ||= new (window.AudioContext || window.webkitAudioContext)(); if (A.state !== 'running') A.resume();
    const S = {
      ok: [[784, 0, 'triangle'], [1175, .09, 'triangle']], bad: [[330, 0, 'sine'], [262, .12, 'sine']], tap: [[660, 0, 'triangle']],
      combo: [[659, 0, 'square'], [880, .07, 'square'], [1319, .14, 'square']], chest: [[523, 0, 'triangle'], [659, .1, 'triangle'], [784, .2, 'triangle'], [1047, .3, 'triangle'], [1568, .42, 'triangle']],
      flip: [[1200, 0, 'sine']], pop: [[988, 0, 'triangle'], [1480, .05, 'triangle']], whoosh: [[400, 0, 'sawtooth']], chirp: [[2100, 0, 'sine'], [2700, .06, 'sine'], [2300, .13, 'sine'], [3000, .2, 'sine']], tick: [[1500, 0, 'square']],
      win: [[659, 0, 'triangle'], [784, .11, 'triangle'], [1047, .22, 'triangle']], level: [[523, 0, 'triangle'], [659, .11, 'triangle'], [784, .22, 'triangle'], [1047, .33, 'triangle'], [1319, .44, 'triangle']],
    }[kind] || [[880, 0, 'triangle']];
    const vol = kind === 'tick' ? .05 : kind === 'whoosh' ? .06 : kind === 'chirp' ? .07 : kind === 'combo' ? .12 : .22;
    S.forEach(([f, d, w]) => { const o = A.createOscillator(), g = A.createGain(), t = A.currentTime + d;
      o.type = w; o.frequency.setValueAtTime(f, t); if (kind === 'whoosh') o.frequency.exponentialRampToValueAtTime(1400, t + .25); if (kind === 'chirp') o.frequency.exponentialRampToValueAtTime(f * 1.35, t + .05);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + (kind === 'bad' ? .3 : .28));
      o.connect(g).connect(A.destination); o.start(t); o.stop(t + .35); });
  } catch (e) {}
}
/* 🔊 قراءة بصوت (للأسئلة والاستماع) */
function lSay(text, slow) {
  try { if (!slow && window._lp && typeof lesTryAudio === 'function' && (lesTryAudio(text) || (/\.\.\./.test(text) && lesTryAudio(String(text).replace(/\.\.\./g, '___'))))) return true; // صوت صقّور المتسجّل في رحلة الدرس
    if (!window.speechSynthesis || !text) return false;
    speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(String(text)); const en = lEn(text) && !/[\u0600-\u06FF]/.test(text);
    u.lang = en ? 'en-US' : 'ar-SA'; u.rate = slow ? 0.6 : (en ? 0.9 : 0.95);
    const v = speechSynthesis.getVoices().find(v => v.lang && v.lang.toLowerCase().startsWith(en ? 'en' : 'ar')); if (v) u.voice = v;
    speechSynthesis.speak(u); return true; } catch (e) { return false; }
}
const lCanSay = () => !!window.speechSynthesis;

/* ---------- 🎨 شخصيات الأكاديمية (رسم أصلي) ---------- */
// "شعلة" — شخصية سلسلة الأيام
function lFlame(size = 80, lit = true, extra = '') {
  const a = lit ? ['#ffd166', '#ff9f1c', '#ff5d3a'] : ['#e5e7eb', '#cbd5e1', '#94a3b8'];
  return `<svg class="l-flame ${lit ? 'lit' : 'off'} ${extra}" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">
    <defs><radialGradient id="lfl${lit ? 1 : 0}" cx="50%" cy="72%" r="60%"><stop offset="0" stop-color="${a[0]}"/><stop offset=".55" stop-color="${a[1]}"/><stop offset="1" stop-color="${a[2]}"/></radialGradient></defs>
    <ellipse cx="50" cy="95" rx="22" ry="3.5" fill="rgba(0,0,0,.12)"/>
    <g class="l-fl-body"><path d="M50 6 C58 22 78 30 80 56 C82 78 68 92 50 92 C32 92 18 78 20 58 C21 44 30 38 33 26 C38 34 41 38 45 40 C44 28 46 16 50 6Z" fill="url(#lfl${lit ? 1 : 0})"/>
      <path d="M50 40 C56 50 66 56 64 70 C63 80 57 86 50 86 C43 86 36 80 36 71 C36 62 43 58 46 50 C48 54 50 55 51 56 C50 50 49 46 50 40Z" fill="${lit ? '#fff3c4' : '#f1f5f9'}" opacity=".85"/>
      <g class="l-fl-face"><circle cx="42" cy="66" r="4.2" fill="#1f2937"/><circle cx="58" cy="66" r="4.2" fill="#1f2937"/><circle cx="43.3" cy="64.6" r="1.4" fill="#fff"/><circle cx="59.3" cy="64.6" r="1.4" fill="#fff"/>
        ${lit ? '<path d="M44 74 Q50 80 56 74" stroke="#1f2937" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="36" cy="72" rx="3.5" ry="2.2" fill="#ff7aa2" opacity=".55"/><ellipse cx="64" cy="72" rx="3.5" ry="2.2" fill="#ff7aa2" opacity=".55"/>'
          : '<path d="M45 76 Q50 73 55 76" stroke="#1f2937" stroke-width="3" fill="none" stroke-linecap="round"/>'}</g></g></svg>`;
}
// صندوق المكافأة
function lChest(open, size = 96) {
  return `<svg class="l-chest ${open ? 'open' : ''}" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">
    <ellipse cx="50" cy="92" rx="34" ry="4" fill="rgba(0,0,0,.12)"/>
    ${open ? '<g class="l-ch-glow"><circle cx="50" cy="46" r="30" fill="#fff7c2" opacity=".8"/><path d="M50 8 L54 30 L50 26 L46 30Z M22 22 L38 36 L33 37Z M78 22 L62 36 L67 37Z" fill="#ffd43b"/></g>' : ''}
    <rect x="16" y="50" width="68" height="38" rx="6" fill="#b45309"/><rect x="16" y="50" width="68" height="10" fill="#92400e"/>
    <rect x="44" y="50" width="12" height="38" fill="#fbbf24"/><rect x="20" y="62" width="60" height="3" fill="#78350f" opacity=".4"/>
    <g class="l-ch-lid"><path d="M16 50 L16 38 Q16 22 50 22 Q84 22 84 38 L84 50Z" fill="#d97706"/><path d="M44 23 L56 23 L56 50 L44 50Z" fill="#fbbf24"/>
      <rect x="45.5" y="42" width="9" height="11" rx="2" fill="#fde68a" stroke="#92400e" stroke-width="1.5"/></g></svg>`;
}
// ميدالية الشهر (لون وشكل مختلف كل شهر)
const L_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const L_MON_IC = ['❄️', '💙', '🌸', '🌼', '🌻', '☀️', '🏖️', '🍉', '🎒', '🍂', '🍁', '⛄'];
const L_MON_COL = [['#60a5fa', '#1d4ed8'], ['#f472b6', '#be185d'], ['#34d399', '#047857'], ['#a3e635', '#4d7c0f'], ['#fbbf24', '#b45309'], ['#fb923c', '#c2410c'], ['#22d3ee', '#0e7490'], ['#f87171', '#b91c1c'], ['#818cf8', '#4338ca'], ['#f59e0b', '#92400e'], ['#d97706', '#7c2d12'], ['#93c5fd', '#1e40af']];
function lMedal(mk, earned = true, size = 72) {
  const m = Number(String(mk).slice(5, 7)) - 1, [c1, c2] = L_MON_COL[m] || L_MON_COL[0], id = 'lmd' + mk.replace('-', '');
  return `<svg class="l-medal ${earned ? '' : 'off'}" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
    <path d="M30 4 L44 36 L36 40 L22 8Z" fill="${c2}"/><path d="M70 4 L56 36 L64 40 L78 8Z" fill="${c1}"/>
    <circle cx="50" cy="62" r="32" fill="#fcd34d"/><circle cx="50" cy="62" r="27" fill="url(#${id})"/>
    <path d="M50 44 l5.3 10.8 11.9 1.7 -8.6 8.4 2 11.8 -10.6 -5.6 -10.6 5.6 2 -11.8 -8.6 -8.4 11.9 -1.7Z" fill="#fff" opacity=".95"/>
    <circle cx="50" cy="62" r="30" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/></svg>`;
}

/* ---------- 📊 النشاط (من السيرفر) ---------- */
function lActOf(kidId) { return P.mode === 'student' ? (P.act || { log: [], ans: [] }) : ((P.pact || {})[kidId] || { log: [], ans: [] }); }
function lActXp(kidId) { return (lActOf(kidId).log || []).reduce((a, x) => a + (Number(x.xp) || 0), 0); }
// الأيام اللي بتتحسب في السلسلة (قرار محمد 17 ديسمبر): يوم خلّص فيه تمرين كامل، أو عمل مراجعة سريعة لآخرها.
// فتح تمرين وقفله، أو إجابة سؤال لوحده، أو لعبة، مش بيتحسبوا
function lActiveDays(kidId) {
  const A = lActOf(kidId), s = new Set();
  (A.done || []).forEach(x => x?.at && s.add(lDayOf(x.at))); // من السيرفر: يوم ما كل تمرين اتقفل
  if (P.mode === 'student') (P.practice || []).forEach(x => {
    const a = x.answers || [], n = (x.questions || []).length;
    if (!n || new Set(a.map(y => y.qi)).size < n) return;
    const last = a.map(y => y.at).filter(Boolean).sort().pop(); if (last) s.add(lDayOf(last));
  });
  (A.log || []).filter(x => x.k === 'review').forEach(x => s.add(lDayOf(x.at)));
  return s;
}
const lWeekStart = key => { const d = new Date(key + 'T12:00:00Z'), w = d.getUTCDay(); return lAddDays(key, -((w + 1) % 7)); }; // الأسبوع من السبت
// 🔥 السلسلة: أيام ورا بعض فيها تعلّم — ومسموح يوم راحة واحد في الأسبوع من غير ما السلسلة تتقطع
function lStreak(kidId) {
  const on = lActiveDays(kidId), today = lToday(), rest = new Set(), usedWk = new Set();
  let d = on.has(today) ? today : lAddDays(today, -1), n = 0, pend = null;
  for (let i = 0; i < 400; i++) {
    if (on.has(d)) { n++; pend = null; }
    else { const wk = lWeekStart(d); if (pend || usedWk.has(wk)) break; usedWk.add(wk); rest.add(d); pend = d; }
    d = lAddDays(d, -1);
  }
  if (pend) rest.delete(pend); // يوم راحة في أول السلسلة (قبل أول يوم شغال) مالوش لازمة
  return { n, on, rest, today, todayOn: on.has(today) };
}
function lWeekStrip(kidId, big) {
  const st = lStreak(kidId), ws = lWeekStart(st.today), names = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'];
  return `<div class="l-week ${big ? 'big' : ''}">${names.map((nm, i) => { const k = lAddDays(ws, i), on = st.on.has(k), rs = st.rest.has(k), fut = k > st.today, td = k === st.today;
    return `<div class="l-wd ${on ? 'on' : rs ? 'rest' : fut ? 'fut' : 'off'} ${td ? 'today' : ''}" style="--i:${i}"><small>${nm}</small><span>${on ? '✓' : rs ? '🌙' : td ? '•' : ''}</span></div>`; }).join('')}</div>`;
}

/* ---------- 🧠 كل الأسئلة اللي الطالب جاوبها (للمراجعة والألعاب) ---------- */
function lAnswered() {
  const out = [];
  (P.practice || []).forEach(x => (x.answers || []).forEach(a => { const q = (x.questions || [])[a.qi]; if (q) out.push({ set: x, qi: a.qi, q, a }); }));
  return out;
}
// الحل كنص (للعرض)
function lSolText(q, sol) {
  const t = lType(q);
  if (t === 'match') return (q.left || []).map((l, i) => `${l} ↔ ${(q.right || [])[(sol || [])[i]] ?? '؟'}`).join(' · ');
  if (t === 'order') return (sol || []).map(k => (q.tokens || [])[k]).join(' ');
  if (t === 'type') return String(sol ?? '');
  return (q.options || [])[sol] ?? '';
}
// تصحيح محلي (للمراجعة والتصحيح — الإجابة معروفة بعد أول محاولة) — نفس منطق السيرفر
function lGradeLocal(q, resp, sol) {
  const t = lType(q);
  if (t === 'match') return Array.isArray(resp) && JSON.stringify(resp) === JSON.stringify(sol);
  if (t === 'order') return Array.isArray(resp) && lNorm(resp.map(k => q.tokens[k]).join(' ')) === lNorm((sol || []).map(k => q.tokens[k]).join(' '));
  if (t === 'type') return !!lNorm(resp) && lNorm(resp) === lNorm(sol);
  return resp === sol;
}

/* ---------- 🔁 المراجعة المتباعدة (صناديق: 1 → 3 → 7 → 14 → 30 يوم) ---------- */
const L_BOX = [1, 3, 7, 14, 30];
const lBoxKey = () => 'l_box_' + (P.data?.kids?.[0]?.id || 'x');
function lReviewPool() {
  const box = lLS.get(lBoxKey(), {}), now = Date.now();
  return lAnswered().filter(it => it.a.at && now - new Date(it.a.at) > 18 * 3600e3).map(it => {
    const k = it.set.id + ':' + it.qi, b = box[k];
    const due = b ? b.due : new Date(it.a.at).getTime() + (it.a.correct ? 3 : 1) * 864e5;
    return { ...it, key: k, due, lvl: b ? b.b : (it.a.correct ? 1 : 0) };
  }).sort((x, y) => x.due - y.due);
}
function lReviewDue() { const now = Date.now(); return lReviewPool().filter(x => x.due <= now); }
function lBoxUpdate(key, ok) {
  const box = lLS.get(lBoxKey(), {}), cur = box[key]?.b ?? 0, b = ok ? Math.min(cur + 1, L_BOX.length - 1) : 0;
  box[key] = { b, due: Date.now() + L_BOX[b] * 864e5 }; lLS.set(lBoxKey(), box);
}

/* ---------- 📋 مهام اليوم + صندوق + تحدي الشهر ---------- */
function lTodayStats() {
  const k = P.data?.kids?.[0], A = lActOf(k?.id), td = lToday(), log = (A.log || []).filter(x => lDayOf(x.at) === td);
  const ans = (A.ans || []).filter(x => lDayOf(x.at) === td);
  const setsDone = (P.practice || []).filter(x => (x.answers || []).length >= (x.questions || []).length && (x.answers || []).some(a => a.at && lDayOf(a.at) === td)).length;
  return { correct: ans.filter(x => x.ok).length + log.filter(x => x.k === 'review').reduce((a, x) => a + (x.n || 0), 0),
    answered: ans.length, setsDone, reviews: log.filter(x => x.k === 'review').length, fixes: log.filter(x => x.k === 'fix').length, games: log.filter(x => x.k === 'game').length,
    quests: log.filter(x => x.k === 'quest').map(x => x.ref), chest: log.some(x => x.k === 'chest'), combo: lLS.get('l_combo_' + td, 0) };
}
const L_QUESTS = {
  ans5: { ic: '🎯', t: 'جاوب 5 أسئلة صح', n: 5, p: s => s.correct },
  ans10: { ic: '💯', t: 'جاوب 10 أسئلة صح', n: 10, p: s => s.correct },
  prac1: { ic: '🧠', t: 'خلّص تمرين حصة', n: 1, p: s => s.setsDone },
  rev1: { ic: '🔁', t: 'اعمل مراجعة سريعة', n: 1, p: s => s.reviews },
  combo3: { ic: '🔥', t: '3 إجابات صح ورا بعض', n: 3, p: s => s.combo },
  combo5: { ic: '⚡', t: '5 إجابات صح ورا بعض', n: 5, p: s => s.combo },
  game1: { ic: '🎮', t: 'العب لعبة من ألعاب الدرس', n: 1, p: s => s.games },
  fix1: { ic: '🩹', t: 'صحّح غلطة قديمة', n: 1, p: s => s.fixes },
};
function lQuests() {
  const td = lToday(), open = (P.practice || []).some(x => (x.answers || []).length < (x.questions || []).length), pool = lReviewPool().length;
  if (!(P.practice || []).length) return [];
  const wrong = lAnswered().some(x => !x.a.correct);
  const can = id => id === 'prac1' ? open : id === 'rev1' ? pool >= 3 : id === 'game1' ? lGamePool().length >= L_GAME_MIN && (open || pool >= 3) : id === 'fix1' ? wrong : id === 'ans10' ? (open || pool >= 5) : id === 'combo5' ? (open || pool >= 5) : (open || pool >= 3);
  // مهام اليوم بتتثبت أول ما تظهر (عشان ماتتغيرش لو الطالب خلّص التمرين)
  const kk = 'l_q_' + (P.data?.kids?.[0]?.id || '') + '_' + td; let ids = lLS.get(kk, null);
  if (!Array.isArray(ids) || ids.length !== 3 || ids.some(id => !L_QUESTS[id])) {
    const first = open ? 'prac1' : can('rev1') ? 'rev1' : 'ans5';
    const grp = id => id.replace(/\d+$/, ''); // مهمتين من نفس النوع (زي كومبو 3 وكومبو 5) مايتختاروش مع بعض
    const rest = Object.keys(L_QUESTS).filter(id => id !== first && can(id) && !(first === 'prac1' && id === 'ans10')).sort((a, b) => lHash(td + a) - lHash(td + b));
    ids = [first]; for (const id of rest) if (ids.length < 3 && !ids.some(x => grp(x) === grp(id))) ids.push(id);
    if (ids.length < 3) ids = [...ids, ...['ans5', 'combo3', 'ans10'].filter(id => !ids.includes(id))].slice(0, 3);
    lLS.set(kk, ids);
  }
  const s = lTodayStats();
  return ids.map(id => ({ id, ...L_QUESTS[id], v: Math.min(L_QUESTS[id].n, L_QUESTS[id].p(s)), claimed: s.quests.includes(id) }));
}
let _lClaiming = false;
async function lClaimQuests() { // أي مهمة خلصت ولسه ما اتسجلتش → نسجلها (السيرفر بيحط حدود)
  if (_lClaiming || P.mode !== 'student' || typeof PORTAL_PREVIEW !== 'undefined' && PORTAL_PREVIEW) return;
  const q = lQuests().filter(x => x.v >= x.n && !x.claimed); if (!q.length) return;
  _lClaiming = true;
  for (const x of q) {
    try { const { data } = await sb.rpc('student_activity_add', { p_token: P.token, p_kind: 'quest', p_ref: x.id, p_n: 1 });
      if (data?.ok) { (P.act ||= { log: [], ans: [] }).log.push({ k: 'quest', ref: x.id, n: 1, xp: data.xp, at: new Date().toISOString() }); lToast(`${x.ic} مهمة خلصت: ${x.t}`, `+${data.xp} ⚡`); lSfx('pop'); }
    } catch (e) {}
  }
  _lClaiming = false;
  if (!document.querySelector('#s-quiz:not(.hidden),#l-game,#l-over')) parentRender();
}
function lToast(t, b) {
  const el = document.createElement('div'); el.className = 'l-toast'; el.innerHTML = `<span>${esc(t)}</span>${b ? `<b>${esc(b)}</b>` : ''}`;
  document.body.appendChild(el); setTimeout(() => el.classList.add('out'), 2600); setTimeout(() => el.remove(), 3100);
}
function lQuestsHtml() {
  const Q = lQuests(); if (!Q.length) return '';
  const s = lTodayStats(), all = Q.every(x => x.claimed), done = Q.filter(x => x.claimed).length;
  return `<div class="s-card l-quests"><div class="l-card-h"><b>📋 مهام النهارده</b><span class="sub small">${done}/${Q.length}</span></div>
    ${Q.map(x => `<div class="l-q ${x.claimed ? 'done' : ''}"><span class="l-q-ic">${x.claimed ? '✅' : x.ic}</span><div style="flex:1"><div class="l-q-t">${esc(x.t)}</div>
      <div class="l-pbar"><span style="width:${Math.round(x.v / x.n * 100)}%"></span><em>${x.v}/${x.n}</em></div></div><small class="l-q-xp">+5⚡</small></div>`).join('')}
    <div class="l-chest-row ${all && !s.chest ? 'ready' : ''}" ${all && !s.chest ? 'onclick="lOpenChest()"' : ''}>${lChest(s.chest, 64)}
      <div><b>${s.chest ? 'فتحت صندوق النهارده 🎉' : all ? 'الصندوق جاهز! دوس افتحه 🎁' : 'خلّص التلات مهام وافتح الصندوق'}</b><div class="sub small">${s.chest ? 'بكرة فيه صندوق جديد' : '+15 ⚡ مفاجأة'}</div></div></div>
  </div>`;
}
async function lOpenChest() {
  const ov = lOverlay(`<div class="l-chest-open">${lChest(false, 180)}</div><h2 class="l-ov-t">صندوق المكافأة 🎁</h2><div class="sub">دوس على الصندوق!</div>`);
  const box = ov.querySelector('.l-chest-open'); let opened = false;
  box.onclick = async () => {
    if (opened) return; opened = true; box.classList.add('shake'); lSfx('tick'); lHaptic(40);
    let xp = 15;
    try { const { data } = await sb.rpc('student_activity_add', { p_token: P.token, p_kind: 'chest', p_ref: lToday(), p_n: 1 });
      if (data && !data.ok) { xp = 0; } else if (data) { xp = data.xp; (P.act ||= { log: [], ans: [] }).log.push({ k: 'chest', ref: lToday(), n: 1, xp, at: new Date().toISOString() }); } } catch (e) {}
    setTimeout(() => { box.innerHTML = lChest(true, 180); box.classList.remove('shake'); box.classList.add('opened'); lSfx('chest'); lHaptic([30, 40, 80]); lConfetti(ov, 50);
      ov.querySelector('.l-ov-t').textContent = xp ? `+${xp} ⚡ مكافأة!` : 'الصندوق ده اتفتح قبل كده 😉';
      ov.querySelector('.sub').innerHTML = `${sMascot(70, 'sq-happy')}<div>برافو! خلّصت كل مهام النهارده 💪</div><button class="s-btn s-btn-go" style="margin-top:12px" onclick="lOverlayClose()">يا سلام 🎉</button>`; }, 700);
  };
}
// 🏆 تحدي الشهر: 30 مهمة في الشهر → ميدالية الشهر
const L_CH_N = 30;
function lChallenge(kidId) {
  const A = lActOf(kidId), mk = lToday().slice(0, 7), q = (A.log || []).filter(x => x.k === 'quest' && lDayOf(x.at).slice(0, 7) === mk).length;
  const won = (A.log || []).filter(x => x.k === 'challenge').map(x => x.ref).filter(Boolean);
  const [y, m] = mk.split('-').map(Number), last = new Date(Date.UTC(y, m, 0)).getUTCDate(), left = last - Number(lToday().slice(8, 10));
  return { mk, q, won, got: won.includes(mk), left, name: L_MONTHS[m - 1], ic: L_MON_IC[m - 1] };
}
function lChallengeHtml() {
  const k = P.data?.kids?.[0]; if (!k || !(P.practice || []).length) return '';
  const c = lChallenge(k.id), pct = Math.min(100, Math.round(c.q / L_CH_N * 100));
  if (c.q >= L_CH_N && !c.got && !(typeof PORTAL_PREVIEW !== 'undefined' && PORTAL_PREVIEW)) setTimeout(lClaimChallenge, 400);
  return `<div class="s-card l-chal"><div class="l-chal-m">${lMedal(c.mk, c.got, 76)}</div><div style="flex:1">
      <small>تحدي الشهر ${c.ic}</small><b class="l-chal-t">تحدي ${esc(c.name)}: ${L_CH_N} مهمة</b>
      <div class="l-pbar big"><span style="width:${pct}%"></span><em>${Math.min(c.q, L_CH_N)}/${L_CH_N}</em></div>
      <div class="sub small">${c.got ? 'كسبت ميدالية الشهر! 🏅 اتحطت في خزانة جوايزك' : `فاضل ${c.left} يوم — كل يوم تخلّص مهامه بيقرّبك من ميدالية ${esc(c.name)}`}</div></div></div>`;
}
async function lClaimChallenge() {
  if (window._lChal) return; window._lChal = 1;
  const k = P.data?.kids?.[0], c = lChallenge(k.id);
  try { const { data } = await sb.rpc('student_activity_add', { p_token: P.token, p_kind: 'challenge', p_ref: c.mk, p_n: L_CH_N });
    if (data?.ok) { P.act.log.push({ k: 'challenge', ref: c.mk, n: L_CH_N, xp: data.xp, at: new Date().toISOString() });
      const ov = lOverlay(`<div class="l-medal-big">${lMedal(c.mk, true, 170)}</div><h2 class="l-ov-t">ميدالية ${esc(c.name)} ليك! 🏅</h2>
        <div class="sub">خلّصت ${L_CH_N} مهمة الشهر ده — ده التزام أبطال 💪<br><b class="s-xp">+${data.xp} ⚡</b></div><button class="s-btn s-btn-go" style="margin-top:14px" onclick="lOverlayClose()">في الخزانة! 🏆</button>`);
      lSfx('level'); lConfetti(ov, 70); lHaptic([40, 40, 120]); }
  } catch (e) {}
}
function lTrophiesHtml() {
  const k = P.data?.kids?.[0]; if (!k) return ''; const c = lChallenge(k.id); if (!c.won.length) return '';
  return `<div class="s-card"><b>🏆 خزانة الجوايز</b><div class="l-trophies">${c.won.sort().map(mk => `<div class="l-tro">${lMedal(mk, true, 64)}<small>${esc(L_MONTHS[Number(mk.slice(5, 7)) - 1])} ${mk.slice(0, 4)}</small></div>`).join('')}</div></div>`;
}

/* ---------- 🔥 شاشة السلسلة ---------- */
function lStreakChip() {
  const k = P.data?.kids?.[0]; if (!k) return ''; const st = lStreak(k.id);
  return `<div class="s-stat fire l-st-chip ${st.todayOn ? 'lit' : ''}" onclick="lStreakShow(); lSfx('tap')"><span>${lFlame(30, st.n > 0 || st.todayOn)}</span><b>${st.n}</b><small>${st.n === 1 ? 'يوم' : 'يوم ورا بعض'}</small></div>`;
}
function lStreakShow(justNow) {
  const k = P.data?.kids?.[0]; if (!k) return; const st = lStreak(k.id);
  const msg = justNow ? (st.n === 1 ? 'أول يوم في سلسلتك! بكرة نكمّل 🌱' : `مدّيت السلسلة! ${st.n} يوم تعلّم ورا بعض 💪`)
    : st.todayOn ? 'النهارده اتحسب ✓ — شوفك بكرة!' : st.n ? 'خلّص تمرين أو مراجعة سريعة النهارده عشان السلسلة تكمل 🔥' : 'ابدأ سلسلتك: خلّص تمرين أو مراجعة سريعة النهارده!';
  const ov = lOverlay(`<div class="l-st-big">${lFlame(150, st.n > 0 || st.todayOn, justNow ? 'pop' : '')}<b class="l-st-num" data-to="${st.n}">${justNow && st.n > 1 ? st.n - 1 : st.n}</b></div>
    <h2 class="l-ov-t">${st.n ? `${st.n} يوم ورا بعض!` : 'سلسلة الأيام'}</h2><div class="sub">${msg}</div>
    ${lWeekStrip(k.id, true)}
    <div class="sub small l-st-note">🌙 يوم راحة: لو فوّت يوم واحد في الأسبوع السلسلة مش بتتقطع</div>
    <button class="s-btn s-btn-go" style="margin-top:14px" onclick="lOverlayClose()">${justNow ? 'هكمّل بكرة 💪' : 'تمام'}</button>`, 'l-ov-streak');
  if (justNow && st.n > 1) setTimeout(() => { const el = ov.querySelector('.l-st-num'); if (el) { el.textContent = st.n; el.classList.add('bump'); lSfx('combo'); lHaptic([30, 30, 60]); } }, 900);
  if (justNow) lConfetti(ov, 30);
}
function lMaybeStreak() { // أول تعلّم في اليوم → شاشة السلسلة مرة واحدة
  const k = P.data?.kids?.[0]; if (!k) return; const td = lToday(), key = 'l_streak_' + k.id;
  if (lLS.get(key, '') === td) return; if (!lStreak(k.id).todayOn) return;
  lLS.set(key, td); setTimeout(() => lStreakShow(true), 250);
}

/* ---------- طبقة كاملة (overlay) + كونفيتي ---------- */
function lOverlay(html, cls = '') {
  document.getElementById('l-over')?.remove();
  const el = document.createElement('div'); el.id = 'l-over'; el.className = 'l-over ' + cls;
  el.innerHTML = `<div class="l-over-in" dir="rtl">${html}</div>`; document.body.appendChild(el); document.body.style.overflow = 'hidden';
  return el;
}
function lOverlayClose() { document.getElementById('l-over')?.remove(); if (!document.querySelector('#s-quiz:not(.hidden),#l-game')) document.body.style.overflow = ''; parentRender(); }
function lConfetti(host, n = 40) {
  if (lReduced()) return; const cf = document.createElement('div'); cf.className = 't-cel-conf'; const colors = ['#ff9600', '#58cc02', '#1cb0f6', '#ff4b4b', '#ce82ff', '#ffc800'];
  cf.innerHTML = Array.from({ length: n }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${colors[i % 6]};animation-delay:${(Math.random() * .6).toFixed(2)}s;animation-duration:${(1.8 + Math.random()).toFixed(2)}s;${i % 3 ? '' : 'border-radius:50%;'}"></i>`).join('');
  (host || document.body).prepend(cf); setTimeout(() => cf.remove(), 3500);
}
function lCountUp(el, to, ms = 900, suf = '') {
  if (!el) return; if (lReduced()) { el.textContent = to + suf; return; }
  const t0 = performance.now(); const step = t => { const p = Math.min(1, (t - t0) / ms), v = Math.round(to * (1 - Math.pow(1 - p, 3))); el.textContent = v + suf; if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

/* ================= 🎯 محرك التمرين ================= */
// mode: set (تمرين الحصة — تصحيح على السيرفر) / look (مراجعة إجابات قديمة) / review (مراجعة سريعة) / fix (صحّح غلطاتك)
function lQuizOpen() {
  let el = document.getElementById('s-quiz'); if (!el) { el = document.createElement('div'); el.id = 's-quiz'; el.className = 's-quiz'; document.body.appendChild(el); }
  el.classList.remove('hidden'); document.body.style.overflow = 'hidden'; return el;
}
function sQuizStart(id) {
  const x = (P.practice || []).find(p => p.id === id); if (!x) return;
  const answered = new Set((x.answers || []).map(a => a.qi));
  const order = (x.questions || []).map((_, k) => k).filter(k => !answered.has(k));
  if (!order.length) return sQuizReview(id);
  window._sq = { mode: 'set', id, items: order.map(qi => ({ set: x, qi })), i: 0, busy: false, combo: 0, best: 0, ok: 0, n: 0, t0: Date.now(), sel: null, wrong: [], resumed: answered.size > 0 };
  lQuizOpen(); lQRender(); lScene({ k: 'intro' });
}
function sQuizReview(id) {
  const x = (P.practice || []).find(p => p.id === id); if (!x) return;
  window._sq = { mode: 'look', id, items: (x.questions || []).map((_, qi) => ({ set: x, qi })), i: 0 };
  lQuizOpen(); lQRender(); lScene({ k: 'intro' });
}
// 🔁 حلّه تاني: الطالب يحل درس خلّصه من الأول للتدريب. درجته الأصلية عند المدرس مبتتغيرش،
// والنقط بتتحسب زي المراجعة السريعة (السيرفر بيحطلها حد في اليوم)
const lCanRedo = x => !!x && (x.questions || []).length > 0 && (x.answers || []).length >= x.questions.length;
function sQuizRedo(id) {
  const x = (P.practice || []).find(p => p.id === id); if (!lCanRedo(x)) return;
  const items = (x.questions || []).map((_, qi) => ({ set: x, qi, key: x.id + ':' + qi })).filter(it => lAnsOf(it));
  if (!items.length) return;
  window._sq = { mode: 'review', redo: true, id, items: lShuffle(items), i: 0, combo: 0, best: 0, ok: 0, n: 0, t0: Date.now(), sel: null, wrong: [] };
  lQuizOpen(); lQRender(); lScene({ k: 'intro' });
}
function lReviewStart() {
  const due = lReviewDue(), pool = lReviewPool(), pick = (due.length >= 3 ? due : pool).slice(0, 5);
  if (pick.length < 2) return showToast('لسه مفيش أسئلة كفاية للمراجعة — حل تمرين الأول 🧠');
  window._sq = { mode: 'review', items: lShuffle(pick).map(it => ({ set: it.set, qi: it.qi, key: it.key })), i: 0, combo: 0, best: 0, ok: 0, n: 0, t0: Date.now(), sel: null, wrong: [] };
  lQuizOpen(); lQRender(); lScene({ k: 'intro' });
}
function lFixStart(items) {
  if (!items?.length) return;
  window._sq = { mode: 'fix', items: items.map(it => ({ set: it.set, qi: it.qi, key: it.set.id + ':' + it.qi })), i: 0, combo: 0, best: 0, ok: 0, n: 0, t0: Date.now(), sel: null, wrong: [] };
  lQuizOpen(); lQRender(); lScene({ k: 'intro' });
}
function sQuizClose() {
  try { speechSynthesis?.cancel(); } catch (e) {}
  // شاشة الحماسة مش بتظهر لو الطالب فتح التمرين وقفله من غير ما يجاوب
  const st = window._sq, did = !!st && st.mode !== 'look' && (st.n || 0) > 0;
  const el = document.getElementById('s-quiz'); if (el) el.classList.add('hidden'); document.body.style.overflow = ''; window._sq = null;
  if (st && st.mode === 'lesson') { if (typeof lesClose === 'function') lesClose(); return; }
  parentRender();
  if (did) lMaybeStreak(); lClaimQuests();
}
const lAnsOf = (it) => (it.set.answers || []).find(a => a.qi === it.qi);
function lQRender() {
  const st = window._sq, el = document.getElementById('s-quiz'); if (!st || !el) return;
  const it = st.items[st.i]; if (!it) return lQEnd();
  const q = (it.set.questions || [])[it.qi], t = lType(q), en = lEn((q.q || '') + (q.options || []).join(' ') + (q.left || []).join(' ') + (q.tokens || []).join(' '));
  const look = st.mode === 'look', prevAns = look ? lAnsOf(it) : null;
  st.sel = t === 'match' ? { left: null, map: {} } : t === 'order' ? [] : t === 'type' ? '' : null; st.fb = null;
  const n = st.items.length, pct = Math.round(st.i / n * 100);
  const lookX = look ? it.set : null, redoBtn = lookX && lCanRedo(lookX) ? `<button class="l-redo" onclick="sQuizRedo(${jsq(lookX.id)}); lSfx('tap')">🔁 حلّه تاني</button>` : '';
  const title = st.redo ? '🔁 بتحلّه تاني' : st.mode === 'review' ? '🔁 مراجعة سريعة' : st.mode === 'fix' ? '🩹 صحّح غلطاتك' : '';
  el.innerHTML = `<div class="s-quiz-in l-q-in" dir="rtl">
    <div class="s-quiz-top"><button class="s-quiz-x" onclick="sQuizClose()" aria-label="إغلاق">✕</button>
      <div class="l-prog ${st.combo >= 3 ? 'hot' : ''}"><span style="width:${pct}%"></span></div>
      ${look ? `<b class="num">${st.i + 1}/${n}</b>` : `<div class="l-combo ${st.combo >= 2 ? 'on' : ''}" title="كومبو">${lFlame(26, st.combo >= 2)}<b>${st.combo}</b></div>`}</div>
    ${title ? `<div class="l-mode-t">${title}</div>` : redoBtn ? `<div class="l-look-bar"><span>👀 إجاباتك</span>${redoBtn}</div>` : ''}
    <div class="l-ask"><div class="l-ask-m" id="l-mascot">${sMascot(76, 'sq-wave')}</div>
      <div class="l-ask-b"><small>${esc(en ? L_TYPES_EN[t] : L_TYPES[t])}</small>${t === 'listen' ? '' : `<div class="l-ask-q" dir="${en ? 'ltr' : 'rtl'}">${lQText(q, t)}</div>`}
        ${lCanSay() && t !== 'listen' ? `<button class="l-say" onclick="lSay(${jsq(lPlain(q, t))}); lSfx('tap')" aria-label="اسمع السؤال">🔊</button>` : ''}</div></div>
    ${t === 'listen' ? `<div class="l-listen"><button class="l-spk" onclick="lSay(${jsq(q.say || '')})">🔊</button><button class="l-spk slow" onclick="lSay(${jsq(q.say || '')}, true)">🐢</button>
      <div class="sub small" dir="${en ? 'ltr' : 'rtl'}">${esc(q.q || '')}</div></div>` : ''}
    <div class="l-body" id="l-body" dir="${en ? 'ltr' : 'rtl'}">${lQBody(q, t, en)}</div>
    <div class="l-foot" id="l-foot">${look ? '' : `<button class="s-btn l-check" id="l-check" disabled onclick="lQCheck()">${en ? 'Check' : 'تحقّق'} ✓</button>`}</div>
  </div>`;
  if (t === 'listen' && !look) setTimeout(() => lSay(q.say), 350);
  if (t === 'type' && !look) setTimeout(() => document.getElementById('l-type')?.focus(), 200);
  if (look && prevAns) lQShowResult(q, t, prevAns.resp ?? prevAns.choice, prevAns.correct, prevAns.answer, prevAns.explain, true);
  else if (look) { document.getElementById('l-foot').innerHTML = `<div class="sub small" style="text-align:center">لسه ما اتحلّش</div>${lLookNav()}`; lQLockAll(); }
}
const lPlain = (q, t) => t === 'match' ? (q.q || '') : t === 'fill' ? String(q.q || '').replace(/_{2,}/g, '...') : (q.q || '');
function lQText(q, t) {
  if (t === 'fill') return esc(q.q || '').replace(/_{2,}/, '<span class="l-blank" id="l-blank">&nbsp;</span>');
  return esc(q.q || '');
}
function lQBody(q, t, en) {
  const K = en ? 'ABCD' : 'أبجد';
  if (t === 'tf') return `<div class="l-tf">${(q.options || ['صح', 'غلط']).map((o, k) => `<button class="l-tfb ${k ? 'no' : 'yes'}" data-k="${k}" onclick="lSelOpt(${k})"><span>${k ? '✗' : '✓'}</span>${esc(o)}</button>`).join('')}</div>`;
  if (t === 'fill') return `<div class="l-chips">${(q.options || []).map((o, k) => `<button class="l-chip" data-k="${k}" onclick="lSelOpt(${k})">${esc(o)}</button>`).join('')}</div>`;
  if (t === 'match') {
    const cols = (arr, side) => arr.map((x, k) => `<button class="l-mt" data-side="${side}" data-k="${k}" onclick="lMatchTap('${side}', ${k})">${esc(x)}</button>`).join('');
    return `<div class="l-match"><div class="l-mcol">${cols(q.left || [], 'l')}</div><div class="l-mcol">${cols(q.right || [], 'r')}</div></div>`;
  }
  if (t === 'order') return `<div class="l-line" id="l-line"><span class="sub small l-line-ph">دوس على الكلمات بالترتيب 👇</span></div>
    <div class="l-bank" id="l-bank">${(q.tokens || []).map((w, k) => `<button class="l-tok" data-k="${k}" onclick="lTokTap(${k})">${esc(w)}</button>`).join('')}</div>`;
  if (t === 'type') return `<div class="l-typewrap"><input id="l-type" class="l-typein" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="60" placeholder="${en ? 'Type here…' : 'اكتب هنا…'}"
      oninput="window._sq.sel=this.value; document.getElementById('l-check').disabled=!this.value.trim()" onkeydown="if(event.key==='Enter'&&this.value.trim()){event.preventDefault();lQCheck()}"></div>`;
  return `<div class="s-quiz-opts">${(q.options || []).map((o, k) => `<button class="s-opt l-opt" data-k="${k}" onclick="lSelOpt(${k})" style="--d:${k * 60}ms"><span class="s-opt-k">${K[k]}</span><span>${esc(o)}</span></button>`).join('')}</div>`;
}
function lSelOpt(k) {
  const st = window._sq; if (!st || st.fb || st.mode === 'look') return;
  st.sel = k; lSfx('tap');
  document.querySelectorAll('#l-body [data-k]').forEach(b => b.classList.toggle('picked', Number(b.dataset.k) === k));
  const q = st.items[st.i].set.questions[st.items[st.i].qi];
  if (lType(q) === 'fill') { const bl = document.getElementById('l-blank'); if (bl) { bl.textContent = q.options[k]; bl.classList.remove('pop'); void bl.offsetWidth; bl.classList.add('pop', 'filled'); } }
  const c = document.getElementById('l-check'); if (c) c.disabled = false;
}
const L_PAIR_COL = ['#1cb0f6', '#ff9600', '#ce82ff', '#ff4b8b', '#2ec4b6'];
function lMatchTap(side, k) {
  const st = window._sq; if (!st || st.fb || st.mode === 'look') return; const S = st.sel;
  if (side === 'l') {
    if (S.map[k] != null) { delete S.map[k]; S.left = null; } else S.left = S.left === k ? null : k;
  } else {
    const owner = Object.keys(S.map).find(l => S.map[l] === k);
    if (owner != null) delete S.map[owner];
    else if (S.left != null) { S.map[S.left] = k; S.left = null; lSfx('pop'); lHaptic(15); }
  }
  lSfx('tap');
  const ls = Object.keys(S.map).map(Number).sort((a, b) => a - b);
  document.querySelectorAll('#l-body .l-mt').forEach(b => {
    const kk = Number(b.dataset.k), isL = b.dataset.side === 'l';
    const pi = isL ? ls.indexOf(kk) : ls.findIndex(l => S.map[l] === kk);
    b.classList.toggle('sel', isL && S.left === kk); b.classList.toggle('paired', pi >= 0);
    b.style.setProperty('--pc', pi >= 0 ? L_PAIR_COL[pi % L_PAIR_COL.length] : '');
    b.dataset.n = pi >= 0 ? pi + 1 : '';
  });
  const q = st.items[st.i].set.questions[st.items[st.i].qi];
  document.getElementById('l-check').disabled = Object.keys(S.map).length < (q.left || []).length;
}
function lTokTap(k) {
  const st = window._sq; if (!st || st.fb || st.mode === 'look') return; const S = st.sel, at = S.indexOf(k);
  if (at >= 0) S.splice(at, 1); else S.push(k);
  lSfx('tap'); lHaptic(10);
  const q = st.items[st.i].set.questions[st.items[st.i].qi], line = document.getElementById('l-line');
  line.innerHTML = S.length ? S.map(j => `<button class="l-tok in" onclick="lTokTap(${j})">${esc(q.tokens[j])}</button>`).join('') : '<span class="sub small l-line-ph">دوس على الكلمات بالترتيب 👇</span>';
  document.querySelectorAll('#l-bank .l-tok').forEach(b => b.classList.toggle('used', S.includes(Number(b.dataset.k))));
  document.getElementById('l-check').disabled = !S.length;
}
function lQResp(t, sel) {
  if (t === 'match') { const q = window._sq.items[window._sq.i].set.questions[window._sq.items[window._sq.i].qi]; return (q.left || []).map((_, i) => sel.map[i] ?? -1); }
  if (t === 'order') return [...sel];
  if (t === 'type') return String(sel || '').trim();
  return sel;
}
async function lQCheck() {
  const st = window._sq; if (!st || st.busy || st.fb) return;
  const it = st.items[st.i], q = it.set.questions[it.qi], t = lType(q), resp = lQResp(t, st.sel);
  if (resp == null || resp === '' || (Array.isArray(resp) && !resp.length)) return;
  st.busy = true; const btn = document.getElementById('l-check'); if (btn) { btn.disabled = true; btn.classList.add('wait'); }
  let res;
  try {
    if (st.mode === 'set') res = await lSubmit(it, q, t, resp);
    else if (st.mode === 'lesson') res = { correct: lGradeLocal(q, resp, q.answer), answer: q.answer, explain: q.why || '' };
    else { const a = lAnsOf(it); res = { correct: lGradeLocal(q, resp, a.answer), answer: a.answer, explain: a.explain }; }
  } catch (e) { st.busy = false; if (btn) { btn.disabled = false; btn.classList.remove('wait'); } return showToast('مش قادر أوصل — اتأكد من النت وجرّب تاني', true); }
  st.busy = false; st.fb = res; st.n++;
  if (res.correct) { st.ok++; st.combo++; st.best = Math.max(st.best, st.combo); } else { st.combo = 0; st.wrong.push(it); }
  // 🦅 مشهد صقّور اللي هيظهر لما يدوس «كمّل»: كومبو، أو رجع يجاوب صح بعد غلطتين، أو وصل نص التمرين
  { const n = st.items.length, last = st.i + 1 >= n;
    st.scene = last ? null : res.correct && L_SC_COMBO.includes(st.combo) ? { k: 'combo', n: st.combo }
      : res.correct && (st.missRun || 0) >= 2 ? { k: 'back' } : n >= 6 && st.i + 1 === Math.floor(n / 2) ? { k: 'half', done: st.i + 1, n } : null;
    st.missRun = res.correct ? 0 : (st.missRun || 0) + 1; }
  if (st.mode === 'review' || st.mode === 'fix') lBoxUpdate(it.key, res.correct);
  const td = 'l_combo_' + lToday(); if (st.best > lLS.get(td, 0)) lLS.set(td, st.best);
  lQShowResult(q, t, resp, res.correct, res.answer, res.explain, false);
}
async function lSubmit(it, q, t, resp) {
  const x = it.set;
  let { data, error } = await sb.rpc('student_practice_answer2', { p_token: P.token, p_set: x.id, p_qi: it.qi, p_resp: resp });
  if (error && /student_practice_answer2|PGRST202|function/i.test(error.message + error.code) && typeof resp === 'number') // السيرفر لسه ما اتحدثش
    ({ data, error } = await sb.rpc('student_practice_answer', { p_token: P.token, p_set: x.id, p_qi: it.qi, p_choice: resp }));
  if (error) throw error;
  const d = data || { answer: resp, correct: true, explain: '' }; // معاينة
  (x.answers ||= []).push({ qi: it.qi, choice: typeof resp === 'number' ? resp : null, resp, correct: !!d.correct, answer: d.answer, explain: d.explain, at: new Date().toISOString() });
  if (!(typeof PORTAL_PREVIEW !== 'undefined' && PORTAL_PREVIEW)) (P.act ||= { log: [], ans: [] }).ans.push({ at: new Date().toISOString(), ok: !!d.correct, t });
  return d;
}
const L_PRAISE = ['👏 برافو!', '🌟 ممتاز!', '🎉 صح كده!', '💯 تمام التمام!', '🧠 مخك شغّال!', '🚀 جامد!'];
const L_ENC = ['💪 ولا يهمك', '🌱 قربت جداً', '🙂 حصل خير', '🔍 بص على الإجابة الصح'];
function lQShowResult(q, t, resp, ok, sol, explain, look) {
  const st = window._sq, body = document.getElementById('l-body'), foot = document.getElementById('l-foot'), m = document.getElementById('l-mascot');
  lQLockAll();
  // تلوين الإجابة
  if (['mcq', 'fill', 'listen', 'tf'].includes(t)) body.querySelectorAll('[data-k]').forEach(b => { const k = Number(b.dataset.k); b.classList.remove('picked'); b.classList.add(k === sol ? 'ok' : k === resp ? 'bad' : 'dim'); });
  if (t === 'fill') { const bl = document.getElementById('l-blank'); if (bl) { bl.textContent = q.options[sol] ?? ''; bl.classList.add('filled', ok ? 'ok' : 'bad'); } }
  if (t === 'match') body.querySelectorAll('.l-mt[data-side="l"]').forEach(b => { const k = Number(b.dataset.k), good = Array.isArray(resp) && resp[k] === (sol || [])[k];
    b.classList.add(good ? 'ok' : 'bad'); const r = body.querySelector(`.l-mt[data-side="r"][data-k="${Array.isArray(resp) ? resp[k] : -1}"]`); if (r) r.classList.add(good ? 'ok' : 'bad'); });
  if (t === 'order') { const line = document.getElementById('l-line'); if (line && look && Array.isArray(resp)) line.innerHTML = resp.map(j => `<span class="l-tok in">${esc(q.tokens[j] ?? '')}</span>`).join(''); line?.classList.add(ok ? 'ok' : 'bad'); }
  if (t === 'type') { const inp = document.getElementById('l-type'); if (inp) { if (look) inp.value = typeof resp === 'string' ? resp : ''; inp.classList.add(ok ? 'ok' : 'bad'); } }
  const showSol = !ok && ['match', 'order', 'type'].includes(t);
  const en = lEn(q.q);
  if (m && !look) { m.innerHTML = sMascot(76, ok ? 'sq-cheer' : 'sq-sad'); }
  const comboMsg = !look && ok && st.combo >= 3 && [3, 5, 7, 10].includes(st.combo) ? st.combo : 0;
  foot.innerHTML = `<div class="s-quiz-fb l-fb ${ok ? 'ok' : 'bad'}"><b>${look ? (ok ? '✓ جاوبتها صح' : '✗ جاوبتها غلط') : ok ? L_PRAISE[(st.n + st.ok) % L_PRAISE.length] : L_ENC[st.n % L_ENC.length]}</b>
      ${showSol ? `<div class="l-sol"><small>الإجابة الصح:</small> <b dir="${en ? 'ltr' : 'rtl'}">${esc(lSolText(q, sol))}</b></div>` : ''}
      ${explain ? `<div class="small" dir="${en ? 'ltr' : 'rtl'}">💡 ${esc(explain)}</div>` : ''}
      ${look ? lLookNav() : `<button class="s-btn s-btn-go" onclick="lQNext()">${st.i + 1 >= st.items.length ? 'شوف نتيجتك 🏆' : 'كمّل ➜'}</button>`}</div>`;
  if (look) return;
  if (ok) { lSfx(comboMsg ? 'combo' : 'ok'); lHaptic(20); } else { lSfx('bad'); lHaptic(120); }
  const pr = document.querySelector('#s-quiz .l-prog span'); if (pr) { pr.style.width = Math.round((st.i + 1) / st.items.length * 100) + '%'; pr.parentElement.classList.toggle('hot', st.combo >= 3); }
  const cb = document.querySelector('#s-quiz .l-combo'); if (cb) { cb.classList.toggle('on', st.combo >= 2); cb.innerHTML = `${lFlame(26, st.combo >= 2)}<b>${st.combo}</b>`; if (ok) { cb.classList.remove('bump'); void cb.offsetWidth; cb.classList.add('bump'); } }
  if (ok) { const from = body.querySelector('.ok, .l-line, .l-typein') || body; lSparks(from, st.combo >= 3 ? 26 : 16); if (st.mode === 'set') lFloat(from, '+2 ⚡'); }
  else { const q = document.getElementById('s-quiz'); q?.classList.remove('l-shake'); void q?.offsetWidth; q?.classList.add('l-shake'); }
  if (comboMsg && !st.scene) lComboBurst(comboMsg);
  if (!look && st.mode === 'lesson' && typeof lesSayResult === 'function') lesSayResult(ok, ok ? '' : explain, comboMsg === 3 ? 3 : 0); // صقّور بيرد بصوته في تحدي الرحلة
}
// ✨ شرارات ملونة بتطلع من الإجابة الصح
function lSparks(el, n = 16) {
  if (lReduced() || !el) return; const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, C = ['#58cc02', '#ffc800', '#1cb0f6', '#ff9600', '#ce82ff', '#ff4b8b'];
  for (let i = 0; i < n; i++) { const s = document.createElement('i'), a = Math.PI * 2 * i / n + Math.random() * .4, d = 50 + Math.random() * 70;
    s.className = 'l-spark'; s.style.cssText = `left:${cx}px;top:${cy}px;background:${C[i % C.length]};--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d}px;${i % 3 ? '' : 'border-radius:2px;width:8px;height:12px;'}`;
    document.body.appendChild(s); setTimeout(() => s.remove(), 800); }
}
function lFloat(el, txt) {
  if (lReduced() || !el) return; const r = el.getBoundingClientRect(), f = document.createElement('div');
  f.className = 'l-float'; f.textContent = txt; f.style.left = (r.left + r.width / 2 - 30) + 'px'; f.style.top = (r.top - 10) + 'px';
  document.body.appendChild(f); setTimeout(() => f.remove(), 1000);
}
function lComboBurst(n) {
  if (lReduced()) return;
  const el = document.createElement('div'); el.className = 'l-burst';
  el.innerHTML = `${lFlame(90, true, 'pop')}<b>${n} ورا بعض!</b><small>${n >= 7 ? 'إنت مولّع 🔥' : n >= 5 ? 'مفيش غلطة! ⚡' : 'كومبو! 🔥'}</small>`;
  document.getElementById('s-quiz')?.appendChild(el); lHaptic([20, 30, 20]); setTimeout(() => el.remove(), 1500);
}
function lQLockAll() { document.querySelectorAll('#l-body button, #l-body input').forEach(b => { b.disabled = true; }); }
function lLookNav() {
  const st = window._sq, n = st.items.length;
  return `<div class="l-look-nav">${st.i > 0 ? `<button class="s-btn s-btn-sm" onclick="window._sq.i--; lQRender()">➜ اللي قبله</button>` : ''}
    ${st.i + 1 >= n && lCanRedo(st.items[0]?.set) ? `<button class="s-btn s-btn-soft" onclick="sQuizRedo(${jsq(st.items[0].set.id)}); lSfx('tap')">🔁 حلّه تاني</button>` : ''}
    <button class="s-btn s-btn-go" onclick="${st.i + 1 < n ? 'window._sq.i++; lQRender()' : 'sQuizClose()'}">${st.i + 1 < n ? 'اللي بعده ⬅' : 'خلاص ✓'}</button></div>`;
}
function lQNext() {
  const st = window._sq; if (!st || document.querySelector('#s-quiz .l-scene')) return;
  const go = () => { if (window._sq !== st) return; st.i++; if (st.i < st.items.length) { lQRender(); lSfx('tap'); } else lQEnd(); };
  const sc = st.scene; st.scene = null;
  if (sc) return lScene(sc, go);
  go();
}

/* 🎬 مشاهد صقّور: بيكلّم الطالب قبل التمرين، وبيطلع شاشة كاملة يشجّعه فيها وسط التمرين، وبعدين يرجّعه */
const L_SC_COMBO = [3, 5, 7, 10, 15, 20];
const lQn = n => n === 1 ? 'سؤال واحد' : n === 2 ? 'سؤالين' : n <= 10 ? `${n} أسئلة` : `${n} سؤال`;
function lSceneText(sc, st) {
  const k = (P.data?.kids || [])[0], f = k?.gender === 'f', nm = k ? String(k.name || '').trim().split(/\s+/)[0] : '', ya = nm ? ` يا ${esc(nm)}` : '';
  const n = st.items.length, x = st.items[0]?.set, A = (m, w) => f ? w : m;
  if (sc.k === 'intro') {
    if (st.mode === 'lesson') return { sky: 'sky-fire', move: 'mv-fly', mood: 'sq-fly', btn: 'يلا نكسب التحدي 👾', sfx: 'whoosh',
      line: `وصلنا آخر الرحلة${ya}! 👾<br>التحدي الأخير: <b>${lQn(n)}</b> — كل إجابة صح بـ <b>2 ⚡</b>، و${A('لو جبت', 'لو جبتي')} كذا ورا بعض هيولّع الكومبو 🔥` };
    if (st.redo) return { sky: 'sky-dawn', move: 'mv-fly', mood: 'sq-fly', btn: 'يلا بينا 🚀', sfx: 'whoosh',
      line: `${A('شاطر', 'شاطرة')}${ya}! 💪<br>هنحل${x?.title ? ` «${esc(x.title)}»` : ' الدرس ده'} تاني من الأول بترتيب جديد: <b>${lQn(n)}</b>.<br>درجتك الأولى عند المدرس زي ما هي، فـ${A('جرّب', 'جرّبي')} براحتك.` };
    if (st.mode === 'review') return { sky: 'sky-sea', move: 'mv-fly', mood: 'sq-fly', btn: 'يلا نراجع 🔁', sfx: 'whoosh',
      line: `أهلاً${ya}! 👋<br>دي مراجعة سريعة: <b>${lQn(n)}</b> من اللي ${A('حليتها', 'حليتيها')} قبل كده، عشان يثبتوا في دماغك.` };
    if (st.mode === 'fix') return { sky: 'sky-green', move: 'mv-fly', mood: 'sq-fly', btn: 'يلا نصلّح 🩹', sfx: 'whoosh',
      line: `يلا نصلّح اللي فاتنا${ya} 🩹<br><b>${lQn(n)}</b> ${A('غلطت', 'غلطتي')} فيهم قبل كده. المرة دي ${A('هتجيبهم', 'هتجيبيهم')} صح، أنا واثق! 💪` };
    const ttl = x?.title ? ` في «${esc(x.title)}»` : '';
    if (st.mode === 'look') {
      const ok = (x?.answers || []).filter(a => a.correct).length, all = n && ok >= n;
      return { sky: all ? 'sky-fire' : 'sky-sea', move: 'mv-wave', mood: all ? 'sq-cheer' : 'sq-wave', btn: 'يلا نتفرج 👀', sfx: 'whoosh',
        alt: lCanRedo(x) ? { label: '🔁 حلّه تاني', go: () => sQuizRedo(x.id) } : null,
        line: `أهلاً${ya}! 👋<br>${A('إنت خلّصت', 'إنتي خلّصتي')} التمرين ده${ttl}، ${A('وجبت', 'وجبتي')} <b>${ok} من ${n}</b> صح${all ? ' — كله صح! 🏆' : ' 🌟'}<br>${A('تحب', 'تحبي')} نبص على الإجابات، ولا ${A('تحلّه', 'تحلّيه')} تاني؟` };
    }
    return { sky: 'sky-dawn', move: 'mv-fly', mood: 'sq-fly', btn: 'يلا بينا 🚀', sfx: 'whoosh',
      line: st.resumed ? `${A('رجعت', 'رجعتي')}${ya}! 👋<br>فاضلك <b>${lQn(n)}</b>${ttl} ${A('وتخلّص', 'وتخلّصي')} التمرين. يلا نكمّل؟`
        : `أهلاً${ya}! 👋<br>معانا <b>${lQn(n)}</b>${ttl}، وكل إجابة صح بـ <b>2 ⚡</b>. ${A('جاهز', 'جاهزة')}؟` };
  }
  if (sc.k === 'combo') {
    const c = sc.n, move = { 3: 'mv-jump', 5: 'mv-flip', 7: 'mv-spin', 10: 'mv-loop' }[c] || 'mv-dance';
    const line = c === 3 ? `${A('شاطر', 'شاطرة')}${ya}! تلاتة صح ورا بعض، ${A('كمّل', 'كمّلي')} كده 😎`
      : c === 5 ? `خمسة من خمسة! ${A('إنت ماشي', 'إنتي ماشية')} زي الصاروخ 🚀`
      : c === 7 ? `سبعة ورا بعض${ya}! ده مستوى أبطال 🏆`
      : c === 10 ? `عشرة من غير ولا غلطة! ${A('إنت أسطورة', 'إنتي أسطورة')} 👑`
      : `${c} ورا بعض! ${A('إنت', 'إنتي')} نار ومحدش ${A('قادرك', 'قادرلك')} 🔥`;
    return { sky: 'sky-fire', move, mood: 'sq-cheer', title: `🔥 ${c} ورا بعض!`, line, btn: 'كمّل ➜', sfx: c >= 5 ? 'level' : 'win', auto: 3200, conf: true };
  }
  if (sc.k === 'back') return { sky: 'sky-green', move: 'mv-dance', mood: 'sq-cheer', title: `💪 ${A('رجعت', 'رجعتي')} تاني!`,
    line: `الغلط بيعلّم، والمهم إنك ${A('قمت', 'قمتي')}. ${A('كمّل', 'كمّلي')} كده${ya}!`, btn: 'كمّل ➜', sfx: 'win', auto: 3200 };
  return { sky: 'sky-sea', move: 'mv-wave', mood: 'sq-wave', title: '🎯 نص الطريق!', btn: 'كمّل ➜', sfx: 'win', auto: 3200,
    line: `${A('خلّصت', 'خلّصتي')} <b>${sc.done} من ${sc.n}</b>. فاضل ${lQn(sc.n - sc.done)} ${A('وتخلّص', 'وتخلّصي')} التمرين 💪` };
}
function lScene(sc, done) {
  const st = window._sq, host = document.getElementById('s-quiz'); if (!st || !host || (st.mode === 'look' && sc.k !== 'intro')) return done?.();
  host.querySelector('.l-scene')?.remove();
  const S = lSceneText(sc, st), el = document.createElement('div');
  const talk = sc.k === 'intro';
  el.className = `l-scene ${S.sky}${talk ? ' is-talk' : ''}`; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'صقّور');
  const stars = Array.from({ length: 14 }, (_, i) => `<i style="left:${(i * 37 + 7) % 96}%;top:${(i * 23 + 5) % 62}%;animation-delay:${(i % 7) * .3}s;font-size:${10 + (i % 4) * 5}px">✦</i>`).join('');
  el.innerHTML = `<div class="l-sc-rays"></div><div class="l-sc-stars">${stars}</div><div class="l-sc-cloud a"></div><div class="l-sc-cloud b"></div><div class="l-sc-cloud c"></div>
    ${S.title ? `<div class="l-sc-title">${S.title}</div>` : ''}
    <div class="l-sc-stage"><div class="l-sc-glow"></div><div class="l-sc-floor"></div><div class="l-sc-hero ${S.move}">${sMascot(190, S.mood)}</div></div>
    ${talk ? `<div class="l-sc-talk"><span class="l-sc-name">${sMascot(30, '')}صقّور</span><div class="l-sc-say" dir="rtl">${S.line}</div><div class="l-sc-btns">${S.alt ? `<button class="s-btn s-btn-soft l-sc-alt">${S.alt.label}</button>` : ''}<button class="s-btn s-btn-go l-sc-go">${S.btn}</button></div></div>`
      : `<div class="l-sc-bub" dir="rtl">${S.line}</div><button class="s-btn s-btn-go l-sc-go">${S.btn}</button>`}${S.auto ? `<div class="l-sc-timer"><i style="animation-duration:${S.auto}ms"></i></div>` : ''}`;
  host.appendChild(el);
  let closed = false, tm = null, typing = 0;
  // صندوق الحوار: الكلام بيظهر كلمة كلمة (بالكلمة مش بالحرف عشان الحروف العربي تفضل متشبكة)
  const say = el.querySelector('.l-sc-say');
  if (say && !lReduced()) { let i = 0; const walk = n => [...n.childNodes].forEach(c => { if (c.nodeType === 3) { const f = document.createDocumentFragment();
      c.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) return f.appendChild(document.createTextNode(w)); const sp = document.createElement('span'); sp.className = 'l-w'; sp.style.animationDelay = (750 + i++ * 85) + 'ms'; sp.textContent = w; f.appendChild(sp); });
      c.replaceWith(f); } else if (c.nodeType === 1) walk(c); }); walk(say);
    typing = setTimeout(() => { typing = 0; say.classList.add('done'); }, 750 + i * 85); }
  const key = e => { if (['Enter', ' ', 'Escape'].includes(e.key)) { e.preventDefault(); close(); } };
  const close = () => { if (closed) return; closed = true; clearTimeout(tm); document.removeEventListener('keydown', key); el.classList.add('out'); lSfx('tap');
    setTimeout(() => { el.remove(); done?.(); }, lReduced() ? 0 : 240); };
  el.addEventListener('click', e => { if (S.alt && e.target.closest('.l-sc-alt')) { const go = S.alt.go; done = null; close(); return setTimeout(go, lReduced() ? 0 : 260); }
    if (typing && !e.target.closest('.l-sc-go')) { clearTimeout(typing); typing = 0; say.classList.add('done'); return; } close(); });
  document.addEventListener('keydown', key);
  if (S.auto) tm = setTimeout(close, S.auto);
  lSfx(S.sfx); setTimeout(() => { if (!closed) lSfx('chirp'); }, 380); lHaptic(sc.k === 'combo' ? [20, 40, 20, 40, 60] : 20);
  if (S.conf) lConfetti(el, 60);
  setTimeout(() => el.querySelector('.l-sc-go')?.focus?.({ preventScroll: true }), 50);
}
async function lQEnd() {
  const st = window._sq, el = document.getElementById('s-quiz'); if (!st || !el) return;
  if (st.mode === 'lesson') return lesBossDone(st);
  const secs = Math.round((Date.now() - st.t0) / 1000), acc = st.n ? Math.round(st.ok / st.n * 100) : 0;
  let xp = st.mode === 'set' ? st.ok * 2 : 0, total = st.n, c = st.ok;
  if (st.mode === 'set') { const x = st.items[0]?.set; if (x) { const a = x.answers || []; c = a.filter(y => y.correct).length; total = (x.questions || []).length; } }
  const stars = c === total ? 3 : c >= total * 0.6 ? 2 : 1;
  if ((st.mode === 'review' || st.mode === 'fix') && !(typeof PORTAL_PREVIEW !== 'undefined' && PORTAL_PREVIEW)) {
    try { const { data } = await sb.rpc('student_activity_add', { p_token: P.token, p_kind: st.mode, p_ref: null, p_n: st.ok });
      if (data?.ok) { xp = data.xp; (P.act ||= { log: [], ans: [] }).log.push({ k: st.mode, n: st.ok, xp, at: new Date().toISOString() }); } } catch (e) {}
  }
  const wrongSet = st.mode === 'set' ? (st.items[0]?.set.answers || []).filter(a => !a.correct).map(a => ({ set: st.items[0].set, qi: a.qi })) : st.wrong;
  const gameOk = lGamePool().length >= L_GAME_MIN && lGamesLeft() > 0;
  const head = st.redo ? (st.ok === st.n ? 'حلّيته كله صح المرة دي! 🏆' : `${st.ok} من ${st.n} صح المرة دي 💪`) : st.mode === 'review' ? 'مراجعة خلصت! 🔁' : st.mode === 'fix' ? (st.ok === st.n ? 'صلّحت كل غلطاتك! 🩹' : 'كويس إنك رجعت لها 💪')
    : stars === 3 ? 'كله صح! إنت بطل 🏆' : stars === 2 ? 'شغل حلو جداً 👏' : 'كويس إنك جرّبت 💪';
  const fixBtn = st.mode !== 'fix' && wrongSet.length ? `<button class="s-btn s-btn-soft" onclick='lFixFromEnd()'>🩹 صحّح ${wrongSet.length === 1 ? 'غلطتك' : `${wrongSet.length} غلطات`}</button>` : '';
  window._lEndWrong = wrongSet;
  el.innerHTML = `<div class="s-quiz-in s-quiz-end l-end" dir="rtl">
    <div class="l-end-m">${sMascot(130, 'sq-cheer')}</div>
    ${st.mode === 'set' ? `<div class="s-quiz-stars">${[1, 2, 3].map(i => `<span class="${i <= stars ? 'on' : ''}" style="animation-delay:${i * 0.25}s">⭐</span>`).join('')}</div>` : ''}
    <h2>${head}</h2>
    <div class="l-stats">
      <div class="l-sc xp" style="--i:0"><small>نقط</small><b><span data-to="${xp}">0</span>⚡</b></div>
      <div class="l-sc acc" style="--i:1"><small>${st.mode === 'set' ? 'إجابات صح' : 'دقة'}</small><b>${st.mode === 'set' ? `<span data-to="${c}">0</span>/${total}` : `<span data-to="${acc}">0</span>%`}</b></div>
      <div class="l-sc time" style="--i:2"><small>الوقت</small><b>${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}</b></div>
      ${st.best >= 2 ? `<div class="l-sc combo" style="--i:3"><small>أطول كومبو</small><b>🔥<span data-to="${st.best}">0</span></b></div>` : ''}
    </div>
    <div class="sub">${st.mode === 'set' ? (stars === 3 ? 'المعلم وبابا وماما هيشوفوا نتيجتك 😎' : 'الغلطات بتعلّمنا — صلّحها دلوقتي وهتفتكرها أكتر 🌟') : 'كل مراجعة بتثبّت المعلومة في مخك أكتر 🧠'}</div>
    <div class="l-end-btns">${fixBtn}${gameOk && st.mode !== 'fix' ? `<button class="s-btn l-btn-game" onclick="sQuizClose(); setTimeout(lGamesMenu, 200)">🎮 العب لعبة الدرس</button>` : ''}
      <button class="s-btn s-btn-go" onclick="sQuizClose()">تمام 🎉</button></div></div>`;
  el.querySelectorAll('[data-to]').forEach((s, i) => setTimeout(() => lCountUp(s, Number(s.dataset.to)), 400 + i * 150));
  lSfx(stars === 3 || (st.mode !== 'set' && acc >= 80) ? 'level' : 'win');
  if (stars >= 2 || acc >= 60) lConfetti(el.firstElementChild, stars === 3 ? 56 : 28);
  lHaptic([30, 40, 60]);
}
function lFixFromEnd() { const w = window._lEndWrong || []; lFixStart(w); }

/* ---------- كروت الصفحة الرئيسية ---------- */
function lReviewHtml() {
  const pool = lReviewPool(); if (pool.length < 3) return '';
  const due = lReviewDue().length, s = lTodayStats();
  return `<div class="s-card l-rev"><div class="l-rev-ic">🔁</div><div style="flex:1"><b>مراجعة سريعة</b>
    <div class="sub small">${due ? `${Math.min(due, 5)} أسئلة من دروس فاتت مستنياك — المراجعة على فترات بتخلّي المعلومة تثبت` : 'مفيش حاجة مستعجلة — بس مراجعة صغيرة دايماً مفيدة'}${s.reviews ? ` · عملت ${s.reviews} النهارده ✓` : ''}</div>
    <button class="s-btn s-btn-soft" style="margin-top:8px" onclick="lReviewStart()">يلا نراجع (دقيقة واحدة) ⏱️</button></div></div>`;
}

/* ================= 🎮 ألعاب الدرس ================= */
// من أسئلة الطالب نفسها اللي جاوبها (الإجابة معروفة) — اللعبة = مذاكرة نفس الدرس بسرعة
function lGamePool() {
  const out = [], key = x => lNorm(x).replace(/\s+/g, ' ').trim();
  // البدائل الغلط: من غير تكرار ومن غير أي بديل نصّه نفس الإجابة الصح (عشان محدش يتحسبله غلط وهو صح)
  const others = (list, ans) => { const seen = new Set([key(ans)]); return (list || []).filter(w => { const k = key(w); if (!k || seen.has(k)) return false; seen.add(k); return true; }); };
  lAnswered().forEach(({ q, a, set }) => {
    const t = lType(q), sol = Number(a.answer), opts = t === 'tf' ? (q.options || ['صح', 'غلط']) : q.options;
    if (['mcq', 'fill', 'listen', 'tf'].includes(t) && opts?.[sol] != null) {
      const ans = opts[sol], prompt = t === 'listen' ? `🔊 ${q.say || ''}` : t === 'fill' ? String(q.q).replace(/_{2,}/, '___') : q.q;
      // سؤال الاستماع: لو الكلمة المسموعة هي نفسها الإجابة، كتابتها في اللعبة بتفضح الحل، فبنسيبه
      if (t === 'listen') { const s = key(q.say), x = key(ans); if (!s || !x || s.includes(x) || x.includes(s)) return; }
      if (String(prompt).length <= 120 && String(ans).length <= 70) out.push({ p: prompt, a: ans, wrong: others(opts.filter((_, k) => k !== sol), ans), set: set.id, tf: t === 'tf', tfTrue: t === 'tf' ? lTfTruth(ans, sol) : null });
    }
    if (t === 'match' && Array.isArray(a.answer)) (q.left || []).forEach((l, i) => { const r = q.right?.[a.answer[i]]; if (r != null) out.push({ p: l, a: r, wrong: others(q.right, r), set: set.id, pair: true }); });
  });
  return out;
}
// صح ولا غلط: بنحكم من نص الإجابة نفسه، ولو مش واضح بنرجع لترتيبها (الأول = صح)
function lTfTruth(ans, k) {
  const n = lNorm(ans).replace(/[^\p{L}✓✗]/gu, '');
  if (/^(صح|صحيح|سليم|true|yes|right|correct|✓)/.test(n)) return true;
  if (/^(غلط|خطا|خاطي|false|no|wrong|incorrect|✗)/.test(n)) return false;
  return k === 0;
}
const L_GAME_MAX = 3;
function lGamesLeft() { return Math.max(0, L_GAME_MAX - lTodayStats().games); }
const L_GAME_MIN = 4;
// في المعاينة (👁 من لوحة الإشراف) الألعاب مفتوحة عشان تجرّبها — ومفيش حاجة بتتسجل
function lGamesUnlocked() { if (typeof PORTAL_PREVIEW !== 'undefined' && PORTAL_PREVIEW) return true; const s = lTodayStats(); return s.answered > 0 || s.reviews > 0 || s.fixes > 0; }
function lGamesReady() { return lGamePool().length >= L_GAME_MIN && lGamesUnlocked() && lGamesLeft() > 0; }
function lGamesHtml() {
  const pool = lGamePool(), have = pool.length, enough = have >= L_GAME_MIN;
  const un = enough && lGamesUnlocked(), left = lGamesLeft(), best = lLS.get('l_best_' + (P.data?.kids?.[0]?.id || ''), {});
  const open = un && left > 0;
  const tile = (id, ic, name, desc, cls) => `<button class="l-gtile ${cls || ''} ${open ? '' : 'locked'}" onclick="${open ? `lGameStart('${id}')` : `lGameLocked()`}">
      <span class="l-gt-ic">${ic}</span><b>${name}</b><small>${desc}</small>${best[id] ? `<em>🏅 أحسن رقم ليك: ${best[id]}</em>` : ''}</button>`;
  const state = !enough ? `🔒 محتاجين ${L_GAME_MIN - have} ${L_GAME_MIN - have === 1 ? 'سؤال' : 'أسئلة'} كمان` : !un ? '🔒 حل سؤال الأول' : left ? `باقي ${left} النهارده` : 'خلصت ألعاب النهارده 😴';
  const keyBar = !enough ? `<div class="l-gkey"><div class="l-gkey-t">🔑 الألعاب بتتعمل من أسئلة دروسك إنت — جمعت <b>${have}</b> من <b>${L_GAME_MIN}</b></div>
      <div class="l-gkey-bar"><span style="width:${Math.round(have / L_GAME_MIN * 100)}%"></span></div>
      <button class="s-btn s-btn-go" style="margin-top:10px" onclick="sTab('study')">📚 روح حل تمرين وافتح الألعاب</button></div>`
    : !un ? `<div class="l-gkey"><div class="l-gkey-t">🔑 حل سؤال واحد بس من تمرين أو مراجعة النهارده والألعاب تتفتح</div>
      <button class="s-btn s-btn-go" style="margin-top:10px" onclick="sTab('study')">📚 يلا نذاكر الأول</button></div>` : '';
  return `<div class="s-card l-games"><div class="l-card-h"><b>🎮 ألعاب الدرس</b><span class="sub small">${state}</span></div>
    <div class="l-gtiles">${L_GAMES.map(([id, name, desc]) => tile(id, lGameIc(id), name, desc, id)).join('')}</div>
    ${keyBar}
    <div class="sub small mt">بتلعب ${L_GAME_MAX} مرات في اليوم بس، وبعد ما تذاكر — بنلعب نذاكر مش نضيّع وقت ⏱️</div></div>`;
}
function lGameLocked() { lSfx('bad'); const n = lGamePool().length; showToast(n < L_GAME_MIN ? `🔑 حل أسئلة تمرين كمان — جمعت ${n} من ${L_GAME_MIN} عشان تتفتح الألعاب` : lGamesUnlocked() ? 'خلصت ألعاب النهارده — بكرة ترجع 😴 ممكن تعمل مراجعة سريعة' : '🔒 حل سؤال من تمرين أو مراجعة الأول وبعدين العب'); }
function lGamesMenu() {
  if (!lGamesReady()) return;
  lOverlay(`<h2 class="l-ov-t">🎮 اختار لعبة</h2><div class="l-gtiles">
    ${L_GAMES.map(([id, name]) => `<button class="l-gtile" onclick="lOverlayClose(); lGameStart('${id}')"><span class="l-gt-ic">${lGameIc(id)}</span><b>${name}</b></button>`).join('')}</div>
    <button class="s-btn s-btn-sm" style="margin-top:14px" onclick="lOverlayClose()">بعدين</button>`);
}
function lFalconMini() { return `<span class="l-fmini">${sMascot(40, 'sq-fly')}</span>`; }
function lGameShell(html, cls = '') {
  document.getElementById('l-game')?.remove();
  const el = document.createElement('div'); el.id = 'l-game'; el.className = 'l-game ' + cls; el.innerHTML = `<div class="l-game-in" dir="rtl">${html}</div>`;
  document.body.appendChild(el); document.body.style.overflow = 'hidden'; return el;
}
function lGameQuit() { clearInterval(window._lg?.timer); window._lg = null; document.getElementById('l-game')?.remove(); document.body.style.overflow = ''; parentRender(); lClaimQuests(); }
const L_GAMES = [['race', 'سباق صقّور', '60 ثانية — جاوب بسرعة وصقّور يطير'], ['tf', 'برق صح ولا غلط', '45 ثانية — قرر بسرعة: صح ولا غلط؟'], ['bubble', 'الفقاعات', 'فرقع فقاعة الإجابة الصح قبل ما تطير'], ['memory', 'كروت الذاكرة', 'اقلب الكروت ووصّل كل سؤال بإجابته']];
const lGameIc = id => id === 'race' ? lFalconMini() : id === 'tf' ? '⚡' : id === 'bubble' ? '🫧' : '🃏';
function lGameStart(id) { lSfx('tap'); ({ race: lRaceStart, tf: lTfStart, bubble: lBubStart, memory: lMemStart }[id] || lRaceStart)(); }
function lOtherGame(id) { const o = L_GAMES.map(g => g[0]).filter(g => g !== id); return o[lHash(id + lToday() + lGamesLeft()) % o.length]; }
async function lGameDone(id, score, label, extraHtml = '') {
  const G = window._lg; if (G) clearInterval(G.timer);
  const kid = P.data?.kids?.[0]?.id || '', bk = 'l_best_' + kid, best = lLS.get(bk, {}), rec = score > (best[id] || 0);
  if (rec) { best[id] = score; lLS.set(bk, best); }
  let xp = 0; const zero = !score, gf = P.data?.kids?.[0]?.gender === 'f';
  // صفر إجابات صح: مفيش تهنئة ولا بتتحسب من ألعاب النهارده
  if (!zero && !(typeof PORTAL_PREVIEW !== 'undefined' && PORTAL_PREVIEW)) try { const { data } = await sb.rpc('student_activity_add', { p_token: P.token, p_kind: 'game', p_ref: id, p_n: score });
    if (data?.ok) { xp = data.xp; (P.act ||= { log: [], ans: [] }).log.push({ k: 'game', ref: id, n: score, xp, at: new Date().toISOString() }); } } catch (e) {}
  const el = document.getElementById('l-game'); if (!el) return;
  el.querySelector('.l-game-in').innerHTML = `<div class="l-end l-gend">${sMascot(120, zero ? 'sq-sad' : 'sq-cheer')}
    <h2>${zero ? 'ولا إجابة صح المرة دي 😅' : rec ? '🏅 رقم قياسي جديد ليك!' : 'برافو! 🎉'}</h2><div class="l-stats"><div class="l-sc xp"><small>${esc(label)}</small><b><span data-to="${score}">0</span></b></div>
    <div class="l-sc acc"><small>نقط</small><b>+<span data-to="${xp}">0</span>⚡</b></div></div>${extraHtml}
    <div class="sub">${zero ? `مش مشكلة، ${gf ? 'جرّبي' : 'جرّب'} تاني ${gf ? 'واقري' : 'واقرا'} السؤال كويس قبل ما ${gf ? 'تختاري' : 'تختار'} 💪` : rec ? 'إنت بتتنافس مع نفسك — وكسبت 😎' : `أحسن رقم ليك: ${best[id]} — المرة الجاية تكسره!`}</div>
    <div class="l-end-btns">${lGamesLeft() > 0 ? `<button class="s-btn s-btn-soft" onclick="lGameStart('${lOtherGame(id)}')">🎮 جرّب ${L_GAMES.find(g => g[0] === lOtherGame(id))[1]} (باقي ${lGamesLeft()})</button>` : '<div class="sub small">كده خلصت ألعاب النهارده — نكمّل مذاكرة بكرة 🌙</div>'}
    <button class="s-btn s-btn-go" onclick="lGameQuit()">${zero ? 'تمام' : 'تمام 🎉'}</button></div></div>`;
  el.querySelectorAll('[data-to]').forEach((s, i) => setTimeout(() => lCountUp(s, Number(s.dataset.to)), 300 + i * 150));
  if (zero) { lSfx('tap'); return; }
  lSfx(rec ? 'level' : 'win'); lConfetti(el, rec ? 60 : 30); lHaptic([30, 40, 80]);
}

/* 🦅 سباق صقّور: سؤال وتلات اختيارات — كل إجابة صح صقّور بيطير قدّام، 10 صح = وصلت! */
const L_RACE_GOAL = 10, L_RACE_SEC = 60;
function lRaceStart() {
  const pool = lShuffle(lGamePool()); if (pool.length < L_GAME_MIN) return;
  window._lg = { id: 'race', pool, i: 0, ok: 0, miss: 0, left: L_RACE_SEC, timer: null, lock: false };
  lGameShell(`<div class="l-g-top"><button class="s-quiz-x" onclick="lGameQuit()">✕</button><div class="l-g-time"><span id="lg-t">${L_RACE_SEC}</span>ث</div><div class="l-g-score">⭐ <b id="lg-s">0</b>/${L_RACE_GOAL}</div></div>
    <div class="l-sky"><div class="l-cloud c1"></div><div class="l-cloud c2"></div><div class="l-cloud c3"></div>
      <div class="l-track"><div class="l-flag">🏁</div><div class="l-runner" id="lg-run">${sMascot(64, 'sq-fly')}</div></div></div>
    <div class="l-rq" id="lg-q"></div><div class="l-ropts" id="lg-o"></div>
    <div class="l-g-go" id="lg-go"><b>3</b></div>`);
  let c = 3; const go = document.getElementById('lg-go'); lSfx('tick');
  const cd = setInterval(() => { c--; if (c > 0) { go.innerHTML = `<b>${c}</b>`; lSfx('tick'); } else { clearInterval(cd); go.innerHTML = '<b>يلا!</b>'; lSfx('whoosh'); setTimeout(() => go.remove(), 400); lRaceNext();
    window._lg.timer = setInterval(() => { const G = window._lg; if (!G) return; G.left--; const t = document.getElementById('lg-t'); if (t) { t.textContent = G.left; t.parentElement.classList.toggle('low', G.left <= 10); }
      if (G.left <= 10 && G.left > 0) lSfx('tick'); if (G.left <= 0) lRaceEnd(false); }, 1000); } }, 700);
}
function lRaceNext() {
  const G = window._lg; if (!G) return; const it = G.pool[G.i++ % G.pool.length];
  const opts = lShuffle([it.a, ...lShuffle(it.wrong).slice(0, it.tf ? 1 : 2)]); G.cur = { it, opts }; G.lock = false;
  const en = lEn(it.p + it.a);
  document.getElementById('lg-q').innerHTML = `<div class="l-rq-in" dir="${en ? 'ltr' : 'rtl'}">${esc(it.p)}${it.pair ? ' ↔ ؟' : ''}</div>`;
  document.getElementById('lg-o').innerHTML = opts.map((o, k) => `<button class="l-ro" dir="${en ? 'ltr' : 'rtl'}" style="--d:${k * 70}ms" onclick="lRacePick(${k})">${esc(o)}</button>`).join('');
}
function lRacePick(k) {
  const G = window._lg; if (!G || G.lock) return; G.lock = true;
  const ok = G.cur.opts[k] === G.cur.it.a, bs = document.querySelectorAll('#lg-o .l-ro');
  bs[k].classList.add(ok ? 'ok' : 'bad'); if (!ok) bs.forEach((b, j) => { if (G.cur.opts[j] === G.cur.it.a) b.classList.add('ok'); });
  const run = document.getElementById('lg-run');
  if (ok) { G.ok++; lSfx('whoosh'); lHaptic(15); document.getElementById('lg-s').textContent = G.ok; if (run) { run.style.setProperty('--p', G.ok / L_RACE_GOAL); run.classList.remove('boost'); void run.offsetWidth; run.classList.add('boost'); } }
  else { G.miss++; G.left = Math.max(1, G.left - 2); lSfx('bad'); lHaptic(100); if (run) { run.classList.remove('wob'); void run.offsetWidth; run.classList.add('wob'); } }
  if (G.ok >= L_RACE_GOAL) return setTimeout(() => lRaceEnd(true), 500);
  setTimeout(lRaceNext, ok ? 450 : 1100);
}
function lRaceEnd(won) {
  const G = window._lg; if (!G || G.ended) return; G.ended = true; clearInterval(G.timer);
  lGameDone('race', G.ok, 'إجابات صح', won ? `<div class="l-g-won">🏁 وصلت خط النهاية وباقي ${G.left} ثانية!</div>` : '');
}

/* 🃏 كروت الذاكرة: 6 أزواج (سؤال ↔ إجابته) */
function lMemStart() {
  const seen = new Set(), pairs = [];
  for (const it of lShuffle(lGamePool())) { if (pairs.length >= 6) break; if (it.tf || String(it.p).length > 80 || seen.has(lNorm(it.a)) || seen.has(lNorm(it.p))) continue; seen.add(lNorm(it.a)); seen.add(lNorm(it.p)); pairs.push(it); }
  if (pairs.length < 3) { showToast('محتاجين أسئلة أكتر للعبة دي — جرّب سباق صقّور 🦅'); return lRaceStart(); }
  const cards = lShuffle(pairs.flatMap((it, i) => [{ i, txt: it.p, side: 'q' }, { i, txt: it.a, side: 'a' }]));
  window._lg = { id: 'memory', cards, open: [], done: 0, moves: 0, n: pairs.length, t0: Date.now(), timer: null, lock: false };
  lGameShell(`<div class="l-g-top"><button class="s-quiz-x" onclick="lGameQuit()">✕</button><div class="l-g-score">🃏 <b id="lg-s">0</b>/${pairs.length}</div><div class="l-g-time">🔄 <span id="lg-m">0</span></div></div>
    <div class="sub" id="lg-hint" style="text-align:center;margin:4px 0 10px">👀 احفظ أماكن الكروت… <b id="lg-peek">3</b></div>
    <div class="l-mem c${cards.length}">${cards.map((c, k) => `<button class="l-card ${c.side}" id="lc${k}" onclick="lMemFlip(${k})" style="--d:${k * 40}ms"><span class="l-cf back">${sMascot(34, '')}</span><span class="l-cf front${String(c.txt).length > 34 ? ' long' : ''}" dir="${lEn(c.txt) ? 'ltr' : 'rtl'}">${esc(c.txt)}</span></button>`).join('')}</div>
    <div class="l-mem-pairs" id="lg-pairs"></div>`);
  // u171: لمحة في الأول — الكروت كلها تتقلب على وشها 3 ثواني وبعدين ترجع (زي الكوتشينة)
  G0(); function G0() { const G = window._lg; G.lock = true; let n = 3;
    setTimeout(() => G.cards.forEach((_, k) => document.getElementById('lc' + k)?.classList.add('flip')), 450);
    const t = setInterval(() => { n--; const e = document.getElementById('lg-peek'); if (e) e.textContent = n;
      if (n <= 0) { clearInterval(t); G.cards.forEach((_, k) => document.getElementById('lc' + k)?.classList.remove('flip')); lSfx('whoosh');
        const h = document.getElementById('lg-hint'); if (h) h.innerHTML = 'اقلب كارتين: سؤال وإجابته الصح 🧠'; setTimeout(() => { G.lock = false; }, 450); } }, 1000); }
}
const L_MEM_C = ['#58cc02', '#1cb0f6', '#ff9600', '#ce82ff', '#ff4b8b', '#00c2a8'];
function lMemFlip(k) {
  const G = window._lg; if (!G || G.lock) return; const c = G.cards[k], el = document.getElementById('lc' + k);
  if (c.done || G.open.includes(k)) return;
  el.classList.add('flip'); lSfx('flip'); G.open.push(k);
  if (G.open.length < 2) return;
  G.moves++; document.getElementById('lg-m').textContent = G.moves; G.lock = true;
  const [a, b] = G.open.map(j => G.cards[j]);
  if (a.i === b.i && a.side !== b.side) {
    setTimeout(() => { const col = L_MEM_C[G.done % L_MEM_C.length], no = G.done + 1;
      G.open.forEach(j => { G.cards[j].done = true; const e = document.getElementById('lc' + j); e.style.setProperty('--pc', col); e.classList.add('match'); e.querySelector('.front').insertAdjacentHTML('beforeend', `<i class="l-pair-no">${no}</i>`); });
      const q = a.side === 'q' ? a : b, an = a.side === 'q' ? b : a;
      document.getElementById('lg-pairs')?.insertAdjacentHTML('beforeend', `<div class="l-pair" style="--pc:${col}"><i>${no}</i><span dir="${lEn(q.txt) ? 'ltr' : 'rtl'}">${esc(q.txt)}</span><b dir="${lEn(an.txt) ? 'ltr' : 'rtl'}">${esc(an.txt)}</b></div>`);
      G.open = []; G.lock = false; G.done++;
      document.getElementById('lg-s').textContent = G.done; lSfx('ok'); lHaptic(20);
      if (G.done >= G.n) { const perfect = G.moves <= G.n + 2, sc = Math.max(G.n, Math.min(10, G.n + (perfect ? 4 : G.moves <= G.n * 2 ? 2 : 0)));
        setTimeout(() => lGameDone('memory', sc, 'نقط اللعبة', `<div class="l-g-won">خلّصت في ${G.moves} محاولة${perfect ? ' — ذاكرة حديد! 🧠' : ''}</div>`), 500); } }, 450);
  } else {
    setTimeout(() => { G.open.forEach(j => { const e = document.getElementById('lc' + j); e.classList.add('nope'); }); lSfx('bad'); }, 500);
    setTimeout(() => { G.open.forEach(j => { const e = document.getElementById('lc' + j); e.classList.remove('flip', 'nope'); }); G.open = []; G.lock = false; }, 1150);
  }
}

/* ⚡ برق صح ولا غلط: سؤال وإجابة — صح ولا غلط؟ 45 ثانية، وكل غلطة بتاكل 3 ثواني */
const L_TF_SEC = 45;
function lTfStart() {
  const pool = lShuffle(lGamePool()); if (pool.length < L_GAME_MIN) return;
  window._lg = { id: 'tf', pool, i: 0, ok: 0, combo: 0, best: 0, left: L_TF_SEC, timer: null, lock: false };
  lGameShell(`<div class="l-g-top"><button class="s-quiz-x" onclick="lGameQuit()">✕</button><div class="l-g-time"><span id="lg-t">${L_TF_SEC}</span>ث</div><div class="l-g-score">⚡ <b id="lg-s">0</b></div></div>
    <div class="l-tf-stage"><div class="l-tf-bolt">⚡</div><div class="l-tf-card" id="lg-card"></div><div class="l-tf-combo" id="lg-c"></div></div>
    <div class="l-tf-btns"><button class="l-tf-b no" onclick="lTfPick(false)"><span>✗</span>غلط</button><button class="l-tf-b yes" onclick="lTfPick(true)"><span>✓</span>صح</button></div>
    <div class="sub" style="text-align:center">الإجابة اللي على الكارت دي صح ولا غلط؟ بسرعة! 🏃</div>
    <div class="l-g-go" id="lg-go"><b>3</b></div>`, 'l-game-tf');
  lCountdown(() => { lTfNext(); window._lg.timer = setInterval(() => { const G = window._lg; if (!G) return; G.left--; lTimeTick(G.left); if (G.left <= 0) lTfEnd(); }, 1000); });
}
function lCountdown(go) {
  let c = 3; const el = document.getElementById('lg-go'); lSfx('tick');
  const cd = setInterval(() => { c--; if (c > 0) { el.innerHTML = `<b>${c}</b>`; lSfx('tick'); } else { clearInterval(cd); el.innerHTML = '<b>يلا!</b>'; lSfx('whoosh'); setTimeout(() => el.remove(), 400); go(); } }, 700);
}
function lTimeTick(left) { const t = document.getElementById('lg-t'); if (t) { t.textContent = Math.max(0, left); t.parentElement.classList.toggle('low', left <= 10); } if (left <= 10 && left > 0) lSfx('tick'); }
function lTfNext() {
  const G = window._lg; if (!G) return; const it = G.pool[G.i++ % G.pool.length];
  const card = document.getElementById('lg-card');
  // سؤال صح ولا غلط في الأصل: الجملة نفسها هي اللي بتتحكم عليها (من غير ما نعرض كلمة صح/غلط تلخبط)
  if (it.tf) { G.cur = { it, truth: it.tfTrue }; G.lock = false; card.className = 'l-tf-card in'; card.setAttribute('dir', lEn(it.p) ? 'ltr' : 'rtl');
    card.innerHTML = `<div class="l-tf-q">الجملة دي صح ولا غلط؟</div><div class="l-tf-a">${esc(it.p)}</div>`; return; }
  const truth = !it.wrong.length || Math.random() < 0.5, shown = truth ? it.a : lPick(it.wrong, it.p + G.i);
  G.cur = { it, truth }; G.lock = false;
  const en = lEn(it.p + shown);
  card.className = 'l-tf-card in'; card.setAttribute('dir', en ? 'ltr' : 'rtl');
  card.innerHTML = `<div class="l-tf-q">${esc(it.p)}${it.pair ? ' ↔' : ''}</div><div class="l-tf-a">${esc(shown)}</div>`;
}
function lTfPick(yes) {
  const G = window._lg; if (!G || G.lock || G.ended) return; G.lock = true;
  const ok = yes === G.cur.truth, card = document.getElementById('lg-card');
  if (ok) { G.ok++; G.combo++; G.best = Math.max(G.best, G.combo); lSfx(G.combo >= 3 ? 'combo' : 'ok'); lHaptic(15); document.getElementById('lg-s').textContent = G.ok;
    card.className = 'l-tf-card ' + (yes ? 'go-yes' : 'go-no');
    const c = document.getElementById('lg-c'); if (G.combo >= 3) { c.textContent = `🔥 ×${G.combo}`; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } }
  else { G.combo = 0; G.left = Math.max(1, G.left - 3); lTimeTick(G.left); lSfx('bad'); lHaptic(100); card.className = 'l-tf-card wrong';
    card.insertAdjacentHTML('beforeend', `<div class="l-tf-fix">${G.cur.it.tf ? `الجملة دي <b>${G.cur.truth ? 'صح ✓' : 'غلط ✗'}</b>` : `الإجابة الصح: <b>${esc(G.cur.it.a)}</b>`}</div>`); document.getElementById('lg-c').textContent = ''; }
  setTimeout(lTfNext, ok ? 330 : 1300);
}
function lTfEnd() {
  const G = window._lg; if (!G || G.ended) return; G.ended = true; clearInterval(G.timer);
  lGameDone('tf', G.ok, 'إجابات صح', G.best >= 3 ? `<div class="l-g-won">🔥 أطول سلسلة صح: ${G.best} ورا بعض</div>` : '');
}

/* 🫧 الفقاعات: الإجابات طالعة لفوق في فقاعات — فرقع الصح قبل ما تطير، وعندك 3 قلوب */
const L_BUB_GOAL = 10;
function lBubStart() {
  const pool = lShuffle(lGamePool()).filter(it => String(it.a).length <= 40); if (pool.length < 3) { showToast('الإجابات طويلة على الفقاعات — جرّب سباق صقّور 🦅'); return lRaceStart(); }
  window._lg = { id: 'bubble', pool, i: 0, ok: 0, lives: 3, round: 0, lock: false };
  lGameShell(`<div class="l-g-top"><button class="s-quiz-x" onclick="lGameQuit()">✕</button><div class="l-g-time l-hearts" id="lg-h">❤️❤️❤️</div><div class="l-g-score">🫧 <b id="lg-s">0</b>/${L_BUB_GOAL}</div></div>
    <div class="l-rq" id="lg-q"></div>
    <div class="l-sea" id="lg-sea"><div class="l-sea-fish f1">🐠</div><div class="l-sea-fish f2">🐟</div><div class="l-weed w1"></div><div class="l-weed w2"></div><div class="l-weed w3"></div></div>
    <div class="l-g-go" id="lg-go"><b>3</b></div>`, 'l-game-sea');
  lCountdown(lBubNext);
}
function lBubNext() {
  const G = window._lg; if (!G || G.ended) return; const it = G.pool[G.i++ % G.pool.length], R = ++G.round;
  const opts = lShuffle([it.a, ...lShuffle(it.wrong.filter(w => String(w).length <= 40)).slice(0, it.tf ? 1 : 2)]); G.cur = { it, opts, R }; G.lock = false;
  const en = lEn(it.p + it.a), sea = document.getElementById('lg-sea'), dur = Math.max(6.2, 9 - G.ok * 0.25);
  document.getElementById('lg-q').innerHTML = `<div class="l-rq-in" dir="${en ? 'ltr' : 'rtl'}">${esc(it.p)}${it.pair ? ' ↔ ؟' : ''}</div>`;
  sea.querySelectorAll('.l-bub').forEach(b => b.remove());
  const lanes = lShuffle([0, 1, 2]).slice(0, opts.length);
  opts.forEach((o, k) => {
    const b = document.createElement('button'); b.className = 'l-bub'; b.setAttribute('dir', en ? 'ltr' : 'rtl');
    b.style.cssText = `--lane:${lanes[k]};--dur:${(dur + k * 0.6).toFixed(2)}s;--del:${(k * 0.9).toFixed(2)}s;--hue:${[200, 280, 160][k]}`;
    b.innerHTML = `<span>${esc(o)}</span>`; b.onclick = () => lBubPop(k, b);
    if (o === it.a) b.addEventListener('animationend', e => { if (e.animationName === 'lBubRise' && window._lg?.cur?.R === R && !window._lg.lock) lBubMiss(true); });
    sea.appendChild(b);
  });
}
function lBubPop(k, el) {
  const G = window._lg; if (!G || G.lock || G.ended) return;
  if (G.cur.opts[k] === G.cur.it.a) { G.lock = true; G.ok++; el.classList.add('pop'); lSparks(el, 18); lSfx('pop'); lHaptic(20); document.getElementById('lg-s').textContent = G.ok;
    document.querySelectorAll('#lg-sea .l-bub').forEach(b => { if (b !== el) b.classList.add('fade'); });
    if (G.ok >= L_BUB_GOAL) return setTimeout(() => lBubEnd(true), 600);
    setTimeout(lBubNext, 700); }
  else { el.classList.add('nope'); el.disabled = true; lBubMiss(false); }
}
function lBubMiss(escaped) {
  const G = window._lg; if (!G || G.ended) return; G.lives--; lSfx('bad'); lHaptic(100);
  const h = document.getElementById('lg-h'); if (h) { h.textContent = '❤️'.repeat(Math.max(0, G.lives)) + '🤍'.repeat(3 - Math.max(0, G.lives)); h.classList.remove('hit'); void h.offsetWidth; h.classList.add('hit'); }
  if (escaped) { G.lock = true; const q = document.getElementById('lg-q'); if (q) q.insertAdjacentHTML('beforeend', `<div class="l-tf-fix">الإجابة كانت: <b>${esc(G.cur.it.a)}</b></div>`); }
  if (G.lives <= 0) { G.lock = true; return setTimeout(() => lBubEnd(false), 700); }
  if (escaped) setTimeout(lBubNext, 1400);
}
function lBubEnd(won) {
  const G = window._lg; if (!G || G.ended) return; G.ended = true;
  lGameDone('bubble', G.ok, 'فقاعات صح', won ? `<div class="l-g-won">🫧 فرقعت ${L_BUB_GOAL} فقاعات وباقي معاك ${G.lives} ${G.lives === 1 ? 'قلب' : 'قلوب'}!</div>` : '');
}

/* ================= 🛤️ طريق المذاكرة (تراك): كل تمرين محطة، والوحدات بالشهور ================= */
const L_UNIT_COL = [['#58cc02', '#46a302'], ['#1cb0f6', '#1899d6'], ['#ce82ff', '#a560e8'], ['#ff9600', '#e08600'], ['#ff4b8b', '#d93a74'], ['#2ec4b6', '#239e93']];
function lPathHtml(list) {
  const L = [...(list || P.practice || [])].sort((a, b) => String(a.session_at || a.created_at || '').localeCompare(String(b.session_at || b.created_at || '')));
  if (!L.length) return '';
  const done = x => (x.answers || []).length >= (x.questions || []).length, stars = x => { const c = (x.answers || []).filter(a => a.correct).length, n = (x.questions || []).length || 1; return c === n ? 3 : c >= n * 0.6 ? 2 : 1; };
  const cur = L.find(x => !done(x)), units = [];
  L.forEach(x => { const mk = lDayOf(x.session_at || x.created_at || new Date().toISOString()).slice(0, 7); let u = units[units.length - 1]; if (!u || u.mk !== mk) units.push(u = { mk, sets: [] }); u.sets.push(x); });
  const xs = [0, 46, 70, 46, 0, -46, -70, -46]; let j = 0;
  const node = (x) => { const d = done(x), me = x === cur, a = (x.answers || []).length, n = (x.questions || []).length, st = d ? stars(x) : 0, off = xs[j++ % 8];
    return `<div class="lp-row" style="--x:${off}px">
      ${me ? `<div class="lp-tip">${a ? 'كمّل من هنا' : 'ابدأ هنا'} 👇</div>` : ''}
      <button class="lp-node ${d ? 'done' : 'open'} ${me ? 'cur' : ''} ${st === 3 ? 'gold' : ''}" onclick="${d ? `sQuizReview(${jsq(x.id)})` : `sQuizStart(${jsq(x.id)})`}; lSfx('tap')" aria-label="${esc(x.title || 'تمرين')}">
        ${me ? '<i class="lp-ring"></i>' : ''}<span class="lp-ic">${d ? (st === 3 ? '👑' : '✓') : me ? '★' : '🎯'}</span>
        ${d ? `<span class="lp-stars">${'<b>★</b>'.repeat(st)}${'<b class="o">★</b>'.repeat(3 - st)}</span>` : a ? `<span class="lp-prog" style="--p:${Math.round(a / n * 100)}%"></span>` : ''}
      </button>
      ${me ? `<span class="lp-mascot">${sMascot(70, 'sq-wave')}</span>` : ''}
      <div class="lp-lbl"><b>${esc(x.title || 'تمرين الحصة')}</b><small>${esc(x.subject || '')}${x.session_at ? ' · ' + esc(pDate(x.session_at, { day: 'numeric', month: 'short' })) : ''}</small></div>
    </div>`; };
  const html = units.map((u, i) => { const [c1, c2] = L_UNIT_COL[i % L_UNIT_COL.length], m = Number(u.mk.slice(5, 7)), all = u.sets.every(done), nd = u.sets.filter(done).length;
    return `<div class="lp-unit" style="--c:${c1};--d:${c2}">
      <div class="lp-banner"><div><small>الوحدة ${i + 1}</small><b>${L_MON_IC[m - 1]} ${esc(L_MONTHS[m - 1])}</b><span>${nd} من ${u.sets.length} تمارين</span></div><span class="lp-bn-ic">${all ? '🏆' : '📘'}</span></div>
      ${u.sets.map(node).join('')}
      <div class="lp-row" style="--x:${xs[j++ % 8]}px"><div class="lp-node trophy ${all ? 'won' : ''}" onclick="lSfx('${all ? 'win' : 'bad'}'); showToast(${esc(JSON.stringify(all ? 'كسبت كاس الوحدة دي 🏆' : `خلّص تمارين الوحدة كلها وخد الكاس — فاضل ${u.sets.length - nd}`))})"><span class="lp-ic">🏆</span></div></div>
    </div>`; }).join('');
  const pool = lReviewPool().length, nx = typeof pUpcoming === 'function' ? pUpcoming()[0] : null;
  const tail = `<div class="lp-row" style="--x:${xs[j++ % 8]}px"><button class="lp-node rev ${pool >= 3 ? '' : 'lock'}" onclick="${pool >= 3 ? 'lReviewStart()' : `showToast('المراجعة بتتفتح بعد ما تحل 3 أسئلة')`}; lSfx('tap')"><span class="lp-ic">🔁</span></button><div class="lp-lbl"><b>مراجعة سريعة</b><small>${pool >= 3 ? 'دقيقة واحدة' : '🔒 بعد 3 أسئلة'}</small></div></div>
    <div class="lp-row" style="--x:${xs[j++ % 8]}px"><div class="lp-node lock next"><span class="lp-ic">🔒</span></div><div class="lp-lbl"><b>التمرين الجاي</b><small>${nx ? `بعد حصة ${esc(pDayLabel(nx.scheduled_at))}` : 'بعد حصتك الجاية'}</small></div></div>`;
  const tot = L.length, nd = L.filter(done).length;
  return `<div class="s-card lp"><div class="l-card-h"><b>🛤️ طريق المذاكرة</b><span class="sub small">${nd}/${tot} تمارين</span></div>
    <div class="l-pbar"><span style="width:${Math.round(nd / tot * 100)}%"></span><em>${nd === tot ? 'خلّصت الطريق كله 🎉 مستني تمرين الحصة الجاية' : `فاضل ${tot - nd}`}</em></div>
    <div class="lp-path">${html}${tail}</div></div>`;
}

/* ================= 🏅 أوسمة المذاكرة (من نشاط الطالب نفسه) ================= */
function lStats(kidId) {
  const A = lActOf(kidId), log = A.log || [], cnt = k => log.filter(x => x.k === k).length;
  const days = [...lActiveDays(kidId)].sort(); let best = 0, run = 0, prev = null;
  days.forEach(d => { run = prev && lAddDays(prev, 1) === d ? run + 1 : 1; best = Math.max(best, run); prev = d; });
  const sets = P.mode === 'student' ? (P.practice || []) : [];
  const perfect = sets.filter(x => (x.questions || []).length && (x.answers || []).length >= x.questions.length && x.answers.every(a => a.correct)).length;
  const correct = (A.ans || []).filter(x => x.ok).length || sets.reduce((a, x) => a + (x.answers || []).filter(y => y.correct).length, 0);
  return { best, games: cnt('game'), quests: cnt('quest'), chests: cnt('chest'), reviews: cnt('review'), fixes: cnt('fix'), perfect, correct,
    raceWin: log.some(x => x.k === 'game' && x.ref === 'race' && Number(x.n) >= L_RACE_GOAL), answered: (A.ans || []).length || sets.reduce((a, x) => a + (x.answers || []).length, 0) };
}
const L_BADGES = [
  { id: 'a1', icon: '🧩', name: 'أول سؤال', desc: 'جاوب أول سؤال في تمرين', test: s => s.answered >= 1 },
  { id: 'a100', icon: '💯', name: '100 إجابة صح', desc: 'جاوب 100 سؤال صح', test: s => s.correct >= 100, prog: s => [s.correct, 100] },
  { id: 'p1', icon: '👑', name: 'تمرين كامل', desc: 'خلّص تمرين كل أسئلته صح', test: s => s.perfect >= 1 },
  { id: 'p5', icon: '🌟', name: 'نجم التمارين', desc: '5 تمارين كل أسئلتها صح', test: s => s.perfect >= 5, prog: s => [s.perfect, 5] },
  { id: 'd3', icon: '🔥', name: '3 أيام ورا بعض', desc: 'ذاكر 3 أيام ورا بعض', test: s => s.best >= 3, prog: s => [s.best, 3] },
  { id: 'd7', icon: '☄️', name: 'أسبوع نار', desc: 'ذاكر 7 أيام ورا بعض', test: s => s.best >= 7, prog: s => [s.best, 7] },
  { id: 'd30', icon: '🌋', name: 'شهر من غير توقف', desc: 'ذاكر 30 يوم ورا بعض', test: s => s.best >= 30, prog: s => [s.best, 30] },
  { id: 'q10', icon: '📋', name: 'صياد المهام', desc: 'خلّص 10 مهام يومية', test: s => s.quests >= 10, prog: s => [s.quests, 10] },
  { id: 'c7', icon: '🎁', name: 'صاحب الصناديق', desc: 'افتح 7 صناديق مكافأة', test: s => s.chests >= 7, prog: s => [s.chests, 7] },
  { id: 'g1', icon: '🎮', name: 'أول لعبة', desc: 'العب أول لعبة من ألعاب الدرس', test: s => s.games >= 1 },
  { id: 'g20', icon: '🕹️', name: 'جيمر شاطر', desc: 'العب 20 لعبة', test: s => s.games >= 20, prog: s => [s.games, 20] },
  { id: 'rw', icon: '🦅', name: 'بطل السباق', desc: 'وصّل صقّور لخط النهاية في السباق', test: s => s.raceWin },
  { id: 'r10', icon: '🔁', name: 'ذاكرة حديد', desc: 'اعمل 10 مراجعات سريعة', test: s => s.reviews >= 10, prog: s => [s.reviews, 10] },
  { id: 'f5', icon: '🩹', name: 'بيتعلّم من غلطه', desc: 'صحّح 5 غلطات قديمة', test: s => s.fixes >= 5, prog: s => [s.fixes, 5] },
];
// كل الأوسمة (الحصص + المذاكرة) بالمقفول والمفتوح وتقدّم كل واحد
function lAllBadges(kidId, g) {
  const s = lStats(kidId), row = (b, kind, earned, p) => ({ ...b, kind, earned: !!earned, p });
  const A = G_BADGES.map(b => row(b, 'حصص', g.earned[b.id], b.prog ? b.prog(g) : null));
  const B = L_BADGES.map(b => row(b, 'مذاكرة', b.test(s), b.prog ? b.prog(s) : null));
  return [...A, ...B];
}
function lNextGoals(kidId, g, n = 3) {
  return lAllBadges(kidId, g).filter(b => !b.earned && b.p && b.p[0] > 0).sort((a, b) => b.p[0] / b.p[1] - a.p[0] / a.p[1]).slice(0, n);
}
function lBadgeTap(i) {
  const k = P.data?.kids?.[0]; if (!k) return; const b = lAllBadges(k.id, pGame(k.id))[i]; if (!b) return;
  lSfx(b.earned ? 'pop' : 'tap');
  lOverlay(`<div class="lb-big ${b.earned ? '' : 'lock'}">${b.icon}</div><h2 class="l-ov-t">${esc(b.name)}</h2><div class="sub">${esc(b.desc)}</div>
    ${b.earned ? '<div class="l-g-won" style="margin-top:10px">✓ كسبته! 🎉</div>' : b.p ? `<div class="l-pbar big" style="width:100%;margin-top:12px"><span style="width:${Math.round(Math.min(1, b.p[0] / b.p[1]) * 100)}%"></span><em>${fmt(Math.floor(Math.min(b.p[0], b.p[1])))} من ${b.p[1]}</em></div><div class="sub small mt">فاضل ${fmt(Math.ceil(b.p[1] - Math.min(b.p[0], b.p[1])))} وتكسبه 💪</div>` : '<div class="sub small mt">🔒 لسه مقفول — إنت قدها!</div>'}
    <button class="s-btn s-btn-go" style="margin-top:14px" onclick="lOverlayClose()">تمام</button>`);
}
function lBadgeWallHtml(k, g) {
  const all = lAllBadges(k.id, g), got = all.filter(b => b.earned).length;
  const cell = (b, i) => `<button class="lb ${b.earned ? 'on' : 'off'}" onclick="lBadgeTap(${i})" style="--i:${i % 12}">
      <span class="lb-ic">${b.icon}${b.earned ? '' : '<i>🔒</i>'}</span><small>${esc(b.name)}</small>
      ${!b.earned && b.p ? `<span class="lb-bar"><span style="width:${Math.round(Math.min(1, b.p[0] / b.p[1]) * 100)}%"></span></span>` : ''}</button>`;
  const grp = kind => all.map((b, i) => [b, i]).filter(([b]) => b.kind === kind).sort(([a], [b]) => (b.earned - a.earned)).map(([b, i]) => cell(b, i)).join('');
  return `<div class="s-card lbw"><div class="l-card-h"><b>🏅 حائط الأوسمة</b><span class="sub small">${got} من ${all.length}</span></div>
    <div class="l-pbar"><span style="width:${Math.round(got / all.length * 100)}%"></span><em>${got}/${all.length}</em></div>
    <div class="lbw-h">📚 أوسمة المذاكرة</div><div class="lbw-g">${grp('مذاكرة')}</div>
    <div class="lbw-h">🎓 أوسمة الحصص</div><div class="lbw-g">${grp('حصص')}</div>
    <div class="sub small mt">دوس على أي وسام تعرف تكسبه إزاي 👆</div></div>`;
}
function lGoalsHtml(k, g) {
  const N = lNextGoals(k.id, g, 2); if (!N.length) return '';
  return `<div class="s-card lgoal" onclick="sTab('prizes')"><div class="l-card-h"><b>🎯 قرّبت تكسب</b><span class="sub small">كل الأوسمة ←</span></div>
    ${N.map(b => `<div class="lg-row"><span class="lg-ic">${b.icon}</span><div style="flex:1"><b>${esc(b.name)}</b> <span class="sub small">${esc(b.desc)}</span>
      <div class="l-pbar"><span style="width:${Math.round(Math.min(1, b.p[0] / b.p[1]) * 100)}%"></span><em>${fmt(Math.floor(Math.min(b.p[0], b.p[1])))}/${b.p[1]}</em></div></div></div>`).join('')}</div>`;
}
// 🎉 وسام مذاكرة جديد → احتفال مرة واحدة
function lBadgeCheck() {
  const k = P.data?.kids?.[0]; if (!k || P.mode !== 'student' || (typeof PORTAL_PREVIEW !== 'undefined' && PORTAL_PREVIEW)) return;
  const s = lStats(k.id), got = L_BADGES.filter(b => b.test(s)).map(b => b.id), key = 'l_bseen_' + k.id, seen = lLS.get(key, null);
  lLS.set(key, got); if (!Array.isArray(seen)) return;
  const fresh = L_BADGES.find(b => got.includes(b.id) && !seen.includes(b.id));
  if (fresh && typeof sCelebrate === 'function' && !document.querySelector('#s-quiz:not(.hidden),#l-game,#l-over')) setTimeout(() => sCelebrate({ title: `${fresh.icon} وسام جديد: ${fresh.name}!`, sub: fresh.desc, kind: 'level' }), 600);
}

/* ================= 👨‍👩‍👧 ولي الأمر: تعلّم ابنك الأسبوع ده ================= */
function lParentLearn(k) {
  const A = lActOf(k.id); if (!(A.ans || []).length && !(A.log || []).length) return '';
  const today = lToday(), ws = lWeekStart(today), inWk = x => { const d = lDayOf(x.at); return d >= ws && d <= today; };
  const ans = (A.ans || []).filter(inWk), log = (A.log || []).filter(inWk), ok = ans.filter(x => x.ok).length;
  const st = lStreak(k.id), c = lChallenge(k.id), f = k.gender === 'f';
  const days = new Set([...ans, ...log].map(x => lDayOf(x.at))).size;
  const rev = log.filter(x => x.k === 'review').length, fix = log.filter(x => x.k === 'fix').reduce((a, x) => a + (x.n || 0), 0), games = log.filter(x => x.k === 'game').length;
  return `<div class="l-plearn mt"><div class="l-pl-h"><b>📈 تعلّم ${esc(k.name.split(' ')[0])} الأسبوع ده</b>${st.n ? `<span class="l-pl-st">${lFlame(22, true)} ${st.n} يوم ورا بعض</span>` : ''}</div>
    ${lWeekStrip(k.id)}
    <div class="l-pl-grid"><div><b>${days}</b><small>أيام ${f ? 'ذاكرت' : 'ذاكر'} فيها</small></div><div><b>${ans.length}</b><small>سؤال ${f ? 'حلّته' : 'حلّه'}</small></div>
      <div><b>${ans.length ? Math.round(ok / ans.length * 100) : 0}%</b><small>إجابات صح</small></div><div><b>${fix}</b><small>غلطة ${f ? 'رجعت صلّحتها' : 'رجع صلّحها'}</small></div></div>
    <div class="sub small">${rev ? `🔁 ${rev} مراجعة سريعة · ` : ''}${games ? `🎮 ${games} لعبة درس (بحد أقصى 3 في اليوم وبعد المذاكرة بس) · ` : ''}🏅 تحدي ${esc(c.name)}: ${Math.min(c.q, L_CH_N)}/${L_CH_N} مهمة${c.got ? ' — كسب الميدالية!' : ''}</div></div>`;
}
