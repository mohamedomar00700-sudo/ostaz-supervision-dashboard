/* ============================================================
   nav.js — التنقّل زي التطبيقات الكبيرة
   - التفاصيل بتفتح فوق الصفحة (لوحة جانبية على اللاب / من تحت على الموبايل)
   - زرار "→ رجوع" جوه النافذة يرجّعك للي قبلها
   - لما حاجة توديك قسم تاني يظهر زرار "رجوع لـ…" يرجّعك لنفس المكان بالظبط
   - زرار الرجوع بتاع المتصفح/الموبايل/الماوس بيشتغل
   - زرار ✕ لكل خانة بحث + تنبيه لما يكون فيه بحث مكتوب + البحث يتمسح لما تسيب الصفحة
   بيشتغل بس جوه لوحة الإشراف (#view-app) — بوابة المعلم وولي الأمر زي ما هم
   ============================================================ */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const inApp = () => { const v = $('view-app'); return !!v && !v.classList.contains('hidden'); };
  const modalEl = () => $('modal');
  const modalOpen = () => { const m = modalEl(); return !!m && !m.classList.contains('hidden'); };
  const TAB_NAMES = { daily: 'الجدول', relay: 'الترحيل', families: 'الأسر', tutors: 'المعلمين', fin: 'المالية', reports: 'الأرقام', admin: 'إدارة المشرفين' };
  const getTab = () => { try { return currentTab; } catch (e) { return 'daily'; } };
  const S = () => { try { return state; } catch (e) { return {}; } };

  /* ---------- 1) ارتفاع الهيدر (عشان العناوين اللي بتثبت فوق ماتستخبّاش تحته) ---------- */
  function measure() {
    const root = document.documentElement;
    const top = [...document.querySelectorAll('.topbar')].find(e => e.offsetParent !== null);
    let th = 0, hh = 0;
    if (top && getComputedStyle(top).position === 'sticky') {
      th = top.offsetHeight; hh = th;
      const tabs = top.parentElement && top.parentElement.querySelector(':scope > .tabs');
      if (tabs && tabs.offsetParent !== null && getComputedStyle(tabs).position === 'sticky') hh += tabs.offsetHeight;
    }
    root.style.setProperty('--topbar-h', th + 'px');
    root.style.setProperty('--hdr-h', hh + 'px');
  }
  window.addEventListener('resize', measure);
  setInterval(measure, 1500);

  /* ---------- 2) خانات البحث: زرار ✕ + لون واضح لما يكون فيه كلام مكتوب ---------- */
  const SEARCH_SEL = 'input.search, #gs-input';
  function syncSearch(inp) { const w = inp.parentNode; if (w && w.classList && w.classList.contains('sx-wrap')) w.classList.toggle('has-q', !!String(inp.value || '').trim()); }
  function enhance(inp) {
    if (!inp || inp._sx || !inp.parentNode || inp.type === 'hidden') return;
    inp._sx = 1;
    const had = document.activeElement === inp; let s0 = null, s1 = null;
    try { s0 = inp.selectionStart; s1 = inp.selectionEnd; } catch (e) {}
    let w = inp.parentNode;
    if (w.classList && w.classList.contains('sx-wrap')) { w.querySelectorAll(':scope > .sx-x').forEach(b => b.remove()); }
    else {
      w = document.createElement('div'); w.className = 'sx-wrap';
      ['search', 'mb', 'mt'].forEach(c => { if (inp.classList.contains(c)) { inp.classList.remove(c); w.classList.add(c); } });
      if (inp.style.flex) { w.style.flex = inp.style.flex; }
      inp.parentNode.insertBefore(w, inp); w.appendChild(inp);
    }
    const x = document.createElement('button');
    x.type = 'button'; x.className = 'sx-x'; x.title = 'امسح البحث'; x.setAttribute('aria-label', 'امسح البحث'); x.textContent = '✕';
    x.addEventListener('mousedown', e => e.preventDefault());
    x.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); inp.value = ''; inp.dispatchEvent(new Event('input', { bubbles: true })); syncSearch(inp); try { inp.focus(); } catch (_) {} });
    w.appendChild(x);
    inp.addEventListener('input', () => syncSearch(inp));
    inp.addEventListener('keydown', e => { if (e.key === 'Escape' && inp.value) { e.preventDefault(); e.stopPropagation(); x.click(); } });
    syncSearch(inp);
    if (had) { try { inp.focus(); if (s0 != null) inp.setSelectionRange(s0, s1); } catch (e) {} }
  }
  function scanSearch(root) {
    if (!root || root.nodeType !== 1) return;
    if (root.matches && root.matches(SEARCH_SEL)) enhance(root);
    if (root.querySelectorAll) root.querySelectorAll(SEARCH_SEL).forEach(enhance);
  }
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) scanSearch(n); })
    .observe(document.body, { childList: true, subtree: true });
  scanSearch(document.body);
  // لو الكود غيّر قيمة البحث من غير ما يكتب (زي "امسح الفلاتر") اللون يتظبط برضه
  setInterval(() => document.querySelectorAll('.sx-wrap > input').forEach(syncSearch), 700);

  // البحث يتمسح لما تسيب الصفحة من شريط الأقسام (ولو رجعت بزرار الرجوع بيرجع زي ما كان)
  function clearSearches() {
    const st = S(), out = { fam: false, tut: false, lead: false, sf: false };
    const fs = $('family-search'), ts = $('tutor-search');
    if (fs && fs.value) { fs.value = ''; out.fam = true; }
    if (ts && ts.value) { ts.value = ''; out.tut = true; }
    ['families', 'tutors', 'pay', 'coll'].forEach(k => { if (st['finQ_' + k]) st['finQ_' + k] = ''; });
    if (st.leadQ) { st.leadQ = ''; out.lead = true; }
    try { if (typeof SF !== 'undefined' && SF.q) { SF.q = ''; const i = $('sf-q'); if (i) i.value = ''; out.sf = true; } } catch (e) {}
    return out;
  }
  function rerenderCleared(c) {
    try { if (c.fam) renderFamilies(); } catch (e) {}
    try { if (c.tut) renderTutors(); } catch (e) {}
    try { if (c.lead && typeof renderLeads === 'function') renderLeads(); } catch (e) {}
    try { if (c.sf && typeof renderStudents === 'function') renderStudents(); } catch (e) {}
  }

  /* ---------- 3) مكدّس النوافذ + سجل الرجوع ---------- */
  const SHEETS = new Set(['actionSheet', 'tutorMore', 'familyMore', 'dayTools']);
  const FIRST_ARG_ONLY = new Set(['openParentLink', 'openTutorInvite']); // تاني باراميتر بيعمل لينك جديد — مانعيدوش
  const NO_PANEL = new Set(['openGlobalSearch']);
  const loadId = Math.random().toString(36).slice(2, 7);
  let seq = 0, ready = false, ops = [], cur = null, lastOp = null, depth = 0, sheetMark = false;
  let restoring = null, pendingClose = null, shown = null, barClick = 0, dayGuard = null, pill = null, userMoved = 0, silentPop = 0;
  const mem = {};

  const trimArgs = a => { a = Array.prototype.slice.call(a); while (a.length && a[a.length - 1] === undefined) a.pop(); return a; };
  const safeStr = v => { try { return JSON.stringify(v); } catch (e) { return '\u0000' + Math.random(); } };
  const sameOp = (a, b) => !!(a && b && a.n && a.n === b.n && a.args.length === b.args.length &&
    a.args.every((x, i) => x === b.args[i] || (x && typeof x === 'object' && safeStr(x) === safeStr(b.args[i]))));
  const plain = v => v == null || ['string', 'number', 'boolean'].includes(typeof v) ||
    (Array.isArray(v) ? v.every(plain) : (typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype && Object.values(v).every(plain)));
  const serial = list => list.filter(o => o.n && !o.sheet && !o.form && o.args.every(plain))
    .map(o => ({ n: o.n, args: JSON.parse(JSON.stringify(o.args)), title: o.title || '' }));

  function wrap(name) {
    const orig = window[name];
    if (typeof orig !== 'function' || orig._nav) return;
    const w = function () {
      let rec = null;
      if (depth === 0) {
        rec = { n: name, args: trimArgs(arguments), t: Date.now(), used: false, sheet: SHEETS.has(name), restore: !!(restoring && restoring.n === name) };
        lastOp = rec;
      }
      depth++;
      const prevMark = sheetMark; if (name === 'actionSheet') sheetMark = true;
      let res;
      try { res = orig.apply(this, arguments); } finally { depth--; sheetMark = prevMark; }
      if (rec) {
        const stale = () => {
          if (rec.restore && !rec.used && restoring && restoring.n === name) restoring = null;
          if (lastOp === rec && !rec.used) rec.used = true;
        };
        if (res && typeof res.then === 'function') res.then(() => setTimeout(stale, 0), () => setTimeout(stale, 0));
        else stale();
      }
      return res;
    };
    w._nav = 1;
    window[name] = w;
  }

  function snapshot() {
    const st = S(), fs = $('family-search'), ts = $('tutor-search');
    let sfq = ''; try { if (typeof SF !== 'undefined') sfq = SF.q || ''; } catch (e) {}
    return {
      tab: getTab(), scroll: window.scrollY,
      q: { fam: fs ? fs.value : '', tut: ts ? ts.value : '', finF: st.finQ_families || '', finT: st.finQ_tutors || '', lead: st.leadQ || '', sf: sfq },
      day: dayGuard ? dayGuard.day : st.day, dayMode: dayGuard ? dayGuard.mode : st.dayMode,
      famView: st.famView || 'fams', finTab: st.finTab, repView: st.repView,
      ops: ops.slice(), pill,
    };
  }
  function saveCur(over) { if (cur) mem[cur.nav] = Object.assign(snapshot(), over || {}); }
  function pushEntry(extra) {
    const prevOps = cur && mem[cur.nav] ? mem[cur.nav].ops.length : 0;
    const p = (cur ? cur.pos : 0) + 1;
    const st = { nav: loadId + '-' + (++seq), pos: p, base: ops.length ? (prevOps && cur ? cur.base : (cur ? cur.pos : 0)) : p, tab: getTab(), ops: serial(ops) };
    try { history.pushState(st, ''); } catch (e) { return; }
    cur = st; mem[st.nav] = Object.assign(snapshot(), extra || {});
  }
  function replaceEntry() {
    if (!cur) return;
    const st = Object.assign({}, cur, { tab: getTab(), ops: serial(ops) });
    try { history.replaceState(st, ''); } catch (e) {}
    cur = st; mem[st.nav] = snapshot();
  }

  // نحفظ شكل النافذة الحالية عشان نرجعلها بسرعة
  function captureTop() {
    const top = ops[ops.length - 1], body = $('modal-body'), box = document.querySelector('#modal .modal-box');
    if (!top || !body) return;
    top.title = ($('modal-title') || {}).textContent || top.title || '';
    top.html = body.innerHTML;
    top.vals = [...body.querySelectorAll('input,select,textarea')].map(el => (el.type === 'checkbox' || el.type === 'radio') ? el.checked : el.value);
    top.fs = window._formSubmit; top.acts = window._acts;
    top.mscroll = box ? box.scrollTop : 0;
  }
  function putVals(top, fire) {
    const body = $('modal-body'); if (!body || !top.vals) return;
    const els = [...body.querySelectorAll('input,select,textarea')];
    if (els.length !== top.vals.length) return;
    els.forEach((el, i) => {
      const v = top.vals[i];
      if (el.type === 'checkbox' || el.type === 'radio') el.checked = !!v;
      else if (el.type !== 'file' && el.value !== v) { el.value = v; if (fire && el.tagName === 'INPUT') el.dispatchEvent(new Event('input', { bubbles: true })); }
    });
  }
  function putMScroll(top) {
    const box = document.querySelector('#modal .modal-box'); if (!box || !top.mscroll) return;
    [0, 80, 300].forEach(ms => setTimeout(() => { if (ops[ops.length - 1] === top) box.scrollTop = top.mscroll; }, ms));
  }

  function chrome() {
    const m = modalEl(); if (!m) return;
    const top = ops[ops.length - 1];
    m.classList.toggle('is-sheet', !!(top && top.sheet));
    m.classList.toggle('as-panel', !!(top && !top.sheet && !NO_PANEL.has(top.n)));
    const b = $('modal-back');
    if (b) {
      const par = ops.length > 1 ? ops[ops.length - 2] : null;
      b.classList.toggle('hidden', !par);
      if (par) { const t = String(par.title || 'رجوع').trim(); b.querySelector('span').textContent = t.length > 26 ? t.slice(0, 25) + '…' : t; b.title = 'رجوع لـ ' + t; }
    }
  }

  function showPill(label) {
    pill = label || null;
    let el = $('nav-back');
    if (!pill) { if (el) el.classList.add('hidden'); return; }
    if (!el) {
      el = document.createElement('div'); el.id = 'nav-back'; el.className = 'nav-back';
      el.innerHTML = `<button type="button" class="nb-go"></button><button type="button" class="nb-x" title="إخفاء" aria-label="إخفاء">✕</button>`;
      el.querySelector('.nb-go').addEventListener('click', () => history.back());
      el.querySelector('.nb-x').addEventListener('click', () => { showPill(null); if (cur && mem[cur.nav]) mem[cur.nav].pill = null; });
      document.body.appendChild(el);
    }
    el.querySelector('.nb-go').textContent = '→ رجوع لـ' + pill;
    el.classList.remove('hidden');
  }

  function restoreScroll(y) {
    const t0 = Date.now();
    [0, 60, 200, 450, 900, 1500].forEach(ms => setTimeout(() => {
      if (userMoved > t0) return;
      if (Math.abs(window.scrollY - y) > 2) window.scrollTo(0, y);
    }, ms));
  }
  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(ev => window.addEventListener(ev, () => { userMoved = Date.now(); }, { passive: true, capture: true }));

  // نفتح أعلى نافذة في المكدّس تاني (من الصورة المحفوظة فوراً، وبعدين نجيب أحدث بيانات)
  function reopenTop() {
    const top = ops[ops.length - 1]; if (!top) return;
    chrome();
    if (shown === top && modalOpen()) return;
    top.restoredAt = Date.now();
    if (top.html != null) {
      $('modal-title').textContent = top.title || '';
      $('modal-body').innerHTML = top.html;
      modalEl().classList.remove('hidden'); document.body.style.overflow = 'hidden';
      putVals(top, false);
      if (top.form) window._formSubmit = top.fs;
      if (top.acts) window._acts = top.acts;
      shown = top; putMScroll(top);
    }
    if (top.n && !top.form && !top.sheet && typeof window[top.n] === 'function') {
      restoring = top;
      const args = FIRST_ARG_ONLY.has(top.n) ? top.args.slice(0, 1) : top.args;
      try { window[top.n].apply(window, args); } catch (e) { restoring = null; }
      setTimeout(() => { if (restoring === top) { restoring = null; if (top.html == null && shown !== top) { origClose(); ops = []; chrome(); replaceEntry(); } } }, 3000);
    } else if (top.html == null) { origClose(); ops = []; chrome(); replaceEntry(); }
  }

  function restoreEntry(st) {
    if (pendingClose) { clearTimeout(pendingClose.timer); pendingClose = null; }
    const snap = mem[st.nav] || { tab: st.tab, ops: (st.ops || []).map(o => ({ n: o.n, args: o.args || [], title: o.title })), pill: null };
    mem[st.nav] = snap; cur = st;
    const stt = S();
    if (snap.tab && snap.tab !== getTab()) origSwitch(snap.tab);
    if (snap.tab === 'daily' && snap.day && (snap.day !== stt.day || snap.dayMode !== stt.dayMode)) {
      try {
        if (snap.dayMode && snap.dayMode !== stt.dayMode) { stt.day = snap.day; setDayMode(snap.dayMode); }
        else setDay(snap.day);
      } catch (e) {}
    }
    if (snap.tab === 'families' && snap.famView && snap.famView !== (stt.famView || 'fams')) { try { setFamView(snap.famView); } catch (e) {} }
    if (snap.tab === 'fin' && snap.finTab && snap.finTab !== stt.finTab) { stt.finTab = snap.finTab; try { if (stt.fin) renderFinance(); } catch (e) {} }
    if (snap.tab === 'reports' && snap.repView && snap.repView !== stt.repView) { stt.repView = snap.repView; try { loadReports(); } catch (e) {} }
    if (snap.q) {
      const fs = $('family-search'), ts = $('tutor-search');
      if (fs && fs.value !== snap.q.fam) { fs.value = snap.q.fam; try { renderFamilies(); } catch (e) {} }
      if (ts && ts.value !== snap.q.tut) { ts.value = snap.q.tut; try { renderTutors(); } catch (e) {} }
      let finCh = false;
      if ((stt.finQ_families || '') !== snap.q.finF) { stt.finQ_families = snap.q.finF; finCh = true; }
      if ((stt.finQ_tutors || '') !== snap.q.finT) { stt.finQ_tutors = snap.q.finT; finCh = true; }
      if (finCh && getTab() === 'fin') { try { if (stt.fin) renderFinance(); } catch (e) {} }
      if ((stt.leadQ || '') !== snap.q.lead) { stt.leadQ = snap.q.lead; try { if (stt.leads) renderLeads(); } catch (e) {} }
      try { if (typeof SF !== 'undefined' && (SF.q || '') !== snap.q.sf) { SF.q = snap.q.sf; const i = $('sf-q'); if (i) i.value = SF.q; if (typeof renderStudents === 'function') renderStudents(); } } catch (e) {}
    }
    if (typeof snap.scroll === 'number') restoreScroll(snap.scroll);
    ops = (snap.ops || []).slice();
    if (!ops.length) { origClose(); shown = null; chrome(); }
    else reopenTop();
    showPill(snap.pill);
    setTimeout(measure, 50);
  }

  /* ---------- الدوال الأصلية + النسخ الجديدة ---------- */
  const origOpen = window.openModal, origClose = window.closeModal, origSwitch = window.switchTab;

  window.openModal = function (title, html) {
    if (!ready || !inApp()) {
      const m = modalEl(); if (m) m.classList.remove('as-panel', 'is-sheet');
      return origOpen.apply(this, arguments);
    }
    let op = (lastOp && !lastOp.used && Date.now() - lastOp.t < 8000) ? lastOp : { n: null, args: [], t: Date.now() };
    if (op === lastOp) lastOp.used = true;
    if (sheetMark) op.sheet = true;
    const top = ops[ops.length - 1];
    const pc = pendingClose; if (pc) { clearTimeout(pc.timer); pendingClose = null; }
    const par = ops.length > 1 ? ops[ops.length - 2] : null;
    let mode;
    if (op.restore && top && top.n === op.n) mode = 'restore';
    else if (!top) mode = 'push';
    else if (sameOp(top, op) || (!op.n && !top.n && title === top.title)) mode = 'same';
    else if (par && sameOp(par, op)) mode = 'parent';   // الكود رجّع للنافذة اللي قبلها بنفسه
    else if (pc && (top.sheet || top.form)) mode = 'replace';
    else mode = 'push';

    if (mode === 'push' && top) captureTop();
    if (mode === 'push') saveCur();

    const res = origOpen.apply(this, arguments);
    const isForm = !!document.querySelector('#modal-body #modal-form');

    if (mode === 'restore') {
      restoring = null;
      top.title = title; top.form = isForm; shown = top;
      if (top.vals) setTimeout(() => putVals(top, true), 0);
      putMScroll(top);
    } else if (mode === 'parent') {
      ops.pop(); par.title = title; par.form = isForm; par.html = null; shown = par;
      if (cur && cur.pos > cur.base) { silentPop++; history.back(); } else replaceEntry();
    } else if (mode === 'same') {
      top.title = title; top.form = isForm; top.html = null; shown = top;
      replaceEntry();
    } else {
      op.title = title; op.form = isForm; op.html = null;
      if (mode === 'replace') { ops[ops.length - 1] = op; shown = op; replaceEntry(); }
      else { ops.push(op); shown = op; pushEntry({ pill }); }
    }
    chrome();
    return res;
  };

  // closeModal(true) = المستخدم قفل (✕ / بره النافذة / Esc) → نقفل الكل
  // closeModal() من الكود (اتحفظ/اتنسخ/اتحذف…) → نرجع للنافذة اللي قبلها لو فيه
  window.closeModal = function (user) {
    if (!ready || !inApp() || !ops.length) return origClose.apply(this, arguments);
    if (user === true) {
      if (pendingClose) { clearTimeout(pendingClose.timer); pendingClose = null; }
      origClose(); shown = null;
      const k = cur ? cur.pos - cur.base : 0;
      if (k > 0) { ops = []; chrome(); history.go(-k); }
      else { ops = []; chrome(); replaceEntry(); }
      return;
    }
    origClose(); shown = null;
    if (pendingClose) clearTimeout(pendingClose.timer);
    const snap = snapshot();
    pendingClose = { top: ops[ops.length - 1], snap, timer: setTimeout(finishClose, 90) };
  };
  function finishClose() {
    pendingClose = null;
    if (!ops.length || modalOpen()) return;
    if (cur && cur.pos > cur.base) history.back();
    else { ops = []; chrome(); replaceEntry(); }
  }

  window.switchTab = function (t) {
    if (!ready || !inApp()) return origSwitch.apply(this, arguments);
    const fromBar = barClick && Date.now() - barClick < 600; barClick = 0;
    const pc = pendingClose;
    if (fromBar) {
      if (pc) { clearTimeout(pc.timer); pendingClose = null; }
      if (ops.length) { if (modalOpen()) captureTop(); origClose(); shown = null; }
      saveCur(pc ? { ops: pc.snap.ops, scroll: pc.snap.scroll } : null);
      const cleared = clearSearches();
      ops = [];
      const r = origSwitch.apply(this, arguments);
      rerenderCleared(cleared);
      showPill(null); chrome();
      pushEntry({ pill: null });
      setTimeout(measure, 30);
      return r;
    }
    const fromModal = !!pc || (ops.length && modalOpen());
    if (!fromModal && t === getTab()) return origSwitch.apply(this, arguments);
    let label, base;
    if (pc) {
      clearTimeout(pc.timer); pendingClose = null;
      label = (pc.top && pc.top.title) || TAB_NAMES[getTab()] || 'الصفحة اللي فاتت';
      base = pc.snap; // شكل الصفحة قبل ما الكود يغيّر اليوم/الفلتر
    } else if (fromModal) {
      captureTop(); const top = ops[ops.length - 1];
      label = (top && top.title) || TAB_NAMES[getTab()];
      base = snapshot(); origClose(); shown = null;
    } else {
      label = TAB_NAMES[getTab()] || 'الصفحة اللي فاتت';
      base = snapshot();
    }
    if (cur) mem[cur.nav] = base;
    ops = [];
    const r = origSwitch.apply(this, arguments);
    chrome();
    showPill(label);
    pushEntry({ pill: label });
    setTimeout(measure, 30);
    return r;
  };

  // نفتكر اليوم قبل ما الكود يغيّره في نفس الضغطة (عشان الرجوع يرجّع نفس اليوم)
  ['setDay', 'setDayMode'].forEach(n => {
    const o = window[n]; if (typeof o !== 'function') return;
    window[n] = function () {
      if (!dayGuard) { const st = S(); dayGuard = { day: st.day, mode: st.dayMode }; setTimeout(() => { dayGuard = null; }, 0); }
      return o.apply(this, arguments);
    };
  });

  // بعد ما البيانات تتحدّث (بعد حفظ) النافذة اللي رجعنالها تتحدّث هي كمان
  if (typeof window.refreshAll === 'function') {
    const oRefresh = window.refreshAll;
    window.refreshAll = async function () {
      const r = await oRefresh.apply(this, arguments);
      try {
        const top = ops[ops.length - 1];
        const ae = document.activeElement;
        if (ready && inApp() && top && top.n && !top.form && !top.sheet && modalOpen() && shown === top &&
          top.restoredAt && Date.now() - top.restoredAt < 10000 && !(ae && ae.closest && ae.closest('#modal') && /INPUT|TEXTAREA|SELECT/.test(ae.tagName))) {
          top.restoredAt = 0; captureTop(); restoring = top;
          window[top.n].apply(window, FIRST_ARG_ONLY.has(top.n) ? top.args.slice(0, 1) : top.args);
        }
      } catch (e) {}
      return r;
    };
  }

  window.addEventListener('popstate', e => {
    const st = e.state;
    if (!ready || !inApp() || !st || st.nav == null) return;
    if (silentPop > 0) {   // رجعنا خطوة في السجل والنافذة معروضة صح أصلاً
      silentPop--; cur = st;
      mem[st.nav] = Object.assign(mem[st.nav] || {}, snapshot());
      return;
    }
    restoreEntry(st);
  });

  function init() {
    try { history.scrollRestoration = 'manual'; } catch (e) {}
    ops = []; shown = null; pendingClose = null; showPill(null);
    const hs = history.state;
    const p = hs && typeof hs.pos === 'number' ? hs.pos : 0;
    cur = { nav: loadId + '-' + (++seq), pos: p, base: p, tab: getTab(), ops: [] };
    try { history.replaceState(cur, ''); } catch (e) {}
    mem[cur.nav] = snapshot();
    ready = true; chrome(); measure();
  }

  // نلف كل دوال الفتح (open…) + قوايم "⋯ المزيد"
  Object.keys(window).forEach(k => { if (/^open[A-Z]/.test(k) && k !== 'openModal') { try { wrap(k); } catch (e) {} } });
  SHEETS.forEach(wrap);

  const tabsEl = $('tabs');
  if (tabsEl) tabsEl.addEventListener('click', () => { barClick = Date.now(); }, true);

  if (typeof window.enterApp === 'function') {
    const oEnter = window.enterApp;
    window.enterApp = async function () {
      ready = false;
      try { return await oEnter.apply(this, arguments); }
      finally { init(); }
    };
  }
  // لو اللوحة اتفتحت قبل ما الملف ده يتحمّل
  if (inApp()) init();
  measure();
})();

// u167: إخفاء الأزرار العايمة وانت نازل بالسكرول (موبايل) — ترجع مع أي طلعة لفوق أو لما توقف تحت خالص
(function () {
  let lastY = window.scrollY, t;
  window.addEventListener('scroll', () => {
    const y = window.scrollY, d = y - lastY;
    if (Math.abs(d) < 8) return;
    const atBottom = window.innerHeight + y >= document.documentElement.scrollHeight - 40;
    document.body.classList.toggle('scroll-down', d > 0 && y > 140 && !atBottom);
    lastY = y;
    clearTimeout(t); t = setTimeout(() => document.body.classList.remove('scroll-down'), 1800);
  }, { passive: true });
})();
