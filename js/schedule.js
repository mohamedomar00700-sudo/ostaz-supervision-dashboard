// js/schedule.js — الجدول اليومي/الأسبوعي، المناسبات، مركز الترحيل
// (جزء من app.js القديم — الملفات بتتحمّل بالترتيب في index.html وكلها بتشارك نفس النطاق العام)
/* ============================================================
   الجدول (يوم / أسبوع)
   ============================================================ */
function sessionView(s) {
  let st = byId(state.students, s.student_id);
  const fam = st ? byId(state.families, st.family_id) : null;
  const tu = byId(state.tutors, s.tutor_id);
  if (st && s.family_block) st = { ...st, name: famBlockName(fam) };   // حصة أسرة: الاسم بيبقى "أولاد أم فلان"
  return { st, fam, tu };
}
// حصة أسرة = الأولاد مع بعض والمعلم بيحدد مين حضر؛ بتتحسب مرة واحدة بالمدة
const famBlockLabel = fam => fam ? 'أولاد ' + ((fam.parent_name || '').trim() || fam.name.replace(/^أسرة\s*/, '')) : 'حصة أسرة';
const famKids = fam => fam ? state.students.filter(x => x.family_id === fam.id).map(x => x.name) : [];
const famBlockName = fam => `👨‍👩‍👧 ${famBlockLabel(fam)} (${famKids(fam).join('، ')})`;
const sName = s => { const st = byId(state.students, s.student_id); return s.family_block && st ? famBlockName(byId(state.families, st.family_id)) : (st?.name || ''); };
// الطالب بيدرس بالإنجليزي (لغات / دولي)؟
// الحصة بالإنجليزي لو: منهج الطالب لغات/دولي، أو الطالب "متقدم"/أمريكي/بريطاني والمادة ماث/علوم/فيزياء/كيمياء/أحياء
// (المسار المتقدم في الإمارات بياخد الرياضيات والعلوم بالإنجليزي — والعربي والدين والسوشيال بيفضلوا عربي)
const EN_TRACK = /متقدم|inspire|أمريكي|امريكي|بريطاني|british|american|\bib\b|igcse/i;
const STEM_SUBJ = /رياض|ماث|math|علوم|ساينس|science|فيزي|physic|كيمي|chem|أحياء|احياء|بيولوج|bio/i;
const isEN = (studentId, subject) => { const st = byId(state.students, studentId); if (!st) return false;
  if (/عربي|إسلام|اسلام|قرآن|قران|تجويد/.test(subject || '')) return false; // المواد العربية والدين عربي دايماً
  if (st.curriculum && st.curriculum !== 'arabic') return true;
  if (/ماث|ساينس|فيزيكس|كيمستري|بيولوجي|\bmath|science|physics|chemistry|biology|\(إنجليزي\)/i.test(subject || '')) return true;
  return EN_TRACK.test(st.grade_level || '') && (subject == null ? false : STEM_SUBJ.test(subject)); };
const enTag = (studentId, subject) => isEN(studentId, subject) ? ' <span class="badge b-en" title="الحصة بالإنجليزي (منهج لغات/دولي أو مسار متقدم في مادة علمية)">EN</span>' : '';
const enTxt = (studentId, subject) => isEN(studentId, subject) ? ' (EN)' : '';
const sMins = s => Number(s.actual_minutes || s.duration_minutes || 60);
const KINDS = { regular: 'حصة', revision: 'مراجعة', trial: 'تجريبية', group: 'مجموعة' };
const kindWord = s => KINDS[s.kind] || 'حصة';
const kindBadge0 = s => s.kind === 'revision' ? '<span class="badge b-rev">مراجعة</span>' : s.kind === 'trial' ? '<span class="badge b-trial">🧪 تجريبية</span>' : s.kind === 'group' ? '<span class="badge b-group">👥 مجموعة</span>' : '';
const kindBadge = s => kindBadge0(s) + (s.tutor_added && !s.reviewed_at ? ' <span class="badge b-pending" title="المعلم سجلها من البوابة — راجعها من التنبيهات">📌 من المعلم</span>' : '');
const sStart = s => new Date(s.scheduled_at).getTime();
const sEnd = s => sStart(s) + sMins(s) * 60e3;
function durLabel(min) {
  min = Math.round(Number(min) || 0);
  const h = Math.floor(min / 60), m = min % 60;
  const hl = h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : h >= 3 && h <= 10 ? `${h} ساعات` : h ? `${h} ساعة` : '';
  if (!h) return m === 30 ? 'نص ساعة' : m === 20 ? 'تلت ساعة' : m === 15 ? 'ربع ساعة' : `${m} دقيقة`;
  if (!m) return hl;
  const ml = m === 30 ? 'ونص' : m === 15 ? 'وربع' : m === 20 ? 'وتلت' : `و${m} دقيقة`;
  return `${hl} ${ml}`;
}
// إجمالي الحصة = سعر الساعة × المدة الفعلية
function charges(s) {
  const mins = sMins(s);
  // الحساب بالظبط من السعر × المدة (من غير تقريب لكل حصة) — التقريب في العرض بس
  const fam = s.student_price !== undefined ? Number(s.student_price || 0) * mins / 60 : Number(s.student_charge || 0);
  const tut = s.tutor_cost_egp !== undefined ? Number(s.tutor_cost_egp || 0) * mins / 60 : Number(s.tutor_charge_egp || 0);
  const rev = s.status === 'done' && s.fx_rate_to_egp != null ? fam * Number(s.fx_rate_to_egp)
    : s.status === 'done' && s.revenue_egp != null ? Number(s.revenue_egp) : toEGP(fam, s.student_currency);
  return { mins, fam, tut, rev, margin: rev - tut };
}
function isNow(s) {
  if (s.status === 'in_progress') return true;
  if (s.status !== 'scheduled') return false;
  const now = Date.now();
  return now >= sStart(s) - 15 * 60e3 && now <= sEnd(s);
}
function needsReminder(s) {
  if (s.status !== 'scheduled') return false;
  const diff = sStart(s) - Date.now();
  return diff > -5 * 60e3 && diff <= 3 * 3600e3;
}
function needsConfirm(s) {
  return (s.status === 'scheduled' || s.status === 'in_progress') && sEnd(s) < Date.now();
}
const DAY_FILTERS = [
  { k: 'all', l: 'الكل', f: () => true },
  { k: 'now', l: 'دلوقتي', f: isNow },
  { k: 'remind', l: 'تحتاج تذكير', f: needsReminder },
  { k: 'confirm', l: 'محتاجة تسجيل', f: needsConfirm },
  { k: 'done', l: 'تمت', f: s => s.status === 'done' },
  { k: 'cancel', l: 'ملغاة', f: s => s.status.startsWith('cancelled') },
];
function allLoadedSessions() { return [...state.daySessions, ...(state.weekSessions || []), ...(state.unrecorded || []), ...(state.pendingTrials || []), ...(state.nextSession ? [state.nextSession] : [])]; }
function findSession(id) { return allLoadedSessions().find(x => x.id === id) || (state.alertSessions || []).find(x => x.id === id); }

function setDay(v) {
  if (!v) return;
  state.day = v; document.getElementById('day-input').value = v;
  (state.dayMode === 'week' ? loadWeek().then(renderWeek) : loadDay().then(renderDaily)).catch(e => showToast(dbError(e), true));
}
function shiftDay(n) { const d = parseDay(state.day); d.setDate(d.getDate() + n * (state.dayMode === 'week' ? 7 : 1)); setDay(dateStr(d)); }
function setDayFilter(k) { state.dayFilter = k; renderDaily(); }
function setDayMode(m) {
  state.dayMode = m;
  document.querySelectorAll('#mode-chips .chip').forEach(c => c.classList.toggle('active', c.dataset.mode === m));
  document.getElementById('day-panel').classList.toggle('hidden', m !== 'day');
  document.getElementById('week-panel').classList.toggle('hidden', m !== 'week');
  document.getElementById('btn-prev').title = m === 'week' ? 'الأسبوع السابق' : 'اليوم السابق';
  document.getElementById('btn-next').title = m === 'week' ? 'الأسبوع التالي' : 'اليوم التالي';
  setDay(state.day);
}

function renderDaily() {
  if (!window._occT || Date.now() - window._occT > 6e5) { window._occT = Date.now(); occBadge(); }
  document.getElementById('day-input').value = state.day;
  const all = state.daySessions;
  document.getElementById('filters').innerHTML = DAY_FILTERS.map(f => {
    const n = occurrences(all.filter(f.f)).length;
    if (!n && !['all', 'done'].includes(f.k) && state.dayFilter !== f.k) return '';
    return `<button class="chip ${state.dayFilter === f.k ? 'active' : ''} ${f.k === 'confirm' && n ? 'warn' : ''}" onclick="setDayFilter('${f.k}')">${f.l} (${n})</button>`;
  }).join('');
  if (state.dayCompact == null) state.dayCompact = localStorage.getItem('dayCompact') === '1';
  document.getElementById('filters').insertAdjacentHTML('beforeend', `<button class="chip view-tog" onclick="toggleDayCompact()" title="غيّر شكل العرض">${state.dayCompact ? '▦ تفصيلي' : '☰ مختصر'}</button>`);

  const active = all.filter(s => !s.status.startsWith('cancelled'));
  const hours = occurrences(active).reduce((a, s) => a + sMins(s), 0) / 60;
  const margin = active.reduce((a, s) => a + charges(s).margin, 0);
  document.getElementById('day-stats').innerHTML = `
    <div class="card stat"><div class="v">${occurrences(all).length}</div><div class="l">حصص اليوم</div></div>
    <div class="card stat"><div class="v">${occurrences(all.filter(s => s.status === 'done')).length}</div><div class="l">تمت</div></div>
    <div class="card stat"><div class="v num">${fmt(hours, 1)}</div><div class="l">ساعة تدريس</div></div>
    <div class="card stat owner-only"><div class="v num">${fmt(margin)}</div><div class="l">هامش متوقع (EGP)</div></div>`;

  const flt = DAY_FILTERS.find(f => f.k === state.dayFilter) || DAY_FILTERS[0];
  const list = all.filter(flt.f);
  const el = document.getElementById('daily-list');
  if (!all.length) {
    el.innerHTML = `<div class="card empty">مفيش حصص في اليوم ده.<br>
      ${state.students.length && state.tutors.length
        ? `<button class="btn btn-brand" onclick="openSessionForm()">+ أضف حصة</button>`
        : `<div class="small mt">ابدأ بإضافة <a href="javascript:void(0)" onclick="switchTab('families')">أسرة وطالب</a> و<a href="javascript:void(0)" onclick="switchTab('tutors')">معلم</a> الأول.</div>`}
    </div>`;
    return;
  }
  if (!list.length) { el.innerHTML = `<div class="card empty">لا توجد حصص مطابقة للفلتر.</div>`; return; }
  el.innerHTML = occurrences(list).map(o => o.group_key ? (state.dayCompact && !(state.expanded && state.expanded.has(o.group_key)) ? groupCompact(all.filter(x => x.group_key === o.group_key)) : groupCard(all.filter(x => x.group_key === o.group_key))) : sessionCard(o)).join('');
}
function toggleDayCompact() { state.dayCompact = !state.dayCompact; localStorage.setItem('dayCompact', state.dayCompact ? '1' : '0'); state.expanded = new Set(); renderDaily(); }
function groupCompact(rows) {
  const s = rows.find(r => !isCancelled(r)) || rows[0], tu = byId(state.tutors, s.tutor_id), b = groupStatus(rows);
  return `<button class="card item session s-compact s-open ${isNow(s) ? 's-now' : ''}" onclick="(state.expanded ||= new Set()).add(${jsq(s.group_key)}); renderDaily()">
    <span class="sc-time num">${esc(timeStr(new Date(s.scheduled_at)))}</span>
    <span class="sc-main"><b>👥 ${esc(s.group_name || 'مجموعة')}</b> <span class="sub small">${rows.length} طلاب · ${esc(s.subject || '')} · ${esc(tu?.name || '')}</span></span>
    <span class="badge ${b.cls || ''}">${b.label || ''}</span></button>`;
}

// الحصص اللي خلصت أو اتلغت بتظهر سطر مختصر في "الكل" (اللي جاي هو الأهم) — دوسة تفتحها كاملة
function sessionCompact(s) {
  const { st, tu } = sessionView(s);
  const cancelled = s.status.startsWith('cancelled'), b = STATUS[s.status] || {};
  const noRep = s.status === 'done' && tu?.user_id && typeof repFor === 'function' && !repFor(s);
  const open = s.status === 'scheduled' || s.status === 'in_progress', now = open && isNow(s);
  const bb = now ? { label: 'دلوقتي', cls: 'b-now' } : b;
  return `<button class="card item session s-compact ${cancelled ? 's-cancel' : open ? 's-open' : 's-done'} ${now ? 's-now' : ''}" onclick="(state.expanded ||= new Set()).add(${jsq(s.id)}); renderDaily()">
    <span class="sc-time num">${/تقديري|افتراضي/.test(s.notes || '') && !/اتظبطت|اتصححت/.test(s.notes || '') ? '<span class="est">~</span>' : ''}${esc(timeStr(new Date(s.scheduled_at)))}</span>
    <span class="sc-main"><b>${esc(st?.name || '')}</b> <span class="sub small">${esc(s.subject || '')} · ${esc(tu?.name || '')} · ${durLabel(sMins(s))}</span></span>
    ${noRep ? '<span class="sc-flag" title="لسه مالهاش تقرير">📝</span>' : ''}
    ${open && !s.meeting_link ? '<span class="sc-flag" title="لا يوجد رابط">🔗</span>' : ''}
    <span class="badge ${bb.cls || ''}">${bb.label || ''}</span></button>`;
}
function sessionCard(s) {
  const exp = state.expanded && state.expanded.has(s.id);
  if (!exp && !needsConfirm(s) && (state.dayCompact || (s.status === 'done' || s.status.startsWith('cancelled')) && (state.dayFilter || 'all') === 'all')) return sessionCompact(s);
  const { st, fam, tu } = sessionView(s);
  const now = isNow(s), confirmNeeded = needsConfirm(s);
  const badge = confirmNeeded ? { label: 'محتاجة تسجيل', cls: 'b-pending' }
    : now && s.status === 'scheduled' ? { label: 'دلوقتي', cls: 'b-now' } : STATUS[s.status];
  const c = charges(s);
  const cancelled = s.status.startsWith('cancelled');
  const extended = s.actual_minutes && s.actual_minutes !== s.duration_minutes;
  const famTz = fam && COUNTRIES[fam.country] && fam.country !== 'مصر' ? COUNTRIES[fam.country] : null;
  const id = jsq(s.id);
  const open = s.status === 'scheduled' || s.status === 'in_progress';
  return `<div class="card item session st-${s.status.startsWith('cancelled') ? 'cancel' : s.status} ${now ? 's-now' : ''} ${confirmNeeded ? 's-confirm' : ''}">
    <div class="left">
      <div class="time">${/تقديري|افتراضي/.test(s.notes || '') && !/اتظبطت|اتصححت/.test(s.notes || '') ? '<span class="est" title="الميعاد تقديري — مش متأكد">~</span>' : ''}${timeHtml(timeStr(new Date(s.scheduled_at)))}</div>
      <div class="sub small">حتى ${esc(timeStr(new Date(sEnd(s))))}</div>
      ${famTz ? `<div class="sub small" title="بتوقيت ${famTz.tzName}">${famTz.flag} ${esc(fmtTime(s.scheduled_at, famTz.tz))}</div>` : ''}
    </div>
    <div>
      <div class="item-head">
        <div>
          <div class="item-title">${esc(st?.name || 'طالب محذوف')} ${kindBadge(s)}${s.makeup_of ? ' <span class="badge b-makeup">تعويضية</span>' : ''}${(s.rate_tentative || st?.price_tentative) && !cancelled ? ' <span class="badge b-pending" title="فيه سعر مؤقت (المعلمة أو الأسرة) — لسه مش مؤكد" onclick="event.stopPropagation(); openPendingRates()" style="cursor:pointer">💰 سعر مؤقت</span>' : ''}</div>
          <div class="sub small">${esc(fam?.name || '')}${st ? ` · ${esc(st.grade_level)}` : ''}</div>
        </div>
        <span class="badge ${badge.cls}">${badge.label}</span>
      </div>
      <div class="meta">
        <span>المعلم: <b>${esc(tu?.name || '—')}</b></span>
        ${s.subject ? `<span>المادة: <b>${esc(s.subject)}</b>${enTag(s.student_id, s.subject)}</span>` : ''}
        <span>المدة: <b>${durLabel(c.mins)}</b>${extended ? ` <span class="${s.actual_minutes > s.duration_minutes ? 'pos' : 'neg'}">(${s.actual_minutes > s.duration_minutes ? 'اتمدت' : 'اتقصرت'} — المخطط ${durLabel(s.duration_minutes)})</span>` : ''}</span>
        ${s.meeting_link ? `<span><a href="${esc(linkHref(s.meeting_link))}" target="_blank" rel="noopener">رابط الحصة ↗</a></span>` : (open ? '<span class="neg">لا يوجد رابط</span>' : '')}
      </div>
      ${s.notes ? `<div class="sub small mt">📝 ${esc(s.notes)}</div>` : ''}
      ${ackLine(s, fam, tu)}
      ${reportLine(s)}
      ${trialOutcomeLine(s)}
      ${cancelled ? `<div class="cancel-info mt">✖ ${cancelInfo(s)}</div>` : `<div class="money">
        <span class="pill" title="${fmt(s.student_price, 2)} ${s.student_currency} في الساعة">الأسرة: ${money(c.fam, s.student_currency)}</span>
        <span class="pill" title="${fmt(s.tutor_cost_egp)} EGP في الساعة">المعلم: ${money(c.tut, 'EGP')}</span>
        <span class="pill owner-only ${c.margin >= 0 ? 'ok' : 'bad'}">الهامش: ${fmt(c.margin)} EGP${s.status === 'done' ? '' : ' (تقديري)'}</span>
      </div>`}
      <div class="actions">
        ${open && !confirmNeeded ? `
          <button class="btn btn-wa sm" onclick="openReminder(${id},'parent')">📲 ولي الأمر</button>
          <button class="btn btn-wa sm" onclick="openReminder(${id},'tutor')">📲 المعلم</button>` : ''}
        ${open ? `<button class="btn btn-ok sm" onclick="openDone(${id})">✓ تمت…</button>` : ''}
        ${s.kind === 'trial' && s.status === 'done' ? `<button class="btn ${s.trial_outcome && s.trial_outcome !== 'thinking' ? 'btn-ghost' : 'btn-brand'} sm" onclick="openTrialOutcome(${id})">🧪 ${s.trial_outcome ? 'تعديل النتيجة' : 'نتيجة التجربة'}</button>` : ''}
        ${cancelled && !allLoadedSessions().some(x => x.makeup_of === s.id) && s.cancel_scope !== 'permanent' ? `<button class="btn btn-ghost sm" onclick="openSessionForm(null, {student_id:${jsq(s.student_id)}, tutor_id:${jsq(s.tutor_id)}, subject:${jsq(s.subject || '')}, makeup_of:${id}, duration:${s.duration_minutes || 60}})">📅 تعويضية</button>` : ''}
        ${reportBtn(s)}
        <button class="btn btn-ghost sm" onclick="openSessionActions(${id})">⋯ المزيد</button>
        ${state.dayCompact && state.expanded && state.expanded.has(s.id) ? `<button class="btn btn-ghost sm" onclick="state.expanded.delete(${id}); renderDaily()">▲ صغّر</button>` : ''}
      </div>
    </div>
  </div>`;
}
function linkHref(l) { return /^https?:\/\//i.test(l) ? l : 'https://' + l; }

async function setStatus(id, status, extra = {}) {
  try {
    if (status === 'scheduled') Object.assign(extra, { cancel_reason: null, cancel_note: null, cancelled_at: null, cancelled_by_user: null, cancel_scope: null, actual_minutes: null });
    await q(sb.from('sessions').update({ status, ...extra }).eq('id', id));
    showToast(status === 'done' ? 'تم تسجيل الحصة ✓' : 'تم تحديث الحالة');
    await refreshAll();
  } catch (e) { showToast(dbError(e), true); }
}

/* ----- تسجيل "تمت" مع المدة الفعلية (لو الطالب طلب وقت زيادة) ----- */
// مدة بإيدك: ساعات + دقايق (لأي مدة زي ساعة وتلت أو ساعة و50 دقيقة)
function hmHtml(id, mins, label = 'أو اكتب المدة بإيدك') {
  mins = Math.round(Number(mins) || 0);
  return `<div class="field"><label>${label}</label><div class="hm-row">
    <input id="${id}_h" class="input hm" type="number" min="0" max="12" inputmode="numeric" value="${Math.floor(mins / 60)}"><span>ساعة</span>
    <input id="${id}_m" class="input hm" type="number" min="0" max="59" inputmode="numeric" value="${mins % 60}"><span>دقيقة</span>
    <b id="${id}_l" class="hm-l">${mins ? '= ' + durLabel(mins) : ''}</b></div></div>`;
}
// يحوّل خانة "المدة بالدقائق" في الفورم لساعات + دقايق (القيمة الحقيقية بتفضل في الخانة المخفية)
function attachHm(durIn, onChange) {
  durIn.type = 'hidden';
  const chips = document.getElementById('dur-chips');
  (chips || durIn).insertAdjacentHTML('afterend', `<div class="hm-row mt">
    <input id="f_dhm_h" class="input hm" type="number" min="0" max="12" inputmode="numeric"><span>ساعة</span>
    <input id="f_dhm_m" class="input hm" type="number" min="0" max="59" inputmode="numeric"><span>دقيقة</span><b id="f_dhm_l" class="hm-l"></b></div>`);
  const hm = hmWire('f_dhm', v => { durIn.value = v; onChange && onChange(); });
  hm.set(durIn.value);
  return { sync() { const a = document.activeElement; if (!a || !String(a.id).startsWith('f_dhm')) hm.set(durIn.value); } };
}
function hmWire(id, onChange) {
  const H = document.getElementById(id + '_h'), M = document.getElementById(id + '_m'), L = document.getElementById(id + '_l');
  if (!H) return { set() {}, get: () => 0 };
  const get = () => Math.max(0, Math.round(Number(H.value) || 0)) * 60 + Math.max(0, Math.round(Number(M.value) || 0));
  const upd = () => { const v = get(); L.textContent = v ? '= ' + durLabel(v) : ''; onChange && onChange(v); };
  H.addEventListener('input', upd); M.addEventListener('input', upd);
  return { get, set(v) { v = Math.round(Number(v) || 0); H.value = Math.floor(v / 60); M.value = v % 60; L.textContent = v ? '= ' + durLabel(v) : ''; } };
}
function openDone(id) {
  const s = findSession(id); if (!s) return;
  if (s.group_key) return openGroupDone(s.group_key);
  const planned = s.duration_minutes || 60;
  const rep = typeof repFor === 'function' ? repFor(s) : null, repM = rep && rep.attended && Number(rep.minutes) > 0 ? Number(rep.minutes) : 0;
  const current = s.actual_minutes || repM || planned;
  const opts = [...new Set([planned, ...(repM ? [repM] : []), planned + 15, planned + 20, planned + 30, planned + 45, planned + 60, planned + 90, Math.max(15, planned - 15), Math.max(15, planned - 30)])].sort((a, b) => a - b);
  openModal(s.status === 'done' ? 'تعديل مدة الحصة' : 'تسجيل الحصة: تمت ✓', `
    ${(() => { const r = typeof repFor === 'function' && repFor(s); return r && !r.attended ? `<div class="card item" style="border-color:var(--bad,#c33)"><b class="neg">⚠️ المعلم قال في التقرير إن الحصة ماتعملتش — ${esc(missText(r))}</b>${r.tutor_note ? ` — «${esc(r.tutor_note)}»` : ''}<div class="sub small">اتأكد قبل ما تسجلها "تمت" — التسجيل هيتحفظ في سجل الحصة.</div></div>` : ''; })()}
    <p class="sub">المدة المخططة: <b>${durLabel(planned)}</b>. لو الحصة اتمدت أو اتقصرت اختار المدة الفعلية، والحساب هيتعدل للأسرة وللمعلم تلقائياً.</p>
    <div class="chips" id="dur-chips">${opts.map(m => `<button type="button" class="chip ${m === current ? 'active' : ''}" data-m="${m}" onclick="_pickDur(${m})">${durLabel(m)}${m === repM && m !== planned ? ' 📝 (التقرير)' : m === planned ? ' (المخطط)' : m > planned ? ` (+${m - planned}د)` : ''}</button>`).join('')}</div>
    ${repM ? `<div class="card item" style="background:var(--brand-soft,#eef6ff)">📝 ${tg(byId(state.tutors, s.tutor_id), 'المعلمة كاتبة', 'المعلم كاتب')} في التقرير: <b>${durLabel(repM)}</b>${repM !== planned ? ` (المخطط ${durLabel(planned)})` : ''}.${rep.sent_at ? '' : rep.held ? ' <span class="sub small">التقرير متعلّق — مش هيتعتمد للأسرة لوحده.</span>' : ' <span class="sub small">أول ما تحفظ، التقرير هيتعتمد للأسرة تلقائياً.</span>'}</div>` : ''}
    <input id="f_actual" type="hidden" value="${current}">${hmHtml('f_hm', current)}
    <div id="done-preview" class="card item" style="background:var(--bg)"></div>
    <div id="form-error" class="err hidden"></div>
    <div class="modal-foot"><button class="btn btn-ok" id="form-submit" onclick="_saveDone()">حفظ</button><button class="btn btn-ghost" onclick="closeModal()">إلغاء</button></div>`);
  const inp = document.getElementById('f_actual');
  const preview = () => {
    const m = Number(inp.value) || planned;
    document.querySelectorAll('#dur-chips .chip').forEach(c => c.classList.toggle('active', Number(c.dataset.m) === m));
    const fam = Number(s.student_price) * m / 60, tut = Number(s.tutor_cost_egp) * m / 60;
    document.getElementById('done-preview').innerHTML = `<div class="meta" style="margin:0">
      <span>المدة: <b>${durLabel(m)}</b></span>
      <span>على الأسرة: <b>${money(fam, s.student_currency)}</b></span>
      <span>للمعلم: <b>${money(tut, 'EGP')}</b></span>
      <span class="owner-only">الهامش: <b>${fmt(toEGP(fam, s.student_currency) - tut)} EGP</b></span></div>
      <div class="sub small mt">محسوبة على سعر ساعة ${fmt(s.student_price, 2)} ${s.student_currency} للأسرة و${fmt(s.tutor_cost_egp)} جنيه للمعلم.</div>`;
  };
  const hm = hmWire('f_hm', v => { inp.value = v; preview(); });
  window._pickDur = m => { inp.value = m; hm.set(m); preview(); };
  preview();
  window._saveDone = async () => {
    const m = Math.round(Number(inp.value));
    if (!(m >= 5 && m <= 720)) return formError('المدة لازم تكون بين 5 دقايق و12 ساعة');
    closeModal();
    await setStatus(s.id, 'done', { actual_minutes: m });
    if (s.kind === 'trial' && !s.trial_outcome) openTrialOutcome(s.id);
  };
}
/* ----- الإلغاء: مين، ليه، ولحد إمتى ----- */
const CANCEL_PARTIES = {
  cancelled_by_student: { l: 'الطالب / الأسرة', icon: '👨‍👩‍👧', reasons: ['مرض', 'سفر', 'امتحانات / ضغط مذاكرة', 'مناسبة عائلية', 'لم يحضر', 'نسيان', 'مشكلة إنترنت / تقنية', 'ظروف مادية', 'إيقاف الاشتراك', 'أخرى'] },
  cancelled_by_tutor: { l: 'المعلم', icon: '🧑‍🏫', reasons: ['ظرف طارئ', 'مرض', 'تعارض مواعيد', 'مشكلة إنترنت / كهرباء', 'لم يحضر', 'اعتذار عن الطالب', 'ترك العمل', 'أخرى'] },
  cancelled_by_academy: { l: 'الأكاديمية', icon: '🏫', reasons: ['إجازة رسمية', 'إعادة تنظيم الجدول', 'تغيير المعلم', 'عدم السداد', 'تصحيح / متسجلة بالغلط', 'أخرى'] },
};
const LATE_HOURS = 3;
function cancelNoticeHours(s) {
  if (!s.cancelled_at) return null;
  return (sStart(s) - new Date(s.cancelled_at).getTime()) / 3600e3;
}
function cancelInfo(s) {
  if (!s.status.startsWith('cancelled')) return '';
  const h = cancelNoticeHours(s);
  const notice = h == null ? '' : h <= 0 ? ' · اتلغت بعد معادها' : h < LATE_HOURS ? ` · قبلها بـ ${durLabel(Math.max(5, Math.round(h * 60 / 5) * 5))} (متأخر)` : h < 48 ? ` · قبلها بـ ${Math.round(h)} ساعة` : ` · قبلها بـ ${Math.round(h / 24)} يوم`;
  return `${s.cancel_reason ? esc(s.cancel_reason) : ''}${s.cancel_note ? ` — ${esc(s.cancel_note)}` : ''}${notice}${s.cancel_scope === 'permanent' ? ' · <b>إيقاف دائم</b>' : ''}`;
}
async function futureSeries(s) {
  const rows = await q(sb.from('sessions').select('*').eq('student_id', s.student_id).eq('tutor_id', s.tutor_id)
    .eq('status', 'scheduled').gt('scheduled_at', s.scheduled_at).order('scheduled_at').limit(200));
  return rows.filter(r => norm(r.subject) === norm(s.subject));
}
async function openCancel(id) {
  const s = findSession(id); if (!s) return;
  const { st, fam, tu } = sessionView(s);
  let series = [];
  try { series = await futureSeries(s); } catch (e) {}
  const late = Date.now() > sStart(s) - LATE_HOURS * 3600e3;
  const cs = { party: 'cancelled_by_student', reason: '', scope: 'once', n: Math.min(2, series.length) || 1 };
  window._cs = cs;
  const render = () => {
    const P = CANCEL_PARTIES[cs.party];
    const affected = cs.scope === 'once' ? 0 : cs.scope === 'next' ? Math.min(cs.n, series.length) : series.length;
    document.getElementById('modal-body').innerHTML = `
      <div class="sub small mb">${esc(st?.name || '')} · ${esc(s.subject || '')} · ${fmtDate(s.scheduled_at)} ${timeStr(new Date(s.scheduled_at))} · ${esc(tu?.name || '')}</div>
      ${late ? `<div class="pill bad mb" style="display:inline-block">⚠️ إلغاء متأخر — أقل من ${LATE_HOURS} ساعات قبل الحصة${Date.now() > sStart(s) ? ' (بعد معادها)' : ''}</div>` : ''}
      <div class="field"><label>مين اللي لغى؟</label><div class="seg-wrap">
        ${Object.entries(CANCEL_PARTIES).map(([k, p]) => `<button type="button" class="chip ${cs.party === k ? 'active' : ''}" onclick="_cs.party='${k}'; _cs.reason=''; _csRender()">${p.icon} ${p.l}</button>`).join('')}
      </div></div>
      <div class="field"><label>السبب</label><div class="chips" style="margin:0">
        ${P.reasons.map(r => `<button type="button" class="chip ${cs.reason === r ? 'active' : ''}" onclick="_cs.reason=${esc(JSON.stringify(r))}; _csRender()">${r}</button>`).join('')}
      </div></div>
      <div class="field"><label>تفاصيل (اختياري)</label><input id="cs-note" class="input" placeholder="مثال: عندها امتحان شهر يوم الخميس" value="${esc(cs.note || '')}" oninput="_cs.note=this.value"></div>
      <div class="field"><label>الإلغاء لحد إمتى؟</label>
        <label class="radio"><input type="radio" name="cs-scope" ${cs.scope === 'once' ? 'checked' : ''} onchange="_cs.scope='once'; _csRender()"> الحصة دي بس</label>
        ${series.length ? `
        <label class="radio"><input type="radio" name="cs-scope" ${cs.scope === 'next' ? 'checked' : ''} onchange="_cs.scope='next'; _csRender()"> الحصة دي و
          <select class="input inline" onchange="_cs.n=Number(this.value); _cs.scope='next'; _csRender()">${Array.from({ length: Math.min(series.length, 12) }, (_, i) => i + 1).map(n => `<option ${cs.n === n ? 'selected' : ''} value="${n}">${n}</option>`).join('')}</select>
          ${cs.n === 1 ? 'حصة' : 'حصص'} جاية بعدها</label>
        <label class="radio"><input type="radio" name="cs-scope" ${cs.scope === 'permanent' ? 'checked' : ''} onchange="_cs.scope='permanent'; _csRender()"> كل الحصص الجاية للمادة دي (إيقاف دائم) — ${series.length} حصة</label>` :
        '<div class="sub small">مفيش حصص جاية متسجلة لنفس المادة والمعلم.</div>'}
        ${affected ? `<div class="sub small mt">هيتلغي كمان: ${series.slice(0, affected).slice(0, 6).map(r => fmtShortDate(r.scheduled_at)).join('، ')}${affected > 6 ? ` و${affected - 6} كمان` : ''}</div>` : ''}
        ${cs.scope === 'permanent' || (!series.length && cs.reason === 'إيقاف الاشتراك') ? `<label class="radio mt"><input type="checkbox" id="cs-plan" ${cs.dropPlan ? 'checked' : ''} onchange="_cs.dropPlan=this.checked"> شيل "${esc(s.subject || '')}" من خطة ${esc(st?.name || '')} الأسبوعية</label>` : ''}
      </div>
      <div id="form-error" class="err hidden"></div>
      <div class="modal-foot"><button class="btn btn-danger" style="background:var(--danger);color:#fff" id="form-submit" onclick="_saveCancel()">تأكيد الإلغاء${affected ? ` (${affected + 1} حصص)` : ''}</button>
        <button class="btn btn-ghost" onclick="closeModal()">رجوع</button></div>`;
  };
  window._csRender = render;
  openModal('إلغاء الحصة', '');
  render();
  window._saveCancel = () => runSubmit(async () => {
    if (!cs.reason) return formError('اختار سبب الإلغاء (ده اللي بيعمل تقارير الالتزام)');
    const affected = cs.scope === 'once' ? [] : cs.scope === 'next' ? series.slice(0, cs.n) : series;
    const ids = [s.id, ...affected.map(r => r.id)];
    const patch = { status: cs.party, cancel_reason: cs.reason, cancel_note: cs.note || null, cancelled_at: new Date().toISOString(),
      cancelled_by_user: currentUser.id, cancel_scope: cs.scope };
    await q(sb.from('sessions').update(patch).in('id', ids));
    if (cs.dropPlan) {
      const pl = plansOf(s.student_id).filter(p => norm(p.subject) === norm(s.subject));
      if (pl.length) await q(sb.from('student_subjects').delete().in('id', pl.map(p => p.id)));
    }
    await refreshAll();
    if (isCleanup({ status: cs.party, cancel_reason: cs.reason })) { closeModal(); showToast('اتشالت من الجدول (تصحيح — مش محسوبة إلغاء)'); return; }
    showCancelNotices(s, [s, ...affected], cs);
  });
}
function showCancelNotices(s, list, cs) {
  const { st, fam, tu } = sessionView(s);
  const c = COUNTRIES[fam?.country] || COUNTRIES['مصر'];
  const datesF = list.map(r => `• ${fmtDate(r.scheduled_at, c.tz)} الساعة ${fmtTime(r.scheduled_at, c.tz)}`).join('\n');
  const datesT = list.map(r => `• ${fmtDate(r.scheduled_at, CAIRO_TZ)} الساعة ${fmtTime(r.scheduled_at, CAIRO_TZ)}`).join('\n');
  const permanent = cs.scope === 'permanent';
  const blocks = [];
  if (cs.party !== 'cancelled_by_student') {
    const why = cs.party === 'cancelled_by_tutor' ? `لظرف طارئ عند ${tg(tu, 'المعلمة', 'المعلم')}` : cs.reason === 'إجازة رسمية' ? 'بمناسبة الإجازة الرسمية' : '';
    blocks.push(msgBlock('رسالة لولي الأمر', `السلام عليكم ورحمة الله 🌷
نعتذر عن إلغاء ${list.length > 1 ? 'حصص' : 'حصة'} ${st?.name || ''}${s.subject ? ` (${s.subject})` : ''} ${why}:
${datesF}
${permanent ? 'وهنرتب مع حضراتكم البديل المناسب في أقرب وقت.' : 'وهنرتب موعد تعويضي مناسب ونبلغكم بيه قريب إن شاء الله.'}
شكراً لتفهمكم 🙏
${SIGN_F}`, { group: fam?.whatsapp_group, phone: fam?.whatsapp, country: fam?.country, editFamily: fam?.id }));
  }
  if (cs.party !== 'cancelled_by_tutor') {
    blocks.push(msgBlock('رسالة للمعلم', `${greetTutor(tu?.name)}
تم إلغاء ${list.length > 1 ? 'حصص' : 'حصة'} ${st?.name || ''}${s.subject ? ` (${s.subject})` : ''} ${cs.party === 'cancelled_by_student' ? 'بناءً على طلب الأسرة' : ''}:
${datesT}
${permanent ? 'ده إيقاف لحد إشعار آخر، وهنبلغك لو فيه أي جديد.' : 'هنبلغك بأي موعد تعويضي.'}
${SIGN_T}`, { group: tu?.whatsapp_group, phone: tu?.phone, editTutor: tu?.id }));
  }
  const makeup = !permanent && cs.party !== 'cancelled_by_student'
    ? `<button class="btn btn-brand" onclick="openSessionForm(null, {student_id:${jsq(s.student_id)}, tutor_id:${jsq(s.tutor_id)}, subject:${jsq(s.subject || '')}, makeup_of:${jsq(s.id)}, duration:${s.duration_minutes || 60}})">📅 احجز حصة تعويضية</button>` : '';
  const occTarget = cs.party === 'cancelled_by_tutor' ? 'tutor' : cs.party === 'cancelled_by_student' ? 'family' : null;
  const occKind = cs.reason === 'مرض' ? 'sick' : cs.reason === 'مناسبة عائلية' || cs.reason === 'ظرف طارئ' ? 'custom' : null;
  const occBtn = occTarget && occKind ? `<button class="btn btn-ghost" onclick="openOccasionForm({target:'${occTarget}', person:${jsq(occTarget === 'tutor' ? tu?.id : fam?.id)}, kind:'${occKind}', session:${jsq(s.id)}, student:${jsq(occTarget === 'family' ? s.student_id : '')}})">💐 ${occKind === 'sick' ? 'ابعت رسالة سلامة' : 'ابعت رسالة للمناسبة'}</button>` : '';
  openModal(`تم الإلغاء ✓ (${list.length} ${list.length > 1 ? 'حصص' : 'حصة'})`, `<p class="sub">بلّغ الطرف التاني:</p><div class="list">${blocks.join('')}</div>${makeup || occBtn ? `<div class="modal-foot" style="flex-wrap:wrap">${makeup}${occBtn}</div>` : ''}`);
  document.querySelectorAll('.msg-item').forEach(d => d.open = true);
}

/* ============================================================
   💐 المناسبات: سلامتك / مبروك / كل سنة وإنتو طيبين
   - اللي على التطبيق: الكارت بيظهرله أول ما يفتح (مرة واحدة، لحد ما يدوس شكراً)
   - اللي مش على التطبيق: الرسالة بتظهر هنا جاهزة نبعتها على الجروب
   ============================================================ */
const OCC_KINDS = {
  sick: { l: '🤒 تعب / مرض', emoji: '💐' }, engagement: { l: '💍 خطوبة', emoji: '💍' }, wedding: { l: '💐 جواز', emoji: '💐' },
  newborn: { l: '👶 مولود', emoji: '👶' }, condolence: { l: '🤍 عزاء', emoji: '🤍' }, success: { l: '🎉 نجاح / تفوق', emoji: '🎉' },
  exams: { l: '📚 امتحانات', emoji: '📚' }, custom: { l: '✍️ رسالة حرة', emoji: '🌷' },
};
function occTpl(kind, target, { male = false, name = '', boy = null } = {}) {
  const g = (f, m) => (target === 'tutor' && male ? m : f);
  const T = target === 'tutor';
  const nm = name ? ` ${name}` : '';
  const t = {
    sick: T ? { title: `ألف سلامة ${g('عليكي', 'عليك')}${nm ? ' يا' + nm : ''}`, message: `ربنا ${g('يشفيكي ويعافيكي ويقومك', 'يشفيك ويعافيك ويقومك')} لنا بألف سلامة 🤲\nما ${g('تشغليش', 'تشغلش')} بالك خالص بالحصص، إحنا مرتبين كل حاجة مع الأسر، وأهم حاجة صحتك وراحتك.\nمستنيينك ${g('ترجعي', 'ترجع')} بالسلامة 🌷` }
               : { title: `ألف سلامة على${nm || (boy === false ? ' البطلة' : ' البطل')}`, message: `ربنا يشفي ويعافي ويطمنكم 🤲\nالحصص مش مهمة دلوقتي خالص، أهم حاجة الصحة — ولما ${boy === false ? 'ترجع' : 'يرجع'} بالسلامة نرتب التعويض براحتكم.` },
    engagement: { title: 'ألف مبروك الخطوبة', message: T ? `ربنا يتمملك على خير ويجعلها بداية سعيدة، وعقبال الفرح يا رب 🎉\nكل فريق أستاذ أونلاين فرحانين جداً ${g('بيكي', 'بيك')} 💐` : `ربنا يتمم على خير ويسعد قلوبكم، وعقبال الفرح يا رب 🎉` },
    wedding: { title: 'ألف ألف مبروك', message: T ? `بالرفاء والبنين 💐 ربنا يسعدكم ويبارك لكم ويجمع بينكم في خير.\n${g('خدي', 'خد')} وقتك ${g('واتهني', 'واتهنى')}، والحصص إحنا مرتبينها 🌷` : `بالرفاء والبنين 💐 ربنا يتمم فرحتكم على خير ويسعدكم دايماً.` },
    newborn: { title: 'ألف مبروك المولود', message: `يتربى في عزكم 👶 ربنا يجعله من الذرية الصالحة ويقر عينكم بيه، وحمد الله على السلامة 🤍` },
    condolence: { title: 'البقاء لله', message: `خالص العزاء 🤍 ربنا يرحم فقيدكم ويغفر له ويسكنه فسيح جناته، ويربط على قلوبكم بالصبر.\n${T ? `ما ${g('تشغليش', 'تشغلش')} بالك بأي حاجة، إحنا جنبك.` : 'ما تشغلوش بالكم بأي حاجة، إحنا جنبكم.'}` },
    success: { title: `ألف مبروك${nm ? ' يا' + nm : ''}!`, message: T ? `فرحانين جداً بالخبر الحلو ده 🎉 وعقبال كل نجاح يا رب.` : `فرحانين جداً بنجاح${nm || ' البطل'} وتعبه اللي ما راحش هدر 👏\nوعقبال كل خطوة جاية يا رب 🎉` },
    exams: { title: `بالتوفيق${nm ? ' يا' + nm : ''} في الامتحانات`, message: `ربنا يوفق ويسدد ويفتح عليكم 🤲\nذاكر بهدوء، وإن شاء الله تفرحونا بالنتيجة 📚✨` },
    custom: { title: '', message: '' },
  }[kind] || { title: '', message: '' };
  return { emoji: OCC_KINDS[kind]?.emoji || '🌷', ...t };
}
// المناسبات العامة — التواريخ الهجرية تقريبية: راجع التاريخ قبل التجهيز
const OCC_CAL = [
  { key: 'uae_national', l: '🇦🇪 عيد الاتحاد الإماراتي', md: '12-02', who: { families: ['الإمارات'] }, emoji: '🇦🇪', title: 'عيد اتحاد سعيد', msg: 'كل عام والإمارات وأهلها بخير 🇦🇪\nربنا يديم عليكم الأمن والخير والفرحة.' },
  { key: 'ksa_founding', l: '🇸🇦 يوم التأسيس السعودي', md: '02-22', who: { families: ['السعودية'] }, emoji: '🇸🇦', title: 'يوم تأسيس سعيد', msg: 'كل عام والمملكة وأهلها بخير 🇸🇦\nربنا يديم عليكم الأمن والخير والبركة.' },
  { key: 'ksa_national', l: '🇸🇦 اليوم الوطني السعودي', md: '09-23', who: { families: ['السعودية'] }, emoji: '🇸🇦', title: 'يوم وطني سعيد', msg: 'كل عام والمملكة وأهلها بخير 🇸🇦\nربنا يديم عليكم الأمن والخير والفرحة.' },
  { key: 'teachers_day', l: '📚 يوم المعلم', md: '10-05', who: { tutors: true }, emoji: '📚', title: 'كل سنة وإنتي طيبة في يوم المعلم', msg: 'شكراً على تعبك ومجهودك وصبرك مع ولادنا 💐\nإنتي سبب كل نجاح بنفرح بيه، وإحنا فخورين إنك معانا 🤍' },
  { key: 'ramadan', l: '🌙 رمضان', dates: { 2027: '2027-02-08', 2028: '2028-01-28' }, approx: true, who: { tutors: true, families: 'all' }, emoji: '🌙', title: 'رمضان كريم', msg: 'كل سنة وإنتو طيبين 🌙\nربنا يبلغكم رمضان ويتقبل منكم الصيام والقيام، ويعيده عليكم بالخير والبركة.' },
  { key: 'eid_fitr', l: '🎉 عيد الفطر', dates: { 2027: '2027-03-10', 2028: '2028-02-26' }, approx: true, who: { tutors: true, families: 'all' }, emoji: '🎉', title: 'عيد فطر مبارك', msg: 'كل عام وأنتم بخير 🎉\nتقبل الله منا ومنكم، وأعاده عليكم بالفرحة والصحة والبركة.' },
  { key: 'eid_adha', l: '🐑 عيد الأضحى', dates: { 2027: '2027-05-16', 2028: '2028-05-05' }, approx: true, who: { tutors: true, families: 'all' }, emoji: '🐑', title: 'عيد أضحى مبارك', msg: 'كل عام وأنتم بخير 🤍\nتقبل الله منا ومنكم، وأعاده عليكم بالخير واليُمن والبركة.' },
];
function occUpcoming(days = 75) {
  const now = new Date(), out = [];
  for (const c of OCC_CAL) {
    for (const y of [now.getFullYear(), now.getFullYear() + 1]) {
      const d = c.md ? `${y}-${c.md}` : c.dates?.[y]; if (!d) continue;
      const t = new Date(d + 'T00:00:00'); const diff = (t - now) / 864e5;
      if (diff > -2 && diff <= days) out.push({ ...c, date: d, year: y, campaign: `${c.key}_${y}` });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
const occMale = t => isMaleTutor(t);
const occWaText = o => `${o.emoji || '🌷'} *${o.title}*\n\n${o.message}\n\n${o.target === 'tutor' ? SIGN_T : SIGN_F}`;
const occPerson = o => o.target === 'tutor' ? (byId(state.tutors, o.tutor_id)?.name || '') : (byId(state.families, o.family_id)?.name || '');

async function occBadge() {
  const b = document.getElementById('btn-occ'); if (!b) return;
  try { const due = await q(sb.from('occasions').select('id', { count: 'exact' }).lte('follow_up_at', new Date().toISOString()).eq('follow_up_done', false));
    b.innerHTML = `💐 المناسبات${due.length ? ` <span class="count">${due.length}</span>` : ''}`; } catch (e) {}
}

async function openOccasions() {
  openModal('💐 المناسبات', '<div class="empty">بيحمّل…</div>');
  let rows = [], links = [];
  try {
    [rows, links] = await Promise.all([
      q(sb.from('occasions').select('*').or(`created_at.gte.${new Date(Date.now() - 21 * 864e5).toISOString()},follow_up_done.eq.false`).order('created_at', { ascending: false }).limit(300)),
      q(sb.from('parent_links').select('family_id').eq('revoked', false)),
    ]);
  } catch (e) { return document.getElementById('modal-body').innerHTML = `<div class="err">${esc(dbError(e))}</div>`; }
  const famOn = new Set(links.map(l => l.family_id));
  const onApp = o => o.target === 'tutor' ? !!byId(state.tutors, o.tutor_id)?.user_id : famOn.has(o.family_id);
  window._occ = Object.fromEntries(rows.map(o => [o.id, o]));
  const due = rows.filter(o => o.follow_up_at && !o.follow_up_done && new Date(o.follow_up_at) <= new Date());
  const camps = new Set(rows.map(o => o.campaign).filter(Boolean));
  const up = occUpcoming();
  const status = o => onApp(o)
    ? (o.seen_at ? `<span class="pos small">✓ شافتها على التطبيق ${ago(o.seen_at)}</span>` : new Date(o.show_until) < new Date() ? '<span class="sub small">انتهى عرضها من غير ما تتفتح</span>' : '<span class="warn-txt small">⏳ هتظهر أول ما تفتح التطبيق</span>')
    : (o.sent_at ? `<span class="pos small">✓ اتبعتت واتساب ${ago(o.sent_at)}</span>` : '<span class="neg small">📲 مش على التطبيق — ابعتها واتساب</span>');
  const oneRow = o => {
    const tu = o.target === 'tutor' ? byId(state.tutors, o.tutor_id) : null, fam = o.target === 'family' ? byId(state.families, o.family_id) : null;
    const opts = tu ? { group: tu.whatsapp_group, phone: tu.phone, editTutor: tu.id } : { group: fam?.whatsapp_group, phone: fam?.whatsapp, country: fam?.country, editFamily: fam?.id };
    return `<details class="card item msg-item"><summary><div class="occ-row"><span><b>${esc(o.emoji || '')} ${esc(occPerson(o))}</b> — ${esc(o.title)}</span></div><div>${status(o)}</div></summary>
      <div class="msg-preview mt">${esc(occWaText(o))}</div>
      ${!onApp(o) ? msgActionsHtml(occWaText(o), opts) : ''}
      <div class="actions">${!onApp(o) && !o.sent_at ? `<button class="btn btn-brand sm" onclick="occMark(${jsq(o.id)}, 'sent')">✓ اتبعتت</button>` : ''}
        <button class="btn btn-ghost sm" onclick="occDelete(${jsq(o.id)})">🗑 مسح</button></div></details>`;
  };
  const personal = rows.filter(o => !o.campaign);
  const byCamp = {}; rows.filter(o => o.campaign).forEach(o => (byCamp[o.campaign] ||= []).push(o));
  document.getElementById('modal-body').innerHTML = `
    <p class="sub small">اللي على التطبيق بيظهرله كارت لطيف أول ما يفتح (مرة واحدة). واللي مش على التطبيق رسالته بتظهر هنا جاهزة تبعتها على جروبه.</p>
    <div class="actions mb"><button class="btn btn-brand" onclick="openOccasionForm()">+ مناسبة لمعلمة أو أسرة</button><button class="btn btn-ghost" onclick="openNewsForm()">📣 خبر / تحديث جديد</button></div>
    ${due.length ? `<div class="section-title"><h3>🤍 اطمّن عليهم</h3></div><div class="list mb">${due.map(o => { const tu = byId(state.tutors, o.tutor_id), fam = byId(state.families, o.family_id);
      const txt = o.target === 'tutor' ? `${greetTutor(tu?.name)}\n${tg(tu, 'طمنينا عليكي، عاملة إيه دلوقتي؟ 🌷 ربنا يتم شفاكي على خير.', 'طمنّا عليك، عامل إيه دلوقتي؟ 🌷 ربنا يتم شفاك على خير.')}\n${SIGN_T}` : `السلام عليكم 🌷\nطمنونا على${o.title.replace(/^ألف سلامة على/, '') || ' البطل'}، أحسن دلوقتي إن شاء الله؟ 🤲\n${SIGN_F}`;
      const opts = tu ? { group: tu.whatsapp_group, phone: tu.phone, editTutor: tu.id } : { group: fam?.whatsapp_group, phone: fam?.whatsapp, country: fam?.country, editFamily: fam?.id };
      return `<div class="card item"><b>${esc(occPerson(o))}</b> <span class="sub small">— ${esc(OCC_KINDS[o.kind]?.l || '')} من ${ago(o.created_at)}</span>
        <div class="msg-preview mt">${esc(txt)}</div>${msgActionsHtml(txt, opts)}
        <div class="actions"><button class="btn btn-brand sm" onclick="occMark(${jsq(o.id)}, 'followed')">✓ اطمنت ${o.target === 'tutor' ? tg(tu, 'عليها', 'عليه') : 'عليهم'}</button></div></div>`; }).join('')}</div>` : ''}
    <div class="section-title"><h3>📅 مناسبات جاية</h3></div>
    <div class="list mb">${up.length ? up.map(c => `<div class="card item"><div class="item-head"><div><b>${esc(c.l)}</b><div class="sub small">${fmtDate(c.date + 'T12:00:00')}${c.approx ? ' (تقريبي — حسب رؤية الهلال)' : ''} · ${[c.who.tutors ? 'المعلمين' : '', c.who.families ? (c.who.families === 'all' ? 'كل الأسر' : 'أسر ' + c.who.families.join('/')) : ''].filter(Boolean).join(' + ')}</div></div>
      ${camps.has(c.campaign) ? `<span class="pos small">✓ اتجهزت (${(byCamp[c.campaign] || []).length})</span>` : `<button class="btn btn-brand sm" onclick="occCampaign(${jsq(c.campaign)})">جهّز الرسايل</button>`}</div></div>`).join('') : '<div class="sub small">مفيش مناسبات عامة في الشهرين الجايين.</div>'}</div>
    ${Object.entries(byCamp).map(([k, list]) => { const c = OCC_CAL.find(x => k.startsWith(x.key + '_')) || { l: `${list[0].emoji || '📣'} ${list[0].title} (${fmtDate(list[0].created_at)})` }; const need = list.filter(o => !onApp(o) && !o.sent_at).length;
      return `<details class="mb"><summary class="section-title" style="cursor:pointer"><h3>${esc(c?.l || k)} — ${list.length}${need ? ` <span class="neg small">(${need} محتاجين واتساب)</span>` : ''}</h3></summary><div class="list">${list.map(oneRow).join('')}</div></details>`; }).join('')}
    <div class="section-title"><h3>💐 مناسبات شخصية (آخر 3 أسابيع)</h3></div>
    <div class="list">${personal.length ? personal.map(oneRow).join('') : '<div class="sub small">لسه مفيش.</div>'}</div>`;
}
async function occMark(id, what) {
  try { await q(sb.from('occasions').update(what === 'sent' ? { sent_at: new Date().toISOString() } : { follow_up_done: true }).eq('id', id)); showToast('تمام ✓'); openOccasions(); occBadge(); }
  catch (e) { showToast(dbError(e), true); }
}
async function occDelete(id) {
  if (!confirm('تمسح الرسالة دي؟')) return;
  try { await q(sb.from('occasions').delete().eq('id', id)); openOccasions(); occBadge(); } catch (e) { showToast(dbError(e), true); }
}

// 📣 خبر/تحديث للمعلمات أو الأسر اللي على التطبيق: كارت أول ما يفتحوا + إشعار على الموبايل
function openNewsForm() {
  const n = { aud: 'tutors', emoji: '✨', title: 'جديد في التطبيق', message: '', push: true };
  window._nw = n;
  const render = () => {
    document.getElementById('modal-body').innerHTML = `
      <p class="sub small">بيظهر كارت مرة واحدة أول ما يفتحوا التطبيق، ويوصلهم إشعار على الموبايل (للي مفعّل الإشعارات). اكتب اللي يفيدهم بس — مش التفاصيل التقنية.</p>
      <div class="field"><label>لمين؟</label><div class="chips" style="margin:0">${[['tutors', '🧑‍🏫 المعلمات'], ['families', '👨‍👩‍👧 الأسر'], ['both', 'الاتنين']].map(([k, l]) => `<button type="button" class="chip ${n.aud === k ? 'active' : ''}" onclick="_nw.aud='${k}'; _nwRender()">${l}</button>`).join('')}</div>
        <div class="sub small">بيروح بس للي على التطبيق</div></div>
      <div class="field"><label>العنوان</label><div class="row-gap"><input class="input" style="width:64px;text-align:center" value="${esc(n.emoji)}" oninput="_nw.emoji=this.value"><input class="input" value="${esc(n.title)}" oninput="_nw.title=this.value"></div></div>
      <div class="field"><label>الرسالة</label><textarea class="input" rows="5" placeholder="مثال: لو عملتي حصة ومش ظاهرة في جدولك…" oninput="_nw.message=this.value">${esc(n.message)}</textarea></div>
      <label class="radio"><input type="checkbox" ${n.push ? 'checked' : ''} onchange="_nw.push=this.checked"> ابعت إشعار على الموبايل كمان</label>
      <div id="form-error" class="err hidden"></div>
      <div class="modal-foot"><button class="btn btn-brand" id="form-submit" onclick="_nwSend()">إرسال</button><button class="btn btn-ghost" onclick="openOccasions()">رجوع</button></div>`;
  };
  window._nwRender = render; openModal('📣 خبر جديد', ''); render();
  window._nwSend = () => runSubmit(async () => {
    if (!n.title.trim() || !n.message.trim()) return formError('اكتب العنوان والرسالة');
    const campaign = 'news_' + Date.now();
    const base = { kind: 'news', emoji: n.emoji || '📣', title: n.title.trim(), message: n.message.trim(), campaign, show_until: new Date(Date.now() + 10 * 864e5).toISOString() };
    const rows = [];
    if (n.aud !== 'families') state.tutors.filter(t => t.user_id).forEach(t => rows.push({ ...base, target: 'tutor', tutor_id: t.id }));
    if (n.aud !== 'tutors') { const links = await q(sb.from('parent_links').select('family_id').eq('revoked', false)); [...new Set(links.map(l => l.family_id))].forEach(fid => rows.push({ ...base, target: 'family', family_id: fid })); }
    if (!rows.length) return formError('مفيش حد على التطبيق من الفئة دي لسه');
    await q(sb.from('occasions').insert(rows));
    let pushed = '';
    if (n.push) { try { const { data } = await sb.functions.invoke('broadcast-push', { body: { campaign } }); pushed = data?.ok ? ` — الإشعار وصل لـ ${data.people_with_push} (${data.devices} جهاز)` : ''; } catch (e) {} }
    showToast(`اتبعت لـ ${rows.length}${pushed} ✓`); openOccasions();
  });
}

function openOccasionForm(pre = {}) {
  const o = { target: pre.target || 'tutor', person: pre.person || '', kind: pre.kind || 'sick', student: pre.student || '', days: 5, follow: true, session: pre.session || null, title: '', message: '', emoji: '' };
  window._oc = o;
  const fill = () => { const t = o.target === 'tutor' ? byId(state.tutors, o.person) : null; const st = byId(state.students, o.student);
    Object.assign(o, occTpl(o.kind, o.target, { male: t ? occMale(t) : false, name: o.target === 'family' ? (st?.name || '') : '', boy: st ? st.gender === 'm' : null })); };
  const render = () => {
    const people = o.target === 'tutor' ? [...state.tutors].sort((a, b) => a.name.localeCompare(b.name, 'ar')).map(t => ({ v: t.id, l: t.name + (t.user_id ? ' 📱' : '') }))
      : [...state.families].sort((a, b) => a.name.localeCompare(b.name, 'ar')).map(f => ({ v: f.id, l: f.name }));
    const kids = o.target === 'family' && o.person ? state.students.filter(s => s.family_id === o.person) : [];
    document.getElementById('modal-body').innerHTML = `
      <div class="field"><label>لمين؟</label><div class="chips" style="margin:0">
        <button type="button" class="chip ${o.target === 'tutor' ? 'active' : ''}" onclick="_oc.target='tutor'; _oc.person=''; _oc.student=''; _ocFill(); _ocRender()">🧑‍🏫 معلمة</button>
        <button type="button" class="chip ${o.target === 'family' ? 'active' : ''}" onclick="_oc.target='family'; _oc.person=''; _oc.student=''; _ocFill(); _ocRender()">👨‍👩‍👧 أسرة</button></div></div>
      <div class="field"><select class="input" onchange="_oc.person=this.value; _oc.student=''; _ocFill(); _ocRender()"><option value="">— اختار —</option>${people.map(p => `<option value="${esc(p.v)}" ${p.v === o.person ? 'selected' : ''}>${esc(p.l)}</option>`).join('')}</select>
        ${o.target === 'tutor' ? `<div class="sub small">📱 = على التطبيق، الكارت ${tg(byId(state.tutors, o.person), 'هيظهرلها', 'هيظهرله')} لوحده</div>` : ''}</div>
      ${kids.length ? `<div class="field"><label>الطالب (لو المناسبة تخص طالب)</label><select class="input" onchange="_oc.student=this.value; _ocFill(); _ocRender()"><option value="">— الأسرة كلها —</option>${kids.map(k => `<option value="${esc(k.id)}" ${k.id === o.student ? 'selected' : ''}>${esc(k.name)}</option>`).join('')}</select></div>` : ''}
      <div class="field"><label>المناسبة</label><div class="chips" style="margin:0">${Object.entries(OCC_KINDS).map(([k, v]) => `<button type="button" class="chip ${o.kind === k ? 'active' : ''}" onclick="_oc.kind='${k}'; _ocFill(); _ocRender()">${v.l}</button>`).join('')}</div></div>
      <div class="field"><label>العنوان</label><div class="row-gap"><input class="input" style="width:64px;text-align:center" value="${esc(o.emoji)}" oninput="_oc.emoji=this.value"><input class="input" value="${esc(o.title)}" oninput="_oc.title=this.value"></div></div>
      <div class="field"><label>الرسالة (عدّل براحتك)</label><textarea class="input" rows="5" oninput="_oc.message=this.value">${esc(o.message)}</textarea></div>
      <div class="field"><label>تفضل ظاهرة على التطبيق لحد</label><select class="input" onchange="_oc.days=Number(this.value)">${[3, 5, 7, 14].map(d => `<option value="${d}" ${o.days === d ? 'selected' : ''}>${d} أيام</option>`).join('')}</select></div>
      ${['sick', 'condolence'].includes(o.kind) ? `<label class="radio"><input type="checkbox" ${o.follow ? 'checked' : ''} onchange="_oc.follow=this.checked"> فكّرني أطمّن ${o.target === 'tutor' ? tg(byId(state.tutors, o.person), 'عليها', 'عليه') : 'عليهم'} بعد يومين</label>` : ''}
      <div class="occ-card mt" style="pointer-events:none"><div class="occ-emoji">${esc(o.emoji || '🌷')}</div><div class="occ-title">${esc(o.title || '…')}</div><div class="occ-msg">${esc(o.message || '')}</div><div class="occ-sign">فريق أكاديمية أستاذ أونلاين 🤍</div></div>
      <div id="form-error" class="err hidden"></div>
      <div class="modal-foot"><button class="btn btn-brand" id="form-submit" onclick="_ocSave()">حفظ وإظهار</button><button class="btn btn-ghost" onclick="openOccasions()">رجوع</button></div>`;
  };
  window._ocFill = fill; window._ocRender = render;
  fill(); openModal('💐 مناسبة جديدة', ''); render();
  window._ocSave = () => runSubmit(async () => {
    if (!o.person) return formError('اختار المعلمة أو الأسرة');
    if (!o.title.trim() || !o.message.trim()) return formError('اكتب العنوان والرسالة');
    const row = { target: o.target, tutor_id: o.target === 'tutor' ? o.person : null, family_id: o.target === 'family' ? o.person : null, kind: o.kind, emoji: o.emoji || null,
      title: o.title.trim(), message: o.message.trim(), show_until: new Date(Date.now() + o.days * 864e5).toISOString(), source_session: o.session,
      follow_up_at: ['sick', 'condolence'].includes(o.kind) && o.follow ? new Date(Date.now() + 2 * 864e5).toISOString() : null };
    await q(sb.from('occasions').insert(row));
    showToast('اتحفظت ✓'); occBadge(); openOccasions();
  });
}

async function occCampaign(campaign) {
  const c = occUpcoming().find(x => x.campaign === campaign); if (!c) return;
  if (c.approx && !confirm(`تاريخ ${c.l} تقريبي (${c.date}) — حسب رؤية الهلال. تكمل؟`)) return;
  try {
    const since = new Date(Date.now() - 45 * 864e5).toISOString();
    const act = await fetchAll(() => sb.from('sessions').select('student_id,tutor_id').gte('scheduled_at', since).order('id'));
    const tutIds = [...new Set(act.map(r => r.tutor_id).filter(Boolean))];
    const famIds = [...new Set(act.map(r => byId(state.students, r.student_id)?.family_id).filter(Boolean))]
      .filter(fid => { const f = byId(state.families, fid); return f && (c.who.families === 'all' || (c.who.families || []).includes(f.country)); });
    const from = new Date(c.date + 'T00:00:00'); from.setHours(from.getHours() - 12);
    const until = new Date(c.date + 'T00:00:00'); until.setDate(until.getDate() + (c.key === 'ramadan' ? 4 : 3));
    const base = { kind: c.key, emoji: c.emoji, campaign, show_from: from.toISOString(), show_until: until.toISOString() };
    const rows = [
      ...(c.who.tutors ? tutIds.map(id => { const t = byId(state.tutors, id); const male = t && occMale(t);
        return { ...base, target: 'tutor', tutor_id: id, title: male ? c.title.replace('وإنتي طيبة', 'وإنت طيب') : c.title, message: male ? c.msg.replace(/إنتي/g, 'إنت').replace('تعبك ومجهودك وصبرك', 'تعبك ومجهودك وصبرك') : c.msg }; }) : []),
      ...(c.who.families ? famIds.map(id => ({ ...base, target: 'family', family_id: id, title: c.title, message: c.msg })) : []),
    ];
    if (!rows.length) return showToast('مفيش حد نشط يتبعتله', true);
    await q(sb.from('occasions').insert(rows));
    showToast(`اتجهزت ${rows.length} رسالة ✓ — هتظهر على التطبيق يوم المناسبة`); openOccasions();
  } catch (e) { showToast(dbError(e), true); }
}

function deleteSession(id) {
  confirmDelete('هذه الحصة', () => q(sb.from('sessions').delete().eq('id', id)));
}

/* ----- رسائل التذكير (بدون كشف أرقام أي طرف للآخر) ----- */
function buildReminder(s, who) {
  const { st, fam, tu } = sessionView(s);
  const link = s.meeting_link ? linkHref(s.meeting_link) : '(سيتم إرسال الرابط قبل الحصة)';
  const kindLine = s.kind === 'group' ? `\n👥 حصة مجموعة${s.group_name ? ': ' + s.group_name : ''}` : s.kind === 'revision' ? '\n📝 حصة مراجعة' : s.kind === 'trial' ? `\n🧪 حصة تجريبية${who === 'parent' ? ' مجانية' : ''} — ${who === 'parent' ? 'فرصة تتعرفوا فيها على المعلمة' : `${sg(st, 'طالب جديد', 'طالبة جديدة')}: ${tg(tu, 'ركّزي', 'ركّز')} على التعارف وتحديد المستوى`}` : '';
  const durLine = (s.duration_minutes || 60) !== 60 || s.kind !== 'regular' ? `\n⏳ المدة: ${durLabel(s.duration_minutes || 60)}` : '';
  if (who === 'parent') {
    const c = COUNTRIES[fam?.country] || COUNTRIES['مصر'];
    return `السلام عليكم ورحمة الله 🌷
تذكير بحصة ${st?.name || ''} ${relDayLabel(s.scheduled_at, c.tz)}${kindLine}
⏰ الساعة ${fmtTime(s.scheduled_at, c.tz)} بتوقيت ${c.tzName}${durLine}${s.subject ? `\n📚 المادة: ${s.subject}` : ''}
🔗 رابط الحصة: ${link}

برجاء الدخول قبل الموعد بدقيقتين. لأي تعديل في الموعد أو ملاحظات تواصلوا معنا هنا مباشرة.
فريق الإشراف – أكاديمية أستاذ أونلاين`;
  }
  const tn = tu?.name || '';
  return `أهلاً ${/^(أ\.|أ\/|أستاذ|م\.|د\.)/.test(tn) ? tn : 'أ/ ' + tn} 👋
تذكير بحصة ${relDayLabel(s.scheduled_at, CAIRO_TZ)} مع ${stuWord(st)} ${st?.name || ''} (${st?.grade_level || ''})${kindLine}
⏰ الساعة ${fmtTime(s.scheduled_at, CAIRO_TZ)} بتوقيت القاهرة${durLine}${s.subject ? `\n📚 المادة: ${s.subject}${isEN(s.student_id, s.subject) ? ' (بالإنجليزي)' : ''}` : ''}
🔗 رابط الحصة: ${link}

برجاء الالتزام بالموعد، ولو ${stuWord(st)} ${sg(st, 'طلب', 'طلبت')} وقت زيادة ${tg(tu, 'بلّغينا', 'بلّغنا')} بعد الحصة بالمدة الفعلية. أي مواد أو ملاحظات ${sg(st, 'للطالب', 'للطالبة')} ${tg(tu, 'ابعتيها', 'ابعتها')} لنا هنا وإحنا نوصّلها.
فريق الإشراف – أستاذ أونلاين`;
}
function openReminder(id, who) {
  const s = findSession(id);
  if (!s) return;
  if (s.group_key) return openGroupReminder(s.group_key, who);
  const { fam, tu } = sessionView(s);
  const text = buildReminder(s, who);
  const num = who === 'parent' ? waNumber(fam?.whatsapp, fam?.country) : waNumber(tu?.phone, 'مصر');
  const group = who === 'parent' ? fam?.whatsapp_group : tu?.whatsapp_group;
  window._reminderText = text;
  openModal(who === 'parent' ? 'تذكير ولي الأمر' : 'تذكير المعلم', `
    <div class="msg-preview">${esc(text)}</div>
    <div class="modal-foot" style="flex-wrap:wrap">
      ${group ? `<button class="btn btn-wa" onclick="copyAndOpen(window._reminderText, ${jsq(group)}); closeModal()">نسخ وفتح ${who === 'parent' ? 'جروب الأسرة' : 'جروب المعلم'}</button>` : ''}
      ${num ? `<a class="btn ${group ? 'btn-ghost' : 'btn-wa'}" href="https://wa.me/${num}?text=${encodeURIComponent(text)}" target="_blank" rel="noopener" onclick="closeModal()">إرسال على الرقم الخاص</a>` : ''}
      <button class="btn btn-ghost" onclick="copyText(window._reminderText,'تم نسخ الرسالة ✓')">نسخ النص</button>
      ${!group && !num ? `<span class="sub small">مفيش جروب ولا رقم مسجّل — <a href="javascript:void(0)" onclick="closeModal(); ${who === 'parent' ? `openFamilyForm(${jsq(fam?.id)})` : `openTutorForm(${jsq(tu?.id)})`}">أضفهم</a></span>` : ''}
    </div>`);
}

/* ----- 📲 لوحة التذكيرات: رسالة واحدة لكل أسرة ولكل معلم بكل حصصهم في اليوم — ضغطة واحدة تفتح الواتساب ----- */
const RB = { day: null, rows: [], board: null, acks: new Set() };
function rbDays() { const t = todayStr(), d = parseDay(t); d.setDate(d.getDate() + 1); return [[t, 'النهارده'], [dateStr(d), 'بكرة']]; }
async function openReminderBoard(day) {
  const now = new Date(); RB.day = day || RB.day || (now.getHours() >= 15 ? rbDays()[1][0] : rbDays()[0][0]);
  openModal('📲 تذكيرات الحصص', '<div class="sub">⏳ بجهّز التذكيرات…</div>');
  try {
    const start = parseDay(RB.day), end = new Date(start.getTime() + 864e5);
    const [ss, board] = await Promise.all([q(sb.from('sessions').select('*').gte('scheduled_at', start.toISOString()).lt('scheduled_at', end.toISOString())
      .in('status', ['scheduled', 'in_progress']).order('scheduled_at')), q(sb.rpc('reminder_board', { p_day: RB.day }))]);
    const sess = ss.filter(s => !isCleanup(s)), ids = sess.map(s => s.id);
    const acks = ids.length ? await q(sb.from('session_acks').select('session_id,party').in('session_id', ids)) : [];
    RB.acks = new Set(acks.map(a => a.session_id + '|' + a.party)); RB.board = board || { sent: [], fam_push: [], tut_push: [] };
    const fam = new Map(), tut = new Map();
    sess.forEach(s => { const { st, fam: f, tu } = sessionView(s);
      if (f) { const x = fam.get(f.id) || { kind: 'family', id: f.id, f, list: [] }; x.list.push(s); fam.set(f.id, x); }
      if (tu) { const x = tut.get(tu.id) || { kind: 'tutor', id: tu.id, tu, list: [] }; if (!s.group_key || !x.list.some(o => o.group_key === s.group_key)) x.list.push(s); tut.set(tu.id, x); } });
    RB.rows = [...fam.values(), ...tut.values()]; RB.rows.forEach(r => r.list.sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at)));
    rbRender();
  } catch (e) { document.getElementById('modal-body').innerHTML = `<div class="neg">${esc(dbError(e))}</div>`; }
}
function rbSent(r) { return (RB.board?.sent || []).find(x => x.kind === r.kind && x.target === r.id); }
function rbPush(r) { return ((r.kind === 'family' ? RB.board?.fam_push : RB.board?.tut_push) || []).includes(r.id); }
function rbAcked(r) { return r.list.every(s => RB.acks.has(s.id + '|' + (r.kind === 'family' ? 'parent' : 'tutor'))); }
// 📝 تذكير بالواجب اللي لسه ماترفعش (للأسرة بس)
function rbHwLine(r) {
  if (r.kind !== 'family') return '';
  const P = (RB.board?.hw_pending || []).filter(h => r.list.some(s => s.student_id === h.student_id && s.tutor_id === h.tutor_id));
  if (!P.length) return '';
  const who = [...new Set(P.map(h => { const st = byId(state.students, h.student_id); return `${h.subject || 'الواجب'}${r.list.length > 1 || P.length > 1 ? ` لـ${st?.name || ''}` : ''}`; }))].join('، ');
  return `\n\n📝 ومتنسوش واجب الحصة اللي فاتت (${who}) — ممكن ${P.length > 1 ? 'يصوّروه ويرفعوه' : 'يصوّره ويرفعه'} من بوابة الطالب 📸 قبل الحصة`;
}
function rbText(r) {
  const t = rbText0(r), h = rbHwLine(r); if (!h) return t;
  const i = t.lastIndexOf('\nفريق الإشراف'); return i > 0 ? t.slice(0, i).replace(/\s+$/, '') + h + '\n\n' + t.slice(i + 1) : t + h;
}
function rbText0(r) {
  if (r.list.length === 1) return buildReminder(r.list[0], r.kind === 'family' ? 'parent' : 'tutor');
  const first = r.list[0], links = [...new Set(r.list.map(s => s.meeting_link).filter(Boolean))], oneLink = links.length === 1 && r.list.every(s => s.meeting_link);
  if (r.kind === 'family') {
    const c = COUNTRIES[r.f.country] || COUNTRIES['مصر'];
    const lines = r.list.map(s => { const st = sessionView(s).st; return `• ${st?.name || ''}${s.subject ? ' — ' + s.subject : ''} — ⏰ ${fmtTime(s.scheduled_at, c.tz)} (${durLabel(s.duration_minutes || 60)})${s.kind === 'trial' ? ' 🧪 تجريبية' : s.kind === 'revision' ? ' 📝 مراجعة' : ''}${!oneLink ? `\n   🔗 ${s.meeting_link ? linkHref(s.meeting_link) : 'الرابط هيتبعت قبل الحصة'}` : ''}`; }).join('\n');
    return `السلام عليكم ورحمة الله 🌷
تذكير بحصص ${relDayLabel(first.scheduled_at, c.tz)} إن شاء الله (بتوقيت ${c.tzName}):
${lines}${oneLink ? `\n🔗 رابط الحصص: ${linkHref(links[0])}` : ''}

برجاء الدخول قبل الموعد بدقيقتين. لأي تعديل في المواعيد تواصلوا معنا هنا مباشرة.
فريق الإشراف – أكاديمية أستاذ أونلاين`;
  }
  const tn = r.tu.name || '';
  const lines = r.list.map(s => { const st = sessionView(s).st; return `• ${s.group_key ? '👥 ' + (s.group_name || 'جروب') : `${st?.name || ''} (${st?.grade_level || ''})`}${s.subject ? ' — ' + s.subject : ''} — ⏰ ${fmtTime(s.scheduled_at, CAIRO_TZ)} (${durLabel(s.duration_minutes || 60)})${s.kind === 'trial' ? ' 🧪 تجريبية' : s.kind === 'revision' ? ' 📝 مراجعة' : ''}${!oneLink ? `\n   🔗 ${s.meeting_link ? linkHref(s.meeting_link) : 'الرابط هيتبعت قبل الحصة'}` : ''}`; }).join('\n');
  return `أهلاً ${/^(أ\.|أ\/|أستاذ|م\.|د\.)/.test(tn) ? tn : 'أ/ ' + tn} 👋
تذكير بحصص ${relDayLabel(first.scheduled_at, CAIRO_TZ)} إن شاء الله (بتوقيت القاهرة):
${lines}${oneLink ? `\n🔗 رابط الحصص: ${linkHref(links[0])}` : ''}

برجاء الالتزام بالمواعيد، ولو حصة طوّلت ${tg(r.tu, 'بلّغينا', 'بلّغنا')} بالمدة الفعلية في التقرير. أي مواد أو ملاحظات ${tg(r.tu, 'ابعتيها', 'ابعتها')} لنا هنا وإحنا نوصّلها.
فريق الإشراف – أستاذ أونلاين`;
}
function rbRender() {
  const rows = RB.rows, done = rows.filter(r => rbSent(r) || rbAcked(r)).length;
  const order = r => (rbSent(r) || rbAcked(r) ? 2 : 0) + (r.kind === 'tutor' ? 0.5 : 0);
  const sorted = [...rows].sort((a, b) => order(a) - order(b) || new Date(a.list[0].scheduled_at) - new Date(b.list[0].scheduled_at));
  const card = r => { const i = RB.rows.indexOf(r), sent = rbSent(r), ack = rbAcked(r), push = rbPush(r);
    const name = r.kind === 'family' ? r.f.name : r.tu.name, grp = r.kind === 'family' ? r.f.whatsapp_group : r.tu.whatsapp_group;
    const num = r.kind === 'family' ? waNumber(r.f.whatsapp, r.f.country) : waNumber(r.tu.phone, 'مصر');
    const tz = r.kind === 'family' ? (COUNTRIES[r.f.country] || COUNTRIES['مصر']).tz : CAIRO_TZ;
    const times = r.list.map(s => fmtTime(s.scheduled_at, tz)).join(' · ');
    return `<div class="card mb" style="padding:10px;${sent || ack ? 'opacity:.6' : ''}">
      <div class="row" style="justify-content:space-between;gap:8px;align-items:flex-start"><div><b>${r.kind === 'family' ? '👨‍👩‍👧' : '🧑‍🏫'} ${esc(name)}</b>
        <div class="sub small">${r.list.length} حصة · ${esc(times)}${r.kind === 'family' ? ` (${esc((COUNTRIES[r.f.country] || COUNTRIES['مصر']).tzName)})` : ''}</div>
        <div class="small">${ack ? '<span class="pos">✓ أكّد من البوابة</span>' : sent ? `<span class="pos">✓ اتبعت ${esc(sent.by || '')} ${fmtTime(sent.at, CAIRO_TZ)}</span>` : push ? '<span class="sub">🔔 بيوصله إشعار من البوابة كمان</span>' : '<span class="warn-txt">مش على البوابة — محتاج واتساب</span>'}</div></div>
        ${sent ? `<button class="btn btn-ghost sm" onclick="rbMark(${i}, false)">↩︎</button>` : ''}</div>
      <div class="row-gap" style="margin-top:8px;flex-wrap:wrap">
        ${grp ? `<button class="btn btn-wa sm" onclick="rbSend(${i}, 'group')">📋 نسخ وفتح الجروب</button>` : ''}
        ${num ? `<button class="btn ${grp ? 'btn-ghost' : 'btn-wa'} sm" onclick="rbSend(${i}, 'num')">💬 واتساب خاص</button>` : ''}
        <button class="btn btn-ghost sm" onclick="rbSend(${i}, 'copy')">نسخ</button>
        <button class="btn btn-ghost sm" onclick="rbPreview(${i})">👁</button>
        ${!sent ? `<button class="btn btn-ghost sm" onclick="rbMark(${i}, true)">✓ اتبعت</button>` : ''}
        ${!grp && !num ? `<span class="sub small">مفيش جروب ولا رقم — <a href="javascript:void(0)" onclick="closeModal(); ${r.kind === 'family' ? `openFamilyForm(${jsq(r.id)})` : `openTutorForm(${jsq(r.id)})`}">أضفهم</a></span>` : ''}</div></div>`; };
  const fams = sorted.filter(r => r.kind === 'family'), tuts = sorted.filter(r => r.kind === 'tutor');
  document.getElementById('modal-body').innerHTML = `
    <div class="seg-wrap mb">${rbDays().map(([d, l]) => `<button class="chip ${RB.day === d ? 'active' : ''}" onclick="openReminderBoard('${d}')">${l}</button>`).join('')}<input type="date" class="input" style="max-width:160px" value="${RB.day}" onchange="openReminderBoard(this.value)"></div>
    ${rows.length ? `<div class="mb"><div class="row" style="justify-content:space-between"><b>${done} من ${rows.length} اتبعتلهم</b><span class="sub small">رسالة واحدة لكل أسرة ولكل معلم بكل حصصه</span></div>
      <div style="height:8px;border-radius:6px;background:var(--line);overflow:hidden;margin-top:6px"><div style="height:100%;width:${Math.round(done / rows.length * 100)}%;background:var(--pos, #10b981)"></div></div></div>
      ${done < rows.length ? `<button class="btn btn-wa mb" style="width:100%" onclick="rbNext()">▶️ ابعت للي عليه الدور</button>` : '<div class="card mb pos" style="padding:10px;text-align:center">🎉 كله اتبعتله — تمام كده</div>'}
      <div class="sub small mb">💡 أسماء المعلمين مش بتظهر في رسايل الأسر، ولا أرقام أي طرف للتاني.</div>
      ${fams.length ? `<h4 style="margin:10px 0 6px">الأسر (${fams.length})</h4>${fams.map(card).join('')}` : ''}
      ${tuts.length ? `<h4 style="margin:10px 0 6px">المعلمين (${tuts.length})</h4>${tuts.map(card).join('')}` : ''}`
    : '<div class="card" style="padding:14px;text-align:center">مفيش حصص مجدولة في اليوم ده 🤷 — لو فيه حصص لسه ماتسجلتش سجّلها الأول.</div>'}`;
}
function rbPreview(i) { const r = RB.rows[i]; window._rbText = rbText(r); openModal('👁 الرسالة', `<div class="msg-preview">${esc(window._rbText)}</div><div class="modal-foot"><button class="btn btn-ghost" onclick="openReminderBoard()">↩︎ رجوع للتذكيرات</button><button class="btn btn-ghost" onclick="copyText(window._rbText,'تم نسخ الرسالة ✓')">نسخ</button></div>`); }
async function rbMark(i, on) {
  const r = RB.rows[i];
  try { if (on) await q(sb.from('reminder_sent').upsert({ day: RB.day, kind: r.kind, target: r.id }));
    else await q(sb.from('reminder_sent').delete().eq('day', RB.day).eq('kind', r.kind).eq('target', r.id));
    RB.board = await q(sb.rpc('reminder_board', { p_day: RB.day })); rbRender(); } catch (e) { showToast(dbError(e), true); }
}
function rbSend(i, how) {
  const r = RB.rows[i], text = rbText(r);
  const grp = r.kind === 'family' ? r.f.whatsapp_group : r.tu.whatsapp_group, num = r.kind === 'family' ? waNumber(r.f.whatsapp, r.f.country) : waNumber(r.tu.phone, 'مصر');
  if (how === 'group') copyAndOpen(text, grp);
  else if (how === 'num') window.open(`https://wa.me/${num}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  else copyText(text, 'تم نسخ الرسالة ✓');
  rbMark(i, true);
}
function rbNext() {
  const r = RB.rows.find(x => !rbSent(x) && !rbAcked(x) && x.kind === 'family') || RB.rows.find(x => !rbSent(x) && !rbAcked(x));
  if (!r) return rbRender();
  const i = RB.rows.indexOf(r), grp = r.kind === 'family' ? r.f.whatsapp_group : r.tu.whatsapp_group;
  rbSend(i, grp ? 'group' : (r.kind === 'family' ? waNumber(r.f.whatsapp, r.f.country) : waNumber(r.tu.phone, 'مصر')) ? 'num' : 'copy');
}

/* ----- نموذج الحصة ----- */
function studentOptions() {
  return state.families.map(f => ({
    group: `${f.name} (${f.currency})`,
    items: state.students.filter(s => s.family_id === f.id).map(s => ({ v: s.id, l: `${s.name} — ${s.grade_level}` })),
  })).filter(g => g.items.length);
}
const DUR_CHOICES = [30, 45, 60, 90, 120, 180, 240, 300];
async function findConflicts(rows, excludeId) {
  const starts = rows.map(r => new Date(r.scheduled_at).getTime());
  const from = new Date(Math.min(...starts) - 12 * 3600e3).toISOString();
  const to = new Date(Math.max(...starts) + 12 * 3600e3).toISOString();
  const tutorId = rows[0].tutor_id, studentId = rows[0].student_id;
  const others = await q(sb.from('sessions').select('*').or(`tutor_id.eq.${tutorId},student_id.eq.${studentId}`)
    .gte('scheduled_at', from).lte('scheduled_at', to).not('status', 'in', '(cancelled_by_student,cancelled_by_tutor,cancelled_by_academy)'));
  const out = [];
  for (const r of rows) {
    const a = new Date(r.scheduled_at).getTime(), b = a + r.duration_minutes * 60e3;
    for (const o of others) {
      if (o.id === excludeId) continue;
      if (a < sEnd(o) && sStart(o) < b) out.push({ r, o });
    }
  }
  return out;
}
// رسايل جاهزة للأسرة والمعلمة بعد إضافة حصة / حصص جديدة
function newSessionNotices(rows) {
  const r0 = rows[0], { st, fam, tu } = sessionView(r0);
  const c = COUNTRIES[fam?.country] || COUNTRIES['مصر'];
  const subj = `${st?.name || ''}${r0.subject ? ` (${r0.subject})` : ''}`;
  const weekly = rows.length > 1;
  const list = tz => rows.slice(0, 8).map(x => `• ${fmtDate(x.scheduled_at, tz)} الساعة ${fmtTime(x.scheduled_at, tz)}`).join('\n') + (rows.length > 8 ? `\n… و${rows.length - 8} حصص كمان` : '');
  const famText = `السلام عليكم ورحمة الله 🌷
${weekly ? `تم إضافة موعد ثابت لحصة ${subj}: يوم ${new Date(r0.scheduled_at).toLocaleDateString('ar-EG-u-nu-latn', { weekday: 'long', timeZone: c.tz })} من كل أسبوع الساعة ${fmtTime(r0.scheduled_at, c.tz)} بتوقيت ${c.tzName} (${durLabel(r0.duration_minutes)})
بداية من ${fmtDate(r0.scheduled_at, c.tz)}.` : `تم إضافة حصة ${r0.makeup_of ? 'تعويضية' : 'إضافية'} لـ ${subj}:
📅 ${fmtDate(r0.scheduled_at, c.tz)} الساعة ${fmtTime(r0.scheduled_at, c.tz)} بتوقيت ${c.tzName} (${durLabel(r0.duration_minutes)})`}
لو المعاد مش مناسب بلّغونا ونرتب معاد تاني إن شاء الله 🙏
${SIGN_F}`;
  const tuText = `${greetTutor(tu?.name)}
تم اعتماد ${weekly ? 'الموعد الثابت' : 'الحصة الإضافية'} مع ${subj} — بتوقيت القاهرة (${durLabel(r0.duration_minutes)}):
${list(CAIRO_TZ)}
${SIGN_T}`;
  openModal(`تم ✓ ${weekly ? `${rows.length} حصص` : 'الحصة اتضافت'} — بلّغ الأطراف`, `<div class="list">${[
    msgBlock(`رسالة ${fam?.name || 'الأسرة'}`, famText, { group: fam?.whatsapp_group, phone: fam?.whatsapp, country: fam?.country, editFamily: fam?.id }),
    msgBlock(`${tg(tu, 'للمعلمة', 'للمعلم')} — ${tu?.name || ''}`, tuText, { group: tu?.whatsapp_group, phone: tu?.phone, editTutor: tu?.id })].join('')}</div>
    <div class="modal-foot"><button class="btn btn-ghost" onclick="openTutorRequests()">باقي الطلبات</button></div>`);
  document.querySelectorAll('.msg-item').forEach(d => d.open = true);
}

async function openSessionForm(id, prefill = {}) {
  if (!state.students.length || !state.tutors.length) {
    showToast('لازم تضيف طالب ومعلم الأول', true);
    switchTab(!state.students.length ? 'families' : 'tutors');
    return;
  }
  const s = id ? findSession(id) : null;
  if (s?.group_key) return openGroupForm(s.group_key);
  if (prefill.kind === 'group') return openGroupForm(null, { tutor_id: prefill.tutor_id, subject: prefill.subject, day: prefill.day, students: prefill.student_id ? [prefill.student_id] : [] });
  const when = s ? new Date(s.scheduled_at) : prefill.at ? new Date(prefill.at) : (() => {
    const d = parseDay(prefill.day || state.day); const n = new Date(); d.setHours(Math.min(n.getHours() + 1, 22), 0, 0, 0); return d; })();
  const kind = s?.kind || prefill.kind || 'regular';
  const fields = [
    { name: 'kind', label: 'نوع الحصة', type: 'select', value: kind, options: [{ v: 'regular', l: 'حصة عادية' }, { v: 'trial', l: '🧪 تجريبية مجانية (نص ساعة)' }, { v: 'revision', l: 'مراجعة (وقت ومدة مرنين)' }, ...(s ? [] : [{ v: 'group', l: '👥 مجموعة (أكتر من طالب)' }])] },
    { name: 'student_id', label: 'الطالب', type: 'select', searchable: true, required: true, placeholder: 'اختر الطالب…', options: studentOptions(), value: s?.student_id || prefill.student_id },
    { name: 'tutor_id', label: 'المعلم', type: 'select', searchable: true, required: true, placeholder: 'اختر المعلم…', options: tutorOptions(), value: s?.tutor_id || prefill.tutor_id },
    { name: 'subject', label: 'المادة', value: s?.subject ?? prefill.subject, placeholder: 'مثال: رياضيات', list: [...new Set([...SUBJECT_LIST, ...state.subjects.map(x => x.subject)])] },
    [{ name: 'date', label: 'التاريخ', type: 'date', required: true, value: dateStr(when) },
     { name: 'time', label: 'الوقت (بتوقيتك)', type: 'time', required: true, value: timeStr(when) }],
    { name: 'duration_minutes', label: 'المدة', type: 'number', required: true, value: s?.duration_minutes ?? prefill.duration ?? 60, step: 5, min: 5 },
    [{ name: 'student_price', label: 'سعر الساعة للأسرة', type: 'number', required: true, value: s?.student_price, hint: 'بعملة الأسرة' },
     { name: 'tutor_cost_egp', label: 'أجر الساعة للمعلم (EGP)', type: 'number', required: true, value: s?.tutor_cost_egp }],
    { name: 'meeting_link', label: 'رابط الحصة', value: s?.meeting_link, placeholder: 'meet.google.com/…' },
    { name: 'family_block', label: '👨‍👩‍👧 حصة أسرة؟', type: 'select', value: s?.family_block || prefill.family_block ? '1' : '0',
      options: [{ v: '0', l: 'لأ — حصة للطالب ده بس' }, { v: '1', l: 'آه — الإخوات مع بعض، والمعلم يحدد مين حضر (بتتحسب مرة واحدة بالمدة)' }] },
    { name: 'notes', label: 'ملاحظات', type: 'textarea', value: s?.notes ?? prefill.notes },
  ];
  if (!s) fields.push({ name: 'repeat', label: 'تكرار أسبوعي', type: 'select', value: String(prefill.repeat || 1),
    options: [1, 2, 4, 8, 12, 16].map(n => ({ v: n, l: n === 1 ? 'بدون تكرار (حصة واحدة)' : `نفس الموعد لمدة ${n} أسابيع` })) });
  openModal(s ? 'تعديل حصة' : prefill.title || (prefill.makeup_of ? 'حصة تعويضية' : 'حصة جديدة'), formHtml(fields, s ? 'حفظ التعديل' : 'إضافة الحصة'));

  const $ = n => document.getElementById('f_' + n);
  const stSel = $('student_id'), tuSel = $('tutor_id'), durIn = $('duration_minutes');
  document.getElementById('wrap_student_id').insertAdjacentHTML('beforeend', '<div id="plan-picks" class="students"></div>');
  document.getElementById('wrap_tutor_id').insertAdjacentHTML('beforeend', `<button type="button" class="btn btn-ghost sm mt" onclick="_sfFree()">🔎 مين فاضي في الميعاد ده؟</button><div id="sf-free"></div>`);
  window._sfFree = async () => { // المعلمين الفاضيين في تاريخ/ساعة/مدة/مادة الفورم — دوسة على الاسم تختاره
    const box = document.getElementById('sf-free'); const d = $('date').value, t = $('time').value;
    if (!d || !t) return showToast('اختار التاريخ والوقت الأول', true);
    const subj = $('subject').value.trim(), en = stSel.value && subj ? isEN(stSel.value, subj) : false;
    box.innerHTML = '<div class="sub small mt">بيدوّر…</div>';
    try {
      const { data, error } = await sb.rpc('tutors_free_at', { p_at: new Date(`${d}T${t}`).toISOString(), p_minutes: Number(durIn.value) || 60, p_subject: subj || null, p_en: en });
      if (error) throw error;
      const rows = (data || []).filter(r => !subj || r.matches_subject);
      window._sfPickT = id => { tuSel.value = id; tuSel.dispatchEvent(new Event('change', { bubbles: true })); box.innerHTML = ''; };
      box.innerHTML = `<div class="sub small mt">${subj ? esc(subj) + (en ? ' بالإنجليزي' : '') + ' · ' : ''}${esc(d)} ${esc(t)} · ${durLabel(Number(durIn.value) || 60)}</div>
        <div class="students mt">${rows.map(r => `<button type="button" class="stu" onclick="_sfPickT(${jsq(r.tutor_id)})">✓ ${esc(r.name)}</button>`).join('') || '<span class="sub small">مفيش حد فاضي من اللي سجلوا مواعيدهم — جرّب "مين فاضي؟" بجدول الأسبوع من صفحة المعلمين.</span>'}</div>`;
    } catch (e) { box.innerHTML = ''; showToast(dbError(e), true); }
  };
  document.getElementById('wrap_duration_minutes').insertAdjacentHTML('beforeend',
    `<div class="chips" id="dur-chips" style="margin:6px 0 0">${DUR_CHOICES.map(m => `<button type="button" class="chip" data-m="${m}" onclick="_setDur(${m})">${durLabel(m)}</button>`).join('')}</div>`);
  document.getElementById('wrap_tutor_cost_egp').parentElement.insertAdjacentHTML('afterend', '<div id="sess-total" class="card item" style="background:var(--bg);margin-bottom:12px"></div>');
  let hmD = null;
  const totals = () => {
    hmD && hmD.sync();
    const st = byId(state.students, stSel.value); const fam = st ? byId(state.families, st.family_id) : null;
    const m = Number(durIn.value) || 60, p = Number($('student_price').value) || 0, c = Number($('tutor_cost_egp').value) || 0;
    document.querySelectorAll('#dur-chips .chip').forEach(x => x.classList.toggle('active', Number(x.dataset.m) === m));
    const cur = fam?.currency || '';
    document.getElementById('sess-total').innerHTML = `<div class="meta" style="margin:0">
      <span>إجمالي الحصة (${durLabel(m)}):</span>
      <span>الأسرة <b>${money(p * m / 60, cur)}</b></span><span>المعلم <b>${money(c * m / 60, 'EGP')}</b></span>
      ${cur ? `<span class="owner-only">الهامش <b>${fmt(toEGP(p * m / 60, cur) - c * m / 60)} EGP</b></span>` : ''}</div>`;
  };
  window._setDur = m => { durIn.value = m; totals(); };
  hmD = attachHm(durIn, totals);
  let prevKind = $('kind').value;
  const kindChanged = () => {
    const k = $('kind').value;
    if (k === 'group') { closeModal(); return openGroupForm(null, { tutor_id: tuSel.value, subject: $('subject').value, day: $('date').value, students: stSel.value ? [stSel.value] : [] }); }
    const rep = document.getElementById('wrap_repeat'); if (rep) rep.classList.toggle('hidden', k !== 'regular');
    if (k === 'revision' && !s && Number(durIn.value) === 60) durIn.value = 120;
    const priceIn = $('student_price');
    if (k === 'trial') {
      if (!s || prevKind !== 'trial') { durIn.value = 30; priceIn.value = 0; $('tutor_cost_egp').value = 0; } // التجريبية مجانية للطرفين
      priceIn.readOnly = true;
      document.getElementById('hint_student_price').textContent = 'مجانية للأسرة';
      document.getElementById('hint_tutor_cost_egp') || document.getElementById('wrap_tutor_cost_egp').insertAdjacentHTML('beforeend', '<div class="hint" id="hint_tutor_cost_egp"></div>');
      document.getElementById('hint_tutor_cost_egp').textContent = 'التجريبية مجانية للمعلمة كمان (0) — اكتب أجر الساعة بس لو اتفقنا إنها هتتحاسب عليها.';
    } else {
      priceIn.readOnly = false;
      if (prevKind === 'trial') { const st = byId(state.students, stSel.value), t0 = byId(state.tutors, tuSel.value); priceIn.value = st?.default_price ?? ''; if (Number($('tutor_cost_egp').value) === 0 && t0?.default_rate_egp != null) $('tutor_cost_egp').value = t0.default_rate_egp; if (Number(durIn.value) === 30) durIn.value = k === 'revision' ? 120 : 60; }
      const h = document.getElementById('hint_tutor_cost_egp'); if (h) h.textContent = '';
      updateHints(false);
    }
    prevKind = k;
    totals();
  };
  $('kind').addEventListener('change', kindChanged);
  ['input', 'change'].forEach(ev => [durIn, $('student_price'), $('tutor_cost_egp')].forEach(el => el.addEventListener(ev, totals)));
  // 📒 ذاكرة الأسعار: آخر سعر اتفقنا عليه بين الطالب ده والمعلم ده (+ أسعار المعلم لنفس الصف)
  document.getElementById('sess-total').insertAdjacentHTML('beforebegin', '<div id="price-memo" class="small mb"></div>');
  let _pm = null, _pmKey = '';
  const memoRender = () => {
    window._pmWarn = ''; const el = document.getElementById('price-memo'); if (!el) return;
    if (!_pm || $('kind').value === 'trial') { el.innerHTML = ''; return; }
    const cur = { sp: Number($('student_price').value), tc: Number($('tutor_cost_egp').value) }, cy = byId(state.families, byId(state.students, stSel.value)?.family_id)?.currency || '';
    const last = (_pm.pair || [])[0], plan = _pm.plan;
    const ref = plan && plan.tutor_rate != null ? { tc: Number(plan.tutor_rate), sp: plan.student_price != null ? Number(plan.student_price) : null, src: 'الخطة' } : last ? { tc: Number(last.tutor_cost), sp: Number(last.student_price), src: 'آخر حصة ' + fmtShortDate(last.last_at) } : null;
    const lines = [];
    if ((_pm.pair || []).length) lines.push(`📒 <b>اتعاملنا قبل كده:</b> ${_pm.pair.slice(0, 4).map(x => `${fmt(x.tutor_cost)} ج للمعلم / ${fmt(x.student_price, 2)} ${esc(cy)} للأسرة <span class="sub">(${x.n} ${x.n == 1 ? 'حصة' : 'حصص'}، آخرها ${fmtShortDate(x.last_at)}${x.tentative ? ' · مؤقت' : ''})</span>`).join(' · ')}${_pm.pair.length > 1 ? ' <b class="warn-txt">— فيه أكتر من سعر!</b>' : ''}`);
    else if ((_pm.same_grade || []).length) lines.push(`📒 <b>أول مرة مع المعلم ده.</b> بياخد في نفس الصف: ${_pm.same_grade.slice(0, 3).map(x => `${fmt(x.tutor_cost)} ج <span class="sub">(${x.students} ${x.students == 1 ? 'طالب' : 'طلاب'})</span>`).join(' · ')}`);
    const warn = [];
    if (ref && cur.tc && Math.abs(cur.tc - ref.tc) > 0.01) warn.push(`أجر المعلم ${fmt(cur.tc)} ≠ ${fmt(ref.tc)} (${ref.src})`);
    if (ref && ref.sp != null && cur.sp && Math.abs(cur.sp - ref.sp) > 0.01) warn.push(`سعر الأسرة ${fmt(cur.sp, 2)} ≠ ${fmt(ref.sp, 2)} (${ref.src})`);
    if (warn.length) lines.push(`<span class="neg">⚠️ ${warn.join(' · ')} — اتأكد إن ده سعر متفق عليه جديد</span> <button type="button" class="btn btn-ghost sm" onclick="_pmUse()">استخدم ${ref.src === 'الخطة' ? 'سعر الخطة' : 'آخر سعر'}</button>`);
    el.innerHTML = lines.length ? `<div class="card item" style="padding:8px 10px">${lines.join('<div class="mt"></div>')}</div>` : '';
    window._pmWarn = warn.length ? warn.join('\n') : '';
    window._pmUse = () => { if (ref.tc) $('tutor_cost_egp').value = ref.tc; if (ref.sp != null) $('student_price').value = ref.sp; totals(); memoRender(); };
  };
  const memoLoad = async () => {
    const k = stSel.value + '|' + tuSel.value; if (!stSel.value || !tuSel.value) { _pm = null; memoRender(); return; }
    if (k === _pmKey) return memoRender(); _pmKey = k;
    try { const { data } = await sb.rpc('price_memory', { p_student: stSel.value, p_tutor: tuSel.value }); if (k !== _pmKey) return; _pm = data;
      // مفيش خطة بس اتعاملنا قبل كده → نملا بآخر سعر بدل سعر المعلم الافتراضي
      if (!s && data && !data.plan && (data.pair || []).length && $('kind').value !== 'trial') { const l = data.pair[0]; $('tutor_cost_egp').value = l.tutor_cost; if (l.student_price != null) $('student_price').value = l.student_price; totals(); }
    } catch (e) { _pm = null; }
    memoRender();
  };
  stSel.addEventListener('change', () => setTimeout(memoLoad, 0)); tuSel.addEventListener('change', () => setTimeout(memoLoad, 0));
  ['input', 'change'].forEach(ev => [$('student_price'), $('tutor_cost_egp')].forEach(el => el.addEventListener(ev, memoRender)));
  setTimeout(memoLoad, 0);

  const applyPlan = (p) => {
    $('subject').value = p.subject;
    if (p.tutor_id) {
      tuSel.value = p.tutor_id;
      const t = byId(state.tutors, p.tutor_id);
      if ($('kind').value === 'trial') $('tutor_cost_egp').value = 0;
      else if (p.tutor_rate_egp != null) $('tutor_cost_egp').value = p.tutor_rate_egp;
      else if (t && t.default_rate_egp != null) $('tutor_cost_egp').value = t.default_rate_egp;
    }
    if (p.student_price != null && $('kind').value !== 'trial') $('student_price').value = p.student_price;
    else if ($('kind').value !== 'trial') { const st0 = byId(state.students, stSel.value); if (st0?.default_price != null) $('student_price').value = st0.default_price; }
    if (p.meeting_link && !$('meeting_link').value) $('meeting_link').value = p.meeting_link;
    document.querySelectorAll('#plan-picks .stu').forEach(b => b.classList.toggle('picked', b.dataset.pid === p.id));
    totals();
  };
  window._applyPlan = (pid) => applyPlan(state.plans.find(x => x.id === pid));
  const renderPicks = (auto) => {
    const ps = plansOf(stSel.value);
    document.getElementById('plan-picks').innerHTML = ps.length
      ? '<span class="sub small" style="align-self:center">اختار المادة:</span>' + ps.map(p => `<button type="button" class="stu" data-pid="${esc(p.id)}" onclick="_applyPlan(${jsq(p.id)})">${esc(planLabel(p))}</button>`).join('')
      : '';
    if (auto && ps.length === 1) applyPlan(ps[0]);
  };
  const updateHints = (fill) => {
    const st = byId(state.students, stSel.value);
    const fam = st ? byId(state.families, st.family_id) : null;
    document.getElementById('hint_student_price').textContent = fam ? `${fam.currency} في الساعة` : 'بعملة الأسرة';
    if (fill && st && st.default_price != null && $('kind').value !== 'trial') $('student_price').value = st.default_price;
    if ($('kind').value === 'trial') document.getElementById('hint_student_price').textContent = 'مجانية للأسرة';
    totals();
  };
  stSel.addEventListener('change', () => { updateHints(true); renderPicks(true); });
  tuSel.addEventListener('change', () => {
    const t = byId(state.tutors, tuSel.value);
    const pr = plansOf(stSel.value).find(p => p.tutor_id === tuSel.value && p.tutor_rate_egp != null);
    if ($('kind').value === 'trial') $('tutor_cost_egp').value = 0;
    else if (pr) $('tutor_cost_egp').value = pr.tutor_rate_egp;
    else if (t && t.default_rate_egp != null) $('tutor_cost_egp').value = t.default_rate_egp;
    totals();
  });
  updateHints(!s && !!prefill.student_id);
  if (!s && prefill.tutor_id) { const t = byId(state.tutors, prefill.tutor_id); if (t?.default_rate_egp != null) $('tutor_cost_egp').value = t.default_rate_egp; totals(); }
  if (!s && $('kind').value === 'trial') { $('tutor_cost_egp').value = 0; totals(); } // التجريبية مجانية للطرفين
  renderPicks(false);
  if (prefill.plan_id) window._applyPlan(prefill.plan_id);
  if (prefill.duration) durIn.value = prefill.duration;
  if (prefill.intro) document.getElementById('modal-body').insertAdjacentHTML('afterbegin', prefill.intro);
  kindChanged();

  window._formSubmit = () => runSubmit(async () => {
    const st = byId(state.students, fv('student_id'));
    const fam = byId(state.families, st.family_id);
    const start = new Date(`${fv('date')}T${fv('time')}`);
    if (isNaN(start)) return formError('التاريخ أو الوقت غير صحيح');
    const dur = fnum('duration_minutes');
    if (!(dur >= 5 && dur <= 720)) return formError('المدة لازم تكون بين 5 دقايق و12 ساعة');
    const row = {
      kind: fv('kind'), student_id: st.id, tutor_id: fv('tutor_id'), subject: fv('subject') || null,
      scheduled_at: start.toISOString(), duration_minutes: dur,
      meeting_link: fv('meeting_link') || null, student_price: fnum('student_price'),
      student_currency: fam.currency, tutor_cost_egp: fnum('tutor_cost_egp'), notes: fv('notes') || null,
      family_block: fv('family_block') === '1',
    };
    if (!s && prefill.makeup_of) row.makeup_of = prefill.makeup_of;
    if (window._pmWarn && row.kind !== 'trial' && !confirm(`⚠️ السعر مختلف عن آخر اتفاق مع المعلم ده للطالب ده:\n${window._pmWarn}\n\nده سعر جديد متفق عليه فعلاً؟`)) return;
    if (row.kind === 'trial') row.student_price = 0;
    const n = s || row.kind !== 'regular' ? 1 : Number(fv('repeat') || 1);
    const rows = Array.from({ length: n }, (_, i) => ({ ...row, scheduled_at: new Date(start.getTime() + i * 7 * 864e5).toISOString() }));
    const conflicts = await findConflicts(rows, s?.id);
    if (conflicts.length) {
      const lines = conflicts.slice(0, 5).map(({ o }) => {
        const v = sessionView(o);
        return `• ${fmtShortDate(o.scheduled_at)} ${timeStr(new Date(o.scheduled_at))}–${timeStr(new Date(sEnd(o)))}: ${v.st?.name || ''} مع ${v.tu?.name || ''}`;
      }).join('\n');
      if (!confirm(`⚠️ فيه تعارض في المواعيد (نفس المعلم أو نفس الطالب):\n${lines}${conflicts.length > 5 ? `\n… و${conflicts.length - 5} كمان` : ''}\n\nتكمل الحفظ برضه؟`)) return;
    }
    if (s) {
      await q(sb.from('sessions').update(row).eq('id', s.id));
      showToast('تم حفظ التعديل ✓');
    } else {
      await q(sb.from('sessions').insert(rows));
      if (st.default_price == null && row.kind !== 'trial') await sb.from('students').update({ default_price: row.student_price }).eq('id', st.id);
      showToast(n > 1 ? `تمت إضافة ${n} حصص ✓` : 'تمت إضافة الحصة ✓');
      state.day = fv('date');
    }
    closeModal();
    if (!s && prefill.onDone) await prefill.onDone(rows);
    await refreshAll();
    if (!s && prefill.notify) newSessionNotices(rows);
  });
}

/* ----- عرض الأسبوع + متابعة خطة كل طالب ----- */
function weekStart(dayStr) { // الأسبوع يبدأ السبت
  const d = parseDay(dayStr); const back = (d.getDay() + 1) % 7; d.setDate(d.getDate() - back); return d;
}
async function loadWeek() {
  const from = weekStart(state.day), to = new Date(from.getTime() + 7 * 864e5);
  state.weekSessions = (await q(sb.from('sessions').select('*')
    .gte('scheduled_at', from.toISOString()).lt('scheduled_at', to.toISOString()).order('scheduled_at'))).filter(s => !isCleanup(s));
}
const norm = s => String(s || '').trim().replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase();
function weekCoverage() {
  const ws = (state.weekSessions || []).filter(s => !s.status.startsWith('cancelled') && s.kind !== 'trial');
  const rows = [];
  for (const p of state.plans) {
    if (!p.weekly_sessions) continue;
    const st = byId(state.students, p.student_id); if (!st) continue;
    const booked = ws.filter(s => s.student_id === p.student_id && norm(s.subject) === norm(p.subject)).length;
    rows.push({ p, st, fam: byId(state.families, st.family_id), booked, need: p.weekly_sessions });
  }
  return rows;
}
function renderWeek() {
  document.getElementById('day-input').value = state.day;
  const from = weekStart(state.day);
  const ws = state.weekSessions || [];
  const cov = weekCoverage();
  const missing = cov.filter(r => r.booked < r.need).sort((a, b) => (a.booked / a.need) - (b.booked / b.need));
  const totalNeed = cov.reduce((a, r) => a + r.need, 0), totalBooked = cov.reduce((a, r) => a + Math.min(r.booked, r.need), 0);
  const active = ws.filter(s => !s.status.startsWith('cancelled'));
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(from); d.setDate(d.getDate() + i); return d; });
  const showAll = state.covShowAll;
  document.getElementById('week-panel').innerHTML = `
    <div class="row-gap mb"><button class="btn btn-ghost sm" onclick="openFamilySchedules()">📋 جداول الأسر للأسبوع (رسائل جاهزة)</button>
      <button class="btn btn-ghost sm" onclick="openGroupNames()">🏷 أسماء الجروبات + مين بيدرّس مين</button></div>
    <div class="stats">
      <div class="card stat"><div class="v">${occurrences(active).length}</div><div class="l">حصص الأسبوع</div></div>
      <div class="card stat"><div class="v num">${fmt(occurrences(active).reduce((a, s) => a + sMins(s), 0) / 60, 1)}</div><div class="l">ساعة</div></div>
      <div class="card stat"><div class="v num">${totalNeed ? Math.round(totalBooked / totalNeed * 100) : 0}%</div><div class="l">من خطط الطلاب محجوزة</div></div>
      <div class="card stat"><div class="v">${occurrences(ws.filter(needsConfirm)).length}</div><div class="l">محتاجة تسجيل</div></div>
    </div>
    <div class="card item mb">
      <div class="item-head"><h3 style="margin:0">حصص ناقصة الأسبوع ده حسب خطة الطلاب (${missing.length})</h3></div>
      ${missing.length ? `<div class="cov-list">${(showAll ? missing : missing.slice(0, 8)).map(r => `
        <div class="cov-row">
          <div><b>${esc(r.st.name)}</b> <span class="sub small">${esc(r.fam?.name || '')}</span><div class="small">${esc(r.p.subject)}${r.p.tutor_id ? ' — ' + esc(byId(state.tutors, r.p.tutor_id)?.name || '') : ''}</div></div>
          <span class="num ${r.booked ? 'warn-txt' : 'neg'}">${r.booked} / ${r.need}</span>
          <button class="btn btn-ghost sm" onclick="openSessionForm(null, {student_id:${jsq(r.st.id)}, plan_id:${jsq(r.p.id)}, day:${jsq(dateStr(from) < todayStr() && todayStr() < dateStr(new Date(from.getTime() + 7 * 864e5)) ? todayStr() : dateStr(from))}})">+ احجز</button>
        </div>`).join('')}</div>
        ${missing.length > 8 ? `<button class="btn btn-ghost sm mt" onclick="state.covShowAll=!state.covShowAll; renderWeek()">${showAll ? 'عرض أقل' : `عرض الكل (${missing.length})`}</button>` : ''}`
        : `<p class="pos" style="margin:6px 0 0">✓ كل الحصص الأسبوعية المطلوبة في خطط الطلاب محجوزة.</p>`}
      <p class="sub small" style="margin:8px 0 0">بتتحسب من "المواد وعدد الحصص في الأسبوع" في ملف كل طالب، وبتتطابق باسم المادة.</p>
    </div>
    ${days.map(d => {
      const ds = dateStr(d);
      const list = occurrences(ws.filter(s => dateStr(new Date(s.scheduled_at)) === ds));
      const label = d.toLocaleDateString('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' });
      return `<div class="card item week-day ${ds === todayStr() ? 'is-today' : ''}">
        <div class="item-head">
          <a href="javascript:void(0)" class="item-title" onclick="setDayMode('day'); setDay(${jsq(ds)})">${label}${ds === todayStr() ? ' · النهارده' : ''}</a>
          <span class="row-gap" style="align-items:center"><span class="sub small">${list.length ? `${list.length} حصة · ${fmt(list.filter(s => s._members ? s._members.some(m => !isCancelled(m)) : !isCancelled(s)).reduce((a, s) => a + sMins(s), 0) / 60, 1)} ساعة` : 'فاضي'}</span>
          <button class="btn btn-ghost sm icon" title="حصة في اليوم ده" onclick="openSessionForm(null, {day:${jsq(ds)}})">+</button></span>
        </div>
        ${list.map(s => { const v = sessionView(s); const b = s.group_key ? groupStatus(s._members) : needsConfirm(s) ? { label: 'محتاجة تسجيل', cls: 'b-pending' } : STATUS[s.status];
          return `<button class="wk-row" onclick="${s.group_key ? `openGroupActions(${jsq(s.group_key)})` : `openSessionForm(${jsq(s.id)})`}">
            <span class="num"><b>${timeStr(new Date(s.scheduled_at))}</b> <span class="sub small">${durLabel(sMins(s))}</span></span>
            <span>${s.group_key ? `👥 ${esc(s.group_name || 'مجموعة')} <span class="sub small">(${esc(groupNames(s._members))})</span>` : esc(v.st?.name || '') + ' ' + kindBadge(s)} <span class="sub small">${esc(s.subject || '')}${s.group_key ? '' : enTxt(s.student_id, s.subject)} · ${esc(v.tu?.name || '')}</span></span>
            <span class="badge ${b.cls}">${b.label}</span></button>`; }).join('')}
      </div>`;
    }).join('')}`;
}

/* ============================================================
   مركز الترحيل
   ============================================================ */
function setRelayFilter(k) { state.relayFilter = k; renderRelay(); }
const RELAY_CATS = { material: '📎 مواد / واجب', schedule: '🗓️ مواعيد / تأجيل', level: '📈 مستوى الطالب', complaint: '⚠️ شكوى / ملاحظة', other: '💬 أخرى' };
function relayTarget(r) { // الطلب رايح لمين؟
  return r.requested_by === 'tutor' ? 'parent' : r.requested_by === 'parent' ? 'tutor' : 'both';
}
function relayMessage(r, to) {
  const st = byId(state.students, r.student_id), tu = byId(state.tutors, r.tutor_id);
  const link = r.link ? `\n🔗 ${isStoredFile(r.link) ? (r._signed || '(افتح المهمة عشان يتعمل لينك الملف)') : linkHref(r.link)}` : '';
  if (to === 'parent') return `السلام عليكم ورحمة الله 🌷
${r.requested_by === 'tutor' ? `رسالة من ${tg(tu, 'معلمة', 'معلم')} ${st ? st.name : 'الطالب'}${r.category === 'material' ? ' (مواد للمذاكرة)' : ''}:` : `بخصوص ${st ? st.name : 'الطالب'}:`}
${r.description}${link}
${SIGN_F}`;
  return `${greetTutor(tu?.name)}
${r.requested_by === 'parent' ? `رسالة من ولي أمر ${st ? st.name : 'الطالب'}:` : `بخصوص ${st ? st.name : 'الطالب'}:`}
${r.description}${link}
${SIGN_T}`;
}
// ملفات المعلمين المرفوعة: اللينك اللي بيتبعت للأسرة بيشتغل 7 أيام
const isStoredFile = l => /^storage:materials\//.test(l || '');
async function signedFile(link, secs = 7 * 864e2 * 10) {
  const { data, error } = await sb.storage.from('materials').createSignedUrl(link.replace(/^storage:materials\//, ''), secs);
  if (error) throw error; return data.signedUrl;
}
async function openRelayFile(id) {
  const r = state.relay.find(x => x.id === id); if (!r) return;
  try { window.open(await signedFile(r.link, 600), '_blank', 'noopener'); } catch (e) { showToast(dbError(e), true); }
}
async function openRelayDeliver(id) {
  const r = state.relay.find(x => x.id === id); if (!r) return;
  if (isStoredFile(r.link) && !r._signed) { try { r._signed = await signedFile(r.link); } catch (e) { showToast(dbError(e), true); } }
  const st = byId(state.students, r.student_id), fam = st ? byId(state.families, st.family_id) : null, tu = byId(state.tutors, r.tutor_id);
  const to = relayTarget(r);
  const blocks = [];
  if (to !== 'tutor') blocks.push(msgBlock('لولي الأمر', relayMessage(r, 'parent'), { group: fam?.whatsapp_group, phone: fam?.whatsapp, country: fam?.country, editFamily: fam?.id }));
  if (to !== 'parent') blocks.push(tu ? msgBlock('للمعلم', relayMessage(r, 'tutor'), { group: tu.whatsapp_group, phone: tu.phone, editTutor: tu.id })
    : `<div class="card item sub small">حدد المعلم في المهمة عشان نجهّز رسالته — <a href="javascript:void(0)" onclick="openRelayForm(null, ${jsq(r.id)})">تعديل</a></div>`);
  openModal('توصيل للطرف التاني', `<div class="list">${blocks.join('')}</div>
    <div class="modal-foot"><button class="btn btn-ok" onclick="closeModal(); setRelay(${jsq(r.id)},'done')">✓ اتوصّلت — اقفل المهمة</button></div>`);
  document.querySelectorAll('.msg-item').forEach(d => d.open = true);
}
function renderRelay() {
  const pending = state.relay.filter(r => r.status !== 'done');
  const cnt = document.getElementById('relay-count');
  cnt.textContent = pending.length; cnt.classList.toggle('hidden', !pending.length);
  document.getElementById('relay-filters').innerHTML = [['pending', `مفتوحة (${pending.length})`], ['done', 'منتهية'], ['all', 'الكل']]
    .map(([k, l]) => `<button class="chip ${state.relayFilter === k ? 'active' : ''}" onclick="setRelayFilter('${k}')">${l}</button>`).join('');
  const list = state.relay.filter(r => state.relayFilter === 'all' || (state.relayFilter === 'done' ? r.status === 'done' : r.status !== 'done'));
  const el = document.getElementById('relay-list');
  if (!list.length) {
    el.innerHTML = `<div class="card empty">${state.relayFilter === 'pending' ? 'مفيش مهام مفتوحة 👌' : 'لا توجد مهام.'}<br>
      <span class="small">سجّل هنا أي حاجة لازم تتوصل بين ولي الأمر والمعلم (مواد، تأجيل، ملاحظات) — وبعدين "📲 توصيل" بيجهّز الرسالة للطرف التاني.</span></div>`;
    return;
  }
  el.innerHTML = list.map(r => {
    const st = byId(state.students, r.student_id);
    const fam = st ? byId(state.families, st.family_id) : null;
    const tu = byId(state.tutors, r.tutor_id);
    const done = r.status === 'done';
    const age = (Date.now() - new Date(r.created_at)) / 3600e3;
    return `<div class="card item ${!done && age > 24 ? 's-confirm' : ''}">
      <div class="item-head">
        <div>
          <div class="item-title">${esc(REQUESTERS[r.requested_by] || r.requested_by)} ← ${relayTarget(r) === 'parent' ? 'ولي الأمر' : relayTarget(r) === 'tutor' ? 'المعلم' : 'الطرفين'}${st ? ` · ${esc(st.name)}` : ''}</div>
          <div class="sub small">${r.category ? RELAY_CATS[r.category] + ' · ' : ''}${esc(fam?.name || '')}${tu ? ' · ' + esc(tu.name) : ''} · ${ago(r.created_at)}${!done && age > 24 ? ' · <span class="warn-txt">متأخرة</span>' : ''}</div>
        </div>
        <span class="badge ${done ? 'b-done' : 'b-pending'}">${done ? 'اتوصّلت' : 'مفتوحة'}</span>
      </div>
      <div class="mt" style="white-space:pre-wrap">${esc(r.description)}</div>
      ${r.link ? (isStoredFile(r.link) ? `<div class="mt"><a href="javascript:void(0)" onclick="openRelayFile(${jsq(r.id)})">📎 افتح الملف ↗</a></div>` : `<div class="mt"><a href="${esc(linkHref(r.link))}" target="_blank" rel="noopener">📎 المرفق ↗</a></div>`) : ''}
      <div class="actions">
        ${done ? `<button class="btn btn-ghost sm" onclick="setRelay(${jsq(r.id)},'pending')">إعادة فتح</button>`
               : `<button class="btn btn-wa sm" onclick="openRelayDeliver(${jsq(r.id)})">📲 توصيل</button>
                  <button class="btn btn-ok sm" onclick="setRelay(${jsq(r.id)},'done')">✓ تم</button>`}
        <button class="btn btn-ghost sm" onclick="openRelayForm(null, ${jsq(r.id)})">تعديل</button>
        ${isAdmin ? `<button class="btn btn-danger sm" onclick="confirmDelete('هذه المهمة', () => q(sb.from('relay_tasks').delete().eq('id', ${jsq(r.id)})))">حذف</button>` : ''}
      </div>
    </div>`;
  }).join('');
}
async function setRelay(id, status) {
  try {
    await q(sb.from('relay_tasks').update({ status, resolved_at: status === 'done' ? new Date().toISOString() : null }).eq('id', id));
    showToast(status === 'done' ? 'تم ✓' : 'أُعيد فتحها');
    await refreshAll();
  } catch (e) { showToast(dbError(e), true); }
}
function openRelayForm(prefill, id) {
  const r = id ? state.relay.find(x => x.id === id) : null;
  const v = r || prefill || {};
  const fields = [
    [{ name: 'requested_by', label: 'جاي من', type: 'select', required: true, value: v.requested_by || 'tutor',
       options: Object.entries(REQUESTERS).map(([k, l]) => ({ v: k, l })) },
     { name: 'category', label: 'النوع', type: 'select', value: v.category || 'material', options: Object.entries(RELAY_CATS).map(([k, l]) => ({ v: k, l })) }],
    { name: 'student_id', label: 'الطالب', type: 'select', searchable: true, placeholder: '— بدون —', options: studentOptions(), value: v.student_id },
    { name: 'tutor_id', label: 'المعلم', type: 'select', searchable: true, placeholder: '— بدون —', options: tutorOptions(), value: v.tutor_id },
    { name: 'description', label: 'المطلوب توصيله', type: 'textarea', required: true, value: v.description,
      placeholder: 'مثال: الشيت ده مراجعة الوحدة التانية، يتحل قبل حصة الخميس' },
    { name: 'link', label: 'رابط مرفق (اختياري)', type: 'url', value: v.link, placeholder: 'لينك Google Drive / ملف / صورة' },
  ];
  openModal(r ? 'تعديل مهمة ترحيل' : 'مهمة ترحيل جديدة', formHtml(fields, 'حفظ'));
  const stSel = document.getElementById('f_student_id'), tuSel = document.getElementById('f_tutor_id');
  stSel.addEventListener('change', () => { // اقترح المعلم من خطة الطالب
    const ps = plansOf(stSel.value).filter(p => p.tutor_id);
    if (!tuSel.value && ps.length === 1) tuSel.value = ps[0].tutor_id;
  });
  window._formSubmit = () => runSubmit(async () => {
    const row = { requested_by: fv('requested_by'), category: fv('category'), student_id: fv('student_id') || null,
      tutor_id: fv('tutor_id') || null, description: fv('description'), link: fv('link') || null };
    let saved;
    if (r) { await q(sb.from('relay_tasks').update(row).eq('id', r.id)); }
    else { [saved] = await q(sb.from('relay_tasks').insert({ ...row, session_id: v.session_id || null }).select()); }
    closeModal(); showToast('تم الحفظ ✓'); await refreshAll();
    if (saved) openRelayDeliver(saved.id);
  });
}

// أدوات الجدول الأقل استخداماً — في قايمة واحدة بدل 7 زراير فوق الحصص
function dayTools() {
  actionSheet('🧰 أدوات الجدول', [
    { i: '👪', l: 'جداول الأسر', sub: 'رسالة مواعيد اليوم لكل أسرة', fn: openFamilyDaySchedules },
    { i: '📋', l: 'جداول المعلمين', sub: 'رسالة مواعيد اليوم لكل معلم', fn: openTutorSchedules },
    { i: '🧾', l: 'كشوف المعلمين للأسبوع', fn: openWeeklyTutorStatements },
    { i: '🔎', l: 'مين فاضي؟', sub: 'المعلمين الفاضيين في ميعاد أو في الأسبوع', fn: () => openFreeFinder() },
    { i: '📆', l: 'قفل الشهر', sub: 'مراجعة قبل الفواتير وتحويل المعلمين', fn: () => openMonthClose() },
    { i: '📥', l: 'تصدير الشهر (Excel)', fn: openMonthExport },
  ]);
}
