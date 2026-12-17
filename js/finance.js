// js/finance.js — المالية والحسابات
// (جزء من app.js القديم — الملفات بتتحمّل بالترتيب في index.html وكلها بتشارك نفس النطاق العام)
/* ============================================================
   المالية
   ============================================================ */
const ACADEMY_START = new Date(2025, 5, 1); // أول شهر في الأكاديمية (يونيو 2025)
const acadStart = d => new Date(d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1, 8, 1); // السنة الدراسية بتبدأ سبتمبر (يوليو وأغسطس إجازة الصيف في آخرها)
const FIN_LBL = { this: 'الشهر ده', last: 'الشهر اللي فات', q: 'آخر 3 شهور', year: 'السنة دي', lastyear: 'السنة اللي فاتت', ayear: 'السنة الدراسية دي', lastayear: 'السنة الدراسية اللي فاتت', all: 'كل الفترة من أول الأكاديمية' };
function finRange() {
  const sel = document.getElementById('fin-period').value;
  const now = new Date(), Y = now.getFullYear(), M = now.getMonth();
  let from, to;
  if (sel === 'last') { from = new Date(Y, M - 1, 1); to = new Date(Y, M, 1); }
  else if (sel === 'q') { from = new Date(Y, M - 2, 1); to = new Date(Y, M + 1, 1); }
  else if (sel === 'year') { from = new Date(Y, 0, 1); to = new Date(Y, M + 1, 1); }
  else if (sel === 'lastyear') { from = new Date(Y - 1, 0, 1); to = new Date(Y, 0, 1); }
  else if (sel === 'ayear') { from = acadStart(now); to = new Date(Y, M + 1, 1); }
  else if (sel === 'lastayear') { from = addMonths(acadStart(now), -12); to = acadStart(now); }
  else if (sel === 'all') { from = new Date(ACADEMY_START.getTime()); to = new Date(Y, M + 1, 1); }
  else if (sel === 'custom') {
    const a = document.getElementById('fin-from').value, b = document.getElementById('fin-to').value;
    from = a ? parseDay(a) : new Date(Y, M, 1);
    to = b ? new Date(parseDay(b).getTime() + 864e5) : new Date(Y, M + 1, 1);
  } else { from = new Date(Y, M, 1); to = new Date(Y, M + 1, 1); }
  return { fromD: from, toD: to, from: dateStr(from), toIncl: dateStr(new Date(to.getTime() - 864e5)), sel };
}
function onFinPeriod() {
  const custom = document.getElementById('fin-period').value === 'custom';
  ['fin-from', 'fin-to'].forEach(i => document.getElementById(i).classList.toggle('hidden', !custom));
  if (custom && !document.getElementById('fin-from').value) {
    const r = finRange(); document.getElementById('fin-from').value = r.from; document.getElementById('fin-to').value = r.toIncl;
  }
  loadFinance();
}
const monthKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1);
async function loadFinance(silent) {
  const r = finRange();
  if (!silent) setLoading(true);
  try {
    const mFrom0 = addMonths(new Date(r.fromD.getFullYear(), r.fromD.getMonth(), 1), -24), mFrom = mFrom0 < ACADEMY_START ? mFrom0 : new Date(ACADEMY_START.getTime()); // لمقارنة الفترة اللي قبلها والسنة اللي فاتت
    const nowM = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const mTo = addMonths(r.toD > addMonths(nowM, 1) ? r.toD : addMonths(nowM, 1), -1); // لازم يغطي السنة الدراسية دي عشان المقارنة
    const [sessions, tx, payouts, expenses, monthly, history] = await Promise.all([
      fetchAll(() => sb.from('sessions').select('*').gte('scheduled_at', r.fromD.toISOString()).lt('scheduled_at', r.toD.toISOString()).order('id')),
      fetchAll(() => sb.from('family_transactions').select('*').gte('created_at', r.fromD.toISOString()).lt('created_at', r.toD.toISOString()).order('created_at', { ascending: false }).order('id')),
      fetchAll(() => sb.from('tutor_payouts').select('*').gte('created_at', r.fromD.toISOString()).lt('created_at', r.toD.toISOString()).order('created_at', { ascending: false }).order('id')),
      isAdmin ? q(sb.from('expenses').select('*').gte('period_month', dateStr(new Date(r.fromD.getFullYear(), r.fromD.getMonth(), 1))).lt('period_month', dateStr(r.toD)).order('period_month', { ascending: false }).order('paid_at', { ascending: false })) : [],
      isAdmin ? sb.rpc('finance_monthly', { p_from: dateStr(mFrom), p_to: dateStr(mTo) }).then(x => x.data || []) : [],
      isAdmin ? sb.from('finance_history').select('*').order('period_start').then(x => x.data || []) : [],
    ]);
    state.fin = { sessions, tx, payouts, expenses, monthly, history, range: r };
    state.collect = null;
    if (!state.finTab || (!isAdmin && ['expenses', 'monthly'].includes(state.finTab))) state.finTab = 'overview';
    renderFinance();
  } catch (e) { showToast(dbError(e), true); }
  finally { if (!silent) setLoading(false); }
}
// مجموع الشهور من الملخص الشهري لفترة [from, to)
function monthlySum(from, to) {
  const a = monthKey(from), b = monthKey(addMonths(to, -1)), z = { rev: 0, tc: 0, ex: 0, sal: 0, cin: 0, po: 0, h: 0, n: 0, months: 0, any: false };
  (state.fin.monthly || []).forEach(m => { const k = m.month.slice(0, 7); if (k >= a && k <= b) {
    z.rev += +m.revenue_egp; z.tc += +m.tutor_cost_egp; z.ex += +m.expenses_egp; z.sal += +m.salaries_egp; z.cin += +m.cash_in_egp; z.po += +m.payouts_egp; z.h += +m.hours; z.n += +m.sessions; z.months++;
    if (+m.sessions || +m.cash_in_egp || +m.expenses_egp) z.any = true; } });
  z.net = z.rev - z.tc - z.ex; z.cash = z.cin - z.po - z.ex;
  return z;
}
function finCompare() { // الفترة اللي قبلها بنفس الطول + نفس الفترة السنة اللي فاتت (بالشهور)
  const r = state.fin.range, f = new Date(r.fromD.getFullYear(), r.fromD.getMonth(), 1), t = r.toD.getDate() === 1 ? r.toD : addMonths(r.toD, 1);
  const len = (t.getFullYear() - f.getFullYear()) * 12 + t.getMonth() - f.getMonth();
  return { prev: monthlySum(addMonths(f, -len), f), ly: monthlySum(addMonths(f, -12), addMonths(t, -12)), len };
}
const deltaHtml = (cur, old, has, inverse) => {
  if (!has) return '<span class="sub">—</span>';
  if (!old) return cur ? '<span class="sub">جديد</span>' : '<span class="sub">—</span>';
  const p = (cur - old) / Math.abs(old) * 100, good = inverse ? p <= 0 : p >= 0;
  return `<span class="${good ? 'pos' : 'neg'}">${p >= 0 ? '▲' : '▼'} ${Math.abs(p) >= 100 ? Math.round(Math.abs(p)) : Math.abs(p).toFixed(1)}%</span>`;
};
function kpiCard(label, val, sub, cmp, opts = {}) {
  return `<div class="card kpi ${opts.cls || ''}"><div class="l">${label}</div><div class="v num ${opts.vcls || ''}">${val}</div>${sub ? `<div class="s">${sub}</div>` : ''}
    ${cmp ? `<div class="s kpi-cmp">${cmp}</div>` : ''}</div>`;
}
function setFinTab(t) { state.finTab = t; renderFinance(); try { document.getElementById('fin-content').scrollIntoView({ block: 'start' }); } catch (e) {} }
function finSearch(kind, v) { state['finQ_' + kind] = v; const w = normAr(v); document.querySelectorAll(`#fin-${kind}-list [data-q]`).forEach(r => r.classList.toggle('hidden', !!w && !r.dataset.q.includes(w))); finCount(kind); }
function finFilter(kind, f) { state['finF_' + kind] = f; renderFinance(); }
function finCount(kind) { const el = document.getElementById(`fin-${kind}-count`); if (el) el.textContent = document.querySelectorAll(`#fin-${kind}-list [data-q]:not(.hidden)`).length; }

// الحساب لحد آخر شهر معين: الحصص اللي تمت لحد آخر الشهر − كل اللي اتدفع لحد النهارده
// (لو الأسرة دفعت حساب أكتوبر في نوفمبر تبان خالصة عن أكتوبر، وحصص الشهر الجديد ما تدخلش)
function asOfMonths() {
  const n = new Date(), out = [];
  for (let i = 1; i <= 24; i++) { const d = new Date(n.getFullYear(), n.getMonth() - i, 1); if (d < ACADEMY_START) break; out.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')); }
  return out;
}
function asOfEnd(k) { const [y, m] = k.split('-').map(Number); return new Date(y, m, 1); } // أول يوم في الشهر اللي بعده
function asOfLabel(k) { return new Date(asOfEnd(k).getTime() - 864e5).toLocaleDateString('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' }); }
const _asOfLoading = {};
function dueAsOf(k) { // بيرجّع الأرصدة لو جاهزة، وإلا بيحمّلها ويعيد الرسم
  state.dueAsOf ||= {};
  if (state.dueAsOf[k]) return state.dueAsOf[k];
  if (!_asOfLoading[k]) {
    _asOfLoading[k] = sb.rpc('family_dues_asof', { p_to: asOfEnd(k).toISOString() }).then(({ data, error }) => {
      delete _asOfLoading[k];
      if (error) { showToast(dbError(error), true); return; }
      const m = {}; (data || []).forEach(r => m[r.family_id] = { paid: Number(r.paid), consumed: Number(r.consumed), balance: Number(r.paid) - Number(r.consumed) });
      state.dueAsOf[k] = m;
      if (state.fin) renderFinance();
    });
  }
  return null;
}
function setFinAsOf(k) { state.finAsOf = k || ''; renderFinance(); }

function renderFinance() {
  const { sessions, tx, payouts, expenses = [], range } = state.fin;
  const done = sessions.filter(s => s.status === 'done');
  const discEgp = tx.filter(t => t.type === 'discount').reduce((a, t) => a + Number(t.amount) * Number(t.market_rate || fxRate(t.currency)), 0);
  const hz = histInRange(range); // الشهور القديمة المتسجلة إجمالي (قبل السيستم)
  const rev = done.reduce((a, s) => a + Number(s.revenue_egp || 0), 0) - discEgp + hz.rev;
  const cost = done.reduce((a, s) => a + charges(s).tut, 0) + hz.tc;
  const hoursDone = occurrences(done).reduce((a, s) => a + sMins(s), 0) / 60 + hz.h;
  const exp = expenses.reduce((a, e) => a + Number(e.amount_egp), 0) + hz.ex, sal = expenses.filter(e => e.category === 'salary').reduce((a, e) => a + Number(e.amount_egp), 0) + hz.ex;
  const net = rev - cost - exp;
  let cashIn = hz.rev, estCount = 0, fxDiff = 0, fxKnown = 0; const collected = {};
  tx.forEach(t => { const e = txEgp(t); cashIn += e.v; if (e.est) estCount++; const d = txFxDiff(t); if (d != null) { fxDiff += d; fxKnown++; }
    if (t.type !== 'discount') collected[t.currency] = (collected[t.currency] || 0) + (t.type === 'refund' ? -1 : 1) * Number(t.amount); });
  const paidOut = payouts.filter(p => p.paid).reduce((a, p) => a + Number(p.total_egp), 0) + hz.tc;
  // أرصدة دلوقتي
  const owing = state.families.map(f => ({ f, b: famBalance(f) })).filter(x => x.b.balance < -0.01);
  const recvEgp = owing.reduce((a, x) => a + -x.b.balance * fxRate(x.f.currency), 0);
  const recvByCur = {}; owing.forEach(x => recvByCur[x.f.currency] = (recvByCur[x.f.currency] || 0) - x.b.balance);
  // اللي عليهم عن حصص لحد آخر الشهر اللي فات (من غير حصص الشهر الجديد)
  const lastK = asOfMonths()[0], lastBal = lastK ? dueAsOf(lastK) : null;
  const owingLast = lastBal ? state.families.map(f => ({ f, b: lastBal[f.id] })).filter(x => x.b && x.b.balance < -0.01) : [];
  const lastByCur = {}; owingLast.forEach(x => lastByCur[x.f.currency] = (lastByCur[x.f.currency] || 0) - x.b.balance);
  const tutDue = state.tutors.map(t => tutBalance(t).due).filter(d => d > 0.01).reduce((a, d) => a + d, 0);
  const tutDueN = state.tutors.filter(t => tutBalance(t).due > 0.01).length;
  const activeStu = new Set(done.map(s => s.student_id)).size;

  const tab = state.finTab || 'overview';
  const tabs = [['overview', '📊 الملخص'], ['families', '👨‍👩‍👧 الأسر'], ['tutors', '👩‍🏫 المعلمين'], ['collect', '📥 التحصيل'], ['payments', '💳 الدفعات والحصص'],
    ...(isAdmin ? [['expenses', '🧾 الرواتب والمصروفات'], ['monthly', '📈 شهر بشهر']] : [])];
  const tabBar = `<div class="chips fin-tabs">${tabs.map(([k, l]) => `<button class="chip ${tab === k ? 'active' : ''}" onclick="setFinTab('${k}')">${l}</button>`).join('')}</div>`;
  const periodLbl = finPeriod().label;
  let body = '';

  if (tab === 'overview') {
    const c = isAdmin ? finCompare() : null;
    const cm = (cur, key, inv) => c ? `مقابل الفترة اللي قبلها ${deltaHtml(cur, c.prev[key], c.prev.any, inv)} · السنة اللي فاتت ${deltaHtml(cur, c.ly[key], c.ly.any, inv)}` : '';
    body = `
      ${isAdmin ? `<div class="section-title"><h2>الربح عن ${esc(periodLbl)}</h2></div>
      ${hz.n ? `<p class="sub small mb">📚 الفترة دي فيها ${hz.n === 1 ? 'شهر' : hz.n + ' شهور'} من الحسابات القديمة (قبل السيستم) — داخلين في الأرقام كإجمالي، ومعتبرين اتحصّلوا واتصرفوا للمعلمين. تفاصيلهم في "📈 شهر بشهر".</p>` : ''}
      <div class="kpis">
        ${kpiCard('إيراد الحصص اللي تمت', fmt(Math.round(rev)), `ج · ${nSess(unitsOf(occurrences(done)))} · ${fmt(hoursDone, 1)} ساعة`, cm(rev, 'rev'))}
        ${kpiCard('مستحقات المعلمين', fmt(Math.round(cost)), 'ج عن حصص الفترة', cm(cost, 'tc', true))}
        ${kpiCard('الرواتب والمصروفات', fmt(Math.round(exp)), sal ? `ج · منها رواتب ${fmt(sal)}` : 'ج', cm(exp, 'ex', true))}
        ${kpiCard('صافي الربح', fmt(Math.round(net)), `ج · ${rev ? Math.round(net / rev * 100) : 0}% من الإيراد`, cm(net, 'net'), { vcls: net >= 0 ? 'pos' : 'neg', cls: 'kpi-hero' })}
      </div>
      <div class="section-title"><h2>الكاش في ${esc(periodLbl)}</h2></div>
      <div class="kpis">
        ${kpiCard('الفلوس اللي دخلت', fmt(Math.round(cashIn)), `ج · ${Object.entries(collected).map(([cu, v]) => `${fmt(v)} ${cu}`).join(' + ') || '—'}${estCount ? ` · ${estCount} مقدّرة` : ''}`, cm(cashIn, 'cin'))}
        ${kpiCard('اتحوّل للمعلمين', fmt(Math.round(paidOut)), 'ج', cm(paidOut, 'po', true))}
        ${kpiCard('رواتب ومصروفات', fmt(Math.round(exp)), 'ج')}
        ${kpiCard('صافي الكاش', fmt(Math.round(cashIn - paidOut - exp)), 'ج = اللي دخل − المعلمين − المصروفات', '', { vcls: cashIn - paidOut - exp >= 0 ? 'pos' : 'neg' })}
        ${kpiCard('فرق العملة', fxKnown ? (fxDiff >= 0 ? '+' : '') + fmt(fxDiff) : '—', fxKnown ? `ج · من ${fxKnown} تحويل مقابل سعر السوق` : 'سجّل اللي وصل بالجنيه مع الدفعات', '', { vcls: fxDiff >= 0 ? 'pos' : 'neg' })}
      </div>` : `<div class="section-title"><h2>${esc(periodLbl)}</h2></div>
      <div class="kpis">${kpiCard('مستحقات المعلمين عن الفترة', fmt(Math.round(cost)), `ج · ${nSess(unitsOf(occurrences(done)))}`)}${kpiCard('اتحوّل للمعلمين', fmt(Math.round(paidOut)), 'ج')}${kpiCard('دفعات من الأسر', String(tx.length), 'دفعة في الفترة')}</div>`}
      <div class="section-title"><h2>الوضع دلوقتي</h2></div>
      <div class="kpis">
        <div class="card kpi clickable" onclick="state.finF_families='owing'; setFinTab('families')"><div class="l">فلوس عند الأسر</div><div class="v num neg">${isAdmin ? fmt(Math.round(recvEgp)) : owing.length}</div>
          <div class="s">${isAdmin ? `ج تقريباً · ${owing.length} أسرة` : 'أسرة عليها فلوس'} · ${Object.entries(recvByCur).map(([cu, v]) => `<bdi>${fmt(v)} ${cu}</bdi>`).join(' + ') || '—'}</div><div class="s kpi-cmp">شامل حصص الشهر ده · اعرض الأسر ←</div></div>
        ${lastK ? `<div class="card kpi clickable" onclick="state.finF_families='owing'; state.finAsOf='${lastK}'; setFinTab('families')"><div class="l">لسه ما اتدفعش لحد آخر ${esc(asOfLabel(lastK))}</div>
          <div class="v num ${owingLast.length ? 'neg' : 'pos'}">${lastBal ? owingLast.length : '…'}</div>
          <div class="s">${lastBal ? (owingLast.length ? `أسرة · ${Object.entries(lastByCur).map(([cu, v]) => `<bdi>${fmt(v, 2)} ${cu}</bdi>`).join(' + ')}` : 'كل الأسر دفعت حسابها ✓') : 'بيتحسب…'}</div><div class="s kpi-cmp">من غير حصص الشهر الجديد · اعرض الأسر ←</div></div>` : ''}
        <div class="card kpi clickable" onclick="state.finF_tutors='due'; setFinTab('tutors')"><div class="l">لسه للمعلمين</div><div class="v num">${fmt(Math.round(tutDue))}</div><div class="s">ج · ${tutDueN} معلم/ة</div><div class="s kpi-cmp">اعرض المعلمين ←</div></div>
        ${kpiCard('طلاب حضروا في الفترة', String(activeStu), `${new Set(done.map(s => s.tutor_id)).size} معلم/ة شغالين`)}
      </div>
      ${isAdmin ? finYearsHtml() : ''}
      ${isAdmin ? finChartHtml(range) : ''}
      ${isAdmin ? finFxHtml(done) : ''}`;
  }

  if (tab === 'families') {
    const famPeriod = {};
    done.forEach(s => { const st = byId(state.students, s.student_id); if (!st) return; const x = famPeriod[st.family_id] ||= { charge: 0, mins: 0 }; const ch = charges(s).fam; x.charge += ch; if (ch > 0) x.mins += sMins(s); });
    const famPaid = {}; tx.forEach(t => famPaid[t.family_id] = (famPaid[t.family_id] || 0) + (t.type === 'refund' ? -1 : 1) * Number(t.amount));
    const F = state.finF_families || 'active';
    const AK = state.finAsOf || '', asOf = AK ? dueAsOf(AK) : null, asOfWait = !!AK && !asOf;
    // في عرض "لحد آخر شهر": الدفعات اللي بعد آخر الشهر بتغطي حصص الشهر الجديد، فما تتحسبش رصيد "ليها" — بس نشوف مين لسه عليه
    const balOf = f => { if (!asOf) return famBalance(f); const r = asOf[f.id] || { paid: 0, consumed: 0, balance: 0 }; return r.balance > 0 ? { ...r, balance: 0 } : r; };
    const all = state.families.map(f => ({ f, p: famPeriod[f.id] || { charge: 0, mins: 0 }, paid: famPaid[f.id] || 0, b: balOf(f) }));
    const tabByCur = {}; all.filter(x => x.b.balance < -0.01).forEach(x => tabByCur[x.f.currency] = (tabByCur[x.f.currency] || 0) - x.b.balance);
    const tabEgp = Object.entries(tabByCur).reduce((a, [cu, v]) => a + v * fxRate(cu), 0);
    const asOfSel = `<div class="fin-tools"><label class="sub small" for="fin-asof">💰 الرصيد محسوب لحد:</label>
      <select id="fin-asof" class="input" style="width:auto" onchange="setFinAsOf(this.value)"><option value="">النهارده (شامل حصص الشهر ده)</option>
        ${asOfMonths().map(k => `<option value="${k}" ${k === AK ? 'selected' : ''}>آخر ${esc(asOfLabel(k))}</option>`).join('')}</select></div>
      ${AK ? `<p class="sub small mb">الرصيد هنا = الحصص اللي تمت لحد آخر ${esc(asOfLabel(AK))} − كل الدفعات لحد النهارده. يعني اللي دفع حسابه بعد آخر الشهر هيبان خالص، واللي "عليها" لسه ما دفعتش حساب الشهور دي.${asOfWait ? ' <b>بيتحسب…</b>' : ''}</p>` : ''}`;
    const test = (k, x) => k === 'all' ? true : k === 'owing' ? x.b.balance < -0.01 : k === 'clear' ? Math.abs(x.b.balance) <= 0.01 && !!(x.p.charge || x.paid) : k === 'credit' ? x.b.balance > 0.01 : k === 'paid' ? x.paid > 0 : k === 'low' ? (lowPrepaid(x.f) || emptyPrepaid(x.f)) : !!(x.p.charge || x.paid || x.b.balance < -0.01 || lowPrepaid(x.f) || emptyPrepaid(x.f));
    const rows = all.filter(x => test(F, x)).sort((a, b) => a.b.balance - b.b.balance || a.f.name.localeCompare(b.f.name, 'ar'));
    const cnt = k => all.filter(x => test(k, x)).length;
    const chips = [['active', 'فيها حركة'], ['owing', '🔴 عليها فلوس'], ['clear', '✅ خالصة'], ['credit', '🟢 ليها رصيد'], ['paid', '💳 دفعت في الفترة'], ['low', '🪫 باقات خلصت/قربت تخلص'], ['all', 'الكل']];
    body = `<div class="fin-tools"><input class="input search" placeholder="🔎 ابحث باسم الأسرة أو الطالب أو البلد…" value="${esc(state.finQ_families || '')}" oninput="finSearch('families', this.value)">
        <span class="sub small"><b id="fin-families-count">${rows.length}</b> أسرة</span></div>
      ${asOfSel}
      <div class="chips">${chips.map(([k, l]) => { const n = cnt(k); return `<button class="chip ${F === k ? 'active' : ''}" onclick="finFilter('families','${k}')">${l} <span class="sub">${n}</span></button>`; }).join('')}</div>
      ${Object.keys(tabByCur).length ? `<div class="card item mb fin-sum"><b>${AK ? `لسه على الأسر عن حصص لحد آخر ${esc(asOfLabel(AK))}:` : 'إجمالي اللي على الأسر دلوقتي:'}</b> ${Object.entries(tabByCur).map(([cu, v]) => `<bdi class="neg num">${fmt(v, 2)} ${cu}</bdi>`).join(' + ')}${isAdmin ? ` <span class="sub">≈ ${fmt(Math.round(tabEgp))} ج</span>` : ''}</div>` : (AK && !asOfWait ? `<div class="card item mb fin-sum pos"><b>كل الأسر دفعت حسابها لحد آخر ${esc(asOfLabel(AK))} ✓</b></div>` : '')}
      <div class="list" id="fin-families-list">${rows.map(x => { const cur = x.f.currency; const kids = state.students.filter(s => s.family_id === x.f.id).map(s => s.name).join(' ');
        return `<div class="card item fin-row" data-q="${esc(normAr(`${x.f.name} ${kids} ${x.f.country || ''}`))}">
          <div class="item-head"><div><div class="item-title">${esc(x.f.name)}</div><div class="sub small">${esc(x.f.country || '')} · ${CYCLES[x.f.billing_cycle] || ''}${emptyPrepaid(x.f) ? ' · <span class="neg">🔴 الباقة خلصت</span>' : lowPrepaid(x.f) ? ' · <span class="neg">🪫 الباقة قربت تخلص</span>' : ''}</div></div>
            <span class="badge ${x.b.balance < -0.01 ? 'b-cancel' : x.b.balance > 0.01 ? 'b-done' : 'b-sched'} num">${x.b.balance < -0.01 ? 'عليها ' : x.b.balance > 0.01 ? 'ليها ' : 'خالصة '}${Math.abs(x.b.balance) > 0.01 ? `<bdi>${fmt(Math.abs(x.b.balance), 2)} ${cur}</bdi>` : '✓'}</span></div>
          <div class="meta"><span>حصص الفترة: <b class="num"><bdi>${fmt(x.p.charge, 2)} ${cur}</bdi></b>${x.p.mins ? ` (${durLabel(x.p.mins)})` : ''}</span><span>دفعت في الفترة: <b class="num">${x.paid ? `<bdi>${fmt(x.paid, 2)} ${cur}</bdi>` : '—'}</b></span></div>
          <div class="actions"><button class="btn btn-wa sm" onclick="openFamilyInvoice(${jsq(x.f.id)})">📄 فاتورة</button>
            <button class="btn btn-brand sm" onclick="openPaymentForm(${jsq(x.f.id)})">+ دفعة</button>
            <button class="btn btn-ghost sm" onclick="openFamilyStatement(${jsq(x.f.id)})">📒 كشف حساب</button></div></div>`; }).join('') || '<div class="card empty">مفيش أسر بالفلتر ده</div>'}</div>`;
  }

  if (tab === 'tutors') {
    const perTutor = {}; occurrences(done).forEach(s => { const x = perTutor[s.tutor_id] ||= { n: 0, egp: 0, h: 0 }; x.n++; x.h += sMins(s) / 60; x.egp += occTut(s); });
    const paidPer = {}; payouts.filter(p => p.paid).forEach(p => paidPer[p.tutor_id] = (paidPer[p.tutor_id] || 0) + Number(p.total_egp));
    const F = state.finF_tutors || 'active';
    const all = state.tutors.map(t => ({ t, p: perTutor[t.id] || { n: 0, egp: 0, h: 0 }, paid: paidPer[t.id] || 0, b: tutBalance(t) }));
    const test = (k, x) => k === 'all' ? true : k === 'due' ? x.b.due > 0.01 : k === 'settled' ? Math.abs(x.b.due) <= 0.01 && (x.p.n || x.paid) : k === 'advance' ? x.b.due < -0.01 : (x.p.n || Math.abs(x.b.due) > 0.01 || x.paid);
    const rows = all.filter(x => test(F, x)).sort((a, b) => b.b.due - a.b.due || a.t.name.localeCompare(b.t.name, 'ar'));
    const byT = {}; done.forEach(s => (byT[s.tutor_id] ||= []).push(s));
    const chips = [['active', 'فيها حركة'], ['due', '🔴 ليها فلوس'], ['settled', '✅ اتصرفت'], ['advance', '🟢 واخدة مقدّم'], ['all', 'الكل']];
    body = `<div class="fin-tools"><input class="input search" placeholder="🔎 ابحث باسم المعلم/ة…" value="${esc(state.finQ_tutors || '')}" oninput="finSearch('tutors', this.value)">
        <span class="sub small"><b id="fin-tutors-count">${rows.length}</b> معلم/ة</span></div>
      <div class="chips">${chips.map(([k, l]) => `<button class="chip ${F === k ? 'active' : ''}" onclick="finFilter('tutors','${k}')">${l} <span class="sub">${all.filter(x => test(k, x)).length}</span></button>`).join('')}</div>
      <div class="card item mb fin-sum"><b>لسه للمعلمين دلوقتي:</b> <span class="num neg">${fmt(tutDue)} ج</span> <span class="sub">(${tutDueN} معلم/ة)</span> · <b>مستحق الفترة:</b> <span class="num">${fmt(cost)} ج</span> · <b>اتحوّل:</b> <span class="num">${fmt(paidOut)} ج</span></div>
      <div class="list" id="fin-tutors-list">${rows.map(x => { const sum = byT[x.t.id] ? tutorStudentSummary(byT[x.t.id]) : [];
        return `<div class="card item fin-row" data-q="${esc(normAr(x.t.name + ' ' + sum.map(r => r.who + ' ' + r.fam).join(' ')))}">
          <div class="item-head"><div><div class="item-title">${esc(x.t.name)}</div>${tutorMissingRates(x.t).length ? '<div class="small neg">طالب بدون أجر متفق عليه</div>' : `<div class="sub small">${tutorRateLabel(x.t)}</div>`}${pendingRates().some(p => p.tutor_id === x.t.id) ? '<div class="small warn-txt" style="cursor:pointer" onclick="openPendingRates()">💰 فيه سعر مؤقت — أكّده قبل التحويل</div>' : ''}</div>
            <span class="badge ${x.b.due > 0.01 ? 'b-cancel' : x.b.due < -0.01 ? 'b-done' : 'b-sched'} num">${x.b.due > 0.01 ? tg(x.t, 'ليها ', 'ليه ') + fmt(x.b.due) + ' ج' : x.b.due < -0.01 ? 'مقدّم ' + fmt(-x.b.due) + ' ج' : tg(x.t, 'خالصة ✓', 'خالص ✓')}</span></div>
          <div class="meta"><span>الفترة: <b class="num">${nSess(x.p.h || 0)}</b></span><span>مستحق الفترة: <b class="num">${fmt(x.p.egp)} ج</b></span><span>اتحوّل: <b class="num">${x.paid ? fmt(x.paid) + ' ج' : '—'}</b></span></div>
          ${sum.length ? `<details class="mt"><summary class="sub small" style="cursor:pointer">حصص كل طالب (${sum.length})</summary><div class="scrollx mt"><table><thead><tr><th>الطالب</th><th>الحصص</th><th>المادة</th><th>للمعلم</th></tr></thead><tbody>
            ${sum.map(r => `<tr><td><b>${esc(r.who)}</b>${r.fam ? `<div class="sub small">${esc(r.fam)}</div>` : ''}</td><td class="num"><b>${fmtU(r.n)}</b></td><td class="small">${esc(r.subj || '')}</td><td class="num">${fmt(r.amt, 2)}</td></tr>`).join('')}</tbody></table></div></details>` : ''}
          <div class="actions">${x.b.due > 0.01 ? `<button class="btn btn-brand sm" onclick="openPayoutForm(${jsq(x.t.id)})">💸 صرف</button>` : ''}
            <button class="btn btn-wa sm" onclick="openTutorPeriodMessage(${jsq(x.t.id)})">📲 كشف</button></div></div>`; }).join('') || '<div class="card empty">مفيش معلمين بالفلتر ده</div>'}</div>`;
  }

  if (tab === 'payments') {
    body = `<div class="section-title"><h2>الدفعات المستلمة (${tx.length})</h2></div>
      <input class="input search mb" placeholder="🔎 ابحث باسم الأسرة أو الملاحظة…" oninput="finSearch('pay', this.value)">
      <div class="card scrollx"><table><thead><tr><th>التاريخ</th><th>الأسرة</th><th>المبلغ</th><th class="owner-only">وصل بالجنيه</th><th class="owner-only">فرق العملة</th><th>الطريقة</th></tr></thead><tbody id="fin-pay-list">
        ${tx.map(t => { const e = txEgp(t), d = txFxDiff(t), fn = byId(state.families, t.family_id)?.name || ''; return `<tr data-q="${esc(normAr(fn + ' ' + (t.note || '') + ' ' + (t.method || '')))}"><td class="num">${fmtShortDate(t.created_at)}</td><td>${esc(fn)}<div class="sub small">${esc(t.note || '')}</div></td>
          <td class="num ${t.type === 'refund' ? 'neg' : 'pos'}">${t.type === 'refund' ? '−' : ''}${money(t.amount, t.currency)}${t.type === 'discount' ? ' <span class="badge b-pending">🎁 خصم</span>' : ''}</td>
          <td class="num owner-only">${e.est ? `<a href="javascript:void(0)" onclick="openEditReceived(${jsq(t.id)})" title="مقدّر بسعر السوق — دوس لتسجيل المبلغ الفعلي">≈ ${fmt(e.v)} ✎</a>` : `${fmt(e.v)}${t.currency !== 'EGP' ? ` <a href="javascript:void(0)" onclick="openEditReceived(${jsq(t.id)})">✎</a>` : ''}`}${t.received_usd ? `<div class="sub small">$${fmt(t.received_usd, 2)} × ${fmt(t.usd_rate, 2)}</div>` : ''}</td>
          <td class="num owner-only ${d == null ? '' : d >= 0 ? 'pos' : 'neg'}">${d == null ? '—' : (d >= 0 ? '+' : '') + fmt(d)}</td>
          <td class="sub small">${esc(t.method || '')}</td></tr>`; }).join('') || '<tr><td colspan="6" class="empty">لا توجد دفعات في الفترة</td></tr>'}
      </tbody></table></div>
      <div class="section-title"><h2>حصص كل طالب في الفترة</h2></div>
      <input class="input search mb" placeholder="🔎 ابحث باسم الطالب أو الأسرة…" oninput="_stuFilter(this.value)">
      <div class="card scrollx"><table id="stu-count-table"><thead><tr><th>الطالب</th><th>الحصص</th><th>المواد</th><th>الوقت</th><th>المبلغ</th></tr></thead><tbody>
        ${perStudentSummary(done).sort((a, b) => b.n - a.n).map(x => { const fam = x.st ? byId(state.families, x.st.family_id) : null;
          return `<tr class="clickable" data-q="${esc(normAr((x.st?.name || '') + ' ' + (fam?.name || '')))}" onclick="openStudentProfile(${jsq(x.st?.id)})"><td><b>${esc(x.st?.name || '')}</b><div class="sub small">${esc(fam?.name || '')}</div></td>
          <td class="num"><b>${fmtU(x.n)}</b></td><td class="small">${Object.entries(x.subj).map(([k, n]) => `${esc(k)} ${n}`).join('، ')}</td>
          <td class="num">${durLabel(x.mins)}</td><td class="num">${fmt(x.amt, 2)} ${fam?.currency || ''}</td></tr>`; }).join('') || '<tr><td colspan="5" class="empty">لا توجد حصص في الفترة</td></tr>'}
      </tbody></table></div>`;
  }

  if (tab === 'expenses' && isAdmin) {
    const byMonth = {}; expenses.forEach(e => (byMonth[e.period_month.slice(0, 7)] ||= []).push(e));
    const byCat = {}; expenses.forEach(e => byCat[e.category] = (byCat[e.category] || 0) + Number(e.amount_egp));
    body = `<div class="fin-tools"><button class="btn btn-brand" onclick="openExpenseForm()">+ راتب / مصروف</button>
        <button class="btn btn-ghost" onclick="copyLastSalaries()">📋 نفس رواتب الشهر اللي فات</button></div>
      <div class="kpis mb">${kpiCard('إجمالي الفترة', fmt(Math.round(exp)), 'ج')}${Object.entries(byCat).map(([k, v]) => kpiCard(EXP_CAT[k] || k, fmt(Math.round(v)), 'ج')).join('')}</div>
      ${Object.keys(byMonth).sort().reverse().map(m => `<div class="section-title"><h2>${new Date(m + '-01T12:00').toLocaleDateString('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' })}</h2><span class="sub num">${fmt(byMonth[m].reduce((a, e) => a + Number(e.amount_egp), 0))} ج</span></div>
        <div class="list">${byMonth[m].map(e => `<div class="card item"><div class="item-head"><div><div class="item-title">${esc(e.payee || EXP_CAT[e.category])}</div>
          <div class="sub small">${EXP_CAT[e.category] || ''}${e.method ? ' · ' + esc(e.method) : ''} · اتدفع ${fmtShortDate(e.paid_at)}${e.note ? ' · ' + esc(e.note) : ''}</div></div>
          <b class="num">${fmt(e.amount_egp)} ج</b></div>
          <div class="actions"><button class="btn btn-ghost sm" onclick="openExpenseForm(${jsq(e.id)})">✎ تعديل</button>
            <button class="btn btn-ghost sm" onclick="confirmDelete(${jsq((e.payee || 'المصروف') + ' — ' + fmt(e.amount_egp) + ' ج')}, () => q(sb.from('expenses').delete().eq('id', ${jsq(e.id)})))">🗑</button></div></div>`).join('')}</div>`).join('')
      || '<div class="card empty">مفيش رواتب أو مصروفات متسجلة في الفترة دي.<br>سجّل رواتب الموظفين وأي مصروفات (إعلانات، اشتراكات زووم…) عشان صافي الربح يطلع مظبوط.</div>'}`;
  }

  if (tab === 'monthly' && isAdmin) body = finMonthlyHtml();
  if (tab === 'collect') body = finCollectHtml();

  document.getElementById('fin-content').innerHTML = tabBar + body;
  ['families', 'tutors', 'coll'].forEach(k => { if (state['finQ_' + k] && document.getElementById(`fin-${k}-list`)) finSearch(k, state['finQ_' + k]); });
}

const EXP_CAT = { salary: '👤 راتب', marketing: '📣 إعلانات وتسويق', tools: '💻 اشتراكات وأدوات', rent: '🏢 إيجار', fees: '🏦 رسوم تحويل', rounding: '🎁 تقريب لصالح المعلمين', other: '📦 أخرى' };
function openExpenseForm(id) {
  const e = id ? (state.fin.expenses || []).find(x => x.id === id) : null;
  const payees = [...new Set((state.fin.expenses || []).map(x => x.payee).filter(Boolean))];
  const r = state.fin.range, pm = e ? e.period_month.slice(0, 7) : monthKey(r.sel === 'this' || !r.sel ? new Date() : r.fromD);
  openModal(e ? 'تعديل' : 'راتب / مصروف جديد', formHtml([
    { name: 'category', label: 'النوع', type: 'select', value: e?.category || 'salary', options: Object.entries(EXP_CAT).map(([v, l]) => ({ v, l })) },
    { name: 'payee', label: 'لمين / إيه', value: e?.payee, placeholder: 'مثال: مس سهى (مشرفة) / إعلانات فيسبوك', required: true },
    [{ name: 'amount_egp', label: 'المبلغ بالجنيه', type: 'number', value: e?.amount_egp, required: true },
     { name: 'period_month', label: 'عن شهر', type: 'month', value: pm, required: true }],
    [{ name: 'paid_at', label: 'اتدفع يوم', type: 'date', value: e ? dateStr(new Date(e.paid_at)) : todayStr() },
     { name: 'method', label: 'طريقة الدفع', value: e?.method, placeholder: 'InstaPay / كاش / فودافون كاش' }],
    { name: 'note', label: 'ملاحظة', value: e?.note },
  ], 'حفظ', `<datalist id="payee-list">${payees.map(p => `<option value="${esc(p)}">`).join('')}</datalist>`));
  document.getElementById('f_payee')?.setAttribute('list', 'payee-list');
  window._formSubmit = () => runSubmit(async () => {
    const amt = fnum('amount_egp'); if (!(amt > 0)) return formError('اكتب مبلغ صحيح');
    const row = { category: fv('category'), payee: fv('payee').trim(), amount_egp: amt, period_month: fv('period_month') + '-01',
      paid_at: new Date(`${fv('paid_at') || todayStr()}T12:00:00`).toISOString(), method: fv('method') || null, note: fv('note') || null };
    await q(e ? sb.from('expenses').update(row).eq('id', e.id) : sb.from('expenses').insert(row));
    closeModal(); showToast('اتسجل ✓'); await loadFinance(true);
  });
}
async function copyLastSalaries() {
  try {
    const now = new Date(), cur = monthKey(now) + '-01', prev = monthKey(addMonths(now, -1)) + '-01';
    const [last, mine] = await Promise.all([q(sb.from('expenses').select('*').eq('category', 'salary').eq('period_month', prev)), q(sb.from('expenses').select('payee').eq('category', 'salary').eq('period_month', cur))]);
    const have = new Set(mine.map(x => x.payee)); const todo = last.filter(x => !have.has(x.payee));
    if (!todo.length) return showToast(last.length ? 'رواتب الشهر ده متسجلة خلاص ✓' : 'مفيش رواتب متسجلة الشهر اللي فات', !last.length);
    if (!confirm(`تسجيل رواتب ${now.toLocaleDateString('ar-EG-u-nu-latn', { month: 'long' })} زي الشهر اللي فات؟\n\n${todo.map(x => `• ${x.payee}: ${fmt(x.amount_egp)} ج`).join('\n')}\n\nتقدر تعدّل أي مبلغ بعدها.`)) return;
    await q(sb.from('expenses').insert(todo.map(x => ({ category: 'salary', payee: x.payee, amount_egp: x.amount_egp, period_month: cur, method: x.method, note: `راتب ${now.toLocaleDateString('ar-EG-u-nu-latn', { month: 'long' })}` }))));
    showToast(`اتسجل ${todo.length} راتب ✓`);
    document.getElementById('fin-period').value = 'this'; onFinPeriod();
  } catch (e) { showToast(dbError(e), true); }
}

// مجموع الشهور القديمة (finance_history شهر واحد) اللي جوه الفترة
function histInRange(r) {
  const a = monthKey(r.fromD), b = r.toIncl.slice(0, 7), z = { rev: 0, tc: 0, ex: 0, h: 0, n: 0 };
  (state.fin?.history || []).forEach(h => { const k = h.period_start.slice(0, 7); if (k !== h.period_end.slice(0, 7) || k < a || k > b) return;
    z.rev += +h.revenue_egp || 0; z.tc += +h.tutor_cost_egp || 0; z.ex += +h.opex_egp || 0; z.h += +h.hours || 0; z.n++; });
  return z;
}
// مقارنة السنة الدراسية دي باللي فاتت (السنة الدراسية من يونيو لمايو)
function finYearsHtml() {
  const now = new Date(), st = acadStart(now), nextM = addMonths(new Date(now.getFullYear(), now.getMonth(), 1), 1);
  const cur = monthlySum(st, nextM), same = monthlySum(addMonths(st, -12), addMonths(nextM, -12)), full = monthlySum(addMonths(st, -12), st);
  const pre = addMonths(st, -12) > ACADEMY_START ? monthlySum(ACADEMY_START, addMonths(st, -12)) : { any: false };
  if (!full.any && !same.any) return '';
  const ml = d => d.toLocaleDateString('ar-EG-u-nu-latn', { month: 'short', year: 'numeric' }), lastM = addMonths(nextM, -1);
  const rows = [['الإيراد', 'rev'], ['أجور المعلمين', 'tc', true], ['رواتب ومصروفات وإعلانات', 'ex', true], ['صافي الربح', 'net'], ['الساعات', 'h']];
  const f = (z, k) => k === 'h' ? fmt(Math.round(z.h)) : fmt(Math.round(z[k]));
  return `<div class="section-title"><h2>السنة دي مقابل السنة اللي فاتت</h2><button class="btn btn-ghost sm" onclick="document.getElementById('fin-period').value='ayear'; onFinPeriod()">اعرض السنة الدراسية دي ←</button></div>
    <div class="card scrollx"><table class="fin-years"><thead><tr><th></th>
      <th>السنة اللي فاتت كاملة<div class="sub small">${ml(addMonths(st, -12))} – ${ml(addMonths(st, -1))}</div></th>
      <th>نفس الشهور السنة اللي فاتت<div class="sub small">${ml(addMonths(st, -12))} – ${ml(addMonths(lastM, -12))}</div></th>
      <th>السنة دي لحد دلوقتي<div class="sub small">${ml(st)} – ${ml(lastM)}</div></th><th>التغيير</th></tr></thead><tbody>
      ${rows.map(([l, k, inv]) => `<tr${k === 'net' ? ' class="fin-total"' : ''}><td><b>${l}</b></td><td class="num">${f(full, k)}</td><td class="num">${f(same, k)}</td><td class="num"><b>${f(cur, k)}</b></td><td class="num">${deltaHtml(cur[k], same[k], same.any, inv)}</td></tr>`).join('')}
      <tr><td><b>هامش الربح</b></td><td class="num">${full.rev ? Math.round(full.net / full.rev * 100) + '%' : '—'}</td><td class="num">${same.rev ? Math.round(same.net / same.rev * 100) + '%' : '—'}</td><td class="num"><b>${cur.rev ? Math.round(cur.net / cur.rev * 100) + '%' : '—'}</b></td><td></td></tr>
    </tbody></table></div>
    ${pre.any ? `<p class="sub small">📚 قبل السنة اللي فاتت (${ml(ACADEMY_START)} – ${ml(addMonths(st, -13))}، بداية الأكاديمية): إيراد ${fmt(Math.round(pre.rev))} ج · صافي ${fmt(Math.round(pre.net))} ج — مش داخلين في الجدول، لكن داخلين في "من أول الأكاديمية".</p>` : ''}
    <p class="sub small">السنة الدراسية من سبتمبر لأغسطس — الدراسة سبتمبر لحد يونيو، ويوليو وأغسطس إجازة الصيف (فيه أسر بتكمل فيهم أو بتبدأ تأسيس من أغسطس). الأكاديمية بدأت يونيو 2025. "التغيير" = السنة دي مقابل نفس الشهور السنة اللي فاتت. الأرقام بالجنيه.</p>`;
}
// رسم بياني شهري بسيط: الإيراد / التكلفة / صافي الربح
function finChartHtml(range) {
  const rows = (state.fin.monthly || []).filter(m => m.month.slice(0, 7) <= monthKey(addMonths(range.toD, -1)));
  let last = rows.slice(-12); const busy = m => +m.sessions || +m.cash_in_egp || +m.expenses_egp;
  while (last.length && !busy(last[0])) last = last.slice(1);
  if (last.length < 1) return '';
  const max = Math.max(1, ...last.map(m => Math.max(+m.revenue_egp, +m.tutor_cost_egp + +m.expenses_egp)));
  const W = 100 / last.length;
  const bars = last.map((m, i) => { const rv = +m.revenue_egp, c = +m.tutor_cost_egp + +m.expenses_egp, n = rv - c;
    const h = v => Math.max(0, v / max * 100);
    return `<div class="fc-col" title="${m.month.slice(0, 7)} — إيراد ${fmt(rv)} · تكاليف ${fmt(c)} · صافي ${fmt(n)}">
      <div class="fc-bars"><div class="fc-bar fc-rev" style="height:${h(rv)}%"></div><div class="fc-bar fc-cost" style="height:${h(c)}%"></div><div class="fc-bar fc-net ${n < 0 ? 'neg' : ''}" style="height:${h(Math.abs(n))}%"></div></div>
      <div class="fc-lbl">${new Date(m.month + 'T12:00').toLocaleDateString('ar-EG-u-nu-latn', { month: 'short' })}</div><div class="fc-val num">${fmtK(n)}</div></div>`; }).join('');
  return `<div class="section-title"><h2>آخر ${last.length === 1 ? 'شهر' : last.length + ' شهور'}</h2><button class="btn btn-ghost sm" onclick="setFinTab('monthly')">التفاصيل شهر بشهر ←</button></div>
    <div class="card item"><div class="fc-legend"><span><i class="fc-rev"></i>الإيراد</span><span><i class="fc-cost"></i>المعلمين + المصروفات</span><span><i class="fc-net"></i>صافي الربح</span></div>
    <div class="fc">${bars}</div></div>`;
}
const fmtK = v => Math.abs(v) >= 1000 ? (v / 1000).toFixed(Math.abs(v) >= 10000 ? 0 : 1) + 'K' : String(Math.round(v));

function finMonthlyHtml() {
  const all = state.fin.monthly || [];
  const hist = state.fin.history || [];
  const years = [...new Set(all.filter(m => +m.sessions || +m.cash_in_egp || +m.expenses_egp).map(m => +m.month.slice(0, 4)).concat(hist.map(h => +h.period_start.slice(0, 4))).concat(new Date().getFullYear()))].sort((a, b) => b - a);
  const Y = state.finYear && years.includes(state.finYear) ? state.finYear : (years[0] || new Date().getFullYear());
  const get = (y, mo) => all.find(m => m.month.slice(0, 7) === `${y}-${String(mo).padStart(2, '0')}`);
  const nowKey = monthKey(new Date());
  const rows = []; for (let mo = 1; mo <= 12; mo++) { const k = `${Y}-${String(mo).padStart(2, '0')}`; if (k > nowKey) break; const a = get(Y, mo), b = get(Y - 1, mo); rows.push({ mo, a, b }); }
  const aggs = hist.filter(h => +h.period_start.slice(0, 4) === Y && h.period_start.slice(0, 7) !== h.period_end.slice(0, 7));
  const inAgg = mo => aggs.some(h => { const k = `${Y}-${String(mo).padStart(2, '0')}`; return k >= h.period_start.slice(0, 7) && k <= h.period_end.slice(0, 7); });
  for (let i = rows.length - 1; i >= 0; i--) if (inAgg(rows[i].mo)) rows.splice(i, 1);
  const histOf = mo => hist.find(h => h.period_start.slice(0, 7) === `${Y}-${String(mo).padStart(2, '0')}` && h.period_start.slice(0, 7) === h.period_end.slice(0, 7));
  while (rows.length > 1 && !(rows[0].a && (+rows[0].a.sessions || +rows[0].a.cash_in_egp || +rows[0].a.expenses_egp)) && !(rows[0].b && +rows[0].b.sessions)) rows.shift(); // من أول شهر فيه حركة
  const v = m => m ? { rev: +m.revenue_egp, tc: +m.tutor_cost_egp, ex: +m.expenses_egp, cin: +m.cash_in_egp, h: +m.hours, net: +m.revenue_egp - +m.tutor_cost_egp - +m.expenses_egp } : null;
  const tot = rs => rs.reduce((t, x) => { if (x) { t.rev += x.rev; t.tc += x.tc; t.ex += x.ex; t.cin += x.cin; t.h += x.h; t.net += x.net; } return t; }, { rev: 0, tc: 0, ex: 0, cin: 0, h: 0, net: 0 });
  const aggV = h => ({ rev: +h.revenue_egp, tc: +h.tutor_cost_egp, ex: +h.opex_egp, cin: +h.revenue_egp, h: +(h.hours || 0), net: +h.revenue_egp - +h.tutor_cost_egp - +h.opex_egp });
  const A = tot(rows.map(r => v(r.a)).concat(aggs.map(aggV))), B = tot(rows.map(r => v(r.b))), hasB = rows.some(r => r.b && (+r.b.sessions || +r.b.cash_in_egp));
  const mName = mo => new Date(Y, mo - 1, 15).toLocaleDateString('ar-EG-u-nu-latn', { month: 'long' });
  return `<div class="chips">${years.map(y => `<button class="chip ${y === Y ? 'active' : ''}" onclick="state.finYear=${y}; renderFinance()">${y}</button>`).join('')}</div>
    <div class="kpis mb">
      ${kpiCard(`إيراد ${Y}`, fmt(Math.round(A.rev)), `ج · ${fmt(Math.round(A.h))} ساعة`, `مقابل ${Y - 1}: ${deltaHtml(A.rev, B.rev, hasB)}`)}
      ${kpiCard('المعلمين', fmt(Math.round(A.tc)), 'ج', `مقابل ${Y - 1}: ${deltaHtml(A.tc, B.tc, hasB, true)}`)}
      ${kpiCard('رواتب ومصروفات', fmt(Math.round(A.ex)), 'ج', `مقابل ${Y - 1}: ${deltaHtml(A.ex, B.ex, hasB, true)}`)}
      ${kpiCard(`صافي ربح ${Y}`, fmt(Math.round(A.net)), `ج · ${A.rev ? Math.round(A.net / A.rev * 100) : 0}%`, `مقابل ${Y - 1}: ${deltaHtml(A.net, B.net, hasB)}`, { vcls: A.net >= 0 ? 'pos' : 'neg', cls: 'kpi-hero' })}
      ${kpiCard(`الفلوس اللي دخلت ${Y}`, fmt(Math.round(A.cin)), 'ج', `مقابل ${Y - 1}: ${deltaHtml(A.cin, B.cin, hasB)}`)}
    </div>${aggs.length || rows.some(r => histOf(r.mo)) ? '<p class="sub small mb">📚 الشهور اللي قبل سبتمبر جاية من التقفيل القديم (Gemini) بسعر ثابت 1 درهم = 13 ج، ومحسوبة على إنها اتحصّلت واتصرفت للمعلمين.</p>' : ''}
    <div class="card scrollx"><table class="fin-month"><thead><tr><th>الشهر</th><th>ساعات</th><th>الإيراد</th><th>المعلمين</th><th>المصروفات</th><th>صافي الربح</th><th>الهامش</th><th>اللي دخل</th><th>مقابل ${Y - 1}</th></tr></thead><tbody>
      ${aggs.map(h => { const x = aggV(h); return `<tr class="fin-hist"><td><b>${new Date(h.period_start + 'T12:00').toLocaleDateString('ar-EG-u-nu-latn', { month: 'long' })} – ${new Date(h.period_end + 'T12:00').toLocaleDateString('ar-EG-u-nu-latn', { month: 'long' })}</b><div class="sub small">📚 إجمالي من السجلات القديمة</div></td>
        <td class="num">${x.h ? fmt(x.h, 1) : '—'}</td><td class="num">${fmt(x.rev)}</td><td class="num">${fmt(x.tc)}</td><td class="num">${fmt(x.ex)}</td><td class="num ${x.net >= 0 ? 'pos' : 'neg'}"><b>${fmt(x.net)}</b></td><td class="num">${x.rev ? Math.round(x.net / x.rev * 100) + '%' : '—'}</td><td class="num">${fmt(x.cin)}</td><td class="num small sub">—</td></tr>`; }).join('')}
      ${rows.map(({ mo, a, b }) => { const x = v(a), y = v(b); if (!x || !(x.h || x.cin || x.ex)) return `<tr class="sub"><td>${mName(mo)}</td><td colspan="8">—</td></tr>`;
        const hm = histOf(mo);
        return `<tr${hm ? ' class="fin-hist clickable" onclick="openHistoryDetail(' + jsq(hm.id) + ')"' : ''}><td><b>${mName(mo)}</b>${hm ? '<div class="sub small">📚 سجلات قديمة · التفاصيل ←</div>' : ''}</td><td class="num">${fmt(x.h, 1)}</td><td class="num">${fmt(x.rev)}</td><td class="num">${fmt(x.tc)}</td><td class="num">${fmt(x.ex)}</td>
          <td class="num ${x.net >= 0 ? 'pos' : 'neg'}"><b>${fmt(x.net)}</b></td><td class="num">${x.rev ? Math.round(x.net / x.rev * 100) + '%' : '—'}</td><td class="num">${fmt(x.cin)}</td>
          <td class="num small">${y && (y.h || y.cin) ? `${fmt(y.net)} ${deltaHtml(x.net, y.net, true)}` : '<span class="sub">مفيش بيانات</span>'}</td></tr>`; }).join('')}
      <tr class="fin-total"><td><b>الإجمالي</b></td><td class="num">${fmt(A.h, 1)}</td><td class="num">${fmt(A.rev)}</td><td class="num">${fmt(A.tc)}</td><td class="num">${fmt(A.ex)}</td>
        <td class="num ${A.net >= 0 ? 'pos' : 'neg'}"><b>${fmt(A.net)}</b></td><td class="num">${A.rev ? Math.round(A.net / A.rev * 100) + '%' : '—'}</td><td class="num">${fmt(A.cin)}</td><td class="num small">${hasB ? `${fmt(B.net)} ${deltaHtml(A.net, B.net, true)}` : '—'}</td></tr>
    </tbody></table></div>
    <p class="sub small mt">الإيراد = الحصص اللي تمت بسعر الصرف يوم الحصة. المعلمين = مستحقاتهم عن حصص الشهر. المصروفات = الرواتب وأي مصروف متسجل عن الشهر. "اللي دخل" = الدفعات اللي وصلت فعلاً في الشهر (ممكن تكون عن شهر قبله).${hasB ? '' : ` ولما تسجل بيانات ${Y - 1} المقارنة هتظهر لوحدها.`}</p>`;
}
function finFxHtml(done) {
  const byCur = {}; done.forEach(s => { const c = byCur[s.student_currency] ||= { amt: 0, egp: 0, n: 0 }; c.amt += charges(s).fam; c.egp += Number(s.revenue_egp || 0); c.n++; });
  const fxRows = (state.fxRows || []).filter(r => r.currency !== 'EGP');
  return `${Object.keys(byCur).length ? `<div class="section-title"><h2>الإيراد حسب العملة</h2></div>
    <div class="card scrollx"><table><thead><tr><th>العملة</th><th>حصص</th><th>بالعملة الأصلية</th><th>بالجنيه</th></tr></thead><tbody>
      ${Object.entries(byCur).map(([c, v]) => `<tr><td>${c}</td><td class="num">${v.n}</td><td class="num">${fmt(v.amt, 2)} ${c}</td><td class="num">${fmt(v.egp)} ج</td></tr>`).join('')}
    </tbody></table></div>` : ''}
    <div class="section-title"><h2>أسعار الصرف</h2><button class="btn btn-ghost sm" onclick="openFxForm()">تعديل</button></div>
    <div class="card item">${fxRows.map(r => `<div class="item-head" style="padding:4px 0"><span dir="ltr"><b>1 ${r.currency} = ${fmt(r.rate_to_egp, 4)} EGP</b></span>
      <span class="sub small">${r.auto ? `🔄 سعر السوق — آخر تحديث ${ago(r.updated_at)}` : `✋ سعر يدوي من ${fmtShortDate(r.updated_at)}`}</span></div>`).join('')}</div>`;
}
// تفصيل الحصص لكل شهر: كل طالب ← كل مادة ← مع مين وكام ساعة (للإدارة/الإشراف، مش للفاتورة)
function famBreakdownHtml(ss, cur) {
  const M = {};
  ss.forEach(s => {
    const k = monthKey(new Date(s.scheduled_at)), st = byId(state.students, s.student_id)?.name || '—';
    const subj = (s.subject || '—').replace(/\s*\(مراجعة\)$/, ''), tn = byId(state.tutors, s.tutor_id)?.name || '—';
    const c = charges(s).fam, mn = sMins(s);
    const x = (((M[k] ||= {})[st] ||= {})[subj] ||= { mins: 0, fam: 0, free: 0, t: {} });
    x.mins += mn; x.fam += c; if (!(c > 0)) x.free += mn;
    const y = (x.t[tn] ||= { mins: 0, n: 0 }); y.mins += mn; y.n++;
  });
  const h = m => fmtU(m / 60);
  return Object.keys(M).sort().reverse().map((k, i) => {
    const studs = M[k], tot = Object.values(studs).flatMap(o => Object.values(o)).reduce((a, x) => a + x.mins, 0);
    return `<details class="mt" ${i === 0 ? 'open' : ''}><summary><b>${new Date(k + '-15').toLocaleDateString('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' })}</b> <span class="sub small">· ${h(tot)} ساعة</span></summary>
      ${Object.keys(studs).sort((a, b) => normAr(a).localeCompare(normAr(b), 'ar')).map(st => { const subs = studs[st];
        const sm = Object.values(subs).reduce((a, x) => a + x.mins, 0), sf = Object.values(subs).reduce((a, x) => a + x.fam, 0);
        return `<div class="card item mt"><div class="item-head"><b>${esc(st)}</b><span class="num">${h(sm)} س · <b>${fmt(sf, 2)} ${esc(cur)}</b></span></div>
          ${Object.keys(subs).sort((a, b) => a.localeCompare(b, 'ar')).map(sj => { const x = subs[sj];
            return `<div class="small mt"><b>${esc(sj)}</b>: ${h(x.mins)} س${x.free ? ` <span class="sub">(منها ${h(x.free)} مش محسوبة)</span>` : ''} — ${fmt(x.fam, 2)} ${esc(cur)}
              <div class="sub">${Object.entries(x.t).sort((a, b) => b[1].mins - a[1].mins).map(([tn, y]) => `${esc(tn)}: ${h(y.mins)} س${y.n > 1 ? ` (${y.n} مرات)` : ''}`).join(' · ')}</div></div>`; }).join('')}</div>`; }).join('')}</details>`; }).join('');
}
// كشف حساب أسرة: كل الحصص والدفعات بالترتيب مع الرصيد
async function openFamilyStatement(familyId) {
  const f = byId(state.families, familyId), cur = f.currency, ids = state.students.filter(s => s.family_id === familyId).map(s => s.id);
  try {
    const [ss, tx, old] = await Promise.all([ids.length ? fetchAll(() => sb.from('sessions').select('*').in('student_id', ids).eq('status', 'done').order('scheduled_at').order('id')) : [], q(sb.from('family_transactions').select('*').eq('family_id', familyId).order('created_at')),
      sb.from('family_history').select('*').eq('family_id', familyId).order('month').then(x => x.data || [])]);
    const byM = {};
    ss.forEach(s => { const k = monthKey(new Date(s.scheduled_at)); const x = byM[k] ||= { charge: 0, mins: 0, paid: 0 }; const c = charges(s).fam; x.charge += c; if (c > 0) x.mins += sMins(s); });
    tx.forEach(t => { const k = monthKey(new Date(t.created_at)); (byM[k] ||= { charge: 0, mins: 0, paid: 0 }).paid += (t.type === 'refund' ? -1 : 1) * Number(t.amount); });
    let run = 0;
    const rows = Object.keys(byM).sort().map(k => { const x = byM[k]; run += x.paid - x.charge; return { k, ...x, bal: run }; });
    // الشهور القديمة (قبل السيستم) في نفس الجدول عشان المقارنة — من غير ما تدخل في الرصيد
    const oldM = {}; old.forEach(h => { const k = String(h.month).slice(0, 7); const x = oldM[k] ||= { charge: 0, mins: 0 }; x.charge += Number(h.amount || 0); x.mins += Number(h.hours || 0) * 60; });
    Object.keys(oldM).forEach(k => { if (!byM[k]) rows.push({ k, ...oldM[k], paid: 0, old: true }); });
    rows.sort((a, b) => b.k.localeCompare(a.k)); // الأحدث فوق
    const chargeOf = k => (byM[k]?.charge || 0) + (byM[k] ? 0 : oldM[k]?.charge || 0), hasM = k => !!(byM[k] || oldM[k]);
    const lyKey = k => `${Number(k.slice(0, 4)) - 1}${k.slice(4)}`, pmKey = k => { const [y, m] = k.split('-').map(Number); return monthKey(new Date(y, m - 2, 1)); };
    const cmp = (v, b) => { if (!b) return ''; const d = (v - b) / b * 100; return ` <span class="small ${d >= 0 ? 'pos' : 'neg'}">${d >= 0 ? '▲' : '▼'}${Math.abs(Math.round(d))}%</span>`; };
    const mLbl = k => new Date(k + '-15').toLocaleDateString('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' });
    const monthDetail = k => {
      const ms = ss.filter(s => monthKey(new Date(s.scheduled_at)) === k), mt = tx.filter(t => monthKey(new Date(t.created_at)) === k);
      const pv = pmKey(k), ly = lyKey(k);
      return `<div class="card item" style="background:var(--bg)">
        <div class="sub small mb">مقارنة: ${hasM(pv) ? `الشهر اللي قبله (${esc(mLbl(pv))}) ${fmt(chargeOf(pv), 2)} ${cur}` : 'الشهر اللي قبله مفيهوش حصص'} · ${hasM(ly) ? `نفس الشهر السنة اللي فاتت ${fmt(chargeOf(ly), 2)} ${cur}` : 'السنة اللي فاتت مفيهوش حصص'}</div>
        ${ms.length ? famBreakdownHtml(ms, cur) + `<details class="mt"><summary class="sub small" style="cursor:pointer">الحصص يوم بيوم (${ms.length})</summary><div class="scrollx mt"><table><thead><tr><th>اليوم</th><th>الطالب</th><th>المادة</th><th>المدة</th><th>المبلغ</th></tr></thead><tbody>
          ${ms.map(s => { const v = sessionView(s), c = charges(s).fam; return `<tr><td class="num">${fmtShortDate(s.scheduled_at)}</td><td>${esc(v.st?.name || '')}</td><td class="small">${esc(s.subject || '')}${s.kind === 'trial' ? ' (تجربة)' : ''}</td><td class="num">${durLabel(sMins(s))}</td><td class="num">${c > 0 ? fmt(c, 2) : '—'}</td></tr>`; }).join('')}</tbody></table></div></details>`
          : (oldM[k] ? `<div class="sub small">📚 شهر من الحسابات القديمة قبل السيستم: ${oldM[k].mins ? fmtU(oldM[k].mins / 60) + ' حصة · ' : ''}${fmt(oldM[k].charge, 2)} ${cur} — تفاصيله تحت في "الحسابات القديمة".</div>` : '<div class="sub small">مفيش حصص في الشهر ده.</div>')}
        ${mt.length ? `<div class="mt"><b class="small">الدفعات اللي وصلت في الشهر ده:</b>${mt.map(t => `<div class="small">• ${fmtShortDate(t.created_at)} — <b class="num">${t.type === 'discount' ? '🎁 خصم ' : t.type === 'refund' ? '−' : ''}${money(t.amount, t.currency)}</b>${t.note ? ` <span class="sub">${esc(t.note)}</span>` : ''}</div>`).join('')}</div>` : ''}</div>`;
    };
    window._stmtToggle = (tr) => { const nx = tr.nextElementSibling; if (nx && nx.classList.contains('stmt-det')) nx.classList.toggle('hidden'); };
    openModal(`📒 كشف حساب — ${f.name}`, `<p class="sub small mb">اضغط على أي شهر يفتحلك حصصه ودفعاته ومقارنته بالشهر اللي قبله وبنفس الشهر السنة اللي فاتت.</p>
      <div class="scrollx"><table><thead><tr><th>الشهر</th><th>الحصص</th><th>عليها</th><th>السنة اللي فاتت</th><th>دفعت</th><th>الرصيد</th></tr></thead><tbody>
      ${rows.map(r => { const ly = lyKey(r.k);
        return `<tr style="cursor:pointer" onclick="_stmtToggle(this)"><td>${r.old ? '📚 ' : ''}${esc(mLbl(r.k))} <span class="sub small">▾</span></td><td class="num">${r.mins ? fmtU(r.mins / 60) : '—'}</td>
        <td class="num">${fmt(r.charge, 2)}${cmp(r.charge, chargeOf(ly))}</td><td class="num sub">${hasM(ly) ? fmt(chargeOf(ly), 2) : '—'}</td>
        <td class="num pos">${r.paid ? fmt(r.paid, 2) : '—'}</td>
        <td class="num ${r.old ? 'sub' : r.bal < -0.01 ? 'neg' : 'pos'}">${r.old ? 'قديم' : `<b>${r.bal < -0.01 ? 'عليها ' : 'ليها '}${fmt(Math.abs(r.bal), 2)}</b>`}</td></tr>
        <tr class="stmt-det hidden"><td colspan="6">${monthDetail(r.k)}</td></tr>`; }).join('') || '<tr><td colspan="6" class="empty">مفيش حركة</td></tr>'}
      </tbody></table></div><p class="sub small">المبالغ بالـ ${cur}. الرصيد تراكمي من أول تعامل في السيستم (الدفعة بتتحسب في الشهر اللي وصلت فيه). الشهور المعلّمة 📚 من الحسابات القديمة قبل السيستم وما بتدخلش في الرصيد.</p>
      ${ss.length ? `<details class="mt"><summary class="sub">🔍 تفصيل الحصص: كل طالب خد كام ساعة في كل مادة ومع مين</summary>${famBreakdownHtml(ss, cur)}</details>` : ''}
      ${tx.length ? `<details class="mt"><summary class="sub">الدفعات (${tx.length})</summary><div class="list mt">${tx.slice().reverse().map(t => `<div class="card item"><div class="item-head"><span>${fmtShortDate(t.created_at)} · ${esc(t.method || '')}</span><b class="num ${t.type === 'refund' ? 'neg' : 'pos'}">${t.type === 'discount' ? '🎁 خصم ' : t.type === 'refund' ? '−' : ''}${money(t.amount, t.currency)}</b></div>${t.note ? `<div class="sub small">${esc(t.note)}</div>` : ''}</div>`).join('')}</div></details>` : ''}
      ${old.length ? `<details class="mt" ${ss.length ? '' : 'open'}><summary class="sub">📚 الحسابات القديمة قبل السيستم (${old.length} شهر · ${fmt(old.reduce((a, h) => a + Number(h.amount), 0), 2)} ${esc(old[0].currency)})</summary>
        <div class="list mt">${old.map(h => `<div class="card item"><div class="item-head"><b>${new Date(h.month + 'T12:00').toLocaleDateString('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' })}</b>
          <b class="num">${fmt(h.amount, 2)} ${esc(h.currency)}</b></div><div class="sub small">${h.hours ? fmtU(+h.hours) + ' حصة' : ''}${h.price ? ` × ${fmt(h.price)}` : ''}${h.details ? ' · ' + esc(h.details) : ''}</div>
          ${h.flag ? `<div class="small warn-txt mt">⚠️ ${esc(h.flag)}</div>` : ''}</div>`).join('')}</div>
        <p class="sub small">الحسابات دي من الرسايل القديمة، ومش داخلة في رصيد الأسرة الحالي.</p></details>` : ''}
      <div class="modal-foot"><button class="btn btn-wa" onclick="openFamilyInvoice(${jsq(familyId)})">📄 فاتورة</button><button class="btn btn-brand" onclick="openPaymentForm(${jsq(familyId)})">+ دفعة</button></div>`);
  } catch (e) { showToast(dbError(e), true); }
}
window._stuFilter = v => { const w = normAr(v); document.querySelectorAll('#stu-count-table tbody tr[data-q]').forEach(r => r.classList.toggle('hidden', !!w && !r.dataset.q.includes(w))); };
function openFxForm() {
  const rows = (state.fxRows || []).filter(r => r.currency !== 'EGP');
  const body = rows.map(r => `<div class="card item mb" style="background:var(--bg)">
      <label class="row-gap" style="align-items:center;margin-bottom:8px"><input type="checkbox" id="fxauto_${r.currency}" ${r.auto ? 'checked' : ''}> <b>${r.currency}</b>: تحديث تلقائي من سعر السوق</label>
      <div class="field" style="margin:0"><label>أو سعر يدوي: 1 ${r.currency} = ؟ جنيه</label>
        <input id="fxval_${r.currency}" class="input" type="number" step="0.0001" value="${r.rate_to_egp}"></div></div>`).join('');
  openModal('أسعار الصرف', `${body}
    <p class="sub small">لو قفلت "تحديث تلقائي" السعر اليدوي هيفضل ثابت لحد ما ترجّعه تلقائي.</p>
    <div id="form-error" class="err hidden"></div>
    <div class="modal-foot"><button class="btn btn-brand" id="form-submit" onclick="_saveFx()">حفظ</button><button class="btn btn-ghost" onclick="closeModal()">إلغاء</button></div>`);
  window._saveFx = () => runSubmit(async () => {
    for (const r of rows) {
      const auto = document.getElementById('fxauto_' + r.currency).checked;
      const val = Number(document.getElementById('fxval_' + r.currency).value);
      const patch = { auto };
      if (!auto) { if (!(val > 0)) return formError('اكتب سعر صحيح'); patch.rate_to_egp = val; patch.updated_at = new Date().toISOString(); patch.source = 'manual'; }
      await q(sb.from('fx_rates').update(patch).eq('currency', r.currency));
    }
    closeModal(); showToast('تم الحفظ ✓ — الأسعار التلقائية بتتحدث خلال 6 ساعات'); await refreshAll();
  });
}
