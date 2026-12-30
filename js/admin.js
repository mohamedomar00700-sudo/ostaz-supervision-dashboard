// js/admin.js — تسجيل الدخول والأدمن، لوحة الأعمال، متابعة الأسر، الاستفسارات، التحصيل، أداء المعلمين، إجازة أسرة، قفل اليوم، تصدير الشهر، فلتر الطلاب، وبدء التشغيل
// (جزء من app.js القديم — الملفات بتتحمّل بالترتيب في index.html وكلها بتشارك نفس النطاق العام)
/* ============================================================
   المصادقة وموافقة الأدمن
   ============================================================ */
function toggleAuthMode() {
  isSignUpMode = !isSignUpMode;
  document.getElementById('auth-fields-name').classList.toggle('hidden', !isSignUpMode);
  document.getElementById('auth-submit').textContent = isSignUpMode ? 'إنشاء حساب' : 'دخول';
  document.getElementById('auth-toggle-text').textContent = isSignUpMode ? 'عندك حساب بالفعل؟' : 'مفيش حساب؟';
  document.getElementById('auth-toggle-link').textContent = isSignUpMode ? 'سجّل دخول' : 'سجّل مشرف جديد';
  hideAuthError();
}
function showAuthError(msg) { const el = document.getElementById('auth-error'); el.textContent = msg; el.classList.remove('hidden'); }
function hideAuthError() { document.getElementById('auth-error').classList.add('hidden'); }
function translateAuthError(msg) {
  if (/already registered/i.test(msg)) return 'هذا البريد مسجّل بالفعل، جرّب تسجيل الدخول';
  if (/invalid login/i.test(msg)) return 'البريد أو كلمة المرور غير صحيحة — لو إيميلك جيميل جرّب "الدخول بحساب جوجل" تحت من غير باسورد';
  if (/email not confirmed/i.test(msg)) return 'لازم تأكد بريدك الإلكتروني الأول من الرسالة اللي وصلتك';
  if (/password/i.test(msg) && /least/i.test(msg)) return 'كلمة المرور قصيرة جداً (6 أحرف على الأقل)';
  return msg;
}
async function submitAuth() {
  hideAuthError();
  const email = document.getElementById('auth-email').value.trim();
  const pass = document.getElementById('auth-pass').value;
  const name = document.getElementById('auth-name').value.trim();
  if (!email || !pass) return showAuthError('من فضلك أدخل البريد وكلمة المرور');
  if (isSignUpMode && !name) return showAuthError('من فضلك أدخل اسمك');
  const btn = document.getElementById('auth-submit');
  btn.disabled = true;
  try {
    if (isSignUpMode) {
      const { data, error } = await sb.auth.signUp({ email, password: pass, options: { data: { name }, emailRedirectTo: window.location.origin + window.location.pathname } });
      if (error) throw error;
      if (!data.session) { showAuthError('تم إنشاء الحساب ✓ افتح بريدك وأكّد الإيميل، وبعدها سجّل دخول.'); return; }
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password: pass });
      if (error) throw error;
    }
    await handlePostAuth();
  } catch (err) { showAuthError(translateAuthError(err.message)); }
  finally { btn.disabled = false; }
}
async function signInWithGoogle() {
  hideAuthError();
  const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin + window.location.pathname } });
  if (error) showAuthError(translateAuthError(error.message));
}
async function signOut() {
  await sb.auth.signOut();
  currentUser = null; currentSupervisor = null; _postAuthHandled = false; if (typeof T !== 'undefined') T.me = null;
  if (realtimeChannel) { sb.removeChannel(realtimeChannel); realtimeChannel = null; }
  showView('auth');
}
function showView(name) {
  ['auth', 'pending', 'app', 'tutor', 'parent'].forEach(v => document.getElementById('view-' + v)?.classList.toggle('hidden', v !== name));
}
// لينك دعوة المعلم (?inv=…) — بيتحفظ لحد ما يخلص الدخول (جوجل بيرجّع من غير الـ query)
const INV_KEY = 'ostaz_tutor_inv';
(function keepInvite() {
  const inv = new URLSearchParams(location.search).get('inv');
  if (inv && /^[a-f0-9]{20,64}$/.test(inv)) { try { localStorage.setItem(INV_KEY, JSON.stringify({ t: inv, at: Date.now(), m: new URLSearchParams(location.search).get('m') === '1' })); } catch (e) {} window._invNew = true; }
  if (window._invNew || pendingInvite()) document.addEventListener('DOMContentLoaded', () => { // شاشة الدخول ترحّب بالمعلم بدل "لوحة الإشراف"
    const sub = document.querySelector('#view-auth .authcard > p.sub'); if (sub) sub.innerHTML = invMale() ? '<b>أهلاً بيك في بوابة المعلمين 👋</b><br>ادخل بحساب جوجل، أو سجّل حساب جديد بأي إيميل — حسابك هيتربط لوحده.' : '<b>أهلاً بيكي في بوابة المعلمين 👋</b><br>ادخلي بحساب جوجل، أو سجّلي حساب جديد بأي إيميل — حسابك هيتربط لوحده.';
  });
})();
function pendingInvite() { try { const v = JSON.parse(localStorage.getItem(INV_KEY) || 'null'); return v && Date.now() - v.at < 2 * 864e5 ? v.t : null; } catch (e) { return null; } }
function invMale() { try { return !!JSON.parse(localStorage.getItem(INV_KEY) || 'null')?.m; } catch (e) { return false; } }
const toMaleMsg = m => m.replace(/اطلبي/g, 'اطلب').replace(/كلّمي/g, 'كلّم').replace(/محتاجة تدخلي/g, 'محتاج تدخل');
function clearInvite() { try { localStorage.removeItem(INV_KEY); } catch (e) {} }
async function handlePostAuth(attempt = 0) {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) { showView('auth'); return; }
  currentUser = user;
  const { data: supervisor, error } = await sb.from('supervisors').select('*').eq('id', user.id).maybeSingle();
  if (!supervisor?.active) { // معلمة؟
    const inv = pendingInvite();
    const { data: tme } = await sb.rpc('tutor_claim', { p_invite: inv });
    if (tme && tme.error) { const msg = invMale() ? toMaleMsg(tme.error) : tme.error; clearInvite(); await sb.auth.signOut(); showView('auth'); return showAuthError(msg); }
    if (inv) clearInvite();
    if (tme) return enterTutor(tme);
  }
  if (error || !supervisor) {
    if (attempt < 5) { await new Promise(r => setTimeout(r, 800)); return handlePostAuth(attempt + 1); }
    showAuthError('تعذر تحميل بيانات حسابك، حدّث الصفحة.'); showView('auth'); return;
  }
  currentSupervisor = supervisor;
  if (!supervisor.active) { showView('pending'); return; }
  enterApp();
}
async function enterApp() {
  isAdmin = currentSupervisor.role === 'admin';
  if (typeof tGenderHooks === 'function') tGenderHooks(); // صقّور والجولة بصيغة المشرف/ة
  if (typeof tSaveDeviceGender === 'function') tSaveDeviceGender('x'); // جهاز مشرف: إشعاراته ماتتحوّلش
  document.body.classList.toggle('hide-profit', !isAdmin); // الإيرادات والهامش للأونر بس
  document.getElementById('current-user-name').textContent = currentSupervisor.name + (isAdmin ? ' · أدمن' : ' · مشرف');
  // إدارة المشرفين بقت من قائمة الإعدادات ⚙️
  // تنظيف أي داتا تجريبية قديمة من النسخة السابقة
  try { localStorage.removeItem('ostaz_sessions'); } catch (e) {}
  // فتح يوم معيّن لو جاي من إشعار (?day=YYYY-MM-DD)
  const openReq = new URLSearchParams(location.search).get('req');
  if (openReq) setTimeout(() => openTutorRequests(), 1500);
  if (new URLSearchParams(location.search).get('reports')) setTimeout(() => openReports(), 1500);
  if (new URLSearchParams(location.search).get('hwreview')) setTimeout(() => openHwReview(), 1500);
  if (new URLSearchParams(location.search).get('missing')) setTimeout(() => openMissingReports(), 1500);
  if (new URLSearchParams(location.search).get('relay')) setTimeout(() => switchTab('relay'), 800);
  const qDay = new URLSearchParams(location.search).get('day');
  if (qDay && /^\d{4}-\d{2}-\d{2}$/.test(qDay)) state.day = qDay;
  // مسح بقايا رابط جوجل (?code=… / #…) من شريط العنوان
  if (location.search || location.hash) history.replaceState(null, '', location.pathname);
  showView('app');
  await refreshAll();
  subscribeRealtime();
  if (!window._tick) window._tick = setInterval(() => {
    if (document.hidden) return;
    loadAttention().then(renderAttention).catch(() => {});
    if (currentTab === 'daily' && state.dayMode === 'day' && document.getElementById('modal').classList.contains('hidden')) renderDaily();
  }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && currentUser) scheduleRefresh(); });
  let savedAlerts = false; try { savedAlerts = localStorage.getItem('ostaz_alerts') === '1'; } catch (e) {}
  if (savedAlerts && !alertsOn) { alertsOn = true; startAlerts(); }
  await registerSW();
  refreshAlertIcon().then(on => {
    let asked = false; try { asked = localStorage.getItem('ostaz_push_asked') === '1'; } catch (e) {}
    if (!on && !asked) { try { localStorage.setItem('ostaz_push_asked', '1'); } catch (e) {} openAlertsPanel(); }
  }).catch(() => {});
}
async function checkPendingStatus() {
  const { data: supervisor } = await sb.from('supervisors').select('*').eq('id', currentUser.id).maybeSingle();
  if (supervisor?.active) { currentSupervisor = supervisor; enterApp(); showToast('تم تفعيل حسابك ✓'); }
  else showToast('لسه في انتظار الموافقة');
}

/* ----- إدارة المشرفين (أدمن) ----- */
async function loadSupervisorsList() {
  if (!isAdmin) return;
  try {
    const [data, invites] = await Promise.all([q(sb.from('supervisors').select('*').order('active', { ascending: true })),
      q(sb.from('supervisor_invites').select('*').is('used_at', null).order('created_at')).catch(() => [])]);
    const tutorUsers = new Set(state.tutors.map(t => t.user_id).filter(Boolean));
    data.splice(0, data.length, ...data.filter(x => !tutorUsers.has(x.id)));
    document.getElementById('admin-list').innerHTML = `<div class="card item">
      <h3 style="margin:0 0 6px">➕ إضافة مشرف بالإيميل</h3>
      <p class="sub small" style="margin:0 0 8px">اكتب إيميله هنا، وأول ما يدخل بيه (بجوجل أو يعمل حساب بنفس الإيميل) هيتفعّل على طول من غير ما يستنى موافقة.</p>
      <div class="row-gap"><input class="input" id="inv-email" type="email" placeholder="name@gmail.com" style="flex:1;min-width:180px">
        <button class="btn btn-brand" onclick="inviteSupervisor()">إضافة</button></div>
      ${invites.length ? `<div class="gm-list">${invites.map(i => `<div class="gm-row"><b dir="ltr">${esc(i.email)}</b><span class="sub small">لسه مادخلش</span>
        <span class="gm-act"><button class="btn btn-ghost sm" onclick="removeInvite(${jsq(i.email)})">إلغاء</button></span></div>`).join('')}</div>` : ''}
    </div>` + data.map(s => `<div class="card item">
      <div class="item-head">
        <div><div class="item-title">${esc(s.name)}${s.id === currentUser.id ? ' <span class="sub small">(أنت)</span>' : ''}</div>
          <div class="sub small">${s.role === 'admin' ? 'أدمن' : 'مشرف'}</div></div>
        <span class="badge ${s.active ? 'b-done' : 'b-pending'}">${s.active ? 'نشط' : 'بانتظار الموافقة'}</span>
      </div>
      ${s.id !== currentUser.id ? `<div class="actions">
        ${!s.active ? `<button class="btn btn-brand sm" onclick="updateSupervisor(${jsq(s.id)},{active:true})">موافقة</button>`
                    : `<button class="btn btn-ghost sm" onclick="updateSupervisor(${jsq(s.id)},{active:false})">تعطيل</button>`}
        ${s.role === 'admin' ? `<button class="btn btn-ghost sm" onclick="updateSupervisor(${jsq(s.id)},{role:'supervisor'})">إلغاء صلاحية الأدمن</button>`
                             : s.active ? `<button class="btn btn-ghost sm" onclick="if(confirm('تديله صلاحيات أدمن كاملة (حذف + إدارة مشرفين)؟')) updateSupervisor(${jsq(s.id)},{role:'admin'})">ترقية لأدمن</button>` : ''}
      </div>` : ''}
    </div>`).join('');
  } catch (e) { showToast(dbError(e), true); }
}
async function inviteSupervisor() {
  const email = document.getElementById('inv-email').value.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showToast('اكتب إيميل صحيح', true);
  try { await q(sb.from('supervisor_invites').upsert({ email, role: 'supervisor', invited_by: currentUser.id, used_at: null }));
    showToast('تمت الإضافة ✓ — ابعتله لينك التطبيق يدخل بالإيميل ده'); loadSupervisorsList(); }
  catch (e) { showToast(dbError(e), true); }
}
async function removeInvite(email) {
  try { await q(sb.from('supervisor_invites').delete().eq('email', email)); loadSupervisorsList(); } catch (e) { showToast(dbError(e), true); }
}
async function updateSupervisor(id, patch) {
  try { await q(sb.from('supervisors').update(patch).eq('id', id)); showToast('تم التحديث ✓'); loadSupervisorsList(); }
  catch (e) { showToast(dbError(e), true); }
}

/* ----- بدء التشغيل ----- */
let _postAuthHandled = false;
sb.auth.onAuthStateChange((event, session) => {
  if (PARENT_URL_TOKEN || window._parentMode) return; // لينك ولي الأمر بيفتح البوابة بتاعته دايماً
  if (session && !_postAuthHandled && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) {
    _postAuthHandled = true;
    setTimeout(() => handlePostAuth(), 0);
  }
});
(async function init() {
  const params = new URLSearchParams(location.search + '&' + location.hash.slice(1));
  if (params.get('error_description')) {
    showView('auth');
    showAuthError('فشل الدخول بجوجل: ' + params.get('error_description'));
    history.replaceState(null, '', location.pathname);
    return;
  }
  if (STUDENT_URL_TOKEN) return enterStudent(STUDENT_URL_TOKEN);
  if (PARENT_URL_TOKEN) return enterParent(PARENT_URL_TOKEN);
  try {
    const { data: { session } } = await sb.auth.getSession();
    if (session) { if (!_postAuthHandled) { _postAuthHandled = true; await handlePostAuth(); } }
    else if (PARENT_TOKEN) enterParent(PARENT_TOKEN);
    else if (STUDENT_TOKEN) enterStudent(STUDENT_TOKEN);
    else showView('auth');
  } catch (err) {
    showAuthError('حصل خطأ أثناء تحميل الصفحة: ' + err.message);
    showView('auth');
  }
})();

/* ============================================================
   لوحة الأعمال — صورة البيزنس كاملة (للإدارة وللعرض على مستثمر)
   ============================================================ */
const CURR_L = { arabic: 'عربي', languages: 'لغات', international: 'دولي' };
function gradeStage(g) {
  g = g || '';
  if (/روضة|KG|تمهيدي/i.test(g)) return 'رياض أطفال';
  if (/عشر|العاشر|ثانوي/.test(g)) return 'ثانوي';
  if (/السابع|الثامن|التاسع|إعدادي|متوسط/.test(g)) return 'إعدادي / متوسط';
  if (/الأول|الثاني|الثالث|الرابع|الخامس|السادس|ابتدائي/.test(g)) return 'ابتدائي';
  if (/كبار|جامع|سنة|بالغ/.test(g)) return 'كبار';
  const n = Number((g.match(/\d{1,2}/) || [])[0]); // "10" أو "Grade 7"
  if (n >= 10 && n <= 12) return 'ثانوي'; if (n >= 7 && n <= 9) return 'إعدادي / متوسط'; if (n >= 1 && n <= 6) return 'ابتدائي';
  return 'غير محدد';
}
async function fetchAll(build) { // تخطي حد الألف صف
  const out = []; for (let i = 0; ; i += 1000) { const rows = await q(build().range(i, i + 999)); out.push(...rows); if (rows.length < 1000) break; } return out;
}
async function loadBusiness() {
  const now = new Date(), from = new Date(now.getFullYear(), now.getMonth() - 12, 1);
  setLoading(true);
  try {
    const cols = 'id,student_id,tutor_id,status,scheduled_at,duration_minutes,actual_minutes,subject,kind,group_key,revenue_egp,tutor_charge_egp,student_charge,student_price,tutor_cost_egp,fx_rate_to_egp,student_currency,cancel_reason,trial_outcome,trial_switched_to,created_at';
    const [ss, reps, monthly, fh] = await Promise.all([
      fetchAll(() => sb.from('sessions').select(cols).gte('scheduled_at', from.toISOString()).lte('scheduled_at', new Date(now.getTime() + 864e5).toISOString()).order('scheduled_at')),
      q(sb.from('session_reports').select('session_id,group_key,created_at').gte('created_at', new Date(now.getTime() - 40 * 864e5).toISOString())),
      isAdmin ? sb.rpc('finance_monthly', { p_from: dateStr(from), p_to: dateStr(now) }).then(x => x.data || []) : [],
      sb.from('family_history').select('family_name,family_id').then(x => x.data || []),
    ]);
    state.biz = { ss, reps, monthly, fh, at: Date.now() };
    renderReports();
  } catch (e) { showToast(dbError(e), true); } finally { setLoading(false); }
}
function bizCompute() {
  const { ss, reps, monthly } = state.biz, now = Date.now(), D = 864e5;
  const done = ss.filter(s => s.status === 'done');
  const stuOf = id => byId(state.students, id), famOf = sid => byId(state.families, stuOf(sid)?.family_id);
  const win = (a, b) => done.filter(s => { const t = new Date(s.scheduled_at).getTime(); return t >= now - a * D && t < now - b * D; });
  const cur = win(30, 0), prev = win(60, 30);
  const agg = list => { const occ = occurrences(list); return {
    stu: new Set(list.map(s => s.student_id)), fam: new Set(list.map(s => stuOf(s.student_id)?.family_id).filter(Boolean)), tut: new Set(list.map(s => s.tutor_id)),
    h: occ.reduce((a, s) => a + sMins(s), 0) / 60, rev: list.reduce((a, s) => a + Number(s.revenue_egp || 0), 0), tc: list.reduce((a, s) => a + charges(s).tut, 0), n: occ.length }; };
  const A = agg(cur), P = agg(prev);
  // شهور
  const months = []; const d0 = new Date(); for (let i = 11; i >= 0; i--) months.push(monthKey(new Date(d0.getFullYear(), d0.getMonth() - i, 1)));
  const byM = Object.fromEntries(months.map(k => [k, []])); done.forEach(s => { const k = monthKey(new Date(s.scheduled_at)); if (byM[k]) byM[k].push(s); });
  const firstSeen = {}; done.forEach(s => { const k = monthKey(new Date(s.scheduled_at)); if (!firstSeen[s.student_id] || k < firstSeen[s.student_id]) firstSeen[s.student_id] = k; });
  const firstData = months.find(k => byM[k].length);
  const M = months.map((k, i) => { const a = agg(byM[k]); const prevSet = i ? agg(byM[months[i - 1]]).stu : new Set();
    const kept = [...prevSet].filter(x => a.stu.has(x)).length;
    const fm = (monthly || []).find(m => m.month.slice(0, 7) === k);
    return { k, ...a, newStu: [...a.stu].filter(x => firstSeen[x] === k && k !== firstData).length, lost: k === months[months.length - 1] ? null : prevSet.size - kept,
      ret: prevSet.size && k !== months[months.length - 1] ? kept / prevSet.size : null, ex: fm ? +fm.expenses_egp : 0, cin: fm ? +fm.cash_in_egp : 0 }; });
  const startIdx = M.findIndex(m => m.n); const MM = startIdx < 0 ? [] : M.slice(startIdx);
  const lastFull = MM.length >= 2 ? MM[MM.length - 2] : null;
  // توزيعات (آخر 30 يوم بالساعات + عدد الطلاب)
  const dist = keyFn => { const m = {}; occurrences(cur).forEach(o => { const k = keyFn(o) || 'غير محدد'; const x = m[k] ||= { h: 0, stu: new Set(), rev: 0 }; x.h += sMins(o) / 60; (o._members || [o]).forEach(z => { x.stu.add(z.student_id); x.rev += Number(z.revenue_egp || 0); }); });
    return Object.entries(m).map(([k, x]) => ({ k, h: x.h, n: x.stu.size, rev: x.rev })).sort((a, b) => b.h - a.h); };
  const byCountry = dist(o => famOf(o.student_id)?.country), byCurr = dist(o => CURR_L[stuOf(o.student_id)?.curriculum]), byStage = dist(o => gradeStage(stuOf(o.student_id)?.grade_level)), bySubj = dist(o => normSubj(o.subject));
  const topFam = (() => { const m = {}; cur.forEach(s => { const f = famOf(s.student_id); if (!f) return; const x = m[f.id] ||= { f, h: 0, rev: 0, stu: new Set() }; x.h += sMins(s) / 60; x.rev += Number(s.revenue_egp || 0); x.stu.add(s.student_id); }); return Object.values(m).sort((a, b) => b.h - a.h); })();
  const topTut = (() => { const m = {}; occurrences(cur).forEach(o => { const x = m[o.tutor_id] ||= { t: byId(state.tutors, o.tutor_id), h: 0, stu: new Set(), cost: 0 }; x.h += sMins(o) / 60; x.cost += occTut(o); (o._members || [o]).forEach(z => x.stu.add(z.student_id)); }); return Object.values(m).filter(x => x.t).sort((a, b) => b.h - a.h); })();
  // جودة التشغيل (آخر 30 يوم)
  const past30 = ss.filter(s => { const t = new Date(s.scheduled_at).getTime(); return t >= now - 30 * D && t < now; });
  const cS = past30.filter(s => s.status === 'cancelled_by_student').length, cT = past30.filter(s => s.status === 'cancelled_by_tutor').length;
  const commit = cur.length + cS + cT ? cur.length / (cur.length + cS + cT) : null;
  const linked = new Set(state.tutors.filter(t => t.user_id).map(t => t.id));
  const repBase = occurrences(cur.filter(s => linked.has(s.tutor_id) && new Date(s.scheduled_at).getTime() >= now - 14 * D));
  const repDone = repBase.filter(o => reps.some(r => r.session_id === o.id || (o.group_key && r.group_key === o.group_key))).length;
  const trials = ss.filter(s => s.kind === 'trial' && new Date(s.scheduled_at).getTime() >= now - 90 * D && s.status === 'done');
  const trialWon = trials.filter(s => s.trial_outcome === 'converted' || s.trial_outcome === 'switched').length, trialDecided = trials.filter(s => s.trial_outcome).length;
  // الأرصدة
  const owing = state.families.map(f => ({ f, b: famBalance(f) })).filter(x => x.b.balance < -0.01);
  const recv = owing.reduce((a, x) => a + -x.b.balance * fxRate(x.f.currency), 0);
  const tutDue = state.tutors.reduce((a, t) => a + Math.max(0, tutBalance(t).due), 0);
  const famWithStu = state.families.filter(f => state.students.some(s => s.family_id === f.id));
  const everFam = famWithStu.length + new Set((state.biz.fh || []).filter(h => !h.family_id || !byId(state.families, h.family_id)).map(h => h.family_name)).size;
  return { A, P, MM, lastFull, byCountry, byCurr, byStage, bySubj, topFam, topTut, commit, cS, cT, repBase: repBase.length, repDone, trials: trials.length, trialWon, trialDecided, owing, recv, tutDue,
    totals: { fam: famWithStu.length, ever: everFam, stu: state.students.length, tut: state.tutors.length, linked: linked.size } };
}
function normSubj(s) { s = (s || '').trim(); if (!s) return 'غير محدد'; if (/رياض|math/i.test(s)) return 'رياضيات'; if (/إنج|انج|english/i.test(s)) return 'إنجليزي'; if (/عربي|لغة عربية|arabic/i.test(s)) return 'عربي';
  if (/فيزي|physic/i.test(s)) return 'فيزياء'; if (/كيمي|chem/i.test(s)) return 'كيمياء'; if (/أحياء|احياء|biolog/i.test(s)) return 'أحياء';
  if (/علوم|science/i.test(s)) return 'علوم'; if (/قرآن|قران|إسلام|اسلام|دين/.test(s)) return 'قرآن وتربية إسلامية';
  if (/سوشيال|اجتماع|دراسات|social/i.test(s)) return 'سوشيال / دراسات'; if (/فرنس|french/i.test(s)) return 'فرنساوي'; if (/ict|حاسب|كمبيوتر/i.test(s)) return 'ICT / كمبيوتر'; return s; }
/* ===== التوقع (Forecast) =====
   مؤشر موسمي لكل شهر (1 = شهر عادي). مبني من السنة اللي فاتت (سبتمبر 2025 → أغسطس 2026) على نفس الـ4 أسر
   اللي كانوا معانا طول السنة (أبو معروف، أبو عبود، أم حمدان، أم زهرة) — عشان النمو (أسر جديدة) ما يتحسبش موسم.
   مارس اتصلّح (الحرب وقّفت الدراسة) بمتوسط فبراير وأبريل. وبعدين اتقرّب ناحية 1 بنسبة 20% لأن العينة صغيرة (4 أسر).
   مجموع الـ12 = 12. يتراجع تاني لما يبقى معانا سنة كاملة على السيستم. */
const SEASON_IDX = { 1: .97, 2: 1.04, 3: 1.06, 4: 1.10, 5: 1.06, 6: 1.82, 7: .42, 8: .46, 9: .77, 10: 1.04, 11: 1.93, 12: .34 };
function bizForecast(z) {
  const MM = z.MM, now = new Date(), idx = k => SEASON_IDX[+k.slice(5, 7)] || 1;
  const cm = MM[MM.length - 1], lf = z.lastFull, est = [];
  if (lf && lf.rev > 0) est.push({ src: 'lf', v: lf.rev / idx(lf.k), w: 1 });
  const dim = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(), el = Math.max(0, now.getDate() - 1);
  if (cm && cm.k === monthKey(now) && el >= 7 && cm.rev > 0) est.push({ src: 'cur', v: cm.rev * dim / el / idx(cm.k), w: 1 });
  if (!est.length) { const A = z.A; if (!A.rev) return null; est.push({ src: '30', v: A.rev / idx(monthKey(now)), w: 1 }); }
  const base = est.reduce((a, e) => a + e.v * e.w, 0) / est.reduce((a, e) => a + e.w, 0);
  const months = []; for (let i = 0; i < 12; i++) { const d = new Date(now.getFullYear(), now.getMonth() + i, 1), k = monthKey(d); months.push({ k, idx: idx(k), rev: base * idx(k), actual: i === 0 && cm && cm.k === k ? cm.rev : null }); }
  const A = z.A, gm = A.rev ? (A.rev - A.tc) / A.rev : (lf && lf.rev ? (lf.rev - lf.tc) / lf.rev : 0), ex = lf ? lf.ex : 0;
  return { base, est, months, rev: base * 12, net: base * 12 * gm - ex * 12, gm, ex };
}
function bizForecastHtml(F) {
  if (!F || !isAdmin) return '';
  const mx = Math.max(1, ...F.months.map(m => Math.max(m.rev, m.actual || 0)));
  const mn = k => new Date(k + '-15').toLocaleDateString('ar-EG-u-nu-latn', { month: 'short' });
  const tag = i => i >= 1.5 ? 'مراجعات' : i <= .5 ? 'إجازة' : '';
  return `<div class="card item"><div class="fc-legend"><span><i class="fc-net"></i>الإيراد المتوقع</span><span><i class="fc-rev"></i>اللي اتسجل لحد النهارده</span></div>
    <div class="fc">${F.months.map(m => `<div class="fc-col" title="${m.k}: متوقع ${fmt(Math.round(m.rev))} ج${m.actual != null ? ` · اتسجل ${fmt(Math.round(m.actual))} ج` : ''} · مؤشر الموسم ${m.idx}">
      <div class="fc-top num small">${fmtK(m.rev)}</div>
      <div class="fc-bars">${m.actual != null ? `<div class="fc-bar fc-rev" style="height:${m.actual / mx * 100}%"></div>` : ''}<div class="fc-bar fc-net" style="height:${m.rev / mx * 100}%"></div></div>
      <div class="fc-lbl">${mn(m.k)}</div><div class="fc-val small ${m.idx >= 1.5 ? 'pos' : m.idx <= .5 ? 'neg' : 'sub'}">${tag(m.idx) || '&nbsp;'}</div></div>`).join('')}</div>
    <p class="sub small mt">الطريقة: بناخد مستوى الشغل الحالي (${F.est.map(e => e.src === 'lf' ? 'الشهر اللي فات' : e.src === 'cur' ? 'معدل الشهر ده' : 'آخر 30 يوم').join(' + ')}) ونشيل منه أثر الموسم ⇐ <b class="num">${fmtK(F.base)}</b> ج في الشهر العادي، وبعدين نضربه في نمط مواسم السنة اللي فاتت (ذروة نوفمبر ويونيو للمراجعات، ونزول ديسمبر ويوليو وأغسطس للإجازات). التوقع على عدد الأسر الحالي — أي أسر جديدة بتزوّد عليه.</p></div>`;
}
const pctChg = (a, b) => b ? (a - b) / Math.abs(b) * 100 : null;
const chgHtml = (a, b, inv) => { const p = pctChg(a, b); if (p == null) return a ? '<span class="sub">جديد</span>' : ''; const good = inv ? p <= 0 : p >= 0;
  return `<span class="${good ? 'pos' : 'neg'}">${p >= 0 ? '▲' : '▼'} ${Math.abs(p) >= 100 ? Math.round(Math.abs(p)) : Math.abs(p).toFixed(1)}%</span>`; };
function bizKpi(label, val, sub, chg, opts = {}) {
  return `<div class="card kpi biz-kpi ${opts.cls || ''}"${opts.click ? ` onclick="${opts.click}" style="cursor:pointer"` : ''}><div class="l">${opts.icon ? `<span class="biz-ic">${opts.icon}</span>` : ''}${label}</div>
    <div class="v num ${opts.vcls || ''}">${val}</div>${sub ? `<div class="s">${sub}</div>` : ''}${chg ? `<div class="s kpi-cmp">${chg} <span class="sub">مقابل الـ30 يوم اللي قبلهم</span></div>` : ''}</div>`;
}
function distCard(title, rows, total, money, max = 8) {
  if (!rows.length) return '';
  if (rows.length > max) { const rest = rows.slice(max - 1); rows = [...rows.slice(0, max - 1), { k: `الباقي (${rest.map(r => r.k).join('، ')})`, h: rest.reduce((a, r) => a + r.h, 0), n: rest.reduce((a, r) => a + r.n, 0), rev: rest.reduce((a, r) => a + r.rev, 0) }]; }
  const colors = ['#3b82f6', '#16a34a', '#f59e0b', '#a855f7', '#ef4444', '#06b6d4', '#84cc16', '#ec4899', '#0ea5e9', '#d946ef', '#f97316', '#14b8a6', '#64748b', '#eab308'];
  let acc = 0; const segs = rows.slice(0, max).map((r, i) => { const w = total ? r.h / total * 100 : 0; acc += w; return `<span style="width:${w}%;background:${colors[i % 14]}" title="${esc(r.k)} ${Math.round(w)}%"></span>`; }).join('');
  return `<div class="card item biz-dist"><h3>${title}</h3><div class="stackbar">${segs}</div>
    ${rows.slice(0, max).map((r, i) => `<div class="dist-row"><i style="background:${colors[i % 14]}"></i><span class="dist-k">${esc(r.k)}</span>
      <span class="sub small">${r.n} طالب</span><span class="num"><b>${total ? (r.h / total * 100 < 1 ? (r.h / total * 100).toFixed(1) : Math.round(r.h / total * 100)) : 0}%</b></span>${money && isAdmin ? `<span class="num small sub">${fmtK(r.rev)} ج</span>` : ''}</div>`).join('')}</div>`;
}
function bizTrendHtml(MM) {
  if (!MM.length) return '';
  const showMoney = isAdmin;
  const maxH = Math.max(1, ...MM.map(m => m.h)), maxR = Math.max(1, ...MM.map(m => m.rev));
  const mn = k => new Date(k + '-15').toLocaleDateString('ar-EG-u-nu-latn', { month: 'short' });
  return `<div class="card item"><div class="fc-legend"><span><i class="fc-rev"></i>ساعات التدريس</span>${showMoney ? '<span><i class="fc-net"></i>الإيراد</span>' : ''}<span><i style="background:var(--text)"></i>طلاب حضروا</span></div>
    <div class="fc">${MM.map((m, i) => `<div class="fc-col" title="${m.k}: ${fmt(m.h, 1)} ساعة · ${m.stu.size} طالب${showMoney ? ` · ${fmt(m.rev)} ج` : ''}">
      <div class="fc-top num">${m.stu.size}</div>
      <div class="fc-bars"><div class="fc-bar fc-rev" style="height:${m.h / maxH * 100}%"></div>${showMoney ? `<div class="fc-bar fc-net" style="height:${m.rev / maxR * 100}%"></div>` : ''}</div>
      <div class="fc-lbl">${mn(m.k)}${i === MM.length - 1 ? ' <span class="sub">(لسه)</span>' : ''}</div><div class="fc-val num">${fmt(Math.round(m.h))}س</div></div>`).join('')}</div></div>`;
}
function renderBusiness() {
  if (!state.biz || Date.now() - state.biz.at > 5 * 60e3) { if (!state._bizLoading) { state._bizLoading = true; loadBusiness().finally(() => state._bizLoading = false); } if (!state.biz) return '<div class="card empty">بيحمّل الأرقام…</div>'; }
  const z = bizCompute(), A = z.A, P = z.P, lf = z.lastFull;
  const arpf = A.fam.size ? A.rev / A.fam.size : 0, perHour = A.h ? A.rev / A.h : 0, costHour = A.h ? A.tc / A.h : 0, gm = A.rev ? (A.rev - A.tc) / A.rev : 0;
  const hPerStu = A.stu.size ? A.h / A.stu.size : 0;
  const F = bizForecast(z);
  const runRev = F ? F.rev : 0, runNet = F ? F.net : 0;
  const repRate = z.repBase ? z.repDone / z.repBase : null;
  const newThis = z.MM.length ? z.MM[z.MM.length - 1].newStu : 0;
  const totalH = A.h;
  const html = `
    <div class="biz-hero card">
      <div class="biz-hero-t"><img src="logo.png" alt="" onerror="this.remove()"><div><h2>أكاديمية أستاذ أونلاين</h2><div class="sub">دروس خصوصية 1-on-1 أونلاين · طلاب في الإمارات والسعودية ومصر · معلمين من مصر</div></div></div>
      <div class="biz-hero-n">
        <div title="الأسر اللي ليها ملف وطلاب على السيستم دلوقتي"><b class="num">${z.totals.fam}</b><span>أسرة متسجلة</span></div>${z.totals.ever > z.totals.fam ? `<div title="كل الأسر اللي اتعاملنا معاها — شامل أسر الحسابات القديمة"><b class="num">${z.totals.ever}</b><span>أسرة من أول الأكاديمية</span></div>` : ''}<div><b class="num">${z.totals.stu}</b><span>طالب متسجل</span></div>
        <div><b class="num">${z.totals.tut}</b><span>معلم/ة</span></div><div><b class="num">${fmt(Math.round(A.h))}</b><span>ساعة آخر 30 يوم</span></div>
        ${isAdmin ? `<div><b class="num">${fmtK(runRev)}</b><span>إيراد متوقع للـ12 شهر الجايين (ج)</span></div>` : ''}
      </div>
      <div class="biz-actions no-print"><button class="btn btn-brand sm" onclick="bizPrint()">🖨️ تقرير PDF للعرض</button><button class="btn btn-ghost sm" onclick="bizCopy()">📋 نسخ الملخص</button><button class="btn btn-ghost sm" onclick="state.biz=null; loadBusiness()">🔄 تحديث</button></div>
    </div>

    <div class="section-title"><h2>👥 العملاء والنشاط <span class="sub small">(آخر 30 يوم)</span></h2></div>
    <div class="kpis">
      ${bizKpi('طلاب حضروا', A.stu.size, `من ${z.totals.stu} طالب مسجّل${newThis ? ` · ${newThis} جديد الشهر ده` : ''}`, chgHtml(A.stu.size, P.stu.size), { icon: '🎒' })}
      ${bizKpi('أسر نشطة', A.fam.size, `من ${z.totals.fam} أسرة · ${A.fam.size ? (A.stu.size / A.fam.size).toFixed(1) : 0} طالب لكل أسرة`, chgHtml(A.fam.size, P.fam.size), { icon: '👨‍👩‍👧' })}
      ${bizKpi('معلمين شغالين', A.tut.size, `من ${z.totals.tut} · ${z.totals.linked} على بوابة المعلمات`, chgHtml(A.tut.size, P.tut.size), { icon: '🧑‍🏫' })}
      ${bizKpi('ساعات التدريس', fmt(A.h, 1), `${A.n} حصة · ${hPerStu.toFixed(1)} ساعة لكل طالب`, chgHtml(A.h, P.h), { icon: '⏱' })}
    </div>

    ${isAdmin ? `<div class="section-title"><h2>💰 الاقتصاديات <span class="sub small">(آخر 30 يوم)</span></h2></div>
    <div class="kpis">
      ${bizKpi('الإيراد', fmt(A.rev), 'ج بسعر الصرف يوم الحصة', chgHtml(A.rev, P.rev), { icon: '📈' })}
      ${bizKpi('الربح الإجمالي', fmt(A.rev - A.tc), `ج · هامش ${Math.round(gm * 100)}% بعد المعلمين`, chgHtml(A.rev - A.tc, P.rev - P.tc), { icon: '💵', vcls: 'pos', cls: 'kpi-hero' })}
      ${bizKpi('متوسط سعر الساعة', fmt(Math.round(perHour)), `ج · تكلفة المعلم ${fmt(Math.round(costHour))} ج للساعة`, chgHtml(perHour, P.h ? P.rev / P.h : 0), { icon: '🏷️' })}
      ${bizKpi('متوسط إيراد الأسرة', fmt(Math.round(arpf)), 'ج شهرياً لكل أسرة نشطة', chgHtml(arpf, P.fam.size ? P.rev / P.fam.size : 0), { icon: '🏠' })}
      ${lf ? bizKpi(`صافي ربح ${new Date(lf.k + '-15').toLocaleDateString('ar-EG-u-nu-latn', { month: 'long' })}`, fmt(lf.rev - lf.tc - lf.ex), `ج بعد المعلمين والرواتب (${lf.rev ? Math.round((lf.rev - lf.tc - lf.ex) / lf.rev * 100) : 0}%)`, '', { icon: '🏦', vcls: lf.rev - lf.tc - lf.ex >= 0 ? 'pos' : 'neg' }) : ''}
      ${bizKpi('صافي ربح متوقع (12 شهر)', fmtK(runNet), `ج من إيراد متوقع ${fmtK(runRev)} — محسوب بمواسم السنة (المراجعات والإجازات)`, '', { icon: '🚀' })}
    </div>` : ''}

    <div class="section-title"><h2>📊 النمو شهر بشهر</h2></div>
    ${bizTrendHtml(z.MM)}
    ${z.MM.length > 1 ? `<div class="card scrollx mt"><table class="fin-month"><thead><tr><th>الشهر</th><th>طلاب</th><th>جداد</th><th>وقفوا</th><th>الاستمرار</th><th>أسر</th><th>ساعات</th>${isAdmin ? '<th>الإيراد</th><th>صافي الربح</th>' : ''}</tr></thead><tbody>
      ${z.MM.map((m, i) => `<tr><td><b>${new Date(m.k + '-15').toLocaleDateString('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' })}</b>${i === z.MM.length - 1 ? ' <span class="sub small">(لسه شغال)</span>' : ''}</td>
        <td class="num">${m.stu.size}</td><td class="num pos">${i ? (m.newStu ? '+' + m.newStu : '—') : '<span class="sub small">البداية</span>'}</td><td class="num ${m.lost ? 'neg' : ''}">${i && m.lost != null ? (m.lost ? '−' + m.lost : '0') : '—'}</td>
        <td class="num">${m.ret != null && i ? Math.round(m.ret * 100) + '%' : '—'}</td><td class="num">${m.fam.size}</td><td class="num">${fmt(m.h, 1)}</td>
        ${isAdmin ? `<td class="num">${fmt(m.rev)}</td><td class="num ${m.rev - m.tc - m.ex >= 0 ? 'pos' : 'neg'}">${fmt(m.rev - m.tc - m.ex)}</td>` : ''}</tr>`).join('')}
    </tbody></table></div><p class="sub small">"وقفوا" = طلاب حضروا الشهر اللي قبله ومحضروش الشهر ده. "الاستمرار" = نسبة اللي كمّلوا من الشهر اللي قبله.</p>` : ''}
    ${isAdmin && F ? `<div class="section-title"><h2>🔮 توقع الـ12 شهر الجايين</h2></div>${bizForecastHtml(F)}` : ''}

    <div class="section-title"><h2>🌍 مين عملاءنا؟ <span class="sub small">(نسبة من ساعات آخر 30 يوم)</span></h2></div>
    <div class="grid2 biz-grid">
      ${distCard('حسب البلد', z.byCountry, totalH, true)}${distCard('حسب المنهج', z.byCurr, totalH, true)}
      ${distCard('حسب المرحلة', z.byStage, totalH, true)}${distCard('حسب المادة', z.bySubj, totalH, true, 14)}
    </div>

    <div class="section-title"><h2>⭐ الأكثر نشاطاً <span class="sub small">(آخر 30 يوم)</span></h2></div>
    <div class="grid2 biz-grid">
      <div class="card item"><h3>أكبر الأسر</h3>${z.topFam.slice(0, 6).map((x, i) => `<div class="dist-row clickable" onclick="openFamilyStatement && openFamilyStatement(${jsq(x.f.id)})"><span class="rank">${i + 1}</span><span class="dist-k">${esc(x.f.name)}</span><span class="sub small">${x.stu.size} طالب</span><span class="num"><b>${fmt(x.h, 1)}</b> س</span>${isAdmin ? `<span class="num small sub">${fmtK(x.rev)} ج</span>` : ''}</div>`).join('') || '<div class="sub small">—</div>'}
        ${isAdmin && z.topFam.length && A.rev ? `<div class="sub small mt">أكبر 3 أسر = ${Math.round(z.topFam.slice(0, 3).reduce((a, x) => a + x.rev, 0) / A.rev * 100)}% من الإيراد</div>` : ''}</div>
      <div class="card item"><h3>أكتر المعلمين ساعات</h3>${z.topTut.slice(0, 6).map((x, i) => `<div class="dist-row"><span class="rank">${i + 1}</span><span class="dist-k">${esc(x.t.name)}</span><span class="sub small">${x.stu.size} طالب</span><span class="num"><b>${fmt(x.h, 1)}</b> س</span></div>`).join('') || '<div class="sub small">—</div>'}</div>
    </div>

    <div class="section-title"><h2>✅ جودة الخدمة <span class="sub small">(آخر 30 يوم)</span></h2></div>
    <div class="kpis">
      ${bizKpi('نسبة الالتزام', z.commit == null ? '—' : Math.round(z.commit * 100) + '%', `إلغاء من الأسر ${z.cS} · من المعلمين ${z.cT}`, '', { icon: '📆', vcls: z.commit == null ? '' : z.commit >= .9 ? 'pos' : z.commit >= .75 ? 'warn-txt' : 'neg', click: "state.repView='ops'; renderReports()" })}
      ${bizKpi('تقارير الحصص', repRate == null ? '—' : Math.round(repRate * 100) + '%', repRate == null ? 'لسه مفيش معلمات على البوابة' : `${z.repDone} من ${z.repBase} حصة (آخر أسبوعين، معلمات البوابة)`, '', { icon: '📝', vcls: repRate == null ? '' : repRate >= .8 ? 'pos' : 'neg', click: 'openReports()' })}
      ${bizKpi('تحويل الحصص التجريبية', z.trialDecided ? Math.round(z.trialWon / z.trialDecided * 100) + '%' : '—', `${z.trials} تجريبية في آخر 3 شهور${z.trialDecided ? ` · ${z.trialWon} من ${z.trialDecided} كمّلوا` : ''}${z.trials - z.trialDecided ? ` · ${z.trials - z.trialDecided} لسه من غير نتيجة` : ''}`, '', { icon: '🧪' })}
      ${bizKpi('فلوس عند الأسر', isAdmin ? fmtK(z.recv) + ' ج' : String(z.owing.length), `${z.owing.length} أسرة عليها مستحقات`, '', { icon: '🧾', vcls: z.owing.length ? 'neg' : 'pos', click: "state.finTab='families'; state.finF_families='owing'; switchTab('fin')" })}
    </div>
    <p class="sub small mt no-print">كل الأرقام محسوبة لحظياً من الحصص المسجلة. "آخر 30 يوم" مقارنة بالـ30 يوم اللي قبلهم.</p>`;
  state.bizSummary = { z, A, P, arpf, perHour, gm, runRev, runNet, lf, repRate };
  return html;
}
function bizCopy() {
  const s = state.bizSummary; if (!s) return;
  const { z, A } = s;
  const pct = r => r.slice(0, 3).map(x => `${x.k} ${Math.round(x.h / (A.h || 1) * 100)}%`).join('، ');
  const t = `📊 أكاديمية أستاذ أونلاين — ملخص ${new Date().toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' })}

👥 ${z.totals.fam} أسرة · ${z.totals.stu} طالب · ${z.totals.tut} معلم/ة
🎒 طلاب حضروا آخر 30 يوم: ${A.stu.size} (${A.fam.size} أسرة)
⏱ ساعات تدريس آخر 30 يوم: ${fmt(Math.round(A.h))} ساعة (${A.n} حصة)
${isAdmin ? `💰 إيراد آخر 30 يوم: ${fmt(A.rev)} ج · هامش بعد المعلمين ${Math.round(s.gm * 100)}%
🏷️ متوسط سعر الساعة: ${fmt(Math.round(s.perHour))} ج · متوسط إيراد الأسرة: ${fmt(Math.round(s.arpf))} ج/شهر
🚀 إيراد متوقع للـ12 شهر الجايين: ${fmt(Math.round(s.runRev))} ج · صافي ربح متوقع: ${fmt(Math.round(s.runNet))} ج (محسوب بمواسم السنة)
` : ''}🌍 البلاد: ${pct(z.byCountry)}
📚 المواد: ${pct(z.bySubj)}
✅ الالتزام: ${z.commit == null ? '—' : Math.round(z.commit * 100) + '%'}${z.trialDecided ? ` · تحويل التجريبي: ${Math.round(z.trialWon / z.trialDecided * 100)}%` : ''}`;
  copyText(t, 'اتنسخ الملخص ✓');
}
function bizPrint() { document.body.classList.add('print-biz'); setTimeout(() => { window.print(); setTimeout(() => document.body.classList.remove('print-biz'), 500); }, 50); }

/* ============================================================
   متابعة الأسر: مين كان معانا السنة اللي فاتت ومجاش السنة دي، ومين بعد عننا
   السنة الدراسية من سبتمبر لأغسطس
   ============================================================ */
async function loadRetention() {
  const now = new Date(), from = addMonths(acadStart(now), -12);
  try {
    const [hist, ss, up] = await Promise.all([
      q(sb.from('family_history').select('family_name,family_id,month,amount,hours,details,acquisition').order('month')),
      fetchAll(() => sb.from('sessions').select('id,student_id,scheduled_at,student_charge').eq('status', 'done').gte('scheduled_at', from.toISOString()).order('scheduled_at')),
      fetchAll(() => sb.from('sessions').select('id,student_id,scheduled_at').eq('status', 'scheduled').gte('scheduled_at', now.toISOString()).lte('scheduled_at', new Date(now.getTime() + 30 * 864e5).toISOString()).order('scheduled_at')),
    ]);
    state.ret = { hist, ss, up, at: Date.now() };
  } catch (e) { showToast(dbError(e), true); state.ret = { hist: [], ss: [], up: [], at: Date.now(), err: true }; }
  if (state.repView === 'ret') renderReports();
}
function retCompute() {
  const { hist, ss, up } = state.ret, now = new Date(), st = acadStart(now), lst = addMonths(st, -12);
  const stK = monthKey(st), lstK = monthKey(lst), F = {};
  const get = (key, name, f) => F[key] ||= { key, name, f, months: new Set(), last: 0, ly: 0, ty: 0, src: '', kids: new Set(), up: 0, det: '' };
  hist.forEach(h => { const f = h.family_id ? byId(state.families, h.family_id) : null; const x = get(f ? f.id : 'h:' + h.family_name, f ? f.name : h.family_name, f);
    const k = h.month.slice(0, 7); x.months.add(k); x.last = Math.max(x.last, addMonths(new Date(h.month + 'T12:00'), 1).getTime() - 864e5);
    if (k >= lstK && k < stK) x.ly += +h.amount || 0; if (k >= stK) x.ty += +h.amount || 0; if (h.acquisition) x.src = h.acquisition; if (h.details) x.det = h.details; });
  ss.forEach(s => { const stu = byId(state.students, s.student_id), f = stu && byId(state.families, stu.family_id); if (!f) return; const x = get(f.id, f.name, f);
    const t = new Date(s.scheduled_at), k = monthKey(t); x.months.add(k); x.last = Math.max(x.last, t.getTime()); x.kids.add(stu.name);
    const c = Number(s.student_charge || 0); if (k >= lstK && k < stK) x.ly += c; if (k >= stK) x.ty += c; });
  up.forEach(s => { const stu = byId(state.students, s.student_id), f = stu && byId(state.families, stu.family_id); if (f) get(f.id, f.name, f).up++; });
  const all = Object.values(F);
  all.forEach(x => { if (x.f) { x.src = x.f.acquisition || x.src; x.cur = x.f.currency; } else x.cur = 'AED';
    const ms = [...x.months].sort(); x.lastMonth = ms[ms.length - 1]; x.firstMonth = ms[0];
    const lyM = ms.filter(k => k >= lstK && k < stK); x.inLY = lyM.length > 0; x.inTY = ms.some(k => k >= stK); x.lyMonths = lyM.length;
    x.exams = x.inLY && lyM.every(k => ['05', '06'].includes(k.slice(5))); // جم في الامتحانات بس
    x.days = x.last ? Math.floor((Date.now() - x.last) / 864e5) : null; });
  const lost = all.filter(x => x.inLY && !x.inTY).sort((a, b) => b.ly - a.ly);
  const kept = all.filter(x => x.inLY && x.inTY);
  const fresh = all.filter(x => !x.inLY && x.inTY && x.firstMonth >= stK).sort((a, b) => b.ty - a.ty);
  const quiet = all.filter(x => x.inTY && x.days != null && x.days >= 10 && !x.up).sort((a, b) => b.days - a.days);
  const never = state.families.filter(f => state.students.some(s => s.family_id === f.id) && !F[f.id]);
  return { lost, kept, fresh, quiet, never, lyN: lost.length + kept.length, st, lst };
}
const retMarks = () => { try { return JSON.parse(localStorage.getItem('ret_marks') || '{}'); } catch (e) { return {}; } };
function retMark(key) { const m = retMarks(); if (m[key]) delete m[key]; else m[key] = new Date().toISOString(); try { localStorage.setItem('ret_marks', JSON.stringify(m)); } catch (e) {} renderReports(); }
const retParent = n => (n || '').replace(/^(أسرة|عائلة)\s+/, '').replace(/\s*\(.*\)\s*/g, '').trim();
function retMsg(key, kind) {
  const z = retCompute(), x = [...z.lost, ...z.quiet].find(y => y.key === key); if (!x) return;
  const p = retParent(x.name), hi = `السلام عليكم ورحمة الله يا ${p} 🌷\nإزيكم وإزي الولاد؟`;
  const t = kind === 'quiet'
    ? `${hi}\nلاحظنا إن الحصص وقفت من حوالي ${x.days} يوم، وحابين نطمن إن كل حاجة تمام 🙏\nلو محتاجين نرجّع المواعيد، أو نغيّر الوقت أو المعلمة، أو فيه أي حاجة مش مريحاكم — قولولنا وإحنا نظبطها على طول.\nأكاديمية أستاذ أونلاين 💙`
    : x.exams
    ? `${hi} وحشتونا في أكاديمية أستاذ أونلاين 💙\nالسنة الدراسية الجديدة بدأت، وحابين نطمن على الولاد ونعرف لو محتاجين متابعة أسبوعية أو مراجعات قبل امتحانات نص السنة — والمعلمات اللي كانوا معاهم موجودين.\nلو حابين نرتب مواعيد، قولولنا الأيام والأوقات اللي تناسبكم 🙏`
    : `${hi} وحشتونا في أكاديمية أستاذ أونلاين 💙\nالسنة الدراسية الجديدة بدأت، وحابين نعرف لو تحبوا تكملوا معانا السنة دي.\nولو كان فيه أي حاجة مكانتش مريحاكم في الحصص اللي فاتت، يهمنا جداً نسمعها ونحسّنها 🙏`;
  copyText(t, 'اتنسخت رسالة المتابعة ✓ — ابعتها على الواتساب');
}
function renderRetention() {
  if (!state.ret || Date.now() - state.ret.at > 5 * 60e3) { if (!state._retLoading) { state._retLoading = true; loadRetention().finally(() => state._retLoading = false); } if (!state.ret) return '<div class="card empty">بيحمّل…</div>'; }
  const z = retCompute(), marks = retMarks();
  const ml = k => k ? new Date(k + '-15').toLocaleDateString('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' }) : '—';
  const yl = d => `${d.getFullYear()}/${d.getFullYear() + 1}`;
  const pct = z.lyN ? Math.round(z.kept.length / z.lyN * 100) : null;
  const markBtn = x => `<button class="btn ${marks[x.key] ? 'btn-brand' : 'btn-ghost'} sm" onclick="retMark(${jsq(x.key)})">${marks[x.key] ? `✓ اتواصلنا ${fmtShortDate(marks[x.key])}` : '☐ اتواصلنا'}</button>`;
  const card = (x, kind) => `<div class="card item fin-row${marks[x.key] ? ' ret-done' : ''}">
    <div class="item-head"><div><div class="item-title">${esc(x.name)}</div><div class="sub small">${x.src ? '📍 ' + esc(x.src) : 'المصدر مش متسجّل'}</div></div>
      ${kind === 'quiet' ? `<span class="badge b-cancel num">من ${x.days} يوم</span>` : x.exams ? '<span class="badge b-pending">📝 مراجعات امتحانات</span>' : `<span class="badge b-sched">${x.lyMonths} ${x.lyMonths === 1 ? 'شهر' : 'شهور'}</span>`}</div>
    <div class="meta"><span>آخر نشاط: <b>${kind === 'quiet' ? fmtShortDate(new Date(x.last).toISOString()) : ml(x.lastMonth)}</b></span>
      ${isAdmin && x.ly ? `<span>حسابهم السنة اللي فاتت: <b class="num"><bdi>${fmt(x.ly, 2)} ${x.cur}</bdi></b></span>` : ''}
      ${x.kids.size ? `<span>${[...x.kids].map(esc).join('، ')}</span>` : ''}</div>
    ${!x.kids.size && x.det ? `<div class="sub small">${esc(x.det)}</div>` : ''}
    <div class="actions"><button class="btn btn-wa sm" onclick="retMsg(${jsq(x.key)}, '${kind}')">📲 رسالة متابعة</button>${markBtn(x)}
      ${x.f ? `<button class="btn btn-ghost sm" onclick="openFamilyStatement(${jsq(x.f.id)})">📒 كشف حساب</button>` : ''}</div></div>`;
  return `<div class="section-title"><h2>🔁 الأسر بين السنة دي واللي فاتت</h2></div>
    <p class="sub small mb">السنة الدراسية من سبتمبر لأغسطس · السنة اللي فاتت ${yl(z.lst)} · السنة دي ${yl(z.st)}</p>
    <div class="kpis">
      ${bizKpi('أسر السنة اللي فاتت', z.lyN, `من سبتمبر ${z.lst.getFullYear()} لأغسطس ${z.st.getFullYear()}`, '', { icon: '📅' })}
      ${bizKpi('كمّلوا معانا', z.kept.length, pct == null ? '' : `نسبة الاستمرار ${pct}%`, '', { icon: '🤝', vcls: 'pos' })}
      ${bizKpi('لسه ماجوش السنة دي', z.lost.length, `${z.lost.filter(x => x.exams).length} منهم كانوا مراجعات امتحانات بس`, '', { icon: '📞', vcls: z.lost.length ? 'neg' : '' })}
      ${bizKpi('أسر جديدة السنة دي', z.fresh.length, z.fresh.length ? z.fresh.slice(0, 3).map(x => retParent(x.name)).join('، ') + (z.fresh.length > 3 ? '…' : '') : '', '', { icon: '✨' })}
    </div>
    <div class="section-title"><h2>📞 كانوا معانا السنة اللي فاتت ولسه ماجوش (${z.lost.length})</h2></div>
    <p class="sub small mb">ابعتلهم رسالة متابعة: هل محتاجين مراجعات؟ هيكملوا؟ ولو مش هيكملوا نعرف ليه. علّم "اتواصلنا" بعد ما تبعت.</p>
    <div class="list">${z.lost.map(x => card(x, 'lost')).join('') || '<div class="card empty">كل أسر السنة اللي فاتت كمّلوا 🎉</div>'}</div>
    <div class="section-title"><h2>⏸️ بعدوا عننا السنة دي (${z.quiet.length})</h2></div>
    <p class="sub small mb">أسر حضرت السنة دي، بس آخر حصة من 10 أيام أو أكتر ومفيش حصص جاية متسجلة في الـ30 يوم الجايين.</p>
    <div class="list">${z.quiet.map(x => card(x, 'quiet')).join('') || '<div class="card empty">مفيش أسر واقفة 👌</div>'}</div>
    ${z.kept.length ? `<div class="section-title"><h2>🤝 كمّلوا معانا (${z.kept.length})</h2></div><div class="card item">${z.kept.map(x => `<div class="dist-row"><span class="dist-k">${esc(x.name)}</span><span class="sub small">من ${ml(x.firstMonth)}</span></div>`).join('')}</div>` : ''}
    ${z.fresh.length ? `<div class="section-title"><h2>✨ جداد السنة دي (${z.fresh.length})</h2></div><div class="card item">${z.fresh.map(x => `<div class="dist-row"><span class="dist-k">${esc(x.name)}</span><span class="sub small">${esc(x.src || '')}</span><span class="sub small">من ${ml(x.firstMonth)}</span></div>`).join('')}</div>` : ''}
    ${z.never.length ? `<div class="section-title"><h2>🫥 متسجلين ومحضروش ولا حصة (${z.never.length})</h2></div><div class="card item">${z.never.map(f => `<div class="dist-row"><span class="dist-k">${esc(f.name)}</span></div>`).join('')}</div>` : ''}
    <p class="sub small mt">الأسر القديمة اللي قبل السيستم جاية من الحسابات القديمة (من غير أرقام تليفونات) — الرسالة بتتنسخ وتبعتها إنت من الواتساب.</p>`;
}

/* ----- لينك بوابة ولي الأمر (من ملف الأسرة) ----- */
const parentUrl = token => new URL('./', location.href).href + '?p=' + token;
const studentUrl = token => token ? new URL('./', location.href).href + '?s=' + token : '';
async function toggleParentFinance(fid) {
  const f = byId(state.families, fid); const v = f.portal_finance === false;
  try { await q(sb.from('families').update({ portal_finance: v }).eq('id', fid)); f.portal_finance = v; showToast(v ? 'الحساب ظاهر للأسرة ✓' : 'الحساب اتخفى من البوابة'); openParentLink(fid); }
  catch (e) { showToast(dbError(e), true); }
}
async function openParentLink(fid, regen) {
  const f = byId(state.families, fid); if (!f) return;
  try {
    let links = await q(sb.from('parent_links').select('*').eq('family_id', fid).eq('revoked', false).order('created_at', { ascending: false }));
    if (regen && links.length) { await q(sb.from('parent_links').update({ revoked: true }).in('id', links.map(l => l.id))); links = []; }
    if (!links.length) { const [n] = await q(sb.from('parent_links').insert({ family_id: fid, label: f.name }).select()); links = [n]; }
    state._plAt = 0; if (typeof loadParentLinks === 'function') loadParentLinks(true);
    const l = links[0], url = parentUrl(l.token);
    const devs = await q(sb.from('parent_push').select('id').eq('link_id', l.id));
    // 🎒 لينك لكل ابن (لجهازه) — بيتعمل أوتوماتيك لو مش موجود
    const kids = state.students.filter(x => x.family_id === fid);
    let sl = kids.length ? await q(sb.from('student_links').select('*').in('student_id', kids.map(x => x.id)).eq('revoked', false)) : [];
    const miss = kids.filter(x => !sl.some(y => y.student_id === x.id));
    if (miss.length) sl = sl.concat(await q(sb.from('student_links').insert(miss.map(x => ({ student_id: x.id }))).select()));
    const kidLinks = kids.map(x => ({ name: String(x.name).split(' (')[0], url: studentUrl(sl.find(y => y.student_id === x.id)?.token), seen: sl.find(y => y.student_id === x.id)?.last_seen }));
    window._kidLinks = kidLinks;
    // 📩 الدعوة على مراحل: الأولى كاملة، وبعدين تذكيرين أقصر (لو لسه ما فتحوش)
    const cnt = l.invite_count || (l.sent_at ? 1 : 0), stage = l.last_seen ? 1 : Math.min(3, cnt + 1);
    window._invMsgs = { 1: parentInviteText(url, f.portal_finance !== false, kidLinks), 2: parentInviteNudge(url, kidLinks, 2), 3: parentInviteNudge(url, kidLinks, 3) };
    window._invStage = stage; window._invLink = l.id; window._invFam = f;
    window._parentMsg = window._invMsgs[stage];
    const lastInv = l.last_invite_at || l.sent_at, tooSoon = !l.last_seen && cnt && lastInv && Date.now() - new Date(lastInv) < 2 * 864e5;
    const invStatus = l.last_seen ? `✅ الأسرة فتحت البوابة ${ago(l.last_seen)}` : cnt ? `📩 اتبعتت ${cnt === 1 ? 'الدعوة مرة' : cnt + ' مرات'} — آخر مرة ${ago(lastInv)} — <b>لسه ما فتحوش</b>${tooSoon ? '<br>⏳ الأحسن تستنى يومين بين كل رسالة والتانية.' : ''}` : '';
    openModal(`📱 بوابة ولي الأمر — ${f.name}`, `
      <p class="small">صفحة خاصة بالأسرة فيها مواعيد الحصص بتوقيتهم، ولينك الحصة، وتقارير المعلمين بعد ما تتبعت. لما يفعّلوا التنبيهات بيوصلهم تذكير قبل الحصة بساعة وبربع ساعة، ولو ماأكدوش التذكير بيتكرر كل 3 دقايق، وإنتوا بيوصلكم تنبيه لو لسه ماأكدوش قبل الحصة بحوالي 7 دقايق عشان ترنّوا على الجروب.</p>
      <div class="card item mt"><div class="small sub">اللينك الخاص بالأسرة</div><div dir="ltr" class="small" style="word-break:break-all">${esc(url)}</div>
        <div class="meta mt"><span>📱 موبايلات مفعّل عليها التنبيهات: <b>${devs.length}</b></span><span>آخر فتح: <b>${l.last_seen ? ago(l.last_seen) : 'لسه مافتحوش'}</b></span></div></div>
      ${kidLinks.length ? `<div class="card item mt"><b>🎒 لينك لكل ابن</b><div class="sub small">لتابلت أو لابتوب الابن: حصصه وزرار دخول الحصة ورحلته وأوسمته — من غير فلوس ولا طلبات.</div>
        ${kidLinks.map((x, i) => `<div class="item-head mt"><span>${esc(x.name)} <span class="sub small">${x.seen ? '· فتح ' + ago(x.seen) : '· لسه مافتحش'}</span></span><span><a class="btn btn-ghost sm" href="${esc(x.url)}&pv=1" target="_blank" rel="noopener">👁</a> <button class="btn btn-ghost sm" onclick="copyText(window._kidLinks[${i}].url, 'اتنسخ لينك ${esc(x.name)} ✓')">📋 نسخ</button></span></div>`).join('')}</div>` : ''}
      <div class="card item mt"><div class="item-head"><div><b>💳 الحساب في البوابة</b><div class="sub small">${f.portal_finance === false ? 'مخفي — الأسرة مش شايفة الرصيد ولا الكشف ولا المدفوعات.' : 'ظاهر — الأسرة شايفة رصيدها، كشف كل شهر، المدفوعات، والباقة.'}</div></div>
        <button class="btn btn-ghost sm" onclick="toggleParentFinance(${jsq(fid)})">${f.portal_finance === false ? 'إظهار' : 'إخفاء'}</button></div>
        ${f.portal_finance === false ? '' : '<div class="sub small mt">⚠️ الرصيد بيتحسب من الحصص اللي اتسجلت "تمت" — خلي الحصص تتقفل أول بأول عشان الكشف يبقى مظبوط.</div>'}</div>
      <div class="section-title"><h2>📲 رسالة الدعوة</h2></div>
      ${invStatus ? `<div class="card item small">${invStatus}</div>` : ''}
      ${l.last_seen ? '' : `<div class="chips" id="inv-stages">${[[1, 'الدعوة الكاملة'], [2, 'تذكير قصير'], [3, 'تذكير + مساعدة']].map(([k, t]) => `<button class="chip ${k === stage ? 'active' : ''}" onclick="invPick(${k})">${k === Math.min(3, cnt + 1) ? '⭐ ' : ''}${t}</button>`).join('')}</div>`}
      ${l.sent_at || l.last_seen ? '' : '<div class="sub small">📩 أول ما تدوس «نسخ وفتح الجروب» أو «رقم خاص» أو «نسخ النص»، الأسرة هتتسجل إنها اتبعتلها الدعوة.</div>'}
      <div id="inv-box">${invBoxHtml(f)}</div>
      <div class="modal-foot">
        <a class="btn btn-ghost" href="${esc(url)}&pv=1" target="_blank" rel="noopener">👁 معاينة كأني ولي الأمر</a>
        <button class="btn btn-ghost" onclick="if(confirm('اللينك القديم هيبطل يشتغل والأسرة محتاجة اللينك الجديد. متأكد؟')) openParentLink(${jsq(fid)}, true)">🔄 لينك جديد</button>
      </div>`);
  } catch (e) { showToast(dbError(e), true); }
}
function invBoxHtml(f) { return `<div class="msg-preview">${esc(window._parentMsg)}</div><div onclick="markInviteSent(window._invLink, window._invStage)">${msgActionsHtml(window._parentMsg, { group: f.whatsapp_group, phone: f.whatsapp, country: f.country, editFamily: f.id })}</div>`; }
function invPick(k) {
  window._invStage = k; window._parentMsg = window._invMsgs[k];
  document.querySelectorAll('#inv-stages .chip').forEach((c, i) => c.classList.toggle('active', i + 1 === k));
  const box = document.getElementById('inv-box'); if (box) box.innerHTML = invBoxHtml(window._invFam || {});
}
// 📩 الدعوة اتبعتت (مش بس اللينك اتعمل) — وبنعدّ كل تذكير
async function markInviteSent(id, stage = 1) {
  const key = id + ':' + stage; if ((window._sentInv ||= new Set()).has(key)) return; window._sentInv.add(key);
  const now = new Date().toISOString();
  try { await sb.from('parent_links').update({ sent_at: now }).eq('id', id).is('sent_at', null);
    await sb.from('parent_links').update({ invite_count: stage, last_invite_at: now }).eq('id', id).lt('invite_count', stage);
    state._plAt = 0; if (typeof loadParentLinks === 'function') loadParentLinks(true); } catch (e) {}
}
// تذكير للأسر اللي ما فتحوش: أقصر بكتير، باسم الأبناء، وخطوة واحدة (مفيش أسماء معلمين)
function parentInviteNudge(url, kids = [], stage = 2) {
  const names = kids.map(x => x.name).filter(Boolean), nm = names.length ? names.join(' و') : 'الأبناء';
  const t2 = new Date() < new Date('2027-01-04') ? '📚 ومع بداية الفصل الثاني (4 يناير) هتلاقوا دروس المنهج جاهزة للمراجعة مع صقّور 🦉\n' : '';
  return stage === 2 ? `السلام عليكم ورحمة الله 🌷
تذكير بسيط: صفحة ${nm} في أكاديمية أستاذ أونلاين جاهزة 👇
📅 مواعيد الحصص بتوقيتكم + تذكير قبل كل حصة
📝 تقرير المعلم بعد كل حصة
🎯 تمرين قصير على نفس الدرس
${t2}
${url}

افتحوا الرابط بس — بدون تسجيل ولا كلمة مرور ✨
أكاديمية أستاذ أونلاين 💙`
  : `السلام عليكم ورحمة الله 🌷
لاحظنا إن صفحة ${nm} لسه ما اتفتحتش 🙂
لو الرابط مش بيفتح معاكم أو محتاجين مساعدة، ردّوا على الرسالة دي بكلمة «مساعدة» ونساعدكم خطوة بخطوة 🙏

${url}

أكاديمية أستاذ أونلاين 💙`;
}
function parentInviteText(url, fin, kids = []) {
  return `السلام عليكم ورحمة الله 🌷
يسعدنا إبلاغكم بأنه أصبح لأسرتكم صفحة خاصة في أكاديمية أستاذ أونلاين، فيها:
📅 مواعيد حصص الأبناء بتوقيتكم
🔔 تذكير قبل كل حصة يتكرر حتى تضغطوا «✅ تم» — ولو الصفحة مفتوحة يرنّ الجوال قبل الحصة ⏰ حتى لا تفوتكم أي حصة
🎥 رابط دخول الحصة
📝 تقارير المعلمين بعد كل حصة ومتابعة مستوى كل ابن
🎯 تمرين قصير بعد الحصة على نفس الدرس — يراجعه المعلم، ويحلّه الابن زي اللعبة، وتشوفوا نتيجته
📸 الابن يصوّر حل الواجب (أو يسجّل صوته) ويرفعه من صفحته، والمعلم يصحّحه وتشوفوا ردّه
🗺️ خريطة منهج المدرسة لكل مادة: تعرفوا الدروس اللي اتشرحت، وكل درس «رحلة» يذاكرها الابن مع صقّور — شرح بالصوت وأسئلة وتحدي ونقط 🎮
🏠 وبنقط المذاكرة الابن بيصلّح «بيت صقّور» حاجة حاجة — يعني بيذاكر علشان يكمّل البيت 😉
🗺️ رحلة كل ابن وأوسمته وشهادته الشهرية 🏆
💐 تقدروا تشكروا المعلم/ة على الحصة بضغطة
${fin ? '💳 كشف الحساب والمدفوعات وبيانات التحويل ورفع إيصال الدفع\n' : ''}✉️ إرسال طلبات التأجيل والرسائل للمعلمين عن طريق الإشراف

الرابط الخاص بأسرتكم (يُرجى عدم مشاركته):
${url}

📱 الآيفون: افتحوا الرابط في Safari ← زر المشاركة ⬆︎ ← «إضافة إلى الشاشة الرئيسية» ← افتحوها من الأيقونة واضغطوا 🔕 لتفعيل التنبيهات.
📱 الأندرويد: افتحوا الرابط في Chrome ← اضغطوا «تفعيل» للتنبيهات ← ومن القائمة ⋮ اختاروا «إضافة إلى الشاشة الرئيسية».
${kids.filter(x => x.url).length ? `
💻 وللأبناء: رابط خاص لكل ابن يفتحه على التابلت أو اللابتوب اللي بيحضر منه — فيه حصصه وزرار «🎥 ادخل الحصة» ورنّة قبل الحصة، وتمارين بعد الحصة ورفع حل الواجب، ويذاكر رحلات دروس منهجه مع صقّور، ويختار شخصيته ويتابع رحلته وأوسمته (بدون أي بيانات مالية):
⚠️ كل لينك خاص بابن واحد — افتحوه على جهازه هو، والصفحة هتسأله «إنت مين؟» أول مرة للتأكيد.
${kids.filter(x => x.url).map(x => `\n🎒 ${x.name} فقط 👇\n${x.url}`).join('\n')}

📲 ولو احتجتوا أي لينك تاني: من صفحة الأسرة ← كارت الابن ← «📲 صفحة الابن على جهازه».
` : ''}
أكاديمية أستاذ أونلاين 💙`;
}

/* ============================================================
   الاستفسارات (Leads): كل حد سأل → تجريبية → اشترك أو لأ
   ============================================================ */
const LEAD_ST = { new: { l: 'جديد', c: 'b-sched' }, talking: { l: 'بنتكلم', c: 'b-pending' }, trial_booked: { l: 'تجريبية محجوزة', c: 'b-trial' },
  trial_done: { l: 'حضر التجريبية', c: 'b-rev' }, won: { l: '✅ اشترك', c: 'b-done' }, lost: { l: 'ماشتركش', c: 'b-cancel' }, later: { l: '⏳ بعدين', c: 'b-pending' } };
const LEAD_STAGE = { new: 0, talking: 1, trial_booked: 2, trial_done: 3, won: 4 };
const LEAD_SRC = { instagram: '📸 إنستجرام', whatsapp: '💬 واتساب', referral: '🤝 ترشيح', facebook: '📘 فيسبوك', tiktok: '🎵 تيك توك', other: 'تاني' };
const LEAD_LOST = ['السعر غالي', 'المواعيد مش مناسبة', 'مردّش بعد التجريبية', 'مردّش خالص', 'مش مقتنع بالأونلاين', 'لقى مدرّس تاني', 'كان بيسأل بس', 'تاني'];
function openFamFilter(k) { // من التنبيهات → قسم الأسر على الفلتر ده على طول
  state.famFilter = k; const fs = document.getElementById('family-search'); if (fs) fs.value = '';
  switchTab('families'); if ((state.famView || 'fams') !== 'fams') setFamView('fams'); renderFamilies();
}
function renderFamSwitch() {
  const el = document.getElementById('fam-switch'); if (!el) return;
  const v = state.famView || 'fams', due = (state.leads || []).filter(leadDue).length;
  el.innerHTML = `<button class="chip ${v === 'fams' ? 'active' : ''}" onclick="setFamView('fams')">👨‍👩‍👧 الأسر</button>
    <button class="chip ${v === 'stus' ? 'active' : ''}" onclick="setFamView('stus')">🎓 الطلاب</button>
    <button class="chip ${v === 'leads' ? 'active' : ''}" onclick="setFamView('leads')">📥 الاستفسارات${due ? ` <span class="badge b-cancel">${due}</span>` : ''}</button>`;
}
function setFamView(v) {
  state.famView = v; renderFamSwitch();
  document.getElementById('fam-main').classList.toggle('hidden', v !== 'fams');
  document.getElementById('leads-view').classList.toggle('hidden', v !== 'leads');
  document.getElementById('students-view').classList.toggle('hidden', v !== 'stus');
  if (v === 'leads') { if (!state.leads) loadLeads(); else renderLeads(); }
  if (v === 'stus') loadStudentView();
}
async function loadLeads() {
  const el = document.getElementById('leads-view'); if (!state.leads) el.innerHTML = '<div class="card empty">بيحمّل…</div>';
  try { state.leads = await fetchAll(() => sb.from('leads').select('*').order('created_at', { ascending: false })); }
  catch (e) { showToast(dbError(e), true); state.leads = []; }
  renderFamSwitch(); renderLeads();
}
const leadOpen = l => !['won', 'lost'].includes(l.status);
const leadDue = l => leadOpen(l) && (l.next_followup ? l.next_followup <= todayStr() : l.status === 'new');
function leadRange() {
  const p = state.leadPeriod || 'all', n = new Date();
  if (p === 'month') return new Date(n.getFullYear(), n.getMonth(), 1);
  if (p === '30') return new Date(n.getTime() - 30 * 864e5);
  if (p === '90') return new Date(n.getTime() - 90 * 864e5);
  return null;
}
function leadFunnel(list) {
  const n = list.length, talk = list.filter(l => l.stage >= 1 || l.status === 'lost' || l.status === 'later').length;
  const booked = list.filter(l => l.stage >= 2).length, came = list.filter(l => l.stage >= 3).length, won = list.filter(l => l.status === 'won').length;
  return { n, talk, booked, came, won };
}
const pctOf = (a, b) => b ? Math.round(a / b * 100) + '%' : '—';
function renderLeads() {
  const el = document.getElementById('leads-view'); if (!el) return;
  const all = state.leads || [], from = leadRange();
  const inP = from ? all.filter(l => new Date(l.created_at) >= from) : all;
  const F = state.leadFilter || 'open', Q = normAr(state.leadQ || '');
  const tests = { open: leadOpen, due: leadDue, new: l => l.status === 'new', talking: l => l.status === 'talking', trial_booked: l => l.status === 'trial_booked', trial_done: l => l.status === 'trial_done', won: l => l.status === 'won', lost: l => l.status === 'lost', later: l => l.status === 'later', all: () => true };
  const chips = [['due', '🔔 محتاج متابعة'], ['open', 'مفتوح'], ['new', 'جديد'], ['talking', 'بنتكلم'], ['trial_booked', 'تجريبية محجوزة'], ['trial_done', 'حضر التجريبية'], ['won', 'اشترك'], ['lost', 'ماشتركش'], ['later', 'بعدين'], ['all', 'الكل']];
  const rows = inP.filter(tests[F] || tests.open).filter(l => !Q || normAr(`${l.name} ${l.phone || ''} ${l.kids || ''} ${l.notes || ''} ${l.campaign || ''} ${l.referred_by || ''}`).includes(Q))
    .sort((a, b) => (leadDue(b) - leadDue(a)) || (b.created_at > a.created_at ? 1 : -1));
  const f = leadFunnel(inP);
  const bySrc = {}; inP.forEach(l => { (bySrc[l.source] ||= []).push(l); });
  const lostR = {}; inP.filter(l => l.status === 'lost').forEach(l => { const k = l.lost_reason || 'من غير سبب'; lostR[k] = (lostR[k] || 0) + 1; });
  const step = (lbl, v, base, sub) => `<div class="card kpi"><div class="l">${lbl}</div><div class="v num">${v}</div><div class="s">${sub || ''}${base != null ? ` <b>${pctOf(v, base)}</b>` : ''}</div></div>`;
  el.innerHTML = `
    <div class="toolbar"><input class="input search" id="lead-q" placeholder="🔎 ابحث بالاسم أو الرقم أو الأولاد…" value="${esc(state.leadQ || '')}" oninput="state.leadQ=this.value; renderLeads(); const n = document.getElementById('lead-q'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); }">
      <select class="input" style="max-width:180px" onchange="state.leadPeriod=this.value; renderLeads()">${[['all', 'من الأول'], ['month', 'الشهر ده'], ['30', 'آخر 30 يوم'], ['90', 'آخر 3 شهور']].map(([v, l]) => `<option value="${v}" ${(state.leadPeriod || 'all') === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <button class="btn btn-brand" onclick="openLeadForm()">+ استفسار جديد</button></div>
    <div class="kpis">
      ${step('📥 استفسروا', f.n, null, 'في الفترة')}
      ${step('🧪 حجزوا تجريبية', f.booked, f.n, 'من اللي استفسروا')}
      ${step('🎒 حضروا التجريبية', f.came, f.booked, 'من اللي حجزوا')}
      ${step('✅ اشتركوا', f.won, f.came, 'من اللي حضروا')}
    </div>
    ${f.n ? `<p class="sub small mb">من كل 10 بيستفسروا، حوالي <b>${f.n ? Math.round(f.won / f.n * 10) : 0}</b> بيشتركوا (${pctOf(f.won, f.n)}).</p>` : ''}
    ${Object.keys(bySrc).length ? `<div class="grid2 biz-grid"><div class="card item"><h3>حسب المصدر</h3>${Object.entries(bySrc).sort((a, b) => b[1].length - a[1].length).map(([k, ls]) => { const z = leadFunnel(ls); return `<div class="dist-row"><span class="dist-k">${LEAD_SRC[k] || esc(k)}</span><span class="sub small">${z.n} استفسار · ${z.booked} تجريبية</span><span class="num"><b>${z.won}</b> اشترك</span><span class="num small sub">${pctOf(z.won, z.n)}</span></div>`; }).join('')}</div>
      <div class="card item"><h3>ليه ماشتركوش؟</h3>${Object.entries(lostR).sort((a, b) => b[1] - a[1]).map(([k, c]) => `<div class="dist-row"><span class="dist-k">${esc(k)}</span><span class="num"><b>${c}</b></span></div>`).join('') || '<div class="sub small">لسه مفيش</div>'}</div></div>` : ''}
    <div class="chips mt">${chips.map(([k, l]) => { const c = inP.filter(tests[k]).length; return (c || k === F || ['due', 'open', 'all'].includes(k)) ? `<button class="chip ${F === k ? 'active' : ''}" onclick="state.leadFilter='${k}'; renderLeads()">${l} <span class="sub">${c}</span></button>` : ''; }).join('')}</div>
    <div class="list">${rows.map(leadCard).join('') || `<div class="card empty">${all.length ? 'مفيش استفسارات بالفلتر ده' : 'سجّل أول استفسار — كل حد يسأل على إنستجرام أو واتساب'}<br><button class="btn btn-brand mt" onclick="openLeadForm()">+ استفسار جديد</button></div>`}</div>`;
}
function leadCard(l) {
  const st = LEAD_ST[l.status] || LEAD_ST.new, id = jsq(l.id), due = leadDue(l);
  const next = { new: ['talking', '💬 كلّمته'], talking: ['trial_booked', '🧪 حجز تجريبية'], trial_booked: ['trial_done', '🎒 حضر التجريبية'], trial_done: ['won', '✅ اشترك'], later: ['talking', '💬 رجعنا نتكلم'] }[l.status];
  const fam = l.family_id ? byId(state.families, l.family_id) : null;
  const wa = l.phone ? l.phone.replace(/[^0-9]/g, '') : '';
  return `<div class="card item fin-row${due ? ' lead-due' : ''}">
    <div class="item-head"><div><div class="item-title">${COUNTRIES[l.country]?.flag || ''} ${esc(l.name)}</div>
      <div class="sub small">${LEAD_SRC[l.source] || esc(l.source)}${l.referred_by ? ' · من ' + esc(l.referred_by) : ''}${l.campaign ? ' · ' + esc(l.campaign) : ''} · ${fmtShortDate(l.created_at)}</div></div>
      <span class="badge ${st.c}">${st.l}</span></div>
    ${l.kids ? `<div class="small">🎒 ${esc(l.kids)}</div>` : ''}
    ${l.status === 'lost' && l.lost_reason ? `<div class="small neg">السبب: ${esc(l.lost_reason)}</div>` : ''}
    ${l.next_followup && leadOpen(l) ? `<div class="small ${due ? 'neg' : 'sub'}">🔔 متابعة: ${fmtShortDate(l.next_followup + 'T12:00')}${due ? ' — النهارده أو فات' : ''}</div>` : (l.status === 'new' ? '<div class="small neg">🔔 لسه محدش رد عليه</div>' : '')}
    ${l.notes ? `<div class="sub small">${esc(l.notes)}</div>` : ''}
    ${fam ? `<div class="small pos">✓ بقت أسرة: ${esc(fam.name)}</div>` : ''}
    <div class="actions">
      ${next ? `<button class="btn btn-brand sm" onclick="leadStatus(${id}, '${next[0]}')">${next[1]}</button>` : ''}
      ${l.status === 'won' && !fam ? `<button class="btn btn-brand sm" onclick="leadToFamily(${id})">➕ سجّلها أسرة</button>` : ''}
      ${leadOpen(l) ? `<button class="btn btn-ghost sm" onclick="leadLost(${id})">✖ ماشتركش</button>` : ''}
      ${wa ? `<a class="btn btn-wa sm" href="https://wa.me/${wa}" target="_blank" rel="noopener">📲 واتساب</a>` : ''}
      <button class="btn btn-ghost sm" onclick="openLeadForm(${id})">✎ تعديل</button></div></div>`;
}
async function leadStatus(id, status, extra = {}) {
  const l = (state.leads || []).find(x => x.id === id); if (!l) return;
  const row = { status, status_at: new Date().toISOString(), ...extra };
  if (LEAD_STAGE[status] != null) row.stage = Math.max(l.stage || 0, LEAD_STAGE[status]);
  if (status === 'won' || status === 'lost') row.next_followup = null;
  try { await q(sb.from('leads').update(row).eq('id', id)); Object.assign(l, row); showToast(`${LEAD_ST[status].l} ✓`); renderFamSwitch(); renderLeads();
    if (status === 'won' && !l.family_id) leadToFamily(id); }
  catch (e) { showToast(dbError(e), true); }
}
function leadLost(id) {
  const l = state.leads.find(x => x.id === id);
  openModal(`ماشتركش — ${l.name}`, formHtml([
    { name: 'lost_reason', label: 'السبب', type: 'select', required: true, options: LEAD_LOST.map(x => ({ v: x, l: x })), placeholder: 'اختار…' },
    { name: 'notes', label: 'ملاحظات', type: 'textarea', value: l.notes },
    { name: 'later', label: 'ممكن نرجعله تاني؟ (تاريخ متابعة)', type: 'date', hint: 'لو حطيت تاريخ هيتسجّل "بعدين" بدل "ماشتركش"' },
  ], 'حفظ'));
  window._formSubmit = () => runSubmit(async () => {
    const later = fv('later');
    closeModal(); await leadStatus(id, later ? 'later' : 'lost', { lost_reason: fv('lost_reason'), notes: fv('notes') || null, next_followup: later || null });
  });
}
function leadToFamily(id) {
  const l = state.leads.find(x => x.id === id); if (!l) return;
  const c = COUNTRIES[l.country] ? l.country : 'الإمارات';
  const acq = l.source === 'referral' ? `إحالة${l.referred_by ? ' من ' + l.referred_by : ''}` : `${(LEAD_SRC[l.source] || l.source).replace(/^\S+\s/, '')}${l.campaign ? ' — ' + l.campaign : ''}`;
  openFamilyForm(null, { _leadId: l.id, name: /^(أسرة|عائلة)/.test(l.name) ? l.name : 'أسرة ' + l.name, country: c, currency: COUNTRIES[c].cur, whatsapp: (l.phone || '').replace(/[^0-9]/g, ''), acquisition: acq, notes: l.kids || '' });
}
function openLeadForm(id) {
  const l = id ? state.leads.find(x => x.id === id) : null;
  const fields = [
    { name: 'name', label: 'الاسم (ولي الأمر / الأسرة)', required: true, value: l?.name, placeholder: 'مثال: أم محمد' },
    [{ name: 'phone', label: 'رقم الواتساب', type: 'tel', value: l?.phone, placeholder: '9715xxxxxxxx' },
     { name: 'country', label: 'الدولة', type: 'select', value: l?.country || 'الإمارات', options: Object.keys(COUNTRIES).map(k => ({ v: k, l: `${COUNTRIES[k].flag} ${k}` })) }],
    [{ name: 'source', label: 'جه منين؟', type: 'select', required: true, value: l?.source || 'instagram', options: Object.entries(LEAD_SRC).map(([v, x]) => ({ v, l: x })) },
     { name: 'campaign', label: 'الحملة / الإعلان', value: l?.campaign, placeholder: 'مثال: إعلان الإمارات أكتوبر' }],
    { name: 'referred_by', label: 'لو ترشيح: مين رشّحه؟', value: l?.referred_by, list: state.families.map(f => f.name) },
    { name: 'kids', label: 'الأولاد والصفوف والمواد', type: 'textarea', value: l?.kids, placeholder: 'مثال: بنت الصف الخامس رياضيات وإنجليزي · منهج إماراتي' },
    [{ name: 'status', label: 'الحالة', type: 'select', value: l?.status || 'new', options: Object.entries(LEAD_ST).map(([v, x]) => ({ v, l: x.l })) },
     { name: 'next_followup', label: 'أكلمه تاني يوم', type: 'date', value: l?.next_followup || '' }],
    { name: 'lost_reason', label: 'لو ماشتركش: ليه؟', type: 'select', value: l?.lost_reason || '', options: LEAD_LOST.map(x => ({ v: x, l: x })), placeholder: '—' },
    { name: 'notes', label: 'ملاحظات', type: 'textarea', value: l?.notes },
  ];
  const del = l ? `<button type="button" class="btn btn-danger" style="margin-top:6px" onclick="closeModal(); confirmDelete(${jsq('الاستفسار ' + l.name)}, async () => { await q(sb.from('leads').delete().eq('id', ${jsq(l.id)})); state.leads = state.leads.filter(x => x.id !== ${jsq(l.id)}); renderLeads(); })">حذف</button>` : '';
  openModal(l ? 'تعديل استفسار' : 'استفسار جديد', formHtml(fields, 'حفظ', del));
  window._formSubmit = () => runSubmit(async () => {
    const status = fv('status');
    const row = { name: fv('name'), phone: fv('phone') || null, country: fv('country') || null, source: fv('source'), campaign: fv('campaign') || null, referred_by: fv('referred_by') || null,
      kids: fv('kids') || null, status, next_followup: fv('next_followup') || null, lost_reason: status === 'lost' || status === 'later' ? (fv('lost_reason') || null) : null, notes: fv('notes') || null };
    if (LEAD_STAGE[status] != null) row.stage = Math.max(l?.stage || 0, LEAD_STAGE[status]);
    if (!l || l.status !== status) row.status_at = new Date().toISOString();
    if (l) { await q(sb.from('leads').update(row).eq('id', l.id)); Object.assign(l, row); }
    else { const [n] = await q(sb.from('leads').insert(row).select()); (state.leads ||= []).unshift(n); }
    closeModal(); showToast('تم الحفظ ✓'); renderFamSwitch(); renderLeads();
    if (status === 'won' && !(l && l.family_id)) leadToFamily((l || state.leads[0]).id);
  });
}

/* ============================================================
   التحصيل: فلوس كل شهر اتحصّلت ولا لأ (بغض النظر عن يوم الدفع)
   الدفعات بتتوزع على أقدم شهر لسه عليه فلوس الأول
   ============================================================ */
async function loadCollect() {
  try {
    const [ss, tx] = await Promise.all([
      fetchAll(() => sb.from('sessions').select('student_id,scheduled_at,student_charge,revenue_egp,student_currency').eq('status', 'done').order('scheduled_at')),
      fetchAll(() => sb.from('family_transactions').select('family_id,amount,type,created_at').order('created_at')),
    ]);
    const byFam = {};
    ss.forEach(s => { const st = byId(state.students, s.student_id); if (!st) return; const c = Number(s.student_charge || 0); if (!c) return;
      const k = monthKey(new Date(s.scheduled_at)); const f = byFam[st.family_id] ||= { months: {}, credit: 0 };
      const m = f.months[k] ||= { billed: 0, egp: 0 }; m.billed += c; m.egp += Number(s.revenue_egp || 0); });
    tx.forEach(t => { const f = byFam[t.family_id] ||= { months: {}, credit: 0 }; f.credit += (t.type === 'refund' ? -1 : 1) * Number(t.amount); });
    Object.values(byFam).forEach(f => { let left = f.credit;
      Object.keys(f.months).sort().forEach(k => { const m = f.months[k]; const take = Math.max(0, Math.min(m.billed, left)); m.coll = take; m.rem = m.billed - take; left -= take; });
      f.advance = Math.max(0, left); });
    state.collect = { byFam, at: Date.now() };
    if (currentTab === 'fin' && state.finTab === 'collect') renderFinance();
  } catch (e) { showToast(dbError(e), true); }
}
function finCollectHtml() {
  if (!state.collect) { loadCollect(); return '<div class="card empty">بيحسب التحصيل…</div>'; }
  const r = state.fin.range, from = monthKey(r.fromD), to = monthKey(addMonths(r.toD, -1));
  const { byFam } = state.collect;
  const rows = [], byCur = {}; let bE = 0, cE = 0;
  state.families.forEach(f => { const x = byFam[f.id]; if (!x) return; let b = 0, c = 0, e = 0;
    Object.entries(x.months).forEach(([k, m]) => { if (k >= from && k <= to) { b += m.billed; c += m.coll; e += m.egp; } });
    if (!b) return; const cur = f.currency; const z = byCur[cur] ||= { b: 0, c: 0 }; z.b += b; z.c += c;
    bE += e; cE += b ? e * c / b : 0; rows.push({ f, b, c, rem: b - c, cur, adv: x.advance }); });
  rows.sort((a, b) => b.rem * fxRate(b.cur) - a.rem * fxRate(a.cur) || a.f.name.localeCompare(b.f.name, 'ar'));
  const rate = bE ? cE / bE : 0, open = rows.filter(x => x.rem > 0.01);
  // آخر 6 شهور
  const months = []; for (let i = 5; i >= 0; i--) months.push(monthKey(addMonths(new Date(), -i)));
  const mrows = months.map(k => { let b = 0, c = 0, n = 0, paidN = 0; Object.values(byFam).forEach(x => { const m = x.months[k]; if (!m) return; b += m.egp; c += m.billed ? m.egp * m.coll / m.billed : 0; n++; if (m.rem <= 0.01) paidN++; }); return { k, b, c, n, paidN }; }).filter(m => m.n);
  const curTxt = o => Object.entries(byCur).map(([cu, z]) => `<bdi>${fmt(o(z), 2)} ${cu}</bdi>`).join(' + ') || '—';
  return `<div class="card item mb fin-sum">📥 <b>فلوس ${esc(finPeriod().label)}</b>: كل أسرة كان عليها كام عن حصص الفترة دي، واتحصّل منها قد إيه لحد النهارده، حتى لو الدفع جه بعدها. الدفعات بتتحسب على أقدم شهر لسه عليه فلوس.</div>
    <div class="kpis">
      ${kpiCard('المفروض يتحصّل', isAdmin ? fmt(Math.round(bE)) + ' ج' : String(rows.length) + ' أسرة', curTxt(z => z.b))}
      ${kpiCard('اتحصّل', isAdmin ? fmt(Math.round(cE)) + ' ج' : String(rows.length - open.length) + ' أسرة', curTxt(z => z.c), '', { vcls: 'pos' })}
      ${kpiCard('لسه', isAdmin ? fmt(Math.round(bE - cE)) + ' ج' : String(open.length) + ' أسرة', curTxt(z => z.b - z.c), '', { vcls: open.length ? 'neg' : 'pos' })}
      ${kpiCard('نسبة التحصيل', Math.round(rate * 100) + '%', `${rows.length - open.length} من ${rows.length} أسرة خلّصت`, '', { vcls: rate >= .9 ? 'pos' : rate >= .6 ? 'warn-txt' : 'neg', cls: 'kpi-hero' })}
    </div>
    ${mrows.length > 1 ? `<div class="section-title"><h2>التحصيل شهر بشهر</h2></div>
    <div class="card item">${mrows.map(m => { const p = m.b ? m.c / m.b : 0; return `<div class="bar-row"><span class="bar-label">${new Date(m.k + '-15').toLocaleDateString('ar-EG-u-nu-latn', { month: 'short', year: '2-digit' })}</span>
      <span class="bar-track"><span class="bar-fill" style="width:${Math.max(3, p * 100)}%;background:${p >= .9 ? 'var(--ok)' : p >= .6 ? 'var(--warn)' : 'var(--danger)'}"></span></span>
      <span class="num bar-val">${Math.round(p * 100)}%${isAdmin ? ` <span class="sub small">${fmtK(m.c)}/${fmtK(m.b)}</span>` : ''} <span class="sub small">· ${m.paidN}/${m.n} أسرة</span></span></div>`; }).join('')}</div>` : ''}
    <div class="section-title"><h2>الأسر (${rows.length})</h2></div>
    <input class="input search mb" placeholder="🔎 ابحث باسم الأسرة…" oninput="finSearch('coll', this.value)">
    <div class="list" id="fin-coll-list">${rows.map(x => `<div class="card item fin-row" data-q="${esc(normAr(x.f.name))}">
      <div class="item-head"><div class="item-title">${esc(x.f.name)}</div>
        <span class="badge ${x.rem > 0.01 ? (x.c > 0.01 ? 'b-pending' : 'b-cancel') : 'b-done'}">${x.rem > 0.01 ? (x.c > 0.01 ? 'دفعت جزء' : 'لسه مادفعتش') : 'اتحصّل ✓'}</span></div>
      <div class="meta"><span>عليها: <b class="num"><bdi>${fmt(x.b, 2)} ${x.cur}</bdi></b></span><span>اتحصّل: <b class="num pos"><bdi>${fmt(x.c, 2)} ${x.cur}</bdi></b></span>${x.rem > 0.01 ? `<span>لسه: <b class="num neg"><bdi>${fmt(x.rem, 2)} ${x.cur}</bdi></b></span>` : ''}${x.adv > 0.01 ? `<span class="sub">رصيد مقدّم: <bdi>${fmt(x.adv, 2)} ${x.cur}</bdi></span>` : ''}</div>
      ${x.rem > 0.01 ? `<div class="actions"><button class="btn btn-wa sm" onclick="openFamilyInvoice(${jsq(x.f.id)})">📄 فاتورة</button><button class="btn btn-brand sm" onclick="openPaymentForm(${jsq(x.f.id)})">+ دفعة</button></div>` : ''}</div>`).join('') || '<div class="card empty">مفيش حصص في الفترة دي</div>'}</div>`;
}
async function openHistoryDetail(id) {
  const h = (state.fin.history || []).find(x => x.id === id); if (!h) return;
  const d = { ...(h.details || {}) }, fx = +h.fx_aed || 13;
  if (!d.families) { const rows = await sb.from('family_history').select('*').eq('month', h.period_start).order('amount', { ascending: false }).then(x => x.data || []);
    if (rows.length) d.families = rows.map(r => ({ name: r.family_name, sessions: +r.hours, aed: +r.amount })); }
  openModal(`📚 ${new Date(h.period_start + 'T12:00').toLocaleDateString('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' })} — سجلات قديمة`, `
    <div class="kpis mb">${kpiCard('الإيراد', fmt(+h.revenue_egp), `ج${h.revenue_aed ? ` · ${fmt(+h.revenue_aed, 2)} درهم` : ''}`)}${kpiCard('المعلمين', fmt(+h.tutor_cost_egp), 'ج')}${kpiCard('المصاريف', fmt(+h.opex_egp), 'ج')}
      ${kpiCard('صافي الربح', fmt(+h.revenue_egp - +h.tutor_cost_egp - +h.opex_egp), `ج · ${Math.round((+h.revenue_egp - +h.tutor_cost_egp - +h.opex_egp) / +h.revenue_egp * 100)}%`, '', { vcls: 'pos' })}</div>
    ${d.families ? `<h3>الأسر (${d.families.length})</h3><div class="scrollx"><table><thead><tr><th>الأسرة</th><th>طلاب</th><th>حصص</th><th>درهم</th><th>جنيه</th></tr></thead><tbody>
      ${d.families.map(f => `<tr><td>${esc(f.name)}</td><td class="num">${f.students || '—'}</td><td class="num">${f.sessions ?? '—'}</td><td class="num">${fmt(f.aed, 2)}</td><td class="num">${fmt(f.aed * fx, 2)}</td></tr>`).join('')}</tbody></table></div>` : ''}
    ${d.tutors ? `<h3 class="mt">المعلمين (${d.tutors.length})</h3><div class="scrollx"><table><thead><tr><th>المعلمة</th><th>المادة</th><th>حصص</th><th>جنيه</th></tr></thead><tbody>
      ${d.tutors.map(t => `<tr><td>${esc(t.name)}</td><td class="small">${esc(t.subject || '')}</td><td class="num">${t.sessions ?? '—'}</td><td class="num">${fmt(t.egp)}</td></tr>`).join('')}</tbody></table></div>` : ''}
    ${d.gaps?.length ? `<h3 class="mt">⚠️ فجوات لسه مفتوحة (${d.gaps.length})</h3><div class="card item">${d.gaps.map(g => `<div class="small" style="padding:3px 0">• ${esc(typeof g === 'string' ? g : `${g.student}: ${g.subject} — الأسرة ${g.family_h} / المعلمات ${g.tutors_h}`)}</div>`).join('')}</div>` : ''}
    <p class="sub small mt">${esc(h.source || '')}${h.note ? ' · ' + esc(h.note) : ''}</p>`);
}


/* ============================================================
   👩‍🏫 أداء المعلمات — داخلي للإشراف (المعلمة بتشوف أرقامها هي بس من بوابتها)
   المؤشر بيتحسب بالنسب مش بالأعداد، وللي على البوابة بس (التقارير والتأكيد بيتسجلوا منها).
   ============================================================ */
const TOTM_ENABLED = false; // «معلمة الشهر» متجهزة بس مقفولة لحد ما كل المعلمات يبقوا على التطبيق
const pctTxt = (a, b) => b ? Math.round(a / b * 100) + '%' : '—';
function tpScore(t) {
  if (!t.on_portal || t.done_n < 4) return null;
  const parts = [[t.rep_n / t.done_n, 30], [t.rep_n ? t.rep_ontime / t.rep_n : 0, 20], [1 - t.t_cancel / (t.done_n + t.t_cancel), 25]];
  if (t.ack_base >= 3) parts.push([t.ack_n / t.ack_base, 15]);
  if (t.prev_students >= 2) parts.push([t.kept / t.prev_students, 10]);
  const w = parts.reduce((a, p) => a + p[1], 0);
  return Math.round(parts.reduce((a, p) => a + p[0] * p[1], 0) / w * 100);
}
async function loadTutorPerf(k) {
  state.tpMonth = k ?? state.tpMonth ?? 0;
  const now = new Date(), from = addMonths(now, state.tpMonth), to = addMonths(now, state.tpMonth + 1);
  state.tp = null; state.tpLoading = true; if (state.repView === 'tut') renderReports();
  try { const { data, error } = await sb.rpc('tutor_perf', { p_from: from.toISOString(), p_to: to.toISOString() }); if (error) throw error;
    state.tp = { rows: data || [], from, to, k: state.tpMonth }; }
  catch (e) { showToast(dbError(e), true); state.tp = { rows: [], from, to, k: state.tpMonth, err: true }; }
  state.tpLoading = false; if (state.repView === 'tut') renderReports();
}
function renderTutorPerf() {
  if (!state.tp || state.tp.k !== (state.tpMonth ?? 0)) { if (!state.tpLoading) loadTutorPerf(); return '<div class="card empty">بيحمّل…</div>'; }
  const { rows, from } = state.tp, now = new Date();
  const chips = [0, -1, -2].map(k => `<button class="chip ${state.tpMonth === k ? 'active' : ''}" onclick="loadTutorPerf(${k})">${addMonths(now, k).toLocaleDateString('ar-EG-u-nu-latn', { month: 'long' })}${k === 0 ? ' (لحد النهارده)' : ''}</button>`).join('');
  const onP = rows.filter(t => t.on_portal).length;
  const card = t => {
    const sc = tpScore(t), cr = t.done_n + t.t_cancel ? t.t_cancel / (t.done_n + t.t_cancel) : 0, tt = byId(state.tutors, t.id) || t;
    return `<div class="card item">
      <div class="item-head"><div><div class="item-title">${esc(t.name)}</div>
        <div class="sub small">${t.on_portal ? '<span class="pos">✓ على البوابة</span>' : '<span class="warn-txt">لسه مش على البوابة</span>'} · ${fmtU(t.done_min / 60)} حصة · ${t.students} طالب${t.trials ? ` · ${t.trials} تجريبية` : ''}</div></div>
        ${sc != null ? `<div class="tp-score ${sc >= 85 ? 'pos' : sc >= 65 ? 'warn-txt' : 'neg'}">${sc}<small>مؤشر</small></div>` : ''}</div>
      <div class="tp-grid mt">
        <div><small>اعتذارات ${tg(tt, 'المعلمة', 'المعلم')}</small><b class="${t.t_cancel ? (cr > 0.1 ? 'neg' : 'warn-txt') : 'pos'}">${t.t_cancel}</b><span class="sub small">${t.t_cancel ? Math.round(cr * 100) + '%' : 'ممتاز'}</span></div>
        <div><small>تقارير اتكتبت</small><b>${t.on_portal ? pctTxt(t.rep_n, t.done_n) : '—'}</b><span class="sub small">${t.on_portal ? `${t.rep_n} من ${t.done_n}` : 'بتتسجل من البوابة'}</span></div>
        <div><small>التقرير في ميعاده</small><b>${t.on_portal && t.rep_n ? pctTxt(t.rep_ontime, t.rep_n) : '—'}</b><span class="sub small">خلال ساعتين</span></div>
        <div><small>${tg(tt, 'أكدت', 'أكد')} التذكير</small><b>${t.ack_base ? pctTxt(t.ack_n, t.ack_base) : '—'}</b><span class="sub small">${t.ack_base ? `${t.ack_n} من ${t.ack_base}` : 'من 17 أكتوبر'}</span></div>
        <div><small>متابعة الواجب</small><b>${t.on_portal && t.done_n ? pctTxt(t.hw_n, t.done_n) : '—'}</b><span class="sub small">في التقرير</span></div>
        <div><small>طلبة كمّلوا ${tg(tt, 'معاها', 'معاه')}</small><b>${t.prev_students >= 2 ? pctTxt(t.kept, t.prev_students) : '—'}</b><span class="sub small">${t.prev_students >= 2 ? `${t.kept} من ${t.prev_students}` : 'محتاج شهر قبله'}</span></div>
      </div>
      ${t.s_cancel ? `<div class="sub small mt">إلغاءات من الأسر: ${t.s_cancel} (مش محسوبة ${tg(tt, 'عليها', 'عليه')})</div>` : ''}</div>`;
  };
  const elig = rows.filter(t => tpScore(t) != null).sort((a, b) => tpScore(b) - tpScore(a) || b.done_min - a.done_min);
  const totm = isAdmin ? `<div class="card item mt"><div class="item-head"><div><b>🏅 معلمة الشهر</b>
      <div class="sub small">${TOTM_ENABLED ? 'شغالة' : `مقفولة لحد ما كل المعلمات يبقوا على التطبيق (دلوقتي ${onP} من ${rows.length}). الاختيار هيبقى آخر الشهر مع تقرير الحصص.`}</div></div>
      ${elig.length ? `<button class="btn btn-ghost sm" onclick="this.closest('.card').querySelector('.tp-prev').classList.toggle('hidden')">معاينة (للأدمن بس)</button>` : ''}</div>
      <div class="tp-prev hidden mt">${elig.slice(0, 3).map((t, i) => `<div>${['🥇', '🥈', '🥉'][i]} <b>${esc(t.name)}</b> — مؤشر ${tpScore(t)}</div>`).join('')}
        <p class="sub small mt">⚠️ دي بس من المعلمات اللي على البوابة — مش معبّرة عن الكل لسه.</p></div></div>` : '';
  return `<div class="chips">${chips}</div>
    <div class="card item"><div class="sub small">أرقام داخلية للإشراف. كل معلمة بتشوف أرقامها هي بس من بوابتها، ومحدش بيشوف ترتيب. <b>المؤشر</b> (من 100) بيظهر للمعلمات اللي على البوابة وعندهم 4 حصص على الأقل: التقارير 30 · التقرير في ميعاده 20 · الالتزام 25 · تأكيد التذكير 15 · الطلبة اللي كمّلوا 10.</div></div>
    <div class="list mt">${rows.length ? rows.map(card).join('') : '<div class="card empty">مفيش حصص في الشهر ده</div>'}</div>${totm}`;
}


/* ============================================================
   🏖 إجازة أسرة: كل حصص الأسرة (مع كل المعلمات) في فترة تتسجل "إلغاء من الأسرة — إجازة" مرة واحدة
   ============================================================ */
function openFamilyHoliday(fid, from, to, reason) {
  const f = byId(state.families, fid); if (!f) return;
  const t = todayStr();
  window._hol = { fid, from: from || t, to: to || t, reason: reason ?? 'إجازة' };
  openModal(`🏖 إجازة — ${f.name}`, `
    <p class="sub small">كل حصص الأسرة اللي لسه مفتوحة في الفترة دي (مع كل المعلمات) هتتسجل <b>إلغاء من الأسرة</b>. مش بتتحسب على الأسرة ولا للمعلمة، والمعلمة بيوصلها إشعار إن الحصة اتلغت.</p>
    <div class="field-row"><div class="field"><label>من يوم</label><input type="date" class="input" id="hol-from" value="${window._hol.from}" onchange="_hol.from=this.value; holPreview()"></div>
      <div class="field"><label>لحد يوم (شامل)</label><input type="date" class="input" id="hol-to" value="${window._hol.to}" onchange="_hol.to=this.value; holPreview()"></div></div>
    <div class="field"><label>السبب</label><input class="input" id="hol-reason" value="${esc(window._hol.reason)}" oninput="_hol.reason=this.value" placeholder="إجازة / سفر / امتحانات"></div>
    <div id="hol-list" class="mt"><div class="sub small">بيحمّل…</div></div>`);
  holPreview();
}
async function holPreview() {
  const h = window._hol, el = document.getElementById('hol-list'); if (!el) return;
  if (!h.from || !h.to || h.to < h.from) { el.innerHTML = '<div class="neg small">اختار فترة صح</div>'; return; }
  const sids = state.students.filter(x => x.family_id === h.fid).map(x => x.id);
  const fromD = parseDay(h.from), toD = new Date(parseDay(h.to).getTime() + 864e5);
  try {
    h.rows = sids.length ? await q(sb.from('sessions').select('*').in('student_id', sids).in('status', ['scheduled', 'in_progress'])
      .gte('scheduled_at', fromD.toISOString()).lt('scheduled_at', toD.toISOString()).order('scheduled_at')) : [];
  } catch (e) { el.innerHTML = `<div class="neg small">${esc(dbError(e))}</div>`; return; }
  el.innerHTML = h.rows.length ? `<div class="card item"><b>${h.rows.length} حصة هتتلغي:</b><div class="small mt">${h.rows.map(x => `• ${fmtShortDate(x.scheduled_at)} ${timeStr(new Date(x.scheduled_at))} — ${esc(byId(state.students, x.student_id)?.name || '')}${x.subject ? ' · ' + esc(x.subject) : ''} · ${esc(byId(state.tutors, x.tutor_id)?.name || '')}`).join('<br>')}</div></div>
      <div class="modal-foot"><button class="btn btn-brand" id="form-submit" onclick="applyFamilyHoliday()">🏖 سجّل الإجازة (${h.rows.length})</button><button class="btn btn-ghost" onclick="closeModal()">إلغاء</button></div>`
    : '<div class="empty small">مفيش حصص مفتوحة للأسرة في الفترة دي</div>';
}
function applyFamilyHoliday() {
  const h = window._hol; if (!h.rows?.length) return;
  runSubmit(async () => {
    const reason = (document.getElementById('hol-reason')?.value || '').trim() || 'إجازة';
    await q(sb.from('sessions').update({ status: 'cancelled_by_student', cancel_reason: reason, cancel_note: `إجازة الأسرة من ${h.from} لـ ${h.to}`, cancel_scope: 'once', cancelled_at: new Date().toISOString(), cancelled_by_user: currentUser.id, actual_minutes: null }).in('id', h.rows.map(x => x.id)));
    closeModal(); showToast(`🏖 اتسجلت الإجازة — ${h.rows.length} حصة`);
    await refreshAll();
  });
}

/* ============================================================
   🔒 قفل اليوم — مراجعة آخر اليوم قبل التقرير
   مصدر تاني غير ذاكرة المشرفة: حصص ميعادها عدّى ومفيش حالة،
   طلاب كان ليهم حصة نفس اليوم الأسبوع اللي فات ومالهمش حاجة النهارده،
   معلمات اتضافوا ومالهمش حصص، ومعلمات اتدفعلهم أكتر من حصصهم المتسجلة.
   ============================================================ */
const CD_DAY = iso => new Date(iso).toLocaleDateString('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'numeric', timeZone: 'Africa/Cairo' });
async function openCloseDay() {
  const day = parseDay(state.day), dayIso = day.toISOString();
  const lwFrom = new Date(day.getTime() - 7 * 864e5), lwTo = new Date(day.getTime() - 6 * 864e5);
  const newCut = new Date(Date.now() - 30 * 864e5).toISOString();
  const fresh = state.tutors.filter(t => t.created_at && t.created_at >= newCut);
  let lastWeek = [], freshUsed = new Set();
  try {
    [lastWeek] = await Promise.all([
      q(sb.from('sessions').select('id,student_id,tutor_id,subject,scheduled_at,duration_minutes,family_block,status,group_name')
        .gte('scheduled_at', lwFrom.toISOString()).lt('scheduled_at', lwTo.toISOString())
        .in('status', ['done', 'scheduled', 'cancelled_by_student', 'cancelled_by_tutor']).order('scheduled_at')),
    ]);
    if (fresh.length) freshUsed = new Set((await q(sb.from('sessions').select('tutor_id').in('tutor_id', fresh.map(t => t.id)).neq('status', 'cancelled_by_academy'))).map(r => r.tutor_id));
  } catch (e) { showToast(dbError(e), true); return; }

  const today = state.daySessions.filter(s => s.status !== 'cancelled_by_academy');
  const now = Date.now();
  // 1) حصص ميعادها خلص ولسه مالهاش حالة
  const overdueRaw = today.filter(s => (s.status === 'scheduled' || s.status === 'in_progress') && sStart(s) + sMins(s) * 60e3 < now);
  const overdue = occurrences(overdueRaw);
  window._cdOverdue = overdueRaw.map(s => { const r = typeof repFor === 'function' && repFor(s); return { id: s.id, m: r && r.attended && Number(r.minutes) > 0 && !s.group_key ? Number(r.minutes) : sMins(s) }; }); // مدة التقرير لو موجود
  // 2) طلاب الأسبوع اللي فات اللي مالهمش أي حصة النهارده (ولا حتى ملغية)
  const here = new Set();
  today.forEach(s => { here.add(s.student_id); if (s.family_block) { const st = byId(state.students, s.student_id); state.students.filter(k => k.family_id === st?.family_id).forEach(k => here.add(k.id)); } });
  const miss = new Map();
  lastWeek.forEach(s => {
    const st = byId(state.students, s.student_id); if (!st) return;
    const kids = s.family_block ? state.students.filter(k => k.family_id === st.family_id) : [st];
    if (kids.some(k => here.has(k.id))) return;
    const k = s.family_block ? 'f' + st.family_id + s.tutor_id : s.student_id + '|' + s.tutor_id;
    if (!miss.has(k)) miss.set(k, s);
  });
  const missList = [...miss.values()];
  // 3) معلمات جداد مالهمش ولا حصة
  const idle = fresh.filter(t => !freshUsed.has(t.id));
  // 4) معلمات اتحوّلهم أكتر من حصصهم المتسجلة (حصة اتنسيت؟) — للإدارة بس
  const overpaid = isAdmin ? state.tutors.map(t => ({ t, b: tutBalance(t) })).filter(x => x.b.due < -5).sort((a, b) => a.b.due - b.b.due) : [];

  const line = (html, sid) => `<div class="card item small" style="padding:8px 10px">${html}${sid ? ` <button class="btn btn-ghost sm" onclick="closeModal(); openSessionActions(${jsq(sid)})">افتح</button>` : ''}</div>`;
  const sec = (icon, title, hint, items) => `<h4 style="margin:14px 0 6px">${icon} ${title} <span class="badge">${items.length}</span></h4>${hint ? `<p class="sub small" style="margin:0 0 6px">${hint}</p>` : ''}${items.length ? `<div class="list">${items.join('')}</div>` : '<div class="sub small">✅ مفيش</div>'}`;
  const tn = id => esc(tutTitle(byId(state.tutors, id)));
  const html = `
    <p class="sub small">قبل ما تكتب تقرير آخر اليوم، عدّي على الحاجات دي — دي الحصص اللي غالباً بتسقط وسط الزحمة.</p>
    ${sec('⏰', 'حصص ميعادها خلص ومالهاش حالة', 'اتعملت؟ اتلغت؟ اتأجلت؟', overdue.map(s => line(`<b>${esc(occWho(s))}</b> — ${s.subject ? esc(s.subject) + ' — ' : ''}${tn(s.tutor_id)} — ${fmtTime(s.scheduled_at)}`, s.id)))}
    ${overdue.length > 1 ? `<button class="btn btn-ok sm mt" onclick="closeDayAllDone()">✓ كلهم اتعملوا بمدتهم المتفق عليها (${overdue.length})</button><div class="sub small">لو واحدة فيهم اتلغت أو المدة اختلفت، افتحها لوحدها الأول.</div>` : ''}
    ${sec('🔁', 'كانوا عندهم حصة نفس اليوم الأسبوع اللي فات — ومفيش حاجة متسجلة النهارده', 'لو اتعملت حصة ومش متسجلة سجّلها، ولو مفيش حصة النهارده فعلاً سيبها.', missList.map(s => line(`<b>${esc(s.family_block ? sName(s) : byId(state.students, s.student_id)?.name || '')}</b> — ${s.subject ? esc(s.subject) + ' مع ' : ''}${tn(s.tutor_id)} — كانت ${fmtTime(s.scheduled_at)} ${esc(CD_DAY(s.scheduled_at))}${String(s.status).startsWith('cancelled') ? ' (واتلغت)' : ''}`)))}
    ${sec('🆕', 'معلمات اتضافوا قريب ومالهمش ولا حصة', 'اتضافت ونسينا نسجّل حصصها؟', idle.map(t => line(`<b>${esc(tutLabel(t))}</b> — اتضافت ${esc(new Date(t.created_at).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'numeric' }))}`)))}
    ${isAdmin ? sec('💸', 'معلمات اتحوّلهم أكتر من حصصهم المتسجلة', 'غالباً فيه حصة اتدفعت ومش متسجلة (للإدارة بس).', overpaid.map(x => line(`<b>${esc(tutLabel(x.t))}</b> — مدفوع زيادة ${fmt(-x.b.due, 2)} ج`))) : ''}
    <div class="card item mt" style="background:rgba(37,99,235,.06)">
      <b>❓ فيه معلمة جديدة أو طالب جديد دخل حصة النهارده ومش موجود على التطبيق؟</b>
      <p class="sub small" style="margin:4px 0 8px">دي الحصص اللي مفيش أي حاجة في التطبيق تفكّرنا بيها — افتكر جروبات الواتساب الجديدة النهارده.</p>
      <button class="btn btn-brand sm" onclick="closeModal(); window.SQ && SQ.prefill && SQ.prefill('النهارده دخلت حصة ')">🦅 سجّلها مع صقّور</button>
      <button class="btn btn-ghost sm" onclick="openWeeklyTutorStatements()">🧾 كشوف المعلمات للأسبوع</button>
    </div>`;
  openModal(`🔒 قفل اليوم — ${fmtDate(dayIso)}`, html);
}

async function closeDayAllDone() {
  const list = window._cdOverdue || []; if (!list.length) return;
  if (!confirm(`تسجيل ${occurrences(state.daySessions.filter(s => list.some(x => x.id === s.id))).length} حصة "تمت" — بمدة التقرير لو فيه تقرير، وإلا بالمدة المتفق عليها؟`)) return;
  try {
    const byM = {}; list.forEach(x => (byM[x.m] ||= []).push(x.id));
    for (const [m, ids] of Object.entries(byM)) await q(sb.from('sessions').update({ status: 'done', actual_minutes: Number(m), cancel_reason: null, cancel_note: null, cancelled_at: null, cancel_scope: null, cancelled_by_user: null }).in('id', ids).in('status', ['scheduled', 'in_progress']));
    showToast('تم ✓'); await refreshAll(); openCloseDay();
  } catch (e) { showToast(dbError(e), true); }
}

/* ----- 🧑‍🏫 متابعة دخول المعلمين البوابة: اتبعتله دعوة ← دخل ← سجّل مواعيده ← أول تقرير ----- */
// حالة جهاز المعلم آخر مرة فتح البوابة: متثبتة؟ الإشعارات؟
function devLine(t) {
  if (!t.portal_device_at) return '<span class="sub">📵 لسه مافتحش البوابة من بعد التحديث — مش معروف حالة الإشعارات</span>';
  const dv = { ios: 'آيفون', android: 'أندرويد', desktop: 'كمبيوتر/تابلت' }[t.portal_device] || '';
  const inst = t.portal_installed ? '<span class="pos">📲 متثبتة</span>' : t.portal_device === 'desktop' ? '<span class="sub">🌐 من المتصفح</span>' : '<span class="warn-txt">🌐 من المتصفح (مش متثبتة)</span>';
  const pu = { granted: '<span class="pos">🔔 الإشعارات شغالة</span>', denied: '<span class="neg">🔕 الإشعارات مرفوضة</span>', unsupported: '<span class="neg">🔕 الإشعارات مش مدعومة هنا</span>' }[t.portal_push] || '<span class="warn-txt">🔕 الإشعارات مقفولة</span>';
  return `${dv} · ${inst} · ${pu}`;
}
async function openTutorRollout() {
  openModal('🧑‍🏫 بوابة المعلمين', '<div class="empty">جاري التحميل…</div>');
  try {
    const [inv, av, reps] = await Promise.all([q(sb.from('tutor_invites').select('tutor_id,created_at,used_at').order('created_at', { ascending: false })).catch(() => []),
      q(sb.from('tutor_availability').select('tutor_id')), q(sb.from('session_reports').select('tutor_id,created_at').order('created_at'))]);
    const avS = new Set(av.map(a => a.tutor_id)), repBy = {}; reps.forEach(r => { repBy[r.tutor_id] ||= r.created_at; });
    const act = new Set(state.plans.filter(p => p.tutor_id).map(p => p.tutor_id));
    const rows = state.tutors.filter(t => act.has(t.id) || t.user_id).map(t => {
      const i = inv.find(x => x.tutor_id === t.id);
      const st = [!!i || !!t.user_id, !!t.user_id, t.portal_push === 'granted', avS.has(t.id), !!repBy[t.id]];
      return { t, i, st, n: st.filter(Boolean).length };
    }).sort((a, b) => a.n - b.n || String(a.t.name).localeCompare(b.t.name, 'ar'));
    const cnt = k => rows.filter(r => r.st[k]).length;
    const steps = ['📩 دعوة', '🔓 دخل البوابة', '🔔 الإشعارات', '🗓️ سجّل مواعيده', '📝 أول تقرير'];
    document.getElementById('modal-body').innerHTML = `<p class="sub">المعلمين اللي ليهم طلاب حاليين — مين وصل لفين في البوابة. ابدأ باللي فوق.</p>
      <div class="chips mb">${steps.map((l, k) => `<span class="chip">${l} ${cnt(k)}/${rows.length}</span>`).join('')}</div>
      <div class="list">${rows.map(r => `<div class="card item"><div class="item-head"><div><b>${esc(r.t.name)}</b>
        <div class="small">${steps.map((l, k) => `<span class="${r.st[k] ? 'pos' : 'sub'}">${r.st[k] ? '✓' : '○'} ${l.replace(/^\S+\s/, '').replace('مواعيده', isMaleTutor(r.t) ? 'مواعيده' : 'مواعيدها')}</span>`).join(' · ')}</div>
        <div class="sub small">${r.t.user_id ? (r.t.portal_joined_at ? 'دخل ' + ago(r.t.portal_joined_at) : 'على البوابة') : r.i ? 'الدعوة اتعملت ' + ago(r.i.created_at) : 'لسه مفيش دعوة'}${r.t.portal_last_seen ? ' · آخر فتح ' + ago(r.t.portal_last_seen) : ''}</div>
        ${r.t.user_id ? `<div class="small">${devLine(r.t)}</div>` : ''}</div>
        ${!r.t.user_id ? `<button class="btn ${r.i ? 'btn-ghost' : 'btn-brand'} sm" onclick="openTutorInvite(${jsq(r.t.id)})">${r.i ? 'الدعوة' : 'ابعت دعوة'}</button>`
          : !r.st[2] || !r.st[3] || !r.st[4] ? `<button class="btn btn-ghost sm" onclick="openTutorNudge({ tutor_id: ${jsq(r.t.id)} })">🔔 فكّره</button>` : ''}</div></div>`).join('') || '<div class="empty">مفيش</div>'}</div>`;
  } catch (e) { document.getElementById('modal-body').innerHTML = `<div class="empty">${esc(dbError(e))}</div>`; }
}

/* ----- 📆 قفل الشهر — قايمة مراجعة قبل الفواتير وتحويل المعلمين ----- */
async function openMonthClose(ymStr) {
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Africa/Cairo' }));
  const ym = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const def = now.getDate() <= 10 ? new Date(now.getFullYear(), now.getMonth() - 1, 1) : now;
  ymStr = ymStr || ym(def);
  const [y, m] = ymStr.split('-').map(Number);
  const from = new Date(`${ymStr}-01T00:00:00+02:00`).toISOString(), to = new Date(`${ym(new Date(y, m, 1))}-01T00:00:00+02:00`).toISOString();
  const lbl = new Date(y, m - 1, 15).toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' });
  openModal(`📆 قفل شهر ${lbl}`, '<div class="empty">جاري المراجعة…</div>');
  let ss;
  let acks = [];
  try { [ss, acks] = await Promise.all([fetchAll(() => sb.from('sessions').select('*').gte('scheduled_at', from).lt('scheduled_at', to).order('scheduled_at').order('id')),
    q(sb.from('tutor_month_acks').select('*').eq('month', ymStr + '-01')).catch(() => [])]); }
  catch (e) { document.getElementById('modal-body').innerHTML = `<div class="empty">${esc(dbError(e))}</div>`; return; }
  const nowMs = Date.now();
  const open = occurrences(ss.filter(s => (s.status === 'scheduled' || s.status === 'in_progress') && sStart(s) + sMins(s) * 60e3 < nowMs));
  const done = ss.filter(s => s.status === 'done');
  const noPrice = done.filter(s => s.kind !== 'trial' && (s.student_price == null || Number(s.student_price) === 0) && !s.group_key);
  const noRate = done.filter(s => s.tutor_rate_egp == null && s.tutor_cost_egp == null);
  const est = done.filter(s => /تقديري|افتراضي/.test(s.notes || '') && !/اتظبطت|اتصححت/.test(s.notes || ''));
  const trials = (state.pendingTrials || []).filter(s => s.scheduled_at >= from && s.scheduled_at < to);
  const owing = state.families.filter(f => famBalance(f).balance < -0.009);
  const owed = isAdmin ? state.tutors.filter(t => tutBalance(t).due > 5) : [];
  const pr = pendingRates().length + pendingPrices().length, claims = (state.claims || []).length;
  const who = s => { const v = sessionView(s); return `${esc(s.group_key ? occWho(s) : v.st?.name || '')} — ${fmtShortDate(s.scheduled_at)} ${esc(s.subject || '')} · ${esc(v.tu?.name || '')}`; };
  const step = (ok, title, sub, btn, list = []) => `<div class="card item ${ok ? '' : 'mc-todo'}"><div class="item-head"><div><b>${ok ? '✅' : '⬜'} ${title}</b>${sub ? `<div class="sub small">${sub}</div>` : ''}</div>${btn || ''}</div>
    ${list.length ? `<details class="mt"><summary class="small">عرض (${list.length})</summary><div class="small">${list.slice(0, 40).map(x => `<div style="padding:2px 0">${x}</div>`).join('')}</div></details>` : ''}</div>`;
  const nDone = done.filter(s => !s.group_key).length + new Set(done.filter(s => s.group_key).map(s => s.group_key + s.scheduled_at)).size;
  const steps = [
    step(!open.length, 'كل الحصص اللي عدّت ليها حالة', open.length ? `${open.length} حصة لسه "مجدولة" ومعادها عدّى — اتعملت ولا اتلغت؟` : `${nDone} حصة متسجلة "تمت" في الشهر.`,
      open.length ? `<button class="btn btn-brand sm" onclick="state.unrecorded=window._mcOpen; openUnrecorded()">راجعها</button>` : '', open.map(who)),
    step(!est.length, 'مواعيد تقديرية', est.length ? `${est.length} حصة وقتها تقديري (~) — لو المعلم بعت الساعة الصح عدّلها.` : 'كل المواعيد مؤكدة.', '', est.map(who)),
    step(!trials.length, 'نتايج الحصص التجريبية', trials.length ? `${trials.length} تجريبية مستنية نتيجة أو سبب.` : '', trials.length ? `<button class="btn btn-ghost sm" onclick="openPendingTrials()">افتح</button>` : ''),
    step(!pr && !noRate.length, 'أجور المعلمين وأسعار الطلاب مؤكدة', [pr ? `${pr} سعر مؤقت` : '', noRate.length ? `${noRate.length} حصة من غير أجر للمعلم` : ''].filter(Boolean).join(' · '),
      pr ? `<button class="btn btn-ghost sm" onclick="openPendingRates()">أكّد</button>` : '', noRate.map(who)),
    step(!noPrice.length, 'كل الحصص ليها سعر للأسرة', noPrice.length ? `${noPrice.length} حصة "تمت" من غير سعر — مش هتتحسب على الأسرة.` : '', '', noPrice.map(who)),
    step(!claims, 'إيصالات أولياء الأمور', claims ? `${claims} إيصال مستني تأكيد` : '', claims ? `<button class="btn btn-ghost sm" onclick="openClaims()">افتح</button>` : ''),
    step(!owing.length, 'مطالبات الأسر', owing.length ? `${owing.length} أسرة عليها مستحقات — ابعت الفواتير.` : '', owing.length ? `<button class="btn btn-brand sm" onclick="openDuesRound()">📲 جولة المطالبات</button>` : ''),
    isAdmin ? step(!owed.length, 'تحويل المعلمين', owed.length ? `${owed.length} معلم ليه فلوس.` : '', owed.length ? `<button class="btn btn-ghost sm" onclick="openTutorStatements('since')">🧾 الكشوف</button>` : '', owed.map(t => { const a = acks.find(x => x.tutor_id === t.id); return `${esc(tutLabel(t))} — ${fmt(Math.ceil(tutBalance(t).due / 5) * 5)} ج${a ? (a.status === 'ok' ? ' · ✅ أكّد الكشف' : ' · ⚠️ معترض') : ''}`; })) : '',
    acks.length ? step(!acks.some(a => a.status === 'dispute'), 'تأكيد المعلمين للكشف من البوابة', acks.map(a => `${esc(byId(state.tutors, a.tutor_id)?.name || '')} ${a.status === 'ok' ? '✅' : '⚠️'}`).join(' · '),
      acks.some(a => a.status === 'dispute') ? `<button class="btn btn-ghost sm" onclick="openTutorRequests()">الاعتراضات</button>` : '', acks.filter(a => a.note).map(a => `${esc(byId(state.tutors, a.tutor_id)?.name || '')}: ${esc(a.note)}`)) : '',
    step(false, 'نسخة Excel للشهر', 'آخر خطوة: نزّل ملف الشهر واحفظه.', `<button class="btn btn-ghost sm" onclick="exportMonth('${ymStr}')">⬇️ نزّل</button>`),
  ];
  window._mcOpen = ss.filter(s => open.some(o => o.id === s.id) || (s.group_key && open.some(o => o.group_key === s.group_key && o.scheduled_at === s.scheduled_at)));
  const left = steps.filter(x => x && x.includes('mc-todo')).length;
  document.getElementById('modal-body').innerHTML = `<div class="row-gap mb"><input type="month" class="input" value="${ymStr}" style="max-width:170px" onchange="openMonthClose(this.value)">
    <span class="sub small">${left ? `فاضل ${left} ${left === 1 ? 'خطوة' : 'خطوات'}` : 'الشهر جاهز للقفل 🎉'}</span></div><div class="list">${steps.join('')}</div>`;
}

/* ----- 🧾 كشف لكل معلمة: حصصها متقسمة على كل طالب ومترقّمة (زي ما المعلمات بيعدّوا: "الحصة رقم 3")
   الافتراضي: من بعد آخر حساب اتدفعلها (العدّ عندهم بيبدأ من 1 بعد كل دفعة) — أو من أول الشهر ----- */
async function openWeeklyTutorStatements(mode = 'since') { return openTutorStatements(mode); }
async function openTutorStatements(mode = 'since') {
  const cairoDay = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date(d));
  const dayStartIso = ymd => new Date(`${ymd}T00:00:00+02:00`).toISOString();
  const nowYmd = cairoDay(Date.now()), monthYmd = nowYmd.slice(0, 8) + '01';
  const floorYmd = cairoDay(Date.now() - 120 * 864e5);
  let ss, po;
  try {
    [po, ss] = await Promise.all([
      mode === 'since' ? q(sb.from('tutor_payouts').select('tutor_id,period_end,paid_at').eq('paid', true)) : [],
      fetchAll(() => sb.from('sessions').select('*').eq('status', 'done').gte('scheduled_at', dayStartIso(mode === 'since' ? floorYmd : monthYmd)).order('scheduled_at').order('id')),
    ]);
  } catch (e) { showToast(dbError(e), true); return; }
  // آخر دفعة لكل معلمة → الحصص اللي بعدها بس
  const cut = {};
  po.forEach(p => { const d = p.period_end || (p.paid_at && cairoDay(p.paid_at)); if (d && (!cut[p.tutor_id] || d > cut[p.tutor_id])) cut[p.tutor_id] = d; });
  const byT = {};
  if (mode === 'since') {   // u182: الحصص اللي لسه ماتحوّلتش بالظبط (حتى لو أقدم من آخر فترة اتدفعت — زي فطوم آخر نوفمبر)
    const ts = state.tutors.filter(t => tutBalance(t).due > 0.01);
    const res = await Promise.all(ts.map(t => tutorUnpaid(t.id).then(r => [t.id, r.unpaid.flatMap(x => x.o._members || [x.o])]).catch(() => [t.id, []])));
    res.forEach(([tid, l]) => { if (l.length) byT[tid] = l; });
  } else ss.forEach(s => {
    const d = cairoDay(s.scheduled_at);
    if (mode === 'since') { const c = cut[s.tutor_id] || (monthYmd > floorYmd ? monthYmd : floorYmd); if (cut[s.tutor_id] ? d <= c : d < c) return; }
    (byT[s.tutor_id] ||= []).push(s);
  });
  const dm = ymd => { const [y, m, d] = ymd.split('-').map(Number); return `${d}/${m}`; };
  const nWord = n => n === 1 ? 'حصة واحدة' : n === 2 ? 'حصتين' : n + (n <= 10 ? ' حصص' : ' حصة');
  const blocks = Object.entries(byT).map(([tid, list]) => ({ t: byId(state.tutors, tid), list: occurrences(list) })).filter(x => x.t && x.list.length)
    .sort((a, b) => a.t.name.localeCompare(b.t.name, 'ar')).map(({ t, list }) => {
      const from = mode === 'since' ? 'ولسه ماتحوّلتش' : `من أول الشهر (${dm(monthYmd)})`;
      const groups = new Map();
      list.forEach(s => { const k = occWho(s) + '|' + (s.subject || ''); (groups.get(k) || groups.set(k, { who: occWho(s), subj: s.subject, items: [] }).get(k)).items.push(s); });
      const mins = list.reduce((a, s) => a + sMins(s), 0);
      const body = [...groups.values()].map(g => `▪️ *${g.who}*${g.subj ? ' (' + g.subj + ')' : ''} — ${nWord(g.items.length)}\n` +
        g.items.map((s, i) => `   ${i + 1}) ${CD_DAY(s.scheduled_at)} — ${durLabel(sMins(s))}${s.kind === 'trial' ? ' — تجريبية' : ''}`).join('\n')).join('\n\n');
      const text = `${greetTutor(t.name)}
دي الحصص المتسجلة ${tg(t, 'ليكي', 'ليك')} عندنا ${from}:

${body}

🧮 الإجمالي: ${nWord(list.length)} — ${durLabel(mins)}

${tg(t, 'راجعي', 'راجع')} العدد لكل طالب مع تقاريرك — لو فيه حصة ناقصة أو زيادة أو مدة مش مظبوطة ${tg(t, 'ردي', 'رد')} علينا هنا قبل الحساب 🙏
${SIGN_T}`;
      return msgBlock(`${tutLabel(t)} — ${nWord(list.length)}`, text, { group: t.whatsapp_group, phone: t.phone, editTutor: t.id });
    });
  openModal('🧾 كشوف المعلمات', `
    <div class="chips"><button class="chip ${mode === 'since' ? 'active' : ''}" onclick="openTutorStatements('since')">📌 اللي لسه ماتحوّلش</button>
      <button class="chip ${mode === 'month' ? 'active' : ''}" onclick="openTutorStatements('month')">من أول الشهر</button></div>
    <p class="sub small">رسالة لكل معلمة فيها حصصها اللي "تمت" — متقسمة على كل طالب ومترقّمة 1، 2، 3… زي ما بيعدّوا في تقاريرهم (من غير أسعار). "📌 اللي لسه ماتحوّلش" = كل حصة لسه ما اتدفعتش، حتى لو أقدم من آخر تحويل. ابعتها في جروبها قبل الحساب.</p>
    ${blocks.length ? `<div class="list">${blocks.join('')}</div>` : '<div class="empty">مفيش حصص متسجلة في الفترة دي.</div>'}`);
}

/* ============================================================
   📥 تصدير الشهر — ملف Excel بكل حصص الشهر (نسخة احتياطية برا التطبيق)
   الأسعار بتظهر للإدارة بس (المشرفين يشوفوا الحصص والمدد من غير فلوس)
   ============================================================ */
function openMonthExport() {
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Africa/Cairo' }));
  const ym = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  openModal('📥 تصدير الشهر (Excel)', `
    <p class="sub small">ملف Excel فيه كل حصص الشهر: التاريخ، الطالب، المعلمة، المدة، الحالة — وملخص لكل معلمة ولكل أسرة. احفظه آخر كل شهر على جهازك أو Google Drive كنسخة احتياطية.</p>
    <div class="row-gap mt"><input type="month" id="exp-month" class="input" value="${ym(now)}" style="max-width:180px">
      <button class="btn btn-brand" onclick="exportMonth(document.getElementById('exp-month').value)">⬇️ نزّل الملف</button></div>
    <div class="chips mt"><button class="chip" onclick="document.getElementById('exp-month').value='${ym(now)}'">الشهر ده</button>
      <button class="chip" onclick="document.getElementById('exp-month').value='${ym(prev)}'">الشهر اللي فات</button></div>`);
}
async function loadXLSX() {
  if (window.XLSX) return window.XLSX;
  await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  return window.XLSX;
}
async function exportMonth(ymStr) {
  if (!/^\d{4}-\d{2}$/.test(ymStr || '')) return showToast('اختار الشهر الأول', true);
  const [y, m] = ymStr.split('-').map(Number);
  const pad = n => String(n).padStart(2, '0');
  const fromIso = new Date(`${y}-${pad(m)}-01T00:00:00+02:00`).toISOString();
  const toIso = new Date(`${m === 12 ? y + 1 : y}-${pad(m === 12 ? 1 : m + 1)}-01T00:00:00+02:00`).toISOString();
  let ss, XLSX;
  try {
    showToast('بجهّز الملف…');
    [ss, XLSX] = await Promise.all([
      fetchAll(() => sb.from('sessions').select('*').gte('scheduled_at', fromIso).lt('scheduled_at', toIso).neq('status', 'cancelled_by_academy').order('scheduled_at').order('id')),
      loadXLSX(),
    ]);
  } catch (e) { showToast(e?.message ? dbError(e) : 'ما قدرتش أحمّل مكتبة Excel — جرّب تاني', true); return; }
  const C = { timeZone: 'Africa/Cairo' };
  const d = iso => new Date(iso).toLocaleDateString('en-GB', { ...C, day: '2-digit', month: '2-digit', year: 'numeric' });
  const wd = iso => new Date(iso).toLocaleDateString('ar-EG', { ...C, weekday: 'long' });
  const tm = iso => new Date(iso).toLocaleTimeString('en-GB', { ...C, hour: '2-digit', minute: '2-digit' });
  const hrs = n => Math.round(n / 60 * 100) / 100;
  const rows = ss.map(s => {
    const st = byId(state.students, s.student_id), tu = byId(state.tutors, s.tutor_id), fam = st && byId(state.families, st.family_id);
    const mins = s.status === 'done' ? sMins(s) : 0;
    const r = { 'التاريخ': d(s.scheduled_at), 'اليوم': wd(s.scheduled_at), 'الساعة (مصر)': tm(s.scheduled_at), 'الطالب': st?.name || '', 'الأسرة': fam?.name || '',
      'المادة': s.subject || '', 'المعلم/ة': tu?.name || '', 'المدة المجدولة (دقيقة)': s.duration_minutes || '', 'المدة الفعلية (دقيقة)': mins || '',
      'الساعات': mins ? hrs(mins) : '', 'الحالة': STATUS[s.status]?.label || s.status, 'سبب الإلغاء': s.cancel_reason || '',
      'النوع': s.kind === 'regular' ? '' : kindWord(s), 'حصة أسرة': s.family_block ? 'نعم' : '', 'جروب': s.group_name || '', 'ملاحظات': s.notes || '' };
    if (isAdmin) Object.assign(r, { 'سعر الأسرة/ساعة': Number(s.student_price) || '', 'العملة': s.student_currency || '', 'سعر المعلم/ساعة (ج)': Number(s.tutor_cost_egp) || '' });
    return r;
  });
  // ملخصات: الحصص اللي "تمت" بس — الجروب وحصة الأسرة بيتحسبوا مرة واحدة للمعلمة
  const done = ss.filter(s => s.status === 'done');
  const byT = {};
  occurrences(done).forEach(o => { const x = byT[o.tutor_id] ||= { n: 0, m: 0, e: 0 }; x.n++; x.m += sMins(o); x.e += occTutExact(o); });
  const tSheet = Object.entries(byT).map(([id, x]) => ({ 'المعلم/ة': byId(state.tutors, id)?.name || '', 'عدد الحصص': x.n, 'الساعات': hrs(x.m), ...(isAdmin ? { 'المستحق (ج)': Math.round(x.e * 100) / 100 } : {}) }))
    .sort((a, b) => b['الساعات'] - a['الساعات']);
  const byF = {};
  done.forEach(s => { const st = byId(state.students, s.student_id); const f = st && byId(state.families, st.family_id); if (!f) return; const x = byF[f.id] ||= { n: 0, m: 0, kids: new Set() }; x.n++; x.m += sMins(s); x.kids.add(st.name); });
  const fSheet = Object.entries(byF).map(([id, x]) => ({ 'الأسرة': byId(state.families, id)?.name || '', 'الطلاب': [...x.kids].join('، '), 'عدد الحصص': x.n, 'الساعات': hrs(x.m) }))
    .sort((a, b) => b['الساعات'] - a['الساعات']);
  const wb = XLSX.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] };
  const add = (data, name, widths) => { const ws = XLSX.utils.json_to_sheet(data.length ? data : [{ '—': 'مفيش بيانات' }]); ws['!cols'] = widths.map(w => ({ wch: w })); ws['!views'] = [{ RTL: true }]; XLSX.utils.book_append_sheet(wb, ws, name); };
  add(rows, 'الحصص', [12, 10, 9, 14, 22, 12, 20, 10, 10, 8, 12, 16, 10, 8, 14, 30, 10, 8, 10]);
  add(tSheet, 'ملخص المعلمين', [24, 10, 10, 12]);
  add(fSheet, 'ملخص الأسر', [26, 26, 10, 10]);
  XLSX.writeFile(wb, `حصص-${ymStr}.xlsx`);
  showToast(`✅ نزل الملف: ${rows.length} حصة`);
}

/* ============================================================
   🎓 فلتر الطلاب — بالصف والمادة والمعلم والحالة والبلد
   عشان تعرف عندك كام طالب في كل صف/مادة (مثلاً لعمل جروب وقت الضغط)
   ============================================================ */
const GRADE_ORD = [['الحادي عشر', 11], ['الثاني عشر', 12], ['الأول', 1], ['الاول', 1], ['الثاني', 2], ['الثالث', 3], ['الرابع', 4], ['الخامس', 5], ['السادس', 6], ['السابع', 7], ['الثامن', 8], ['التاسع', 9], ['العاشر', 10]];
function gradeNum(g) {
  const s = String(g || ''); const m = s.match(/(\d{1,2})/); if (m && +m[1] >= 1 && +m[1] <= 12) return +m[1];
  for (const [w, n] of GRADE_ORD) if (s.includes(w)) return n;
  if (/kg|روضة|تمهيدي/i.test(s)) return 0; return null;
}
const gradeTrack = g => (String(g || '').split(/\s*-\s*/)[1] || '').trim();
function subjNorm(x) {
  const s = String(x || '').toLowerCase();
  if (/رياض|ماث|math/.test(s)) return 'رياضيات'; if (/انجليز|إنجليز|english/.test(s)) return 'إنجليزي'; if (/كيمي|chem/.test(s)) return 'كيمياء';
  if (/فيزي|physic/.test(s)) return 'فيزياء'; if (/أحياء|احياء|bio/.test(s)) return 'أحياء'; if (/علوم|science/.test(s)) return 'علوم';
  if (/إسلام|اسلام|islam/.test(s)) return 'تربية إسلامية'; if (/قرآن|قران/.test(s)) return 'قرآن'; if (/عربي|arab/.test(s)) return 'عربي';
  if (/سوشيال|social|دراسات/.test(s)) return 'سوشيال'; if (/ict|كمبيوتر|حاسب/.test(s)) return 'ICT'; return String(x || '').trim() || '—';
}
/* ----- تبويب "🎓 الطلاب" جوه قسم الأسر: بحث ذكي + فلاتر متعددة الاختيار بعدّاداتها + جدول قابل للترتيب ----- */
const SF = (() => { const d = { q: '', act: 'active', grades: [], subjs: [], countries: [], sort: 'grade', dir: 1, data: null, at: 0 };
  try { return Object.assign(d, JSON.parse(localStorage.getItem('sf') || '{}'), { q: '', data: null, at: 0 }); } catch (_) { return d; } })();
const sfSave = () => { try { const { data, at, q, ...rest } = SF; localStorage.setItem('sf', JSON.stringify(rest)); } catch (_) {} };
function openStudentFilter() { switchTab('families'); setFamView('stus'); }
async function loadStudentView(force) {
  const el = document.getElementById('students-view'); if (!el) return;
  if (!SF.data || force || Date.now() - SF.at > 5 * 60e3) {
    if (!SF.data) el.innerHTML = '<div class="card empty">بيحمّل…</div>';
    try { SF.data = await fetchAll(() => sb.from('sessions').select('student_id,tutor_id,subject,scheduled_at,status,family_block')
      .gte('scheduled_at', new Date(Date.now() - 60 * 864e5).toISOString()).in('status', ['done', 'scheduled']).order('scheduled_at').order('id')); SF.at = Date.now(); }
    catch (e) { el.innerHTML = `<div class="card empty">${esc(dbError(e))}</div>`; return; }
  }
  renderStudents();
}
function sfToggle(k, v) { const a = SF[k], i = a.indexOf(v); i < 0 ? a.push(v) : a.splice(i, 1); sfSave(); renderStudents(); }
function sfSet(k, v) { SF[k] = v; sfSave(); renderStudents(); }
function sfClear() { Object.assign(SF, { q: '', grades: [], subjs: [], countries: [], act: 'active' }); sfSave(); const i = document.getElementById('sf-q'); if (i) i.value = ''; renderStudents(); }
function sfSort(k) { SF.dir = SF.sort === k ? -SF.dir : 1; SF.sort = k; sfSave(); renderStudents(); }
function sfOpenFamily(name, fid) { if (fid && byId(state.families, fid)) return openFamilyCard(fid); setFamView('fams'); const fs = document.getElementById('family-search'); if (fs) fs.value = name; state.famFilter = null; renderFamilies(); }
function sfRows() {
  const now = Date.now(), d30 = now - 30 * 864e5, info = {};
  (SF.data || []).forEach(s => {
    const st = byId(state.students, s.student_id); if (!st) return;
    const kids = s.family_block ? state.students.filter(k => k.family_id === st.family_id) : [st];
    kids.forEach(k => { const x = info[k.id] ||= { subj: new Set(), tut: new Set(), pairs: new Map(), last: 0, next: 0 };
      const sj = subjNorm(s.subject), t = new Date(s.scheduled_at).getTime();
      x.subj.add(sj); x.tut.add(s.tutor_id); x.pairs.set(sj + '|' + s.tutor_id, { sj, tid: s.tutor_id });
      if (s.status === 'done' && t > x.last) x.last = t; if (s.status === 'scheduled' && t > now && (!x.next || t < x.next)) x.next = t; });
  });
  return state.students.map(st => { const x = info[st.id], fam = byId(state.families, st.family_id);
    const tuts = x ? [...x.tut].map(id => byId(state.tutors, id)).filter(Boolean) : [];
    return { st, fam, x, g: gradeNum(st.grade_level), active: !!x && (x.last >= d30 || x.next > 0), country: fam?.country || '',
      hay: normAr([st.name, fam?.name, st.grade_level, ...tuts.map(t => t.name + ' ' + (t.subject_label || '')), ...(x ? [...x.subj] : [])].join(' ')) }; });
}
function renderStudents() {
  const el = document.getElementById('students-view'); if (!el || !SF.data) return;
  const all = sfRows();
  const terms = normAr(SF.q).split(' ').filter(Boolean).map(t => t.replace(/^(ا\.|مس|مستر|ميس|استاذ|استاذه)$/, '')).filter(Boolean);
  const ok = (r, skip) => (skip === 'act' || SF.act === 'all' || (SF.act === 'active') === r.active)
    && (skip === 'q' || terms.every(t => r.hay.includes(t)))
    && (skip === 'grades' || !SF.grades.length || SF.grades.includes(String(r.g)))
    && (skip === 'subjs' || !SF.subjs.length || (r.x && SF.subjs.some(s => r.x.subj.has(s))))
    && (skip === 'countries' || !SF.countries.length || SF.countries.includes(r.country));
  const rows = all.filter(r => ok(r));
  const key = { name: r => r.st.name, grade: r => r.g ?? 99, last: r => -(r.x?.last || 0), fam: r => r.fam?.name || '' }[SF.sort] || (r => r.g ?? 99);
  rows.sort((a, b) => { const A = key(a), B = key(b); return (typeof A === 'number' ? A - B : String(A).localeCompare(String(B), 'ar')) * SF.dir || a.st.name.localeCompare(b.st.name, 'ar'); });
  const count = (k, fn) => { const m = {}; all.filter(r => ok(r, k)).forEach(r => [].concat(fn(r)).forEach(v => { if (v != null && v !== '') m[v] = (m[v] || 0) + 1; })); return m; };
  const gC = count('grades', r => r.g == null ? null : String(r.g)), sC = count('subjs', r => r.x ? [...r.x.subj] : []), cC = count('countries', r => r.country);
  const gLabel = g => g === '0' ? 'روضة' : 'صف ' + g;
  const facet = (k, entries, label) => `<div class="sf-row"><span class="sf-lbl">${label}</span><div class="sf-scroll">${entries.map(([v, n, t]) =>
    `<button class="chip ${SF[k].includes(v) ? 'active' : ''}" onclick="sfToggle('${k}', ${jsq(v)})">${esc(t || v)} <span class="sf-n">${n}</span></button>`).join('')}</div></div>`;
  // الفلاتر المختارة كـ pills تتشال بدوسة
  const pills = [...SF.grades.map(g => ['grades', g, gLabel(g)]), ...SF.subjs.map(s => ['subjs', s, s]), ...SF.countries.map(c => ['countries', c, c])];
  const anyF = pills.length || SF.q || SF.act !== 'active';
  const fmtD = t => t ? new Date(t).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'numeric', timeZone: 'Africa/Cairo' }) : '—';
  const hi = txt => { let h = esc(txt); terms.forEach(t => { if (t.length > 1) h = h.replace(new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), m => `<mark>${m}</mark>`); }); return h; };
  const th = (k, label) => `<th class="sf-th" onclick="sfSort('${k}')">${label}${SF.sort === k ? (SF.dir > 0 ? ' ▲' : ' ▼') : ''}</th>`;
  const list = rows.map(r => {
    const pairs = r.x ? [...r.x.pairs.values()].map(p => `<span class="sf-tag">${esc(p.sj)} · ${hi(tutBareName(byId(state.tutors, p.tid)) || '؟')}</span>`).join('') : '<span class="sub">—</span>';
    return `<tr onclick='sfOpenFamily(${jsq(r.fam?.name || r.st.name)}, ${jsq(r.fam?.id || '')})' style="cursor:pointer"><td><b>${hi(r.st.name)}</b>${r.active ? '' : ' <span class="sub small">(مش نشط)</span>'}<div class="sub small">${hi(r.fam?.name || '')}</div></td>
      <td class="num">${esc(r.g == null ? (r.st.grade_level || '—') : gLabel(String(r.g)))}${gradeTrack(r.st.grade_level) ? `<div class="sub small">${esc(gradeTrack(r.st.grade_level))}</div>` : ''}</td>
      <td><div class="sf-tags">${pairs}</div></td><td class="small num">${fmtD(r.x?.last)}${r.x?.next ? `<div class="sub">الجاية ${fmtD(r.x.next)}</div>` : ''}</td></tr>`; }).join('');
  // الصف × المادة: فين ممكن نعمل جروب (على الطلاب بعد البحث والحالة والبلد)
  const base = all.filter(r => ok(r, 'grades') && ok(r, 'subjs') && r.g != null && r.x);
  const subjs = Object.entries(base.reduce((m, r) => { r.x.subj.forEach(s => m[s] = (m[s] || 0) + 1); return m; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 8).map(x => x[0]);
  const grades = [...new Set(base.map(r => r.g))].sort((a, b) => a - b);
  const mtx = grades.length && subjs.length ? `<details class="card mt" style="padding:10px 12px"><summary class="small"><b>📊 الصف × المادة</b> — الأخضر = 3 طلاب أو أكتر (ممكن جروب). دوسة على الرقم بتفلتر.</summary>
    <div class="scrollx"><table class="small mt"><thead><tr><th>الصف</th>${subjs.map(s => `<th>${esc(s)}</th>`).join('')}</tr></thead><tbody>
    ${grades.map(g => `<tr><td><b>${esc(gLabel(String(g)))}</b></td>${subjs.map(s => { const n = base.filter(r => r.g === g && r.x.subj.has(s)).length;
      return `<td style="text-align:center;${n >= 3 ? 'background:rgba(22,163,74,.15);font-weight:700' : ''}">${n ? `<a href="javascript:void(0)" onclick='SF.grades=["${g}"]; SF.subjs=[${jsq(s)}]; sfSave(); renderStudents()'>${n}</a>` : ''}</td>`; }).join('')}</tr>`).join('')}
    </tbody></table></div></details>` : '';
  const copyTxt = rows.map(r => `• ${r.st.name} — ${r.g == null ? (r.st.grade_level || '') : gLabel(String(r.g))}${gradeTrack(r.st.grade_level) ? ' ' + gradeTrack(r.st.grade_level) : ''} — ${r.fam?.name || ''}`).join('\n');
  const focus = document.activeElement?.id === 'sf-q', caret = focus ? document.activeElement.selectionStart : null;
  el.innerHTML = `
    <div class="toolbar"><input class="input search" id="sf-q" placeholder="🔍 ابحث: اسم طالب، أسرة، معلمة، مادة… (مثلاً: سمر كيمياء)" value="${esc(SF.q)}" oninput="SF.q=this.value; sfSave(); renderStudents()"></div>
    <div class="chips seg" style="margin-bottom:8px">${[['active', 'نشط'], ['inactive', 'مش نشط'], ['all', 'الكل']].map(([v, t]) => `<button class="chip ${SF.act === v ? 'active' : ''}" onclick="sfSet('act','${v}')">${t}</button>`).join('')}</div>
    ${facet('grades', Object.keys(gC).sort((a, b) => a - b).map(g => [g, gC[g], gLabel(g)]), 'الصف')}
    ${facet('subjs', Object.entries(sC).sort((a, b) => b[1] - a[1]).map(([s, n]) => [s, n]), 'المادة')}
    ${Object.keys(cC).length > 1 ? facet('countries', Object.entries(cC).map(([c, n]) => [c, n]), 'البلد') : ''}
    <div class="sf-bar"><b>${rows.length}</b>&nbsp;طالب${pills.map(([k, v, t]) => ` <button class="sf-pill" onclick="sfToggle('${k}', ${jsq(v)})">${esc(t)} ✕</button>`).join('')}
      ${anyF ? '<button class="btn btn-ghost sm" onclick="sfClear()">مسح الفلاتر</button>' : ''}
      <span style="margin-inline-start:auto"></span><button class="btn btn-ghost sm" onclick='copyText(${jsq(copyTxt)}, "اتنسخت القايمة ✓")'>📋 نسخ</button></div>
    ${mtx}
    <div class="card mt" style="padding:0"><div class="scrollx"><table><thead><tr>${th('name', 'الطالب')}${th('grade', 'الصف')}<th>المواد · المعلم/ة</th>${th('last', 'آخر حصة')}</tr></thead>
      <tbody>${list || `<tr><td colspan="4" class="empty">مفيش طلاب بالفلتر ده${anyF ? ' — <a href="javascript:void(0)" onclick="sfClear()">امسح الفلاتر</a>' : ''}</td></tr>`}</tbody></table></div></div>`;
  if (focus) { const i = document.getElementById('sf-q'); i.focus(); try { i.setSelectionRange(caret, caret); } catch (_) {} }
}

/* ===== 🔎 مين فاضي؟ — المعلمين المتاحين في ميعاد معيّن (من مواعيدهم المسجلة، ناقص حصصهم وأوقاتهم المشغولة) ===== */
const FF_SUBJ = ['', 'رياضيات', 'علوم', 'فيزياء', 'كيمياء', 'أحياء', 'إنجليزي', 'عربي', 'تربية إسلامية', 'قرآن', 'سوشيال', 'ICT'];
function openFreeFinder(pre = {}) {
  const d0 = todayStr(); state.ffMode = pre.mode || state.ffMode || 'week';
  openModal('🔎 مين فاضي؟', `<p class="sub small">من المواعيد المتاحة اللي المعلمين سجلوها، ناقص حصصهم وأوقاتهم المشغولة. المواعيد بتوقيت القاهرة.</p>
    <div class="chips" style="margin:0 0 10px">${[['week', '🗓️ الأسبوع كله'], ['time', '🕐 ميعاد معيّن']].map(([k, l]) => `<button type="button" class="chip ${state.ffMode === k ? 'active' : ''}" onclick="state.ffMode='${k}'; _ffSwitch()">${l}</button>`).join('')}</div>
    <div class="field-row"><div class="field"><label>المادة</label><select id="ff-subj" class="input" onchange="_ffRun()">${FF_SUBJ.map(x => `<option value="${esc(x)}" ${x === (pre.subject || '') ? 'selected' : ''}>${x ? esc(x) : 'أي مادة'}</option>`).join('')}</select></div>
      <div class="field" style="align-self:end"><label class="small"><input type="checkbox" id="ff-en" ${pre.en ? 'checked' : ''} onchange="_ffRun()"> بالإنجليزي (ماث / ساينس…)</label></div></div>
    <div id="ff-time-fields" class="${state.ffMode === 'time' ? '' : 'hidden'}">
      <div class="field-row"><div class="field"><label>اليوم</label><input id="ff-date" type="date" class="input" value="${pre.date || d0}"></div>
        <div class="field"><label>الساعة (القاهرة)</label><input id="ff-time" type="time" class="input" value="${pre.time || '17:00'}" step="900"></div></div>
      <div class="field"><label>المدة</label><select id="ff-min" class="input">${[30, 45, 60, 90, 120, 180].map(m => `<option value="${m}" ${m === (pre.minutes || 60) ? 'selected' : ''}>${durLabel(m)}</option>`).join('')}</select></div>
      <div class="actions"><button class="btn btn-brand sm" onclick="runFreeFinder()">دوّر</button></div></div>
    <div id="ff-out" class="mt"></div>
    <div class="modal-foot"><button class="btn btn-ghost" onclick="closeModal()">قفل</button></div>`);
  window._ffSwitch = () => { document.querySelectorAll('#modal-body .chips .chip').forEach((c, i) => c.classList.toggle('active', (i === 0) === (state.ffMode === 'week')));
    document.getElementById('ff-time-fields').classList.toggle('hidden', state.ffMode !== 'time'); _ffRun(); };
  window._ffRun = () => state.ffMode === 'week' ? runFreeGrid() : runFreeFinder(true);
  _ffRun();
}
// جدول تغطية: كل مربع = ساعة، والرقم = عدد المعلمين الفاضيين للمادة دي
async function runFreeGrid() {
  const out = document.getElementById('ff-out'); if (!out) return;
  out.innerHTML = '<div class="sub small">بيحسب…</div>';
  try {
    const subj = document.getElementById('ff-subj').value || null, en = document.getElementById('ff-en').checked;
    const [{ data, error }, sm] = await Promise.all([sb.rpc('tutors_free_grid', { p_subject: subj, p_en: en, p_days: 7 }), sb.rpc('tutors_availability_summary')]);
    if (error) throw error;
    const withTpl = (sm.data || []).filter(x => x.slots > 0).length;
    const fmtD = new Intl.DateTimeFormat('en-CA', { timeZone: CAIRO_TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
    const fmtH = new Intl.DateTimeFormat('en-US', { timeZone: CAIRO_TZ, hour: 'numeric', hourCycle: 'h23' });
    const cell = {}; (data || []).forEach(r => { const d = new Date(r.slot); const k = fmtD.format(d) + '|' + (+fmtH.format(d) % 24); (cell[k] ||= []).push(r); });
    window._ffCell = cell;
    const days = []; for (let i = 0; i < 7; i++) days.push(fmtD.format(new Date(Date.now() + i * 864e5)));
    const dl = k => { const d = new Date(k + 'T12:00:00Z'); return `${AV_WD[d.getUTCDay()]}<br><span class="sub">${d.getUTCDate()}/${d.getUTCMonth() + 1}</span>`; };
    const hrs = []; for (let h = 8; h < 24; h++) hrs.push(h);
    const shade = n => !n ? '' : n === 1 ? 'c1' : n === 2 ? 'c2' : 'c3';
    out.innerHTML = withTpl ? `<div class="avail-wrap"><table class="avail-grid ff-grid"><thead><tr><th></th>${days.map(k => `<th>${dl(k)}</th>`).join('')}</tr></thead>
      <tbody>${hrs.map(h => `<tr><th>${avH(String(h).padStart(2, '0') + ':00')}</th>${days.map(k => { const n = (cell[k + '|' + h] || []).length; return `<td class="${shade(n)}" onclick="_ffPick('${k}|${h}')">${n || ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
      <div class="avail-legend small"><span><i class="lg c1"></i> 1</span><span><i class="lg c2"></i> 2</span><span><i class="lg c3"></i> 3+</span><span>دوس على أي مربع تشوف الأسماء</span></div>
      <div id="ff-pick" class="mt"></div>
      <p class="sub small mt">📌 ${withTpl} معلم بس مسجلين مواعيدهم — اللي مش ظاهر ممكن يكون فاضي بس لسه ماسجلش.</p>`
      : `<div class="card empty small">لسه مفيش معلمين مسجلين مواعيدهم المتاحة.<br>سجّلها من "👁 شوف بوابتها" ← 🗓️ مواعيدي، أو خلّي المعلمة تسجلها من البوابة.</div>`;
    window._ffPick = k => {
      const rows = cell[k] || [], [d, h] = k.split('|'); const box = document.getElementById('ff-pick');
      document.querySelectorAll('.ff-grid td.sel').forEach(x => x.classList.remove('sel')); event?.target?.classList?.add('sel');
      box.innerHTML = `<div class="section-title"><h2>${esc(new Date(d + 'T12:00:00Z').toLocaleDateString('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'numeric', timeZone: 'UTC' }))} الساعة ${avH(String(h).padStart(2, '0') + ':00')} (${rows.length})</h2></div>
        <div class="list">${rows.map(r => `<div class="card item"><div class="item-head"><b>${esc(r.name)}</b>${r.whatsapp_group ? `<a class="btn btn-ghost sm" href="${esc(r.whatsapp_group)}" target="_blank" rel="noopener">💬 الجروب</a>` : ''}</div></div>`).join('') || '<div class="card empty small">مفيش حد فاضي في الساعة دي</div>'}</div>`;
      box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };
  } catch (e) { out.innerHTML = ''; showToast(dbError(e), true); }
}
async function runFreeFinder(quiet) {
  const out = document.getElementById('ff-out'); if (!out) return;
  const d = document.getElementById('ff-date').value, t = document.getElementById('ff-time').value;
  if (!d || !t) return;
  const at = new Date(new Date(`${d}T${t}:00Z`).getTime() - cairoOffsetMs(`${d}T${t}:00Z`));
  out.innerHTML = '<div class="sub small">بيدوّر…</div>';
  try {
    const subj = document.getElementById('ff-subj').value || null;
    const [{ data, error }, sm] = await Promise.all([
      sb.rpc('tutors_free_at', { p_at: at.toISOString(), p_minutes: Number(document.getElementById('ff-min').value), p_subject: subj, p_en: document.getElementById('ff-en').checked }),
      sb.rpc('tutors_availability_summary')]);
    if (error) throw error;
    const withTpl = (sm.data || []).filter(x => x.slots > 0).length;
    const rows = (data || []).filter(r => !subj || r.matches_subject);
    const other = subj ? (data || []).filter(r => !r.matches_subject) : [];
    const stale = r => !r.updated_at || Date.now() - new Date(r.updated_at) > 30 * 864e5;
    const card = r => `<div class="card item"><div class="item-head"><div><b>${esc(r.name)}</b> <span class="sub small">${esc(r.subject_label || '')}</span>
        ${stale(r) ? '<div class="small warn-txt">مواعيدها ماتأكدتش من أكتر من شهر</div>' : ''}</div>
        ${r.whatsapp_group ? `<a class="btn btn-ghost sm" href="${esc(r.whatsapp_group)}" target="_blank" rel="noopener">💬 الجروب</a>` : ''}</div></div>`;
    out.innerHTML = `<div class="section-title"><h2>متاحين (${rows.length})</h2></div>
      <div class="list">${rows.map(card).join('') || '<div class="card empty small">مفيش حد متاح في الميعاد ده من اللي سجلوا مواعيدهم</div>'}</div>
      ${other.length ? `<details class="mt"><summary class="small">فاضيين بس مش متسجلين للمادة دي (${other.length})</summary><div class="list mt">${other.map(card).join('')}</div></details>` : ''}
      <p class="sub small mt">📌 ${withTpl} معلم بس مسجلين مواعيدهم المتاحة في البوابة — اللي مش في القايمة ممكن يكون فاضي بس لسه ماسجلش.</p>`;
  } catch (e) { out.innerHTML = ''; if (!quiet) showToast(dbError(e), true); }
}
function cairoOffsetMs(isoZ) { const g = new Date(isoZ); return new Date(g.toLocaleString('en-US', { timeZone: 'Africa/Cairo' })) - new Date(g.toLocaleString('en-US', { timeZone: 'UTC' })); }


/* 📚 المناهج — شاشة الإشراف: كل مسار، مين عليه، والدروس اللي ليها شرح وتدريب */
const CUR_SUBJ = { ar: 'عربي', en: 'إنجليزي', math: 'رياضيات', sci: 'علوم' };
async function openCurriculum(trackId) {
  if (!state.curAdmin || !trackId) { const { data, error } = await sb.rpc('admin_curriculum'); if (error) return showToast('مش قادر أجيب المناهج دلوقتي', true); state.curAdmin = data || []; }
  const T = state.curAdmin;
  if (!trackId) {
    const vs = await sb.rpc('admin_voice_stats').then(r => r.data).catch(() => null);
    return openModal('📚 المناهج', `${vs ? `<div class="card item"><div class="item-head"><div><b>🔊 صوت صقّور</b><div class="sub small">${vs.clips ? `${vs.clips} جملة متسجلة بصوت بشري · ${vs.lessons} من ${vs.total_lessons} درس` : 'لسه مفيش أصوات متسجلة — الرحلات شغالة بصوت الموبايل'}</div></div>
        <button class="btn btn-brand sm" onclick="openVoiceGen()">ولّد الأصوات</button></div></div>` : ''}
      <p class="sub small">دي المناهج اللي متسجلة على السيستم للفصل الجاي. الطالب بيشوف منهج مادته تلقائياً لو عنده حصص فيها، والمعلم بيعلّم على الدروس اللي شرحها في تقرير الحصة.</p>
      ${T.map(t => { const nh = (t.units || []).reduce((a, u) => a + (u.lessons || []).filter(l => l.has).length, 0);
        return `<div class="card mt" style="cursor:pointer" onclick="openCurriculum(${jsq(t.id)})">
          <b>${esc(CUR_SUBJ[t.subject_key] || t.subject_key)} — الصف ${esc(String(t.grade))}${t.level === 'advanced' ? ' متقدم' : t.level === 'general' ? ' عام' : ''}</b> <span class="sub small">· ${esc(t.title)}</span>
          <div class="small mt">📖 ${t.total} درس · ${nh ? `<b style="color:#15803d">📘 ${nh} درس جاهز بشرح وتدريب</b>` : '<span class="sub">📘 الشرح لسه بيتجهّز</span>'}
          · 👧 ${(t.students || []).length} طالب${t.attempts ? ` · 🎯 ${t.attempts} محاولة تدريب` : ''}${t.flags ? ` · <b style="color:#b91c1c">⚠️ ${t.flags} بلاغ غلط</b>` : ''}</div></div>`; }).join('')}`);
  }
  const t = T.find(x => x.id === trackId); if (!t) return;
  openModal(`📚 ${CUR_SUBJ[t.subject_key] || ''} — الصف ${t.grade}`, `<button class="btn btn-ghost sm" onclick="openCurriculum()">→ كل المناهج</button>
    <p class="small mt"><b>${esc(t.title)}</b></p>
    <p class="small">👧 الطلاب: ${(t.students || []).map(s => `${esc(s.name)}${s.done ? ` (${s.done} ✅)` : ''}`).join('، ') || '<span class="sub">مفيش طلاب عليه دلوقتي</span>'}</p>
    ${(t.units || []).map(u => `<div class="mt"><b class="small">${u.no < 90 ? `الوحدة ${u.no}: ` : ''}${esc(u.title)}</b>
      <div class="p-cur-ls">${(u.lessons || []).map(l => `<span class="${l.has ? 'has' : ''}" onclick="${l.has ? `aLessonOpen(${jsq(l.id)})` : `showToast('الدرس ده لسه مالوش شرح وتدريب')`}">${esc(l.title)}${l.has ? ' <b class="p-cur-go">📘 افتح</b>' : ''}</span>`).join('')}</div></div>`).join('')}`);
}
async function aLessonOpen(id) {
  const { data: d } = await sb.rpc('admin_lesson', { p_lesson: id });
  if (!d) return showToast('الدرس ده مش متاح', true);
  if ((d.flags || []).length) showToast(`⚠️ على الدرس ده ${d.flags.length} بلاغ من الطلاب`, true);
  pLessonShuffle(d); window._les = { d, i: -1, score: 0, wrong: [], picked: null, st: false, admin: true };
  closeModal(); const t = (state.curAdmin || []).find(x => (x.units || []).some(u => (u.lessons || []).some(l => l.id === id)));
  lesStart(d, { admin: true, subj: t?.subject_key });
}

// 🔊 توليد صوت صقّور: كود مؤقت (24 ساعة) + ملف Colab بيولّد الأصوات ويرفعها
async function openVoiceGen() {
  const { data } = await sb.rpc('admin_voice_code'); if (!data?.code) return showToast('مش قادر أعمل كود دلوقتي', true);
  const colab = 'https://colab.research.google.com/github/mohamedomar00700-sudo/ostaz-supervision-dashboard/blob/main/scripts/saqqour-voices.ipynb';
  openModal('🔊 توليد صوت صقّور', `<ol class="small" style="line-height:2">
      <li>انسخ الكود ده: <b dir="ltr" style="font-size:18px;letter-spacing:1px">${esc(data.code)}</b> <button class="btn btn-ghost sm" onclick="copyText(${jsq(data.code)}, 'اتنسخ ✓')">📋 نسخ</button></li>
      <li>افتح <a href="${colab}" target="_blank" rel="noopener"><b>ملف Colab</b></a> وادخل بحساب جوجل بتاعك.</li>
      <li>الزق الكود في خانة <b>CODE</b> ودوس ▶️ (لو سألك «Run anyway» دوس عليها).</li>
      <li>سيبه يشتغل (حوالي 10–20 دقيقة) لحد ما يكتب «🎉 خلصت». لو وقف، دوس ▶️ تاني وهيكمّل.</li></ol>
    <p class="sub small">الكود صالح 24 ساعة بس، ومحدش يقدر يرفع بيه غير أصوات جمل الرحلات نفسها.</p>`);
}

// 👨‍👩‍👧 طالب/ولي أمر فتح صفحة الإشراف بالغلط: يلصق رابطه ويتحوّل لبوابته
function goPortalLink(v) {
  v = String(v || '').trim(); const err = document.querySelectorAll('.ph-err');
  let q = null; try { q = new URL(v).searchParams; } catch (e) { try { q = new URLSearchParams(v.includes('?') ? v.slice(v.indexOf('?')) : ''); } catch (e2) {} }
  const ok = x => x && /^[a-f0-9]{32,80}$/.test(x);
  let dest = null;
  if (q && ok(q.get('s'))) dest = '?s=' + q.get('s');
  else if (q && ok(q.get('p'))) dest = '?p=' + q.get('p');
  else if (q && q.get('inv') && /^[a-f0-9]{20,64}$/.test(q.get('inv'))) dest = '?inv=' + q.get('inv') + (q.get('m') ? '&m=' + encodeURIComponent(q.get('m')) : '');
  if (!dest) { err.forEach(e => e.classList.remove('hidden')); return; }
  (async () => { try { if (typeof sb !== 'undefined' && sb.auth) await sb.auth.signOut(); } catch (e) {} location.href = location.pathname + dest; })();
}
