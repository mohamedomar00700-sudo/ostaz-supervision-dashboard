/* ============================================================
   بوابة المعلمات — جدولي وطلابي وحسابي
   (بيانات المعلمة بس، من غير أي بيانات أو أرقام للأسر)
   ============================================================ */
const T_URL_TAB = new URLSearchParams(location.search).get('t'); // ?t=avail من إشعار الخاصية الجديدة
const T = { me: null, tab: 'today', sessions: [], week: [], students: [], payouts: [], month: 0, monthRows: [] };

/* ===== صيغة الكلام: البوابة مكتوبة بصيغة المؤنث، ولو المعلم راجل بنحوّل الكلمات دي لصيغة المذكر ===== */
const T_MASC = [['صحّحيه', 'صحّحه'], ['صحّحي', 'صحّح'], ['بصّي', 'بُص'], ['اكتبيله', 'اكتبله'], ['اسمعيه', 'اسمعه'], ['راجعيها', 'راجعها'], ['راجعيه', 'راجعه'], ['اعتمديه', 'اعتمده'], ['شيلي', 'شيل'], ['بعتيه', 'بعته'], ['كتبتيه', 'كتبته'], ['كمّلي', 'كمّل'], ['سجلتيها', 'سجلتها'], ['شيليها', 'شيلها'], ['تشيلي', 'تشيل'], ['بتسجلي', 'بتسجل'], ['ماتنسيش', 'ماتنساش'], ['بتأكدي', 'بتأكد'], ['حدّثي', 'حدّث'], ['مش محتاجة', 'مش محتاج'], ['مشغولة فيه', 'مشغول فيه'], ['عايزة', 'عايز'], ['معاكي', 'معاك'], ['عليكي', 'عليك'], ['ليكي', 'ليك'], ['بيكي', 'بيك'], ['انتي', 'انت'], ['إنتي', 'إنت'],
  ['اكتبيه', 'اكتبه'], ['واكتبي', 'واكتب'], ['اكتبي', 'اكتب'], ['تكتبي', 'تكتب'], ['بتكتبيها', 'بتكتبها'], ['اختاري', 'اختار'], ['وسجّلي', 'وسجّل'], ['سجّليها', 'سجّلها'], ['سجّلي', 'سجّل'], ['ماسجلتيش', 'ماسجلتش'],
  ['وابعتيه', 'وابعته'], ['ابعتيه', 'ابعته'], ['تبعتيه', 'تبعته'], ['ابعتي', 'ابعت'], ['انسخيه', 'انسخه'], ['انسخي', 'انسخ'], ['فعّليها', 'فعّلها'], ['فعّلي', 'فعّل'], ['تبلّغي', 'تبلّغ'], ['بلّغي', 'بلّغ'],
  ['ودوسي', 'ودوس'], ['دوسي', 'دوس'], ['وتقدري', 'وتقدر'], ['تقدري', 'تقدر'], ['وافتحي', 'وافتح'], ['افتحي', 'افتح'], ['أكدتي', 'أكدت'], ['أكّدي', 'أكّد'], ['أكدي', 'أكد'], ['ضيفي', 'ضيف'], ['اطلبي', 'اطلب'], ['طلبتي', 'طلبت'],
  ['ردّي', 'ردّ'], ['تسحبي', 'تسحب'], ['اسحبي', 'اسحب'], ['الصقيه', 'الصقه'], ['تشيليها', 'تشيلها'], ['شيلي', 'شيل'], ['علّميه', 'علّمه'], ['تعلّمي', 'تعلّم'], ['علّمي', 'علّم'], ['تاخدي', 'تاخد'], ['عملتي', 'عملت'],
  ['تواصلي', 'تواصل'], ['حطي', 'حط'], ['جرّبي', 'جرّب'], ['جربي', 'جرب'], ['وحدّثي', 'وحدّث'], ['فكّرتي', 'فكّرت'], ['فكّري', 'فكّر'], ['بدأتي', 'بدأت'], ['راجعيهم', 'راجعهم'], ['كلّمي', 'كلّم'], ['متنسيش', 'متنساش'],
  ['حاولي', 'حاول'], ['كملي', 'كمّل'], ['تعدّلي', 'تعدّل'], ['عدّلي', 'عدّل'], ['اضغطي', 'اضغط'], ['حرّكي', 'حرّك'], ['تمسحي', 'تمسح'], ['شفتي', 'شفت'], ['خلصتي', 'خلصت'], ['حضرتي', 'حضرت'], ['اكتبيهم', 'اكتبهم'],
  ['بوابة المعلمات', 'بوابة المعلمين'], ['احتجتي', 'احتجت'], ['اسألي', 'اسأل'], ['بتعمليها', 'بتعملها'], ['تجرّبي', 'تجرّب'], ['جرّبي', 'جرّب'], ['تحبي', 'تحب'], ['تخرجي', 'تخرج'], ['تراجعي', 'تراجع'],
  ['تسجّلي', 'تسجّل'], ['تكلميهم', 'تكلمهم'], ['تنسخيه', 'تنسخه'], ['تنسخيها', 'تنسخها'], ['جاوبي', 'جاوب'], ['راجعيها', 'راجعها'], ['راجعي', 'راجع'], ['سيبيه', 'سيبه'], ['عرفتي', 'عرفت'],
  ['فعّليه', 'فعّله'], ['وابعتيها', 'وابعتها'], ['ابعتيها', 'ابعتها'], ['وتنفّذيه', 'وتنفّذه'], ['تنفّذي', 'تنفّذ'], ['نفّذي', 'نفّذ'], ['الزقي', 'الزق'], ['تعمليها', 'تعملها'], ['تعملي', 'تعمل'], ['عملتيها', 'عملتها'],
  ['لاقيتي', 'لاقيت'], ['تلاقي', 'تلاقي'], ['خلّي', 'خلّي'], ['قوليلي', 'قولّي'], ['قولي', 'قول'], ['استني', 'استنى'], ['متقلقيش', 'متقلقش'], ['ارجعي', 'ارجع'], ['اسمعي', 'اسمع'], ['اتكلمي', 'اتكلم'], ['بعتي', 'بعت'], ['ثبّتي', 'ثبّت'], ['انزلي', 'انزل'], ['وريني', 'وريني']];
T_MASC.push(['سجّليه', 'سجّله'], ['ارفعي', 'ارفع'], ['محتاجاه', 'محتاجه'], ['لاقياه', 'لاقيه'], ['غيّريها', 'غيّرها'], ['اتأكدي', 'اتأكد'], ['ماصحّحتيهوش', 'ماصحّحتهوش'], ['وصحّحتيه', 'وصحّحته'], ['وطلبتي', 'وطلبت'],
  ['سيبي', 'سيب'], ['وهتشوفي', 'وهتشوف'], ['بتشتغلي', 'بتشتغل'], ['هتلاقي', 'هتلاقي'], ['اقفلي', 'اقفل'], ['واختاري', 'واختار'], ['قوليلنا', 'قولّنا'], ['ترجعيله', 'ترجعله'], ['تفكّري', 'تفكّر']); // كلمات كانت ناقصة من القايمة
const T_MASC_RE = new RegExp(`(^|[^\u0600-\u06FF])(${T_MASC.map(x => x[0]).sort((a, b) => b.length - a.length).join('|')})(?=$|[^\u0600-\u06FF])`, 'g');
const T_MASC_MAP = Object.fromEntries(T_MASC);
// مين اللي بيستخدم دلوقتي: معلم في البوابة، ولا مشرف (للمساعد صقّور والجولة بس)
const tPortalOn = () => !!document.getElementById('view-tutor') && !document.getElementById('view-tutor').classList.contains('hidden');
const tIsMale = () => tPortalOn() ? T.me?.gender === 'm' : (typeof currentSupervisor !== 'undefined' && currentSupervisor?.gender === 'm');
const tG = str => (tIsMale() && typeof str === 'string') ? str.replace(T_MASC_RE, (m, pre, w) => pre + (T_MASC_MAP[w] || w)) : str;
function tGNode(root) { // بيعدّل النصوص في مكانها (من غير ما يعيد بناء العناصر) عشان مايبوظش أي حاجة مربوطة بيها
  if (!root) return;
  if (root.nodeType === 3) { const g = tG(root.nodeValue); if (g !== root.nodeValue) root.nodeValue = g; return; }
  if (root.nodeType !== 1) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { if (n.parentElement && /^(TEXTAREA|SCRIPT|STYLE)$/.test(n.parentElement.tagName)) continue; const g = tG(n.nodeValue); if (g !== n.nodeValue) n.nodeValue = g; }
  root.querySelectorAll && [root, ...root.querySelectorAll('[placeholder],[title]')].forEach(el => ['placeholder', 'title'].forEach(at => { const v = el.getAttribute && el.getAttribute(at); if (v) { const g = tG(v); if (g !== v) el.setAttribute(at, g); } }));
}
// صيغة المعلم على الجهاز ده — الـ service worker بيقراها ويحوّل الإشعارات للمذكر لو المعلم راجل
function tSaveDeviceGender(g) { try { caches.open('ostaz-meta').then(c => c.put('/__tutor_gender', new Response(g))).catch(() => {}); } catch (e) {} }
function tGenderHooks() { // البوابة كلها (+ النوافذ والرسايل)، وفي لوحة الإشراف: صقّور والجولة بس
  if (window._tgHooked) return; window._tgHooked = true;
  const st = window.showToast, cf = window.confirm.bind(window);
  if (st) window.showToast = (m, ...r) => st(tPortalOn() ? tG(m) : m, ...r);
  window.confirm = m => cf(tPortalOn() ? tG(m) : m);
  const sqNode = n => n.nodeType === 1 ? (n.closest && n.closest('[class*="sq-"]')) || (n.querySelector && n.querySelector('[class*="sq-"]')) : n.parentElement && n.parentElement.closest('[class*="sq-"]');
  const ob = new MutationObserver(muts => { if (!tIsMale()) return; const portal = tPortalOn();
    muts.forEach(m => m.addedNodes.forEach(n => { if (portal) return tGNode(n); const el = sqNode(n); if (el) tGNode(n.nodeType === 1 && n.closest && n.closest('[class*="sq-"]') ? n : el); })); });
  ob.observe(document.body, { childList: true, subtree: true });
}
async function enterTutor(me) {
  T.me = me; tGenderHooks(); tSaveDeviceGender(me.gender === 'm' ? 'm' : 'f');
  if (location.search || location.hash) history.replaceState(null, '', location.pathname);
  ['auth', 'pending', 'app'].forEach(v => document.getElementById('view-' + v).classList.add('hidden'));
  document.getElementById('view-tutor').classList.remove('hidden');
  document.getElementById('tutor-name').textContent = me.name;
  await registerSW();
  if (['avail', 'students', 'money', 'today'].includes(T_URL_TAB) && !T._urlTabDone) { T._urlTabDone = true; T.tab = T_URL_TAB; document.querySelectorAll('#tutor-tabs .tab').forEach(b => b.classList.toggle('active', b.dataset.tab === T_URL_TAB)); }
  await tutorRefresh();
  tutorAlertIcon();
  if (!window._ttick) window._ttick = setInterval(() => { if (!document.hidden && T.tab === 'today') tutorRender(); }, 60000);
  // تحديث تلقائي: المعلمة مش محتاجة تقفل التطبيق وتفتحه — الحصص اللي الإشراف بيسجلها بتظهر لوحدها
  // (كل دقيقة والتطبيق مفتوح، وأول ما ترجعله أو النت يرجع) — ومن غير ما يقاطعها لو فاتحة نافذة أو بتكتب
  const tAutoRefresh = (force) => {
    if (!T.me || document.hidden) return;
    if (!document.getElementById('modal').classList.contains('hidden')) return;
    const ae = document.activeElement; if (ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName)) return;
    if (!force && Date.now() - (T._lastRefresh || 0) < 20000) return;
    T._lastRefresh = Date.now(); tutorRefresh().catch(() => {});
  };
  if (!window._tauto) {
    window._tauto = setInterval(() => tAutoRefresh(false), 60000);
    document.addEventListener('visibilitychange', () => tAutoRefresh(true));
    window.addEventListener('focus', () => tAutoRefresh(false));
    window.addEventListener('pageshow', () => tAutoRefresh(true));
    window.addEventListener('online', () => tAutoRefresh(true));
  }
  T._lastRefresh = Date.now();
  let asked = false; try { asked = localStorage.getItem('ostaz_tpush_asked') === '1'; } catch (e) {}
  if (!asked && !(await currentPushSub().catch(() => null))) { try { localStorage.setItem('ostaz_tpush_asked', '1'); } catch (e) {} tutorAlertsPanel(); }
}
const tMonthRange = k => { const n = new Date(); return { from: new Date(n.getFullYear(), n.getMonth() + k, 1), to: new Date(n.getFullYear(), n.getMonth() + k + 1, 1) }; };
/* ----- معاينة البوابة من حساب الإشراف (نفس اللي المعلمة بتشوفه) ----- */
function tutorPreview(tid) {
  const t = byId(state.tutors, tid); if (!t) return;
  closeModal();
  T.preview = tid; T.tab = 'today'; T.month = 0;
  T.me = { id: t.id, name: t.name, gender: t.gender, joined: t.portal_joined_at, rate: t.default_rate_egp, pay: (p => p ? `${PAY_T[p.t]?.l}: ${p.v}${p.name ? ' · اسم الحساب: ' + p.name : ''}` : t.bank_account || t.vodafone_cash)(typeof tPayPref === 'function' ? tPayPref(t) : null) }; tGenderHooks();
  document.getElementById('view-app').classList.add('hidden');
  document.getElementById('view-tutor').classList.remove('hidden');
  document.getElementById('tutor-name').textContent = t.name;
  document.getElementById('tutor-preview-bar').classList.remove('hidden');
  document.querySelectorAll('#tutor-tabs .tab').forEach(b => b.classList.toggle('active', b.dataset.tab === 'today'));
  window.scrollTo(0, 0);
  tutorRefresh();
}
function tutorPreviewExit() {
  T.preview = null; T.me = null;
  document.getElementById('tutor-preview-bar').classList.add('hidden');
  document.getElementById('view-tutor').classList.add('hidden');
  document.getElementById('view-app').classList.remove('hidden');
  switchTab('tutors');
}
async function tutorPreviewRows(from, to) { // نفس شكل tutor_sessions بس من صلاحيات المشرف
  const rows = await q(sb.from('sessions').select('*').eq('tutor_id', T.preview).gte('scheduled_at', from.toISOString()).lt('scheduled_at', to.toISOString()).order('scheduled_at'));
  return rows.map(s => { const st = byId(state.students, s.student_id) || {};
    const pl = state.plans.find(p => p.student_id === s.student_id && p.tutor_id === s.tutor_id && p.meeting_link);
    const fam = s.family_block ? byId(state.families, st.family_id) : null;
    return { ...s, student_name: st.name, grade: st.grade_level, en: typeof isEN === 'function' ? isEN(s.student_id, s.subject) : (!!st.curriculum && st.curriculum !== 'arabic'), meeting_link: s.meeting_link || pl?.meeting_link || null,
      ...(fam ? { family_label: famBlockLabel(fam), kids: state.students.filter(x => x.family_id === fam.id).map(x => ({ id: x.id, name: x.name })) } : {}) }; });
}
// حصص الأسرة: اسم "أولاد أم فلان" + الأولاد + مين حضر (من التقرير)
async function tAttachFamily(rows, from, to) {
  try {
    const [fb, fp] = await Promise.all([sb.rpc('tutor_family_blocks', { p_from: from.toISOString(), p_to: to.toISOString() }), sb.rpc('tutor_family_present', { p_from: from.toISOString(), p_to: to.toISOString() })]);
    const info = Object.fromEntries((fb.data || []).map(x => [x.session_id, x])), pres = Object.fromEntries((fp.data || []).map(x => [x.session_id, x.present_ids]));
    rows.forEach(r => { const i = info[r.id]; if (i) Object.assign(r, { family_block: true, family_label: i.family_label, kids: i.kids || [], present_ids: pres[r.id] || null }); });
  } catch (e) {}
  return rows;
}
// المعاينة: «طلابي» بنفس منطق tutor_students في السيرفر بالظبط
// (خطة مش مقفولة + حصة آخر 30 يوم أو جاية، أو خطة جديدة لسه مابدأتش) + طلاب من غير خطة ليهم حصة آخر 30 يوم
async function tPreviewStudents() {
  let rows = [];
  try { rows = await q(sb.from('sessions').select('student_id,subject,meeting_link,tutor_cost_egp,scheduled_at,status,kind').eq('tutor_id', T.preview)
      .gte('scheduled_at', new Date(Date.now() - 365 * 864e5).toISOString()).order('scheduled_at', { ascending: false }).limit(2000)); } catch (e) {}
  const live = rows.filter(r => !String(r.status).startsWith('cancelled')), cut = Date.now() - 30 * 864e5;
  const recent = new Set(live.filter(r => new Date(r.scheduled_at) > cut).map(r => r.student_id)), everDone = new Set(live.filter(r => r.status === 'done').map(r => r.student_id));
  const mine = state.plans.filter(p => p.tutor_id === T.preview);
  const out = mine.filter(p => !p.ended_at && (recent.has(p.student_id) || (new Date(p.created_at) > cut && !everDone.has(p.student_id)))).map(p => { const st = byId(state.students, p.student_id) || {};
    return { student_id: p.student_id, student_name: st.name, grade: st.grade_level, en: typeof isEN === 'function' ? isEN(p.student_id, p.subject) : (!!st.curriculum && st.curriculum !== 'arabic'), subject: p.subject, meeting_link: p.meeting_link, rate: p.tutor_rate_egp ?? byId(state.tutors, T.preview)?.default_rate_egp, weekly: p.weekly_sessions }; });
  const seen = new Set();
  live.filter(r => r.kind !== 'trial' && new Date(r.scheduled_at) > cut && !mine.some(p => p.student_id === r.student_id)).forEach(r => {
    const k = r.student_id + '|' + (r.subject || ''); if (seen.has(k)) return; seen.add(k);
    const st = byId(state.students, r.student_id) || {};
    out.push({ student_id: r.student_id, student_name: st.name, grade: st.grade_level, en: typeof isEN === 'function' ? isEN(r.student_id, r.subject) : false, subject: r.subject, meeting_link: r.meeting_link, rate: r.tutor_cost_egp, weekly: null });
  });
  return out;
}
// المعاينة: التمارين والواجبات اللي مستنية المعلم (بصلاحيات المشرف)
async function tPreviewPracticeHw() {
  try {
    const ps = await q(sb.from('practice_sets').select('*').eq('tutor_id', T.preview).neq('status', 'failed').gte('created_at', new Date(Date.now() - 30 * 864e5).toISOString()).order('created_at', { ascending: false }));
    let ans = []; try { if (ps.length) ans = await q(sb.from('practice_answers').select('set_id,student_id,qi,correct').in('set_id', ps.map(p => p.id))); } catch (e) {}
    T.practice = ps.map(p => { const by = {}; ans.filter(a => a.set_id === p.id).forEach(a => { const b = by[a.student_id] = by[a.student_id] || { n: 0, sc: 0 }; b.n++; if (a.correct) b.sc++; });
      return { ...p, students: (p.student_ids || []).map(id => byId(state.students, id)?.name).filter(Boolean).join(' و'), session_at: byId(allLoadedSessions(), p.session_id)?.scheduled_at || p.created_at,
        results: Object.entries(by).map(([sid, b]) => ({ name: byId(state.students, sid)?.name, score: b.sc, total: (p.questions || []).length, done: b.n })),
        qstats: Object.values(ans.filter(a => a.set_id === p.id).reduce((m, a) => { const z = m[a.qi] ||= { qi: a.qi, n: 0, wrong: 0 }; z.n++; if (!a.correct) z.wrong++; return m; }, {})) }; });
  } catch (e) { T.practice = []; }
  try {
    const hw = await q(sb.from('homework_submissions').select('*').eq('tutor_id', T.preview).in('status', ['submitted', 'ok', 'redo']).in('scan_status', ['clean', 'approved']).order('submitted_at', { ascending: false }).limit(30));
    const ss = hw.length ? await q(sb.from('sessions').select('id,subject,scheduled_at,group_key').in('id', hw.map(h => h.session_id))) : [];
    T.hw = hw.map(h => { const s = ss.find(x => x.id === h.session_id) || {}, st = byId(state.students, h.student_id) || {};
      const r = (T.reports || []).find(r => r.session_id === s.id || (s.group_key && r.group_key === s.group_key));
      return { ...h, student: st.name, gender: st.gender, subject: s.subject, scheduled_at: s.scheduled_at, homework: r?.homework || '' }; });
  } catch (e) { T.hw = []; }
}
async function tutorRefresh() {
  if (T.preview) {
    try {
      const now = new Date(); const from = new Date(now.getFullYear(), now.getMonth(), now.getDate()); const mr = tMonthRange(T.month);
      const [w, m, po, hs] = await Promise.all([tutorPreviewRows(new Date(from.getTime() - 7 * 864e5), new Date(from.getTime() + 8 * 864e5)), tutorPreviewRows(mr.from, mr.to),
        q(sb.from('tutor_payouts').select('*').eq('tutor_id', T.preview).eq('paid', true).order('paid_at', { ascending: false })),
        tutorPreviewRows(new Date(from.getTime() - 45 * 864e5), from).catch(() => [])]);
      T.week = w; T.monthRows = m; T.hist = hs;
      try { const rq = await q(sb.from('tutor_requests').select('*').eq('tutor_id', T.preview).order('created_at', { ascending: false }).limit(20));
        T.requests = rq.map(r => ({ ...r, student_name: byId(state.students, r.student_id)?.name || (r.kind === 'new_student' ? r.old_value : r.new_value), session_at: (w.concat(m).find(x => x.id === r.session_id) || {}).scheduled_at })); } catch (e) { T.requests = []; }
      T.payouts = po.map(p => ({ ...p, paid_at: p.paid_at || p.created_at }));
      try { const nowI = new Date().toISOString(); T.occ = await q(sb.from('occasions').select('*').eq('target', 'tutor').eq('tutor_id', T.preview).is('seen_at', null).lte('show_from', nowI).gte('show_until', nowI).order('created_at', { ascending: false }).limit(3)); } catch (e) { T.occ = []; }
      try { T.reports = await q(sb.from('session_reports').select('*').eq('tutor_id', T.preview).gte('created_at', new Date(Date.now() - 46 * 864e5).toISOString())); } catch (e) { T.reports = []; }
      T.students = (await tPreviewStudents())
        .sort((a, b) => (a.student_name || '').localeCompare(b.student_name || '', 'ar'));
      try { const ns = await q(sb.from('tutor_nudges').select('*').eq('tutor_id', T.preview).gte('created_at', new Date(Date.now() - 21 * 864e5).toISOString()).order('created_at', { ascending: false }).limit(20));
        T.nudges = ns.map(n => { const ss = w.concat(m).find(x => x.id === n.session_id), rq = (T.requests || []).find(x => x.id === n.request_id);
          return { ...n, session_at: ss?.scheduled_at, student_name: ss?.student_name || rq?.student_name, req_kind: rq?.kind, req_status: rq?.status, req_at: rq?.proposed_at || rq?.session_at, req_subject: rq && ['add_session', 'new_student'].includes(rq.kind) ? rq.new_value : null }; }); } catch (e) { T.nudges = []; }
      try { T.monthAcks = await q(sb.from('tutor_month_acks').select('*').eq('tutor_id', T.preview)); } catch (e) { T.monthAcks = []; }
      await tPreviewPracticeHw();
      await tAvailLoad();
      T._insStamp = Date.now();
      tutorRender();
    } catch (e) { showToast(dbError(e), true); }
    return;
  }
  try {
    const now = new Date(); const from = new Date(now.getFullYear(), now.getMonth(), now.getDate()); const to = new Date(from.getTime() + 8 * 864e5);
    const mr = tMonthRange(T.month);
    const rq = await sb.rpc('tutor_requests_mine'); T.requests = rq.data || [];
    try { const an = await sb.rpc('tutor_announcements'); T.ann = an.data || []; } catch (e) { T.ann = []; }
    try { const oc = await sb.rpc('tutor_occasions'); T.occ = oc.data || []; } catch (e) { T.occ = []; }
    const [a, b, c, d] = await Promise.all([
      sb.rpc('tutor_sessions', { p_from: new Date(from.getTime() - 7 * 864e5).toISOString(), p_to: to.toISOString() }),
      sb.rpc('tutor_students'), sb.rpc('tutor_payout_list'),
      sb.rpc('tutor_sessions', { p_from: mr.from.toISOString(), p_to: mr.to.toISOString() }),
    ]);
    for (const r of [a, b, c, d]) if (r.error) throw r.error;
    const enfix = r => { const en = / · EN$/.test(r.grade || ''); return { ...r, en, grade: (r.grade || '').replace(/ · EN$/, '') }; };
    T.week = a.data.map(enfix); T.students = b.data.map(enfix); T.payouts = c.data; T.monthRows = d.data.map(enfix);
    await Promise.all([tAttachFamily(T.week, new Date(from.getTime() - 7 * 864e5), to), tAttachFamily(T.monthRows, mr.from, mr.to)]);
    try { const rr = await sb.rpc('tutor_reports_mine_v2', { p_from: new Date(from.getTime() - 45 * 864e5).toISOString(), p_to: to.toISOString() }); T.reports = rr.data || []; } catch (e) { T.reports = []; }
    // 📂 ملف الطالب: حصص آخر 45 يوم (عشان آخر تقرير ومستوى كل طالب قبل حصته)
    try { const hs = await sb.rpc('tutor_sessions', { p_from: new Date(from.getTime() - 45 * 864e5).toISOString(), p_to: from.toISOString() }); T.hist = (hs.data || []).map(enfix); } catch (e) { T.hist = []; }
    try { const soonIds = T.week.filter(r => r.status === 'scheduled' && new Date(r.scheduled_at).getTime() > Date.now() - 3 * 3600e3).map(r => r.id);
      T.acks = new Set(soonIds.length ? (await q(sb.from('session_acks').select('session_id').eq('party', 'tutor').in('session_id', soonIds))).map(a => a.session_id) : []); } catch (e) { T.acks = new Set(); }
    try { const nn = await sb.rpc('tutor_nudges_mine'); T.nudges = nn.data || []; } catch (e) { T.nudges = []; }
    try { const ac = await sb.rpc('tutor_achievements'); T.ach = ac.data || null; } catch (e) { T.ach = null; }
    try { const th = await sb.rpc('tutor_thanks_list'); T.thanks = th.data || []; } catch (e) { T.thanks = []; }
    try { const pr = await sb.rpc('tutor_practice_mine'); T.practice = pr.data || []; } catch (e) { T.practice = []; }
    try { const hw = await sb.rpc('tutor_hw_mine'); T.hw = hw.data || []; } catch (e) { T.hw = []; }
    try { T.monthAcks = await q(sb.from('tutor_month_acks').select('*').eq('tutor_id', T.me.id)); } catch (e) { T.monthAcks = []; }
    await tAvailLoad();
    T._insStamp = Date.now();
    tutorRender();
    tutorReportPrompt();
    tutorBadge();
  } catch (e) { showToast(dbError(e), true); }
}
function tutorTab(t) { T.tab = t; document.querySelectorAll('#tutor-tabs .tab').forEach(b => b.classList.toggle('active', b.dataset.tab === t)); tutorRender(); }
async function tutorMonth(k) { T.month = k; await tutorRefresh(); }

// يدمج صفوف المجموعة في حصة واحدة
function tOcc(rows) {
  const out = [], idx = {};
  rows.forEach(r => { if (!r.group_key) return out.push({ ...r, names: [r.student_name] });
    if (idx[r.group_key]) { idx[r.group_key].names.push(r.student_name); idx[r.group_key].rows.push(r); return; }
    out.push(idx[r.group_key] = { ...r, names: [r.student_name], rows: [r] }); });
  return out;
}
const tMins = s => Number(s.actual_minutes || s.duration_minutes || 60);
const tCancelled = s => String(s.status).startsWith('cancelled');
const tTime = iso => fmtTime(iso, CAIRO_TZ);
const tDur = s => s.status === 'done' ? tMins(s) : Number(s.duration_minutes || 60); // اللي اتعمل فعلاً بعد التسجيل
const tEnd = s => new Date(new Date(s.scheduled_at).getTime() + tDur(s) * 60e3).toISOString();

const tAcked = s => (T.acks || new Set()).has(s.id) || (s.rows || []).some(r => (T.acks || new Set()).has(r.id));
async function tutorAck(id, silent) {
  try { const { error } = await sb.rpc('tutor_ack', { p_session: id }); if (error) throw error; (T.acks ||= new Set()).add(id); if (!silent) { showToast('تمام ✓'); tutorRender(); } }
  catch (e) { if (!silent) showToast(dbError(e), true); }
}
// ⏰ رنّة الحصة جوه البوابة لو المعلم/ة لسه ما أكّدش
function tRingItems() {
  return tOcc(T.week || []).filter(s => s.status === 'scheduled').map(s => ({
    id: s.id, at: s.scheduled_at, acked: tAcked(s),
    title: `حصة ${s.group_key ? (s.group_name || 'المجموعة') : s.family_block ? (s.kids || []).map(k => k.name).join(' و') : (s.student_name || '')}`,
    sub: `${s.subject || ''}${s.subject ? ' · ' : ''}${tTime(s.scheduled_at)}`,
    link: s.meeting_link ? linkHref(s.meeting_link) : null,
    ackLabel: tIsMale() ? '✅ تمام، داخل' : '✅ تمام، داخلة',
  }));
}
const tPresentNames = s => { const p = s.present_ids || tRepFor(s)?.present_ids; return p && p.length ? (s.kids || []).filter(k => p.includes(k.id)).map(k => k.name).join('، ') : ''; };
async function tutorSessionRemove(id) {
  if (!confirm('تشيلي الحصة دي من جدولك؟ (لو اتسجلت بالغلط)')) return;
  try { const { error } = await sb.rpc('tutor_session_remove', { p_id: id }); if (error) throw error; showToast('اتشالت ✓'); tutorRefresh(); }
  catch (e) { showToast(e.message || String(e), true); }
}
function tutorSessionCard(s, compact) {
  const start = new Date(s.scheduled_at).getTime(), end = start + tDur(s) * 60e3, now = Date.now();
  const live = !tCancelled(s) && s.status !== 'done' && now >= start - 10 * 60e3 && now <= end;
  const soon = !tCancelled(s) && s.status === 'scheduled' && start > now && start - now < 60 * 60e3;
  const badge = tCancelled(s) ? '<span class="badge b-cancel">اتلغت</span>' : s.status === 'done' ? '<span class="badge b-done">تمت ✓</span>'
    : now > end ? '<span class="badge b-pending">⏳ مستنية تأكيد الإشراف</span>'
    : live ? '<span class="badge b-now">دلوقتي</span>' : soon ? `<span class="badge b-pending">بعد ${Math.round((start - now) / 60e3)} د</span>` : '';
  const who = s.group_key ? `👥 ${esc(s.group_name || 'مجموعة')}: ${esc(s.names.join('، '))}`
    : s.family_block ? `👨‍👩‍👧 ${esc(s.family_label || 'حصة أسرة')}: ${esc((s.kids || []).map(k => k.name).join(' · '))}${s.status === 'done' && tPresentNames(s) ? ` <span class="sub small">(حضر: ${esc(tPresentNames(s))})</span>` : ''}`
    : `${esc(s.student_name)} <span class="sub small">${esc(s.grade || '')}</span>`;
  const kind = s.kind === 'trial' ? ' <span class="badge b-trial">🧪 تجريبية — طالب جديد</span>' : s.kind === 'revision' ? ' <span class="badge b-rev">مراجعة</span>' : '';
  return `<div class="card item session ${live ? 's-now' : ''}" style="${tCancelled(s) ? 'opacity:.55' : ''}">
    <div class="left"><div class="time">${timeHtml(tTime(s.scheduled_at))}</div><div class="sub small">حتى ${tTime(tEnd(s))}</div></div>
    <div><div class="item-head"><div class="item-title">${who}${kind}</div>${badge}</div>
      <div class="meta">${s.subject ? `<span>المادة: <b>${esc(s.subject)}</b>${s.en ? ' <span class="badge b-en">EN</span>' : ''}</span>` : ''}<span>المدة: <b>${durLabel(tDur(s))}</b>${tDur(s) !== Number(s.duration_minutes || 60) ? ` <span class="${tDur(s) > (s.duration_minutes || 60) ? 'pos' : 'neg'}">(بدل ${durLabel(s.duration_minutes || 60)})</span>` : ''}</span>${s.status === 'done' ? `<span>بتتحسب: <b>${fmtU(tDur(s) / 60)} حصة</b></span>` : ''}</div>
      ${tPendingFor(s) ? `<div class="cancel-info mt" style="background:var(--warn-soft);color:var(--warn)">⏳ طلب ${esc(T_REQ[tPendingFor(s).kind].l)} مستني رد الإشراف</div>` : ''}
      ${tRepLine(s)}
      ${s.self_added && !s.reviewed && !tCancelled(s) ? `<div class="sub small mt">📌 إنتي اللي سجلتيها — الإشراف هيراجعها${s.status === 'scheduled' && !T.preview ? ` · <a href="#" onclick="event.preventDefault(); tutorSessionRemove(${jsq(s.id)})">شيليها لو اتسجلت غلط</a>` : ''}</div>` : ''}
      ${!tCancelled(s) && s.status !== 'done' ? `<div class="actions">
        ${tRepBtn(s)}
        ${!s.group_key && !s.family_block && typeof tStudentFile === 'function' ? `<button class="btn btn-ghost sm" onclick="tStudentFile(${jsq(s.student_id)})">📂 الملف</button>` : ''}
        ${!tPendingFor(s) ? `<button class="btn btn-ghost sm" onclick="tutorRequest(${jsq(s.id)})">✏️ طلب تغيير</button>` : ''}
        ${!T.preview && start - now < 26 * 3600e3 && now < end ? (tAcked(s) ? '<span class="pos small">✓ أكدتي</span>' : `<button class="btn ${live || soon ? 'btn-brand' : 'btn-ghost'} sm" onclick="tutorAck(${jsq(s.id)})">✅ تمام، شفت</button>`) : ''}
        ${s.meeting_link ? `<a class="btn ${live || soon ? 'btn-brand' : 'btn-ghost'} sm" href="${esc(linkHref(s.meeting_link))}" target="_blank" rel="noopener" onclick="${T.preview ? '' : `tutorAck(${jsq(s.id)}, true)`}">🎥 دخول الحصة</a>`
          : `<button class="btn btn-ghost sm" onclick="tutorEditLink(${jsq(s.student_id)}, ${jsq(s.subject || null)}, '')">🔗 ضيفي لينك الحصة</button>`}
      </div>` : !tCancelled(s) && s.status === 'done' ? `<div class="actions">${tRepBtn(s)}${!s.group_key && !s.family_block && !tPendingFor(s) && Date.now() - new Date(s.scheduled_at) < 14 * 864e5 ? `<button class="btn btn-ghost sm" onclick="tutorRequest(${jsq(s.id)})">👥 حضر أخ/أخت بداله؟</button>` : ''}</div>` : ''}
    </div></div>`;
}

async function tutorOccSeen(id) {
  occFade(id); T.occ = (T.occ || []).filter(o => o.id !== id);
  if (T.preview) return showToast('ده معاينة — الكارت هيفضل ظاهر للمعلمة لحد ما هي تدوس شكراً');
  try { await sb.rpc('tutor_occasion_seen', { p_id: id }); } catch (e) {}
}
function tWeekHtml() { // نظرة على الأسبوع الجاي: يوم في كل سطر وحصصه جنب بعض
  const occ = tOcc(T.week).filter(s => !tCancelled(s)), out = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(Date.now() + i * 864e5), k = dateStr(d);
    const ss = occ.filter(s => dateStr(new Date(s.scheduled_at)) === k).sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at));
    const mins = ss.reduce((a, s) => a + tDur(s), 0);
    out.push(`<div class="card item t-wk ${i === 0 ? 't-wk-today' : ''}"><div class="item-head"><b>${i === 0 ? 'النهارده' : esc(d.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'numeric', timeZone: CAIRO_TZ }))}</b>
      <span class="sub small">${ss.length ? fmtU(mins / 60) + ' حصة' : 'فاضي'}</span></div>
      ${ss.length ? `<div class="t-wk-row">${ss.map(s => `<span class="t-wk-s ${s.status === 'done' ? 't-wk-done' : ''}"><b class="num">${tTime(s.scheduled_at)}</b> ${esc(s.group_key ? '👥 ' + (s.group_name || 'مجموعة') : s.family_block ? (s.family_label || 'أسرة') : s.student_name)} <span class="sub">${durLabel(tDur(s))}</span></span>`).join('')}</div>` : ''}</div>`);
  }
  return `<div class="list">${out.join('')}</div><p class="sub small">لأي تعديل افتحي "بالتفصيل" ودوسي "✏️ طلب تغيير" على الحصة.</p>`;
}
function tMonthAckHtml(mr, mins, total, pend) {
  if (T.month === 0 && new Date().getDate() < 25) return ''; // الشهر الحالي: آخر الشهر بس
  const key = dateStr(mr.from).slice(0, 7), a = (T.monthAcks || []).find(x => String(x.month).slice(0, 7) === key);
  if (a) return `<div class="card item ${a.status === 'ok' ? '' : 'rep-nudge'}">${a.status === 'ok' ? `✅ أكدتي إن كشف الشهر ده مظبوط (${fmtU(Number(a.hours) || 0)} حصة · ${fmt(a.amount_egp)} ج)` : `⚠️ بعتي اعتراض على الكشف — الإشراف هيراجعه ويرد عليكي في الطلبات.`}
    <button class="btn btn-ghost sm" onclick="tMonthAck(${jsq(key)}, ${mins}, ${total}, ${a.status === 'ok' ? "'dispute'" : "'ok'"})">${a.status === 'ok' ? 'فيه حاجة غلط؟' : 'لا، طلع مظبوط'}</button></div>`;
  if (!mins) return '';
  return `<div class="card item t-ack"><b>📋 راجعي كشف الشهر</b><div class="sub small">لو عدد الحصص والمستحق مظبوطين أكّدي، ولو فيه حصة ناقصة أو زيادة قولي — كده الحساب بيتقفل من غير لخبطة.${pend ? ' (فيه حصص لسه مستنية تأكيد الإشراف)' : ''}</div>
    <div class="actions"><button class="btn btn-ok sm" onclick="tMonthAck(${jsq(key)}, ${mins}, ${total}, 'ok')">✅ مظبوط</button><button class="btn btn-ghost sm" onclick="tMonthAck(${jsq(key)}, ${mins}, ${total}, 'dispute')">⚠️ فيه اختلاف</button></div></div>`;
}
async function tMonthAck(key, mins, total, status) {
  if (T.preview) return showToast('ده معاينة — المعلمة هي اللي بتأكد');
  let note = null;
  if (status === 'dispute') { note = prompt('إيه اللي مختلف؟ (مثلاً: حصة يوم 12 مع فلان مش موجودة)'); if (!note || !note.trim()) return; }
  try { const { error } = await sb.rpc('tutor_month_ack', { p_month: key + '-01', p_status: status, p_hours: Math.round(mins / 60 * 100) / 100, p_amount: Math.round(total * 100) / 100, p_note: note });
    if (error) throw error; showToast(status === 'ok' ? 'شكراً ✓' : 'وصل للإشراف ✓'); await tutorRefresh(); }
  catch (e) { showToast(dbError(e), true); }
}
function tutorRender() {
  const el = document.getElementById('tutor-content'); if (!el) return;
  if (window.Ring && !T.preview) Ring.watch(tRingItems, { ack: (id) => tutorAck(id, true) });
  tStreakPill();
  if (T.tab === 'today') {
    const todayKey = dateStr(new Date());
    const occ = tOcc(T.week).filter(s => new Date(s.scheduled_at).getTime() >= Date.now() - 6 * 3600e3 || dateStr(new Date(s.scheduled_at)) === todayKey);
    const byDay = {}; occ.forEach(s => (byDay[dateStr(new Date(s.scheduled_at))] ||= []).push(s));
    const days = Object.keys(byDay).sort();
    const todayList = (byDay[todayKey] || []).filter(s => !tCancelled(s));
    const next = occ.find(s => !tCancelled(s) && s.status === 'scheduled' && new Date(s.scheduled_at).getTime() > Date.now());
    const needRep = tOcc(T.week).filter(s => !tCancelled(s) && tStarted(s) && !tRepFor(s) && new Date(s.scheduled_at).getTime() > Date.now() - 7 * 864e5);
    el.innerHTML = `${(T.ann || []).filter(a => !(a.cta === 'link' && (T.students || []).length && T.students.every(r => r.meeting_link))).map(a => annCardHtml(a, 'tutor')).join('')}${(T.occ || []).map(o => o.kind === 'feature_avail' || o.kind === 'feature_newstu' ? tFeatAvailCard(o) : occCardHtml(o, `tutorOccSeen(${jsq(o.id)})`)).join('')}
      ${typeof tInsNextHtml === 'function' ? tInsNextHtml() : ''}
      ${tNudgesHtml()}
      ${tThanksHtml()}
      ${tHwHtml()}
      ${tPracticeHtml()}
      ${tQuestsHtml()}
      <div class="stats">
        <div class="card stat"><div class="v num">${fmtU(todayList.reduce((a, s) => a + tDur(s), 0) / 60)}</div><div class="l">حصص النهارده${todayList.length ? ` <span class="small">(${todayList.length} ${todayList.length === 1 ? 'لقاء' : 'لقاءات'})</span>` : ''}</div></div>
        <div class="card stat"><div class="v num">${fmtU(todayList.filter(s => s.status === 'done').reduce((a, s) => a + tDur(s), 0) / 60)}</div><div class="l">اتسجلت تمت</div></div>
        <div class="card stat"><div class="v" style="font-size:17px">${next ? tTime(next.scheduled_at) : '—'}</div><div class="l">${next ? 'الحصة الجاية: ' + esc(next.group_key ? next.group_name || 'مجموعة' : next.student_name) : 'مفيش حصص جاية'}</div></div>
      </div>
      ${tSetupCard()}
      ${tAchHtml()}
      ${needRep.length ? `<div class="card item rep-nudge"><b>📝 ${needRep.length === 1 ? 'فيه حصة محتاجة تقرير' : `فيه ${needRep.length} حصص محتاجة تقرير`}</b>
        <div class="sub small">اكتبي تقرير قصير بعد كل حصة (المدة واللي اتشرح والواجب) — الإشراف بيبعته لولي الأمر، وكده حسابك بيتأكد أول بأول.</div>
        ${needRep.filter(s => !occ.some(o => o.id === s.id)).map(s => `<div class="item-head mt" style="gap:8px"><span>${esc(s.group_key ? '👥 ' + (s.group_name || 'مجموعة') : s.student_name)} <span class="sub small">${esc(relDayLabel(s.scheduled_at, CAIRO_TZ))} ${tTime(s.scheduled_at)}</span></span>${tRepBtn(s)}</div>`).join('')}</div>` : ''}
      ${tAvailNudgeHtml()}
      ${tutorRequestsHtml()}
      <div class="t-add-row mb"><button class="btn btn-ghost" onclick="tutorPickForAdd()">📌 سجّلي حصة</button><button class="btn btn-brand" onclick="tutorNewStudent()">🆕 طالب جديد</button></div>
      <div class="chips mb"><button class="chip ${!T.weekView ? 'active' : ''}" onclick="T.weekView=false; tutorRender()">📋 بالتفصيل</button><button class="chip ${T.weekView ? 'active' : ''}" onclick="T.weekView=true; tutorRender()">🗓️ الأسبوع كله</button></div>
      ${T.weekView ? tWeekHtml() : days.length ? days.map(k => `<div class="section-title"><h2>${k === todayKey ? 'النهارده' : esc(relDayLabel(byDay[k][0].scheduled_at, CAIRO_TZ))}</h2></div>
        <div class="list">${byDay[k].map(s => tutorSessionCard(s)).join('')}</div>`).join('')
        : '<div class="card empty">مفيش حصص في الأيام الجاية 👌<br><span class="small">أي حصة الإشراف يحجزها هتظهر هنا على طول، ويوصلك تذكير قبلها.</span></div>'}
      <p class="sub small mt">المواعيد بتوقيت القاهرة. لأي تعديل في المواعيد أو ملاحظة عن الطالب تواصلي مع الإشراف.</p>`;
  } else if (T.tab === 'avail') {
    el.innerHTML = tAvailHtml(); tGridBind();
  } else if (T.tab === 'students') {
    const rows = T.students;
    el.innerHTML = `${typeof tInsStuHead === 'function' ? tInsStuHead() : ''}<div class="card item t-new-stu"><div class="item-head"><div><b>🆕 بدأتي مع طالب مش في القايمة؟</b>
        <div class="sub small">سجّلي أول حصة معاه (الاسم والمادة واللي اتعمل)، والإشراف يربطه بملفه وهيظهر هنا.</div></div>
        <button class="btn btn-brand sm" onclick="tutorNewStudent()">سجّليه</button></div></div>
      <p class="sub small">حطي لينك الحصة الثابت (زوم / جوجل ميت) لكل طالب مرة واحدة، وهيظهر في كل حصصه الجاية وفي رسايل التذكير.</p>
      <div class="list">${rows.map(r => `<div class="card item"><div class="item-head"><div><div class="item-title">${esc(r.student_name)}</div>
          <div class="sub small">${esc(r.grade || '')} · ${esc(r.subject || '')}${r.en ? ' <span class="badge b-en">EN</span>' : ''}${r.weekly ? ` · ${r.weekly} حصص/أسبوع` : ''}</div>${typeof tInsStuLine === 'function' ? tInsStuLine(r.student_id) : ''}</div>
          <span class="sub small">${r.rate != null ? fmt(r.rate) + ' ج/ساعة' : ''}</span></div>
        <div class="actions">${typeof tStudentFile === 'function' ? `<button class="btn btn-brand sm" onclick="tStudentFile(${jsq(r.student_id)})">📂 ملف الطالب</button>` : ''}${r.meeting_link ? `<a class="btn btn-ghost sm" href="${esc(linkHref(r.meeting_link))}" target="_blank" rel="noopener">🎥 اللينك</a>` : '<span class="neg small">مفيش لينك</span>'}
          <button class="btn btn-ghost sm" onclick="tutorEditLink(${jsq(r.student_id)}, ${jsq(r.subject)}, ${jsq(r.meeting_link || '')})">${r.meeting_link ? '✏️ تعديل اللينك' : '🔗 ضيفي لينك'}</button>
          <button class="btn btn-ghost sm" onclick="tutorRequest(null, ${jsq(r.student_id)}, ${jsq(r.subject || '')}, 'add_session')">➕ حصة إضافية</button>
          <button class="btn btn-ghost sm" onclick="tutorRequest(null, ${jsq(r.student_id)}, ${jsq(r.subject || '')})">📨 طلب بخصوص الطالب</button>
          <button class="btn btn-ghost sm" onclick="tMaterial(${jsq(r.student_id)}, ${jsq(r.student_name)})">📎 ابعتي ملف لولي الأمر</button></div>
      </div>`).join('') || '<div class="card empty">لسه مفيش طلاب متسجلين معاكي.</div>'}</div>`;
  } else {
    const mr = tMonthRange(T.month);
    const done = T.monthRows.filter(s => s.status === 'done');
    // حصص عدّت ولسه الإشراف ماأكدهاش: بتظهر لوحدها عشان المعلمة متقلقش إنها اتنست
    const pend = T.monthRows.filter(s => (s.status === 'scheduled' || s.status === 'in_progress') && Date.now() >= new Date(s.scheduled_at).getTime() + (s.duration_minutes || 60) * 60e3);
    const per = {};
    const slot = s => { const k = s.group_key ? 'g:' + (s.group_name || s.group_key) : s.student_id;
      return per[k] ||= { who: s.group_key ? '👥 ' + (s.group_name || 'مجموعة') : s.student_name, mins: 0, amt: 0, pmins: 0, pamt: 0, subj: new Set(), seen: new Set(), pseen: new Set() }; };
    done.forEach(s => { const x = slot(s);
      if (!s.group_key || !x.seen.has(s.group_key)) { x.mins += tMins(s); if (s.group_key) x.seen.add(s.group_key); }
      x.amt += Number(s.tutor_charge_egp || 0); if (s.subject) x.subj.add(s.subject); });
    pend.forEach(s => { const x = slot(s), r = tRepFor(s);
      if (r && !r.attended) return; // التقرير بيقول الطالب ماحضرش
      const m = r?.minutes || s.duration_minutes || 60;
      if (!s.group_key || !x.pseen.has(s.group_key)) { x.pmins += m; if (s.group_key) x.pseen.add(s.group_key); }
      x.pamt += Number(s.tutor_cost_egp || 0) * m / 60; if (s.subject) x.subj.add(s.subject); });
    const list = Object.values(per).sort((a, b) => (b.mins + b.pmins) - (a.mins + a.pmins));
    const total = list.reduce((a, x) => a + x.amt, 0), mins = list.reduce((a, x) => a + x.mins, 0);
    const pMins = list.reduce((a, x) => a + x.pmins, 0), pAmt = list.reduce((a, x) => a + x.pamt, 0);
    const paidM = T.payouts.filter(p => p.period_start && new Date(p.period_start) >= new Date(mr.from.getTime() - 864e5) && new Date(p.period_start) < mr.to).reduce((a, p) => a + Number(p.total_egp), 0);
    const label = mr.from.toLocaleDateString('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' });
    el.innerHTML = `
      <div class="chips">${[0, -1, -2].map(k => `<button class="chip ${T.month === k ? 'active' : ''}" onclick="tutorMonth(${k})">${tMonthRange(k).from.toLocaleDateString('ar-EG-u-nu-latn', { month: 'long' })}</button>`).join('')}</div>
      <div class="kpis">
        <div class="card kpi"><div class="l">حصص ${label} المؤكدة</div><div class="v num">${fmtU(mins / 60)}</div><div class="s">${durLabel(mins)} · الساعة = حصة${pMins ? `<br><span class="warn-txt">⏳ + ${fmtU(pMins / 60)} مستنية تأكيد الإشراف</span>` : ''}</div></div>
        <div class="card kpi"><div class="l">مستحقك عن الشهر</div><div class="v num">${fmt(total)}</div><div class="s">جنيه${pAmt ? `<br><span class="warn-txt">⏳ + حوالي ${fmt(pAmt)} ج أول ما تتأكد</span>` : ''}</div></div>
        <div class="card kpi"><div class="l">اتحوّل عن الشهر</div><div class="v num ${paidM >= total && total ? 'pos' : ''}">${fmt(paidM)}</div><div class="s">${total - paidM > 0.5 ? `باقي ${fmt(total - paidM)} ج` : paidM - total > 0.5 ? `💚 منهم ${fmt(paidM - total)} ج مقدّم للحصص الجاية` : total ? 'اتحوّل بالكامل ✅' : '—'}</div></div>
      </div>
      ${tMonthAckHtml(mr, mins, total, pMins)}
      ${tPerfCard()}
      ${list.length ? `<div class="actions" style="margin:10px 0"><button class="btn btn-brand sm" onclick="tutorStatement(false)">📋 كشف حسابي (ملخص)</button><button class="btn btn-ghost sm" onclick="tutorStatement(true)">📋 بالتفصيل</button></div>` : ''}
      <div class="section-title"><h2>حصصك لكل طالب</h2></div>
      <div class="card scrollx"><table><thead><tr><th>الطالب</th><th>الحصص</th><th>المادة</th><th>المستحق</th></tr></thead><tbody>
        ${list.map(x => `<tr><td><b>${esc(x.who)}</b></td><td class="num"><b>${fmtU(x.mins / 60)}</b><div class="sub small">${durLabel(x.mins)}</div>${x.pmins ? `<div class="small warn-txt">⏳ + ${fmtU(x.pmins / 60)} مستنية تأكيد</div>` : ''}</td><td class="small">${esc([...x.subj].join('، '))}</td><td class="num">${fmt(x.amt, 2)} ج${x.pamt ? `<div class="small warn-txt">+ ≈ ${fmt(x.pamt)}</div>` : ''}</td></tr>`).join('')
          || '<tr><td colspan="4" class="empty">لسه مفيش حصص متسجلة في الشهر ده</td></tr>'}
      </tbody></table></div>
      <p class="sub small">✅ المؤكد = الإشراف سجّله "تمت" وبيتحسب في التحويل. ⏳ مستني تأكيد = حصص عدّت (بالمدة اللي في تقريرك) والإشراف هيأكدها — مش هتضيع. لو فيه حصة ناقصة خالص بلّغي الإشراف أو اطلبي "حصة إضافية".</p>
      <div class="section-title"><h2>التحويلات</h2></div>
      <div class="card item">${T.payouts.slice(0, 8).map(p => `<div class="item-head" style="padding:4px 0"><span>${fmtShortDate(p.paid_at)} · ${esc({ 'محفظة': '📱 على محفظتك', 'InstaPay': '🏦 على InstaPay', 'كاش': '💵 كاش', 'تحويل بنكي': '🏦 تحويل بنكي' }[p.method] || p.method || '')}<div class="sub small">${esc(p.note || '')}</div></span><b class="num">${fmt(p.total_egp, 2)} ج</b></div>`).join('') || '<div class="sub small">لا توجد تحويلات بعد</div>'}
        <p class="sub small" style="margin:8px 0 0">بيتحوّل على: ${T.me.pay ? `<b>${esc(T.me.pay)}</b>` : '<b>لسه مش متسجل</b>'}</p>
        ${(T.requests || []).some(r => r.kind === 'payment_info' && r.status === 'pending') ? '<div class="cancel-info mt" style="background:var(--warn-soft);color:var(--warn)">⏳ طلب تغيير رقم التحويل مستني الإشراف يتأكد منك</div>'
          : `<button class="btn btn-ghost btn-sm mt" onclick="tutorPaymentRequest()">✏️ طلب تغيير رقم التحويل</button>`}</div>
      ${tutorRequestsHtml()}`;
  }
}

// رفع ماتيريال (شيت، واجب، مراجعة): الملف بيروح للإشراف في مركز الترحيل، والإشراف بيبعته للأسرة — من غير أي أرقام
function tMaterial(studentId, studentName) {
  if (T.preview) return showToast('ده عرض معاينة — المعلمة هي اللي بترفع الملفات من حسابها');
  openModal(`📎 ملف لولي أمر ${studentName}`, `<p class="sub small">ارفعي الشيت أو الواجب أو المراجعة (PDF أو صورة أو Word — لحد 15 ميجا). الإشراف هيبعته للأسرة على طول.</p>
    <div class="field"><label>الملف</label><input type="file" id="tm-file" class="input" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,image/*"></div>
    <div class="field"><label>رسالة للأسرة (اختياري)</label><textarea id="tm-note" class="input" rows="2" maxlength="400" placeholder="مثلاً: ورقة مراجعة الوحدة التانية — يحلّها قبل حصة الخميس"></textarea></div>
    <div id="form-error" class="err hidden"></div>
    <div class="modal-foot"><button class="btn btn-brand" id="form-submit" onclick="_tmSend()">📤 ابعتي</button><button class="btn btn-ghost" onclick="closeModal()">إلغاء</button></div>`);
  window._tmSend = () => runSubmit(async () => {
    const f = document.getElementById('tm-file').files[0]; if (!f) return formError('اختاري الملف');
    if (f.size > 15 * 1048576) return formError('الملف أكبر من 15 ميجا');
    const ext = (f.name.match(/\.[a-z0-9]{1,5}$/i) || [''])[0].toLowerCase();
    const path = `${T.me.id}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}${ext}`;
    const up = await sb.storage.from('materials').upload(path, f, { contentType: f.type || 'application/octet-stream' });
    if (up.error) throw up.error;
    const { error } = await sb.rpc('tutor_material_submit', { p_student: studentId, p_path: path, p_name: f.name, p_note: document.getElementById('tm-note').value.trim() || null });
    if (error) throw error;
    closeModal(); showToast('اتبعت للإشراف ✓ هيوصّله للأسرة');
  });
}
function tLinkAll() { // لينك ثابت واحد لكل طلاب المعلم
  if (T.preview) return showToast('ده عرض معاينة');
  const cur = (T.students || []).find(r => r.meeting_link)?.meeting_link || '';
  openModal('🔗 لينك حصصك الثابت', `<div class="field"><label>لينك Zoom أو Google Meet الثابت بتاعك</label><input id="t-link" class="input" dir="ltr" value="${esc(cur)}" placeholder="https://zoom.us/j/…  أو  meet.google.com/…"></div>
    <p class="sub small">هيتحط لكل طلابك اللي مالهمش لينك. الطالب وولي الأمر بيدخلوا منه بضغطة من البوابة، والتذكير بيوصلهم بيه قبل الحصة.</p>
    <div id="form-error" class="err hidden"></div>
    <div class="modal-foot"><button class="btn btn-brand" id="form-submit" onclick="_saveTLinkAll()">حفظ</button><button class="btn btn-ghost" onclick="closeModal()">إلغاء</button></div>`);
  window._saveTLinkAll = () => runSubmit(async () => {
    const v = document.getElementById('t-link').value.trim();
    if (!/^(https?:\/\/)?[\w.-]+\.[a-z]{2,}(\/\S*)?$/i.test(v)) return formError('اللينك مش مظبوط');
    const { error } = await sb.rpc('tutor_set_link_all', { p_link: v }); if (error) throw error;
    closeModal(); await tutorRefresh(); tCelebrate({ big: '🔗', title: 'اللينك اتحفظ ✓', sub: 'كده الطلاب هيدخلوا الحصة بضغطة 🌷' });
  });
}
function tutorEditLink(studentId, subject, current) {
  if (T.preview) return showToast('ده عرض معاينة — المعلمة هي اللي بتحط اللينك من حسابها، أو عدّله إنت من خطة الطالب');
  const st = T.students.find(r => r.student_id === studentId) || T.week.find(r => r.student_id === studentId);
  openModal(`لينك حصص ${st?.student_name || ''}`, `
    <div class="field"><label>لينك الحصة الثابت</label><input id="t-link" class="input" dir="ltr" value="${esc(current)}" placeholder="https://zoom.us/j/…  أو  meet.google.com/…"></div>
    <p class="sub small">هيتحط في كل حصص ${esc(st?.student_name || 'الطالب')}${subject ? ` (${esc(subject)})` : ''} الجاية، والإشراف هيبعته للأسرة مع التذكير.</p>
    <div id="form-error" class="err hidden"></div>
    <div class="modal-foot"><button class="btn btn-brand" id="form-submit" onclick="_saveTLink()">حفظ</button><button class="btn btn-ghost" onclick="closeModal()">إلغاء</button></div>`);
  window._saveTLink = () => runSubmit(async () => {
    const v = document.getElementById('t-link').value.trim();
    if (v && !/^(https?:\/\/)?[\w.-]+\.[a-z]{2,}(\/\S*)?$/i.test(v)) return formError('اللينك مش مظبوط');
    const { data, error } = await sb.rpc('tutor_set_link', { p_student: studentId, p_subject: subject, p_link: v });
    if (error) throw error;
    const others = v ? (T.students || []).filter(r => r.student_id !== studentId && !r.meeting_link) : [];
    if (others.length && confirm(`ده لينكك الثابت لكل الطلاب؟\nفيه ${others.length} ${others.length === 1 ? 'طالب' : 'طلاب'} معاكي مالهمش لينك (${others.map(r => r.student_name).join('، ')}) — نحطّه ليهم كمان؟`)) {
      const r2 = await sb.rpc('tutor_set_link_all', { p_link: v }); if (r2.error) throw r2.error;
    }
    closeModal(); showToast(v ? `تم الحفظ ✓${data ? ` واتحط في ${data} حصة جاية` : ''}` : 'اتشال اللينك'); tutorRefresh();
  });
}

/* ----- إشعارات المعلمة ----- */
async function tutorAlertIcon() { const on = !!(await currentPushSub().catch(() => null)) && Notification.permission === 'granted'; document.getElementById('t-btn-alerts').textContent = on ? '🔔' : '🔕'; return on; }
async function tutorAlertsPanel() {
  if (T.preview) return showToast('في حساب المعلمة الزرار ده بيفعّل تذكير الحصص على موبايلها');
  const on = await tutorAlertIcon().catch(() => false);
  let body;
  if (isIOS && !isStandalone()) body = `<p><b>على الآيفون الإشعارات بتشتغل بس لو البوابة متثبتة على الشاشة الرئيسية:</b></p>
    <ol class="steps"><li>افتحي اللينك ده في <b>Safari</b>.</li><li>دوسي زرار المشاركة <b>⬆︎</b>.</li><li>اختاري <b>"إضافة إلى الشاشة الرئيسية"</b>.</li><li>افتحي من الأيقونة الجديدة وسجّلي دخول، وبعدين فعّلي الإشعارات من هنا.</li></ol>`;
  else if (!pushSupported()) body = '<p>المتصفح ده مش بيدعم الإشعارات. جرّبي Chrome على أندرويد، أو Safari على الآيفون بعد التثبيت على الشاشة الرئيسية.</p>';
  else if (Notification.permission === 'denied') body = '<p class="neg">الإشعارات مقفولة من إعدادات الموبايل أو المتصفح. فعّليها للموقع ده وحدّثي الصفحة.</p>';
  else if (on) body = `<p class="pos"><b>✓ الإشعارات شغالة.</b></p><p class="sub">هيوصلك تذكير قبل كل حصة بـ 15 دقيقة ومعاه لينك الحصة، وفي آخر 5 دقايق بيتكرر كل دقيقة لحد ما ${tIsMale() ? 'تدوس' : 'تدوسي'} «تمام».</p>
    <div class="modal-foot"><button class="btn btn-ghost" onclick="tutorTestPush()">إشعار تجريبي</button><button class="btn btn-ghost" onclick="disablePush().then(tutorAlertsPanel)">إيقاف</button></div>`;
  else body = `<p>فعّلي الإشعارات عشان يوصلك <b>تذكير قبل كل حصة بـ 15 دقيقة</b> حتى والموبايل مقفول.</p>
    <div class="modal-foot"><button class="btn btn-brand" id="push-enable" onclick="tutorEnablePush()">🔔 تفعيل الإشعارات</button></div>`;
  body += `<div class="card mt" style="padding:10px"><b>⏰ رنّة الحصة</b><div class="sub small">لو البوابة مفتوحة قبل الحصة بـ 5 دقايق ولسه ${tIsMale() ? 'ما أكّدتش' : 'ما أكّدتيش'}، هترن بصوت عالي لحد ما ${tIsMale() ? 'تدوس «داخل»' : 'تدوسي «داخلة»'}. ولو مقفولة، الإشعار هيتكرر كل دقيقة.</div>
    <button class="btn btn-ghost sm mt" onclick="closeModal(); Ring.test()">🔔 ${tIsMale() ? 'اسمع' : 'اسمعي'} الرنّة (تجربة)</button></div>`;
  openModal('تذكير الحصص', tG(body));
}
async function tutorEnablePush() { await enablePush(); await tutorAlertIcon(); T._pinged = false; tutorBadge(); tutorAlertsPanel(); }
async function tutorTestPush() {
  try { const { data, error } = await sb.functions.invoke('session-alerts', { body: { action: 'test' } }); if (error) throw error;
    showToast(data.sent ? 'اتبعت إشعار تجريبي ✓' : 'مفيش جهاز مفعّل', !data.sent); } catch (e) { showToast('فشل: ' + (e.message || e), true); }
}

/* ----- طلبات التغيير (بتروح للإشراف يوافق عليها) ----- */
const T_REQ = {
  reschedule: { l: 'تأجيل / تغيير المعاد', icon: '🔁', need: 'reason' },
  cancel: { l: 'إلغاء الحصة', icon: '✖', need: 'reason' },
  absent: { l: 'الطالب ماحضرش', icon: '🚫' },
  extend: { l: 'الحصة اتمدت', icon: '⏱' },
  remove_student: { l: 'إيقاف الطالب', icon: '⛔', need: 'reason' },
  other: { l: 'طلب تاني', icon: '💬', need: 'reason' },
  payment_info: { l: 'تغيير رقم التحويل', icon: '💳' },
  add_session: { l: 'حصة إضافية / تعويض', icon: '➕' },
  swap_student: { l: 'اللي حضر أخ/أخت تاني', icon: '👥' },
  new_student: { l: 'حصة مع طالب جديد', icon: '🆕' },
};
const T_REQ_ST = { pending: ['⏳ مستني الرد', 'b-pending'], approved: ['✅ اتوافق', 'b-done'], rejected: ['❌ اترفض', 'b-cancel'], withdrawn: ['↩ اتسحب', 'b-cancel'] };
// تفكير الإشراف بطلب: مسموح بعد 24 ساعة من الطلب أو من آخر تذكير
const tReqNudgeAt = r => new Date(Math.max(new Date(r.created_at).getTime(), r.nudged_at ? new Date(r.nudged_at).getTime() : 0)).getTime() + 24 * 3600e3;
const tAgoDays = iso => { const d = Math.floor((Date.now() - new Date(iso).getTime()) / 864e5); return d <= 0 ? 'النهارده' : d === 1 ? 'من امبارح' : `من ${d} أيام`; };
async function tReqNudge(id) {
  if (T.preview) return showToast('ده عرض معاينة — المعلمة هي اللي بتفكّر الإشراف من حسابها');
  try { const { data, error } = await sb.rpc('tutor_request_nudge', { p_id: id }); if (error) throw error;
    const r = (T.requests || []).find(x => x.id === id); if (r) r.nudged_at = data || new Date().toISOString();
    showToast('تمام 🔔 الإشراف وصله تذكير'); tutorRender(); } catch (e) { showToast(dbError(e), true); }
}
async function tReqWithdraw(id, nudgeId) {
  if (T.preview) return showToast('ده عرض معاينة — المعلمة هي اللي بتسحب طلبها');
  if (!confirm('تسحبي الطلب ده؟ مش هيتنفذ، ولو محتاجاه بعدين ابعتيه تاني.')) return;
  try { const { error } = await sb.rpc('tutor_request_withdraw', { p_id: id }); if (error) throw error;
    const r = (T.requests || []).find(x => x.id === id); if (r) { r.status = 'withdrawn'; r.decided_at = new Date().toISOString(); }
    (T.nudges || []).filter(n => n.request_id === id).forEach(n => { n.req_status = 'withdrawn'; if (!n.seen_at) { n.seen_at = new Date().toISOString(); sb.rpc('tutor_nudge_seen', { p_id: n.id }).then(() => {}, () => {}); } });
    showToast('اتسحب ✓'); tutorRender(); } catch (e) { showToast(dbError(e), true); }
}
/* ----- تذكير من الإشراف للمعلمة (كارت لحد ما تدوس "تمام، شفت" أو تردّ) ----- */
const tNudgeCtx = n => { // "بخصوص إيه": الطلب أو الحصة اللي التذكير عليها
  if (n.request_id && n.req_kind) { const K = T_REQ[n.req_kind] || { icon: '📨', l: 'طلب' };
    return `<div class="nudge-ctx"><div class="sub small">بخصوص طلبك:</div><b>${K.icon} ${esc(K.l)}</b>${n.student_name ? ` — ${esc(n.student_name)}` : ''}${n.req_subject ? ` · ${esc(n.req_subject)}` : ''}
      ${n.req_at ? `<div class="sub small">${esc(relDayLabel(n.req_at, CAIRO_TZ))} ${tTime(n.req_at)}</div>` : ''}
      ${n.req_status && n.req_status !== 'pending' ? `<span class="badge ${(T_REQ_ST[n.req_status] || T_REQ_ST.pending)[1]}">${(T_REQ_ST[n.req_status] || T_REQ_ST.pending)[0]}</span>` : ''}</div>`; }
  if (n.session_at) return `<div class="nudge-ctx"><div class="sub small">بخصوص حصة:</div><b>${esc(n.student_name || '')}</b> — ${esc(relDayLabel(n.session_at, CAIRO_TZ))} ${tTime(n.session_at)}</div>`;
  return '';
};
function tNudgesHtml() {
  return (T.nudges || []).filter(n => !n.seen_at).map(n => `<div class="card item nudge-card" data-nudge="${esc(n.id)}"><b>🔔 الإشراف بيسألك / بيفكّرك</b>
    ${tNudgeCtx(n)}
    <div class="mt" style="white-space:pre-line;font-size:15px">${esc(n.message)}</div>
    <div class="actions mt"><button class="btn btn-brand sm" onclick="tNudgeReply(${jsq(n.id)})">✍️ ردّي</button>
      ${n.request_id && n.req_status === 'pending' ? `<button class="btn btn-ghost sm" onclick="tReqWithdraw(${jsq(n.request_id)}, ${jsq(n.id)})">↩ اسحبي الطلب</button>` : ''}
      <button class="btn btn-ghost sm" onclick="tNudgeSeen(${jsq(n.id)})">✅ تمام، شفت</button></div></div>`).join('');
}
function tNudgeReply(id) {
  if (T.preview) return showToast('ده عرض معاينة — المعلمة هي اللي بتردّ من حسابها');
  const n = (T.nudges || []).find(x => x.id === id); if (!n) return;
  const quick = n.request_id ? ['أيوه الحصة اتعملت', 'لأ، الطلب ده غلط — هسحبه', 'هبعت التفاصيل على الجروب'] : ['تمام 👍', 'حاضر، هعملها النهارده', 'هبعت التفاصيل على الجروب'];
  window._tnq = quick;
  openModal('✍️ ردّك على الإشراف', `${tNudgeCtx(n)}<div class="sub small mt">الإشراف سأل: ${esc(n.message)}</div>
    <div class="chips mt" style="margin-bottom:6px">${quick.map((t, i) => `<button type="button" class="chip" onclick="document.getElementById('tn-r').value=_tnq[${i}]">${esc(t)}</button>`).join('')}</div>
    <div class="field"><textarea id="tn-r" class="input" rows="3" maxlength="600" placeholder="اكتبي ردّك… (مثلاً: اتعملت يوم السبت ساعة كاملة)"></textarea></div>
    <div id="form-error" class="err hidden"></div>
    <div class="modal-foot"><button class="btn btn-brand" id="form-submit" onclick="_tnSend()">إرسال</button><button class="btn btn-ghost" onclick="closeModal()">إلغاء</button></div>`);
  window._tnSend = () => runSubmit(async () => {
    const t = document.getElementById('tn-r').value.trim(); if (!t) return formError('اكتبي الرد');
    const { error } = await sb.rpc('tutor_nudge_reply', { p_id: id, p_text: t }); if (error) throw error;
    Object.assign(n, { reply: t, replied_at: new Date().toISOString(), seen_at: n.seen_at || new Date().toISOString() });
    closeModal(); showToast('ردّك وصل للإشراف ✓'); tutorRender();
  });
}
async function tNudgeSeen(id) {
  if (T.preview) return showToast('ده عرض معاينة — الكارت هيفضل ظاهر للمعلمة لحد ما هي تدوس "تمام، شفت"');
  const n = (T.nudges || []).find(x => x.id === id); if (n) n.seen_at = new Date().toISOString(); tutorRender();
  try { await sb.rpc('tutor_nudge_seen', { p_id: id }); } catch (e) {}
}
const tPendingFor = s => (T.requests || []).find(r => r.session_id === s.id && r.status === 'pending');
function tutorRequestsHtml() {
  const list = (T.requests || []).filter(r => r.status === 'pending' || (r.decided_at && Date.now() - new Date(r.decided_at) < 3 * 864e5));
  if (!list.length) return '';
  return `<div class="section-title"><h2>طلباتي</h2></div><div class="list">${list.map(r => `<div class="card item"><div class="item-head">
      <div><b>${T_REQ[r.kind].icon} ${esc(T_REQ[r.kind].l)}</b> — ${esc(r.student_name || '')}
        <div class="sub small">${r.session_at ? `حصة ${esc(relDayLabel(r.session_at, CAIRO_TZ))} ${tTime(r.session_at)}` : ''}${r.proposed_at ? ` ← ${esc(relDayLabel(r.proposed_at, CAIRO_TZ))} ${tTime(r.proposed_at)}` : ''}${r.proposed_minutes ? ` · ${durLabel(r.proposed_minutes)}` : ''}</div>
        ${r.decision_note && r.status !== 'withdrawn' ? `<div class="small mt">📝 الإشراف: ${esc(r.decision_note)}</div>` : ''}
        ${(() => { const n = (T.nudges || []).find(x => x.request_id === r.id); return n ? `<div class="nudge-ctx mt"><div class="small">💬 الإشراف سألك: ${esc(n.message)}</div>
          ${n.reply ? `<div class="small mt">ردّك: <b>${esc(n.reply)}</b></div>` : `<button class="btn btn-brand sm mt" onclick="tNudgeReply(${jsq(n.id)})">✍️ ردّي</button>`}</div>` : ''; })()}
        ${r.status === 'pending' ? `<div class="sub small mt">اتبعت ${tAgoDays(r.created_at)}${r.nudged_at ? ` · فكّرتي الإشراف ${tAgoDays(r.nudged_at)}` : ''}</div>` : ''}</div>
      <span class="badge ${(T_REQ_ST[r.status] || T_REQ_ST.pending)[1]}">${(T_REQ_ST[r.status] || T_REQ_ST.pending)[0]}</span></div>
      ${r.status === 'pending' ? `<div class="actions">${Date.now() >= tReqNudgeAt(r) ? `<button class="btn btn-ghost sm" onclick="tReqNudge(${jsq(r.id)})">🔔 فكّري الإشراف</button>` : ''}
        <button class="btn btn-ghost sm" onclick="tReqWithdraw(${jsq(r.id)})">↩ اسحبي الطلب</button></div>` : ''}</div>`).join('')}</div>`;
}
// حصة اتعملت (أو هتتعمل) ومش متسجلة → تختار الطالب وتبعت طلب للإشراف يوافق عليه
function tutorPickForAdd() {
  if (T.preview) return showToast('ده عرض معاينة — المعلمة هي اللي بتبعت الطلبات من حسابها');
  const rows = T.students || [];
  openModal('📌 سجّلي حصة', `<p class="sub small">اختاري الطالب، وبعدها اليوم والساعة والمدة — حصة بكرة، أو حصة النهارده، أو ميعاد ثابت كل أسبوع. بتتسجل في جدولك على طول والإشراف بيراجعها. (لو الحصة اتعملت من أكتر من 3 أيام بتروح طلب للإشراف) تقدري تكتبي التقرير.</p>
    <div class="list"><button class="card item t-new-stu" style="text-align:right;width:100%;cursor:pointer" onclick="tutorNewStudent()"><b>🆕 طالب جديد مش في القايمة</b><div class="sub small">اكتبي اسمه والمادة واللي اتعمل في الحصة، والإشراف يكمّل الباقي</div></button>
      ${rows.map(r => `<button class="card item" style="text-align:right;width:100%;cursor:pointer" onclick="tutorRequest(null, ${jsq(r.student_id)}, ${jsq(r.subject || '')}, 'add_session')"><b>${esc(r.student_name)}</b> <span class="sub small">· ${esc(r.subject || '')}</span></button>`).join('')}</div>`);
}
// حصة مع طالب جديد لسه مش مربوط بالمعلمة: بتسجل الاسم + المادة + التقرير، والإشراف بيربطه بالطالب الصح وقت الموافقة
function tutorNewStudent() {
  if (T.preview) return showToast('ده عرض معاينة — المعلمة هي اللي بتبعت الطلبات من حسابها');
  const ns = { mins: 60 }; window._ns = ns;
  const now = new Date(), t0 = timeStr(new Date(Math.floor(now.getTime() / 18e5) * 18e5));
  window._nsRender = () => {
    document.getElementById('modal-body').innerHTML = `
      <p class="sub small">بدأتي مع طالب جديد ومش لاقياه في القايمة؟ سجّلي الحصة هنا واكتبي اللي اتعمل فيها، والإشراف هيربطه بملفه وهيظهر عندك بعد كده.</p>
      <div class="field-row"><div class="field"><label>اسم الطالب</label><input id="ns-name" class="input" maxlength="60" placeholder="مثال: سلطان" value="${esc(ns.name || '')}" oninput="_ns.name=this.value"></div>
        <div class="field"><label>المادة</label><input id="ns-subj" class="input" maxlength="60" placeholder="مثال: كيمياء" value="${esc(ns.subj || '')}" oninput="_ns.subj=this.value"></div></div>
      <div class="field-row"><div class="field"><label>يوم الحصة</label><input id="ns-date" type="date" class="input" value="${esc(ns.date || dateStr(now))}" onchange="_ns.date=this.value"></div>
        <div class="field"><label>الساعة (بتوقيت القاهرة)</label><input id="ns-time" type="time" class="input" value="${esc(ns.time || t0)}" onchange="_ns.time=this.value"></div></div>
      <div class="field"><label>المدة</label><div class="chips" style="margin:0">${[30, 45, 60, 90, 120, 150, 180, 240].map(m => `<button type="button" class="chip ${ns.mins === m ? 'active' : ''}" onclick="_ns.mins=${m}; _nsRender()">${durLabel(m)}</button>`).join('')}</div></div>
      ${hmHtml('ns_hm', ns.mins)}
      <div class="field"><label>اللي اتعمل في الحصة (التقرير)</label><textarea id="ns-topics" class="input" placeholder="مثال: مراجعة شابتر 1 وحل أسئلة" oninput="_ns.topics=this.value">${esc(ns.topics || '')}</textarea></div>
      <div class="field"><label>ملاحظة للإشراف (اختياري)</label><textarea id="ns-note" class="input" placeholder="مثال: أخو مريم / الأسرة كلمتني على الجروب" oninput="_ns.note=this.value">${esc(ns.note || '')}</textarea></div>
      <div id="form-error" class="err hidden"></div>
      <div class="modal-foot"><button class="btn btn-brand" id="form-submit" onclick="_nsSend()">تسجيل الحصة</button><button class="btn btn-ghost" onclick="closeModal()">إلغاء</button></div>`;
    hmWire('ns_hm', v => { ns.mins = v; document.querySelectorAll('#modal-body .chips .chip').forEach(c => c.classList.remove('active')); });
  };
  openModal('🆕 حصة مع طالب جديد', ''); window._nsRender();
  window._nsSend = () => runSubmit(async () => {
    const name = (ns.name || '').trim(), subj = (ns.subj || '').trim(), topics = (ns.topics || '').trim();
    if (!name) return formError('اكتبي اسم الطالب');
    if (!subj) return formError('اكتبي المادة');
    if (!(ns.mins >= 15 && ns.mins <= 240)) return formError('المدة لازم تكون بين ربع ساعة و4 ساعات');
    const d = new Date(`${document.getElementById('ns-date').value}T${document.getElementById('ns-time').value}`);
    if (isNaN(d)) return formError('اختاري اليوم والساعة');
    if (d.getTime() < Date.now() - 14 * 864e5) return formError('الحصة دي قديمة أوي — ابعتي تفاصيلها للإشراف على الجروب');
    if (d.getTime() <= Date.now() && !topics) return formError('اكتبي اللي اتعمل في الحصة عشان يبقى ده التقرير');
    const { error } = await sb.rpc('tutor_request_new_student', { p_name: name, p_subject: subj, p_at: d.toISOString(), p_minutes: ns.mins, p_topics: topics, p_note: ns.note || '' });
    if (error) throw /duplicate/.test(error.message || '') ? new Error('الحصة دي متسجلة قبل كده ومستنية الإشراف') : error;
    const text = `السلام عليكم 👋 — ${T.me.name}
🆕 حصة مع طالب جديد: ${name} — ${subj}
📅 ${fmtDate(d.toISOString(), CAIRO_TZ)} الساعة ${tTime(d.toISOString())} — ${durLabel(ns.mins)}${topics ? `\n📝 ${topics}` : ''}
(متسجلة على بوابة المعلمات — محتاجة تتربط بملف الطالب)`;
    window._rqText = text;
    openModal('✅ الحصة اتسجلت', `<p>الإشراف هيربط الطالب بملفه ويأكد الحصة، وهيوصلك إشعار. بعدها الطالب هيظهر في قايمتك على طول.</p>
      <div class="msg-preview mt">${esc(text)}</div>
      <div class="modal-foot" style="flex-wrap:wrap">${T.me.group ? `<button class="btn btn-wa" onclick="copyAndOpen(window._rqText, ${jsq(T.me.group)}); closeModal()">💬 انسخي وافتحي جروب الإشراف</button>` : ''}
        <button class="btn btn-ghost" onclick="copyText(window._rqText,'اتنسخ ✓')">📋 نسخ الرسالة</button></div>`);
    tutorRefresh();
  });
}
// u179: المعلم سجّل حصة في يوم فيه نفس الحصة في الجدول بميعاد تاني → «دي هي؟ اتنقلت» ولا «حصة زيادة»
function tSameDayAsk(args, oldId, oldTime, name, subject, d) {
  const to12 = hm => { const [h, m] = hm.split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'ص' : 'م'}`; };
  window._sdArgs = args; window._sdOld = oldId;
  openModal('⚠️ الحصة دي موجودة في جدولك', `<p><b>${esc(name)}</b>${subject ? ` — ${esc(subject)}` : ''} عنده حصة في الجدول <b>${esc(relDayLabel(d.toISOString(), CAIRO_TZ))} الساعة ${to12(oldTime)}</b>.</p>
    <p class="sub small">لو الحصة اتعملت في ميعاد تاني، اختاري «اتنقلت» — كده الحصة الموجودة هي اللي بتتعدّل ومش بتتحسب مرتين.</p>
    <div class="list mt">
      <button class="card item" style="text-align:right;width:100%;cursor:pointer;border:2px solid var(--brand)" onclick="tSameDayDo('move')"><b>🔁 أيوه، هي نفس الحصة — اتنقلت للساعة ${esc(tTime(d.toISOString()))}</b><div class="sub small">الحصة اللي كانت ${to12(oldTime)} هتتنقل للميعاد الجديد</div></button>
      <button class="card item" style="text-align:right;width:100%;cursor:pointer" onclick="tSameDayDo('extra')"><b>➕ لأ، دي حصة زيادة في نفس اليوم</b><div class="sub small">الحصتين هيتحسبوا — الإشراف هيراجعها</div></button>
    </div>
    <div id="form-error" class="err hidden"></div><button id="form-submit" class="hidden" type="button"></button>`);
}
function tSameDayDo(mode) {
  return runSubmit(async () => {
    const a = { ...window._sdArgs, ...(mode === 'move' ? { p_replace: window._sdOld } : { p_force: true }) };
    const { error } = await sb.rpc('tutor_session_add', a);
    if (error && /conflict/.test(error.message)) return formError('عندك حصة تانية في نفس الوقت ده — اتأكدي من المعاد');
    if (error && /duplicate/.test(error.message)) return formError('الحصة دي متسجلة خلاص للطالب في نفس المعاد');
    if (error) throw error;
    closeModal(); await tutorRefresh();
    const past = new Date(a.p_at).getTime() + a.p_minutes * 60e3 <= Date.now();
    tCelebrate({ big: mode === 'move' ? '🔁' : '📌', title: mode === 'move' ? 'الحصة اتنقلت للميعاد الجديد ✓' : 'الحصة الزيادة اتسجلت ✓', sub: past ? 'ماتنسيش تكتبي تقريرها 📝' : 'الإشراف هيراجعها 🌷' });
  });
}
// 🗓️ جدول ثابت: أيام مختارة في الأسبوع (كل يوم بساعته) لعدد أسابيع — بيتسجل على طول
const T_DOW = [[6, 'السبت'], [0, 'الأحد'], [1, 'الاتنين'], [2, 'التلات'], [3, 'الأربع'], [4, 'الخميس'], [5, 'الجمعة']];
function tSchedPlan(rq, t0) {
  const start = rq.sStart || dateStr(new Date()), out = [];
  Object.keys(rq.days || {}).forEach(k => {
    const dow = +k, tm = rq.days[k] || rq.time || t0; if (!tm) return;
    let d = new Date(`${start}T${tm}`); if (isNaN(d)) return;
    d = new Date(d.getTime() + ((dow - d.getDay() + 7) % 7) * 864e5);
    if (d.getTime() < Date.now()) d = new Date(d.getTime() + 7 * 864e5); // الجدول للحصص الجاية بس
    out.push({ dow, tm, first: d, last: new Date(d.getTime() + 7 * 864e5 * ((rq.weeks || 4) - 1)) });
  });
  return out.sort((a, b) => a.first - b.first);
}
function tSchedHtml(rq, t0) {
  rq.days ||= {}; rq.weeks ||= 4;
  const plan = tSchedPlan(rq, t0), n = plan.length * rq.weeks, name = k => T_DOW.find(x => x[0] === k)[1];
  const all = T_DOW.every(([k]) => k in rq.days);
  return `<div class="field"><label>الأيام — اختاري كل الأيام اللي فيها حصة</label><div class="seg-wrap">${T_DOW.map(([k, l]) => `<button type="button" class="chip ${k in rq.days ? 'active' : ''}" onclick="if(${k} in _rq.days) delete _rq.days[${k}]; else _rq.days[${k}]=''; _rqRender()">${l}</button>`).join('')}
      <button type="button" class="chip ${all ? 'active' : ''}" onclick="${all ? '_rq.days={}' : `_rq.days=Object.fromEntries(T_DOW.map(x=>[x[0], _rq.days[x[0]]||'']))`}; _rqRender()">كل يوم</button></div></div>
    <div class="field-row"><div class="field"><label>الساعة (بتوقيت القاهرة)</label><input id="rq-time" type="time" class="input" value="${esc(rq.time || t0)}" onchange="_rq.time=this.value; _rqRender()"></div>
      <div class="field"><label>تبدأ من</label><input id="rq-sstart" type="date" class="input" value="${esc(rq.sStart || dateStr(new Date()))}" onchange="_rq.sStart=this.value; _rqRender()"></div></div>
    ${Object.keys(rq.days).length > 1 ? `<details class="mb" ${Object.values(rq.days).some(Boolean) ? 'open' : ''}><summary class="sub small" style="cursor:pointer">⏰ يوم ساعته مختلفة؟ غيّريها هنا</summary>
      <div style="display:grid;grid-template-columns:auto 1fr;gap:6px 10px;align-items:center;margin-top:6px">${T_DOW.filter(([k]) => k in rq.days).map(([k, l]) => `<span class="small"><b>${l}</b></span><input type="time" class="input" style="padding:6px 10px" value="${esc(rq.days[k] || rq.time || t0)}" onchange="_rq.days[${k}]=this.value; _rqRender()">`).join('')}</div></details>` : ''}
    <div class="field"><label>لمدة</label><div class="seg-wrap">${[1, 2, 4, 8, 12].map(w => `<button type="button" class="chip ${rq.weeks === w ? 'active' : ''}" onclick="_rq.weeks=${w}; _rqRender()">${w === 1 ? 'أسبوع' : w === 2 ? 'أسبوعين' : `${w} أسابيع`}</button>`).join('')}</div></div>
    ${n ? `<div class="card small mb" style="padding:8px 10px">🗓️ هيتسجل <b>${n} حصة</b>: ${plan.map(x => `${name(x.dow)} ${tTime(x.first.toISOString())}`).join(' · ')}<br><span class="sub">من ${esc(fmtShortDate(plan[0].first.toISOString()))} لحد ${esc(fmtShortDate(new Date(Math.max(...plan.map(x => x.last))).toISOString()))}</span></div>`
      : `<div class="sub small mb">⬆️ اختاري الأيام${rq.time || t0 ? '' : ' والساعة'}</div>`}`;
}
function tutorRequest(sessionId, studentId, subject, preset) {
  if (T.preview) return showToast('ده عرض معاينة — المعلمة هي اللي بتبعت الطلبات من حسابها');
  const s = sessionId ? T.week.find(x => x.id === sessionId) : null;
  const st = s ? { name: s.group_key ? s.group_name || 'المجموعة' : s.student_name } : (T.students.find(x => x.student_id === studentId) ? { name: T.students.find(x => x.student_id === studentId).student_name } : { name: '' });
  const started = s && Date.now() >= new Date(s.scheduled_at).getTime();
  const swap = s && !s.group_key ? ['swap_student'] : [];
  const kinds = s ? (s.status === 'done' ? swap : (started ? ['cancel', 'reschedule'] : ['reschedule', 'cancel']).concat(swap)) : ['add_session', 'remove_student', 'other']; // الحضور والمدة بقوا في تقرير الحصة
  const lastOf = !s && (T.week || []).filter(x => x.student_id === studentId && (!subject || x.subject === subject)).sort((a, b) => b.scheduled_at < a.scheduled_at ? -1 : 1)[0];
  const rq = { kind: preset && kinds.includes(preset) ? preset : kinds[0], reason: '', scope: 'once', mins: s ? (s.duration_minutes || 60) + 30 : (lastOf?.duration_minutes || 60) };
  const d0 = s ? new Date(new Date(s.scheduled_at).getTime() + 864e5) : new Date(Date.now() + 864e5);
  const t0 = s ? timeStr(new Date(s.scheduled_at)) : lastOf ? timeStr(new Date(lastOf.scheduled_at)) : ''; // من غير ميعاد افتراضي — المعلم يختار بنفسه
  window._rq = rq;
  const render = () => {
    const K = T_REQ[rq.kind];
    document.getElementById('modal-body').innerHTML = `
      <div class="sub small mb">${esc(st.name)}${!s && subject ? ` · ${esc(subject)}` : ''}${s ? ` · ${esc(s.subject || '')} · ${esc(relDayLabel(s.scheduled_at, CAIRO_TZ))} ${tTime(s.scheduled_at)}` : ''}</div>
      <div class="field"><label>نوع الطلب</label><div class="seg-wrap">${kinds.map(k => `<button type="button" class="chip ${rq.kind === k ? 'active' : ''}" onclick="_rq.kind='${k}'; _rqRender()">${T_REQ[k].icon} ${T_REQ[k].l}</button>`).join('')}</div></div>
      ${rq.kind === 'reschedule' ? `<div class="field-row"><div class="field"><label>المعاد الجديد المقترح</label><input id="rq-date" type="date" class="input" value="${dateStr(d0)}"></div>
        <div class="field"><label>الساعة (بتوقيت القاهرة)</label><input id="rq-time" type="time" class="input" value="${timeStr(new Date(s.scheduled_at))}"></div></div>
        <div class="field"><label>التغيير ده</label><div class="seg-wrap"><button type="button" class="chip ${rq.scope === 'once' ? 'active' : ''}" onclick="_rq.scope='once'; _rqRender()">الحصة دي بس</button>
          <button type="button" class="chip ${rq.scope === 'permanent' ? 'active' : ''}" onclick="_rq.scope='permanent'; _rqRender()">♾ دايم (كل الأسابيع الجاية)</button></div></div>` : ''}
      ${rq.kind === 'add_session' ? `<div class="field"><label>الحصة دي</label><div class="seg-wrap"><button type="button" class="chip ${rq.scope === 'once' ? 'active' : ''}" onclick="_rq.scope='once'; _rqRender()">📌 حصة واحدة</button>
          <button type="button" class="chip ${rq.scope === 'permanent' ? 'active' : ''}" onclick="_rq.scope='permanent'; _rqRender()">🗓️ جدول ثابت (أيام في الأسبوع)</button></div></div>
        ${rq.scope === 'permanent' ? tSchedHtml(rq, t0) : `<div class="field"><label>يوم الحصة — اختاري</label><div class="seg-wrap">${[[-1, 'امبارح'], [0, 'النهارده'], [1, 'بكرة']].map(([o, l]) => { const k = dateStr(new Date(Date.now() + o * 864e5)); return `<button type="button" class="chip ${rq.date === k ? 'active' : ''}" onclick="_rq.date='${k}'; _rqRender()">${l}</button>`; }).join('')}</div></div>
        <div class="field-row"><div class="field"><label>أو يوم تاني</label><input id="rq-date" type="date" class="input" value="${esc(rq.date || '')}" onchange="_rq.date=this.value; _rqRender()"></div>
        <div class="field"><label>الساعة (بتوقيت القاهرة)</label><input id="rq-time" type="time" class="input" value="${esc(rq.time || t0)}" onchange="_rq.time=this.value; _rqRender()"></div></div>
        ${(() => { const d = rq.date && (rq.time || t0) ? new Date(`${rq.date}T${rq.time || t0}`) : null; return d && !isNaN(d) ? `<div class="card small mb" style="padding:8px 10px">🗓️ هتتسجل: <b>${esc(relDayLabel(d.toISOString(), CAIRO_TZ))} الساعة ${tTime(d.toISOString())}</b>${d.getTime() + rq.mins * 60e3 <= Date.now() ? ' (حصة اتعملت خلاص)' : ''}</div>` : '<div class="sub small mb">⬆️ اختاري اليوم والساعة</div>'; })()}`}
        <div class="field"><label>المدة</label><div class="chips" style="margin:0">${[30, 45, 60, 90, 120, 150, 180, 240].map(m => `<button type="button" class="chip ${rq.mins === m ? 'active' : ''}" onclick="_rq.mins=${m}; _rqRender()">${durLabel(m)}</button>`).join('')}</div></div>
        ${hmHtml('rq_hm', rq.mins)}
        <div class="sub small mb">💡 ${rq.scope === 'permanent' ? 'الحصص بتتسجل في جدولك على طول، ولو ميعاد اتغير بعدين تقدري تشيلي الحصة دي بس من جدولك.' : 'الحصة بتتسجل في جدولك على طول. لو اتعملت خلاص اختاري معادها اللي فات (لحد 3 أيام — أقدم من كده بتروح طلب للإشراف).'}</div>` : ''}
      ${rq.kind === 'swap_student' ? `<div class="field"><label>مين اللي حضر الحصة فعلاً بدل ${esc(st.name)}؟</label>
        <div class="seg-wrap">${rq.sibs == null ? '<span class="sub small">بيحمّل…</span>' : rq.sibs.length ? rq.sibs.map(x => `<button type="button" class="chip ${rq.swapTo === x.student_id ? 'active' : ''}" onclick="_rq.swapTo='${x.student_id}'; _rqRender()">${esc(x.name)}</button>`).join('') : '<span class="sub small">مالوش إخوات متسجلين عندنا — ابعتي للإشراف على الجروب</span>'}</div>
        <div class="sub small mt">💡 الحصة هتتحسب على الأخ/الأخت اللي حضر بعد ما الإشراف يوافق. حسابك مش هيتغير.</div></div>` : ''}
      ${rq.kind === 'extend' ? `<div class="field"><label>المدة الفعلية للحصة</label><div class="chips" style="margin:0">${[15, 30, 45, 60, 90].map(x => (s.duration_minutes || 60) + x).map(m => `<button type="button" class="chip ${rq.mins === m ? 'active' : ''}" onclick="_rq.mins=${m}; _rqRender()">${durLabel(m)}</button>`).join('')}</div></div>${hmHtml('rq_hm', rq.mins)}` : ''}
      <div class="field"><label>${K.need ? 'السبب' : rq.kind === 'add_session' ? 'السبب (تعويض؟ امتحان؟) — اختياري' : 'ملاحظة (اختياري)'}</label><textarea id="rq-reason" class="input" placeholder="${rq.kind === 'add_session' ? 'مثال: تعويض حصة الأحد اللي اتلغت / الطالب عنده امتحان' : rq.kind === 'remove_student' ? 'مثال: الطالب مش ملتزم / مش مناسب لمستوايا' : rq.kind === 'cancel' ? 'مثال: ظرف طارئ' : 'اكتبي التفاصيل'}" oninput="_rq.reason=this.value">${esc(rq.reason)}</textarea></div>
      <div id="form-error" class="err hidden"></div>
      <div class="modal-foot"><button class="btn btn-brand" id="form-submit" onclick="_rqSend()">${rq.kind === 'add_session' ? '📌 سجّلي الحصة' : 'إرسال للإشراف'}</button><button class="btn btn-ghost" onclick="closeModal()">إلغاء</button></div>
      <p class="sub small">الطلب بيروح للإشراف يوافق عليه، وبعدها التغيير بيتنفذ ويتبلغ لولي الأمر. ⚠️ أي تغيير مهم لازم كمان تبلّغي بيه الإشراف على الجروب.</p>`;
  };
  if (swap.length && !T.preview) sb.rpc('tutor_siblings', { p_session: s.id }).then(({ data }) => { rq.sibs = data || []; if (document.getElementById('rq-reason')) window._rqRender(); });
  window._rqRender = () => { render(); hmWire('rq_hm', v => { rq.mins = v; document.querySelectorAll('#modal-body .chips .chip').forEach(c => c.classList.remove('active')); }); };
  openModal(sessionId ? 'طلب تغيير في الحصة' : rq.kind === 'add_session' ? '📌 سجّلي حصة' : 'طلب بخصوص الطالب', ''); window._rqRender();
  window._rqSend = () => runSubmit(async () => {
    const K = T_REQ[rq.kind];
    if (K.need && !rq.reason.trim()) return formError('اكتبي السبب عشان الإشراف يقدر يتصرف');
    if (rq.kind === 'swap_student') {
      if (!rq.swapTo) return formError('اختاري مين اللي حضر');
      const { error } = await sb.rpc('tutor_request_swap', { p_session: s.id, p_student: rq.swapTo, p_reason: rq.reason });
      if (error) throw /duplicate/.test(error.message || '') ? new Error('فيه طلب زي ده مستني رد الإشراف') : error;
    }
    let at = null;
    if (rq.kind === 'add_session' && !(rq.mins >= 15 && rq.mins <= 240)) return formError('المدة لازم تكون بين ربع ساعة و4 ساعات');
    if (rq.kind === 'extend' && !(rq.mins >= 5 && rq.mins <= 720)) return formError('اكتبي المدة الفعلية صح');
    if (rq.kind === 'add_session' && rq.scope === 'permanent') {
      const plan = tSchedPlan(rq, t0);
      if (!plan.length) return formError(Object.keys(rq.days || {}).length ? 'اختاري الساعة' : 'اختاري الأيام اللي فيها حصة');
      if (plan.some(x => x.first.getTime() > Date.now() + 35 * 864e5)) return formError('الجدول لازم يبدأ خلال شهر من النهارده');
      let n = 0; const bad = [];
      for (const x of plan) {
        const { data, error: e2 } = await sb.rpc('tutor_session_add', { p_student: studentId, p_subject: subject || null, p_at: x.first.toISOString(), p_minutes: rq.mins, p_note: rq.reason || null, p_weeks: rq.weeks || 4 });
        const dn = T_DOW.find(y => y[0] === x.dow)[1];
        if (e2) bad.push(`${dn}: ${/conflict/.test(e2.message) ? 'عندك حصة تانية في نفس الوقت' : /duplicate/.test(e2.message) ? 'متسجلة خلاص' : 'ماتسجلتش'}`); else n += data || 0;
      }
      if (!n && bad.length) return formError(bad.join(' · '));
      closeModal(); await tutorRefresh();
      return tCelebrate({ big: '🗓️', title: `اتسجلت ${n} حصة في جدولك ✓`, sub: bad.length ? `⚠️ ${bad.join(' · ')}` : 'شكراً إنك بتسجلي حصصك بنفسك 🌷 الإشراف هيراجعها' });
    }
    if (rq.kind === 'add_session') {
      const d = new Date(`${document.getElementById('rq-date').value}T${document.getElementById('rq-time').value}`);
      if (isNaN(d)) return formError('اختاري اليوم والساعة');
      if (d.getTime() < Date.now() - 14 * 864e5) return formError('الحصة دي قديمة أوي — ابعتي تفاصيلها للإشراف على الجروب');
      if (d.getTime() >= Date.now() - 3 * 864e5 && d.getTime() <= Date.now() + 35 * 864e5) { // 🆕 بتتسجل على طول — الإشراف بيراجعها بعدين
        const weeks = 1;
        const args = { p_student: studentId, p_subject: subject || null, p_at: d.toISOString(), p_minutes: rq.mins, p_note: rq.reason || null, p_weeks: weeks };
        const { data: n, error: e2 } = await sb.rpc('tutor_session_add', args);
        // ⚠️ فيه حصة لنفس الطالب ونفس المادة في نفس اليوم في الجدول → غالباً هي نفسها اتنقلت. نسأل بدل ما نعمل حصة مكررة
        const sm = e2 && /same_day:([0-9a-f-]{36})\|(\d\d:\d\d)/.exec(e2.message || '');
        if (sm) return tSameDayAsk(args, sm[1], sm[2], st.name, subject, d);
        if (e2 && /conflict/.test(e2.message)) return formError('عندك حصة تانية في نفس الوقت ده — اتأكدي من المعاد');
        if (e2 && /duplicate/.test(e2.message)) return formError('الحصة دي متسجلة خلاص للطالب في نفس المعاد');
        if (e2) throw e2;
        closeModal(); await tutorRefresh();
        const past = d.getTime() + rq.mins * 60e3 <= Date.now();
        return tCelebrate({ big: '📌', title: weeks > 1 ? `اتسجلت ${n} حصص (كل أسبوع)` : past ? 'الحصة اتسجلت ✓' : 'الحصة اتسجلت في جدولك ✓',
          sub: past ? 'ماتنسيش تكتبي تقريرها 📝' : 'شكراً إنك بتسجلي حصصك بنفسك 🌷 الإشراف هيراجعها' });
      }
      const { error } = await sb.rpc('tutor_request_add_session', { p_student: studentId, p_subject: subject || null, p_at: d.toISOString(), p_minutes: rq.mins, p_weekly: rq.scope === 'permanent', p_reason: rq.reason });
      if (error) throw error;
      at = d.toISOString();
    } else if (rq.kind === 'reschedule') { const d = new Date(`${document.getElementById('rq-date').value}T${document.getElementById('rq-time').value}`); if (isNaN(d)) return formError('اختاري المعاد الجديد'); at = d.toISOString(); }
    const { error } = rq.kind === 'add_session' || rq.kind === 'swap_student' ? { error: null } : await sb.rpc('tutor_request_create', { p_kind: rq.kind, p_session: s?.id || null, p_student: s ? null : studentId, p_proposed_at: at, p_minutes: rq.kind === 'extend' ? rq.mins : null, p_reason: rq.reason, p_scope: rq.kind === 'reschedule' ? rq.scope : 'once' });
    if (error) throw error;
    const text = `السلام عليكم 👋 — ${T.me.name}
📨 طلب ${K.l}${rq.kind === 'reschedule' && rq.scope === 'permanent' ? ' (دايم)' : rq.kind === 'add_session' && rq.scope === 'permanent' ? ' (ميعاد ثابت كل أسبوع)' : ''}: ${st.name}${!s && subject ? ' — ' + subject : ''}${s ? `\n📅 الحصة: ${fmtDate(s.scheduled_at, CAIRO_TZ)} الساعة ${tTime(s.scheduled_at)}${s.subject ? ' — ' + s.subject : ''}` : ''}${at ? `\n➡️ ${rq.kind === 'add_session' ? (rq.scope === 'permanent' ? 'من' : 'المعاد') : 'المعاد المقترح'}: ${fmtDate(at, CAIRO_TZ)} الساعة ${tTime(at)}${rq.kind === 'add_session' ? ' — ' + durLabel(rq.mins) : ''}` : ''}${rq.kind === 'extend' ? `\n⏱ المدة الفعلية: ${durLabel(rq.mins)}` : ''}${rq.reason ? `\n📝 ${rq.reason}` : ''}
${rq.kind === 'swap_student' ? `👥 اللي حضر فعلاً: ${(rq.sibs || []).find(x => x.student_id === rq.swapTo)?.name || ''}\n` : ''}(الطلب متسجل على بوابة المعلمات)`;
    window._rqText = text;
    openModal('✅ الطلب اتبعت للإشراف', `<p>الإشراف هيراجع الطلب، وهيوصلك إشعار بالرد.</p>
      <div class="card item" style="background:var(--warn-soft);border-color:var(--warn)"><b>⚠️ مهم:</b> بلّغي الإشراف كمان على الجروب عشان يتصرفوا بسرعة.</div>
      <div class="msg-preview mt">${esc(text)}</div>
      <div class="modal-foot" style="flex-wrap:wrap">${T.me.group ? `<button class="btn btn-wa" onclick="copyAndOpen(window._rqText, ${jsq(T.me.group)}); closeModal()">💬 انسخي وافتحي جروب الإشراف</button>` : ''}
        <button class="btn btn-ghost" onclick="copyText(window._rqText,'اتنسخ ✓ الصقيه في جروب الإشراف')">📋 نسخ الرسالة</button></div>`);
    tutorRefresh();
  });
}

/* ----- طلب تغيير رقم التحويل (الإشراف بيتأكد منها قبل ما يعتمده) ----- */
const T_PAY_METHODS = ['InstaPay', 'محفظة', 'فودافون كاش', 'حساب بنكي'];
function tutorPaymentRequest() {
  if (T.preview) return showToast('ده عرض معاينة — المعلمة هي اللي بتبعت الطلب من حسابها');
  const pr = window._pr = { method: /insta/i.test(T.me.pay || '') ? 'InstaPay' : 'محفظة', number: '', number2: '', name: '' };
  const render = () => {
    document.getElementById('modal-body').innerHTML = `
      <div class="sub small mb">الرقم الحالي: <b>${esc(T.me.pay || "—")}</b></div>
      <div class="field"><label>طريقة التحويل</label><div class="seg-wrap">${T_PAY_METHODS.map(m => `<button type="button" class="chip ${pr.method === m ? 'active' : ''}" onclick="_pr.method=${jsq(m)}; _prRender()">${m}</button>`).join('')}</div></div>
      <div class="field"><label>${pr.method === 'حساب بنكي' ? 'رقم الحساب / IBAN' : pr.method === 'InstaPay' ? 'رقم الموبايل أو عنوان InstaPay' : 'رقم المحفظة'}</label>
        <input id="pr-n1" class="input" dir="ltr" inputmode="${pr.method === 'InstaPay' || pr.method === 'حساب بنكي' ? 'text' : 'tel'}" value="${esc(pr.number)}" oninput="_pr.number=this.value" placeholder="${pr.method === 'InstaPay' ? '01xxxxxxxxx أو name@instapay' : '01xxxxxxxxx'}"></div>
      <div class="field"><label>اكتبيه تاني للتأكيد</label><input id="pr-n2" class="input" dir="ltr" value="${esc(pr.number2)}" oninput="_pr.number2=this.value" autocomplete="off"></div>
      <div class="field"><label>اسم صاحب الحساب (لو مش باسمك)</label><input id="pr-name" class="input" value="${esc(pr.name)}" oninput="_pr.name=this.value" placeholder="مثال: أحمد سيد"></div>
      <div id="form-error" class="err hidden"></div>
      <div class="modal-foot"><button class="btn btn-brand" id="form-submit" onclick="_prSend()">إرسال للإشراف</button><button class="btn btn-ghost" onclick="closeModal()">إلغاء</button></div>
      <p class="sub small">🔒 الرقم مش هيتغير غير بعد ما الإشراف يتواصل معاكي ويتأكد إنك انتي اللي طلبتي التغيير. لحد كده التحويل بيفضل على الرقم القديم.</p>`;
  };
  window._prRender = render;
  openModal('💳 طلب تغيير رقم التحويل', ''); render();
  window._prSend = () => runSubmit(async () => {
    const norm = v => v.replace(/[\s-]/g, '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/^\+?20(?=1\d{9}$)/, '0');
    const n1 = norm(pr.number), n2 = norm(pr.number2);
    if (!n1) return formError('اكتبي الرقم الجديد');
    if (n1 !== n2) return formError('الرقمين مش زي بعض — راجعيهم');
    if ((pr.method === 'محفظة' || pr.method === 'فودافون كاش') && !/^01\d{9}$/.test(n1)) return formError('رقم المحفظة لازم يكون 11 رقم ويبدأ بـ 01');
    if (pr.method === 'InstaPay' && !/^01\d{9}$/.test(n1) && !/^[\w.-]+@[\w.-]+$/.test(n1)) return formError('اكتبي رقم موبايل (11 رقم) أو عنوان InstaPay زي name@instapay');
    const { data, error } = await sb.rpc('tutor_request_payment', { p_method: pr.method, p_number: n1, p_name: pr.name.trim() || null });
    if (error) throw error;
    const val = `${pr.method}: ${n1}${pr.name.trim() ? ' · اسم الحساب: ' + pr.name.trim() : ''}`;
    const text = `السلام عليكم 👋 — ${T.me.name}
💳 طلب تغيير رقم التحويل
القديم: ${T.me.pay || '—'}
الجديد: ${val}
برجاء التأكيد معايا قبل الاعتماد.
(الطلب متسجل على بوابة المعلمات)`;
    window._rqText = text;
    openModal('✅ الطلب اتبعت للإشراف', `<p>الإشراف هيتواصل معاكي يتأكد، وبعدها الرقم الجديد يتعتمد ويوصلك إشعار.</p>
      <div class="card item" style="background:var(--warn-soft);border-color:var(--warn)"><b>⚠️ مهم:</b> بلّغي الإشراف كمان على الجروب.</div>
      <div class="msg-preview mt">${esc(text)}</div>
      <div class="modal-foot" style="flex-wrap:wrap">${T.me.group ? `<button class="btn btn-wa" onclick="copyAndOpen(window._rqText, ${jsq(T.me.group)}); closeModal()">💬 انسخي وافتحي جروب الإشراف</button>` : ''}
        <button class="btn btn-ghost" onclick="copyText(window._rqText,'اتنسخ ✓ الصقيه في جروب الإشراف')">📋 نسخ الرسالة</button></div>`);
    tutorRefresh();
  });
}

/* ----- تقرير الحصة (المعلمة بتكتبه بعد الحصة ← الإشراف ← ولي الأمر) ----- */
const T_HW = { done: '✅ عمله كله', partial: '🟡 جزء منه', not: '❌ ماعملهوش', none: '— مكانش فيه واجب' };
const T_LEVEL = { excellent: 'ممتاز 🌟', good: 'كويس 👍', average: 'متوسط', needs: 'محتاج متابعة ⚠️' };
// الحصة ماتعملتش: مين وليه. الأسباب دي بتظهر لولي الأمر (نفس القايمة في tutor_report_submit)، والكلام الحر بيروح للإشراف بس
const MISS = {
  student: { l: 'الطالب / الأسرة', status: 'cancelled_by_student', reasons: [['لم يحضر', 'ماحضرش من غير ما يبلّغ'], ['إلغاء من الأسرة', 'الأسرة اعتذرت'], ['مرض', 'مرض'], ['سفر', 'سفر'], ['امتحانات / ضغط مذاكرة', 'امتحانات / مذاكرة'], ['مشكلة إنترنت / تقنية', 'مشكلة إنترنت'], ['أخرى', '✏️ سبب تاني']] },
  tutor: { l: 'المعلم', status: 'cancelled_by_tutor', reasons: [['ظرف طارئ', 'ظرف طارئ'], ['مرض', 'مرض'], ['تعارض مواعيد', 'تعارض مواعيد'], ['مشكلة إنترنت / كهرباء', 'إنترنت / كهرباء'], ['أخرى', '✏️ سبب تاني']] },
  academy: { l: 'الإدارة بلّغت المعلم', status: 'cancelled_by_academy', reasons: [['بلاغ من الإدارة', 'بلاغ من الإدارة']] },
};
// كلام المعلم زي ما كتبه — التقارير القديمة مفيهاش "مين"
function missText(r) {
  const m = MISS[r.miss_by]; if (!m) return 'الطالب ماحضرش';
  if (r.miss_by === 'academy') return 'الإدارة بلّغت إنها ملغية';
  const l = (m.reasons.find(x => x[0] === r.miss_reason) || [])[1] || r.miss_reason || '';
  return `الإلغاء من ${m.l}: ${r.miss_reason === 'أخرى' ? r.miss_other || 'سبب تاني' : l}`;
}
const tStarted = s => Date.now() >= new Date(s.scheduled_at).getTime() - 5 * 60e3;
const tRepFor = s => (T.reports || []).find(r => r.session_id === s.id || (s.group_key && r.group_key === s.group_key) || (s.rows || []).some(x => x.id === r.session_id));
function tRepLine(s) {
  const r = tRepFor(s); if (!r) return '';
  return `<div class="rep-line mt">📝 التقرير: ${r.attended ? `<b>${durLabel(r.minutes)}</b>${r.topics ? ' · ' + esc(r.topics.slice(0, 60)) + (r.topics.length > 60 ? '…' : '') : ''}` : `<b class="neg">${esc(r.miss_by === 'tutor' ? missText(r).replace('المعلم', 'عندك') : missText(r))}</b>`}
    · ${r.sent_at ? '<span class="pos">وصل لولي الأمر ✓</span>' : '<span class="sub">عند الإشراف</span>'}</div>`;
}
function tRepBtn(s) {
  const r = tRepFor(s);
  if (!tStarted(s) || (tCancelled(s) && !(r && !r.attended && MISS[r.miss_by]?.status === s.status))) return ''; // الملغية: تتعدل بس لو تقريره هو اللي لغاها
  if (r && r.sent_at) return '';
  const ended = Date.now() >= new Date(s.scheduled_at).getTime() + (s.duration_minutes || 60) * 60e3 - 10 * 60e3;
  return `<button class="btn ${r ? 'btn-ghost' : ended ? 'btn-brand' : 'btn-ghost'} sm" onclick="tutorReport(${jsq(s.id)})">📝 ${r ? 'تعديل التقرير' : 'اكتبي تقرير الحصة'}</button>`;
}
// 📖 اختيار الدرس من خريطة كتاب الوزارة (بيظهر لولي الأمر كتقدّم في المنهج)
function tLessonPicker(R) {
  const t = R.track, units = t.units || [];
  return `<div class="field t-cur"><label>📖 الدرس من كتاب الوزارة <span class="sub small">(${esc(t.title)} · ${t.done}/${t.total} اتشرحوا)</span></label>
    ${units.map(u => { const open = R.unitOpen === u.no, ls = u.lessons || [], dn = ls.filter(l => l.done).length;
      return `<div class="t-cur-unit"><button type="button" class="t-cur-uh" onclick="_tr.unitOpen=_tr.unitOpen===${u.no}?null:${u.no}; _trRender()">${open ? '▾' : '▸'} ${u.no < 90 ? `الوحدة ${u.no}: ` : ''}${esc(u.title)} <span class="sub small">${dn}/${ls.length}</span></button>
        ${open ? `<div class="chips" style="margin:6px 0 0">${ls.map(l => `<button type="button" class="chip ${R.lessons.has(l.id) ? 'active' : ''}" onclick="tLessonToggle(${jsq(l.id)})">${l.done && !R.lessons.has(l.id) ? '✓ ' : ''}${esc(l.title)}${T_LKIND[l.kind] && l.kind !== 'reading' ? ` <span class="sub small">· ${esc(T_LKIND[l.kind])}</span>` : ''}</button>`).join('')}</div>` : ''}</div>`; }).join('')}
    <div class="hint">اختاري الدرس اللي شرحتيه — ولي الأمر بيشوف ابنه وصل فين في المنهج، والتمرين بيتعمل على نفس الدرس. (✓ = اتشرح قبل كده)</div></div>`;
}
const T_LKIND = { reading: 'قراءة', listening: 'استماع', speaking: 'محادثة', writing: 'كتابة', grammar: 'قواعد', intro: 'مدخل', problem: 'حل مسائل', lesson: '' };
function tLessonToggle(id) {
  const R = window._tr; if (!R) return; R.lessons.has(id) ? R.lessons.delete(id) : R.lessons.add(id);
  const all = (R.track.units || []).flatMap(u => u.lessons || []), names = all.filter(l => R.lessons.has(l.id)).map(l => l.title);
  if (!R.topics.trim() || R.topicsAuto === R.topics) { R.topics = names.length ? `درس: ${names.join(' + ')}` : ''; R.topicsAuto = R.topics; }
  window._trRender();
}
function tutorReport(sessionId) {
  if (T.preview) return showToast('ده عرض معاينة — المعلمة هي اللي بتكتب التقرير من حسابها');
  const s = tOcc(T.week).find(x => x.id === sessionId || (x.rows || []).some(r => r.id === sessionId)); if (!s) return;
  const old = tRepFor(s);
  const members = s.group_key ? (s.rows || [s]).map(r => ({ id: r.student_id, name: r.student_name })) : [];
  const planned = s.duration_minutes || 60;
  const kids = s.family_block ? (s.kids || []) : [];
  const R = window._tr = { attended: old ? old.attended : true, absent: new Set(old?.absent_ids || []), present: new Set(s.present_ids || (old ? (old.attended ? kids.map(k => k.id) : []) : kids.map(k => k.id))), mins: old?.minutes || tMins(s) || planned, durChanged: !!(old?.minutes && old.minutes !== planned),
    topics: old?.topics || '', homework: old?.homework || '', level: old?.level || '', note: old?.tutor_note || '', hw: old?.hw_done || '', focus: old?.focus || '', prevHw: null,
    missBy: old?.miss_by || '', missReason: old?.miss_reason || '', missOther: old?.miss_other || '' };
  const held = () => s.group_key ? R.absent.size < members.length : s.family_block ? R.present.size > 0 : R.attended;
  // 📖 مسار المنهج: دروس كتاب الوزارة للصف والمادة دي (لو متسجّلة)
  sb.rpc('tutor_session_lessons', { p_session: s.id }).then(({ data }) => { if (!data || !data.track) return; R.track = data.track; R.lessons = new Set(data.mine || []); R.lessonsOld = [...R.lessons].sort().join(',');
    const units = data.track.units || []; const cur = units.find(u => (u.lessons || []).some(l => !l.done)) || units[units.length - 1]; R.unitOpen = cur ? cur.no : null;
    if (document.getElementById('tr-topics')) window._trRender(); }).then(null, () => null);
  if (!s.group_key) sb.rpc('tutor_prev_homework', { p_session: s.id }).then(({ data }) => { if (data && String(data).trim()) { R.prevHw = String(data).trim(); if (document.getElementById('tr-topics')) window._trRender(); } }).then(null, () => null);
  if (!s.group_key && !old?.hw_done) sb.rpc('tutor_prev_hw_status', { p_session: s.id }).then(({ data }) => { const m = { ok: 'done', redo: 'partial' }[data]; R.prevSub = data || null; if (m && !R.hw) R.hw = m; if (data && document.getElementById('tr-topics')) window._trRender(); }).then(null, () => null);
  const render = () => {
    const opts = [...new Set([planned, planned + 15, planned + 30, planned + 60, Math.max(15, planned - 15)])].sort((a, b) => a - b);
    document.getElementById('modal-body').innerHTML = `
      <div class="sub small mb">${esc(s.group_key ? '👥 ' + (s.group_name || 'مجموعة') : s.family_block ? '👨‍👩‍👧 ' + (s.family_label || 'حصة أسرة') : s.student_name)} · ${esc(s.subject || '')} · ${esc(relDayLabel(s.scheduled_at, CAIRO_TZ))} ${tTime(s.scheduled_at)}</div>
      ${s.family_block ? `<div class="field"><label>👨‍👩‍👧 مين من الأولاد حضر معاكي النهارده؟</label><div class="gm-list">${kids.map(m => `<label class="gm-row gm-check"><input type="checkbox" ${R.present.has(m.id) ? 'checked' : ''} onchange="_tr.present[this.checked ? 'add' : 'delete'](${jsq(m.id)}); _tr.attended = _tr.present.size > 0; _trRender()"> <b>${esc(m.name)}</b></label>`).join('')}</div>
          <div class="hint">شيلي العلامة من اللي ماحضرش — حتى لو كل واحد خد جزء من الوقت علّمي عليه. ولو محدش حضر شيلي الكل.</div></div>`
      : s.group_key ? `<div class="field"><label>مين حضر؟</label><div class="gm-list">${members.map(m => `<label class="gm-row gm-check"><input type="checkbox" ${R.absent.has(m.id) ? '' : 'checked'} onchange="_tr.absent[this.checked ? 'delete' : 'add'](${jsq(m.id)}); _trRender()"> <b>${esc(m.name)}</b></label>`).join('')}</div></div>`
        : `<div class="field"><label>الحصة اتعملت؟</label><div class="seg-wrap"><button type="button" class="chip ${R.attended ? 'active' : ''}" onclick="_tr.attended=true; _trRender()">✅ اتعملت</button><button type="button" class="chip ${!R.attended ? 'active' : ''}" onclick="_tr.attended=false; _trRender()">🚫 ماتعملتش</button></div></div>`}
      ${!held() ? `<div class="field"><label>الإلغاء من مين؟ *</label><div class="seg-wrap">${[['student', '👨‍👩‍👧 الطالب / الأسرة'], ['tutor', '🙋 مني أنا'], ['academy', '🏫 الإدارة بلّغتني']].map(([k, l]) => `<button type="button" class="chip ${R.missBy === k ? 'active' : ''}" onclick="_tr.missBy='${k}'; _tr.missReason='${k === 'academy' ? MISS.academy.reasons[0][0] : ''}'; _trRender()">${l}</button>`).join('')}</div></div>
        ${R.missBy && R.missBy !== 'academy' ? `<div class="field"><label>السبب *</label><div class="seg-wrap">${MISS[R.missBy].reasons.map(([k, l]) => `<button type="button" class="chip ${R.missReason === k ? 'active' : ''}" onclick="_tr.missReason='${k}'; _trRender()">${l}</button>`).join('')}</div></div>` : ''}
        ${R.missBy && R.missReason === 'أخرى' ? `<div class="field"><label>اكتبي السبب *</label><input id="tr-miss" class="input" maxlength="200" value="${esc(R.missOther)}" oninput="_tr.missOther=this.value"><div class="hint">بيوصل للإشراف بس</div></div>` : ''}` : ''}
      ${held() ? `<div class="field"><label>الحصة خدت وقتها؟</label><div class="seg-wrap">
          <button type="button" class="chip ${!R.durChanged ? 'active' : ''}" onclick="_tr.durChanged=false; _tr.mins=${planned}; _trRender()">✅ آه (${durLabel(planned)})</button>
          <button type="button" class="chip ${R.durChanged ? 'active' : ''}" onclick="_tr.durChanged=true; _trRender()">⏱ لأ، المدة اختلفت</button></div></div>
        ${R.durChanged ? `<div class="field"><label>المدة الفعلية</label><div class="chips" style="margin:0">${opts.filter(m => m !== planned).map(m => `<button type="button" class="chip ${R.mins === m ? 'active' : ''}" onclick="_tr.mins=${m}; _trRender()">${durLabel(m)}</button>`).join('')}</div></div>
        ${hmHtml('tr_hm', R.mins)}` : ''}
        ${R.track ? tLessonPicker(R) : ''}
        <div class="field"><label>اتشرح إيه في الحصة؟</label><textarea id="tr-topics" class="input" rows="3" placeholder="مثال: الدرس التاني في الوحدة الأولى — حل تمارين صفحة 20" oninput="_tr.topics=this.value">${esc(R.topics)}</textarea></div>
        <div class="hint mb">🔒 التقرير بيوصل للأسرة عن طريق الإشراف — أي رقم تليفون أو حساب أو لينك فيه بيوقّفه تلقائياً</div>
        <div class="field"><label>الواجب (اختياري)</label><textarea id="tr-hw" class="input" rows="2" placeholder="مثال: تمارين 1 لـ 5 صفحة 22" oninput="_tr.homework=this.value">${esc(R.homework)}</textarea></div>
        <div class="field"><label>الطالب عمل واجب الحصة اللي فاتت؟${R.prevHw ? ' *' : ''}</label>${R.prevHw ? `<div class="hint" style="margin:-2px 0 6px">الواجب كان: ${esc(R.prevHw.slice(0, 120))}${R.prevSub ? ` · ${{ submitted: '📸 الطالب رفعه على البوابة — لسه ماصحّحتيهوش', ok: '📸 رفعه وصحّحتيه ✅', redo: '📸 رفعه وطلبتي تعديل ✏️', open: '' }[R.prevSub] || ''}` : ''}</div>` : ''}<div class="seg-wrap">${Object.entries(T_HW).map(([k, l]) => `<button type="button" class="chip ${R.hw === k ? 'active' : ''}" onclick="_tr.hw=_tr.hw==='${k}'?'':'${k}'; _trRender()">${l}</button>`).join('')}</div>
          <div class="hint">بيظهر لولي الأمر وبيدي الطالب ⭐ في صفحة إنجازاته</div></div>
        <div class="field"><label>مستوى الطالب النهارده *</label><div class="seg-wrap">${Object.entries(T_LEVEL).map(([k, l]) => `<button type="button" class="chip ${R.level === k ? 'active' : ''}" onclick="_tr.level=_tr.level==='${k}'?'':'${k}'; _trRender()">${l}</button>`).join('')}</div></div>` : ''}
        ${held() ? `<div class="field"><label>🎯 محتاج يركز على إيه؟ (اختياري — بيوصل لولي الأمر)</label><input id="tr-focus" class="input" value="${esc(R.focus)}" placeholder="مثال: جدول الضرب 7 و8 — قراءة الكلمات الطويلة" oninput="_tr.focus=this.value"></div>` : ''}
      <div class="field"><label>🔒 ملاحظة للإشراف بس (مش هتوصل لولي الأمر)</label><textarea id="tr-note" class="input" rows="2" oninput="_tr.note=this.value">${esc(R.note)}</textarea></div>
      <div id="form-error" class="err hidden"></div>
      <div class="modal-foot"><button class="btn btn-brand" id="form-submit" onclick="_trSend()">${old ? 'حفظ التعديل' : 'إرسال التقرير للإشراف'}</button><button class="btn btn-ghost" onclick="closeModal()">إلغاء</button></div>
      <p class="sub small">${held() ? 'الإشراف بيراجع التقرير ويبعته لولي الأمر. المدة اللي بتكتبيها هي اللي بتتسجل في حسابك بعد ما الإشراف يأكدها.' : 'الإدارة بتأكد سبب الإلغاء مع الأسرة، والحصة مش بتتحسب.'}</p>`;
  };
  window._trRender = () => { render(); hmWire('tr_hm', v => { R.mins = v; document.querySelectorAll('#modal-body .chips .chip').forEach(c => c.classList.remove('active')); }); };
  openModal(old ? '✏️ تعديل تقرير الحصة' : '📝 تقرير الحصة', ''); window._trRender();
  window._trSend = () => runSubmit(async () => {
    const attended = held();
    if (!attended && !R.missBy) return formError('اختاري الإلغاء كان من مين');
    if (!attended && !R.missReason) return formError('اختاري السبب');
    if (!attended && R.missReason === 'أخرى' && !R.missOther.trim()) return formError('اكتبي السبب');
    if (!R.durChanged) R.mins = planned;
    if (attended && !(R.mins >= 5 && R.mins <= 720)) return formError('اكتبي مدة الحصة صح');
    if (attended && !R.topics.trim()) return formError('اكتبي اتشرح إيه في الحصة — ده اللي بيوصل لولي الأمر');
    if (attended && !R.level) return formError('اختاري مستوى الطالب النهارده — دوسة واحدة');
    if (attended && R.prevHw && !R.hw) return formError('الحصة اللي فاتت كان فيها واجب — قوليلنا الطالب عمله ولا لأ');
    const { error } = await sb.rpc('tutor_report_submit_v2', { p_session: s.id, p_attended: attended, p_absent: [...R.absent], p_minutes: attended ? R.mins : null,
      p_topics: attended ? R.topics : null, p_homework: attended ? R.homework : null, p_level: attended ? R.level || null : null, p_note: R.note || null,
      p_miss_by: attended ? null : R.missBy, p_miss_reason: attended ? null : R.missReason, p_miss_other: !attended && R.missReason === 'أخرى' ? R.missOther.trim() : null });
    if (error && /already cancelled/.test(error.message)) return formError('الحصة دي الإدارة سجلتها ملغية خلاص — مش محتاجة تقرير منك');
    if (error && /already sent/.test(error.message)) return formError('التقرير اتبعت لولي الأمر خلاص ومينفعش يتعدل — لو فيه تصحيح كلّمي الإشراف');
    if (error && /not started/.test(error.message)) return formError('الحصة لسه مابدأتش');
    if (error && /too old/.test(error.message)) return formError('الحصة دي قديمة — ابعتي التفاصيل للإشراف على الجروب');
    if (error) throw error;
    if (s.family_block) await sb.rpc('tutor_report_present', { p_session: s.id, p_present: [...R.present] }).then(null, () => null);
    if (attended && (R.hw || old?.hw_done)) await sb.rpc('tutor_report_hw', { p_session: s.id, p_hw: R.hw || null }).then(null, () => null);
    if (R.track && [...(R.lessons || [])].sort().join(',') !== R.lessonsOld) await sb.rpc('tutor_report_lessons', { p_session: s.id, p_lessons: attended ? [...R.lessons] : [] }).then(null, () => null);
    if (attended && (R.focus.trim() || old?.focus)) await sb.rpc('tutor_report_focus', { p_session: s.id, p_focus: R.focus.trim() }).then(null, () => null);
    const who = s.group_key ? `👥 ${s.group_name || 'مجموعة'}` : s.family_block ? `👨‍👩‍👧 ${kids.filter(k => R.present.has(k.id)).map(k => k.name).join(' و') || s.family_label}` : s.student_name;
    const q = attended && !s.group_key && !s.family_block ? await sessionSeq(s.id) : null;
    const absentNames = members.filter(m => R.absent.has(m.id)).map(m => m.name);
    // u190: النص ده الإشراف بيبعته لولي الأمر زي ما هو → تاريخ كامل (مش «اليوم»)، من غير اسم المعلم، ومن غير ملاحظات داخلية
    const stG = s.student_gender === 'f' ? 'الطالبة' : 'الطالب';
    window._trText = attended ? `السلام عليكم ورحمة الله 🌷
📝 تقرير حصة ${who}${s.subject ? ' — ' + s.subject : ''}
📅 ${fmtDate(s.scheduled_at, CAIRO_TZ)}
⏱ مدة الحصة: ${durLabel(R.mins)}${q && q.seq ? `\n${seqLine(q)}` : ''}
📚 اللي اتشرح: ${R.topics.trim()}${R.homework.trim() ? `\n✍️ الواجب: ${R.homework.trim()}` : ''}${R.hw && R.hw !== 'none' ? `\n📘 واجب الحصة اللي فاتت: ${T_HW[R.hw]}` : ''}${R.level ? `\n⭐ مستوى ${s.group_key || s.family_block ? 'الطالب' : stG}: ${T_LEVEL[R.level]}` : ''}${R.focus.trim() ? `\n🎯 محتاج يركز على: ${R.focus.trim()}` : ''}
لو عندكم أي ملاحظة على الحصة بلّغونا 🙏
فريق الإشراف – أكاديمية أستاذ أونلاين` : `📝 حصة ${who}${s.subject ? ' — ' + s.subject : ''}
📅 ${fmtDate(s.scheduled_at, CAIRO_TZ)} الساعة ${tTime(s.scheduled_at)}
🚫 الحصة ماتعملتش — ${missText({ miss_by: R.missBy, miss_reason: R.missReason, miss_other: R.missOther.trim() })}`;
    openModal(old ? '✅ اتعدل التقرير' : '✅ التقرير وصل للإشراف', `<p>شكراً 🌷 ${attended ? 'الإشراف هيراجعه ويبعته لولي الأمر.' : 'الإشراف هيراجعه.'}</p>
      <div class="msg-preview mt">${esc(window._trText)}</div>
      <div class="modal-foot" style="flex-wrap:wrap">${T.me.group ? `<button class="btn btn-wa" onclick="copyAndOpen(window._trText, ${jsq(T.me.group)}); closeModal()">💬 انسخيه وابعتيه على جروب الإشراف</button>` : ''}
        <button class="btn btn-ghost" onclick="copyText(window._trText,'اتنسخ ✓')">📋 نسخ</button><button class="btn btn-ghost" onclick="closeModal()">تمام</button></div>`);
    const wasNew = !old;
    tutorRefresh().then(() => { if (wasNew && attended) tCelebrateReport(); });
  });
}

// تذكير التقرير أول ما تفتح البوابة (مرة واحدة في كل فتحة) + فتح التقرير مباشرة من الإشعار (?rep=…)
const T_URL_REP = new URLSearchParams(location.search).get('rep');
function tNeedReports() {
  const since = Math.max(Date.now() - 7 * 864e5, T.me?.joined ? new Date(T.me.joined).getTime() : 0); // من أول ما دخل البوابة بس
  return tOcc(T.week).filter(s => !tCancelled(s) && !tRepFor(s) && new Date(s.scheduled_at).getTime() > since
    && Date.now() >= new Date(s.scheduled_at).getTime() + (s.duration_minutes || 60) * 60e3 - 5 * 60e3);
}
function tutorReportPrompt() {
  if (T.preview || T._repPrompted) return;
  if (T_URL_REP && !T._urlRepDone) { T._urlRepDone = true; const s = tOcc(T.week).find(x => x.id === T_URL_REP || (x.rows || []).some(r => r.id === T_URL_REP)); if (s && !tRepFor(s)) { T._repPrompted = true; return tutorReport(s.id); } }
  const need = tNeedReports(); if (!need.length) return;
  T._repPrompted = true;
  const modalOpen = () => !document.getElementById('modal').classList.contains('hidden');
  if (modalOpen()) { // فيه نافذة تانية مفتوحة (زي تفعيل الإشعارات) → استنى لما تتقفل
    let tries = 0; const t = setInterval(() => { if (++tries > 180) return clearInterval(t); if (!modalOpen()) { clearInterval(t); tShowReportPrompt(); } }, 1000);
    return;
  }
  tShowReportPrompt();
}
function tShowReportPrompt() {
  const need = tNeedReports(); if (!need.length) return;
  openModal('📝 متنسيش تقرير الحصة', `<p>${need.length === 1 ? 'فيه حصة خلصت ولسه مالهاش تقرير' : `فيه ${need.length} حصص خلصت ولسه مالهاش تقرير`}. التقرير بياخد دقيقة، والإشراف بيبعته لولي الأمر — وكده حسابك بيتأكد أول بأول ومفيش لخبطة آخر الشهر.</p>
    <div class="list">${need.map(s => `<div class="card item"><div class="item-head" style="gap:8px"><span><b>${esc(s.group_key ? '👥 ' + (s.group_name || 'مجموعة') : s.student_name)}</b> <span class="sub small">${esc(s.subject || '')} · ${esc(relDayLabel(s.scheduled_at, CAIRO_TZ))} ${tTime(s.scheduled_at)}</span></span>
      <button class="btn btn-brand sm" onclick="tutorReport(${jsq(s.id)})">📝 اكتبي التقرير</button></div></div>`).join('')}</div>
    <div class="modal-foot"><button class="btn btn-ghost" onclick="closeModal()">بعدين</button></div>`);
}

// عدد التقارير الناقصة على أيقونة التطبيق + عنوان الصفحة، وتنبيه لو الإشعارات مقفولة
async function tutorBadge() {
  if (T.preview) return;
  const n = tNeedReports().length;
  try { if (n && navigator.setAppBadge) await navigator.setAppBadge(n); else if (navigator.clearAppBadge) await navigator.clearAppBadge(); } catch (e) {}
  document.title = (n ? `(${n}) ` : '') + 'بوابة المعلمات — أستاذ أونلاين';
  let off = false;
  try { off = typeof Notification === 'undefined' || Notification.permission !== 'granted' || !(await currentPushSub()); } catch (e) { off = true; }
  const inst = isStandalone();
  if (off !== !!T.pushOff || inst !== T.installed) { T.pushOff = off; T.installed = inst; if (T.tab === 'today') tutorRender(); }
  // بنبلّغ الإشراف: متثبتة؟ الإشعارات شغالة؟ (مرة كل فتحة)
  if (!T._pinged) { T._pinged = true;
    const push = typeof Notification === 'undefined' || !pushSupported() ? 'unsupported' : off && Notification.permission === 'granted' ? 'default' : Notification.permission;
    const dev = isIOS ? 'ios' : /Android/i.test(navigator.userAgent) ? 'android' : 'desktop';
    sb.rpc('tutor_device_ping', { p_installed: inst, p_push: push, p_device: dev }).then(() => null, () => null);
    // لو التجهيز ناقص: نفتح شاشة الخطوات مرة في اليوم (الإذن نفسه لازم بدوسة من المعلمة — المتصفح مش بيسمح يتفتح لوحده)
    const need = (isIOS && !inst) || (pushSupported() && off && Notification.permission !== 'denied');
    let last = null; try { last = localStorage.getItem('t_setup_nag'); } catch (e) {}
    if (need && last !== new Date().toDateString()) { try { localStorage.setItem('t_setup_nag', new Date().toDateString()); } catch (e) {} setTimeout(() => { if (document.getElementById('modal')?.classList.contains('hidden')) tutorSetupPanel(); }, 1500); }
  }
}
// تثبيت البوابة كتطبيق: أندرويد بيدّينا زرار تثبيت مباشر، الآيفون لازم خطوات Safari
let tInstallEvt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); tInstallEvt = e; if (typeof T !== 'undefined' && T.tab === 'today' && document.getElementById('tutor-body')) tutorRender(); });
window.addEventListener('appinstalled', () => { tInstallEvt = null; if (typeof T !== 'undefined') { T.installed = true; T._pinged = false; tutorBadge(); } });
async function tutorInstall() {
  if (!tInstallEvt) return tutorSetupPanel();
  tInstallEvt.prompt(); const r = await tInstallEvt.userChoice.catch(() => null); tInstallEvt = null;
  if (r?.outcome === 'accepted') showToast('اتثبّتت ✓ — افتحي البوابة من الأيقونة الجديدة'); tutorRender();
}
/* 🏅 إنجازاتي — شخصية (المعلم بيشوف بتاعته بس، مفيش ترتيب)، ومبنية على جودة الشغل مش على الساعات */
function tAchBadges(m, streak, prevAck) {
  const b = [], pct = (a, n) => n ? Math.round(a / n * 100) : 0;
  if (streak >= 3) b.push({ i: '🔥', t: `${streak} تقرير ورا بعض في وقتهم`, on: true });
  if (m.portal_done >= 5 && m.reported === m.portal_done) b.push({ i: '📝', t: 'كل حصص الشهر ليها تقرير', on: true });
  if (m.portal_done >= 5 && pct(m.on_time, m.portal_done) >= 90) b.push({ i: '⏱️', t: 'التقارير في نفس اليوم', on: true });
  if (m.done >= 4 && !m.tutor_cancels) b.push({ i: '🛡️', t: 'صفر إلغاءات منك الشهر ده', on: true });
  if (m.portal_done >= 4 && pct(m.acked, m.portal_done) >= 80) b.push({ i: '👍', t: 'بتأكدي حضور حصصك', on: true });
  if (m.nudges_replied >= 2 && m.reply_median_min != null && m.reply_median_min <= 60) b.push({ i: '💬', t: 'ردك على الإشراف سريع', on: true });
  if (m.avail_fresh) b.push({ i: '📅', t: 'مواعيدك المتاحة متحدّثة', on: true });
  if (prevAck === 'confirmed') b.push({ i: '🤝', t: 'أكدتي حساب الشهر اللي فات', on: true });
  if (m.done >= 4 && m.self_added / m.done >= 0.5) b.push({ i: '📌', t: 'بتسجلي حصصك بنفسك', on: true });
  const thx = (T.thanks || []).filter(x => new Date(x.created_at) >= new Date(new Date().getFullYear(), new Date().getMonth(), 1)).length;
  if (thx) b.push({ i: '💐', t: thx === 1 ? 'شكر من ولي أمر' : `${thx} شكر من أولياء الأمور`, on: true });
  const since = m.first_session ? Math.floor((Date.now() - new Date(m.first_session)) / (30.4 * 864e5)) : 0;
  if (since >= 3) b.push({ i: '⭐', t: `معانا من ${since} شهور`, on: true });
  return b;
}
function tAchNext(m, streak) { // الخطوة الجاية اللي تقرّب الإنجاز
  if (m.portal_done && m.reported < m.portal_done) return `اكتبي تقرير ${m.portal_done - m.reported === 1 ? 'الحصة الناقصة' : `الـ${m.portal_done - m.reported} حصص الناقصين`} عشان تاخدي 📝`;
  if (streak < 3) return 'اكتبي تقرير كل حصة في نفس اليوم — 3 ورا بعض تفتح 🔥';
  if (!m.avail_fresh) return 'حدّثي مواعيدك المتاحة من تبويب "مواعيدي" عشان تاخدي 📅';
  return '';
}
function tAchHtml() {
  const a = T.ach; if (!a?.month) return '';
  const m = a.month, b = tAchBadges(m, a.streak || 0, a.prev_ack), nx = tAchNext(m, a.streak || 0);
  if (!b.length && !nx) return '';
  const pr = a.prev && a.prev.portal_done ? Math.round(a.prev.on_time / a.prev.portal_done * 100) : null;
  return `<details class="card item t-ach" ${T.achOpen ? 'open' : ''} ontoggle="T.achOpen=this.open"><summary><b>🏅 إنجازاتك الشهر ده</b> <span class="t-ach-row">${b.map(x => `<span title="${esc(x.t)}">${x.i}</span>`).join('') || '<span class="sub small">لسه</span>'}</span></summary>
    <div class="t-ach-list">${b.map(x => `<div class="t-ach-b"><span>${x.i}</span><span>${esc(x.t)}</span></div>`).join('')}</div>
    ${m.portal_done ? `<div class="sub small mt">📝 تقارير الشهر: <b>${m.reported}/${m.portal_done}</b> · في نفس اليوم: <b>${m.on_time}</b>${pr != null ? ` · الشهر اللي فات: ${pr}% في وقتها` : ''}</div>` : ''}
    ${nx ? `<div class="small mt">👉 ${esc(nx)}</div>` : ''}
    <div class="sub small mt">الإنجازات دي ليكي إنتي بس — مش ترتيب ولا مقارنة. وآخر كل شهر الإدارة بتختار "معلم الشهر" 🌟</div></details>`;
}
/* 💐 شكر أولياء الأمور — بيظهر لحد ما المعلم يشوفه */
function tThanksHtml() {
  const all = T.thanks || [], nw = all.filter(x => !x.seen);
  if (!nw.length) return all.length ? `<button class="card item t-thx-wall-btn" onclick="tThanksWall()">💌 <b>حائط الشكر</b> <span class="sub small">— ${all.length} شكر${all.some(x => x.message) ? ` · ${all.filter(x => x.message).length} كلمة من الأهالي` : ''} · اقر${tG('ي')} تاني</span></button>` : '';
  const line = x => `<div class="small mt">💐 ولي أمر <b>${esc(x.student)}</b> بيشكرك على حصة ${esc(x.subject || '')} يوم ${esc(new Date(x.session_at).toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'numeric', timeZone: CAIRO_TZ }))}${x.message ? `<div class="t-thx-msg">💌 «${esc(x.message)}»</div>` : ''}${tThxReplyHtml(x)}</div>`;
  return `<div class="card item t-thx"><div class="item-head"><div><b>${nw.length === 1 ? 'وصلك شكر 💐' : `وصلك ${nw.length} شكر 💐`}</b>${nw.slice(0, 5).map(line).join('')}
    <div class="sub small mt">تعبك باين وبيفرق مع الطلاب وأهاليهم 🌷 — هتلاقيه دايماً في «💌 حائط الشكر»</div></div>
    <button class="btn btn-ghost sm" onclick="tThanksSeen()">تمام 🤍</button></div></div>`;
}
// 💌 حائط الشكر: كل الشكر والكلام اللي الأهالي كتبوه (آخر 90 يوم) — يترجعله في أي وقت
function tThanksWall() {
  const L = T.thanks || [], msgs = L.filter(x => x.message), by = {};
  L.forEach(x => { const k = new Date(x.created_at).toLocaleDateString('ar-EG', { month: 'long', year: 'numeric', timeZone: CAIRO_TZ }); (by[k] = by[k] || []).push(x); });
  openModal('💌 حائط الشكر', `<div class="kpis mb"><div class="kpi"><div class="kpi-l">شكر</div><div class="kpi-v">${L.length}</div></div><div class="kpi"><div class="kpi-l">كلمة من الأهالي</div><div class="kpi-v">${msgs.length}</div></div><div class="kpi"><div class="kpi-l">طلاب</div><div class="kpi-v">${new Set(L.map(x => x.student)).size}</div></div></div>
    ${Object.entries(by).map(([m, xs]) => `<div class="section-title"><h2>${esc(m)}</h2></div><div class="list">${xs.map(x => `<div class="card item ${x.message ? 't-thx' : ''}"><div class="small">💐 ولي أمر <b>${esc(x.student)}</b> · ${esc(x.subject || '')} · ${esc(new Date(x.session_at).toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'numeric', timeZone: CAIRO_TZ }))}</div>${x.message ? `<div class="t-thx-msg">💌 «${esc(x.message)}»</div>` : ''}${tThxReplyHtml(x)}</div>`).join('')}</div>`).join('')}
    <p class="sub small mt">آخر 3 شهور. الكلام ده من قلب الأهالي — شكراً على تعبك 🌷</p>`);
}
// 🤍 رد واحد على الشكر — من جمل جاهزة بس (مفيش كتابة حرة)
function tThxReplyHtml(x) {
  if (x.reply) return `<div class="sub small mt">🤍 ردّك: «${esc(x.reply)}»</div>`;
  return x.options ? `<button class="btn btn-ghost sm mt" onclick="tThxReply(${jsq(x.session_id)})">🤍 ${tG('ردّي على الشكر')}</button>` : '';
}
function tThxReply(sid) {
  const x = (T.thanks || []).find(t => t.session_id === sid); if (!x?.options) return;
  openModal('🤍 ' + tG('ردّي على الشكر'), `<div class="sub small mb">${tG('اختاري')} رد — هيوصل لولي أمر <b>${esc(x.student)}</b> تحت تقرير الحصة. رد واحد بس لكل شكر.</div>
    <div class="list">${x.options.map(o => `<button class="card item t-thx-opt" onclick="tThxReplySend(${jsq(sid)}, '${o.code}')">${esc(o.text)}</button>`).join('')}</div>
    <p class="sub small mt">🔒 الردود جاهزة عشان الخصوصية — التواصل كله عن طريق الإشراف.</p>`);
}
async function tThxReplySend(sid, code) {
  if (T.preview) return showToast('ده عرض معاينة — المعلم هو اللي بيرد من حسابه');
  try { const { data, error } = await sb.rpc('tutor_thanks_reply', { p_session: sid, p_code: code }); if (error) throw error;
    const x = (T.thanks || []).find(t => t.session_id === sid); if (x) { x.reply = data; x.options = null; x.seen = true; }
    closeModal(); tutorRender(); showToast('ردّك وصل لولي الأمر 🤍');
  } catch (e) { showToast(dbError(e), true); }
}
async function tThanksSeen() {
  (T.thanks || []).forEach(x => x.seen = true); tutorRender();
  try { await sb.rpc('tutor_thanks_seen'); } catch (e) {}
}
/* ===== 🎯 تمرين بعد الحصة: صقّور بيعمل أسئلة من تقريرك → تراجعيها بضغطة → توصل للطالب في البوابة ===== */
function tPracticeHtml() {
  const pr = T.practice || [], drafts = pr.filter(x => x.status === 'draft'), res = pr.filter(x => x.status === 'approved' && (x.results || []).length).slice(0, 4);
  if (!drafts.length && !res.length) return '';
  const when = x => x.session_at ? new Date(x.session_at).toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'numeric', timeZone: CAIRO_TZ }) : '';
  return `<div class="card item t-prac">
    ${drafts.length ? `<div class="item-head"><div><b>🎯 ${drafts.length === 1 ? 'تمرين جاهز لطالبك' : `${drafts.length} تمارين جاهزة لطلابك`}</b>
      <div class="sub small">صقّور عمل أسئلة من تقريرك واتأكد من إجاباتها — راجعيها بضغطة وتوصل للطالب يحلها في البوابة 🧠</div>
      ${drafts.slice(0, 4).map(x => `<div class="small mt">📘 <b>${esc(x.students || '')}</b> — ${esc(x.title || x.subject || '')} <span class="sub">(${esc(when(x))})</span></div>`).join('')}</div>
      <button class="btn btn-brand sm" onclick="tPracticeReview(${jsq(drafts[0].id)})">راجعيه 👀</button></div>` : ''}
    ${res.length ? `<div class="${drafts.length ? 'mt' : ''}"><b class="small">🧠 نتايج التمارين</b>${res.map(x => (x.results || []).map(r => `<div class="small">${r.done >= r.total ? (r.score === r.total ? '🌟' : r.score >= r.total * 0.6 ? '👍' : '💪') : '⏳'} <b>${esc(r.name)}</b> — ${esc(x.title || '')}: <b class="num">${r.score}/${r.total}</b>${r.done < r.total ? ` <span class="sub">(لسه بيحل)</span>` : ''}</div>`).join('') + tPracMissed(x)).join('')}</div>` : ''}
  </div>`;
}
// ❗ أكتر سؤال الطلاب غلطوا فيه — يساعد المعلم يرجع للنقطة دي في الحصة الجاية
function tPracMissed(x) {
  const top = (x.qstats || []).filter(z => z.wrong > 0).sort((a, b) => b.wrong / b.n - a.wrong / a.n || b.wrong - a.wrong)[0];
  const q = top && (x.questions || [])[top.qi]; if (!q) return '';
  return `<div class="sub small" style="margin:2px 0 6px">❗ أكتر سؤال اتغلط فيه: «${esc(String(q.q || '').slice(0, 70))}» (${top.wrong} من ${top.n}) — ممكن ترجعيله أول الحصة الجاية</div>`;
}
function tPracticeReview(id) {
  const x = (T.practice || []).find(p => p.id === id); if (!x) return;
  window._prx = { id, keep: (x.questions || []).map(() => true) };
  const L = ['أ', 'ب', 'ج', 'د'], en = /[A-Za-z]{3}/.test((x.questions || [])[0]?.q || '');
  const okBox = 'margin:3px 0;padding:4px 8px;border-radius:8px;background:rgba(16,185,129,.15);font-weight:700';
  const body = q => { const t = q.type || 'mcq';
    if (t === 'match') return (q.left || []).map((l, k) => `<div class="small" style="${okBox}">${esc(l)} ↔ ${esc((q.right || [])[(q.answer || [])[k]] ?? '؟')} ✅</div>`).join('');
    if (t === 'order') { const used = new Set(q.answer || []), extra = (q.tokens || []).filter((_, k) => !used.has(k));
      return `<div class="small" style="${okBox}">${esc((q.answer || []).map(k => (q.tokens || [])[k]).join(' '))} ✅</div>${extra.length ? `<div class="sub small" dir="rtl">كلمات زيادة للتمويه: ${esc(extra.join('، '))}</div>` : ''}`; }
    if (t === 'type') return `<div class="small" style="${okBox}">${esc((q.accept || [])[0] || '')} ✅</div>${(q.accept || []).length > 1 ? `<div class="sub small" dir="rtl">ومقبول كمان: ${esc(q.accept.slice(1).join('، '))}</div>` : ''}`;
    return `${t === 'listen' && q.say ? `<div class="small" style="margin:3px 0">🔊 «${esc(q.say)}»</div>` : ''}${(q.options || []).map((o, k) => `<div class="small" style="margin:3px 0;padding:4px 8px;border-radius:8px;${k === q.answer ? 'background:rgba(16,185,129,.15);font-weight:700' : ''}">${en ? 'ABCD'[k] : L[k]}) ${esc(o)} ${k === q.answer ? '✅' : ''}</div>`).join('')}`; };
  const TL = { mcq: 'اختيار', tf: 'صح/غلط', fill: 'أكمل الفراغ', match: 'توصيل', order: 'ترتيب كلمات', type: 'كتابة', listen: 'استماع' };
  const qHtml = (q, i) => `<div class="card mb t-pq" id="pq${i}" style="padding:10px" dir="${en ? 'ltr' : 'rtl'}">
    <div class="row" style="justify-content:space-between;gap:8px;align-items:flex-start"><b>${i + 1}. ${esc(q.q)}</b>
      <span class="row" style="gap:6px;flex:none" dir="rtl"><span class="chip" style="font-size:11px;padding:2px 8px">${TL[q.type || 'mcq'] || ''}</span><button class="btn btn-ghost sm" onclick="tPracticeToggle(${i})" title="شيلي السؤال ده">🗑</button></span></div>
    ${body(q)}
    ${q.explain ? `<div class="sub small mt">💡 ${esc(q.explain)}</div>` : ''}</div>`;
  openModal('🎯 تمرين بعد الحصة', tG(`<div class="mb"><b>${esc(x.title || '')}</b><div class="sub small">${esc(x.students || '')} · ${esc(x.subject || '')}${x.topic ? ' · ' + esc(x.topic) : ''}</div></div>
    <div class="sub small mb">✅ صقّور عمل الأسئلة دي من تقريرك وحلّها تاني لوحده عشان يتأكد إن كل إجابة صح. راجعيها بسرعة: لو سؤال مش مناسب دوسي 🗑 يتشال.</div>
    ${(x.questions || []).map(qHtml).join('')}
    <div class="modal-foot" style="flex-wrap:wrap">
      <button class="btn btn-brand" onclick="tPracticeDecide('approve')">✅ تمام — ابعتيه للطالب</button>
      <button class="btn btn-ghost" onclick="tPracticeDecide('regen')">🔄 أسئلة تانية</button>
      <button class="btn btn-ghost" onclick="tPracticeDecide('reject')">مش محتاجين تمرين للحصة دي</button>
    </div>`));
}
function tPracticeToggle(i) {
  const st = window._prx; st.keep[i] = !st.keep[i];
  const el = document.getElementById('pq' + i); if (el) { el.style.opacity = st.keep[i] ? '' : '.35'; el.style.textDecoration = st.keep[i] ? '' : 'line-through'; }
}
async function tPracticeDecide(action) {
  const st = window._prx, x = (T.practice || []).find(p => p.id === st.id); if (!x) return;
  const kept = (x.questions || []).filter((_, i) => st.keep[i]);
  if (action === 'approve' && kept.length < 2) return showToast(tG('سيبي سؤالين على الأقل'), true);
  try {
    const { error } = await sb.rpc('tutor_practice_decide', { p_set: st.id, p_action: action, p_questions: action === 'approve' && kept.length !== (x.questions || []).length ? kept : null });
    if (error) throw error;
    closeModal(); await tutorRefresh();
    if (action === 'approve') tCelebrate({ big: '🎯', title: 'التمرين وصل للطالب ✓', sub: `${x.students || 'الطالب'} هيلاقيه في البوابة بتاعته — وهتشوفي نتيجته هنا 🌷` });
    else if (action === 'regen') showToast('⏳ صقّور بيعمل أسئلة جديدة — هتلاقيها هنا كمان دقيقة');
    else showToast('تمام ✓');
  } catch (e) { showToast(dbError(e), true); }
}
/* ===== 📸 واجبات الطلاب: الطالب بيرفع صورة/صوت الحل من بوابته → تصحّحيه هنا بضغطة ===== */
function tHwHtml() {
  const L = T.hw || [], pend = L.filter(x => x.status === 'submitted');
  // u176: الواجبات ليها مكان ثابت دايماً (حتى لو مفيش جديد) — علشان المعلم يعرف يلاقيها
  if (!pend.length) return `<div class="card item t-hw t-hw-idle"><div class="item-head"><div><b>📸 واجبات الطلاب</b>
      <div class="sub small">${L.length ? `مفيش واجب جديد — آخر واجب اتصحّح ${esc(tHwWhen(L[0].reviewed_at || L[0].submitted_at))}` : 'لما تكتبي الواجب في تقرير الحصة، الطالب بيرفع حلّه من بوابته ويظهر هنا تصحّحيه بضغطة.'}</div></div>
      <button class="btn btn-ghost sm" onclick="tHwAll()">📂 كل الواجبات${L.length ? ` (${L.length})` : ''}</button></div></div>`;
  return `<div class="card item t-hw"><div class="item-head"><div><b>📸 ${pend.length === 1 ? 'واجب جديد مستني تصحيحك' : `${pend.length} واجبات مستنية تصحيحك`}</b>
      <div class="sub small">الطلاب رفعوا حل الواجب من البوابة — بصّي عليه ودوسي ✅ أو ✏️، والأسرة هتشوف ردّك 🌷</div>
      ${pend.slice(0, 4).map(x => `<div class="small mt" style="cursor:pointer" onclick="tHwOpen(${jsq(x.id)})">📘 <b>${esc(x.student || '')}</b> — ${esc(x.subject || '')} <span class="sub">(${esc(tHwWhen(x.scheduled_at))} · ${(x.files || []).length} ${(x.files || []).length === 1 ? 'ملف' : 'ملفات'})</span></div>`).join('')}</div>
    <div style="display:flex;flex-direction:column;gap:6px"><button class="btn btn-brand sm" onclick="tHwOpen(${jsq(pend[0].id)})">صحّحيه 👀</button><button class="btn btn-ghost sm" onclick="tHwAll()">📂 الكل</button></div></div></div>`;
}
// 📂 كل الواجبات: المستنية + اللي اتصحّحت آخر أسبوعين، ومعاها شرح بسيط الواجب بيوصل إزاي
function tHwAll() {
  const L = T.hw || [], st = { submitted: ['🟠 مستني تصحيحك', 'b-pending'], ok: ['✅ اتصحّح', 'b-done'], redo: ['✏️ طلبتي تعديل', 'b-rev'] };
  openModal('📸 واجبات الطلاب', `<div class="card item small t-hw-help">
      <b>الواجب بيوصلك إزاي؟</b>
      <div class="mt">1️⃣ ${tg2('تكتب', 'تكتبي')} الواجب في <b>تقرير الحصة</b> (خانة «الواجب»).<br>2️⃣ الطالب بيلاقيه في بوابته، يحلّه في الكراسة ويرفع صورة أو تسجيل صوت.<br>3️⃣ بيظهر هنا وفي الصفحة الرئيسية، و${tg2('تصحّحه', 'تصحّحيه')} بـ ✅ أو ✏️ — والأسرة بتشوف ردّك.<br>📲 لو الطالب بعته على الواتساب، الإشراف بيرفعه هنا بدله.</div></div>
    ${L.length ? `<div class="list mt">${L.map(x => `<div class="card item" style="cursor:pointer" onclick="closeModal(); tHwOpen(${jsq(x.id)})"><div class="item-head"><div><b>${esc(x.student || '')}</b> <span class="sub small">— ${esc(x.subject || '')} · حصة ${esc(tHwWhen(x.scheduled_at))}</span>
      ${x.homework ? `<div class="sub small">✍️ ${esc(String(x.homework).slice(0, 80))}</div>` : ''}</div><span class="badge ${(st[x.status] || [])[1] || ''}">${(st[x.status] || [x.status])[0]}</span></div></div>`).join('')}</div>`
      : '<div class="card empty mt">لسه مفيش واجبات اترفعت.<br><span class="small">أول ما طالب يرفع حل واجب هيظهر هنا ويوصلك تنبيه 🔔</span></div>'}
    <p class="sub small mt">بيظهر هنا الواجبات المستنية + اللي اتصحّحت آخر أسبوعين.</p>`);
}
function tg2(m, f) { return (T.me && T.me.gender === 'm') ? m : f; }
const tHwWhen = at => at ? new Date(at).toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'numeric', timeZone: CAIRO_TZ }) : '';
const tHwKind = f => /\.(mp3|m4a|aac|webm|ogg|wav|mp4)$/i.test(f) ? 'audio' : /\.pdf$/i.test(f) ? 'pdf' : 'img';
async function tHwOpen(id) {
  const x = (T.hw || []).find(h => h.id === id); if (!x) return;
  window._thw = { id, st: x.status === 'redo' ? 'redo' : 'ok' };
  openModal('📸 واجب ' + (x.student || ''), `<div class="sub small mb">${esc(x.subject || '')} · حصة ${esc(tHwWhen(x.scheduled_at))}${x.via === 'supervisor' ? ' · 📲 وصل على الواتساب والإشراف رفعه' : ''}</div>
    ${x.homework ? `<div class="card mb" style="padding:10px"><b class="small">✍️ الواجب كان:</b><div class="small">${esc(x.homework)}</div></div>` : ''}
    ${x.note ? `<div class="card mb" style="padding:10px"><b class="small">💬 ${x.via === 'supervisor' ? 'ملاحظة الإشراف' : 'الطالب كتب'}:</b><div class="small">${esc(x.note)}</div></div>` : ''}
    <div id="thw-files" class="t-hw-files"><div class="sub small">⏳ بيحمّل الملفات…</div></div>
    <div class="field mt"><label>${tG('ردّك')} (${tG('اختياري — بيظهر للطالب والأسرة')})</label><div class="hint" style="margin:-2px 0 6px">🔒 ممنوع أي أرقام تليفون أو حسابات أو لينكات — الرد بيعدّي على الإشراف، والنظام بيرفضه تلقائياً</div><textarea id="thw-note" class="input" rows="2" placeholder="مثال: شاطر جداً 👏 — بس راجع مسألة 3">${esc(x.tutor_note || '')}</textarea></div>
    <div class="modal-foot" style="flex-wrap:wrap">
      <button class="btn btn-brand" onclick="tHwReview('ok')">✅ تمام</button>
      <button class="btn btn-ghost" onclick="tHwReview('redo')">✏️ محتاج تعديل</button>
    </div>`);
  try {
    const { data, error } = await sb.storage.from('homework').createSignedUrls(x.files || [], 3600); if (error) throw error;
    const el = document.getElementById('thw-files'); if (!el) return;
    el.innerHTML = (data || []).map(f => { const k = tHwKind(f.path || ''); if (!f.signedUrl) return '';
      return k === 'audio' ? `<audio controls preload="metadata" src="${esc(f.signedUrl)}" style="width:100%;margin:4px 0"></audio>`
        : k === 'pdf' ? `<a class="btn btn-ghost sm" target="_blank" rel="noopener" href="${esc(f.signedUrl)}">📄 افتح الملف</a>`
        : `<a href="${esc(f.signedUrl)}" target="_blank" rel="noopener"><img src="${esc(f.signedUrl)}" alt="حل الواجب" loading="lazy"></a>`; }).join('') || ((x.files || []).length ? '<div class="neg small">⚠️ الملف موجود بس مش قادر يفتح دلوقتي — اقفلي وافتحي تاني، ولو فضل كده بلّغي الإشراف</div>' : '<div class="sub small">مفيش ملفات</div>');
  } catch (e) { const el = document.getElementById('thw-files'); if (el) el.innerHTML = `<div class="neg small">مش قادر أفتح الملفات: ${esc(e.message || String(e))}</div>`; }
}
async function tHwReview(st) {
  if (T.preview) return showToast('ده عرض معاينة — المعلم هو اللي بيصحّح من حسابه');
  const s = window._thw, x = (T.hw || []).find(h => h.id === s?.id); if (!x) return;
  const note = document.getElementById('thw-note')?.value || '';
  if (st === 'redo' && !note.trim()) return showToast(tG('اكتبيله المطلوب يعدّله في خانة الرد'), true);
  try {
    const { error } = await sb.rpc('tutor_hw_review', { p_sub: x.id, p_status: st, p_note: note }); if (error) throw error;
    closeModal(); await tutorRefresh();
    const nx = (T.hw || []).find(h => h.status === 'submitted');
    if (nx) { showToast('اتصحّح ✓ — ده اللي بعده'); tHwOpen(nx.id); }
    else tCelebrate({ big: st === 'ok' ? '✅' : '✏️', title: st === 'ok' ? 'الواجب اتصحّح ✓' : 'طلب التعديل وصل ✓', sub: `${x.student || 'الطالب'} والأسرة هيشوفوا ردّك في البوابة 🌷` });
  } catch (e) { showToast(dbError(e), true); }
}
/* ===== لحظات الإنجاز (زي ديولينجو): 🔥 السلسلة فوق + 🎯 مهام النهارده + 🎉 احتفال ===== */
function tStreakPill() {
  const n = T.ach?.streak || 0, host = document.querySelector('#view-tutor .top-actions'); if (!host) return;
  let el = document.getElementById('t-streak');
  if (!el) { el = document.createElement('button'); el.id = 't-streak'; el.className = 'btn btn-ghost icon t-streak'; el.onclick = () => { T.achOpen = true; T.tab = 'today'; tutorRender(); document.querySelector('.t-ach')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }; host.prepend(el); }
  el.innerHTML = `🔥<b>${n}</b>`; el.title = `${n} تقرير ورا بعض في وقتهم`; el.classList.toggle('cold', !n);
}
function tQuests() {
  const today = dateStr(new Date()), tmr = dateStr(new Date(Date.now() + 864e5));
  const occ = tOcc(T.week || []).filter(x => !tCancelled(x));
  const todaySt = occ.filter(x => dateStr(new Date(x.scheduled_at)) === today && tStarted(x));
  const tmrS = occ.filter(x => dateStr(new Date(x.scheduled_at)) === tmr && x.status === 'scheduled');
  const q = [];
  if (todaySt.length) q.push({ i: '📝', t: 'اكتبي تقارير حصص النهارده', d: todaySt.filter(x => tRepFor(x)).length, n: todaySt.length });
  if (tmrS.length) q.push({ i: '👍', t: 'أكدي حصص بكرة', d: tmrS.filter(x => (T.acks || new Set()).has(x.id) || (x.rows || []).some(r => (T.acks || new Set()).has(r.id))).length, n: tmrS.length });
  // 📌 بكرة فاضي في الجدول بس نفس اليوم الأسبوع اللي فات كان فيه حصص → سجّلي حصص بكرة
  const wk = dateStr(new Date(Date.now() - 6 * 864e5)), lastW = occ.filter(x => dateStr(new Date(x.scheduled_at)) === wk).length;
  let skip = false; try { skip = localStorage.getItem('tq_none_' + tmr) === '1'; } catch (e) {}
  if (!tmrS.length && lastW && !T.preview) q.push({ i: '📌', t: `سجّلي حصص بكرة (الأسبوع اللي فات كان عندك ${lastW})`, d: skip ? 1 : 0, n: 1, go: 'tutorPickForAdd()', none: tmr });
  const prD = (T.practice || []).filter(x => x.status === 'draft');
  if (prD.length) q.push({ i: '🎯', t: `راجعي تمارين الطلاب (${prD.length})`, d: 0, n: 1, go: `tPracticeReview(${jsq(prD[0].id)})` });
  const hwP = (T.hw || []).filter(x => x.status === 'submitted');
  if (hwP.length) q.push({ i: '📸', t: `صحّحي واجبات الطلاب (${hwP.length})`, d: 0, n: 1, go: `tHwOpen(${jsq(hwP[0].id)})` });
  if (T.ach?.month && !T.ach.month.avail_fresh) q.push({ i: '📅', t: 'حدّثي مواعيدك المتاحة', d: 0, n: 1, go: "T.tab='avail'; tutorRender()" });
  return q;
}
function tQuestsHtml() {
  const q = tQuests(); if (!q.length) return '';
  const all = q.every(x => x.d >= x.n);
  if (all) { const k = 'tq_done_' + dateStr(new Date()); let seen = false; try { seen = localStorage.getItem(k); localStorage.setItem(k, '1'); } catch (e) {}
    if (!seen) setTimeout(() => tCelebrate({ big: '✨', title: 'يومك كامل!', sub: 'خلصتي كل مهام النهارده — تسلم إيدك 🌷' }), 400); }
  return `<div class="card item t-quests"><div class="item-head"><b>🎯 مهام النهارده</b>${all ? '<span class="badge b-done">يومك كامل ✨</span>' : ''}</div>
    ${q.map(x => { const p = Math.min(100, Math.round(x.d / x.n * 100)), ok = x.d >= x.n;
      return `<div class="t-q ${ok ? 'ok' : ''}" ${x.go && !ok ? `onclick="${x.go}" style="cursor:pointer"` : ''}><span class="t-q-i">${ok ? '✅' : x.i}</span><div class="t-q-b"><div class="small">${esc(x.t)}</div>
        <div class="t-q-bar"><span style="width:${p}%"></span><em>${x.d}/${x.n}</em></div>${x.none && !ok ? `<a href="#" class="sub small" onclick="event.stopPropagation(); event.preventDefault(); try{localStorage.setItem('tq_none_${x.none}','1')}catch(e){}; tutorRender()">مفيش حصص بكرة</a>` : ''}</div></div>`; }).join('')}</div>`;
}
async function tCelebrateReport() {
  const n = T.ach?.streak || 0, q = tQuests(), left = q.filter(x => x.d < x.n).length;
  const msgs = ['تسلم إيدك 🌷', 'برافو عليكي 👏', 'شغل جميل 💙', 'كده الأهالي مطمنين 🌟'];
  tCelebrate({ big: n >= 2 ? '🔥' : '📝', num: n >= 2 ? n : null, title: n >= 2 ? `${n} تقرير ورا بعض في وقتهم!` : 'التقرير وصل!',
    sub: (n && [3, 5, 10, 20, 30, 50, 100].includes(n) ? '🏅 رقم جديد! ' : '') + msgs[Math.floor(Math.random() * msgs.length)] + (left ? ` — فاضل ${left === 1 ? 'مهمة واحدة' : left + ' مهام'} النهارده` : '') });
}
function tCelebrate({ big, num, title, sub, btn }) {
  document.getElementById('t-cel')?.remove();
  const el = document.createElement('div'); el.id = 't-cel'; el.className = 't-cel';
  const colors = ['#ff9600', '#58cc02', '#1cb0f6', '#ff4b4b', '#ce82ff', '#ffc800'];
  el.innerHTML = `<div class="t-cel-conf">${Array.from({ length: 36 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${colors[i % 6]};animation-delay:${(Math.random() * .6).toFixed(2)}s;animation-duration:${(1.6 + Math.random()).toFixed(2)}s"></i>`).join('')}</div>
    <div class="t-cel-card"><div class="t-cel-big">${big}${num != null ? `<span>${num}</span>` : ''}</div><div class="t-cel-t">${esc(title)}</div><div class="t-cel-s">${esc(sub || '')}</div>
    <button class="btn btn-brand t-cel-btn">${esc(btn || 'كمّلي')}</button></div>`;
  el.onclick = () => el.remove(); document.body.appendChild(el);
  try { navigator.vibrate?.([30, 40, 60]); } catch (e) {}
  if (window.tGNode && T.me?.gender === 'm') try { tGNode(el); } catch (e) {}
  setTimeout(() => el.remove(), 6000);
}
/* 📣 "جديد في البوابة" — كارت إعلان لحد ما المعلم يدوس تمام */
const ANN_CTA = {
  tutor: { add: ['📌 سجّلي حصة دلوقتي', 'tutorPickForAdd()'], ach: ['🏅 وريني إنجازاتي', "T.achOpen=true; tutorTab('today'); setTimeout(()=>document.querySelector('.t-ach')?.scrollIntoView({behavior:'smooth',block:'center'}),200)"],
    avail: ['🗓️ مواعيدي', "tutorTab('avail')"], link: ['🔗 ضيفي لينكي الثابت', 'tLinkAll()'], students: ['🎒 طلابي', "tutorTab('students')"], money: ['💰 حسابي', "tutorTab('money')"], alerts: ['🔔 فعّلي التذكير وجرّبي الرنّة', 'tutorAlertsPanel()'] },
  parent: { kids: ['🎒 شوفوا الأبناء', "parentTab('kids')"], money: ['💳 الحساب', "parentTab('money')"], sess: ['📅 الحصص', "parentTab('sess')"], alerts: ['🔔 فعّلوا التنبيهات', 'parentAlertsPanel()'] },
};
function annCardHtml(a, who) {
  const c = (ANN_CTA[who] || {})[a.cta], seen = who === 'tutor' ? `annSeen(${jsq(a.id)}, 'tutor')` : `annSeen(${jsq(a.id)}, 'parent')`;
  return `<div class="occ-card ann-card" data-occ="${esc(a.id)}"><div class="ann-tag">جديد ✨</div>
    <div class="occ-emoji">${esc(a.emoji || '📣')}</div><div class="occ-title">${esc(a.title)}</div>
    <div class="occ-msg" style="white-space:pre-line;text-align:right">${esc(a.body)}</div>
    <div class="actions" style="justify-content:center;margin-top:12px">${c ? `<button class="btn btn-brand sm" onclick="${seen}; ${c[1]}">${c[0]}</button>` : ''}
      <button class="btn btn-ghost sm" onclick="${seen}">تمام 👍</button></div></div>`;
}
async function annSeen(id, who) {
  const el = document.querySelector(`[data-occ="${id}"]`); if (el) { el.classList.add('occ-out'); setTimeout(() => el.remove(), 300); }
  if (who === 'tutor') { T.ann = (T.ann || []).filter(a => a.id !== id); if (!T.preview) try { await sb.rpc('tutor_announcement_seen', { p_id: id }); } catch (e) {} }
  else { P.ann = (P.ann || []).filter(a => a.id !== id); try { await sb.rpc('parent_announcement_seen', { p_token: P.token, p_id: id }); } catch (e) {} }
}
function tSetupCard() {
  if (T.preview) return '';
  const iosNeed = isIOS && !isStandalone(), andInst = !isIOS && !isStandalone() && /Android/i.test(navigator.userAgent);
  if (iosNeed) return `<div class="card item t-setup"><b>📲 خطوة مهمة: ثبّتي البوابة على الشاشة الرئيسية</b><div class="sub small">على الآيفون، التذكيرات قبل الحصة مش بتوصل غير لو البوابة متثبتة كتطبيق.</div><button class="btn btn-brand sm mt" onclick="tutorSetupPanel()">وريني إزاي (3 خطوات)</button></div>`;
  if (T.pushOff) return `<div class="card item t-setup"><b>🔕 الإشعارات مقفولة على الموبايل ده</b><div class="sub small">فعّليها عشان يوصلك تذكير قبل كل حصة بـ 15 دقيقة وتذكير بتقرير الحصة.</div><div class="actions mt"><button class="btn btn-brand sm" onclick="tutorAlertsPanel()">🔔 فعّلي الإشعارات</button>${andInst ? `<button class="btn btn-ghost sm" onclick="tutorInstall()">📲 ثبّتي التطبيق</button>` : ''}</div></div>`;
  if (andInst && tInstallEvt) return `<div class="card item t-setup"><b>📲 ثبّتي البوابة كتطبيق</b><div class="sub small">هتفتح من أيقونة على الموبايل من غير المتصفح.</div><button class="btn btn-brand sm mt" onclick="tutorInstall()">ثبّتي دلوقتي</button></div>`;
  return '';
}
function tutorSetupPanel() {
  if (T.preview) return;
  if (isIOS && !isStandalone()) return openModal('📲 تثبيت البوابة على الآيفون', `<p>عشان يوصلك <b>تذكير قبل كل حصة</b> حتى والموبايل مقفول:</p>
    <ol class="steps"><li>افتحي البوابة في <b>Safari</b> (مش من جوه الواتساب — دوسي على اللينك ← "فتح في Safari").</li>
      <li>دوسي زرار المشاركة <b>⬆︎</b> اللي تحت.</li><li>انزلي واختاري <b>"إضافة إلى الشاشة الرئيسية"</b> ← "إضافة".</li>
      <li>افتحي البوابة من <b>الأيقونة الجديدة</b> وسجّلي دخول، وهيظهرلك زرار تفعيل الإشعارات.</li></ol>`);
  return tutorAlertsPanel();
}

/* ----- 📊 أدائي (المعلمة بتشوف أرقامها هي بس) ----- */
function tPerfCard() {
  if (T.preview) return '';
  if (!T.perf || T.perf.k !== T.month) { if (!T.perfLoading) { T.perfLoading = true; const mr = tMonthRange(T.month), k = T.month;
      sb.rpc('tutor_perf', { p_from: mr.from.toISOString(), p_to: mr.to.toISOString() }).then(({ data }) => { T.perf = { k, r: (data || [])[0] || null }; T.perfLoading = false; if (T.tab === 'money') tutorRender(); }).catch(() => { T.perfLoading = false; }); }
    return ''; }
  const r = T.perf.r; if (!r || !r.done_n) return '';
  const p = (a, b) => b ? Math.round(a / b * 100) : null, rep = p(r.rep_n, r.done_n), ont = p(r.rep_ontime, r.rep_n), ack = p(r.ack_n, r.ack_base), hw = p(r.hw_n, r.done_n);
  const cell = (l, v, ok, sub) => `<div><small>${l}</small><b class="${v == null ? '' : ok ? 'pos' : 'warn-txt'}">${v == null ? '—' : v + '%'}</b>${sub ? `<span class="sub small">${sub}</span>` : ''}</div>`;
  const tips = [rep != null && rep < 90 && 'اكتبي تقرير كل حصة — ده اللي بيوصل لولي الأمر', ont != null && ont < 80 && 'حاولي تكتبي التقرير بعد الحصة على طول', ack != null && ack < 80 && 'دوسي «تمام» على تذكير الحصة', hw != null && hw < 70 && 'علّمي على واجب الحصة اللي فاتت في التقرير'].filter(Boolean);
  return `<div class="section-title"><h2>📊 أداءك الشهر ده</h2></div>
    <div class="card item"><div class="tp-grid">
      ${cell('تقارير اتكتبت', rep, rep >= 90, `${r.rep_n} من ${r.done_n}`)}${cell('التقرير في ميعاده', ont, ont >= 80, 'خلال ساعتين')}
      ${cell('أكدتي التذكير', ack, ack >= 80, r.ack_base ? `${r.ack_n} من ${r.ack_base}` : '')}${cell('متابعة الواجب', hw, hw >= 70, '')}
      <div><small>اعتذارات</small><b class="${r.t_cancel ? 'warn-txt' : 'pos'}">${r.t_cancel}</b><span class="sub small">${r.t_cancel ? '' : 'ممتاز 👏'}</span></div>
      <div><small>طلابك</small><b>${r.students}</b><span class="sub small">${fmtU(r.done_min / 60)} حصة</span></div></div>
      ${tips.length ? `<div class="small mt">💡 ${tips.join(' · ')}</div>` : '<div class="small mt pos">🌟 شغل ممتاز — كملي كده</div>'}
      <p class="sub small" style="margin:6px 0 0">الأرقام دي ليكي انتي بس، ومحدش من زمايلك بيشوفها.</p></div>`;
}

/* ----- 📋 كشف حساب المعلمة (رسالة جاهزة تتنسخ وتتبعت للإشراف — في أي وقت في الشهر) ----- */
function tutorStatement(detailed) {
  const mr = tMonthRange(T.month), now = new Date(), cur = T.month === 0;
  const fmtD = d => d.toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
  const dayS = iso => new Date(iso).toLocaleDateString('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'numeric', timeZone: CAIRO_TZ });
  // الحصص المؤكدة (الإشراف سجلها "تمت") + اللي عدّت ومستنية تأكيد — المجموعة لقاء واحد
  // الحصة بتتحسب لو الإشراف سجلها "تمت" أو المعلمة كتبت تقريرها (حضر). اللي عدّت من غير تقرير بتظهر لوحدها ومش بتتحسب.
  const passed = s => Date.now() >= new Date(s.scheduled_at).getTime() + (s.duration_minutes || 60) * 60e3;
  const rows = T.monthRows.filter(s => s.status === 'done' || ((s.status === 'scheduled' || s.status === 'in_progress') && passed(s)));
  const seen = new Set(), done = {}, missing = [];
  rows.sort((a, b) => a.scheduled_at < b.scheduled_at ? -1 : 1).forEach(s => {
    const ok = s.status === 'done', r = ok ? null : tRepFor(s);
    const occ = (s.group_key || s.id) + '@' + s.scheduled_at;
    if (!ok && !r) { if (!seen.has(occ)) { seen.add(occ); missing.push(`• ${s.group_key ? '👥 ' + (s.group_name || 'مجموعة') : s.student_name}${s.subject ? ' — ' + s.subject : ''}: ${dayS(s.scheduled_at)}`); } return; }
    if (!ok && !r.attended) return; // التقرير بيقول الطالب ماحضرش
    const mins = ok ? tMins(s) : (r.minutes || s.duration_minutes || 60);
    const amt = ok ? Number(s.tutor_charge_egp || 0) : Number(s.tutor_cost_egp || 0) * mins / 60;
    const key = s.group_key ? 'g:' + (s.group_name || s.group_key) : s.student_id + '|' + (s.subject || '');
    const x = done[key] ||= { who: s.group_key ? `👥 ${s.group_name || 'مجموعة'}` : s.student_name, subj: s.subject || '', mins: 0, amt: 0, rates: new Set(), list: [] };
    x.amt += amt;
    if (!seen.has(occ)) { seen.add(occ); x.mins += mins; x.list.push(`   - ${dayS(s.scheduled_at)}: ${durLabel(mins)}`); }
    if (!s.group_key && Number(s.tutor_cost_egp)) x.rates.add(Math.round(Number(s.tutor_cost_egp)));
  });
  const list = Object.values(done).sort((a, b) => b.mins - a.mins);
  const total = list.reduce((a, x) => a + x.amt, 0), units = list.reduce((a, x) => a + x.mins, 0) / 60;
  const lines = list.map(x => { const rate = x.rates.size === 1 ? [...x.rates][0] : null;
    return `• ${x.who}${x.subj ? ' — ' + x.subj : ''}: ${nSess(x.mins / 60)}${rate ? ` × ${fmt(rate)} ج` : ''} = ${fmt(x.amt, 2)} ج` + (detailed ? '\n' + x.list.join('\n') : ''); }).join('\n');
  const paid = T.payouts.filter(p => p.period_start && new Date(p.period_start) >= new Date(mr.from.getTime() - 864e5) && new Date(p.period_start) < mr.to).reduce((a, p) => a + Number(p.total_egp), 0);
  const end = cur ? now : new Date(mr.to.getTime() - 864e5);
  const text = `📋 كشف حصص — ${T.me.name}
الفترة: من ${fmtD(mr.from)} ${cur ? 'لحد النهارده ' + fmtD(end) : 'لـ ' + fmtD(end)}

${list.length ? `الحصص (${nSess(units)}):\n${lines}` : 'لسه مفيش حصص متسجلة'}

💰 الإجمالي: ${fmt(total, 2)} ج${paid ? `\n✔️ اتحوّل عن الفترة: ${fmt(paid, 2)} ج\n📌 الباقي: ${fmt(Math.max(0, total - paid), 2)} ج` : ''}${missing.length ? `\n\n⚠️ حصص في الجدول من غير تقرير (مش محسوبة — اتعملت ولا لأ؟):\n${missing.join('\n')}` : ''}
(الساعة = حصة، ونص الساعة = نص حصة)`;
  window._tsText = text;
  openModal(detailed ? '📋 كشف حسابي بالتفصيل' : '📋 كشف حسابي', `<div class="msg-preview">${esc(text)}</div>
    <div class="modal-foot" style="flex-wrap:wrap">${T.me.group ? `<button class="btn btn-wa" onclick="copyAndOpen(window._tsText, ${jsq(T.me.group)}); closeModal()">💬 انسخي وابعتيه لجروب الإشراف</button>` : ''}
      <button class="btn btn-ghost" onclick="copyText(window._tsText,'اتنسخ ✓')">📋 نسخ</button>
      <button class="btn btn-ghost" onclick="tutorStatement(${!detailed})">${detailed ? 'ملخص بس' : 'بالتفصيل'}</button></div>
    <p class="sub small">الكشف محسوب من تقاريرك، من أول الشهر لحد النهارده، وتقدري تبعتيه في أي وقت. أي حصة من غير تقرير مش بتتحسب — اكتبي تقريرها من "حصصي" وهتدخل الكشف على طول. ولو فيه حصة مش في الجدول اطلبي "حصة إضافية".</p>`);
}

/* ===== مواعيدي المتاحة: قالب أسبوعي + أوقات "مشغولة" من غير تفاصيل ===== */
const T_WD = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];
const tAvailTid = () => T.preview || T.me?.id;
async function tAvailLoad() {
  const tid = tAvailTid(); if (!tid) return;
  const keep = T.gridDirty || T._gridSaving; // فيه تعديل لسه بيتحفظ — مانرجعش القديم فوقه
  try {
    const [a, b, u] = await Promise.all([
      keep ? null : q(sb.from('tutor_availability').select('*').eq('tutor_id', tid).order('weekday').order('start_time')),
      q(sb.from('tutor_busy').select('*').eq('tutor_id', tid).gte('ends_at', new Date().toISOString()).order('starts_at')),
      sb.rpc('tutor_availability_updated', { p_tutor: T.preview || null })]);
    if (!keep) { T.avail = a; T.availAt = u.data ? new Date(u.data) : null; if (T._gridTid !== tid) { T._gridTid = tid; T.gridHist = []; T.grid = null; } }
    T.busy = b;
  } catch (e) { T.avail = T.avail || []; T.busy = T.busy || []; }
}
const tHM = t => (t || '').slice(0, 5);
function tHM12(t) { const [h, m] = tHM(t).split(':').map(Number); const p = h < 12 ? 'ص' : 'م'; const hh = h % 12 || 12; return `${hh}${m ? ':' + String(m).padStart(2, '0') : ''} ${p}`; }
function tFeatAvailCard(o) { // كارت "جديد ✨" بزرار يودّي على مواعيدي على طول
  return `<div class="occ-card" data-occ="${esc(o.id)}">
    <div class="occ-emoji">${esc(o.emoji || '✨')}</div>
    <div class="occ-title">${esc(o.title)}</div>
    <div class="occ-msg">${esc(o.message)}</div>
    <div class="actions" style="justify-content:center;margin-top:12px">
      ${o.kind === 'feature_newstu' ? `<button class="btn btn-brand sm" onclick="tutorOccSeen(${jsq(o.id)}); tutorTab('students')">🎒 وريني فين</button>`
        : `<button class="btn btn-brand sm" onclick="tutorOccSeen(${jsq(o.id)}); tutorTab('avail')">🗓️ سجّلي مواعيدك دلوقتي</button>`}
      <button class="btn btn-ghost sm" onclick="tutorOccSeen(${jsq(o.id)})">${o.kind === 'feature_newstu' ? 'تمام 👍' : 'بعدين'}</button></div>
  </div>`;
}
function tAvailNudgeHtml() {
  if (T.preview || !T.avail) return '';
  if ((T.occ || []).some(o => o.kind === 'feature_avail')) return '';
  if (!T.avail.length) return `<div class="card item"><b>🗓️ سجّلي مواعيدك المتاحة</b><div class="sub small">مرة واحدة بس: الأيام والساعات اللي تقدري تاخدي فيها حصص. كده الإشراف يعرض عليكي حصص في الأوقات اللي تناسبك من غير ما يسألك كل مرة.</div>
    <div class="actions mt"><button class="btn btn-brand sm" onclick="tutorTab('avail')">سجّلي مواعيدك</button></div></div>`;
  if (T.availAt && Date.now() - T.availAt.getTime() < 30 * 864e5) return '';
  return `<div class="card item"><b>🗓️ مواعيدك المتاحة لسه زي ما هي؟</b><div class="sub small">${esc(tAvailSummary())}</div>
    <div class="actions mt"><button class="btn btn-brand sm" onclick="tAvailTouch()">✅ أيوه زي ما هي</button><button class="btn btn-ghost sm" onclick="tutorTab('avail')">✏️ عدّلي</button></div></div>`;
}
function tAvailSummary() {
  const by = {}; (T.avail || []).forEach(a => (by[a.weekday] ||= []).push(`${tHM12(a.start_time)}–${tHM12(a.end_time)}`));
  return Object.keys(by).map(d => `${T_WD[d]}: ${by[d].join('، ')}`).join(' · ') || 'لسه مفيش مواعيد';
}
async function tAvailTouch(silent) {
  if (T.preview) return;
  try { await sb.rpc('tutor_availability_touch'); T.availAt = new Date(); if (!silent) showToast('تمام ✅ شكراً'); tutorRender(); } catch (e) { showToast(dbError(e), true); }
}
/* جدول أسبوعي بالمربعات: كل مربع = ساعة؛ دوسة تخليه متاح/مش متاح، والحفظ تلقائي */
const T_H0 = 8, T_H1 = 24; // من 8 الصبح لـ 12 بالليل
const T_DORDER = [6, 0, 1, 2, 3, 4, 5]; // السبت → الجمعة
const tHourLbl = h => { const hh = h % 12 || 12; return `${hh}${h < 12 ? 'ص' : h === 12 ? 'ظ' : 'م'}`; };
function tGridFromAvail() {
  const g = new Set();
  (T.avail || []).forEach(a => { const s = tHM(a.start_time), e = tHM(a.end_time); const sh = +s.slice(0, 2) + (+s.slice(3) / 60), eh = e === '00:00' ? 24 : +e.slice(0, 2) + (+e.slice(3) / 60);
    for (let h = T_H0; h < T_H1; h++) if (sh < h + 1 && eh > h) g.add(a.weekday + '-' + h); });
  return g;
}
function tGridSessions() { // حصص الأسبوع الجاي على الجدول (يوم-ساعة بتوقيت القاهرة)
  const m = {}, now = Date.now(), lim = now + 7 * 864e5;
  const fmt = new Intl.DateTimeFormat('en-US', { timeZone: CAIRO_TZ, weekday: 'short', hour: 'numeric', hourCycle: 'h23' });
  const WD = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  tOcc(T.week || []).filter(s => !tCancelled(s)).forEach(s => { const st = new Date(s.scheduled_at).getTime(); if (st < now - 3600e3 || st > lim) return;
    for (let t = st; t < st + tDur(s) * 60e3; t += 30 * 60e3) { const p = Object.fromEntries(fmt.formatToParts(new Date(t)).map(x => [x.type, x.value])); m[WD[p.weekday] + '-' + (+p.hour % 24)] = s.group_key ? (s.group_name || 'مجموعة') : s.student_name; } });
  return m;
}
function tAvailHtml() {
  if (!T.grid || !T.gridDirty) T.grid = tGridFromAvail();
  const ses = T.gridSes = tGridSessions(), hrs = []; for (let h = T_H0; h < T_H1; h++) hrs.push(h);
  return `<div class="card item avail-help"><b>🗓️ إمتى تقدري تاخدي حصص كل أسبوع؟</b>
      <div class="sub small">دوسي على المربعات اللي تناسبك تبقى <span class="pos"><b>خضرا</b></span>، ودوسي تاني تشيليها. دوسة على <b>اسم اليوم</b> تعلّم اليوم كله، ودوسة على <b>الساعة</b> تعلّمها في كل الأيام. ولو عايزة تعلّمي كذا مربع مرة واحدة: <b>اضغطي على مربع شوية لحد ما يهتز وبعدين حرّكي صباعك</b>. بيتحفظ لوحده.<br>المربعات <b>الزرقا 📚</b> فيها حصص أكاديمية بالفعل، ودي بتتحسب من وقتك المتاح وبتفضل زي ما هي لما تسحبي عليها.</div></div>
    <div id="avail-miss">${tGridMissHtml()}</div>
    <div class="avail-wrap"><table class="avail-grid" id="avail-grid"><thead><tr><th></th>${T_DORDER.map(d => `<th onclick="tGridDay(${d})">${T_WD[d]}</th>`).join('')}</tr></thead>
      <tbody>${hrs.map(h => `<tr><th onclick="tGridHour(${h})">${tHourLbl(h)}</th>${T_DORDER.map(d => { const k = d + '-' + h; return `<td data-k="${k}" class="${tGridCls(k)}" title="${esc(tGridTitle(k))}" onclick="tGridTap('${k}')">${ses[k] ? '📚' : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
    <div class="avail-legend small"><span><i class="lg on"></i> متاحة وفاضية</span><span><i class="lg ses"></i> محجوزة بحصة</span><span><i class="lg"></i> مش متاحة</span>${tGridMiss().length ? '<span><i class="lg miss"></i> حصة في ساعة مش متعلّمة متاحة</span>' : ''}</div>
    <div class="item-head mt"><span id="avail-status" class="sub small">${T.availAt ? `آخر تحديث: ${esc(relDayLabel(T.availAt.toISOString(), CAIRO_TZ))}` : 'لسه ماسجلتيش'}</span>
      <span class="row-gap"><button class="btn btn-ghost sm" id="avail-undo" onclick="tGridUndo()" ${(T.gridHist || []).length ? '' : 'disabled'}>↶ تراجع</button>
      ${T.grid.size ? `<button class="btn btn-ghost sm" onclick="tGridClear()">🧹 مسح الكل</button>` : ''}</span></div>
    <div class="sub small" id="avail-sum" style="white-space:pre-line">${esc(tGridSummary())}</div>
    <div class="section-title"><h2>يوم معيّن مشغولة فيه؟ (اختياري)</h2></div>
    <p class="sub small">لو عندك ارتباط في يوم معيّن جوه مواعيدك (أي حاجة)، علّميه هنا عشان الإشراف مايعرضش عليكي حصة فيه. مش محتاجة تكتبي تفاصيل.</p>
    <div class="list">${(T.busy || []).map(b => `<div class="card item"><div class="item-head"><span>⛔ ${esc(relDayLabel(b.starts_at, CAIRO_TZ))} من ${tTime(b.starts_at)} لـ ${tTime(b.ends_at)}</span>
        <button class="btn btn-ghost sm" onclick="tAvailDel('tutor_busy', ${jsq(b.id)})">✕</button></div></div>`).join('') || '<div class="card empty small">مفيش</div>'}</div>
    <div class="actions mt"><button class="btn btn-ghost sm" onclick="tBusyAdd()">+ يوم/وقت مشغولة فيه</button></div>
    <p class="sub small mt">المواعيد بتوقيت القاهرة. خلّي ساعات حصصك الحالية متعلّمة، لأنها ساعات بتشتغلي فيها فعلاً. الساعات الخضرا الفاضية بس هي اللي ممكن تتعرض عليكي فيها حصص جديدة.</p>`;
}
// مربع فيه حصة: لو متعلّم متاح = "محجوز" (أزرق)، ولو مش متعلّم = تنبيه (الحصة في ساعة مش متاحة)
const tGridCls = k => { const on = T.grid.has(k), s = (T.gridSes || {})[k]; return [on && 'on', s && 'ses', s && !on && 'miss'].filter(Boolean).join(' '); };
const tGridTitle = k => { const s = (T.gridSes || {})[k]; return !s ? '' : T.grid.has(k) ? `محجوزة: حصة مع ${s}` : `حصة مع ${s} في ساعة مش متعلّمة متاحة`; };
const tGridMiss = () => Object.keys(T.gridSes || {}).filter(k => { const h = +k.split('-')[1]; return h >= T_H0 && h < T_H1 && !T.grid.has(k); }); // ساعات الجدول بس
function tGridMissHtml() {
  const n = tGridMiss().length; if (!n) return '';
  return `<div class="card item avail-miss small"><div class="item-head"><span>⚠️ عندك ${n === 1 ? 'ساعة فيها حصة' : n === 2 ? 'ساعتين فيهم حصص' : n + ' ساعات فيها حصص'} ومش ${n === 1 ? 'متعلّمة' : 'متعلّمين'} متاحة.</span>
    <button class="btn btn-ghost sm" onclick="tGridAddSes()">ضيفي ساعات الحصص</button></div></div>`;
}
function tGridAddSes() { const ks = tGridMiss(); if (!ks.length) return; tGridSnap(); ks.forEach(k => T.grid.add(k)); tGridPaint(); }
function tGridRanges() { // المربعات → فترات متصلة لكل يوم
  const rows = [];
  for (let d = 0; d < 7; d++) { let s = null;
    for (let h = T_H0; h <= T_H1; h++) { const on = h < T_H1 && T.grid.has(d + '-' + h);
      if (on && s == null) s = h; if (!on && s != null) { rows.push({ weekday: d, start_time: String(s).padStart(2, '0') + ':00', end_time: String(h).padStart(2, '0') + ':00' }); s = null; } } }
  return rows;
}
function tGridSummary() {
  const by = {}; tGridRanges().forEach(r => (by[r.weekday] ||= []).push(`${tHM12(r.start_time)}–${r.end_time === '24:00' ? '12 بالليل' : tHM12(r.end_time)}`));
  return T_DORDER.filter(d => by[d]).map(d => `${T_WD[d]}: ${by[d].join('، ')}`).join('\n');
}
function tGridPaint() {
  document.querySelectorAll('#avail-grid td[data-k]').forEach(td => { const k = td.dataset.k; td.className = tGridCls(k); td.title = tG(tGridTitle(k)); });
  const s = document.getElementById('avail-sum'); if (s) s.textContent = tGridSummary();
  const mi = document.getElementById('avail-miss'); if (mi) { mi.innerHTML = tGridMissHtml(); if (T.me?.gender === 'm') try { tGNode(mi); } catch (e) {} }
  tGridQueue();
}
function tGridSnap() { (T.gridHist ||= []).push([...T.grid]); if (T.gridHist.length > 40) T.gridHist.shift(); const u = document.getElementById('avail-undo'); if (u) u.disabled = false; }
function tGridUndo() { const h = (T.gridHist || []).pop(); if (!h) return; T.grid = new Set(h); tGridPaint(); const u = document.getElementById('avail-undo'); if (u) u.disabled = !T.gridHist.length; }
function tGridTap(k) { if (T._paintEnd && Date.now() - T._paintEnd < 400) return; tGridSnap(); const s = (T.gridSes || {})[k];
  if (T.grid.has(k)) { T.grid.delete(k); if (s) showToast(`شلتي ساعة فيها حصة مع ${s}. الحصة نفسها مش هتتلغي، ولو ميعادها هيتغير كلّمي الإشراف.`); } else T.grid.add(k);
  tGridPaint(); }
// تعليم كذا مربع مرة واحدة: ضغطة مطوّلة (نص ثانية) وبعدين سحب — السحب العادي يفضل scroll للصفحة
function tGridBind() {
  const tb = document.getElementById('avail-grid'); if (!tb) return;
  let timer = null, painting = false, val = true, sx = 0, sy = 0, last = '';
  const keyAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.closest && el.closest('#avail-grid td[data-k]') ? el.closest('td').dataset.k : null; };
  // السحب عمره ما يشيل ساعة فيها حصة (لو بتشيلي مربعات وعدّيتي على حصة، بتفضل زي ما هي)
  const paint = k => { if (!k || k === last) return; last = k; if (!val && (T.gridSes || {})[k]) return; val ? T.grid.add(k) : T.grid.delete(k); const td = tb.querySelector(`td[data-k="${k}"]`); if (td) td.className = tGridCls(k); };
  const start = (k) => { painting = true; tGridSnap(); val = (T.gridSes || {})[k] ? true : !T.grid.has(k); last = ''; paint(k); tb.classList.add('painting'); try { navigator.vibrate && navigator.vibrate(25); } catch (e) {} };
  const end = () => { clearTimeout(timer); timer = null; if (painting) { painting = false; tb.classList.remove('painting'); T._paintEnd = Date.now(); tGridPaint(); } };
  tb.addEventListener('touchstart', e => { const t = e.touches[0], k = keyAt(t.clientX, t.clientY); if (!k || e.touches.length > 1) return;
    sx = t.clientX; sy = t.clientY; timer = setTimeout(() => start(k), 450); }, { passive: true });
  tb.addEventListener('touchmove', e => { const t = e.touches[0];
    if (painting) { e.preventDefault(); paint(keyAt(t.clientX, t.clientY)); return; }
    if (timer && Math.hypot(t.clientX - sx, t.clientY - sy) > 8) { clearTimeout(timer); timer = null; } }, { passive: false });
  tb.addEventListener('touchend', end); tb.addEventListener('touchcancel', end);
  tb.addEventListener('contextmenu', e => { if (painting || timer) e.preventDefault(); });
  // بالماوس (كمبيوتر): اسحب على طول
  tb.addEventListener('mousedown', e => { const k = keyAt(e.clientX, e.clientY); if (!k || e.button) return; e.preventDefault(); sx = e.clientX; sy = e.clientY;
    const mv = ev => { if (!painting && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 6) start(k); if (painting) paint(keyAt(ev.clientX, ev.clientY)); };
    const up = () => { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); end(); };
    document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up); });
}
function tGridDay(d) { tGridSnap(); const ks = []; for (let h = T_H0; h < T_H1; h++) ks.push(d + '-' + h); const all = ks.every(k => T.grid.has(k)); tGridSet(ks, !all); }
function tGridHour(h) { tGridSnap(); const ks = T_DORDER.map(d => d + '-' + h); const all = ks.every(k => T.grid.has(k)); tGridSet(ks, !all); }
const tGridSet = (ks, on) => { ks.forEach(k => on ? T.grid.add(k) : (T.gridSes || {})[k] || T.grid.delete(k)); tGridPaint(); }; // الشيل بيسيب ساعات الحصص
function tGridClear() { const ses = Object.keys(T.gridSes || {}).length;
  if (!confirm(ses ? 'تمسحي كل مواعيدك المتاحة؟ ساعات حصصك الحالية هتفضل متعلّمة.' : 'تمسحي كل مواعيدك المتاحة؟')) return;
  tGridSnap(); [...T.grid].forEach(k => (T.gridSes || {})[k] || T.grid.delete(k)); tGridPaint(); tutorRender(); }
function tGridQueue() {
  T.gridDirty = true; const st = document.getElementById('avail-status'); if (st) st.textContent = '… بيتحفظ';
  clearTimeout(T._gridTimer); T._gridTimer = setTimeout(tGridSave, 900);
}
async function tGridSave() {
  if (T._gridSaving) return (T._gridAgain = true);
  T._gridSaving = true; const tid = tAvailTid(); const rows = tGridRanges().map(r => ({ ...r, tutor_id: tid }));
  try {
    await q(sb.from('tutor_availability').delete().eq('tutor_id', tid));
    if (rows.length) await q(sb.from('tutor_availability').insert(rows));
    if (T.preview) { try { await q(sb.from('tutors').update({ availability_updated_at: new Date().toISOString() }).eq('id', tid)); } catch (e) {} }
    else await sb.rpc('tutor_availability_touch');
    T.availAt = new Date(); T.avail = rows;
    const st = document.getElementById('avail-status'); if (st) st.innerHTML = '<span class="pos">✓ اتحفظ</span>';
  } catch (e) { showToast(dbError(e), true); const st = document.getElementById('avail-status'); if (st) st.innerHTML = '<span class="neg">ماتحفظش — جربي تاني</span>'; }
  T._gridSaving = false;
  if (T._gridAgain) { T._gridAgain = false; return tGridSave(); }
  T.gridDirty = false;
}
async function tAvailDel(tbl, id) {
  try { await q(sb.from(tbl).delete().eq('id', id)); await tAvailLoad(); tutorRender(); } catch (e) { showToast(dbError(e), true); }
}
function tBusyAdd() {
  const d0 = dateStr(new Date());
  openModal('⛔ وقت مشغول', `<div class="field"><label>اليوم</label><input id="bz-date" type="date" class="input" value="${d0}"></div>
    <div class="field-row"><div class="field"><label>من</label><input id="bz-from" type="time" class="input" value="16:00" step="900"></div>
      <div class="field"><label>لحد</label><input id="bz-to" type="time" class="input" value="18:00" step="900"></div></div>
    <label class="small"><input type="checkbox" id="bz-all"> اليوم كله</label>
    <div id="form-error" class="err hidden"></div>
    <div class="modal-foot"><button class="btn btn-brand" id="form-submit" onclick="tBusySave()">حفظ</button><button class="btn btn-ghost" onclick="closeModal()">إلغاء</button></div>`);
}
function tBusySave() {
  return runSubmit(async () => {
    const d = document.getElementById('bz-date').value; const all = document.getElementById('bz-all').checked;
    const f = all ? '00:00' : document.getElementById('bz-from').value, t = all ? '23:59' : document.getElementById('bz-to').value;
    if (!d || !f || !t || t <= f) return formError('اختاري اليوم والساعات صح');
    const s = cairoToDate(d, f), e = cairoToDate(d, t);
    await q(sb.from('tutor_busy').insert({ tutor_id: tAvailTid(), starts_at: s.toISOString(), ends_at: e.toISOString() }));
    closeModal(); await tAvailLoad(); tutorRender();
  });
}
// يوم + ساعة بتوقيت القاهرة → Date (القاهرة UTC+2 من غير توقيت صيفي حالياً؛ بنحسبها من فرق التوقيت الفعلي)
function cairoToDate(d, t) {
  const guess = new Date(`${d}T${t}:00Z`);
  const off = (new Date(guess.toLocaleString('en-US', { timeZone: 'Africa/Cairo' })) - new Date(guess.toLocaleString('en-US', { timeZone: 'UTC' })));
  return new Date(guess.getTime() - off);
}
