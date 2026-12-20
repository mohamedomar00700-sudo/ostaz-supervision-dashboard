// js/core.js — الإعدادات العامة، الأدوات المشتركة، النوافذ والفورمات، تحميل البيانات
// (جزء من app.js القديم — الملفات بتتحمّل بالترتيب في index.html وكلها بتشارك نفس النطاق العام)
/* ============================================================
   لوحة إشراف أكاديمية أستاذ أونلاين — متصلة بـ Supabase
   ============================================================ */
const SUPABASE_URL = "https://jdddypykpsrxezfepacf.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpkZGR5cHlrcHNyeGV6ZmVwYWNmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA0MTY1MDMsImV4cCI6MjEwNTk5MjUwM30.7MNFEMjXIHP5z29DBpO_KNlM6sPCijSwaihsFqvxhs4";

if (!window.supabase) {
  document.body.innerHTML = '<div style="padding:40px;text-align:center;font-family:sans-serif;direction:rtl">'
    + '<h2>تعذر تحميل مكتبة الاتصال بقاعدة البيانات</h2>'
    + '<p style="color:#888">تأكد من اتصالك بالإنترنت وحدّث الصفحة.</p></div>';
  throw new Error('Supabase JS failed to load');
}
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/* ---------------- ثوابت ---------------- */
const COUNTRIES = {
  'السعودية': { cur: 'SAR', tz: 'Asia/Riyadh', code: '966', flag: '🇸🇦', tzName: 'السعودية' },
  'الإمارات': { cur: 'AED', tz: 'Asia/Dubai', code: '971', flag: '🇦🇪', tzName: 'الإمارات' },
  'مصر':      { cur: 'EGP', tz: 'Africa/Cairo', code: '20', flag: '🇪🇬', tzName: 'مصر' },
};
const CURRENCIES = ['SAR', 'AED', 'EGP'];
const CURRICULA = { arabic: 'حكومي / عربي', languages: 'لغات', international: 'دولي / أمريكي' };
const GRADES = ['KG1', 'KG2', 'الصف الأول الابتدائي', 'الصف الثاني الابتدائي', 'الصف الثالث الابتدائي',
  'الصف الرابع الابتدائي', 'الصف الخامس الابتدائي', 'الصف السادس الابتدائي', 'الصف الأول المتوسط/الإعدادي',
  'الصف الثاني المتوسط/الإعدادي', 'الصف الثالث المتوسط/الإعدادي', 'الصف الأول الثانوي', 'الصف الثاني الثانوي',
  'الصف الثالث الثانوي', 'IGCSE', 'American Diploma', 'IB', 'جامعي'];
const STATUS = {
  scheduled: { label: 'مجدولة', cls: 'b-scheduled' },
  in_progress: { label: 'جارية', cls: 'b-in_progress' },
  done: { label: 'تمت', cls: 'b-done' },
  cancelled_by_student: { label: 'ألغاها الطالب', cls: 'b-cancel' },
  cancelled_by_tutor: { label: 'ألغاها المعلم', cls: 'b-cancel' },
  cancelled_by_academy: { label: 'ألغتها الأكاديمية', cls: 'b-cancel' },
};
// إلغاءات "تنظيف" (جدول قديم، تكرار، تسجيل غلط…) مش إلغاءات حقيقية: ما تتحسبش في التقارير ولا تظهر في الجدول
const CLEANUP_REASONS = new Set(['جدول قديم', 'دمج', 'تصحيح', 'مش في حساب المعلمة', 'اتسجلت بالغلط', 'اتسجلت مرتين بالغلط', 'متسجلة مرتين بالغلط', 'تصحيح / متسجلة بالغلط']);
const isCleanup = s => s.status === 'cancelled_by_academy' && CLEANUP_REASONS.has(String(s.cancel_reason || '').trim());
const REQUESTERS = { parent: 'ولي الأمر', tutor: 'المعلم', supervisor: 'المشرف' };
const CAIRO_TZ = 'Africa/Cairo';

/* ---------------- الحالة العامة ---------------- */
let currentUser = null, currentSupervisor = null, isSignUpMode = false;
let isAdmin = false;
let currentTab = 'daily';
const state = {
  families: [], students: [], tutors: [], subjects: [], plans: [], fx: {}, famBal: {}, tutBal: {},
  daySessions: [], weekSessions: [], dayMode: 'day', relay: [], relayFilter: 'pending', dayFilter: 'all',
  day: todayStr(), fin: null,
};
const byId = (arr, id) => arr.find(x => x.id === id);

/* ---------------- أدوات مساعدة ---------------- */
function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function jsq(v) { return esc(JSON.stringify(v)); } // آمن داخل onclick="..."
function fmt(n, d = 0) {
  const x = Number(n || 0);
  return x.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: d || (Number.isInteger(x) ? 0 : 2) });
}
function money(n, cur) { return `${fmt(n, 2)} ${cur || ''}`.trim(); }
function pad(n) { return String(n).padStart(2, '0'); }
function todayStr() { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function dateStr(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function timeStr(d) { return `${pad(d.getHours())}:${pad(d.getMinutes())}`; }
function parseDay(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
function fmtTime(iso, tz) {
  return new Date(iso).toLocaleTimeString('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit', timeZone: tz || undefined });
}
function fmtDate(iso, tz) {
  return new Date(iso).toLocaleDateString('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', timeZone: tz || undefined });
}
function fmtShortDate(iso) {
  return new Date(iso).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric' });
}
function relDayLabel(iso, tz) {
  const opt = { timeZone: tz || undefined, year: 'numeric', month: '2-digit', day: '2-digit' };
  const f = d => new Intl.DateTimeFormat('en-CA', opt).format(d);
  const target = f(new Date(iso));
  const now = new Date();
  if (target === f(now)) return 'اليوم';
  if (target === f(new Date(now.getTime() + 864e5))) return 'غدًا';
  return fmtDate(iso, tz);
}
function ago(iso) {
  const m = Math.round((Date.now() - new Date(iso)) / 60000);
  if (m < 1) return 'الآن';
  if (m < 60) return `منذ ${m} دقيقة`;
  const h = Math.round(m / 60);
  if (h < 24) return `منذ ${h} ساعة`;
  return fmtShortDate(iso);
}
function waNumber(raw, country) {
  let d = String(raw || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('00')) d = d.slice(2);
  const c = COUNTRIES[country];
  if (d.startsWith('0') && c) d = c.code + d.slice(1);
  return d;
}
function cleanGroup(v) {
  if (!v) return null;
  const m = String(v).match(/chat\.whatsapp\.com\/([A-Za-z0-9]+)/);
  return m ? 'https://chat.whatsapp.com/' + m[1] : v.trim();
}
async function copyAndOpen(text, url) {
  await copyText(text, 'تم نسخ الرسالة ✓ الصقها في الجروب');
  window.open(url, '_blank', 'noopener');
}
const SUBJECT_LIST = ['رياضيات', 'علوم', 'إنجليزي', 'عربي', 'فيزياء', 'كيمياء', 'أحياء', 'تأسيس إنجليزي', 'تأسيس عربي', 'دراسات اجتماعية', 'تربية إسلامية', 'فرنساوي'];
function plansOf(studentId) { return state.plans.filter(p => p.student_id === studentId); }
function planLabel(p, withTutor = true) {
  const t = p.tutor_id ? byId(state.tutors, p.tutor_id) : null;
  return `${p.subject}${p.weekly_sessions ? ` ×${p.weekly_sessions}` : ''}${withTutor ? ` — ${t ? t.name : 'بدون معلم'}` : ''}`;
}
function fxRate(cur) { return Number(state.fx[cur] ?? (cur === 'EGP' ? 1 : 0)); }
function toEGP(amount, cur) { return Number(amount || 0) * fxRate(cur); }

function showToast(msg, isError) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.toggle('error', !!isError);
  t.classList.add('show');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('show'), isError ? 4000 : 2000);
}
function dbError(err) {
  console.error(err);
  const m = err?.message || String(err);
  if (err?.code === '23503' || /foreign key/i.test(m)) return 'لا يمكن الحذف لوجود بيانات مرتبطة (حصص أو مدفوعات). احذفها أولاً أو اتركه كما هو.';
  if (err?.code === '42501' || /row-level security|permission/i.test(m)) return 'ليس لديك صلاحية لهذا الإجراء.';
  return 'حصل خطأ: ' + m;
}
function setLoading(on) { document.getElementById('loading').classList.toggle('hidden', !on); }
async function copyText(text, okMsg) {
  try { await navigator.clipboard.writeText(text); showToast(okMsg || 'تم النسخ ✓'); }
  catch (e) {
    const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta);
    ta.select(); document.execCommand('copy'); ta.remove(); showToast(okMsg || 'تم النسخ ✓');
  }
}

/* ============================================================
   قائمة اختيار بالبحث (بديل للـ select العادي)
   ============================================================ */
// "عبد الرحمن" و"عبدالرحمن" نفس الاسم في البحث (المشرفين بيكتبوها بالطريقتين)
const normAr = s => String(s || '').toLowerCase().replace(/[إأآا]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[ًٌٍَُِّْـ]/g, '').replace(/\s+/g, ' ').replace(/(^|\s)عبد\s+(?=\S)/g, '$1عبد').trim();
function tutorOptions() {
  return state.tutors.map(t => {
    const subs = [...new Set(state.subjects.filter(x => x.tutor_id === t.id).map(x => x.subject))].join('، ');
    return { v: t.id, l: t.name + ((t.subject_label || subs) ? ` — ${t.subject_label || subs}` : '') };
  });
}
function makeSearchable(sel) {
  if (sel._combo) return;
  const items = [...sel.options].filter(o => o.value).map(o => ({
    v: o.value, l: o.textContent, g: o.parentElement.tagName === 'OPTGROUP' ? o.parentElement.label : '',
  }));
  items.forEach(it => { it.n = normAr(it.l + ' ' + it.g); it.nl = normAr(it.l); });
  const wrap = document.createElement('div'); wrap.className = 'combo';
  sel.parentNode.insertBefore(wrap, sel); wrap.appendChild(sel);
  sel.classList.add('combo-native'); sel.tabIndex = -1;
  const inp = document.createElement('input');
  inp.className = 'input combo-input'; inp.type = 'text'; inp.autocomplete = 'off';
  inp.placeholder = '🔍 ' + (sel.options[0] && !sel.options[0].value ? sel.options[0].textContent : 'ابحث…');
  const clear = document.createElement('button'); clear.type = 'button'; clear.className = 'combo-clear'; clear.textContent = '✕'; clear.tabIndex = -1;
  const list = document.createElement('div'); list.className = 'combo-list hidden';
  wrap.append(inp, clear, list);
  let active = -1, shown = [];
  const labelOf = v => { const it = items.find(i => i.v === v); return it ? (it.g ? `${it.l} · ${it.g}` : it.l) : ''; };
  const sync = () => { inp.value = labelOf(sel.value); clear.classList.toggle('hidden', !sel.value); };
  const desc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
  Object.defineProperty(sel, 'value', { get() { return desc.get.call(this); }, set(v) { desc.set.call(this, v); sync(); } });
  const render = () => {
    const qn = normAr(inp.value === labelOf(sel.value) ? '' : inp.value);
    const words = qn.split(' ').filter(Boolean);
    const score = it => { // الاسم نفسه الأول، بعدين اسم الأسرة/المجموعة
      if (!words.length) return 0;
      if (it.nl.startsWith(qn)) return 0;
      if (words.every(w => it.nl.includes(w))) return 1;
      if (words.some(w => it.nl.split(' ').some(t => t.startsWith(w)))) return 2;
      return 3;
    };
    shown = items.filter(it => words.every(w => it.n.includes(w))).map((it, i) => ({ it, sc: score(it), i }))
      .sort((a, b) => a.sc - b.sc || a.i - b.i).map(x => x.it).slice(0, 60);
    active = shown.length ? 0 : -1;
    list.innerHTML = shown.map((it, i) => `<div class="combo-item ${i === active ? 'on' : ''} ${it.v === sel.value ? 'sel' : ''}" data-i="${i}">
      <div>${esc(it.l)}</div>${it.g ? `<div class="sub small">${esc(it.g)}</div>` : ''}</div>`).join('')
      || '<div class="combo-empty sub small">مفيش نتايج</div>';
    list.classList.remove('hidden');
  };
  const pick = it => { desc.set.call(sel, it.v); sync(); list.classList.add('hidden'); sel.dispatchEvent(new Event('change', { bubbles: true })); };
  inp.addEventListener('focus', () => { inp.select(); render(); });
  inp.addEventListener('input', render);
  inp.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); if (!shown.length) return;
      active = (active + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length;
      list.querySelectorAll('.combo-item').forEach((el, i) => el.classList.toggle('on', i === active));
      list.querySelector('.combo-item.on')?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') { if (!list.classList.contains('hidden') && shown[active]) { e.preventDefault(); pick(shown[active]); } }
    else if (e.key === 'Escape') { e.stopPropagation(); list.classList.add('hidden'); sync(); }
  });
  list.addEventListener('mousedown', e => { const el = e.target.closest('.combo-item'); if (el) { e.preventDefault(); pick(shown[Number(el.dataset.i)]); } });
  inp.addEventListener('blur', () => setTimeout(() => { list.classList.add('hidden'); sync(); }, 120));
  clear.addEventListener('click', () => { desc.set.call(sel, ''); sync(); sel.dispatchEvent(new Event('change', { bubbles: true })); inp.focus(); });
  sel.addEventListener('invalid', () => inp.focus());
  sel._combo = true; sync();
}

/* ============================================================
   النافذة المنبثقة + نماذج الإدخال
   ============================================================ */
// قايمة "⋯ المزيد": الزراير الأقل استخداماً بتتجمع هنا عشان الكارت يفضل نضيف
function actionSheet(title, items) {
  window._acts = items.filter(Boolean);
  openModal(title, `<div class="list">${window._acts.map((x, i) => `<button class="wk-row${x.danger ? ' act-danger' : ''}" onclick="_actRun(${i})"><span class="act-ic">${x.i}</span><span><b>${esc(x.l)}</b>${x.sub ? `<br><span class="sub small">${esc(x.sub)}</span>` : ''}</span><span class="sub">‹</span></button>`).join('')}</div>`);
}
function _actRun(i) { const x = (window._acts || [])[i]; if (!x) return; closeModal(); setTimeout(x.fn, 30); }
function openModal(title, html) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = html;
  document.querySelectorAll('#modal-body select[data-search]').forEach(makeSearchable);
  document.getElementById('modal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}
function closeModal() {
  document.getElementById('modal').classList.add('hidden');
  document.body.style.overflow = '';
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

function fieldHtml(f) {
  const id = 'f_' + f.name;
  const req = f.required ? ' required' : '';
  const val = f.value ?? '';
  let input;
  if (f.type === 'select') {
    const opts = (f.options || []).map(o => {
      if (o.group) return `<optgroup label="${esc(o.group)}">` + o.items.map(i =>
        `<option value="${esc(i.v)}" ${String(i.v) === String(val) ? 'selected' : ''}>${esc(i.l)}</option>`).join('') + '</optgroup>';
      return `<option value="${esc(o.v)}" ${String(o.v) === String(val) ? 'selected' : ''}>${esc(o.l)}</option>`;
    }).join('');
    input = `<select id="${id}" name="${f.name}" class="input"${req}${f.searchable ? ' data-search="1"' : ''}>${f.placeholder ? `<option value="">${esc(f.placeholder)}</option>` : ''}${opts}</select>`;
  } else if (f.type === 'textarea') {
    input = `<textarea id="${id}" name="${f.name}" class="input" placeholder="${esc(f.placeholder || '')}"${req}>${esc(val)}</textarea>`;
  } else {
    const extra = f.type === 'number' ? ` step="${f.step || 'any'}" min="${f.min ?? 0}" inputmode="decimal"` : '';
    const list = f.list ? ` list="${id}_list"` : '';
    input = `<input id="${id}" name="${f.name}" type="${f.type || 'text'}" class="input" value="${esc(val)}" placeholder="${esc(f.placeholder || '')}"${extra}${list}${req}${f.readonly ? ' readonly' : ''}>`;
    if (f.list) input += `<datalist id="${id}_list">${f.list.map(x => `<option value="${esc(x)}">`).join('')}</datalist>`;
  }
  return `<div class="field" id="wrap_${f.name}"><label for="${id}">${esc(f.label)}${f.required ? ' *' : ''}</label>${input}${f.hint ? `<div class="hint" id="hint_${f.name}">${f.hint}</div>` : ''}</div>`;
}
function formHtml(fields, submitLabel, extraBottom = '') {
  const rows = fields.map(f => Array.isArray(f) ? `<div class="field-row">${f.map(fieldHtml).join('')}</div>` : fieldHtml(f)).join('');
  return `<form id="modal-form" onsubmit="event.preventDefault(); window._formSubmit && window._formSubmit()">
    ${rows}${extraBottom}
    <div id="form-error" class="err hidden"></div>
    <div class="modal-foot">
      <button type="submit" class="btn btn-brand" id="form-submit">${esc(submitLabel || 'حفظ')}</button>
      <button type="button" class="btn btn-ghost" onclick="closeModal()">إلغاء</button>
    </div></form>`;
}
function fv(name) { const el = document.getElementById('f_' + name); return el ? el.value.trim() : ''; }
function fnum(name) { const v = fv(name); return v === '' ? null : Number(v); }
function formError(msg) { const e = document.getElementById('form-error'); e.textContent = msg; e.classList.remove('hidden'); }
async function runSubmit(fn) {
  const btn = document.getElementById('form-submit');
  btn.disabled = true;
  try { await fn(); }
  catch (e) { formError(dbError(e)); }
  finally { if (btn) btn.disabled = false; }
}
async function confirmDelete(what, fn) {
  if (!confirm(`متأكد إنك عايز تحذف ${what}؟ لا يمكن التراجع.`)) return;
  try { await fn(); showToast('تم الحذف'); await refreshAll(); }
  catch (e) { showToast(dbError(e), true); }
}

/* ============================================================
   تحميل البيانات
   ============================================================ */
async function q(p) { const { data, error } = await p; if (error) throw error; return data; }

async function loadMasters() {
  const [families, students, tutors, subjects, fx, fb, tb, plans, act] = await Promise.all([
    q(sb.from('families').select('*').order('name')),
    q(sb.from('students').select('*').order('name')),
    q(sb.from('tutors').select('*').order('name')),
    q(sb.from('tutor_subjects').select('*')),
    q(sb.from('fx_rates').select('*')),
    q(sb.from('family_balances').select('*')),
    q(sb.from('tutor_balances').select('*')),
    q(sb.from('student_subjects').select('*').order('created_at')),
    fetchAll(() => sb.from('sessions').select('student_id,tutor_id,subject,status,family_block').in('status', ['done', 'scheduled']).gte('scheduled_at', new Date(Date.now() - 30 * 864e5).toISOString()).order('id')),
  ]);
  state.plans = plans;
  state.actPairs = act; // مين بيدرّس مين: حصص تمت آخر 30 يوم + الجاية
  const actDone = act.filter(x => x.status === 'done');
  state.act = { stu: new Set(actDone.map(x => x.student_id)), tut: new Set(actDone.map(x => x.tutor_id)) };
  state.families = families; state.students = students; state.tutors = tutors; state.subjects = subjects;
  state.fx = Object.fromEntries(fx.map(r => [r.currency, Number(r.rate_to_egp)]));
  state.fxRows = fx;
  state.famBal = Object.fromEntries(fb.map(r => [r.family_id, r]));
  state.dueAsOf = {}; // أي دفعة/حصة جديدة → نحسب "لحد آخر شهر" من جديد
  state.tutBal = Object.fromEntries(tb.map(r => [r.tutor_id, r]));
  state.mastersReady = true;
}
async function loadDay() {
  const start = parseDay(state.day), end = new Date(start.getTime() + 864e5);
  state.daySessions = (await q(sb.from('sessions').select('*')
    .gte('scheduled_at', start.toISOString()).lt('scheduled_at', end.toISOString())
    .order('scheduled_at'))).filter(s => !isCleanup(s));
  // ماترسمش الجدول قبل ما أسماء الطلاب والمعلمين تتحمّل، وإلا الحصص بتظهر ثانية "طالب محذوف" في أول فتح
  loadAcks().then(() => { if (currentTab === 'daily' && state.mastersReady) renderDaily(); }).catch(() => {});
}
// تأكيد التذكير من ولي الأمر والمعلم/ة + مين على البوابة
async function loadAcks() {
  const open = state.daySessions.filter(s => s.status === 'scheduled' || s.status === 'in_progress'), ids = open.map(s => s.id);
  if (!ids.length) { state.acks = new Set(); return; }
  const fams = [...new Set(open.map(s => byId(state.students, s.student_id)?.family_id).filter(Boolean))];
  const [acks, links] = await Promise.all([q(sb.from('session_acks').select('session_id,party').in('session_id', ids)),
    fams.length ? q(sb.from('parent_links').select('id,family_id').eq('revoked', false).in('family_id', fams)) : []]);
  const devs = links.length ? await q(sb.from('parent_push').select('link_id').in('link_id', links.map(l => l.id))) : [];
  state.acks = new Set(acks.map(a => a.session_id + '|' + a.party));
  state.parentDevices = {}; links.forEach(l => { state.parentDevices[l.family_id] = (state.parentDevices[l.family_id] || 0) + devs.filter(d => d.link_id === l.id).length; });
}
function ackLine(s, fam, tu) {
  if (!state.acks || !(s.status === 'scheduled' || s.status === 'in_progress') || sEnd(s) < Date.now()) return '';
  const pa = state.acks.has(s.id + '|parent'), ta = state.acks.has(s.id + '|tutor'), pd = fam ? state.parentDevices?.[fam.id] : 0;
  const p = pa ? '<span class="pos">✓ ولي الأمر أكّد</span>' : pd ? '<span class="warn-txt">⏳ ولي الأمر لسه ماأكدش</span>' : '<span class="sub">ولي الأمر مش على البوابة</span>';
  const t = ta ? '<span class="pos">✓ المعلم/ة أكّد</span>' : tu?.user_id ? '<span class="warn-txt">⏳ المعلم/ة لسه</span>' : '<span class="sub">المعلم/ة مش على البوابة</span>';
  return `<div class="small mt ack-line">🔔 ${p} · ${t}</div>`;
}
async function loadRelay() {
  state.relay = await q(sb.from('relay_tasks').select('*').order('created_at', { ascending: false }).limit(300));
}
async function loadUpcomingForAlerts() {
  const now = new Date();
  state.alertSessions = await q(sb.from('sessions').select('*').eq('status', 'scheduled')
    .gte('scheduled_at', new Date(now.getTime() - 3600e3).toISOString())
    .lte('scheduled_at', new Date(now.getTime() + 6 * 3600e3).toISOString()));
}

async function refreshAll() {
  setLoading(true);
  try {
    await Promise.all([loadMasters(), loadDay(), loadRelay(), loadAttention(), state.dayMode === 'week' ? loadWeek() : null]);
    if (currentTab === 'fin') await loadFinance(true);
    if (currentTab === 'admin') await loadSupervisorsList();
    if (currentTab === 'reports') loadReports();
    renderAll();
    if (alertsOn) loadUpcomingForAlerts().catch(() => {});
  } catch (e) { showToast(dbError(e), true); }
  finally { setLoading(false); }
}
let _refreshTimer = null;
function scheduleRefresh() {
  clearTimeout(_refreshTimer);
  _refreshTimer = setTimeout(() => {
    if (!document.getElementById('modal').classList.contains('hidden')) { scheduleRefresh(); return; }
    refreshAll();
  }, 700);
}
let realtimeChannel = null;
function subscribeRealtime() {
  if (realtimeChannel) return;
  realtimeChannel = sb.channel('ostaz-db')
    .on('postgres_changes', { event: '*', schema: 'public' }, () => scheduleRefresh())
    .subscribe();
}

function renderAll() {
  renderAttention(); renderDaily(); if (state.dayMode === 'week') renderWeek(); renderRelay(); renderFamilies(); renderTutors();
  if (currentTab === 'fin' && state.fin) renderFinance();
}

function switchTab(t) {
  currentTab = t;
  document.querySelectorAll('#tabs .tab').forEach(b => b.classList.toggle('active', b.dataset.tab === t));
  ['daily', 'relay', 'families', 'tutors', 'fin', 'reports', 'admin'].forEach(k =>
    document.getElementById('view-' + k).classList.toggle('hidden', k !== t));
  if (t === 'fin') loadFinance();
  if (t === 'admin') loadSupervisorsList();
  if (t === 'reports') loadReports();
  if (t === 'families' && !state.leads && !state._leadsLoading) { state._leadsLoading = true; loadLeads().finally(() => state._leadsLoading = false); }
  window.scrollTo(0, 0);
}

// u178: «9:00 ص» في عمود الوقت الضيق: الرقم كبير والـص/م صغيرة تحته علشان ما تخرجش برة الإطار
function timeHtml(t) { const m = String(t || '').match(/^(.*?)\s*(ص|م|AM|PM|am|pm)$/); return m ? `${esc(m[1])}<small class="ampm">${esc(m[2])}</small>` : esc(t); }
