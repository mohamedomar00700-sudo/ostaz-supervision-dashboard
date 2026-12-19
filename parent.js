/* ============================================================
   بوابة ولي الأمر — مواعيد الأولاد + تأكيد التذكير + تقارير الحصص
   الدخول بلينك خاص بالأسرة (?p=…) من غير حساب ولا باسورد.
   مفيش أي أرقام أو وسيلة تواصل مع المعلمين.
   ============================================================ */
const PORTAL_PREVIEW = (() => { try { return new URLSearchParams(location.search).get('pv') === '1'; } catch (e) { return false; } })();
const PARENT_URL_TOKEN = (() => { try { const p = new URLSearchParams(location.search).get('p'); return p && /^[a-f0-9]{32,80}$/.test(p) ? p : null; } catch (e) { return null; } })();
const PARENT_TOKEN = (() => {
  try {
    if (PARENT_URL_TOKEN) { if (!PORTAL_PREVIEW) localStorage.setItem('ostaz_parent_token', PARENT_URL_TOKEN); return PARENT_URL_TOKEN; }
    return localStorage.getItem('ostaz_parent_token');
  } catch (e) { return PARENT_URL_TOKEN; }
})();
const P = { token: null, data: null, tz: 'Asia/Dubai' };
// 🎒 لينك الطالب (?s=…) — على تابلت/لابتوب الابن: حصصه + دخول الحصة + رحلته وأوسمته (من غير فلوس ولا طلبات)
const STUDENT_URL_TOKEN = (() => { try { const p = new URLSearchParams(location.search).get('s'); return p && /^[a-f0-9]{32,80}$/.test(p) ? p : null; } catch (e) { return null; } })();
const STUDENT_TOKEN = (() => { try { if (STUDENT_URL_TOKEN) { if (!PORTAL_PREVIEW) localStorage.setItem('ostaz_student_token', STUDENT_URL_TOKEN); return STUDENT_URL_TOKEN; } return localStorage.getItem('ostaz_student_token'); } catch (e) { return STUDENT_URL_TOKEN; } })();

// المانيفست بلينك الأسرة نفسه: لما يتثبت على الشاشة الرئيسية يفتح على البوابة على طول
function parentManifest(token) {
  try {
    const base = new URL('./', location.href).href;
    const m = { name: 'أستاذ أونلاين — ولي الأمر', short_name: 'أستاذ أونلاين', start_url: base + '?p=' + token, scope: base, display: 'standalone', dir: 'rtl', lang: 'ar',
      background_color: '#f4f6f8', theme_color: '#1d4ed8', icons: [{ src: base + 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: base + 'icon-512.png', sizes: '512x512', type: 'image/png' }] };
    const link = document.querySelector('link[rel="manifest"]');
    if (link) link.href = 'data:application/manifest+json;charset=utf-8,' + encodeURIComponent(JSON.stringify(m));
  } catch (e) {}
}

/* 👁 وضع المعاينة (?pv=1 من لوحة الإشراف): نفس التجربة بالظبط، بس مفيش أي حاجة بتتسجل ولا "آخر فتح" بيتغير */
const PV_READ = new Set(['student_demo_lesson', 'parent_demo_lesson', 'parent_kid_links', 'parent_curriculum', 'student_curriculum', 'student_lesson', 'parent_lesson', 'parent_thank_replies', 'student_hw', 'parent_hw', 'student_practice', 'parent_practice', 'parent_portal', 'student_portal', 'parent_occasions', 'parent_announcements', 'parent_claims', 'parent_payment_methods', 'parent_thanked', 'parent_prev_homework', 'student_activity', 'parent_activity', 'student_house']);
function portalPreviewGuard() {
  if (!PORTAL_PREVIEW || window._pvOn) return; window._pvOn = true;
  const rpc = sb.rpc.bind(sb);
  sb.rpc = (fn, args) => {
    if (fn === 'parent_portal') return rpc('parent_portal_preview', args);
    if (fn === 'student_portal') return rpc('student_portal_preview', args);
    if (PV_READ.has(fn)) return rpc(fn, args);
    showToast('👁 معاينة — ده اللي هيحصل عند الأسرة، بس مفيش حاجة اتسجلت');
    return Promise.resolve({ data: null, error: null });
  };
  const f0 = window.fetch.bind(window);
  window.fetch = (u, o) => (String(u).includes('/functions/v1/') ? (showToast('👁 معاينة — مفيش حاجة اتبعتت'), Promise.resolve(new Response('{}', { status: 200 }))) : f0(u, o));
  const bar = document.createElement('div'); bar.className = 'preview-bar';
  bar.innerHTML = `👁 معاينة: ده بالظبط اللي ${STUDENT_URL_TOKEN ? 'الطالب' : 'ولي الأمر'} بيشوفه — أي زرار هنا مش بيسجل حاجة <button class="btn btn-ghost sm" onclick="window.close()">إغلاق</button>`;
  document.getElementById('view-parent')?.prepend(bar);
}
async function enterParent(token) {
  portalPreviewGuard();
  window._parentMode = true;
  P.token = token;
  parentManifest(token);
  if (!PARENT_URL_TOKEN) history.replaceState(null, '', location.pathname + '?p=' + token);
  ['auth', 'pending', 'app', 'tutor'].forEach(v => document.getElementById('view-' + v)?.classList.add('hidden'));
  document.getElementById('view-parent').classList.remove('hidden');
  document.title = 'أستاذ أونلاين — ولي الأمر';
  await registerSW();
  await parentRefresh();
  parentAlertIcon();
  if (!window._ptick) window._ptick = setInterval(() => { if (!document.hidden) parentRender(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && P.token) parentRefresh(); });
}

/* ----- كارت المناسبات (سلامتك / مبروك / كل سنة وإنتو طيبين) — مشترك بين بوابة الأسرة والمعلمة ----- */
function occCardHtml(o, dismissJs) {
  return `<div class="occ-card" data-occ="${esc(o.id)}">
    <div class="occ-emoji">${esc(o.emoji || '🌷')}</div>
    <div class="occ-title">${esc(o.title)}</div>
    <div class="occ-msg">${esc(o.message)}</div>
    <div class="occ-sign">فريق أكاديمية أستاذ أونلاين 🤍</div>
    <button class="btn btn-brand sm occ-btn" onclick="${dismissJs}">${o.kind === 'news' ? 'تمام، فهمت 👍' : 'شكراً 🤍'}</button>
  </div>`;
}
function occFade(id) { const el = document.querySelector(`[data-occ="${id}"]`); if (el) { el.classList.add('occ-out'); setTimeout(() => el.remove(), 350); } }
async function parentOccSeen(id) {
  occFade(id); P.occ = (P.occ || []).filter(o => o.id !== id);
  try { await sb.rpc('parent_occasion_seen', { p_token: P.token, p_id: id }); } catch (e) {}
}

async function parentRefresh() {
  const el = document.getElementById('parent-content');
  try {
    const { data, error } = await sb.rpc('parent_portal', { p_token: P.token });
    if (error) throw error;
    if (!data) {
      try { localStorage.removeItem('ostaz_parent_token'); } catch (e) {}
      el.innerHTML = `<div class="card empty">هذا الرابط لم يعد يعمل.<br>اطلبوا رابطاً جديداً من الإشراف على مجموعة الواتساب 🙏</div>`;
      document.getElementById('parent-family').textContent = '';
      return;
    }
    P.data = data;
    try { const oc = await sb.rpc('parent_occasions', { p_token: P.token }); P.occ = oc.data || []; } catch (e) { P.occ = []; }
    try { const pp = await sb.rpc('parent_practice', { p_token: P.token }); P.pprac = pp.data || []; } catch (e) { P.pprac = []; }
    try { const ph = await sb.rpc('parent_hw', { p_token: P.token }); P.phw = ph.data || []; } catch (e) { P.phw = []; }
    try { const pa = await sb.rpc('parent_activity', { p_token: P.token }); P.pact = pa.data || {}; } catch (e) { P.pact = {}; }
    try { const cu = await sb.rpc('parent_curriculum', { p_token: P.token }); P.cur = cu.data || {}; } catch (e) { P.cur = {}; }
    try { const an = await sb.rpc('parent_announcements', { p_token: P.token }); P.ann = an.data || []; } catch (e) { P.ann = []; }
    if (data.finance) { try { const c = await sb.rpc('parent_claims', { p_token: P.token }); P.claims = c.data || []; } catch (e) { P.claims = []; } }
    if (data.finance) { try { const pm = await sb.rpc('parent_payment_methods', { p_token: P.token }); P.payMethods = pm.data || []; } catch (e) { P.payMethods = []; } }
    try { const tr = await sb.rpc('parent_thank_replies', { p_token: P.token }); P.thxRep = {}; (tr.data || []).forEach(x => { P.thxRep[x.session_id] = x; if (x.has_message) (P.thankMsg ||= new Set()).add(x.session_id); }); } catch (e) { P.thxRep = {}; }
    try { const th = await sb.rpc('parent_thanked', { p_token: P.token }); P.thanked = new Set((th.data || []).map(x => typeof x === 'string' ? x : x.parent_thanked || Object.values(x)[0])); } catch (e) { P.thanked = new Set(); }
    P.tz = (typeof COUNTRIES !== 'undefined' && COUNTRIES[data.family.country]?.tz) || 'Asia/Dubai';
    if (typeof CURRICULA === 'undefined') window.CURRICULA = {};
    document.getElementById('parent-family').textContent = data.family.name;
    parentRender();
  } catch (e) { el.innerHTML = `<div class="card empty">تعذر التحميل — تأكدوا من الإنترنت وحدّثوا الصفحة.<br><span class="sub small">${esc(e.message || String(e))}</span></div>`; }
}

const pDayKey = (iso, tz) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
function pDayLabel(iso) {
  const k = pDayKey(iso, P.tz), today = pDayKey(new Date().toISOString(), P.tz), tom = pDayKey(new Date(Date.now() + 864e5).toISOString(), P.tz);
  return k === today ? 'اليوم' : k === tom ? 'غداً' : new Date(iso).toLocaleDateString('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', timeZone: P.tz });
}
function pDur(min) { min = Number(min) || 60; return min === 60 ? 'ساعة' : min === 90 ? 'ساعة ونصف' : min === 120 ? 'ساعتين' : min === 30 ? 'نصف ساعة' : min === 45 ? '45 دقيقة' : `${min} دقيقة`; }

async function parentPushOn() {
  if (!pushSupported() || Notification.permission !== 'granted') return false;
  return !!(await currentPushSub().catch(() => null));
}
async function parentAlertIcon() { const on = await parentPushOn(); const b = document.getElementById('p-btn-alerts'); if (b) b.textContent = on ? '🔔' : '🔕'; P.pushOn = on; return on; }

const P_CUR = { AED: 'درهم', SAR: 'ريال', EGP: 'جنيه' };
const P_CAT = { thanks: '💐 شكر أو كلمة للمعلم/ة', postpone: '🗓️ تأجيل / تغيير موعد', cancel: '✖ إلغاء حصة', material: '📎 رسالة أو مواد للمعلم/ة', level: '📈 سؤال عن مستوى الطالب', billing: '💳 استفسار عن الحساب', complaint: '⚠️ ملاحظة أو شكوى', other: '💬 أخرى' };
const P_CAT_DB = { postpone: 'schedule', cancel: 'schedule', material: 'material', level: 'level', billing: 'other', complaint: 'complaint', other: 'other' };
const P_DB_LBL = { schedule: '🗓️ مواعيد', material: '📎 للمعلم/ة', level: '📈 المستوى', complaint: '⚠️ ملاحظة', other: '💬 استفسار' };
P.tab = 'home'; P.kid = 'all'; P.sessView = 'up';
const pMoney = (v, cur) => `${fmt(Math.abs(Number(v) || 0), 2)} ${P_CUR[cur] || cur || ''}`;
const pUnits = min => { const u = Math.round((Number(min) || 0) / 60 * 100) / 100; return u === 1 ? 'حصة واحدة' : u === 2 ? 'حصتان' : u === 0.5 ? 'نصف حصة' : `${fmt(u, 2)} ${u >= 3 && u <= 10 && Number.isInteger(u) ? 'حصص' : 'حصة'}`; };
const pDate = (iso, o) => new Date(iso).toLocaleDateString('ar-EG-u-nu-latn', { timeZone: P.tz, ...(o || { weekday: 'long', day: 'numeric', month: 'long' }) });
const pMonthKey = iso => pDayKey(iso, P.tz).slice(0, 7);
const pMonthLbl = k => new Date(k + '-15T12:00:00Z').toLocaleDateString('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' });
const pKidOk = s => P.kid === 'all' || s.student_id === P.kid;
const pShowFin = () => !!(P.data?.family?.show_finance && P.data.finance);
function parentTab(t) { P.tab = t; window.scrollTo(0, 0); parentRender(); }

function parentRender() {
  const el = document.getElementById('parent-content'); if (!P.data) return;
  if (window.Ring && !PORTAL_PREVIEW) Ring.watch(pRingItems, { ack: pRingAck });
  if (P.mode === 'student') { el.innerHTML = sHome(); setTimeout(pBadgeCelebrate, 600); return; }
  setTimeout(pBadgeCelebrate, 600);
  const tabs = [['home', '🏠', 'الرئيسية'], ['sess', '📅', 'الحصص'], ['kids', '🏆', 'الأبناء'], ...(pShowFin() ? [['money', '💳', 'الحساب']] : []), ['req', '✉️', 'الطلبات']];
  if (!tabs.some(t => t[0] === P.tab)) P.tab = 'home';
  const nav = document.getElementById('parent-tabs');
  const openReq = (P.data.requests || []).filter(r => r.status !== 'done').length;
  if (nav) nav.innerHTML = tabs.map(([k, i, l]) => `<button class="tab ${P.tab === k ? 'active' : ''}" onclick="parentTab('${k}')"><span class="ti">${i}</span><span class="tl">${l}</span>${k === 'req' && openReq ? `<span class="count">${openReq}</span>` : ''}</button>`).join('');
  el.innerHTML = ({ home: pHome, sess: pSessions, kids: pKids, money: pMoneyTab, req: pRequests }[P.tab] || pHome)();
}

function pUpcoming() { const now = Date.now(); return (P.data.upcoming || []).filter(s => new Date(s.scheduled_at).getTime() + (s.duration_minutes || 60) * 60e3 > now); }
function pSessCard(s, opts = {}) {
  const now = Date.now(), t = new Date(s.scheduled_at).getTime(), mins = Math.round((t - now) / 60e3), live = now >= t - 15 * 60e3 && now < t + (s.duration_minutes || 60) * 60e3;
  const soon = mins > 0 && mins <= 60, id = jsq(s.id);
  const link = s.meeting_link ? linkHref(s.meeting_link) : null;
  const when = mins > 0 && mins < 180 ? `بعد ${mins < 60 ? mins + ' دقيقة' : pDur(mins).replace('ساعة', 'ساعة')}` : '';
  return `<div class="card item p-sess${live ? ' s-now' : soon ? ' p-soon' : ''}${opts.hero ? ' p-hero' : ''}">
    <div class="item-head"><div>
      ${opts.hero ? `<div class="small sub">${live ? '🔴 الحصة الآن' : '⏭ الحصة القادمة'} · ${esc(pDayLabel(s.scheduled_at))}</div>` : ''}
      <div class="item-title">${esc(s.student_name)}${s.subject ? ' · ' + esc(s.subject) : ''}${s.kind === 'trial' ? ' <span class="badge b-trial">تجريبية</span>' : s.kind === 'revision' ? ' <span class="badge b-rev">مراجعة</span>' : ''}${s.is_makeup ? ' <span class="badge b-rev">تعويض</span>' : ''}</div>
      <div class="sub small">مع ${esc(s.tutor_name || 'المعلم/ة')} · ${pDur(s.duration_minutes)}${s.group_name ? ' · 👥 ' + esc(s.group_name) : ''}</div></div>
      <div class="p-time">${esc(fmtTime(s.scheduled_at, P.tz))}${live ? '<div class="small pos">الآن</div>' : when ? `<div class="small warn-txt">${when}</div>` : ''}</div></div>
    <div class="actions">
      ${link && live ? `<a class="btn btn-brand sm" href="${esc(link)}" target="_blank" rel="noopener" onclick="parentAck(${id}, 'join', true)">🎥 ادخلوا الحصة</a>`
        : !live && mins < 18 * 60 ? `<button class="btn btn-ghost sm" disabled>🎥 ادخلوا الحصة</button>` : ''}
      ${s.acked ? '<span class="pos small">✓ تم التأكيد</span>' : (t - now < 26 * 3600e3 ? `<button class="btn ${live || soon ? 'btn-brand' : 'btn-ghost'} sm" onclick="parentAck(${id})">✅ تم، سنحضر</button>` : '')}
      ${!live ? `<button class="btn btn-ghost sm" onclick="parentRequestForm({session:${id}, cat:'postpone'})">🗓️ طلب تغيير</button>` : ''}
    </div>${(!live && mins < 18 * 60) || (live && !link) ? `<div class="sub small mt">${link ? '🔗 زرار دخول الحصة بيفتح هنا قبل الحصة بربع ساعة' : '🔗 لينك الحصة لسه مش متسجل — هيوصلكم من الإشراف قبل الحصة'}</div>` : ''}</div>`;
}
function pKidChips() {
  const kids = P.data.kids || []; if (kids.length < 2) return '';
  return `<div class="chips">${[['all', 'الكل'], ...kids.map(k => [k.id, k.name])].map(([v, l]) => `<button class="chip ${P.kid === v ? 'active' : ''}" onclick="P.kid=${jsq(v)}; parentRender()">${esc(l)}</button>`).join('')}</div>`;
}
function pBalance() {
  const f = P.data.finance; if (!f) return null;
  return Math.round((Number(f.paid) - Number(f.consumed)) * 100) / 100;
}
function pPkg() {
  const fam = P.data.family, f = P.data.finance;
  if (fam.billing_cycle !== 'prepaid' || !fam.package_size || f?.pkg_minutes == null) return null;
  const used = Math.round(f.pkg_minutes / 60 * 100) / 100, size = Number(fam.package_size);
  return { used, size, left: Math.max(0, Math.round((size - used) * 100) / 100), pct: Math.min(100, Math.round(used / size * 100)) };
}
function pReportHtml(r) {
  if (!r) return '';
  if (r.attended === false) return '<div class="small mt neg">لم يحضر الطالب هذه الحصة.</div>';
  return `${r.topics ? `<div class="small mt">📚 <b>تم شرح:</b> ${esc(r.topics)}</div>` : ''}${r.homework ? `<div class="small">✏️ <b>الواجب:</b> ${esc(r.homework)}</div>` : ''}${r.level ? `<div class="small">⭐ <b>مستوى الطالب:</b> ${esc(P_LEVEL[r.level] || r.level)}</div>` : ''}${r.focus ? `<div class="small">🎯 <b>يحتاج التركيز على:</b> ${esc(r.focus)}</div>` : ''}${r.hw_done && P_HW[r.hw_done] ? `<div class="small">${P_HW[r.hw_done]}</div>` : ''}`;
}
/* 💐 شكراً للمعلم/ة — بتوصله في البوابة بتاعته من غير أي تواصل مباشر */
// 🎯 تمرين الحصة (لو المعلم اعتمده): نتيجة الطالب أو إنه لسه مستني يتحل
function pPracLine(s) {
  const x = (P.pprac || []).find(p => p.session_id === s.id && p.student_id === s.student_id) || (P.pprac || []).find(p => p.session_id === s.id);
  if (!x) return '';
  const st = x.score === x.total ? '⭐⭐⭐' : x.score >= x.total * 0.6 ? '⭐⭐' : '⭐';
  return `<div class="p-prac mt">🎯 <b>تمرين الحصة</b>${x.title ? ` · ${esc(x.title)}` : ''}: ${x.done >= x.total ? `حلّ <b class="num">${x.score}/${x.total}</b> ${st}` : x.done ? `بدأ يحل (${x.done}/${x.total})` : '<span class="sub">مستني يتحل في بوابة الطالب 📲</span>'}</div>`;
}
// 📸 حالة الواجب: سلّمه على البوابة؟ المعلم صحّحه؟
const pHwReal = t => !!String(t || '').trim() && !/^\s*(لا\s*يوجد|لايوجد|مفيش|مافيش|لا شيء|لا شئ|none|no|n\/?a|-+|\.+)\s*[.!]*\s*$/i.test(String(t));
function pHwLine(s) {
  const x = (P.phw || []).find(h => h.session_id === s.id && (!s.student_id || h.student_id === s.student_id));
  if (!x) return pHwReal(s.report?.homework) && Date.now() - new Date(s.scheduled_at) < 7 * 864e5 ? '<div class="p-hw mt sub">📝 الواجب لسه متسلّمش — يقدر يصوّره ويرفعه من بوابة الطالب 📸</div>' : '';
  const n = x.tutor_note ? ` — «${esc(x.tutor_note)}»` : '';
  return `<div class="p-hw mt ${x.status}">${x.status === 'ok' ? `✅ <b>سلّم الواجب والمعلم صحّحه: تمام</b>${n}` : x.status === 'redo' ? `✏️ <b>سلّم الواجب والمعلم طلب تعديل بسيط</b>${n}` : '📸 <b>سلّم الواجب على البوابة</b> <span class="sub">— مستني تصحيح المعلم</span>'}</div>`;
}
function pThanksBtn(s) {
  if (!s.report || s.report.attended === false || s.status !== 'done') return '';
  return pHwLine(s) + pPracLine(s) + pThanksBtn0(s);
}
function pThanksBtn0(s) {
  if (Date.now() - new Date(s.scheduled_at) > 60 * 864e5) return '';
  const done = P.thanked?.has(s.id);
  const rp = P.thxRep?.[s.id]?.reply;
  return `${rp ? `<div class="p-hw mt ok">🤍 <b>رد المعلم/ة على شكركم:</b> «${esc(rp)}»</div>` : ''}<div class="mt row-gap" style="flex-wrap:wrap">${done ? `<button class="btn btn-ghost sm p-thx" disabled>💐 وصل شكركم للمعلم/ة</button>${P.thankMsg?.has(s.id) ? '' : `<button class="btn btn-ghost sm" onclick="parentThankForm(${jsq(s.id)})">💌 أضيفوا كلمة</button>`}`
    : `<button class="btn btn-brand sm p-thx" onclick="parentThankForm(${jsq(s.id)})">💐 شكراً للمعلم/ة</button>`}</div>`;
}
// 💐 الشكر + كلمة اختيارية للمعلم (بتوصله في بوابته على طول — من غير أرقام أو حسابات)
function parentThankForm(id) {
  const s = (P.data?.past || []).find(x => x.id === id);
  openModal('💐 شكراً للمعلم/ة', `${s ? `<div class="sub small mb">${esc(s.student_name || '')} · ${esc(s.subject || '')} · ${esc(pDate(s.scheduled_at))} · مع ${esc(s.tutor_name || '')}</div>` : ''}
    <div class="field"><label>اكتبوا كلمة للمعلم/ة (اختياري)</label><textarea id="pt-msg" class="input" rows="3" maxlength="600" placeholder="مثال: شكراً جزيلاً، لاحظنا تحسّن كبير في تفاعل ابننا 🌷"></textarea>
      <div class="sub small mt">🔒 تصل الكلمة للمعلم/ة عن طريق الإشراف — بدون أرقام هواتف أو حسابات أو روابط.</div></div>
    <div class="modal-foot"><button class="btn btn-brand" id="pt-send" onclick="parentThank(${jsq(id)})">💐 إرسال الشكر</button><button class="btn btn-ghost" onclick="closeModal()">إلغاء</button></div>`);
}
async function parentThank(id) {
  const msg = (document.getElementById('pt-msg')?.value || '').trim(), b = document.getElementById('pt-send');
  try { if (b) b.disabled = true;
    const { error } = await sb.rpc('parent_thank', { p_token: P.token, p_session: id, p_message: msg || null }); if (error) throw error;
    (P.thanked ||= new Set()).add(id); if (msg) (P.thankMsg ||= new Set()).add(id);
    closeModal(); parentRender();
    showToast(msg ? 'وصل شكركم وكلمتكم للمعلم/ة 💐' : 'وصل شكركم 💐 شكراً لتشجيعكم');
  } catch (e) { if (b) b.disabled = false; showToast(/خصوصية|أرقام/.test(e.message || '') ? e.message : 'حصلت مشكلة، جرّبوا تاني', true); }
}
function pPastCard(s) {
  const cancelled = s.status !== 'done';
  const badge = cancelled ? `<span class="badge b-cancel">${s.status === 'cancelled_by_tutor' ? 'اعتذار المعلم/ة' : 'أُلغيت بطلبكم'}</span>`
    : s.report ? (s.report.attended === false ? '<span class="badge b-cancel">غياب</span>' : '<span class="badge b-done">تقرير ✓</span>') : '<span class="badge b-done">تمت</span>';
  return `<div class="card item${cancelled ? ' p-muted' : ''}">
    <div class="item-head"><div><div class="item-title">${esc(s.student_name)}${s.subject ? ' · ' + esc(s.subject) : ''}${s.kind === 'trial' ? ' <span class="badge b-trial">تجريبية</span>' : ''}</div>
      <div class="sub small">${esc(pDate(s.scheduled_at))} · ${esc(fmtTime(s.scheduled_at, P.tz))} · مع ${esc(s.tutor_name || '')}${cancelled ? '' : ' · ' + pDur(s.minutes)}</div></div>${badge}</div>
    ${cancelled ? `<div class="small sub mt">${s.cancel_reason ? 'السبب: ' + esc(s.cancel_reason) + ' · ' : ''}${s.made_up ? '✓ تم تحديد موعد تعويض' : s.status === 'cancelled_by_tutor' ? 'سيتم تحديد موعد تعويض' : ''}</div>` : pReportHtml(s.report) + pThanksBtn(s)}
  </div>`;
}

/* ---------- الرئيسية ---------- */
function pHome() {
  const d = P.data, up = pUpcoming(), next = up[0];
  const monthK = pMonthKey(new Date().toISOString());
  const doneM = (d.past || []).filter(s => s.status === 'done' && pMonthKey(s.scheduled_at) === monthK);
  const minsM = doneM.reduce((a, s) => a + (Number(s.minutes) || 0), 0);
  const weekEnd = Date.now() + 7 * 864e5, weekN = up.filter(s => new Date(s.scheduled_at).getTime() < weekEnd).length;
  const lastRep = (d.past || []).find(s => s.report && s.report.attended !== false && (s.report.topics || s.report.homework));
  const bal = pBalance(), pkg = pPkg(), cur = d.family.currency;
  const banner = P.pushOn ? '' : `<div class="card item p-banner"><div class="item-head"><div><b>🔔 فعّلوا التنبيهات</b><div class="sub small">ليصلكم تذكير قبل كل حصة حتى والجوال مقفل، ويتكرر كل دقيقة لحد ما تأكدوا — علشان ما تفوتكمش حصة.</div></div>
    <button class="btn btn-brand sm" onclick="parentAlertsPanel()">تفعيل</button></div></div>`;
  const todayK = pDayKey(new Date().toISOString(), P.tz);
  const today = up.filter(s => s !== next && pDayKey(s.scheduled_at, P.tz) === todayK);
  return `${(P.ann || []).map(a => annCardHtml(a, 'parent')).join('')}${(P.occ || []).map(o => occCardHtml(o, `parentOccSeen(${jsq(o.id)})`)).join('')}${banner}
    <div class="p-hello"><h2>أهلاً بكم 🌷</h2><div class="sub small">${esc((d.kids || []).map(k => k.name).join(' · '))}</div></div>
    ${next ? pSessCard(next, { hero: true }) : pBackHtml()}
    ${today.length ? `<h3 class="p-day">باقي حصص اليوم</h3><div class="list">${today.map(s => pSessCard(s)).join('')}</div>` : ''}
    ${(d.kids || []).map(k => pGameCard(k, true)).filter(Boolean).length ? `<div class="g-strip">${(d.kids || []).map(k => pGameCard(k, true)).join('')}</div>` : ''}
    <div class="p-stats">
      <div class="card p-stat" onclick="parentTab('sess')"><div class="p-num">${weekN}</div><div class="sub small">حصص في الأيام السبعة القادمة</div></div>
      <div class="card p-stat" onclick="P.sessView='past'; parentTab('sess')"><div class="p-num">${fmt(minsM / 60, 2)}</div><div class="sub small">حصة تمت هذا الشهر</div></div>
      ${bal != null ? `<div class="card p-stat" onclick="parentTab('money')"><div class="p-num ${bal < 0 ? 'neg' : 'pos'}">${fmt(Math.abs(bal), 2)}</div><div class="sub small">${pkg ? 'رصيد الباقة' : bal < 0 ? 'المستحق' : 'رصيدكم'} (${P_CUR[cur] || cur})</div></div>` : ''}
      ${pkg ? `<div class="card p-stat" onclick="parentTab('money')"><div class="p-num">${fmt(pkg.left, 2)}</div><div class="sub small">حصة متبقية من الباقة</div></div>` : ''}
    </div>
    ${typeof pInsWeekHtml === 'function' ? (d.kids || []).map(pInsWeekHtml).join('') : ''}
    ${lastRep ? `<div class="section-title"><h2>📝 آخر تقرير</h2></div>${pPastCard(lastRep)}` : ''}
    <div class="section-title"><h2>تحتاجون شيئاً؟</h2></div>
    <div class="p-quick">
      <button class="btn btn-ghost" onclick="parentRequestForm({cat:'postpone'})">🗓️ تأجيل أو تغيير موعد</button>
      <button class="btn btn-ghost" onclick="parentRequestForm({cat:'material'})">📎 رسالة للمعلم/ة</button>
      <button class="btn btn-ghost" onclick="parentRequestForm({cat:'level'})">📈 سؤال عن المستوى</button>
      ${pShowFin() ? `<button class="btn btn-ghost" onclick="parentRequestForm({cat:'billing'})">💳 استفسار عن الحساب</button>` : ''}
    </div>
    <p class="sub small mt">جميع المواعيد بتوقيت ${esc(d.family.country || '')}. الطلبات تصل مباشرة لفريق الإشراف ويتم الرد عليكم في أقرب وقت.</p>`;
}

/* ---------- الحصص ---------- */
function pSessions() {
  const d = P.data, seg = `<div class="chips"><button class="chip ${P.sessView === 'up' ? 'active' : ''}" onclick="P.sessView='up'; parentRender()">القادمة</button><button class="chip ${P.sessView === 'past' ? 'active' : ''}" onclick="P.sessView='past'; parentRender()">السابقة والتقارير</button></div>`;
  if (P.sessView === 'past') {
    const past = (d.past || []).filter(pKidOk), byM = {};
    past.forEach(s => (byM[pMonthKey(s.scheduled_at)] ||= []).push(s));
    return `${seg}${pKidChips()}${Object.keys(byM).length ? Object.entries(byM).map(([k, list]) => {
      const done = list.filter(s => s.status === 'done'), mins = done.reduce((a, s) => a + (Number(s.minutes) || 0), 0), abs = done.filter(s => s.report?.attended === false).length;
      return `<h3 class="p-day">${esc(pMonthLbl(k))} <span class="sub small">· ${pUnits(mins)}${abs ? ` · غياب ${abs}` : ''}${list.length - done.length ? ` · ملغاة ${list.length - done.length}` : ''}</span></h3><div class="list">${list.map(pPastCard).join('')}</div>`;
    }).join('') : '<div class="card empty">لا توجد حصص سابقة في آخر 6 أشهر</div>'}`;
  }
  const up = pUpcoming().filter(pKidOk), days = {};
  up.forEach(s => (days[pDayKey(s.scheduled_at, P.tz)] ||= []).push(s));
  return `${seg}${pKidChips()}${Object.keys(days).length ? Object.entries(days).map(([k, list]) => `<h3 class="p-day">${esc(pDayLabel(list[0].scheduled_at))}</h3><div class="list">${list.map(s => pSessCard(s)).join('')}</div>`).join('') : '<div class="card empty">لا توجد حصص مسجلة في الشهر القادم</div>'}
    <p class="sub small mt">المواعيد بتوقيت ${esc(d.family.country || '')}. لطلب تأجيل أو تغيير اضغطوا "🗓️ طلب تغيير" على الحصة.</p>`;
}

/* ---------- الأبناء ---------- */
function pKids() {
  const d = P.data, monthK = pMonthKey(new Date().toISOString());
  return (d.kids || []).map(k => {
    const mine = (d.past || []).filter(s => s.student_id === k.id), doneM = mine.filter(s => s.status === 'done' && pMonthKey(s.scheduled_at) === monthK);
    const withRep = mine.filter(s => s.status === 'done' && s.report), att = withRep.filter(s => s.report.attended !== false).length;
    const next = pUpcoming().find(s => s.student_id === k.id);
    const reps = mine.filter(s => s.report && s.report.attended !== false && (s.report.topics || s.report.homework || s.report.level));
    const open = P.openKid === k.id;
    return `<div class="card item p-kid">
      <div class="item-head"><div><div class="item-title">🎒 ${esc(k.name)}</div><div class="sub small">${esc(k.grade || '')}${k.curriculum && typeof CURRICULA !== 'undefined' ? ' · ' + esc(CURRICULA[k.curriculum] || '') : ''}</div></div></div>
      ${pGameCard(k)}
      ${typeof lesGuideHtml === 'function' && P.mode !== 'student' ? lesGuideHtml('p') : ''}
      ${typeof lParentLearn === 'function' ? lParentLearn(k) : ''}
      ${typeof pInsLevelsHtml === 'function' ? pInsLevelsHtml(k) : ''}
      ${pJourneyHtml(k)}
      ${pCurHtml((P.cur || {})[k.id] || [], 'p' + k.id)}
      ${P.mode !== 'student' ? `<div class="row-gap mt"><button class="btn btn-ghost sm" onclick="pKidLink(${jsq(k.id)})">📲 صفحة ${esc(String(k.name).split(' (')[0])} على جهازه</button></div>` : ''}
      ${(k.subjects || []).length ? `<div class="p-subj">${k.subjects.map(x => `<div><b>${esc(x.subject || '')}</b><span class="sub small"> · ${esc(x.tutor_name || '')}${x.weekly ? ` · ${x.weekly === 1 ? 'حصة واحدة' : x.weekly === 2 ? 'حصتان' : x.weekly + ' حصص'} أسبوعياً` : ''}</span></div>`).join('')}</div>` : ''}
      <div class="meta mt"><span>هذا الشهر: <b>${pUnits(doneM.reduce((a, s) => a + (Number(s.minutes) || 0), 0))}</b></span>${withRep.length ? `<span>الحضور: <b>${att} من ${withRep.length}</b></span>` : ''}${next ? `<span>القادمة: <b>${esc(pDayLabel(next.scheduled_at))} ${esc(fmtTime(next.scheduled_at, P.tz))}</b></span>` : ''}</div>
      ${reps[0] ? `<div class="p-lastrep mt"><div class="small sub">آخر تقرير · ${esc(reps[0].subject || '')} · ${esc(pDate(reps[0].scheduled_at, { day: 'numeric', month: 'long' }))}</div>${pReportHtml(reps[0].report) + pThanksBtn(reps[0])}</div>` : ''}
      ${reps.length > 1 ? `<button class="btn btn-ghost sm mt" onclick="P.openKid=${open ? 'null' : jsq(k.id)}; parentRender()">${open ? 'إخفاء التقارير' : `📝 كل التقارير (${reps.length})`}</button>` : ''}
      ${open ? `<div class="list mt">${reps.slice(1).map(pPastCard).join('')}</div>` : ''}
    </div>`;
  }).join('') || '<div class="card empty">لا توجد بيانات</div>';
}

/* 🗺️ مسار المنهج: الدروس اللي اتشرحت من كتاب الوزارة (من تقارير المعلمين بعد ما الإشراف يبعتها) */
const P_SUBJ = { ar: '📖 اللغة العربية', math: '🔢 الرياضيات', en: '🔤 الإنجليزي', sci: '🔬 العلوم', isl: '🕌 التربية الإسلامية', soc: '🌍 الدراسات الاجتماعية' };
function pCurHtml(tracks, key, kid) {
  if (!tracks || !tracks.length) return '';
  const kidId = String(key).slice(1);
  return tracks.map(t => { if (t.locked && !kid) return pCurTeaser(t, kidId);
    return pCurFull(t, key, kid); }).join('');
}
// 🔒 مادة مقفولة: تشويق + رحلة مجانية + زرار نفتحها
function pCurTeaser(t, kidId) {
  const nh = (t.units || []).reduce((a, u) => a + (u.lessons || []).filter(l => l.has).length, 0), nm = P_SUBJ[t.subject_key] || '';
  return `<div class="p-cur p-tease mt"><div class="p-tease-h"><span class="p-tease-ic">🔒</span><div><b>${esc(nm)} — ${nh || t.total} رحلة لمنهج الفصل الجاي</b>
      <div class="sub small">${t.taking ? 'بتتفتح أول ما حصص المادة دي ترجع معانا' : 'متاحة لو الابن بياخد المادة دي معانا'} · شرح بصوت صقّور + أسئلة + تحدي</div></div></div>
    <div class="row-gap mt" style="flex-wrap:wrap">${t.sample ? `<button class="btn btn-ghost sm" onclick="pLessonOpen(${jsq(t.sample)})">🎁 جرّبوا أول رحلة مجانًا</button>` : ''}
      <button class="btn btn-brand sm" onclick="pUnlock(${jsq(kidId)}, ${jsq(t.subject_key)}, ${t.taking ? 'true' : 'false'})">🔓 ${t.taking ? 'نرجّع حصص المادة دي' : 'نضيف المادة دي'}</button></div></div>`;
}
function pCurFull(t, key, kid) { return [t].map(t => { const pct = t.total ? Math.round(100 * t.done / t.total) : 0, id = key + t.id, open = (P.curOpen ||= new Set()).has(id),
      nh = (t.units || []).reduce((a, u) => a + (u.lessons || []).filter(l => l.has).length, 0);
    return `<div class="p-cur mt"><div class="p-cur-h" onclick="P.curOpen.has(${jsq(id)}) ? P.curOpen.delete(${jsq(id)}) : P.curOpen.add(${jsq(id)}); parentRender()">
        <b>${kid ? '🗺️ خريطة منهجك — ' : '🗺️ مسار المنهج — '}${esc(P_SUBJ[t.subject_key] || '')}</b><span class="sub small"> · ${esc(t.title)}</span>
        <div class="p-cur-bar"><i style="width:${pct}%"></i></div>
        <div class="small">${t.done ? `${kid ? 'خلّصت' : 'اتشرح'} <b>${t.done}</b> من ${t.total} درس${pct >= 100 ? ' 🎉' : ''}` : `${t.total} درس في الفصل ده — ${kid ? 'أول ما تبدأ هتتعلّم هنا ✨' : 'هيتعلّم عليها أول بأول بعد كل حصة'}`} <span class="sub">${open ? '▾' : '▸ التفاصيل'}</span></div>
        ${t.locked ? `<div class="p-cur-lock small">🔒 الشرح والتدريب بيتفتح للمادة دي أول ما حصصها ترجع معانا</div>` : nh ? `<div class="p-cur-has small">📘 فيه شرح وتدريب جاهز لـ <b>${nh}</b> درس — ${open ? 'دوس على الدرس اللي عليه 📘' : 'افتح التفاصيل ودوس على أي درس'}</div>` : `<div class="sub small">📘 الشرح والتدريب للمادة دي بيتجهّز وهينزل قريب</div>`}</div>
      ${open ? (t.units || []).map(u => { const ls = u.lessons || [], dn = ls.filter(l => l.done).length;
        return `<div class="p-cur-u"><div class="small"><b>${u.no < 90 ? `الوحدة ${u.no}: ` : ''}${esc(u.title)}</b> <span class="sub">${dn}/${ls.length}</span></div>
          <div class="p-cur-ls">${ls.map(l => { const b = (t.best || {})[l.id];
            const has = l.has && !t.locked;
            return `<span class="${l.done ? 'on' : ''}${has ? ' has' : ''}" onclick="${t.locked ? `showToast('🔒 الشرح والتدريب متاح أثناء الاشتراك في المادة دي — كلّموا الإشراف لو حابين ترجعوا الحصص')` : has ? `pLessonOpen(${jsq(l.id)})` : `showToast('شرح الدرس ده لسه بيتجهّز 📘 — الدروس اللي عليها 📘 جاهزة دلوقتي')`}">${l.done ? '✅' : '⬜'} ${esc(l.title)}${has ? ` <b class="p-cur-go">${b != null ? `⭐ ${b}%` : (kid ? '📘 ذاكر' : '📘')}</b>` : ''}</span>`; }).join('')}</div></div>`; }).join('') : ''}
      ${open && !t.locked && (t.units || []).some(u => (u.lessons || []).some(l => l.has)) ? `<div class="sub small mt">📘 دوس على أي درس عليه علامة 📘 ${kid ? 'تذاكر ملخصه وتحل أسئلته — حتى لو لسه ماخدتهوش، ولو ذاكرته قبل الحصة يبقى إنت سابق ⭐' : 'تشوفوا ملخصه وأسئلته'}</div>` : ''}</div>`; }).join('');
}

/* 📘 الدرس: ملخص + مثال محلول + تدريب (سؤال سؤال مع شرح الإجابة) */
async function pLessonOpen(id) {
  const st = P.mode === 'student';
  let d; try { const r = await sb.rpc(st ? 'student_lesson' : 'parent_lesson', { p_token: P.token, p_lesson: id }); d = r.data; } catch (e) { d = null; }
  if (!d) return showToast('الدرس ده مش متاح دلوقتي', true);
  pLessonShuffle(d);
  window._les = { d, i: -1, score: 0, wrong: [], picked: null, st };
  if (typeof lesStart === 'function') lesStart(d); else pLessonRender();
}
// الاختيارات بتتلخبط كل مرة علشان الطالب ما يحفظش مكان الإجابة
function pLessonShuffle(d) {
  d.questions = (d.questions || []).map(q => { const o = (q.options || []).map((t, k) => ({ t, ok: k === q.answer }));
    for (let k = o.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [o[k], o[j]] = [o[j], o[k]]; }
    return { ...q, options: o.map(x => x.t), answer: o.findIndex(x => x.ok) }; });
}
function pLessonRender() {
  const L = window._les; if (!L) return; const d = L.d, qs = d.questions || [], dir = d.lang === 'en' ? 'ltr' : 'rtl';
  const lines = String(d.summary || '').split('\n').map(x => x.trim()).filter(Boolean);
  let body;
  if (L.i < 0) body = `<div dir="${dir}" class="les-sum">${lines.map(x => x.startsWith('#') ? `<h4>${esc(x.replace(/^#+\s*/, ''))}</h4>` : `<p>${esc(x.replace(/^[-•]\s*/, '• '))}</p>`).join('')}
      ${d.example ? `<div class="les-ex"><b>${d.lang === 'en' ? '✏️ Worked example' : '✏️ مثال محلول'}</b>${String(d.example).split('\n').map(x => `<div>${esc(x)}</div>`).join('')}</div>` : ''}</div>
    ${qs.length ? `<button class="btn btn-brand mt" style="width:100%" onclick="_les.i=0; _les.score=0; _les.wrong=[]; _les.picked=null; pLessonRender()">🎯 ${L.st ? 'يلا نتدرّب' : 'شوفوا أسئلة التدريب'} (${qs.length} أسئلة)</button>` : ''}
    ${d.best != null ? `<div class="sub small mt" style="text-align:center">أحسن نتيجة ليك: ⭐ ${d.best} من ${qs.length}</div>` : ''}`;
  else if (L.i < qs.length) { const q = qs[L.i], pk = L.picked;
    body = `<div class="sub small">سؤال ${L.i + 1} من ${qs.length} · ✅ ${L.score}</div><div class="les-bar"><i style="width:${Math.round(100 * L.i / qs.length)}%"></i></div>
      <div dir="${dir}" class="les-q">${esc(q.q)}</div>
      <div dir="${dir}" class="les-opts">${(q.options || []).map((o, k) => `<button class="les-opt ${pk == null ? '' : k === q.answer ? 'ok' : k === pk ? 'bad' : 'dim'}" ${pk == null ? `onclick="pLessonPick(${k})"` : 'disabled'}>${esc(o)}</button>`).join('')}</div>
      ${pk != null ? `<div dir="${dir}" class="les-why ${pk === q.answer ? 'ok' : 'bad'}"><b>${pk === q.answer ? (d.lang === 'en' ? '✅ Correct!' : '✅ صح!') : (d.lang === 'en' ? '❌ Not quite' : '❌ مش دي')}</b> ${esc(q.why || '')}</div>
        <button class="btn btn-brand mt" style="width:100%" onclick="_les.i++; _les.picked=null; pLessonRender()">${L.i + 1 < qs.length ? 'السؤال اللي بعده ⬅️' : 'النتيجة 🏁'}</button>
        ${L.st ? `<button class="btn btn-ghost sm mt" onclick="pLessonFlag()">⚠️ في غلط في السؤال ده؟</button>` : ''}` : ''}`; }
  else { const pct = Math.round(100 * L.score / qs.length);
    if (L.st && !L.saved) { L.saved = true; sb.rpc('student_lesson_attempt', { p_token: P.token, p_lesson: d.id, p_score: L.score, p_total: qs.length, p_wrong: L.wrong }).then(() => { if (typeof studentRefresh === 'function') setTimeout(studentRefresh, 400); }, () => null); }
    body = `<div class="les-end"><div style="font-size:56px">${pct >= 80 ? '🏆' : pct >= 50 ? '👏' : '💪'}</div><h3>${L.score} من ${qs.length}</h3>
      <p>${pct >= 80 ? 'ممتاز! إنت فاهم الدرس ده كويس 🌟' : pct >= 50 ? 'كويس! راجع الملخص تاني وجرّب كمان مرة' : 'ولا يهمك — اقرا الملخص بهدوء وجرّب تاني، كل مرة هتبقى أحسن'}</p>
      <button class="btn btn-brand" onclick="_les.i=0; _les.score=0; _les.wrong=[]; _les.picked=null; _les.saved=false; pLessonRender()">🔁 جرّب تاني</button>
      <button class="btn btn-ghost" onclick="_les.i=-1; pLessonRender()">📘 الملخص</button></div>`; }
  openModal(`📘 \u2068${d.title}\u2069`, body);
}
function pLessonPick(k) { const L = window._les, q = L.d.questions[L.i]; L.picked = k; if (k === q.answer) L.score++; else L.wrong.push(L.i); pLessonRender(); }
async function pLessonFlag() {
  const L = window._les; const note = prompt('إيه الغلط اللي لاحظته؟ (اختياري)') ; if (note === null) return;
  try { await sb.rpc('student_lesson_flag', { p_token: P.token, p_lesson: L.d.id, p_q: L.i, p_note: note || '' }); showToast('شكراً! هنراجع السؤال ده 🙏'); } catch (e) { showToast('ماتبعتش — جرّب تاني', true); }
}

/* ---------- الحساب ---------- */
function pMoneyTab() {
  const d = P.data, f = d.finance, fam = d.family, cur = fam.currency; if (!f) return '';
  const bal = pBalance(), pkg = pPkg();
  const tx = f.transactions || [], done = (d.past || []).filter(s => s.status === 'done');
  const winK = pMonthKey(f.window_start);
  const sign = t => t.type === 'refund' ? -1 : 1;
  const paidIn = tx.filter(t => pMonthKey(t.at) >= winK).reduce((a, t) => a + sign(t) * Number(t.amount), 0);
  const consIn = done.reduce((a, s) => a + (Number(s.charge) || 0), 0);
  let run = bal - paidIn + consIn; // الرصيد في بداية الفترة
  const months = []; const now = new Date();
  for (let i = 5; i >= 0; i--) { const k = pMonthKey(new Date(now.getFullYear(), now.getMonth() - i, 15).toISOString()); months.push(k); }
  const rows = months.map(k => {
    const ss = done.filter(s => pMonthKey(s.scheduled_at) === k), tt = tx.filter(t => pMonthKey(t.at) === k);
    const charge = ss.reduce((a, s) => a + (Number(s.charge) || 0), 0), paid = tt.filter(t => t.type !== 'discount').reduce((a, t) => a + sign(t) * Number(t.amount), 0), disc = tt.filter(t => t.type === 'discount').reduce((a, t) => a + Number(t.amount), 0);
    run = run + paid + disc - charge;
    return { k, mins: ss.filter(s => Number(s.charge) > 0).reduce((a, s) => a + (Number(s.minutes) || 0), 0), charge, paid, disc, end: run, n: ss.length };
  }).filter(r => r.n || r.paid || r.disc).reverse();
  const CYC = { monthly: 'تُحسب الحصص المنفذة في نهاية كل شهر.', weekly: 'تُحسب الحصص المنفذة كل أسبوع.', prepaid: 'نظام الباقة المدفوعة مقدماً — يُخصم من الرصيد بعد كل حصة.' };
  return `<div class="card item p-balance ${bal < 0 ? 'p-owe' : ''}">
      <div class="sub small">${bal < -0.009 ? 'المبلغ المستحق حالياً' : 'رصيدكم الحالي'}</div>
      <div class="p-big ${bal < -0.009 ? 'neg' : 'pos'}">${pMoney(bal, cur)}</div>
      <div class="sub small">${esc(CYC[fam.billing_cycle] || CYC.monthly)} يشمل كل الحصص المنفذة حتى اليوم.</div>
      ${pkg ? `<div class="p-bar mt"><span style="width:${pkg.pct}%"></span></div><div class="small mt">استُخدم <b>${fmt(pkg.used, 2)}</b> من <b>${fmt(pkg.size)}</b> حصة · المتبقي <b>${fmt(pkg.left, 2)}</b>${pkg.left <= 2 ? ' — <span class="warn-txt">الباقة قاربت على الانتهاء</span>' : ''}</div>` : ''}
    </div>
    ${pPayMethodsHtml()}
    <div class="card item p-receipt"><div class="item-head"><div><div class="item-title">🧾 حوّلتم مبلغ؟</div>
      <div class="sub small">ارفعوا صورة إيصال التحويل هنا، والإشراف هيأكّده ويضيفه لحسابكم.</div></div>
      <button class="btn btn-brand sm" onclick="parentReceiptForm()">رفع إيصال</button></div>
      ${(P.claims || []).length ? `<div class="mt">${P.claims.slice(0, 4).map(c => `<div class="small p-claim">${c.status === 'pending' ? '⏳ قيد المراجعة' : c.status === 'confirmed' ? '✅ تم التأكيد' : '⚠️ لم يُعتمد — تواصلوا مع الإشراف'} · ${esc(pDate(c.created_at, { day: 'numeric', month: 'short' }))}${c.amount ? ' · ' + pMoney(c.amount, c.currency || cur) : ''}</div>`).join('')}</div>` : ''}
    </div>
    <div class="section-title"><h2>📊 كشف الحساب الشهري</h2></div>
    <div class="list">${rows.length ? rows.map(r => `<div class="card item">
      <div class="item-head"><div><div class="item-title">${esc(pMonthLbl(r.k))}</div>
        <div class="sub small">${pUnits(r.mins)} · قيمة الحصص ${pMoney(r.charge, cur)}${r.paid ? ` · المدفوع ${pMoney(r.paid, cur)}` : ''}${r.disc ? ` · خصم ${pMoney(r.disc, cur)} 🎁` : ''}</div></div>
        <button class="btn btn-ghost sm" onclick="parentMonthDetail('${r.k}')">التفاصيل</button></div>
      <div class="small mt">الرصيد في نهاية الشهر: <b class="${r.end < -0.009 ? 'neg' : 'pos'}">${r.end < -0.009 ? 'مستحق ' : 'لكم '}${pMoney(r.end, cur)}</b></div></div>`).join('') : '<div class="card empty">لا توجد حركات في آخر 6 أشهر</div>'}</div>
    <div class="section-title"><h2>💵 المدفوعات</h2></div>
    <div class="list">${tx.length ? tx.slice(0, 30).map(t => `<div class="card item"><div class="item-head"><div>
        <div class="item-title">${t.type === 'discount' ? '🎁 خصم' : t.type === 'refund' ? '↩️ استرداد' : '✓ دفعة'} — ${pMoney(t.amount, t.currency || cur)}</div>
        <div class="sub small">${esc(pDate(t.at, { day: 'numeric', month: 'long', year: 'numeric' }))}${t.method && t.type !== 'discount' ? ' · ' + esc(t.method) : ''}</div></div></div></div>`).join('') : '<div class="card empty">لا توجد مدفوعات مسجلة</div>'}</div>
    <p class="sub small mt">إذا لاحظتم أي اختلاف في الحساب، أرسلوا <a href="#" onclick="parentRequestForm({cat:'billing'}); return false">استفساراً</a> وسنراجعه معكم.</p>`;
}
/* طرق الدفع: بيانات الحساب مع زرار نسخ لكل قيمة — بدل "لينك الدفع" */
function pPayMethodsHtml() {
  const list = P.payMethods || []; if (!list.length) return '';
  window._pmv = list.flatMap(m => (m.fields || []).map(f => f.value));
  let i = 0;
  return `<div class="card item p-pay"><div class="item-title">💳 طرق الدفع</div>
    <div class="sub small">انسخوا البيانات وحوّلوا من تطبيق البنك أو الصرافة اللي بتتعاملوا معاها، وبعد التحويل ارفعوا الإيصال من تحت.</div>
    ${list.map(m => `<details class="p-pm mt" ${list.length === 1 ? 'open' : ''}><summary><b>${esc(m.icon || '💳')} ${esc(m.title)}</b></summary>
      ${(m.fields || []).map(f => { const k = i++; return `<div class="p-pm-row"><span class="sub small">${esc(f.label)}</span><b dir="ltr">${esc(f.value)}</b>
        <button class="btn btn-ghost sm" onclick="copyText(window._pmv[${k}], 'اتنسخ ✓')">نسخ</button></div>`; }).join('')}
      ${m.note ? `<div class="sub small mt">ℹ️ ${esc(m.note)}</div>` : ''}</details>`).join('')}
  </div>`;
}
function parentReceiptForm() {
  const cur = P.data.family.currency, bal = pBalance();
  openModal('🧾 رفع إيصال تحويل', `<div class="form">
    <div class="field"><label>صورة الإيصال *</label><input id="pr-file" type="file" accept="image/*,application/pdf" class="input"></div>
    <div class="field"><label>المبلغ المحوَّل (${esc(P_CUR[cur] || cur)})</label><input id="pr-amt" type="number" inputmode="decimal" class="input" value="${bal < -0.009 ? Math.round(-bal * 100) / 100 : ''}"></div>
    <div class="field"><label>ملاحظة (اختياري)</label><input id="pr-note" class="input" placeholder="مثال: حساب شهر نوفمبر"></div>
    <div id="pr-err" class="warn-txt small"></div>
    <button id="pr-go" class="btn btn-brand block mt" onclick="parentSendReceipt()">إرسال</button></div>`);
}
async function parentSendReceipt() {
  const f = document.getElementById('pr-file').files[0], err = document.getElementById('pr-err'), btn = document.getElementById('pr-go');
  if (!f) { err.textContent = 'اختاروا صورة الإيصال'; return; }
  if (f.size > 10 * 1048576) { err.textContent = 'الصورة أكبر من 10 ميجا'; return; }
  const fd = new FormData();
  fd.append('token', P.token); fd.append('file', f); fd.append('currency', P.data.family.currency);
  fd.append('amount', document.getElementById('pr-amt').value || ''); fd.append('note', document.getElementById('pr-note').value || '');
  btn.disabled = true; btn.textContent = 'جاري الرفع…'; err.textContent = '';
  try {
    const r = await fetch(`${SUPABASE_URL}/functions/v1/parent-receipt`, { method: 'POST', headers: { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + SUPABASE_ANON_KEY }, body: fd });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error(j.error || 'تعذر الرفع');
    closeModal(); showToast('وصل الإيصال ✓ — هنأكّده ونبلغكم'); parentRefresh();
  } catch (e) { err.textContent = e.message || String(e); btn.disabled = false; btn.textContent = 'إرسال'; }
}
function parentMonthDetail(k) {
  const d = P.data, cur = d.family.currency;
  const ss = (d.past || []).filter(s => pMonthKey(s.scheduled_at) === k).slice().reverse();
  const byKid = {}; ss.filter(s => s.status === 'done').forEach(s => { const x = byKid[s.student_name] ||= { mins: 0, amt: 0 }; if (Number(s.charge) > 0) x.mins += Number(s.minutes) || 0; x.amt += Number(s.charge) || 0; });
  openModal(`حصص ${pMonthLbl(k)}`, `
    <div class="list">${Object.entries(byKid).map(([n, x]) => `<div class="card item"><b>${esc(n)}</b>: ${pUnits(x.mins)} = ${pMoney(x.amt, cur)}</div>`).join('')}</div>
    <table class="rep-table mt"><thead><tr><th>التاريخ</th><th>الطالب</th><th>المادة</th><th>المدة</th><th>القيمة</th></tr></thead><tbody>
    ${ss.map(s => `<tr${s.status !== 'done' ? ' class="sub"' : ''}><td>${esc(pDate(s.scheduled_at, { day: 'numeric', month: 'numeric' }))}</td><td>${esc(s.student_name)}</td><td>${esc(s.subject || '')}</td>
      <td>${s.status === 'done' ? pDur(s.minutes) : 'ملغاة'}</td><td>${s.status !== 'done' ? '—' : Number(s.charge) > 0 ? fmt(s.charge, 2) : (s.kind === 'trial' ? 'مجانية' : '—')}</td></tr>`).join('')}
    </tbody></table><p class="sub small mt">القيم بـ${P_CUR[cur] || cur}. الحصة = ساعة، ونصف الساعة = نصف حصة.</p>`);
}

/* ---------- الطلبات ---------- */
function pRequests() {
  const rs = P.data.requests || [];
  return `<div class="card item"><div class="item-head"><div><b>✉️ أرسلوا طلباً للإشراف</b><div class="sub small">تأجيل حصة، رسالة أو مواد للمعلم/ة، سؤال عن المستوى أو الحساب.</div></div>
    <button class="btn btn-brand sm" onclick="parentRequestForm({})">+ طلب جديد</button></div></div>
    <div class="section-title"><h2>طلباتكم</h2></div>
    <div class="list">${rs.length ? rs.map(r => `<div class="card item"><div class="item-head"><div>
        <div class="item-title">${esc(P_DB_LBL[r.category] || '💬 طلب')}${r.student_name ? ' · ' + esc(r.student_name) : ''}</div>
        <div class="sub small">${esc(pDate(r.at, { day: 'numeric', month: 'long' }))} · ${esc(fmtTime(r.at, P.tz))}</div></div>
        <span class="badge ${r.status === 'done' ? 'b-done' : 'b-pending'}">${r.status === 'done' ? 'تم ✓' : 'قيد المتابعة'}</span></div>
      <div class="small mt" style="white-space:pre-wrap">${esc(r.text)}</div></div>`).join('') : '<div class="card empty">لا توجد طلبات سابقة</div>'}</div>`;
}
function parentRequestForm(o = {}) {
  const d = P.data, kids = d.kids || [], ses = o.session ? (d.upcoming || []).find(s => s.id === o.session) : null;
  const kid = ses?.student_id || (P.kid !== 'all' ? P.kid : kids.length === 1 ? kids[0]?.id : '');
  const upOpts = k => pUpcoming().filter(s => s.student_id === k).slice(0, 25).map(s => `<option value="${s.id}" ${ses && s.id === ses.id ? 'selected' : ''}>${esc(pDayLabel(s.scheduled_at))} ${esc(fmtTime(s.scheduled_at, P.tz))} — ${esc(s.subject || '')}</option>`).join('');
  const pastOpts = k => (d.past || []).filter(s => s.student_id === k && s.status === 'done' && Date.now() - new Date(s.scheduled_at) < 60 * 864e5).slice(0, 25)
    .map(s => `<option value="${s.id}">${esc(pDayLabel(s.scheduled_at))} — ${esc(s.subject || '')} مع ${esc(s.tutor_name || '')}</option>`).join('');
  window._pUpOpts = upOpts; window._pPastOpts = pastOpts;
  window._prSync = () => { const c = document.getElementById('pr-cat').value, k = document.getElementById('pr-kid').value;
    document.getElementById('pr-sesswrap').classList.toggle('hidden', !['postpone', 'cancel'].includes(c));
    document.getElementById('pr-pastwrap').classList.toggle('hidden', c !== 'thanks');
    document.getElementById('pr-sess').innerHTML = '<option value="">— بدون تحديد —</option>' + (k ? upOpts(k) : '');
    document.getElementById('pr-past').innerHTML = k ? (pastOpts(k) || '<option value="">لا توجد حصص في آخر شهرين</option>') : '<option value="">اختاروا الطالب أولاً</option>';
    document.getElementById('pr-text').placeholder = c === 'thanks' ? 'اكتبوا كلمتكم للمعلم/ة 🌷' : c === 'postpone' ? 'مثال: نرجو تأجيل الحصة إلى يوم الأحد بعد العصر' : c === 'material' ? 'اكتبوا الرسالة، ويمكنكم إضافة رابط لملف (Google Drive مثلاً)' : 'اكتبوا طلبكم هنا'; };
  openModal('طلب جديد للإشراف', `
    <div class="field"><label>نوع الطلب</label><select id="pr-cat" class="input" onchange="_prSync()">
      ${Object.entries(P_CAT).filter(([k]) => k !== 'billing' || pShowFin()).map(([k, l]) => `<option value="${k}" ${(o.cat || 'postpone') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    ${kids.length > 1 ? `<div class="field"><label>الطالب *</label><select id="pr-kid" class="input" onchange="_prSync()">${kid ? '' : '<option value="">— اختاروا الطالب —</option>'}${kids.map(k => `<option value="${k.id}" ${k.id === kid ? 'selected' : ''}>${esc(k.name)}</option>`).join('')}</select></div>` : `<input type="hidden" id="pr-kid" value="${kid || ''}">`}
    <div class="field hidden" id="pr-sesswrap"><label>الحصة</label><select id="pr-sess" class="input"></select></div>
    <div class="field hidden" id="pr-pastwrap"><label>أنهي حصة؟ *</label><select id="pr-past" class="input"></select><div class="sub small mt">🔒 الكلمة توصل للمعلم/ة عن طريق الإشراف — بدون أرقام أو حسابات.</div></div>
    <div class="field"><label>التفاصيل</label><textarea id="pr-text" class="input" rows="4"></textarea></div>
    <div class="modal-foot"><button class="btn btn-brand" id="pr-send" onclick="parentSendRequest()">إرسال</button><button class="btn btn-ghost" onclick="closeModal()">إلغاء</button></div>`);
  window._prSync();
  if (ses) document.getElementById('pr-sess').value = ses.id;
}
async function parentSendRequest() {
  const cat = document.getElementById('pr-cat').value, text = document.getElementById('pr-text').value.trim(), kid = document.getElementById('pr-kid').value;
  if ((P.data.kids || []).length > 1 && !kid) return showToast('اختاروا الطالب', true);
  if (cat === 'thanks') {
    const sid = document.getElementById('pr-past').value; if (!sid) return showToast('اختاروا الحصة', true);
    document.getElementById('pt-msg')?.remove();
    const b = document.getElementById('pr-send'); b.disabled = true;
    try { const { error } = await sb.rpc('parent_thank', { p_token: P.token, p_session: sid, p_message: text || null }); if (error) throw error;
      (P.thanked ||= new Set()).add(sid); if (text) (P.thankMsg ||= new Set()).add(sid);
      closeModal(); parentRender(); showToast(text ? 'وصل شكركم وكلمتكم للمعلم/ة 💐' : 'وصل شكركم 💐');
    } catch (e) { b.disabled = false; showToast(/خصوصية|أرقام/.test(e.message || '') ? e.message : 'حصلت مشكلة، جرّبوا تاني', true); }
    return;
  }
  if (!text) return showToast('اكتبوا تفاصيل الطلب', true);
  const sess = ['postpone', 'cancel'].includes(cat) ? document.getElementById('pr-sess').value || null : null;
  const prefix = { postpone: '[طلب تأجيل / تغيير موعد]', cancel: '[طلب إلغاء حصة]', billing: '[استفسار عن الحساب]' }[cat];
  const b = document.getElementById('pr-send'); b.disabled = true;
  try {
    const { data, error } = await sb.rpc('parent_request', { p_token: P.token, p_student: kid || null, p_session: sess, p_category: P_CAT_DB[cat], p_text: (prefix ? prefix + '\n' : '') + text });
    if (error) throw error; if (!data) throw new Error('تعذر الإرسال');
    sb.functions.invoke('parent-notify', { body: { token: P.token, id: data } }).catch(() => {});
    closeModal(); showToast('تم إرسال طلبكم ✓ — سيتواصل معكم الإشراف');
    P.tab = 'req'; await parentRefresh();
  } catch (e) { b.disabled = false; showToast(e.message || String(e), true); }
}

async function parentAck(sid, via = 'portal', silent = false) {
  try {
    const { data, error } = await sb.rpc('parent_ack', { p_token: P.token, p_session: sid, p_via: via });
    if (error) throw error;
    const s = (P.data?.upcoming || []).find(x => x.id === sid); if (s && data) s.acked = true;
    if (!silent) showToast('تم ✓ — شكراً لكم');
    parentRender();
  } catch (e) { if (!silent) showToast('تعذر التأكيد: ' + (e.message || e), true); }
}

// ⏰ رنّة الحصة جوه البوابة: ولي الأمر لو ما أكّدش — والطالب لحد ما يدوس «داخلين» بنفسه
function pRingItems() {
  const st = P.mode === 'student';
  return pUpcoming().filter(s => s.status === 'scheduled' || !s.status).map(s => ({
    id: s.id, at: s.scheduled_at, acked: st ? false : !!s.acked,
    title: `${st ? 'حصتك' : 'حصة ' + (s.student_name || '')}${s.subject ? ' — ' + s.subject : ''}`,
    sub: `مع ${s.tutor_name || 'المعلم/ة'} · ${fmtTime(s.scheduled_at, P.tz)}`,
    link: s.meeting_link ? linkHref(s.meeting_link) : null,
    ackLabel: st ? '✅ داخل الحصة' : '✅ داخلين',
  }));
}
async function pRingAck(id, join) {
  if (P.mode === 'student') { await studentJoin(id); return; }
  await parentAck(id, join ? 'join' : 'ring', true);
}

async function parentAlertsPanel() {
  const on = await parentAlertIcon();
  let body;
  if (isIOS && !isStandalone()) body = `<p><b>على الآيفون تعمل التنبيهات فقط بعد إضافة البوابة إلى الشاشة الرئيسية:</b></p>
    <ol class="steps"><li>افتحوا هذا الرابط في <b>Safari</b>.</li><li>اضغطوا زر المشاركة <b>⬆︎</b> في الأسفل.</li><li>اختاروا <b>"إضافة إلى الشاشة الرئيسية"</b>.</li><li>افتحوا البوابة من الأيقونة الجديدة، ثم اضغطوا 🔕 في الأعلى وفعّلوا التنبيهات.</li></ol>`;
  else if (!pushSupported()) body = '<p>هذا المتصفح لا يدعم التنبيهات. استخدموا Chrome على أندرويد، أو Safari على الآيفون بعد الإضافة إلى الشاشة الرئيسية.</p>';
  else if (Notification.permission === 'denied') body = '<p class="neg">التنبيهات مقفلة من إعدادات الجوال. فعّلوها لهذا الموقع من الإعدادات ثم حدّثوا الصفحة.</p>';
  else if (on) body = `<p class="pos"><b>✓ التنبيهات تعمل على هذا الجوال.</b></p>
    <p class="sub">سيصلكم تذكير قبل الحصة بساعة، ثم قبلها بربع ساعة. وإذا لم تضغطوا "✅ تم" سيتكرر التذكير، وفي آخر 5 دقائق كل دقيقة حتى تؤكدوا.</p>
    <div class="modal-foot"><button class="btn btn-ghost" onclick="parentTestPush()">تنبيه تجريبي</button><button class="btn btn-ghost" onclick="parentDisablePush()">إيقاف</button></div>`;
  else body = `<p>فعّلوا التنبيهات ليصلكم <b>تذكير قبل كل حصة</b> حتى والجوال مقفل.</p>
    <div class="modal-foot"><button class="btn btn-brand" id="push-enable" onclick="parentEnablePush()">🔔 تفعيل التنبيهات</button></div>`;
  body += `<div class="card mt" style="padding:10px"><b>⏰ رنّة الحصة</b><div class="sub small">لو البوابة مفتوحة قبل الحصة بـ 5 دقايق ومحدش أكّد، الجوال هيرن بصوت عالي لحد ما تدوسوا «داخلين». ولو مقفولة، التذكير هيتكرر كل دقيقة.</div>
    <button class="btn btn-ghost sm mt" onclick="closeModal(); Ring.test()">🔔 اسمعوا الرنّة (تجربة)</button></div>`;
  openModal('تنبيهات الحصص', body);
}
async function parentEnablePush() {
  if (PORTAL_PREVIEW) return showToast('👁 معاينة — التنبيهات بتتفعل على موبايل الأسرة نفسها');
  const btn = document.getElementById('push-enable'); if (btn) btn.disabled = true;
  try {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') { showToast('يجب السماح بالتنبيهات', true); return parentAlertsPanel(); }
    const reg = swReg || await registerSW(); await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToUint8(VAPID_PUBLIC) });
    const j = sub.toJSON();
    const { data, error } = await sb.rpc('parent_push_save', { p_token: P.token, p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_ua: navigator.userAgent });
    if (error) throw error; if (!data) throw new Error('الرابط لا يعمل');
    showToast('تم تفعيل التنبيهات ✓');
    await parentTestPush(true);
  } catch (e) { showToast('تعذر التفعيل: ' + (e.message || e), true); }
  finally { await parentAlertIcon(); parentRender(); parentAlertsPanel(); }
}
async function parentDisablePush() {
  if (PORTAL_PREVIEW) return showToast('👁 معاينة — التنبيهات بتتفعل على موبايل الأسرة نفسها');
  try { const sub = await currentPushSub(); if (sub) { await sb.rpc('parent_push_remove', { p_token: P.token, p_endpoint: sub.endpoint }); await sub.unsubscribe(); } showToast('تم الإيقاف'); }
  catch (e) { showToast(e.message || String(e), true); }
  await parentAlertIcon(); parentRender(); parentAlertsPanel();
}
async function parentTestPush(quiet) {
  if (PORTAL_PREVIEW) return showToast('👁 معاينة — التنبيهات بتتفعل على موبايل الأسرة نفسها');
  try { const { data, error } = await sb.functions.invoke('session-alerts', { body: { action: 'parent_test', token: P.token } }); if (error) throw error;
    if (!quiet || !data.sent) showToast(data.sent ? 'تم إرسال تنبيه تجريبي ✓' : 'لا يوجد جوال مفعّل', !data.sent); } catch (e) { showToast('فشل: ' + (e.message || e), true); }
}
function parentExit() {
  if (!confirm('الخروج من البوابة على هذا الجهاز؟')) return;
  try { localStorage.removeItem(P.mode === 'student' ? 'ostaz_student_token' : 'ostaz_parent_token'); } catch (e) {}
  location.href = location.pathname;
}

/* ============================================================
   🏆 الإنجازات: مستوى ونقاط، سلسلة حضور، نجوم الواجب، شارات، وشهادة شهرية
   كل طالب بينافس نفسه بس — مفيش ترتيب بين الطلبة، ومحدش بيشوف غير ولاده.
   ============================================================ */
const P_LEVEL = { excellent: 'ممتاز 🌟', good: 'جيد 👍', average: 'متوسط', needs: 'يحتاج متابعة' };
const P_HW = { done: '✅ أنجز الواجب السابق', partial: '🟡 أنجز جزءاً من الواجب', not: '❌ لم يُنجز الواجب السابق' };
const G_LEVELS = [[0, 'مبتدئ', '🌱'], [100, 'مجتهد', '📘'], [300, 'متميز', '⭐'], [600, 'نجم', '🌟'], [1000, 'بطل', '🏆'], [1600, 'أسطورة', '👑'], [2500, 'عبقري', '💎']];
// 🎯 إحصائيات التمارين للطالب ده: pq = إجابات صح، ps = تمارين خلّصها
function pPracStats(kidId) {
  let pq = 0, ps = 0;
  if (P.mode === 'student') (P.practice || []).forEach(x => { const a = x.answers || []; pq += a.filter(y => y.correct).length; if (a.length && a.length >= (x.questions || []).length) ps++; });
  else (P.pprac || []).filter(x => x.student_id === kidId).forEach(x => { pq += x.score || 0; if (x.done && x.done >= x.total) ps++; });
  const hs = P.mode === 'student' ? (P.hw || []).filter(x => ['submitted', 'ok', 'redo'].includes(x.status)).length : (P.phw || []).filter(x => x.student_id === kidId && x.status !== 'open').length;
  return { pq, ps, hs };
}
const G_BADGES = [
  { id: 'h1', icon: '📬', name: 'أول واجب أونلاين', desc: 'رفع حل الواجب من البوابة', test: g => g.hs >= 1 },
  { id: 'h10', icon: '📚', name: 'ملتزم', desc: 'رفع 10 واجبات', test: g => g.hs >= 10, prog: g => [g.hs, 10] },
  { id: 'q1', icon: '🧠', name: 'أول تمرين', desc: 'خلّص أول تمرين بعد الحصة', test: g => g.ps >= 1 },
  { id: 'q30', icon: '🎯', name: 'قنّاص', desc: '30 إجابة صح في التمارين', test: g => g.pq >= 30, prog: g => [g.pq, 30] },
  { id: 's1', icon: '🌱', name: 'أول خطوة', desc: 'أول حصة مع الأكاديمية', test: g => g.units >= 0.5 },
  { id: 's10', icon: '🔟', name: '10 حصص', desc: 'أكمل 10 حصص', test: g => g.units >= 10, prog: g => [g.units, 10] },
  { id: 's25', icon: '🥉', name: '25 حصة', desc: 'أكمل 25 حصة', test: g => g.units >= 25, prog: g => [g.units, 25] },
  { id: 's50', icon: '🥈', name: '50 حصة', desc: 'أكمل 50 حصة', test: g => g.units >= 50, prog: g => [g.units, 50] },
  { id: 's100', icon: '🥇', name: '100 حصة', desc: 'أكمل 100 حصة', test: g => g.units >= 100, prog: g => [g.units, 100] },
  { id: 's200', icon: '💎', name: '200 حصة', desc: 'أكمل 200 حصة', test: g => g.units >= 200, prog: g => [g.units, 200] },
  { id: 'k5', icon: '🔥', name: 'التزام', desc: '5 حصص متتالية بدون غياب', test: g => g.streak >= 5, prog: g => [g.streak, 5] },
  { id: 'k10', icon: '⚡', name: 'بلا توقف', desc: '10 حصص متتالية بدون غياب', test: g => g.streak >= 10, prog: g => [g.streak, 10] },
  { id: 'k25', icon: '🚀', name: 'صاروخ', desc: '25 حصة متتالية بدون غياب', test: g => g.streak >= 25, prog: g => [g.streak, 25] },
  { id: 'h5', icon: '✏️', name: 'بطل الواجبات', desc: 'أنجز 5 واجبات', test: g => g.stars >= 5, prog: g => [g.stars, 5] },
  { id: 'h20', icon: '📒', name: 'الواجب دائماً جاهز', desc: 'أنجز 20 واجباً', test: g => g.stars >= 20, prog: g => [g.stars, 20] },
  { id: 'm1', icon: '📅', name: 'شهر ذهبي', desc: 'شهر كامل (6 حصص أو أكثر) بدون أي غياب', test: g => g.goldMonths >= 1 },
  { id: 'sub', icon: '🎯', name: 'تركيز', desc: '15 حصة في مادة واحدة', test: g => g.topSubj >= 15, prog: g => [g.topSubj, 15] },
];
function pGame(kidId, until) {
  const H = (P.data.history || []).filter(h => h[1] === kidId && (!until || h[0] < until));
  const g = { units: 0, n: 0, streak: 0, best: 0, stars: 0, xp: 0, subj: {}, months: {}, goldMonths: 0, topSubj: 0, earned: {}, ...pPracStats(kidId) };
  g.xp += g.pq * 2 + g.hs * 3; // 🎯 كل إجابة صح في تمرين = 2 نقطة · 📸 كل واجب اترفع = 3
  if (!until && typeof lActXp === 'function') g.xp += lActXp(kidId); // 🔁 مراجعة · 🎮 ألعاب · 📋 مهام · 🎁 صندوق · 🏅 تحدي الشهر
  const curK = pMonthKey(new Date().toISOString());
  for (const [at, , subj, min, att, hw] of H) {
    const u = (Number(min) || 60) / 60, mk = pMonthKey(at), m = g.months[mk] ||= { units: 0, n: 0, abs: 0, stars: 0 };
    if (att === false) { g.streak = 0; m.abs++; m.n++; continue; }
    g.units += u; g.n++; g.streak++; g.best = Math.max(g.best, g.streak); m.units += u; m.n++;
    g.subj[subj || 'حصة'] = (g.subj[subj || 'حصة'] || 0) + u;
    const st = hw === 'done' ? 1 : hw === 'partial' ? 0.5 : 0; g.stars += st; m.stars += st;
    g.xp += Math.round(u * 10) + st * 5;
    g.topSubj = Math.max(...Object.values(g.subj));
    g.goldMonths = Object.entries(g.months).filter(([k, x]) => k < curK && x.n >= 6 && !x.abs).length;
    for (const b of G_BADGES) if (!g.earned[b.id] && b.test(g)) { g.earned[b.id] = at; g.xp += 20; }
  }
  g.units = Math.round(g.units * 100) / 100;
  let li = 0; G_LEVELS.forEach((L, i) => { if (g.xp >= L[0]) li = i; });
  g.level = { i: li, name: G_LEVELS[li][1], icon: G_LEVELS[li][2], from: G_LEVELS[li][0], to: G_LEVELS[li + 1]?.[0] || null };
  return g;
}
function pGameCard(k, compact) {
  const g = pGame(k.id); if (!g.n && !Object.keys(g.months).length) return '';
  const L = g.level, pct = L.to ? Math.min(100, Math.round((g.xp - L.from) / (L.to - L.from) * 100)) : 100;
  const earned = G_BADGES.filter(b => g.earned[b.id]), next = G_BADGES.filter(b => !g.earned[b.id] && b.prog).map(b => ({ b, p: b.prog(g) })).sort((a, b) => b.p[0] / b.p[1] - a.p[0] / a.p[1]).slice(0, 2);
  if (compact) return `<div class="g-mini" onclick="parentTab('kids')"><span class="g-lv">${L.icon} ${esc(L.name)}</span> <b>${esc(k.name)}</b>${g.streak >= 2 ? ` <span class="g-fire">🔥 ${g.streak}</span>` : ''}${g.stars ? ` <span>⭐ ${fmt(g.stars, 1)}</span>` : ''} <span class="sub small">· ${earned.length} شارة</span></div>`;
  return `<div class="g-card">
    <div class="g-top"><div class="g-level"><div class="g-lvicon">${L.icon}</div><div><div class="small sub">المستوى ${L.i + 1}</div><b>${esc(L.name)}</b></div></div>
      <div class="g-pills"><span class="g-pill" title="سلسلة الحضور">🔥 ${g.streak}<small>متتالية</small></span><span class="g-pill" title="نجوم الواجب">⭐ ${fmt(g.stars, 1)}<small>واجب</small></span><span class="g-pill">🏅 ${earned.length}<small>شارة</small></span></div></div>
    <div class="p-bar mt"><span style="width:${pct}%"></span></div>
    <div class="small sub mt">${fmt(g.xp)} نقطة${L.to ? ` · باقي ${fmt(L.to - g.xp)} للوصول إلى «${esc(G_LEVELS[L.i + 1][1])}» ${G_LEVELS[L.i + 1][2]}` : ' · أعلى مستوى 👏'}${g.best > g.streak && g.best >= 5 ? ` · أفضل سلسلة: ${g.best}` : ''}</div>
    ${earned.length ? `<div class="g-badges mt">${earned.map(b => `<div class="g-badge" title="${esc(b.desc)}"><span>${b.icon}</span><small>${esc(b.name)}</small></div>`).join('')}</div>` : ''}
    ${next.length ? `<div class="mt">${next.map(({ b, p }) => `<div class="g-next"><span>${b.icon}</span><div style="flex:1"><div class="small"><b>${esc(b.name)}</b> <span class="sub">— ${esc(b.desc)}</span></div><div class="p-bar thin"><span style="width:${Math.round(Math.min(1, p[0] / p[1]) * 100)}%"></span></div></div><small class="sub">${fmt(Math.floor(Math.min(p[0], p[1])))}/${p[1]}</small></div>`).join('')}</div>` : ''}
    <div class="row-gap mt" style="flex-wrap:wrap">${P.mode !== 'student' && typeof parentMonthReport === 'function' ? `<button class="btn btn-brand sm" onclick="parentMonthReport(${jsq(k.id)})">📊 تقرير الشهر</button>` : ''}<button class="btn ${P.mode !== 'student' ? 'btn-ghost' : 'btn-brand'} sm" onclick="parentCertificate(${jsq(k.id)})">📜 شهادة الشهر</button></div>
  </div>`;
}

/* ✨ مفيش حصص قادمة: نوريهم اللي مستنيهم بدل صفحة فاضية */
function pBackHtml() {
  const samples = Object.values(P.cur || {}).flat().filter(t => t.sample);
  return `<div class="card p-back"><div class="p-back-h">✨ اللي مستني أولادكم مع أستاذ أونلاين</div>
    <div class="p-back-g">
      <div><span>🗺️</span><b>رحلات منهج المدرسة</b><small>كل درس رحلة بشرح بصوت صقّور وأسئلة وتحدي</small></div>
      <div><span>🎯</span><b>تمرين بعد كل حصة</b><small>يحلّه الابن زي اللعبة وتشوفوا نتيجته</small></div>
      <div><span>📝</span><b>تقرير بعد كل حصة</b><small>اتشرح إيه، والواجب، والمستوى</small></div>
      <div><span>⏰</span><b>تذكير ورنّة</b><small>قبل كل حصة علشان محدش يفوّت</small></div>
      <div><span>🏆</span><b>أوسمة وشهادة شهرية</b><small>تشجّع الابن يكمّل</small></div>
      <div><span>💬</span><b>إشراف متابع</b><small>أي طلب بيوصلنا على طول</small></div></div>
    <div class="row-gap mt" style="flex-wrap:wrap;justify-content:center">
      <button class="btn btn-ghost" onclick="${samples.length ? `pLessonOpen(${jsq(samples[0].sample)})` : 'pDemoLesson()'}">🎁 جرّبوا رحلة مجانًا</button>
      <button class="btn btn-brand" onclick="pUnlock(null, null, true)">📅 نحجز حصص من جديد</button></div></div>`;
}
async function pDemoLesson() {
  let d; try { const r = await sb.rpc('parent_demo_lesson', { p_token: P.token }); d = r.data; } catch (e) {}
  if (!d) return showToast('العينة مش متاحة دلوقتي', true);
  pLessonShuffle(d); if (typeof lesStart === 'function') lesStart(d, { subj: 'sci' });
}
// 🔓 طلب نرجّع الحصص / نضيف مادة — بيوصل للإشراف كطلب عادي
function pUnlock(kid, subj, taking) {
  const k = (P.data.kids || []).find(x => x.id === kid), nm = k ? String(k.name).split(' (')[0] : '', sn = subj ? P_SUBJ[subj] || '' : '';
  const txt = subj ? `${taking ? 'نحب نرجّع' : 'نحب نضيف'} حصص ${sn}${nm ? ` لـ ${nm}` : ''} 🌷` : 'نحب نرجّع الحصص من جديد 🌷';
  openModal('🔓 نفتحها لكم', `<p>هنبعت للإشراف الرسالة دي، وهيتواصلوا معاكم يرتّبوا المواعيد والمعلم:</p>
    <textarea id="pu-text" class="input" rows="3">${esc(txt)}</textarea>
    <div class="modal-foot"><button class="btn btn-brand" id="pu-send" onclick="pUnlockSend(${jsq(kid)})">إرسال ✓</button><button class="btn btn-ghost" onclick="closeModal()">مش دلوقتي</button></div>`);
}
async function pUnlockSend(kid) {
  const text = document.getElementById('pu-text').value.trim(); if (!text) return;
  const b = document.getElementById('pu-send'); b.disabled = true;
  try { const { data, error } = await sb.rpc('parent_request', { p_token: P.token, p_student: kid || null, p_session: null, p_category: 'other', p_text: '[🔓 طلب رجوع / إضافة مادة]\n' + text });
    if (error) throw error; if (data) sb.functions.invoke('parent-notify', { body: { token: P.token, id: data } }).catch(() => {});
    closeModal(); showToast('وصل طلبكم 🌷 — الإشراف هيتواصل معاكم قريب');
  } catch (e) { b.disabled = false; showToast('حصلت مشكلة، جرّبوا تاني', true); }
}

/* 📲 لينك صفحة الابن — من صفحة الأسرة، علشان كل ابن ياخد لينكه هو بس */
async function pKidLink(kid) {
  if (!P.kidLinks) { try { const r = await sb.rpc('parent_kid_links', { p_token: P.token }); P.kidLinks = r.data || []; } catch (e) { P.kidLinks = []; } }
  const x = (P.kidLinks || []).find(y => y.id === kid); if (!x) return showToast('مش قادر أجيب اللينك دلوقتي — جرّبوا تاني', true);
  const url = new URL('./', location.href).href + '?s=' + x.token, nm = String(x.name).split(' (')[0];
  const txt = `🎒 صفحة ${nm} في أستاذ أونلاين — حصصه وزرار دخول الحصة ورحلته:\n${url}`;
  openModal(`📲 صفحة ${nm}`, `<p>افتحوا اللينك ده على <b>جهاز ${esc(nm)}</b> اللي بيحضر منه (التابلت أو اللابتوب) — أو ابعتوه له هو بس.</p>
    <div class="msg-preview" dir="ltr" style="word-break:break-all">${esc(url)}</div>
    <div class="row-gap mt" style="flex-wrap:wrap">
      ${navigator.share ? `<button class="btn btn-brand" onclick="navigator.share({text:${jsq(txt)}}).catch(()=>{})">📤 ابعته</button>` : ''}
      <a class="btn btn-brand" href="https://wa.me/?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener">واتساب</a>
      <button class="btn btn-ghost" onclick="copyText(${jsq(url)}, 'اتنسخ ✓')">📋 نسخ</button></div>
    ${x.seen ? `<p class="sub small mt">✅ الصفحة دي اتفتحت قبل كده</p>` : `<p class="sub small mt">لسه محدش فتحها</p>`}`);
}

/* ================= 🎒 بوابة الطالب ================= */
async function enterStudent(token) {
  portalPreviewGuard();
  window._parentMode = true; P.mode = 'student'; P.token = token;
  try { const base = new URL('./', location.href).href; const m = { name: 'أستاذ أونلاين — حصصي', short_name: 'حصصي', start_url: base + '?s=' + token, scope: base, display: 'standalone', dir: 'rtl', lang: 'ar', background_color: '#f4f6f8', theme_color: '#58cc02', icons: [{ src: base + 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: base + 'icon-512.png', sizes: '512x512', type: 'image/png' }] };
    const link = document.querySelector('link[rel="manifest"]'); if (link) link.href = 'data:application/manifest+json;charset=utf-8,' + encodeURIComponent(JSON.stringify(m)); } catch (e) {}
  if (!STUDENT_URL_TOKEN) history.replaceState(null, '', location.pathname + '?s=' + token);
  ['auth', 'pending', 'app', 'tutor'].forEach(v => document.getElementById('view-' + v)?.classList.add('hidden'));
  document.getElementById('view-parent').classList.remove('hidden');
  document.getElementById('parent-tabs')?.classList.add('hidden'); document.getElementById('p-btn-alerts')?.classList.add('hidden');
  document.title = 'أستاذ أونلاين — حصصي';
  document.body.classList.add('kid');
  const acts = document.querySelector('#view-parent .top-actions');
  if (acts && !document.getElementById('s-snd')) { const b = document.createElement('button'); b.id = 's-snd'; b.className = 'btn btn-ghost icon'; b.onclick = () => { sSoundOn(!sSoundOn()); b.textContent = sSoundOn() ? '🔊' : '🔇'; if (sSoundOn()) sChime('tap'); }; b.textContent = sSoundOn() ? '🔊' : '🔇'; acts.prepend(b); }
  if (!window._scount) window._scount = setInterval(sCountTick, 1000);
  await studentRefresh();
  if (!window._ptick) window._ptick = setInterval(() => { if (!document.hidden) parentRender(); }, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && P.token) studentRefresh(); });
}
async function studentRefresh() {
  const el = document.getElementById('parent-content');
  try {
    const { data, error } = await sb.rpc('student_portal', { p_token: P.token }); if (error) throw error;
    if (!data) { try { localStorage.removeItem('ostaz_student_token'); } catch (e) {} el.innerHTML = '<div class="card empty">الرابط ده مبقاش شغال — اطلب من بابا أو ماما رابط جديد 🙏</div>'; return; }
    P.data = data; P.tz = (typeof COUNTRIES !== 'undefined' && COUNTRIES[data.family.country]?.tz) || 'Asia/Dubai';
    try { const pr = await sb.rpc('student_practice', { p_token: P.token }); P.practice = pr.data || []; } catch (e) { P.practice = []; }
    try { const hw = await sb.rpc('student_hw', { p_token: P.token }); P.hw = hw.data || []; } catch (e) { P.hw = []; }
    try { const ac = await sb.rpc('student_activity', { p_token: P.token }); P.act = ac.data || { log: [], ans: [] }; } catch (e) { P.act = { log: [], ans: [] }; }
    try { const cu = await sb.rpc('student_curriculum', { p_token: P.token }); P.scur = cu.data || []; } catch (e) { P.scur = []; }
    try { const ho = await sb.rpc('student_house', { p_token: P.token }); P.house = ho.data || []; } catch (e) { P.house = []; }
    document.getElementById('parent-family').textContent = data.kids[0]?.name || '';
    parentRender();
    sWhoCheck(data.kids[0]?.name);
    if (typeof lClaimQuests === 'function') setTimeout(lClaimQuests, 900);
  } catch (e) { el.innerHTML = `<div class="card empty">تعذر التحميل — اتأكد من الإنترنت وحدّث الصفحة.<br><span class="sub small">${esc(e.message || String(e))}</span></div>`; }
}
/* 🙋 أول مرة الصفحة تتفتح على جهاز: "إنت فلان؟" — علشان محدش يدخل على لينك أخوه بالغلط */
function sWhoCheck(name) {
  if (!name || PORTAL_PREVIEW || document.getElementById('s-who')) return;
  const k = 's_who_' + String(P.token).slice(0, 12); try { if (localStorage.getItem(k)) return; } catch (e) { return; }
  const first = String(name).split(' (')[0].split(' ')[0];
  const ov = document.createElement('div'); ov.id = 's-who'; ov.className = 's-who';
  ov.innerHTML = `<div class="s-who-box"><div style="font-size:54px">👋</div><h2>إنت ${esc(first)}؟</h2>
    <p class="sub">الصفحة دي خاصة بـ <b>${esc(name)}</b> — فيها حصصه ورحلته ونقطه.</p>
    <button class="btn btn-brand" style="width:100%" onclick="try{localStorage.setItem('${k}','1')}catch(e){}; document.getElementById('s-who').remove()">✅ أيوه، أنا ${esc(first)}</button>
    <button class="btn btn-ghost mt" style="width:100%" onclick="sWhoNo(${jsq(first)})">لأ، أنا مش ${esc(first)}</button></div>`;
  document.body.appendChild(ov);
}
function sWhoNo(first) {
  const b = document.querySelector('#s-who .s-who-box');
  b.innerHTML = `<div style="font-size:54px">🙂</div><h2>اللينك ده بتاع ${esc(first)}</h2>
    <p>ارجع لرسالة الأكاديمية ودوس على اللينك اللي <b>جنب اسمك إنت</b>.</p>
    <p class="sub small">ولو ماما أو بابا: صفحة الأسرة فيها زرار «📲 صفحة الابن» لكل ابن — ابعتوا لكل واحد لينكه على جهازه.</p>
    <button class="btn btn-ghost mt" style="width:100%" onclick="location.reload()">↩️ رجوع</button>`;
}
async function studentJoin(id) { try { await sb.rpc('student_join', { p_token: P.token, p_session: id }); } catch (e) {} }
/* أصوات خفيفة (من غير ملفات) — بتشتغل بعد أول لمسة بس، وتتقفل من 🔊 */
function sSoundOn(v) { try { if (v !== undefined) localStorage.setItem('s_snd', v ? '1' : '0'); return localStorage.getItem('s_snd') !== '0'; } catch (e) { return true; } }
function sChime(kind = 'win') {
  if (!sSoundOn()) return;
  try { const A = window._sAC ||= new (window.AudioContext || window.webkitAudioContext)(); if (A.state !== 'running') A.resume();
    const notes = kind === 'tap' ? [880] : kind === 'level' ? [523, 659, 784, 1047, 1319] : [659, 784, 1047];
    notes.forEach((f, i) => { const o = A.createOscillator(), g = A.createGain(), t = A.currentTime + i * 0.11;
      o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      o.connect(g).connect(A.destination); o.start(t); o.stop(t + 0.4); });
  } catch (e) {}
}
const sMascot = (size, mood) => (window.SQ && SQ.mascot) ? SQ.mascot(size, mood) : '<span style="font-size:64px">🦅</span>';
function sGreet(k) {
  const h = +new Date().toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: P.tz }), f = k.gender === 'f';
  const hero = f ? 'يا بطلة' : 'يا بطل';
  return h < 12 ? `صباح الخير ${hero} ☀️` : h < 17 ? `أهلاً ${hero} 👋` : `مساء الخير ${hero} 🌙`;
}
function sCountTick() {
  const el = document.getElementById('s-count'); if (!el) return;
  const t = Number(el.dataset.t), d = Math.max(0, Math.round((t - Date.now()) / 1000));
  if (d <= 15 * 60) { if (!el.dataset.done) { el.dataset.done = '1'; parentRender(); } return; }
  const hh = Math.floor(d / 3600), mm = Math.floor(d % 3600 / 60), ss = d % 60;
  el.textContent = hh ? `${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${mm}:${String(ss).padStart(2, '0')}`;
}
function sWeekGoal(k) { // هدف الأسبوع: حصص الأسبوع ده (اللي اتعملت + الجاية)
  const now = new Date(), day = now.getDay(), start = new Date(now); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - ((day + 1) % 7)); // الأسبوع من السبت
  const end = new Date(start.getTime() + 7 * 864e5);
  const done = (P.data.history || []).filter(h => h[1] === k.id && h[4] !== false && new Date(h[0]) >= start && new Date(h[0]) < end).length;
  const upc = pUpcoming().filter(s => new Date(s.scheduled_at) < end).length;
  return { done, n: done + upc };
}
function sHome() {
  const d = P.data, k = d.kids[0]; if (!k) return '';
  const g = pGame(k.id), up = pUpcoming(), next = up[0], now = Date.now(), f = k.gender === 'f';
  const first = String(k.name).split(' ')[0];
  // ⬆️ مستوى جديد → احتفال (مرة واحدة)
  try { const lk = 's_lvl_' + k.id, raw = localStorage.getItem(lk); localStorage.setItem(lk, String(g.level.i));
    if (raw !== null && Number(raw) < g.level.i) { const nu = sAvOk() ? AV.LIST.filter(a => a.lvl > Number(raw) && a.lvl <= g.level.i).pop() : null;
      setTimeout(() => sCelebrate({ title: '⬆️ وصلت مستوى جديد!', sub: `${g.level.icon} «${g.level.name}» — كمّل كده 💪${nu ? ` — 🎭 واتفتحلك ${nu.kind} جديد: «${nu.name}» — اختاره من جوايزي` : ''}`, kind: 'level', big: nu ? AV.svg(nu.id, 130, { lvl: g.level.i, cls: 'av-live' }) : '' }), 700); } } catch (e) {}
  let mood = 'sq-wave', say = '', hero = '';
  if (next) {
    const t = new Date(next.scheduled_at).getTime(), end = t + (next.duration_minutes || 60) * 60e3, live = now >= t - 15 * 60e3 && now < end, mins = Math.round((t - now) / 60e3);
    const link = next.meeting_link ? linkHref(next.meeting_link) : null, today = pDayKey(next.scheduled_at, P.tz) === pDayKey(new Date().toISOString(), P.tz);
    mood = live ? 'sq-happy' : 'sq-wave';
    say = live ? (now >= t ? 'يلا! الحصة بدأت 🎉 ادخل بسرعة' : 'الحصة هتبدأ دلوقتي! جهّز كشكولك ✏️') : today && mins <= 180 ? `حصة ${esc(next.subject || '')} النهارده! ⏳` : `حصتك الجاية ${esc(pDayLabel(next.scheduled_at))} 📅`;
    hero = `<div class="s-card s-next ${live ? 'live' : ''}">
      <div class="s-next-top"><span class="s-chip">${esc(next.subject || 'حصة')}</span><span class="sub">مع ${esc(next.tutor_name || 'المعلم/ة')}</span></div>
      <div class="s-time">${esc(fmtTime(next.scheduled_at, P.tz))}<small>${esc(pDayLabel(next.scheduled_at))}</small></div>
      ${!live && today && mins < 24 * 60 ? `<div class="s-countwrap">فاضل <b id="s-count" data-t="${t - 15 * 60e3}">—</b> على ما الزرار يشتغل</div>` : ''}
      ${live && link ? `<a class="s-btn s-btn-go" href="${esc(link)}" target="_blank" rel="noopener" onclick="studentJoin(${jsq(next.id)}); sChime('tap')">🎥 ادخل الحصة</a>`
        : `<button class="s-btn" disabled>🎥 ادخل الحصة</button><div class="sub small mt">${link ? 'الزرار بيشتغل قبل الحصة بربع ساعة' : '🔗 لينك الحصة لسه مش متسجل — بابا أو ماما هيبعتوهولك'}</div>`}
    </div>`;
  } else { mood = 'sq-sleep'; say = 'مفيش حصص الأيام الجاية.. استريح شوية 😴'; }
  const L = g.level, pct = L.to ? Math.min(100, Math.round((g.xp - L.from) / (L.to - L.from) * 100)) : 100;
  const earned = G_BADGES.filter(b => g.earned[b.id]), nextB = G_BADGES.filter(b => !g.earned[b.id] && b.prog).map(b => ({ b, p: b.prog(g) })).sort((a, b) => b.p[0] / b.p[1] - a.p[0] / a.p[1])[0];
  const wg = sWeekGoal(k), hw = (d.past || []).find(s => s.report && s.report.homework), rest = up.slice(1, 6);
  const tab = sTabNow(), has = f => typeof window[f] === 'function';
  const page = {
    home: () => `${sAvMeHtml(k, g)}<div class="s-top">
      <div class="s-mascot">${sMascot(112, mood)}${mood === 'sq-sleep' ? '<span class="s-zzz">z<b>z</b><i>z</i></span>' : ''}</div>
      <div class="s-bubble"><div class="s-greet">${esc(sGreet(k))}</div><div>${say}</div></div>
    </div>
    <div class="s-stats">
      ${has('lStreakChip') ? lStreakChip() : `<div class="s-stat fire"><span>🔥</span><b>${g.streak}</b><small>${g.streak === 1 ? 'حصة' : 'ورا بعض'}</small></div>`}
      <div class="s-stat xp" onclick="sTab('prizes')"><span>⚡</span><b>${fmt(g.xp)}</b><small>نقطة</small></div>
      <div class="s-stat badge" onclick="sTab('prizes')"><span>🏅</span><b>${has('lAllBadges') ? lAllBadges(k.id, g).filter(b => b.earned).length : earned.length}</b><small>وسام</small></div>
    </div>
    ${has('lQuestsHtml') ? lQuestsHtml() : ''}
    ${has('hsCardHtml') ? hsCardHtml() : ''}
    ${!pUpcoming().length && has('sBackHtml') ? sBackHtml() : hero}
    ${sPracticeHtml('open')}
    ${sHwHtml(hw, 'todo')}
    ${has('lGoalsHtml') ? lGoalsHtml(k, g) : ''}
    ${sShortcuts()}`,
    study: () => `${sTabHead('📚', 'مذاكرة', 'رحلات دروس منهجك وتمارين حصصك والمراجعة — كله هنا', 'sq-think')}
    ${has('lesStudyHtml') ? lesStudyHtml() : `${pCurHtml(P.scur || [], 's', true)}${has('lPathHtml') ? lPathHtml() : sPracticeHtml('all')}`}
    ${has('lReviewHtml') ? lReviewHtml() : ''}
    ${sHwHtml(hw, 'all')}
    ${(P.practice || []).length || (P.hw || []).length ? '' : `<div class="s-card s-empty">${sMascot(90, 'sq-wave')}<b>لسه مفيش تمارين</b><div class="sub small">بعد كل حصة المعلم بيبعتلك تمرين على اللي اتشرح — هيظهر هنا على طول 🚀</div></div>`}`,
    games: () => `${sTabHead('🎮', 'ألعاب الدرس', 'بتلعب بأسئلة دروسك — كل لعبة مذاكرة سريعة', 'sq-fly')}
    ${has('lGamesHtml') ? lGamesHtml() : ''}`,
    prizes: () => `${sTabHead('🏆', 'جوايزي', 'نقطك ومستواك وأوسمتك وميداليات الشهور', 'sq-cheer')}
    <div class="s-card s-level"><div class="s-lv-head"><span class="s-lv-ic">${L.icon}</span><div><small>المستوى ${L.i + 1}</small><b>${esc(L.name)}</b></div>
      <span class="s-lv-next">${L.to ? `${G_LEVELS[L.i + 1][2]} ${esc(G_LEVELS[L.i + 1][1])}` : '👑 القمة!'}</span></div>
      <div class="s-bar"><span style="width:${pct}%"></span></div>
      <div class="sub small">${L.to ? `باقي ${fmt(L.to - g.xp)} نقطة للمستوى الجاي — كل حصة = 10 نقط، وكل واجب = 5 ⭐` : 'وصلت أعلى مستوى 👏'}</div></div>
    ${sAvCardHtml(k, g)}
    ${has('lChallengeHtml') ? lChallengeHtml() : ''}
    ${wg.n ? `<div class="s-card s-goal"><b>🎯 هدف الأسبوع</b><div class="s-goal-dots">${Array.from({ length: wg.n }, (_, i) => `<span class="${i < wg.done ? 'on' : ''}">${i < wg.done ? '✓' : ''}</span>`).join('')}</div>
      <div class="sub small">${wg.done >= wg.n ? 'خلّصت كل حصص الأسبوع 🎉' : `${wg.done} من ${wg.n} حصص الأسبوع ده`}</div></div>` : ''}
    ${has('lBadgeWallHtml') ? `${lBadgeWallHtml(k, g)}<button class="s-btn s-btn-sm" style="margin:-4px 0 12px" onclick="parentCertificate(${jsq(k.id)}); sChime('tap')">📜 شهادة الشهر</button>` : `${nextB ? `<div class="s-card s-nextb"><span class="s-nb-ic">${nextB.b.icon}</span><div style="flex:1"><b>الوسام الجاي: ${esc(nextB.b.name)}</b><div class="sub small">${esc(nextB.b.desc)}</div></div></div>` : ''}`}
    ${has('lTrophiesHtml') ? lTrophiesHtml() : ''}`,
    trip: () => `${sTabHead('🗺️', 'رحلتي', 'حصصك اللي فاتت واللي جاية', 'sq-wave')}
    ${tab === 'trip' && next ? hero : ''}
    ${rest.length ? `<div class="s-card"><b>📅 الحصص الجاية</b>${rest.map(s => `<div class="s-row"><span class="s-chip">${esc(s.subject || 'حصة')}</span><span>${esc(pDayLabel(s.scheduled_at))}</span><b>${esc(fmtTime(s.scheduled_at, P.tz))}</b></div>`).join('')}</div>` : ''}
    <div class="s-card">${pJourneyHtml(k)}</div>`
  };
  const anim = window._sLastTab !== tab; window._sLastTab = tab;
  setTimeout(sTabsRender, 0); if (has('lBadgeCheck')) setTimeout(lBadgeCheck, 0);
  return `<div class="s-tabpage s-tp-${tab}${anim ? ' s-anim' : ''}">${(page[tab] || page.home)()}</div>`;
}
/* ---------- 🧭 أقسام بوابة الطالب (شريط تحت زي الألعاب) ---------- */
const S_TABS = [['home', '🏠', 'الرئيسية', '#58cc02'], ['study', '📚', 'مذاكرة', '#1cb0f6'], ['games', '🎮', 'ألعاب', '#ce82ff'], ['prizes', '🏆', 'جوايزي', '#ff9600'], ['trip', '🗺️', 'رحلتي', '#ff4b8b']];
function sTabNow() {
  if (!P.stab) { try { P.stab = sessionStorage.getItem('s_tab') || 'home'; } catch (e) { P.stab = 'home'; } }
  if (!S_TABS.some(t => t[0] === P.stab)) P.stab = 'home';
  return P.stab;
}
function sTab(t) {
  if (!S_TABS.some(x => x[0] === t)) return;
  if (P.stab === t) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  P.stab = t; try { sessionStorage.setItem('s_tab', t); } catch (e) {}
  if (typeof lSfx === 'function') lSfx('tap'); else sChime('tap');
  if (typeof lHaptic === 'function') lHaptic(8);
  window.scrollTo(0, 0); parentRender();
}
function sTabCounts() {
  const prac = (P.practice || []).filter(x => !sPracDone(x)).length;
  const hw = (P.hw || []).filter(x => ['none', 'open', 'redo'].includes(x.status) && (!x.next_done || x.status === 'redo')).length;
  let games = false; try { games = typeof lGamesReady === 'function' && lGamesReady(); } catch (e) {}
  return { study: prac + hw, games };
}
function sTabsRender() {
  if (P.mode !== 'student') return;
  let nav = document.getElementById('s-tabs');
  if (!nav) { nav = document.createElement('nav'); nav.id = 's-tabs'; nav.className = 's-tabs'; nav.setAttribute('dir', 'rtl'); document.body.appendChild(nav); }
  const cur = sTabNow(), c = sTabCounts();
  nav.innerHTML = `<div class="s-tabs-in">${S_TABS.map(([id, ic, name, col]) => {
    const dot = id === 'study' && c.study ? `<i class="s-tdot">${c.study}</i>` : id === 'games' && c.games ? '<i class="s-tdot pulse"></i>' : '';
    return `<button class="s-tb ${cur === id ? 'on' : ''}" style="--c:${col}" onclick="sTab('${id}')" aria-label="${name}"><span class="s-tb-ic">${ic}${dot}</span><span class="s-tb-l">${name}</span></button>`; }).join('')}</div>`;
}
/* 🎭 أفاتار الطالب (js/avatars.js): 12 شخصية، 6 مفتوحين من الأول و6 بتتفتح مع المستوى، والإطار بيتغيّر مع المستوى.
   الاختيار بيتحفظ على الجهاز (savatar_<kid>) — في المعاينة مش بيتحفظ */
const sAvOk = () => !!(window.AV && AV.svg);
function sAvGet(k) {
  if (!sAvOk()) return null; let v = (P._av || {})[k.id];
  if (v === undefined) try { v = localStorage.getItem('savatar_' + k.id); } catch (e) { v = null; }
  return AV.LIST.some(a => a.id === v) ? v : null;
}
function sAvSet(k, id) { (P._av ||= {})[k.id] = id; if (!PORTAL_PREVIEW) try { localStorage.setItem('savatar_' + k.id, id); } catch (e) {} }
function sAvMeHtml(k, g) {
  if (!sAvOk()) return '';
  const id = sAvGet(k), f = k.gender === 'f', first = String(k.name || '').split(' ')[0];
  return `<button class="s-me" onclick="sAvPick()" aria-label="${f ? 'اختاري' : 'اختار'} صورتك"><span class="s-me-av">${id ? AV.svg(id, 60, { lvl: g.level.i, cls: 'av-live' }) : '<span class="s-av-add">＋</span>'}</span>
    <span class="s-me-t"><b>${esc(first)}</b><small>${id ? `${g.level.icon} ${esc(g.level.name)} · ${f ? 'غيّري' : 'غيّر'} صورتك` : `${f ? 'اختاري' : 'اختار'} صورتك ✨`}</small></span></button>`;
}
function sAvGridHtml(k, g) {
  const cur = sAvGet(k);
  return `<div class="s-avg">${AV.LIST.map(a => { const open = g.level.i >= a.lvl, L = G_LEVELS[a.lvl];
    return `<button class="s-avc${cur === a.id ? ' on' : ''}${open ? '' : ' lock'}" onclick="sAvChoose(${jsq(a.id)})" aria-label="${a.kind} ${a.name}${open ? '' : ' (مقفول)'}">${AV.svg(a.id, 64)}${open ? '' : '<i class="s-avl">🔒</i>'}<b>${a.name}</b><small>${open ? a.kind : `${L[2]} ${L[1]}`}</small></button>`; }).join('')}</div>`;
}
function sAvCardHtml(k, g) {
  if (!sAvOk()) return '';
  const n = AV.LIST.filter(a => g.level.i >= a.lvl).length;
  return `<div class="s-card s-avcard"><div class="l-card-h"><b>🎭 صورتي</b><span class="sub small">${n} من ${AV.LIST.length} مفتوحين</span></div>${sAvGridHtml(k, g)}
    <div class="sub small mt">كل مستوى جديد بيفتحلك شخصية جديدة، وإطار صورتك بيتغيّر معاه 👑</div></div>`;
}
function sAvPick() {
  const k = P.data.kids[0]; if (!k || !sAvOk()) return; const g = pGame(k.id), f = k.gender === 'f';
  openModal(f ? 'اختاري صورتك 🎭' : 'اختار صورتك 🎭', `<p class="sub small" style="margin:0 0 10px">${f ? 'دوسي' : 'دوس'} على الشخصية اللي ${f ? 'تحبيها' : 'تحبها'}. المقفولة بتتفتح مع المستويات.</p>${sAvGridHtml(k, g)}`);
  sChime('tap');
}
function sAvChoose(id) {
  const k = P.data.kids[0], a = sAvOk() && AV.LIST.find(x => x.id === id); if (!k || !a) return;
  const g = pGame(k.id), f = k.gender === 'f';
  if (g.level.i < a.lvl) { const L = G_LEVELS[a.lvl]; sChime('tap'); return showToast(`🔒 «${a.name}» بيتفتح في مستوى ${L[1]} ${L[2]} — فاضل ${fmt(Math.max(0, L[0] - g.xp))} نقطة`); }
  sAvSet(k, id); closeModal(); sChime('win'); parentRender();
  showToast(`${a.name} بقى صورتك ✨`);
}
function sTabHead(ic, title, sub, mood) {
  return `<div class="s-thead"><div class="s-thead-m">${sMascot(64, mood)}</div><div><b><span class="s-thead-ic">${ic}</span> ${title}</b><div class="sub small">${sub}</div></div></div>`;
}
function sShortcuts() {
  const c = sTabCounts(), pool = typeof lGamePool === 'function' ? lGamePool().length : 0;
  const tile = (id, ic, t, s) => `<button class="s-sc s-sc-${id}" onclick="sTab('${id}')"><span>${ic}</span><b>${t}</b><small>${s}</small></button>`;
  return `<div class="s-scs">
    ${tile('study', '📚', 'مذاكرة', c.study ? `${c.study} مستنياك` : 'تمارينك ومراجعتك')}
    ${tile('games', '🎮', 'ألعاب', c.games ? 'مفتوحة دلوقتي!' : pool >= 4 ? 'ذاكر وتتفتح 🔑' : 'حل تمرين وتتفتح 🔑')}
    ${tile('prizes', '🏆', 'جوايزي', 'أوسمة وميداليات')}
    ${tile('trip', '🗺️', 'رحلتي', 'حصصك كلها')}</div>`;
}
/* ---------- 🎯 تمرين بعد الحصة (زي ديولينجو): سؤال سؤال + تصحيح فوري + نجوم ---------- */
const sPracDone = x => (x.answers || []).length >= (x.questions || []).length;
function sPracticeHtml(mode = 'all') {
  const L = P.practice || [], open = L.filter(x => !sPracDone(x)), done = mode === 'open' ? [] : L.filter(sPracDone).slice(0, 8);
  if (!L.length) return '';
  const stars = x => { const c = (x.answers || []).filter(a => a.correct).length, n = (x.questions || []).length; return c === n ? 3 : c >= n * 0.6 ? 2 : 1; };
  return `${open.map(x => { const a = (x.answers || []).length, n = (x.questions || []).length;
      return `<div class="s-card s-prac"><div class="s-prac-ic">🎯</div><div style="flex:1"><small>${a ? 'كمّل التمرين' : 'تمرين جديد!'} · ${esc(x.subject || '')}</small><b>${esc(x.title || 'تمرين الحصة')}</b>
        <div class="sub small">${n} أسئلة على حصة ${esc(pDate(x.session_at, { weekday: 'long' }))} مع ${esc(x.tutor_name || '')} · كل إجابة صح = ⚡2</div>
        ${a ? `<div class="s-bar thin"><span style="width:${Math.round(a / n * 100)}%"></span></div>` : ''}
        <button class="s-btn s-btn-go" style="margin-top:8px" onclick="sQuizStart(${jsq(x.id)}); sChime('tap')">${a ? 'كمّل 🚀' : 'يلا نحل! 🚀'}</button></div></div>`; }).join('')}
    ${done.length ? `<div class="s-card"><b>🧠 تمارينك</b>${done.map(x => { const c = (x.answers || []).filter(a => a.correct).length;
      return `<div class="s-row" style="cursor:pointer" onclick="sQuizReview(${jsq(x.id)})"><span class="s-chip">${esc(x.subject || '')}</span><span style="flex:1">${esc(x.title || '')}</span><b>${'⭐'.repeat(stars(x))}<span class="sub small"> ${c}/${(x.questions || []).length}</span></b></div>`; }).join('')}</div>` : ''}`;
}
/* ===== 📸 الواجب: صوّر الحل (أو سجّل صوتك) وابعته للمعلم من هنا ===== */
function sHwHtml(last, mode = 'all') {
  const L = P.hw;
  if (!L) return last && pHwReal(last.report.homework) ? `<div class="s-card s-hw"><b>✏️ آخر واجب</b><div class="mt">${esc(last.report.homework)}</div></div>` : '';
  const todo = L.filter(x => ['none', 'open', 'redo'].includes(x.status) && (!x.next_done || x.status === 'redo')).slice(0, 3);
  const sent = mode === 'todo' ? [] : L.filter(x => ['submitted', 'ok', 'redo'].includes(x.status) && !todo.includes(x)).slice(0, 6);
  const day = x => pDate(x.scheduled_at, { weekday: 'long', day: 'numeric', month: 'numeric' });
  const voice = t => /فويس|صوت|تسجيل|تسميع|اقرأ|تقرأ|قراءة|voice|record|read aloud/i.test(t || '');
  return `${todo.map(x => `<div class="s-card s-hw ${x.status === 'redo' ? 'redo' : ''}">
      <div class="s-hw-head"><span class="s-hw-ic">${x.status === 'redo' ? '✏️' : '📝'}</span><div style="flex:1"><small>${x.status === 'redo' ? 'المعلم طلب تعديل بسيط' : 'واجب'} · ${esc(x.subject || '')} · ${esc(day(x))}</small><b>${esc(x.homework)}</b></div></div>
      ${x.status === 'redo' && x.tutor_note ? `<div class="s-hw-note">💬 ${esc(x.tutor_note)}</div>` : ''}
      <div class="s-hw-btns">
        <button class="s-btn s-btn-go" onclick="sHwPick(${jsq(x.session_id)}); sChime('tap')">📸 صوّر الحل</button>
        <button class="s-btn ${voice(x.homework) ? 's-btn-go' : 's-btn-soft'}" onclick="sHwRec(${jsq(x.session_id)}); sChime('tap')">🎙️ سجّل صوتك</button>
      </div><div class="sub small mt">ابعته للمعلم من هنا وخد <b>+3 ⚡</b> · 🔒 بيعدّي على الإشراف الأول</div></div>`).join('')}
    ${sent.length ? `<div class="s-card"><b>📬 واجباتي</b>${sent.map(x => `<div class="s-row"><span class="s-chip">${esc(x.subject || '')}</span><span style="flex:1" class="small">${esc(day(x))}${x.tutor_note && x.status === 'ok' ? ` — <i>«${esc(x.tutor_note)}»</i>` : ''}</span><b class="small">${x.status === 'ok' ? '✅ اتصحّح' : x.status === 'redo' ? '✏️ تعديل' : '⏳ وصل للمعلم'}</b></div>`).join('')}</div>` : ''}`;
}
function sHwPick(sid) {
  let inp = document.getElementById('s-hw-file');
  if (!inp) { inp = document.createElement('input'); inp.type = 'file'; inp.id = 's-hw-file'; inp.accept = 'image/*,application/pdf'; inp.multiple = true; inp.style.display = 'none'; document.body.appendChild(inp); }
  inp.value = ''; inp.onchange = () => { const f = [...(inp.files || [])].slice(0, 8); if (f.length) sHwUpload(sid, f); };
  inp.click();
}
// تصغير الصور قبل الرفع (أسرع وأوفر للنت) — بيرجع Blob JPEG
async function sHwShrink(f) {
  if (!/^image\/(jpeg|png|webp)$/.test(f.type) || f.size < 600e3) return f;
  try { const bmp = await createImageBitmap(f), k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.82)); return b && b.size < f.size ? new File([b], 'hw.jpg', { type: 'image/jpeg' }) : f;
  } catch (e) { return f; }
}
function sHwBusy(msg) {
  let el = document.getElementById('s-hw-busy');
  if (!msg) { el?.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 's-hw-busy'; el.className = 's-quiz'; document.body.appendChild(el); }
  el.innerHTML = `<div class="s-quiz-in s-quiz-end" dir="rtl"><div>${sMascot(110, 'sq-happy')}</div><h2>${msg}</h2><div class="s-bar" style="margin-top:14px"><span class="s-hw-prog" style="width:8%"></span></div></div>`;
}
async function sHwUpload(sid, files) {
  const x = (P.hw || []).find(h => h.session_id === sid);
  sHwBusy('بنبعت الواجب للمعلم… 📬');
  try {
    const st = await sb.rpc('student_hw_start', { p_token: P.token, p_session: sid }); if (st.error) throw st.error;
    if (!st.data) { sHwBusy(); return; } // معاينة
    const paths = [];
    for (let i = 0; i < files.length; i++) {
      const f = await sHwShrink(files[i]);
      const ext = (f.type.split('/')[1] || 'bin').replace('jpeg', 'jpg').replace('x-m4a', 'm4a').replace('mpeg', 'mp3').split(';')[0];
      const path = `${st.data}/${Date.now()}_${i}.${ext}`;
      const up = await sb.storage.from('homework').upload(path, f, { contentType: f.type || 'application/octet-stream' }); if (up.error) throw up.error;
      paths.push(path); const bar = document.querySelector('#s-hw-busy .s-hw-prog'); if (bar) bar.style.width = Math.round((i + 1) / files.length * 100) + '%';
    }
    const r = await sb.rpc('student_hw_submit', { p_token: P.token, p_sub: st.data, p_files: paths }); if (r.error) throw r.error;
    P.hw = r.data || P.hw; sHwBusy(); parentRender();
    sCelebrate({ title: 'الواجب وصل للمعلم! 📬', sub: `${x?.subject ? x.subject + ' · ' : ''}+3 ⚡ — هتشوف تصحيحه هنا أول ما يبص عليه`, kind: 'level' });
  } catch (e) { sHwBusy(); showToast('ماوصلش 😕 — اتأكد من النت وجرّب تاني' + (e?.message ? ` (${e.message})` : ''), true); }
}
// 🎙️ تسجيل صوت (لواجبات القراءة والتسميع)
async function sHwRec(sid) {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
    let inp = document.getElementById('s-hw-aud');
    if (!inp) { inp = document.createElement('input'); inp.type = 'file'; inp.id = 's-hw-aud'; inp.accept = 'audio/*'; inp.style.display = 'none'; document.body.appendChild(inp); }
    inp.value = ''; inp.onchange = () => { if (inp.files?.[0]) sHwUpload(sid, [inp.files[0]]); }; return inp.click();
  }
  let el = document.getElementById('s-hw-rec');
  if (!el) { el = document.createElement('div'); el.id = 's-hw-rec'; el.className = 's-quiz'; document.body.appendChild(el); }
  el.classList.remove('hidden'); document.body.style.overflow = 'hidden';
  const R = window._srec = { sid, chunks: [], t0: 0, blob: null, timer: null };
  const view = (state) => { el.innerHTML = `<div class="s-quiz-in s-quiz-end" dir="rtl">
      <div class="s-quiz-top" style="justify-content:flex-start"><button class="s-quiz-x" onclick="sHwRecClose()" aria-label="إغلاق">✕</button></div>
      <div class="s-rec-ic ${state === 'rec' ? 'on' : ''}">🎙️</div>
      <h2>${state === 'rec' ? 'بنسجّل… اتكلم براحتك' : state === 'done' ? 'اسمع نفسك قبل ما تبعت 👂' : 'سجّل صوتك وابعته للمعلم'}</h2>
      ${state === 'rec' ? '<div class="s-rec-t num" id="s-rec-t">0:00</div>' : ''}
      ${state === 'done' ? `<audio controls src="${URL.createObjectURL(R.blob)}" style="width:100%;margin:8px 0"></audio>` : ''}
      <div class="s-hw-btns" style="justify-content:center">
        ${state === 'idle' ? '<button class="s-btn s-btn-go" onclick="sHwRecGo()">⏺ ابدأ التسجيل</button>' : ''}
        ${state === 'rec' ? '<button class="s-btn s-btn-go" onclick="sHwRecStop()">⏹ خلصت</button>' : ''}
        ${state === 'done' ? '<button class="s-btn s-btn-go" onclick="sHwRecSend()">📬 ابعته</button><button class="s-btn s-btn-soft" onclick="sHwRecGo()">🔁 سجّل تاني</button>' : ''}
      </div></div>`; };
  R.view = view; view('idle');
}
async function sHwRecGo() {
  const R = window._srec; if (!R) return;
  try {
    const stream = R.stream || (R.stream = await navigator.mediaDevices.getUserMedia({ audio: true }));
    const mt = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported?.(t)) || '';
    R.chunks = []; R.mr = new MediaRecorder(stream, mt ? { mimeType: mt } : undefined);
    R.mr.ondataavailable = e => e.data.size && R.chunks.push(e.data);
    R.mr.onstop = () => { const type = (R.mr.mimeType || 'audio/webm').split(';')[0]; R.blob = new File([new Blob(R.chunks, { type })], 'voice.' + (type.split('/')[1] || 'webm').replace('mp4', 'm4a'), { type: type === 'audio/mp4' ? 'audio/mp4' : type }); R.view('done'); };
    R.mr.start(); R.t0 = Date.now(); R.view('rec');
    R.timer = setInterval(() => { const s = Math.round((Date.now() - R.t0) / 1000), el = document.getElementById('s-rec-t'); if (el) el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (s >= 600) sHwRecStop(); }, 500);
  } catch (e) { showToast('محتاجين إذن الميكروفون 🎙️ — اسمح بيه وجرّب تاني', true); }
}
function sHwRecStop() { const R = window._srec; if (!R?.mr) return; clearInterval(R.timer); try { R.mr.stop(); } catch (e) {} }
function sHwRecClose() { const R = window._srec; if (R) { clearInterval(R.timer); try { R.mr?.state === 'recording' && R.mr.stop(); } catch (e) {} R.stream?.getTracks().forEach(t => t.stop()); } window._srec = null; const el = document.getElementById('s-hw-rec'); if (el) el.classList.add('hidden'); document.body.style.overflow = ''; }
function sHwRecSend() { const R = window._srec; if (!R?.blob) return; const { sid, blob } = R; sHwRecClose(); sHwUpload(sid, [blob]); }
/* 🎯 التمرين نفسه (كل أنواع الأسئلة) والمراجعة والألعاب في learn.js */
function sCelebrate({ title, sub, kind, big }) {
  if (typeof tCelebrate !== 'function') return;
  tCelebrate({ big: big || sMascot(120, 'sq-happy'), title, sub, btn: 'يا سلام 🎉' });
  const b = document.querySelector('#t-cel .t-cel-btn'); if (b) b.addEventListener('click', () => sChime(kind || 'win'), { once: true });
  document.getElementById('t-cel')?.addEventListener('click', () => sChime(kind || 'win'), { once: true });
}
/* ---------- 🗺️ رحلة الطالب (زي مسار ديولينجو): نقطة لكل حصة بلون مستواها + محطة كل 10 حصص + الحصة الجاية ---------- */
const PJ_COL = { excellent: '#ffc800', good: '#58cc02', average: '#1cb0f6', needs: '#ff9600' };
function pJourneyHtml(k) {
  const H = (P.data.history || []).filter(h => h[1] === k.id); if (H.length < 2) return '';
  const lv = {}; (P.data.past || []).filter(s => s.student_id === k.id && s.report).forEach(s => { lv[s.scheduled_at] = s.report; });
  const all = H.map((h, i) => ({ at: h[0], subj: h[2], min: h[3], att: h[4], i: i + 1, rep: lv[h[0]] }));
  const open = P.jOpen?.[k.id], shown = open ? all : all.slice(-12);
  const xs = [0, 34, 52, 34, 0, -34, -52, -34], next = pUpcoming().find(s => s.student_id === k.id);
  const node = (n, j) => { const absent = n.att === false, c = absent ? '#c9cfd6' : PJ_COL[n.rep?.level] || '#8fa3ff', mile = !absent && n.i % 10 === 0;
    const tip = `${pDate(n.at, { weekday: 'long', day: 'numeric', month: 'long' })} · ${n.subj || ''} · ${absent ? 'غياب' : pDur(n.min)}${n.rep?.level && P_LEVEL[n.rep.level] ? ' · ' + P_LEVEL[n.rep.level] : ''}${n.rep?.topics ? '\n📚 ' + n.rep.topics : ''}`;
    return `<div class="pj-row" style="transform:translateX(${xs[j % 8]}px)"><button class="pj-node ${mile ? 'mile' : ''}" style="--c:${c}" onclick="showToast(${esc(JSON.stringify(tip))})">${mile ? '🎖️' : absent ? '✖' : n.rep?.level === 'excellent' ? '⭐' : '✓'}</button>${mile ? `<span class="pj-lbl">${n.i} حصة!</span>` : ''}</div>`; };
  return `<details class="pj" ${P.jOpen?.[k.id] !== false ? 'open' : ''}><summary><b>🗺️ رحلة ${esc(k.name)}</b> <span class="sub small">· ${all.length} حصة</span></summary>
    ${all.length > shown.length ? `<button class="btn btn-ghost sm" onclick="(P.jOpen ||= {})[${jsq(k.id)}]=true; parentRender()">↑ عرض الرحلة كلها</button>` : ''}
    <div class="pj-path">${shown.map((n, j) => node(n, all.length - shown.length + j)).join('')}
      ${next ? `<div class="pj-row" style="transform:translateX(${xs[all.length % 8]}px)"><div class="pj-node next" style="display:flex;align-items:center;justify-content:center">▶</div><span class="pj-lbl">الجاية: ${esc(pDate(next.scheduled_at, { weekday: 'long' }))}</span></div>` : ''}</div>
    <div class="pj-legend small sub"><span><i style="background:#ffc800"></i>ممتاز</span><span><i style="background:#58cc02"></i>جيد</span><span><i style="background:#1cb0f6"></i>متوسط</span><span><i style="background:#ff9600"></i>يحتاج متابعة</span><span><i style="background:#c9cfd6"></i>غياب</span></div>
  </details>`;
}
/* 🎉 وسام جديد اتفتح من آخر زيارة → شاشة احتفال (مرة واحدة لكل وسام) */
function pBadgeCelebrate() {
  if (P.celebrating || !P.data) return;
  if (!pBadgeFresh()) pCertAward();
}
function pBadgeFresh() {
  for (const k of P.data.kids || []) {
    const g = pGame(k.id), key = 'pbadges_' + k.id; let seen = null;
    try { seen = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) {}
    const ids = Object.keys(g.earned);
    if (!seen) { // أول مرة: نحتفل بس باللي اتفتح آخر 3 أيام
      seen = ids.filter(id => Date.now() - new Date(g.earned[id]) > 3 * 864e5);
    }
    const fresh = G_BADGES.filter(b => g.earned[b.id] && !seen.includes(b.id));
    try { localStorage.setItem(key, JSON.stringify(ids)); } catch (e) {}
    if (fresh.length && typeof tCelebrate === 'function') {
      const b = fresh[fresh.length - 1]; P.celebrating = true; setTimeout(() => P.celebrating = false, 6500);
      if (P.mode === 'student') sCelebrate({ title: `وسام جديد! ${b.icon} «${b.name}»`, sub: `${b.desc} — برافو عليك 👏${fresh.length > 1 ? ` (+${fresh.length - 1} وسام تاني)` : ''}` });
      else tCelebrate({ big: b.icon, title: `وسام جديد لـ ${k.name}! «${b.name}»`, sub: `${b.desc} — برافو 👏${fresh.length > 1 ? ` (+${fresh.length - 1} وسام تاني)` : ''}`, btn: 'رائع 🎉' });
      return true;
    }
  }
  return false;
}
/* ---------- 📜 الشهادة الشهرية: شهادة تميّز بتصميم ذهبي (js/cert.js) — صورة / PDF / مشاركة ---------- */
function pCertMonths(kidId) {
  const ms = {}; (P.data.history || []).filter(h => h[1] === kidId && h[4] !== false).forEach(h => { const k = pMonthKey(h[0]); ms[k] = (ms[k] || 0) + (Number(h[3]) || 60) / 60; });
  return Object.entries(ms).filter(([, u]) => u >= 1).map(([k]) => k).sort().reverse().slice(0, 4);
}
/* بيانات الشهادة لشهر معيّن (نفس الأرقام اللي كانت في الشهادة القديمة) */
function pCertData(k, month) {
  const [y, mo] = month.split('-').map(Number), endIso = new Date(Date.UTC(y, mo, 1)).toISOString();
  const all = pGame(k.id, endIso), before = pGame(k.id, new Date(Date.UTC(y, mo - 1, 1)).toISOString());
  const M = all.months[month] || { units: 0, n: 0, abs: 0, stars: 0 };
  const subs = {}; (P.data.history || []).filter(h => h[1] === k.id && pMonthKey(h[0]) === month && h[4] !== false).forEach(h => { subs[h[2] || 'حصة'] = (subs[h[2] || 'حصة'] || 0) + (Number(h[3]) || 60) / 60; });
  const att = M.n ? Math.round((M.n - M.abs) / M.n * 100) : 0;
  return {
    name: String(k.name || '').trim(), f: k.gender === 'f', month, monthLabel: pMonthLbl(month), key: k.id,
    inProgress: month === pMonthKey(new Date().toISOString()),
    stats: [[fmt(Math.round(M.units * 10) / 10, 1), 'حصة', '📘'], [att + '%', 'حضور', '✅'], M.stars ? [fmt(M.stars, 1), 'واجب', '⭐'] : [String(all.streak), 'سلسلة', '🔥']],
    subjects: Object.entries(subs).sort((a, b) => b[1] - a[1]).map(([s]) => s).slice(0, 4),
    badges: G_BADGES.filter(b => all.earned[b.id] && !before.earned[b.id]).map(b => [b.icon, b.name]).slice(-3), // أكبر 3 أوسمة اتفتحت الشهر ده
    level: all.level,
    issued: new Date().toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }),
  };
}
async function parentCertificate(kidId, month, again) {
  const k = (P.data.kids || []).find(x => x.id === kidId); if (!k) return;
  if (typeof CERT === 'undefined') return showToast('حدّث الصفحة وجرّب تاني', true);
  const months = pCertMonths(kidId);
  if (!months.length) return showToast('لا توجد حصص كافية لإصدار شهادة بعد', true);
  const curK = pMonthKey(new Date().toISOString());
  if (!month) month = months[0] === curK && months[1] && new Date().getDate() <= 10 ? months[1] : months[0];
  closeModal();
  const d = pCertData(k, month), cv = document.createElement('canvas'), orig = d.name, nk = 's_' + kidId;
  d.name = CERT.nameGet(nk) || orig; // ✏️ اسم مخصّص للشهادة لو اتكتب
  await CERT.drawStudent(cv, d);
  const me = P.mode === 'student', first = orig.split(/\s+/)[0];
  CERT.show({ cv, again, rename: { key: nk, name: d.name, orig, apply: () => parentCertificate(kidId, month, true) }, title: `شهادة ${d.name}`, fname: `شهادة-${d.name}-${month}`.replace(/\s+/g, '-'),
    head: me ? `🎓 ${d.f ? 'شهادتك يا بطلة' : 'شهادتك يا بطل'}!` : `🎓 شهادة ${first}`,
    sub: d.inProgress ? `شهر ${d.monthLabel} — لحد النهارده، وهتكمل مع آخر الشهر` : `شهر ${d.monthLabel}`,
    chipsHtml: months.length > 1 ? months.map(m => `<button class="cert-chip ${m === month ? 'on' : ''}" onclick="parentCertificate(${jsq(kidId)}, '${m}', true)">${esc(pMonthLbl(m))}${m === curK ? ' (حتى الآن)' : ''}</button>`).join('') : '' });
}
/* 📬 أول ما شهر يخلص: شهادته بتوصل في ظرف بختم (مرة واحدة لكل ابن ولكل شهر) */
function pCertAward() {
  if (P.celebrating || !P.data || typeof CERT === 'undefined' || document.getElementById('cert-ov') || document.getElementById('t-cel')) return false;
  const curK = pMonthKey(new Date().toISOString());
  const kids = P.mode === 'student' ? (P.data.kids || []).slice(0, 1) : (P.data.kids || []);
  for (const k of kids) {
    const m = pCertMonths(k.id).find(x => x < curK); if (!m) continue;
    const key = `pcert_${k.id}_${m}`; let seen = false;
    try { seen = !!localStorage.getItem(key); localStorage.setItem(key, '1'); } catch (e) { seen = true; }
    if (seen) continue;
    const [y, mo] = curK.split('-').map(Number), prev = new Date(Date.UTC(y, mo - 2, 1)).toISOString().slice(0, 7);
    if (m !== prev) continue; // بنحتفل بالشهر اللي لسه خالص بس، مش بشهادات قديمة
    const f = k.gender === 'f', first = String(k.name || '').trim().split(/\s+/)[0];
    P.celebrating = true; setTimeout(() => P.celebrating = false, 4000);
    CERT.envelope({
      head: P.mode === 'student' ? `📬 وصلتك شهادة جديدة!` : `📬 وصلت شهادة ${first}!`,
      sub: P.mode === 'student' ? `شهادة تميّز عن شهر ${pMonthLbl(m)} — ${f ? 'افتحيها' : 'افتحها'} ✨` : `شهادة تميّز عن شهر ${pMonthLbl(m)} — مبروك 🎉`,
      btn: P.mode === 'student' ? (f ? 'افتحي الشهادة ✨' : 'افتح الشهادة ✨') : 'افتحوا الشهادة ✨',
      onOpen: () => parentCertificate(k.id, m),
    });
    return true;
  }
  return false;
}
