/* ⏰ رنّة الحصة — جوه البوابة (ولي الأمر / الطالب / المعلم)
   آخر 5 دقايق قبل الحصة لحد 5 دقايق بعد بدايتها، لو محدش أكّد:
   شاشة كاملة + صوت منبه عالي متكرر + اهتزاز، لحد ما يدوسوا «داخلين» (بيتسجّل تأكيد) أو «اسكت».
   الصوت معمول بـ WebAudio (من غير ملفات). المتصفح بيسمح بالصوت بعد أول لمسة في الصفحة —
   علشان كده بنجهّز الصوت مع أول لمسة، ولو لسه مقفول بنطلب لمسة على الشاشة. */
(function () {
  const BEFORE = 5 * 60e3, AFTER = 5 * 60e3;
  const R = window.Ring = { get: null, on: {}, cur: null, ac: null, loop: null, muted: new Set(), done: new Set(), timer: null };

  // تجهيز الصوت مع أول لمسة (شرط المتصفحات)
  const unlock = () => { try { R.ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (R.ac.state !== 'running') R.ac.resume(); } catch (e) {} };
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => document.addEventListener(ev, unlock, { passive: true }));
  try { (JSON.parse(sessionStorage.getItem('ring_muted') || '[]')).forEach(x => R.muted.add(x)); } catch (e) {}

  function beepBurst() {
    const A = R.ac; if (!A || A.state !== 'running') return false;
    const t0 = A.currentTime + 0.02;
    // رنّة منبه: نغمتين متبادلين بسرعة ×4، عالية وواضحة
    for (let i = 0; i < 8; i++) {
      const o = A.createOscillator(), g = A.createGain(), t = t0 + i * 0.16;
      o.type = 'square'; o.frequency.value = i % 2 ? 988 : 1319;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.55, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      o.connect(g).connect(A.destination); o.start(t); o.stop(t + 0.15);
    }
    return true;
  }
  function startSound() {
    stopSound(); unlock();
    const tick = () => {
      const ok = beepBurst();
      try { navigator.vibrate?.([500, 150, 500, 150, 800]); } catch (e) {}
      const hint = document.getElementById('ring-tap'); if (hint) hint.style.display = ok ? 'none' : '';
    };
    tick(); R.loop = setInterval(tick, 2200);
  }
  function stopSound() { if (R.loop) clearInterval(R.loop); R.loop = null; try { navigator.vibrate?.(0); } catch (e) {} }

  function fmtLeft(ms) {
    const m = Math.round(ms / 60e3);
    return ms > 30e3 ? `بعد ${m <= 1 ? 'دقيقة' : m === 2 ? 'دقيقتين' : m + ' دقايق'}` : 'بدأت دلوقتي';
  }
  function hide() { stopSound(); document.getElementById('ring-ov')?.remove(); R.cur = null; }
  function show(it) {
    const left = new Date(it.at).getTime() - Date.now();
    let el = document.getElementById('ring-ov');
    const html = `<div class="ring-box" role="alertdialog" aria-live="assertive">
      <div class="ring-bell">⏰</div>
      <div class="ring-when">${left > 30e3 ? '⏰ الحصة ' + fmtLeft(left) : '🔴 الحصة بدأت!'}</div>
      <div class="ring-title">${esc(it.title || '')}</div>
      ${it.sub ? `<div class="ring-sub">${esc(it.sub)}</div>` : ''}
      <div id="ring-tap" class="ring-tap" style="display:none">🔊 المس الشاشة علشان الرنّة تشتغل</div>
      <button class="ring-go" onclick="Ring.ack()">${esc(it.ackLabel || '✅ داخلين')}</button>
      ${it.link ? `<a class="ring-join" href="${esc(it.link)}" target="_blank" rel="noopener" onclick="Ring.ack(true)">🎥 ادخل الحصة على طول</a>` : ''}
      <button class="ring-mute" onclick="Ring.mute()">🔕 اسكت الرنّة</button>
    </div>`;
    if (!el) { el = document.createElement('div'); el.id = 'ring-ov'; el.className = 'ring-ov'; el.addEventListener('pointerdown', () => { unlock(); if (R.loop && R.ac?.state === 'running') beepBurst(); }); document.body.appendChild(el); }
    el.innerHTML = html;
    if (R.cur !== it.id) { R.cur = it.id; startSound(); }
  }
  function pick() {
    if (R.testItem) return R.testItem;
    let list = []; try { list = (R.get && R.get()) || []; } catch (e) { list = []; }
    const now = Date.now();
    return list.find(it => {
      if (!it || it.acked || R.done.has(it.id) || R.muted.has(it.id)) return false;
      const t = new Date(it.at).getTime();
      return now >= t - BEFORE && now <= t + AFTER;
    }) || null;
  }
  R.check = function () { const it = pick(); if (it) show(it); else if (R.cur) hide(); };
  // get: () => [{id, at, title, sub, link, acked}] — on: { ack(id, viaJoin) }
  R.watch = function (get, on) { R.get = get; R.on = on || {}; if (!R.timer) { R.timer = setInterval(() => { if (!document.hidden) R.check(); }, 10000); document.addEventListener('visibilitychange', () => { if (!document.hidden) R.check(); }); } R.check(); };
  R.ack = async function (join) {
    const id = R.cur; if (!id) return; if (id === '__test') { R.testItem = null; hide(); return; } R.done.add(id); hide();
    try { await R.on.ack?.(id, !!join); } catch (e) {}
  };
  R.mute = function () { const id = R.cur; if (!id) return; if (id === '__test') { R.testItem = null; hide(); return; } R.muted.add(id); try { sessionStorage.setItem('ring_muted', JSON.stringify([...R.muted])); } catch (e) {} hide(); };
  // رنّة تجربة (من زرار التفعيل) — 15 ثانية أو لحد ما يدوسوا
  R.test = function () {
    unlock(); R.testItem = { id: '__test', at: new Date(Date.now() + 4 * 60e3).toISOString(), title: 'دي رنّة تجربة 🔔', sub: 'كده هتسمعوها قبل كل حصة لو محدش أكّد', ackLabel: '✅ تمام، سمعتها' };
    show(R.testItem); setTimeout(() => { if (R.cur === '__test') { R.testItem = null; hide(); } }, 15000);
  };
})();
