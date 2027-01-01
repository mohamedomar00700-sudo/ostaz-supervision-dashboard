// js/people.js — الأسر والطلاب، المعلمون
// (جزء من app.js القديم — الملفات بتتحمّل بالترتيب في index.html وكلها بتشارك نفس النطاق العام)
/* ============================================================
   الأسر والطلاب
   ============================================================ */
function famBalance(f) {
  const b = state.famBal[f.id] || { paid: 0, consumed: 0, done_count: 0 };
  const bal = Number(b.paid) - Number(b.consumed); // أقل من قرش (تلت الساعة 0.333…) = متسوّي
  return { paid: Number(b.paid), consumed: Number(b.consumed), balance: Math.abs(bal) < 0.01 ? 0 : bal, count: Number(b.done_count) };
}
function loadParentLinks(force) { // حالة لينك البوابة لكل أسرة (للزرار اللي في الكارت)
  if (!force && state._plAt && Date.now() - state._plAt < 120e3) return;
  state._plAt = Date.now();
  sb.from('parent_links').select('id,family_id,last_seen,created_at,sent_at,invite_count,last_invite_at').eq('revoked', false).then(({ data }) => {
    const by = {}; (data || []).forEach(l => { const x = by[l.family_id]; if (!x || (l.last_seen || '') > (x.last_seen || '')) by[l.family_id] = l; });
    state.parentLinkBy = by; if (document.getElementById('families-list')) renderFamilies();
  });
}
function famPortalBtn(f) {
  const l = (state.parentLinkBy || {})[f.id]; if (!state.parentLinkBy) return '';
  if (l?.last_seen) return `<button class="btn btn-ghost sm" onclick="openParentLink(${jsq(f.id)})" title="آخر فتح ${ago(l.last_seen)}">📱 البوابة ✓</button>`;
  return `<button class="btn ${l ? 'btn-ghost' : 'btn-brand'} sm" onclick="openParentLink(${jsq(f.id)})">📲 ${l ? `اتعملت دعوة ${ago(l.created_at)} — لسه مافتحوش` : 'دعوة للبوابة'}</button>`;
}
// في الكارت: الدعوة تظهر بس لو محتاجة تصرف (لسه ما اتبعتتش أو ما فتحوهاش) — غير كده في «المزيد»
function famPortalNudge(f) {
  const l = (state.parentLinkBy || {})[f.id]; if (!state.parentLinkBy || l?.last_seen) return '';
  const n = l?.invite_count || 0;
  return `<button class="btn btn-ghost sm" onclick="openParentLink(${jsq(f.id)})" title="${n ? `اتبعتت ${n === 1 ? 'الدعوة' : n + ' مرات'} — آخر مرة ${ago(l.last_invite_at || l.sent_at)} — لسه ما فتحوش` : ''}">📱 ${n ? (n >= 3 ? 'ما فتحوش 😕' : `تذكير ${n}`) : 'دعوة'}</button>`;
}
function renderFamilies() {
  renderFamSwitch(); loadParentLinks();
  const term = normAr(document.getElementById('family-search').value || '');
  const el = document.getElementById('families-list');
  if (!state.families.length) {
    el.innerHTML = `<div class="card empty">لسه مفيش أسر مسجّلة.<br><button class="btn btn-brand" onclick="openFamilyForm()">+ أضف أول أسرة</button></div>`;
    return;
  }
  loadFamPayDates();
  const FF = { all: () => true, owe: f => famBalance(f).balance < 0, late: f => famLateDays(f) >= 15, low: lowPrepaid, empty: emptyPrepaid, nogroup: f => !f.whatsapp_group,
    noprice: f => state.students.some(s => s.family_id === f.id && s.default_price == null),
    noopen: f => { const l = (state.parentLinkBy || {})[f.id]; return !!(l && l.invite_count && !l.last_seen && state.students.some(s => s.family_id === f.id)); } };
  const counts = Object.fromEntries(Object.entries(FF).map(([k, fn]) => [k, state.families.filter(fn).length]));
  document.getElementById('family-chips').innerHTML = [['all', 'الكل'], ['owe', '💸 عليها فلوس'], ['late', '⏰ متأخرة 15+ يوم'], ['empty', '🔴 الباقة خلصت'], ['low', '🪫 باقة قربت تخلص'], ['noopen', '📩 ما فتحوش الدعوة'], ['nogroup', 'بدون جروب'], ['noprice', 'طالب بدون سعر']]
    .filter(([k]) => k === 'all' || counts[k] || state.famFilter === k)
    .map(([k, l]) => `<button class="chip ${(state.famFilter || 'all') === k ? 'active' : ''}" onclick="state.famFilter='${k}'; renderFamilies()">${l} (${counts[k]})</button>`).join('');
  const fams = state.families.filter(f => state.students.some(s => s.family_id === f.id)), act = state.act || { stu: new Set() };
  const actFam = new Set(state.students.filter(s => act.stu.has(s.id)).map(s => s.family_id));
  const byC = {}; fams.forEach(f => byC[f.country || '—'] = (byC[f.country || '—'] || 0) + 1);
  document.getElementById('families-stats').innerHTML = `<div class="sstat"><b class="num">${fams.length}</b><span>أسرة متسجلة</span></div><div class="sstat"><b class="num">${state.students.length}</b><span>طالب</span></div>
    <div class="sstat"><b class="num pos">${act.stu.size}</b><span>طالب حضر آخر 30 يوم</span></div><div class="sstat"><b class="num pos">${actFam.size}</b><span>أسرة نشطة</span></div>
    ${Object.entries(byC).sort((a, b) => b[1] - a[1]).map(([c, n]) => `<div class="sstat"><b class="num">${n}</b><span>${(COUNTRIES[c]?.flag || '') + ' ' + esc(c)}</span></div>`).join('')}`;
  const list = state.families.filter(FF[state.famFilter || 'all'] || FF.all).filter(f => {
    if (!term) return true;
    const studs = state.students.filter(s => s.family_id === f.id).map(s => `${s.name} ${s.notes || ''} ${plansOf(s.id).map(p => planLabel(p)).join(' ')}`).join(' ');
    return normAr(`${f.name} ${f.parent_name || ''} ${f.whatsapp || ''} ${studs}`).includes(term);
  });
  el.innerHTML = (term ? qNote(document.getElementById('family-search').value, list.length, state.families.filter(FF[state.famFilter || 'all'] || FF.all).length, 'family-search') : '') +
    (list.map(familyCardHtml).join('') || `<div class="card empty">لا توجد نتائج.</div>`);
}
function familyCardHtml(f) {
    const c = COUNTRIES[f.country] || {};
    const b = famBalance(f);
    const studs = state.students.filter(s => s.family_id === f.id);
    const fid = jsq(f.id);
    return `<div class="card item">
      <div class="item-head">
        <div>
          <div class="item-title">${c.flag || ''} ${esc(f.name)}</div>
          <div class="sub small">${esc(f.parent_name || '')}${f.parent_name ? ' · ' : ''}${esc(f.country)} · ${esc(f.currency)} · <span class="pill">${CYCLES[f.billing_cycle] || 'شهري'}</span></div>
        </div>
        <div style="text-align:left">
          <div class="num ${b.balance < 0 ? 'neg' : 'pos'}" style="font-weight:800">${money(b.balance, f.currency)}</div>
          <div class="sub small">${f.billing_cycle === 'prepaid' && emptyPrepaid(f) ? (b.balance < -0.01 ? '🔴 الباقة خلصت — مستحق على الأسرة' : '🔴 الباقة خلصت') : b.balance < 0 ? 'مستحق على الأسرة' : f.billing_cycle === 'prepaid' ? (lowPrepaid(f) ? '🪫 الباقة قربت تخلص' : 'رصيد الباقة') : 'رصيد'}</div>
        </div>
      </div>
      ${b.balance < -0.01 ? famDueLine(f) : ''}
      <div class="meta"><span>واتساب: ${f.whatsapp ? `<b dir="ltr">${esc(f.whatsapp)}</b>` : `<a href="javascript:void(0)" onclick="openFamilyForm(${fid})">أضف الرقم</a>`}</span><span>حصص تمت: <b>${b.count}</b></span></div>
      ${f.notes ? `<div class="sub small mt">📝 ${esc(f.notes)}</div>` : ''}
      <div class="stu-list">
        ${studs.map(s => `<button class="stu-row" onclick="openStudentProfile(${jsq(s.id)})">
          <div class="stu-top"><b>${esc(s.name)}</b><span class="num">${s.default_price != null ? `${fmt(s.default_price)} ${esc(f.currency)}<span class="sub small">/ساعة</span>${s.price_tentative ? ' <span class="warn-txt small" style="cursor:pointer" onclick="event.stopPropagation(); openPendingRates()">💰 مؤقت</span>' : ''}` : '<span class="neg">بدون سعر</span>'}</span></div>
          <div class="sub small">${esc(s.grade_level)} · ${esc(CURRICULA[s.curriculum])}</div>
          ${plansOf(s.id).length ? `<div class="plan-lines">${plansOf(s.id).map(p => `<span class="plan ${p.tutor_id ? '' : 'no-tutor'}${p.ended_at ? ' ended' : ''}"${p.ended_at ? ' title="مش مكمّل مع المعلم ده"' : ''}>${p.ended_at ? '⏸ ' : ''}${esc(planLabel(p))}${p.student_price != null ? ` · <b>${fmt(p.student_price)} ${esc(f.currency)}</b>` : ''}</span>`).join('')}</div>` : ''}
          ${s.notes ? `<div class="small warn-note">⚠️ ${esc(s.notes)}</div>` : ''}
        </button>`).join('')}
        <button class="stu" style="background:transparent;border:1px dashed var(--brand)" onclick="openStudentForm(${fid})">+ طالب</button>
      </div>
      <div class="actions fam-acts">
        ${b.balance < -0.01 ? `<button class="btn btn-wa sm" onclick="openPaymentReminder(${fid})">📲 مطالبة</button>
        <button class="btn btn-brand sm" onclick="openPaymentForm(${fid})">+ دفعة</button>`
        : `<button class="btn btn-brand sm" onclick="openPaymentForm(${fid})">+ دفعة</button>
        <button class="btn btn-ghost sm" onclick="openFamilyInvoice(${fid})">📄 ${f.billing_cycle === 'prepaid' ? 'كشف رصيد' : 'فاتورة'}</button>`}
        ${famPortalNudge(f)}
        <span class="fam-acts-end">
          ${f.whatsapp_group ? `<a class="btn btn-ghost sm icon-btn" href="${esc(f.whatsapp_group)}" target="_blank" rel="noopener" title="جروب الأسرة">💬</a>` : ''}
          <button class="btn btn-ghost sm icon-btn more-btn" onclick="familyMore(${fid})" title="المزيد" aria-label="المزيد">⋯</button>
        </span>
      </div>
    </div>`;
  }
// آخر دفعة لكل أسرة (عشان "متأخرة من كام يوم") — بتتحمّل مرة كل دقيقة بالكتير
function loadFamPayDates() {
  if (state._fpLoading || (state.famLastPay && Date.now() - state._fpAt < 60e3)) return;
  state._fpLoading = true;
  q(sb.from('family_transactions').select('family_id,created_at').eq('type', 'payment').order('created_at', { ascending: false }))
    .then(rows => { const m = {}; rows.forEach(r => { if (!m[r.family_id]) m[r.family_id] = r.created_at; }); state.famLastPay = m; state._fpAt = Date.now(); if (document.getElementById('families-list')) renderFamilies(); })
    .catch(() => {}).finally(() => { state._fpLoading = false; });
}
// الأسرة عليها فلوس من كام يوم: من آخر دفعة (أو من أول حصة لو مدفعتش خالص)
function famLateDays(f) {
  if (!(famBalance(f).balance < -0.01) || f.billing_cycle === 'prepaid' && !emptyPrepaid(f)) return 0;
  const last = state.famLastPay?.[f.id] || f.created_at; if (!last) return 0;
  return Math.floor((Date.now() - new Date(last).getTime()) / 864e5);
}
function famDueLine(f) {
  const d = famLateDays(f), lp = state.famLastPay?.[f.id];
  return `<div class="sub small mt">${lp ? `آخر دفعة ${ago(lp)}` : 'لسه مادفعتش ولا مرة'}${d >= 15 ? ` · <span class="neg">⏰ متأخرة ${d} يوم</span>` : ''} · ${f.last_reminder_at ? `آخر مطالبة ${ago(f.last_reminder_at)}` : '<span class="warn-txt">مااتبعتلهاش مطالبة</span>'}</div>`;
}
// مطالبات الشهر: كل الأسر اللي عليها فلوس في شاشة واحدة، وكل واحدة بتتعلّم لما المطالبة تتبعت
function openDuesRound() {
  const list = state.families.filter(f => famBalance(f).balance < -0.01).sort((a, b) => famLateDays(b) - famLateDays(a));
  openModal(`📲 مطالبات (${list.length} أسرة)`, `<p class="sub small">الأسر اللي عليها فلوس، الأقدم الأول. دوس "مطالبة" تتفتح الرسالة جاهزة، وأول ما تبعتها بتتعلّم ✓ هنا.</p>
    <div class="list">${list.map(f => { const b = famBalance(f), d = famLateDays(f), sent = f.last_reminder_at && Date.now() - new Date(f.last_reminder_at) < 3 * 864e5;
      return `<div class="card item"><div class="item-head"><span><b>${esc(f.name)}</b><br><span class="sub small">${state.famLastPay?.[f.id] ? 'آخر دفعة ' + ago(state.famLastPay[f.id]) : 'مادفعتش لسه'}${d >= 15 ? ` · <span class="neg">${d} يوم</span>` : ''}${f.last_reminder_at ? ' · مطالبة ' + ago(f.last_reminder_at) : ''}</span></span>
        <span style="text-align:left"><b class="num neg">${money(b.balance, f.currency)}</b><br>${sent ? '<span class="pos small">✓ اتبعتت</span>' : `<button class="btn btn-wa sm" onclick="openPaymentReminder(${jsq(f.id)}, true)">📲 مطالبة</button>`}</span></div></div>`; }).join('') || '<div class="card empty">مفيش أسر عليها فلوس 👌</div>'}</div>`);
}
function openFamilyForm(id, pre) {
  const f = id ? byId(state.families, id) : (pre || null);
  const isNew = !id;
  const fields = [
    { name: 'name', label: 'اسم الأسرة', required: true, value: f?.name, placeholder: 'مثال: أسرة أحمد الشهري' },
    { name: 'parent_name', label: 'اسم ولي الأمر', value: f?.parent_name },
    [{ name: 'country', label: 'الدولة', type: 'select', required: true, value: f?.country || 'السعودية',
       options: Object.keys(COUNTRIES).map(k => ({ v: k, l: `${COUNTRIES[k].flag} ${k}` })) },
     { name: 'currency', label: 'عملة الدفع', type: 'select', required: true, value: f?.currency || 'SAR',
       options: CURRENCIES.map(c => ({ v: c, l: c })) }],
    { name: 'billing_cycle', label: 'طريقة المحاسبة', type: 'select', value: f?.billing_cycle || 'monthly', options: Object.entries(CYCLES).map(([v, l]) => ({ v, l })) },
    [{ name: 'cycle_start', label: 'بداية الباقة الحالية', type: 'date', value: f?.cycle_start || '', hint: 'للباقة بس — عدّ الحصص في التقرير بيبدأ من هنا' },
     { name: 'package_size', label: 'عدد حصص الباقة', type: 'number', value: f?.package_size ?? '', hint: 'مثال: 16' }],
    { name: 'whatsapp_group', label: 'لينك جروب واتساب الأسرة', type: 'url', value: f?.whatsapp_group, placeholder: 'https://chat.whatsapp.com/…' },
    { name: 'acquisition', label: 'جت لنا منين؟', value: f?.acquisition, placeholder: 'إحالة من أسرة … / حملة إعلانية / سوشيال ميديا', hint: 'بيظهر في لوحة الأعمال (مصادر العملاء)' },
    { name: 'no_cash_pickup', label: '💵 بيحوّلوا استلام نقدي بالجنيه (Cash pickup)؟', type: 'select', value: f?.no_cash_pickup ? '1' : '0', options: [{ v: '0', l: 'لأ — بيحوّلوا على الحساب أو المحفظة' }, { v: '1', l: 'آه (بالجنيه من البنك) — الفواتير تفكّرهم يحوّلوا على الحساب أو المحفظة' }], hint: 'لو آه: كل فاتورة بيتكتب فيها سطر يطلب منهم يختاروا «تحويل لحساب بنكي» أو «محفظة» بدل الاستلام النقدي' },
    { name: 'whatsapp', label: 'رقم واتساب ولي الأمر', type: 'tel', value: f?.whatsapp, placeholder: '9665xxxxxxxx', hint: 'بكود الدولة — للاستخدام الداخلي فقط ولا يظهر للمعلم' },
    { name: 'notes', label: 'ملاحظات', type: 'textarea', value: f?.notes },
  ];
  let extra = '';
  if (isNew) extra = `<h3 class="mt">أول طالب (اختياري)</h3>` + [
    { name: 'st_name', label: 'اسم الطالب' },
    [{ name: 'st_grade', label: 'الصف', type: 'select', placeholder: 'اختار الصف', options: [{ v: 'KG1', l: 'KG1' }, { v: 'KG2', l: 'KG2' }, ...ST_ORD.map((o, i) => ({ v: String(i + 1), l: `الصف ${o} (${i + 1})` })), { v: 'adult', l: 'كبار' }] },
     { name: 'st_sys', label: 'المنهج / المدرسة', type: 'select', value: 'uae', options: Object.entries(ST_SYS).map(([v, l]) => ({ v, l })), hint: 'المسار واللغة تكمّلهم من «تعديل الطالب» بعدين' }],
    { name: 'st_price', label: 'سعر الساعة (بعملة الأسرة)', type: 'number' },
  ].map(x => Array.isArray(x) ? `<div class="field-row">${x.map(fieldHtml).join('')}</div>` : fieldHtml(x)).join('');
  openModal(!isNew ? 'تعديل الأسرة' : 'أسرة جديدة', formHtml(fields, 'حفظ', extra));
  document.getElementById('f_country').addEventListener('change', e => {
    document.getElementById('f_currency').value = COUNTRIES[e.target.value].cur;
  });
  window._formSubmit = () => runSubmit(async () => {
    const row = { name: fv('name'), parent_name: fv('parent_name') || null, country: fv('country'), currency: fv('currency'), whatsapp: fv('whatsapp') || null, whatsapp_group: cleanGroup(fv('whatsapp_group')), acquisition: fv('acquisition') || null, no_cash_pickup: fv('no_cash_pickup') === '1', billing_cycle: fv('billing_cycle'), cycle_start: fv('cycle_start') || null, package_size: fnum('package_size') || null, notes: fv('notes') || null };
    if (isNew && fv('st_name') && !fv('st_grade')) return formError('اكتب صف الطالب أو امسح اسمه');
    if (!isNew) {
      await q(sb.from('families').update(row).eq('id', f.id));
    } else {
      const [nf] = await q(sb.from('families').insert(row).select());
      if (pre?._leadId) { await q(sb.from('leads').update({ family_id: nf.id, status: 'won', stage: 4, status_at: new Date().toISOString() }).eq('id', pre._leadId)); state.leads = null; }
      if (fv('st_name')) {
        await q(sb.from('students').insert({ family_id: nf.id, name: fv('st_name'), grade_level: stGradeText(fv('st_grade'), fv('st_sys'), null), edu_system: fv('st_sys'), curriculum: ['us', 'uk'].includes(fv('st_sys')) ? 'international' : 'arabic', default_price: fnum('st_price') }));
      }
    }
    closeModal(); showToast('تم الحفظ ✓'); await refreshAll();
  });
}
/* 🎓 منهج الطالب كاختيارات (مش كتابة حرة) — هو اللي بيحدد رحلات المناهج اللي تظهرله */
const ST_ORD = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر', 'الحادي عشر', 'الثاني عشر'];
const ST_SYS = { uae: '🇦🇪 إماراتي (وزارة)', us: '🇺🇸 أمريكي', uk: '🇬🇧 بريطاني', ksa: '🇸🇦 سعودي', eg: '🇪🇬 مصري', oth: 'خاص / تاني' };
const ST_STREAM = { gen: 'عام', adv: 'متقدم', elite: 'نخبة', applied: 'تطبيقي (مسار الوزارة)', ats: 'مدرسة تطبيقية (ATS)', one: 'ابتدائي (مسار واحد)' };
const ST_LANG = { ar: 'بالعربي', en: 'بالإنجليزي (Inspire / Reveal)', mix: 'العلوم عربي والرياضيات إنجليزي' };
function stGradeNo(g) { g = String(g || ''); if (/KG\s*1/i.test(g)) return 'KG1'; if (/KG\s*2/i.test(g)) return 'KG2'; if (/كبار|جامعي/.test(g)) return 'adult';
  for (let i = ST_ORD.length - 1; i >= 0; i--) if (g.includes('الصف ' + ST_ORD[i])) return String(i + 1); const m = g.match(/\b(1[0-2]|[1-9])\b/); return m ? m[1] : ''; }
function stGradeText(no, sys, stream) {
  const base = no === 'KG1' || no === 'KG2' ? no : no === 'adult' ? 'كبار' : no ? 'الصف ' + ST_ORD[Number(no) - 1] : '';
  const suf = sys === 'uae' ? ({ gen: ' - عام', adv: ' - متقدم', elite: ' - نخبة', applied: ' - تطبيقي', ats: ' - مدرسة تطبيقية' }[stream] || '')
    : { us: ' - أمريكي', uk: ' - بريطاني', ksa: ' - منهج سعودي', eg: ' - مصري' }[sys] || '';
  return base + suf;
}
function stCurrToggle() { const uae = document.getElementById('f_edu_system')?.value === 'uae';
  ['wrap_stream'].forEach(i => document.getElementById(i)?.classList.toggle('hidden', !uae)); }
function openStudentForm(familyId, id) {
  const s = id ? byId(state.students, id) : null;
  const fam = byId(state.families, familyId);
  const fields = [
    [{ name: 'name', label: 'اسم الطالب', required: true, value: s?.name },
     { name: 'gender', label: 'ولد ولا بنت؟', type: 'select', value: s?.gender || '', options: [{ v: '', l: 'تلقائي من الاسم' }, { v: 'f', l: '👧 بنت' }, { v: 'm', l: '👦 ولد' }] }],
    [{ name: 'g_no', label: 'الصف', type: 'select', required: true, value: stGradeNo(s?.grade_level), placeholder: 'اختار الصف',
       options: [{ v: 'KG1', l: 'KG1' }, { v: 'KG2', l: 'KG2' }, ...ST_ORD.map((o, i) => ({ v: String(i + 1), l: `الصف ${o} (${i + 1})` })), { v: 'adult', l: 'كبار' }] },
     { name: 'edu_system', label: 'المنهج / المدرسة', type: 'select', required: true, value: s?.edu_system || (fam.country === 'السعودية' ? 'ksa' : fam.country === 'مصر' ? 'eg' : 'uae'), options: Object.entries(ST_SYS).map(([v, l]) => ({ v, l })) }],
    [{ name: 'stream', label: 'المسار', type: 'select', value: s?.stream || (/متقدم/.test(s?.grade_level || '') ? 'adv' : /نخبة/.test(s?.grade_level || '') ? 'elite' : /عام/.test(s?.grade_level || '') ? 'gen' : ''), placeholder: 'مش عارف', options: Object.entries(ST_STREAM).map(([v, l]) => ({ v, l })) },
     { name: 'stem_lang', label: 'العلوم والرياضيات بتتدرس', type: 'select', value: s?.stem_lang || '', placeholder: 'مش عارف', options: Object.entries(ST_LANG).map(([v, l]) => ({ v, l })), hint: 'ده اللي بيحدد رحلات المناهج اللي تظهر للطالب' }],
    [{ name: 'default_price', label: `سعر الساعة برايفت (${fam.currency})`, type: 'number', value: s?.default_price, hint: 'بيتحسب على المدة الفعلية (ساعة ونص = 1.5 × السعر).' },
     { name: 'group_price', label: `سعر الساعة في المجموعة (${fam.currency})`, type: 'number', value: s?.group_price, hint: 'اختياري — لو بياخد حصص مجموعات.' }],
    { name: 'price_tentative', label: 'السعر ده', type: 'select', value: s?.price_tentative ? '1' : '0', options: [{ v: '0', l: '✅ مؤكد' }, { v: '1', l: '💰 مؤقت — لسه مش متأكدين' }], hint: 'المؤقت بيفضل ظاهر في التنبيهات لحد ما يتأكد.' },
    { name: 'notes', label: 'ملاحظات', type: 'textarea', value: s?.notes },
  ];
  const plans = s ? plansOf(s.id) : [];
  const planBlock = `<div class="field"><label>المواد والمعلمين</label>
    <datalist id="subj-list2">${SUBJECT_LIST.map(x => `<option value="${x}">`).join('')}</datalist>
    <div class="plan-head small sub"><span>المادة</span><span>بالأسبوع</span><span>المعلم</span><span>أجره/س</span><span>سعر الأسرة</span><span></span></div>
    <div id="plan-rows">${(plans.length ? plans : [{}]).map(planRowHtml).join('')}</div>
    <button type="button" class="btn btn-ghost sm" onclick="document.getElementById('plan-rows').insertAdjacentHTML('beforeend', planRowHtml())">+ مادة</button></div>`;
  const del = s && isAdmin ? `<button type="button" class="btn btn-danger" style="margin-top:6px" onclick="closeModal(); confirmDelete(${jsq('الطالب ' + s.name)}, () => q(sb.from('students').delete().eq('id', ${jsq(s.id)})))">حذف الطالب</button>` : '';
  openModal(`${s ? 'تعديل طالب' : 'طالب جديد'} — ${fam.name}`, formHtml(fields, 'حفظ', planBlock + del));
  document.getElementById('f_edu_system')?.addEventListener('change', stCurrToggle); stCurrToggle();
  window._formSubmit = () => runSubmit(async () => {
    const row = { family_id: familyId, name: fv('name'), ...(fv('gender') ? { gender: fv('gender') } : {}), ...(() => { const sys = fv('edu_system'), stream = sys === 'uae' ? fv('stream') || null : null, lang = fv('stem_lang') || null;
        return { grade_level: stGradeText(fv('g_no'), sys, stream), edu_system: sys, stream, stem_lang: lang, curr_confirmed_at: new Date().toISOString(),
          curriculum: sys === 'us' || sys === 'uk' ? 'international' : lang === 'en' ? 'languages' : 'arabic' }; })(), default_price: fnum('default_price'), group_price: fnum('group_price'), notes: fv('notes') || null, price_tentative: fv('price_tentative') === '1' };
    let sid = s?.id;
    // كان مؤقت واتأكد → نعدّل الحصص اللي اتسجلت بالسعر المؤقت
    if (s?.price_tentative && !row.price_tentative && row.default_price > 0) { const { error } = await sb.rpc('confirm_student_price', { p_student: s.id, p_price: row.default_price }); if (error) throw error; }
    if (s) await q(sb.from('students').update(row).eq('id', s.id));
    else { const [ns] = await q(sb.from('students').insert(row).select()); sid = ns.id; }
    const rows = [...document.querySelectorAll('#plan-rows .plan-row')].map(r => ({
      student_id: sid, subject: r.querySelector('.pl-subject').value.trim(),
      weekly_sessions: r.querySelector('.pl-weekly').value ? Number(r.querySelector('.pl-weekly').value) : null,
      tutor_id: r.querySelector('.pl-tutor').value || null,
      tutor_rate_egp: r.querySelector('.pl-rate').value ? Number(r.querySelector('.pl-rate').value) : null,
      student_price: r.querySelector('.pl-price').value ? Number(r.querySelector('.pl-price').value) : null,
      ...(r.dataset.rc ? { rate_confirmed: r.dataset.rc === '1' } : {}),
      meeting_link: r.dataset.link || null, ended_at: r.dataset.ended || null, ...(r.dataset.created ? { created_at: r.dataset.created } : {}),
    })).filter(x => x.subject);
    // 📒 لو أجر المعلم أو سعر الأسرة في خطة مختلف عن آخر حصة فعلية بينهم → تأكيد
    if (s) { const warns = [];
      for (const r of rows.filter(x => x.tutor_id && (x.tutor_rate_egp != null || x.student_price != null))) {
        try { const { data } = await sb.rpc('price_memory', { p_student: sid, p_tutor: r.tutor_id }); const l = data?.pair?.[0]; if (!l) continue;
          const old = plans.find(p => p.tutor_id === r.tutor_id && p.subject === r.subject);
          if (old && old.tutor_rate_egp == r.tutor_rate_egp && old.student_price == r.student_price) continue; // ماتغيرش
          const tn = byId(state.tutors, r.tutor_id)?.name || '';
          if (r.tutor_rate_egp != null && Math.abs(r.tutor_rate_egp - l.tutor_cost) > 0.01) warns.push(`${r.subject} مع ${tn}: أجر ${r.tutor_rate_egp} ≠ آخر حصة ${fmt(l.tutor_cost)} (${fmtShortDate(l.last_at)})`);
          if (r.student_price != null && Math.abs(r.student_price - l.student_price) > 0.01) warns.push(`${r.subject} مع ${tn}: سعر الأسرة ${r.student_price} ≠ آخر حصة ${fmt(l.student_price, 2)} (${fmtShortDate(l.last_at)})`);
        } catch (e) {}
      }
      if (warns.length && !confirm(`⚠️ أسعار مختلفة عن آخر اتفاق فعلي:\n${warns.join('\n')}\n\nدي أسعار جديدة متفق عليها فعلاً؟`)) return;
    }
    if (s) await q(sb.from('student_subjects').delete().eq('student_id', sid));
    if (rows.length) await q(sb.from('student_subjects').insert(rows));
    closeModal(); showToast('تم الحفظ ✓'); await refreshAll();
  });
}
function planRowHtml(p = {}) {
  return `<div class="plan-row${p.ended_at ? ' ended' : ''}"${p.id ? ` data-rc="${p.rate_confirmed === false ? '0' : '1'}"` : ''} data-link="${esc(p.meeting_link || '')}" data-ended="${esc(p.ended_at || '')}" data-created="${esc(p.created_at || '')}">
    <input class="input pl-subject" placeholder="المادة" value="${esc(p.subject || '')}" list="subj-list2">
    <input class="input pl-weekly" type="number" min="1" max="14" inputmode="numeric" placeholder="×أسبوع" value="${esc(p.weekly_sessions ?? '')}">
    <select class="input pl-tutor"><option value="">— بدون —</option>${state.tutors.map(t => `<option value="${esc(t.id)}" ${t.id === p.tutor_id ? 'selected' : ''}>${esc(tutLabel(t))}</option>`).join('')}</select>
    <input class="input pl-rate" type="number" min="0" step="5" inputmode="numeric" placeholder="أجر/س" title="أجر المعلم في الساعة للطالب ده (لو مختلف عن أجره الافتراضي)" value="${esc(p.tutor_rate_egp ?? '')}">
    <input class="input pl-price" type="number" min="0" step="0.5" inputmode="decimal" placeholder="سعر الأسرة" title="سعر الساعة للأسرة في المادة دي — سيبه فاضي لو زي سعر الطالب العام" value="${esc(p.student_price ?? '')}">
    <span class="pl-btns"><button type="button" class="btn btn-ghost icon pl-end" title="${p.ended_at ? 'رجّعه — هيظهر للمعلم تاني' : 'الطالب خلاص مش مكمّل مع المعلم ده — يختفي من «طلابي» عنده'}" onclick="planToggleEnd(this)">${p.ended_at ? '▶' : '⏸'}</button><button type="button" class="btn btn-ghost icon" onclick="this.closest('.plan-row').remove()">✕</button></span>
    ${p.ended_at ? `<div class="pl-ended-note small sub">⏸ مش مكمّل مع المعلم ده من ${esc(fmtDate(p.ended_at))} — مش ظاهر عنده في «طلابي»</div>` : ''}
  </div>`;
}
function planToggleEnd(btn) {
  const r = btn.closest('.plan-row'), on = !r.dataset.ended;
  r.dataset.ended = on ? new Date().toISOString() : ''; r.classList.toggle('ended', on);
  btn.textContent = on ? '▶' : '⏸';
  r.querySelector('.pl-ended-note')?.remove();
  if (on) r.insertAdjacentHTML('beforeend', '<div class="pl-ended-note small sub">⏸ هيختفي من «طلابي» عند المعلم بعد الحفظ (ولو حجزتله حصة جديدة معاه بيرجع لوحده)</div>');
}
async function openFamilyStatement(familyId) {
  const f = byId(state.families, familyId);
  const studIds = state.students.filter(s => s.family_id === familyId).map(s => s.id);
  try {
    const [tx, ss] = await Promise.all([
      q(sb.from('family_transactions').select('*').eq('family_id', familyId)),
      studIds.length ? fetchAll(() => sb.from('sessions').select('*').in('student_id', studIds).eq('status', 'done').order('id')) : [],
    ]);
    const rows = [
      ...tx.map(t => ({ at: t.created_at, desc: (t.type === 'refund' ? 'استرداد' : t.type === 'discount' ? '🎁 خصم' : 'دفعة') + (t.note ? ` — ${t.note}` : ''), amt: t.type === 'refund' ? -Number(t.amount) : Number(t.amount), id: t.id, kind: 'tx' })),
      ...ss.map(s => ({ at: s.scheduled_at, desc: `${kindWord(s)} ${byId(state.students, s.student_id)?.name || ''}${s.subject ? ' — ' + s.subject : ''} (${durLabel(sMins(s))})`, amt: -charges(s).fam, kind: 'session' })),
    ].sort((a, b) => new Date(a.at) - new Date(b.at));
    let run = 0;
    const body = rows.map(r => { run += r.amt; return `<tr>
      <td class="num">${fmtShortDate(r.at)}</td><td>${esc(r.desc)}</td>
      <td class="num ${r.amt < 0 ? 'neg' : 'pos'}">${fmt(r.amt, 2)}</td><td class="num">${fmt(run, 2)}</td>
      <td>${r.kind === 'tx' && isAdmin ? `<button class="btn btn-danger sm" onclick="closeModal(); confirmDelete('هذه الدفعة', () => q(sb.from('family_transactions').delete().eq('id', ${jsq(r.id)})))">حذف</button>` : ''}</td></tr>`; }).reverse().join('');
    openModal(`كشف حساب — ${f.name}`, `
      <div class="kpis mb">
        <div class="card kpi"><div class="l">الرصيد الحالي</div><div class="v num ${run < 0 ? 'neg' : 'pos'}">${money(run, f.currency)}</div></div>
      </div>
      <div class="scrollx"><table><thead><tr><th>التاريخ</th><th>البيان</th><th>المبلغ</th><th>الرصيد</th><th></th></tr></thead>
      <tbody>${body || '<tr><td colspan="5" class="empty">لا توجد حركات بعد</td></tr>'}</tbody></table></div>
      <p class="sub small">الرصيد = المدفوعات − أسعار الحصص اللي تمت. الحصص الملغاة لا تُخصم.</p>
      <div class="modal-foot"><button class="btn btn-brand" onclick="openPaymentForm(${jsq(familyId)})">+ تسجيل دفعة</button></div>`);
  } catch (e) { showToast(dbError(e), true); }
}
/* ----- دفعات الأسر: طريقة الاستلام + اللي وصل فعلاً بالجنيه ----- */
const PAY_METHODS = ['ويسترن يونيون', 'تطبيق تحويل', 'استلام بالجنيه المصري', 'تحويل بنكي', 'أخرى'];
const CYCLES = { monthly: 'شهري', weekly: 'أسبوعي', prepaid: 'مقدّم (باقة)' };
function txEgp(t) { // الجنيه اللي وصل فعلاً (أو تقدير بسعر السوق لو ماتسجلش)
  if (t.type === 'discount') return { v: 0, est: false }; // الخصم مش فلوس داخلة
  const sign = t.type === 'refund' ? -1 : 1;
  if (t.received_egp != null) return { v: sign * Number(t.received_egp), est: false };
  return { v: sign * Number(t.amount) * Number(t.market_rate || fxRate(t.currency)), est: t.currency !== 'EGP' };
}
function txFxDiff(t) { // فرق العملة = الواصل فعلاً − المبلغ × سعر السوق يوم الدفع
  if (t.type === 'discount' || t.received_egp == null || t.currency === 'EGP' || !t.market_rate) return null;
  const sign = t.type === 'refund' ? -1 : 1;
  return sign * (Number(t.received_egp) - Number(t.amount) * Number(t.market_rate));
}
function openPaymentForm(familyId, pre = {}) {
  if (!state.families.length) { showToast('أضف أسرة الأول', true); switchTab('families'); return; }
  const fields = [
    { name: 'family_id', label: 'الأسرة', type: 'select', searchable: true, required: true, placeholder: 'اختر الأسرة…', value: familyId,
      options: state.families.map(f => ({ v: f.id, l: `${f.name} (${f.currency})` })) },
    [{ name: 'type', label: 'النوع', type: 'select', value: 'payment', options: [{ v: 'payment', l: 'دفعة مستلمة' }, { v: 'discount', l: '🎁 خصم للأسرة' }, { v: 'refund', l: 'استرداد للأسرة' }] },
     { name: 'method', label: 'طريقة الاستلام', type: 'select', value: 'ويسترن يونيون', options: PAY_METHODS.map(m => ({ v: m, l: m })) }],
    { name: 'recv_how', label: 'الفلوس وصلتك إزاي؟', type: 'select', value: 'direct', options: [{ v: 'direct', l: '🏦📱 نزلت على الحساب البنكي أو المحفظة' }, { v: 'cash_egp', l: '🏃 استلمتها كاش بالجنيه من البنك / الصرافة' }, { v: 'cash_usd', l: '💵 استلمتها كاش بالدولار' }], hint: 'لو «كاش بالجنيه»: الفواتير الجاية للأسرة هتطلب منهم يحوّلوا على الحساب أو المحفظة. الدولار مفيش مشكلة فيه.' },
    { name: 'amount', label: 'المبلغ اللي اتحسب للأسرة', type: 'number', required: true, hint: 'بعملة الأسرة', value: pre.amount ?? undefined },
    { name: 'received_egp', label: 'المبلغ اللي وصلك فعلاً بالجنيه', type: 'number', hint: ' ' },
    { name: 'date', label: 'تاريخ الاستلام', type: 'date', value: todayStr() },
    { name: 'note', label: 'ملاحظة', placeholder: 'مثال: شهر أكتوبر — رقم الحوالة MTCN …', value: pre.note || undefined },
  ];
  openModal('تسجيل دفعة', formHtml(fields, 'تسجيل', `<label class="radio mb hidden" id="wrap_newpkg"><input type="checkbox" id="f_newpkg"> دي باقة جديدة — ابدأ عدّ الحصص من أول حصة بعد النهارده
    <span class="field-row" style="display:flex;gap:8px;align-items:center;margin-top:6px">عدد الحصص: <input id="f_newpkg_n" class="input" type="number" min="1" style="width:90px"></span></label>`));
  const $ = n => document.getElementById('f_' + n);
  const upd = () => {
    const f = byId(state.families, $('family_id').value);
    const cur = f?.currency || '';
    const np = document.getElementById('wrap_newpkg'); if (np) { np.classList.toggle('hidden', f?.billing_cycle !== 'prepaid'); const nn = document.getElementById('f_newpkg_n'); if (nn && !nn.value && f?.package_size) nn.value = f.package_size; }
    document.getElementById('hint_amount').textContent = cur ? `بالـ ${cur} — ده اللي بيتخصم من مستحقات الأسرة` : 'بعملة الأسرة';
    const egpFam = cur === 'EGP';
    const egpPay = $('method').value === 'استلام بالجنيه المصري';
    const isDisc = $('type').value === 'discount';
    document.getElementById('wrap_received_egp').classList.toggle('hidden', isDisc || egpFam || (!isAdmin && !egpPay));
    document.getElementById('wrap_method')?.classList.toggle('hidden', isDisc);
    document.getElementById('wrap_recv_how')?.classList.toggle('hidden', isDisc);
    document.querySelector('#wrap_amount label').textContent = isDisc ? 'قيمة الخصم' : 'المبلغ اللي اتحسب للأسرة';
    // استلام بالمصري: اكتب الجنيه واحنا نحسب المقابل بعملة الأسرة (لو المبلغ ماتكتبش يدوي)
    if (egpPay && !egpFam && document.activeElement === $('received_egp') && fxRate(cur)) {
      const g = Number($('received_egp').value) || 0;
      let a = g ? Math.round(g / (Math.round(fxRate(cur) * 100) / 100) * 100) / 100 : 0;
      const due = -famBalance(f).balance; // لو دفعوا مقابل الفاتورة بالظبط (فرق تقريب الجنيه) → نسجّل المستحق بالظبط
      if (a && due > 0 && Math.abs(a - due) <= Math.max(0.5, due * 0.01)) a = Math.round(due * 100) / 100;
      $('amount').value = a || '';
    }
    const amt = Number($('amount').value) || 0, got = Number($('received_egp').value) || 0, mr = fxRate(cur);
    let h = cur && !egpFam ? `بسعر السوق النهارده ≈ ${fmt(amt * mr, 2)} ج (1 ${cur} = ${fmt(mr, 4)} ج).` : '';
    if (got && amt && !egpFam) {
      const eff = got / amt, diff = got - amt * mr;
      h += ` السعر الفعلي اللي وصلك: ${fmt(eff, 4)} ج — ${diff >= 0 ? 'مكسب' : 'خسارة'} فرق عملة ${fmt(Math.abs(diff), 2)} ج.`;
    }
    if (egpPay && !egpFam) h = `اكتب الجنيهات اللي وصلت، والمقابل بالـ ${cur} هيتحسب لوحده فوق (بسعر ${fmt(mr, 2)}). لو دفعوا مقابل الفاتورة، هيتسجل المستحق بالظبط من غير كسور.`;
    else if (!egpFam) h += ' لو مش عارفه دلوقتي سيبه فاضي وعدّله بعدين.';
    document.getElementById('hint_received_egp').textContent = h;
    document.querySelector('#wrap_received_egp label').textContent = $('method').value === 'استلام بالجنيه المصري'
      ? 'المبلغ اللي استلمته بالجنيه *' : 'المبلغ اللي وصلك فعلاً بالجنيه';
  };
  ['family_id', 'amount', 'received_egp', 'method', 'type'].forEach(n => { $(n).addEventListener('input', upd); $(n).addEventListener('change', upd); });
  upd();
  window._formSubmit = () => runSubmit(async () => {
    const f = byId(state.families, fv('family_id'));
    const amount = fnum('amount');
    if (!(amount > 0)) return formError('اكتب مبلغ صحيح');
    const disc = fv('type') === 'discount';
    const got = disc ? null : f.currency === 'EGP' ? amount : fnum('received_egp');
    if (!disc && fv('method') === 'استلام بالجنيه المصري' && !(got > 0)) return formError('اكتب المبلغ اللي استلمته بالجنيه');
    const d = fv('date') ? new Date(`${fv('date')}T12:00:00`) : new Date();
    const dueBefore = -famBalance(f).balance;
    const txr = await q(sb.from('family_transactions').insert({ family_id: f.id, amount, currency: f.currency, type: fv('type'), method: disc ? 'خصم' : fv('method'),
      received_egp: got || null, note: [fv('note'), !disc && fv('recv_how') === 'cash_egp' ? 'استلام كاش بالجنيه' : !disc && fv('recv_how') === 'cash_usd' ? 'استلام كاش بالدولار' : ''].filter(Boolean).join(' — ') || null, created_at: d.toISOString() }).select('id').single());
    // u189: استلام كاش بالجنيه → الأسرة تتعلّم (الفواتير تطلب التحويل على الحساب أو المحفظة)؛ الدولار لأ
    if (!disc && fv('recv_how') === 'cash_egp' && !f.no_cash_pickup)
      try { await q(sb.from('families').update({ no_cash_pickup: true }).eq('id', f.id)); f.no_cash_pickup = true; showToast('اتعلّمت الأسرة: الفواتير الجاية هتطلب التحويل على الحساب أو المحفظة'); } catch (e) {}
    // u185: الأسرة دفعت الرقم الصحيح من إجمالي المستحق → الكسر الباقي (أقل من 1) يتسجّل خصم لوحده
    if (!disc && f.billing_cycle !== 'prepaid') { const fr = fracOf(dueBefore);
      if (fr.frac && Math.abs(amount - fr.whole) < 0.005) try { await q(sb.from('family_transactions').insert({ family_id: f.id, amount: fr.frac, currency: f.currency, type: 'discount', method: 'خصم',
        note: `خصم الكسر من إجمالي المستحق (${fmt(dueBefore, 2)} → ${fmt(fr.whole)})`, created_at: d.toISOString() })); } catch (e) {} }
    if (pre.claimId) { await q(sb.from('payment_claims').update({ status: 'confirmed', transaction_id: txr.id, decided_at: new Date().toISOString(), decided_by: currentSupervisor?.id || null }).eq('id', pre.claimId));
      state.claims = (state.claims || []).filter(x => x.id !== pre.claimId); }
    if (f.billing_cycle === 'prepaid' && document.getElementById('f_newpkg')?.checked)
      await q(sb.from('families').update({ cycle_start: fv('date') || todayStr(), package_size: Number(document.getElementById('f_newpkg_n').value) || f.package_size || null }).eq('id', f.id));
    closeModal(); showToast('تم تسجيل الدفعة ✓'); await refreshAll();
  });
}
function openEditReceived(txId) {
  const t = (state.fin?.tx || []).find(x => x.id === txId); if (!t) return;
  // سعر الدولار يوم الدفع = سعر الدرهم يومها × 3.6725 (الدرهم مربوط بالدولار)
  const usdDay = t.usd_rate ? Number(t.usd_rate) : t.currency === 'AED' && t.market_rate ? Math.round(Number(t.market_rate) * 3.6725 * 10000) / 10000
    : t.currency === 'SAR' && t.market_rate ? Math.round(Number(t.market_rate) * 3.75 * 10000) / 10000 : '';
  openModal('تعديل المبلغ اللي وصل', formHtml([
    { name: 'received_usd', label: 'لو وصلت دولار: كام دولار؟ (سيبها فاضية لو وصلت جنيه)', type: 'number', value: t.received_usd ?? '' },
    { name: 'usd_rate', label: 'سعر الدولار يوم الاستلام', type: 'number', value: usdDay, hint: 'الجنيه بيتثبت بسعر يوم الاستلام ومش بيتغير بعد كده — صرفت الدولار بعدين ولا لأ ده مايأثرش على الإيراد' },
    { name: 'received_egp', label: `${money(t.amount, t.currency)} وصلوا كام جنيه؟`, type: 'number', required: true, value: t.received_egp ?? '',
      hint: `بسعر السوق يوم الدفع ≈ ${fmt(Number(t.amount) * Number(t.market_rate || fxRate(t.currency)), 2)} ج` },
    { name: 'method', label: 'طريقة الاستلام', type: 'select', value: t.method || 'ويسترن يونيون', options: PAY_METHODS.map(m => ({ v: m, l: m })) },
  ], 'حفظ'));
  const $ = n => document.getElementById('f_' + n);
  const usdCalc = () => { const u = Number($('received_usd').value), r = Number($('usd_rate').value); if (u > 0 && r > 0) $('received_egp').value = (u * r).toFixed(2); };
  ['received_usd', 'usd_rate'].forEach(n => $(n).addEventListener('input', usdCalc));
  window._formSubmit = () => runSubmit(async () => {
    const usd = fnum('received_usd') || null;
    await q(sb.from('family_transactions').update({ received_egp: fnum('received_egp'), method: fv('method'),
      received_usd: usd, usd_rate: usd ? fnum('usd_rate') || null : null }).eq('id', t.id));
    closeModal(); showToast('تم الحفظ ✓'); await loadFinance(true);
  });
}

/* u192: بيانات التحويل جوه الفاتورة — للأسرة الجديدة (لسه مادفعتش ولا مرة) وللأسر اللي بتحوّل استلام نقدي بالجنيه.
   الأسر القديمة اللي بتحوّل عادي مش محتاجاها (حافظين الرقم في التطبيق عندهم) → الفاتورة تفضل قصيرة */
// u193: طريقة التحويل حسب بلد الأسرة (التطبيقات اللي الأسر بتستخدمها فعلاً وسعرها أحسن من تحويل البنك المباشر)
const PAY_HOWTO = {
  'الإمارات': 'الأسهل والأوفر: تطبيق *Taptap Send* أو أي صرافة (الأنصاري / لولو / الفردان / الرستماني) — من التطبيق أو الفرع.',
  'السعودية': 'الأسهل والأوفر: تطبيق *برق (Barq)* أو أي تطبيق تحويل للخارج.',
  'مصر': 'حوّلوا على طول من *إنستاباي* أو من أي محفظة.',
};
async function invPayBlock(f, allTx) {
  const paidBefore = (allTx || []).some(t => t.type === 'payment');
  if (paidBefore && !f.no_cash_pickup) return '';
  try {
    const list = (state.payMethods || await q(sb.from('payment_methods').select('*').order('sort').order('created_at'))).filter(m => m.active);
    state.payMethods = state.payMethods || list;
    if (!list.length) return '';
    const abroad = f.country !== 'مصر';
    const dests = list.map(m => `${m.icon || '💳'} *${m.title}*\n` + (m.fields || []).map(x => `${x.label}: ${x.value}`).join('\n')).join('\n\n');
    return `\n\n💳 *طريقة التحويل*\n${PAY_HOWTO[f.country] || PAY_HOWTO['الإمارات']}${abroad ? '\nفي التطبيق اختاروا «تحويل لحساب بنكي في مصر» أو «تحويل لمحفظة»، على البيانات دي:' : ''}\n\n${dests}`
      + `${abroad ? '\n\n⚠️ بلاش التحويل من حساب البنك بتاعكم مباشرة (سعر الصرف فيه أقل بكتير)، وبلاش «استلام نقدي / Cash pickup».' : ''}\nوبعد التحويل ابعتولنا صورة الإيصال 🙏`;
  } catch (e) { return ''; }
}
/* u187: أسر بتحوّل استلام نقدي (Cash pickup) → سطر في الفاتورة يطلب التحويل على الحساب البنكي أو المحفظة */
const cashPickupLine = f => f?.no_cash_pickup ? `\n🙏 رجاء عند التحويل: اختاروا «تحويل لحساب بنكي في مصر» أو «تحويل لمحفظة» — مش «استلام نقدي / Cash pickup»، علشان الحوالة توصل على طول من غير تأخير. بيانات الحساب والمحفظة نبعتهالكم تاني لو محتاجينها.` : '';
/* u185: كسر الإجمالي (أقل من 1 درهم/ريال/جنيه) بنسامح فيه — على إجمالي المستحق كله مرة واحدة، مش على كل شهر لوحده */
const fracOf = due => { const r = Math.round(due * 100) / 100, w = Math.floor(r + 1e-9), fr = Math.round((r - w) * 100) / 100; return { whole: w, frac: fr >= 0.01 ? fr : 0 }; };
/* ----- فواتير الأسر حسب طريقة المحاسبة ----- */
function periodFor(cycle, which) { // which: 0 = الحالية، -1 = اللي فاتت
  const now = new Date();
  if (cycle === 'weekly') {
    const from = weekStart(todayStr()); from.setDate(from.getDate() + 7 * which);
    const to = new Date(from); to.setDate(to.getDate() + 7);
    return { from, to, label: which ? 'الأسبوع اللي فات' : 'الأسبوع ده' };
  }
  if (cycle === 'prepaid') {
    const to = new Date(parseDay(todayStr()).getTime() + 864e5), from = new Date(to.getTime() - (which ? 60 : 30) * 864e5);
    return { from, to, label: which ? 'آخر 60 يوم' : 'آخر 30 يوم' };
  }
  const from = new Date(now.getFullYear(), now.getMonth() + which, 1), to = new Date(now.getFullYear(), now.getMonth() + which + 1, 1);
  return { from, to, label: `شهر ${from.toLocaleDateString('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' })}` };
}
function lowPrepaid(f) { // لسه فيها رصيد بس أقل من ساعتين
  if (f.billing_cycle !== 'prepaid') return false;
  const prices = state.students.filter(s => s.family_id === f.id).map(s => Number(s.default_price || 0));
  const hour = Math.max(20, ...prices), bal = famBalance(f).balance;
  return bal > 0.01 && bal < 2 * hour;
}
function emptyPrepaid(f) { return f.billing_cycle === 'prepaid' && famBalance(f).balance <= 0.01; } // الباقة خلصت
function finPeriod() { // فترة قسم المالية المختارة
  const r = state.fin?.range || finRange();
  const whole = r.fromD.getDate() === 1 && r.toD.getDate() === 1 && (r.toD.getMonth() - r.fromD.getMonth() + 12) % 12 === 1;
  if (r.sel && r.sel !== 'custom' && r.sel !== 'this' && r.sel !== 'last' && FIN_LBL[r.sel]) return { from: r.fromD, to: r.toD, label: `${FIN_LBL[r.sel]} (${r.fromD.toLocaleDateString('ar-EG-u-nu-latn', { month: 'short', year: 'numeric' })} – ${new Date(r.toD.getTime() - 864e5).toLocaleDateString('ar-EG-u-nu-latn', { month: 'short', year: 'numeric' })})` };
  return { from: r.fromD, to: r.toD, label: whole ? `شهر ${r.fromD.toLocaleDateString('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' })}` : `الفترة من ${r.from} إلى ${r.toIncl}` };
}
// ملخص لكل طالب: عدد الحصص لكل مادة والوقت والمبلغ
function perStudentSummary(ss) {
  const m = {};
  ss.forEach(s => { const x = m[s.student_id] ||= { mins: 0, amt: 0, subj: {} }; x.mins += sMins(s); x.amt += charges(s).fam; const k = s.subject || 'حصة'; x.subj[k] = (x.subj[k] || 0) + sMins(s) / 60; });
  return Object.entries(m).map(([sid, x]) => ({ st: byId(state.students, sid), ...x, n: x.mins / 60, subj: Object.fromEntries(Object.entries(x.subj).map(([k, v]) => [k, fmtU(v)])) })).sort((a, b) => (a.st?.name || '').localeCompare(b.st?.name || '', 'ar'));
}
// حصص معلمة واحدة مجمّعة لكل طالب (المجموعة سطر لوحدها)
function tutorStudentSummary(ss) {
  const m = {};
  occurrences(ss).forEach(o => {
    const key = o.group_key ? 'g:' + (o.group_series || o.group_name || o.group_key) : 's:' + o.student_id;
    const x = m[key] ||= { mins0: 0, who: o.group_key ? `👥 ${o.group_name || 'مجموعة'} (${groupNames(o._members)})` : (byId(state.students, o.student_id)?.name || ''), fam: o.group_key ? '' : byId(state.families, byId(state.students, o.student_id)?.family_id)?.name || '', n: 0, mins: 0, amt: 0, subjects: {} };
    x.mins += sMins(o); x.amt += occTut(o); const k = o.subject || 'حصة'; x.subjects[k] = (x.subjects[k] || 0) + sMins(o) / 60;
  });
  return Object.values(m).map(x => ({ ...x, n: x.mins / 60, subj: Object.keys(x.subjects).length > 1 ? Object.entries(x.subjects).map(([k, v]) => `${k} ${fmtU(v)}`).join('، ') : Object.keys(x.subjects)[0] })).sort((a, b) => b.n - a.n);
}
// عدد الحصص بالساعة: الساعة = حصة، نص الساعة = نص حصة
const fmtU = u => { u = Math.round(u * 100) / 100; return Number.isInteger(u) ? String(u) : fmt(u, 2).replace(/0$/, ''); };
const nSess = n => { n = Math.round(n * 100) / 100; return n === 1 ? 'حصة واحدة' : n === 2 ? 'حصتين' : n === 0.5 ? 'نص حصة' : `${fmtU(n)} ${Number.isInteger(n) && n >= 3 && n <= 10 ? 'حصص' : 'حصة'}`; };
const unitsOf = rows => rows.reduce((a, s) => a + sMins(s), 0) / 60;
const _invRate = {};
async function toggleInvoiceEgp(familyId, which, detailed) {
  const f = byId(state.families, familyId);
  try {
    await q(sb.from('families').update({ invoice_egp: !f.invoice_egp }).eq('id', familyId));
    f.invoice_egp = !f.invoice_egp;
    openFamilyInvoice(familyId, which, detailed);
  } catch (e) { showToast(dbError(e), true); }
}
async function openFamilyInvoice(familyId, which = null, detailed = false) {
  const f = byId(state.families, familyId);
  const cycle = f.billing_cycle || 'monthly';
  // لو الأسرة عليها فلوس: الافتراضي "كل المستحق" — كل شهر لسه ماتدفعش بتقسيمته + الإجمالي
  if (which === null) which = cycle !== 'prepaid' && famBalance(f).balance < -0.009 ? 'open' : cycle === 'monthly' && new Date().getDate() <= 10 ? -1 : 0;
  if (which === 'open') return openFamilyDues(familyId, detailed);
  const p = which === 'fin' ? finPeriod() : periodFor(cycle, which);
  const studIds = state.students.filter(s => s.family_id === familyId).map(s => s.id);
  try {
    const [ss, tx, ssBefore, txBefore] = await Promise.all([
      studIds.length ? fetchAll(() => sb.from('sessions').select('*').in('student_id', studIds).eq('status', 'done')
        .gte('scheduled_at', p.from.toISOString()).lt('scheduled_at', p.to.toISOString()).order('scheduled_at').order('id')) : [],
      q(sb.from('family_transactions').select('*').eq('family_id', familyId).gte('created_at', p.from.toISOString()).lt('created_at', p.to.toISOString())),
      studIds.length ? fetchAll(() => sb.from('sessions').select('*').in('student_id', studIds).eq('status', 'done').lt('scheduled_at', p.from.toISOString()).order('id')) : [],
      q(sb.from('family_transactions').select('*').eq('family_id', familyId).lt('created_at', p.from.toISOString())),
    ]);
    const c = COUNTRIES[f.country] || COUNTRIES['مصر'];
    const sum = (rows) => rows.reduce((a, s) => a + charges(s).fam, 0);
    const paidOf = (rows) => rows.reduce((a, t) => a + (t.type === 'refund' ? -1 : 1) * Number(t.amount), 0);
    const discOf = rows => rows.filter(t => t.type === 'discount').reduce((a, t) => a + Number(t.amount), 0);
    const bill = ss.filter(s => charges(s).fam > 0), free = ss.filter(s => !(charges(s).fam > 0)); // المجانية / المش محسوبة ما تدخلش في العدد
    const freeMins = free.reduce((a, s) => a + sMins(s), 0);
    const payBlk = await invPayBlock(f, [...tx, ...txBefore]);
    const total = sum(ss), mins = bill.reduce((a, s) => a + sMins(s), 0), paid = paidOf(tx);
    const prev = paidOf(txBefore) - sum(ssBefore);          // رصيد قبل الفترة (+ لصالحهم / − عليهم)
    const bal = prev + paid - total;                         // الرصيد في نهاية الفترة
    // اللي اتدفع في الفترة بيسدّد الحساب السابق الأول — فلو اتسدّد مايظهرش في الرسالة (ولو اتسدّد جزء منه يظهر الباقي بس)
    const cashIn = paid - discOf(tx), settled = prev < 0 && cashIn > 0 ? Math.min(-prev, cashIn) : 0;
    const prevShown = prev + settled, cashShown = cashIn - settled;
    const cur = f.currency;
    // المقابل بالجنيه: بسعر السوق النهارده (قابل للتعديل)، والمبلغ بيتقرّب لأعلى جنيه
    const showEgp = cur !== 'EGP' && !!f.invoice_egp;
    const rate = showEgp ? (Number(_invRate[familyId]) || Math.round(fxRate(cur) * 100) / 100) : 0;
    const egpOf = v => Math.round(v * rate * 100) / 100; // بالظبط بالقروش — مفيش تقريب
    const egpLine = showEgp && bal < 0 && rate > 0
      ? `\nبالجنيه المصري: *${fmt(egpOf(fracOf(-bal).whole > 0 ? fracOf(-bal).whole : -bal), 2)} ج.م*\n(سعر الصرف: 1 ${cur} = ${fmt(rate, 2)} ج — بتاريخ ${new Date().toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' })})` : '';
    const lines = detailed
      ? ss.map(s => { const v = sessionView(s);
          return `• ${new Date(s.scheduled_at).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'numeric', timeZone: c.tz })} — ${v.st?.name || ''}${s.subject ? ': ' + s.subject : ''}${s.kind === 'regular' || s.kind === 'group' ? '' : ` (${kindWord(s)})`}${s.group_key ? ' 👥' : ''} — ${durLabel(sMins(s))} = ${!(charges(s).fam > 0) ? (s.kind === 'trial' ? 'مجانية 🎁' : 'مش محسوبة عليكم ✓') : `${fmt(charges(s).fam, 2)} ${cur}`}`; }).join('\n')
      : perStudentSummary(bill).map(x => `• *${x.st?.name || ''}*: ${nSess(x.n)} (${Object.entries(x.subj).map(([k, n]) => `${k} ${n}`).join('، ')}) — ${durLabel(x.mins)} = ${fmt(x.amt, 2)} ${cur}`).join('\n');
    const closing = cycle === 'prepaid'
      ? (bal <= 0 ? 'رصيد الباقة خلص، برجاء التجديد لاستمرار الحصص 🙏' : lowPrepaid(f) ? 'رصيد الباقة قرب يخلص، برجاء التجديد قريب 🙏' : 'شكراً لثقتكم 🌷')
      : (bal < 0 ? 'برجاء التكرم بسداد المستحق، ولأي استفسار إحنا موجودين 🙏' : 'شكراً لالتزامكم 🌷');
    const text = `السلام عليكم ورحمة الله 🌷
${cycle === 'prepaid' ? 'كشف رصيد الباقة' : 'فاتورة حصص'} ${p.label} — ${f.name}

${lines || '— لا توجد حصص منفذة في الفترة —'}

عدد الحصص: ${fmtU(unitsOf(bill))} (الساعة = حصة) · إجمالي الوقت: ${mins ? durLabel(mins) : '0'}${freeMins ? `\n＋ ${durLabel(freeMins)} ${free.every(x => x.kind === 'trial') ? 'تجريبية مجانية' : 'مش محسوبة عليكم'} 🎁` : ''}
إجمالي الحصص: *${fmt(total, 2)} ${cur}*${Math.abs(prevShown) >= 0.01 ? `\n${prevShown < 0 ? 'متبقي من الحساب السابق' : prevShown < 1 ? 'خصم كسور سابق' : 'رصيد سابق لصالحكم'}: ${fmt(Math.abs(prevShown), 2)} ${cur}` : ''}${cashShown >= 0.01 ? `\nالمدفوع: ${fmt(cashShown, 2)} ${cur}` : ''}${discOf(tx) ? `\nخصم: ${fmt(discOf(tx), 2)} ${cur} 🎁` : ''}
${bal < 0 ? `${fracOf(-bal).frac && fracOf(-bal).whole > 0 ? `🎁 خصم الكسر: ${fmt(fracOf(-bal).frac, 2)} ${cur}\n` : ''}المطلوب سداده: *${fmt(fracOf(-bal).whole > 0 ? fracOf(-bal).whole : -bal, 2)} ${cur}*${egpLine}` : `الرصيد لصالحكم: *${fmt(bal, 2)} ${cur}*`}${bal < 0 && cur !== 'EGP' ? `\n💱 في حالة السداد بالجنيه المصري، يُحسب المبلغ بسعر صرف البنك يوم الدفع.` : ''}${bal < 0 ? (payBlk || cashPickupLine(f)) : ''}

${closing}
${SIGN_F}`;
    const F = jsq(familyId), W = jsq(which);
    const chip = (w, label) => `<button class="chip ${which === w ? 'active' : ''}" onclick="openFamilyInvoice(${F}, ${jsq(w)}, ${detailed})">${label}</button>`;
    const nowBal = famBalance(f).balance;
    // فاتورة فترة واحدة والأسرة عليها أكتر من كده (شهرين مثلاً) → تحذير، والإرسال محتاج تأكيد
    const partial = cycle !== 'prepaid' && nowBal < -0.009 && bal - nowBal >= 0.01;
    openModal(`${cycle === 'prepaid' ? 'كشف رصيد' : 'فاتورة'} — ${f.name}`, `
      <div class="chips"><span class="sub small" style="align-self:center">${CYCLES[cycle]}:</span>
        ${cycle !== 'prepaid' ? chip('open', '📌 كل المستحق') : ''}${chip(0, periodFor(cycle, 0).label)}${chip(-1, periodFor(cycle, -1).label)}
        ${state.fin ? chip('fin', '📊 ' + finPeriod().label + ' (من المالية)') : ''}</div>
      <div class="chips"><button class="chip ${!detailed ? 'active' : ''}" onclick="openFamilyInvoice(${F}, ${W}, false)">ملخص لكل طالب</button>
        <button class="chip ${detailed ? 'active' : ''}" onclick="openFamilyInvoice(${F}, ${W}, true)">بالتفصيل حصة حصة</button></div>
      ${cur !== 'EGP' ? `<div class="chips"><button class="chip ${showEgp ? 'active' : ''}" onclick="toggleInvoiceEgp(${F}, ${W}, ${detailed})">💱 ${showEgp ? 'المقابل بالمصري ظاهر' : 'اكتب المقابل بالجنيه المصري'}</button>
        ${showEgp ? `<span class="sub small" style="align-self:center">سعر ${cur}:</span><input class="input" type="number" step="0.01" style="width:90px" value="${rate}"
          onchange="_invRate[${F}]=Number(this.value)||0; openFamilyInvoice(${F}, ${W}, ${detailed})">
          <span class="sub small" style="align-self:center">(سعر السوق النهارده ${fmt(fxRate(cur), 2)})</span>` : ''}</div>` : ''}
      ${partial ? `<div class="card item inv-warn"><b>⚠️ الفاتورة دي ناقصة — ${esc(p.label)} بس</b>
        <div class="small">الأسرة عليها النهارده <b>${fmt(-nowBal, 2)} ${cur}</b>، والفاتورة دي فيها ${bal < 0 ? `<b>${fmt(-bal, 2)} ${cur}</b>` : 'صفر'} بس.</div>
        <button class="btn btn-brand sm mt" onclick="openFamilyInvoice(${F}, 'open', ${detailed})">📌 اعرض كل المستحق (${fmt(-nowBal, 2)} ${cur})</button></div>` : ''}
      <div class="msg-preview">${esc(text)}</div>
      ${partial ? `<div id="inv-acts" class="hidden">${msgActionsHtml(text, { group: f.whatsapp_group, phone: f.whatsapp, country: f.country, editFamily: f.id })}<button class="btn btn-ghost sm mt" onclick="copyPayMethods()">💳 انسخ بيانات الدفع</button></div>
        <button class="btn btn-ghost sm mt" id="inv-unlock" onclick="if (confirm('الأسرة عليها ${fmt(-nowBal, 2)} ${cur} إجمالي، والفاتورة دي فيها ${esc(p.label)} بس.\\n\\nمتأكد إنك عايز تبعت فاتورة الفترة دي لوحدها؟')) { document.getElementById('inv-acts').classList.remove('hidden'); this.remove(); }">ابعت فاتورة ${esc(p.label)} لوحدها برضو…</button>`
        : msgActionsHtml(text, { group: f.whatsapp_group, phone: f.whatsapp, country: f.country, editFamily: f.id }) + '<button class="btn btn-ghost sm mt" onclick="copyPayMethods()">💳 انسخ بيانات الدفع</button>'}
      ${Math.abs(nowBal - bal) >= 0.01 ? `<p class="sub small mt">ℹ️ الفاتورة محسوبة لحد آخر ${p.label}. رصيد الأسرة النهارده: ${nowBal < 0 ? 'عليها' : 'لها'} ${fmt(Math.abs(nowBal), 2)} ${cur} (فيه حصص أو دفعات بعد الفترة).</p>` : ''}`);
  } catch (e) { showToast(dbError(e), true); }
}

/* ----- 📌 كل المستحق: الدفعات بتسدّد أقدم الحصص الأول، واللي فاضل يتعرض شهر بشهر ----- */
async function openFamilyDues(familyId, detailed = false) {
  const f = byId(state.families, familyId), cur = f.currency, cycle = f.billing_cycle || 'monthly';
  const studIds = state.students.filter(s => s.family_id === familyId).map(s => s.id);
  const F = jsq(familyId);
  try {
    const [ss, tx] = await Promise.all([
      studIds.length ? fetchAll(() => sb.from('sessions').select('*').in('student_id', studIds).eq('status', 'done').order('scheduled_at').order('id')) : [],
      q(sb.from('family_transactions').select('*').eq('family_id', familyId))]);
    const payBlk = await invPayBlock(f, tx);
    let credit = tx.reduce((a, t) => a + (t.type === 'refund' ? -1 : 1) * Number(t.amount), 0);
    const discTot = tx.filter(t => t.type === 'discount').reduce((a, t) => a + Number(t.amount), 0); // خصومات (زي خصم الكسر) — مش "رصيد لصالحهم"
    const c = COUNTRIES[f.country] || COUNTRIES['مصر'];
    const mKey = d => d.toLocaleDateString('en-CA', { timeZone: c.tz || CAIRO_TZ }).slice(0, 7);
    const months = {}; // شهر → { all: حصصه، amt: إجمالي، due: المتبقي منه }
    ss.forEach(x => { const v = charges(x).fam; if (!(v > 0)) return;
      const k = mKey(new Date(x.scheduled_at)), m = months[k] ||= { all: [], amt: 0, due: 0 };
      m.all.push(x); m.amt += v;
      const cover = Math.min(Math.max(credit, 0), v); credit -= cover; m.due += v - cover; });
    const open = Object.keys(months).sort().filter(k => months[k].due >= 0.01);
    const totalDue = open.reduce((a, k) => a + months[k].due, 0);
    const mName = k => new Date(k + '-15T12:00:00').toLocaleDateString('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' });
    const block = k => { const m = months[k], part = m.amt - m.due >= 1; // كسور أقل من 1 من تقريب دفعة قديمة: نعتبرها خصم صغير وما نكتبهاش
      const lines = detailed
        ? m.all.map(x => { const v = sessionView(x); return `• ${new Date(x.scheduled_at).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'numeric', timeZone: c.tz })} — ${v.st?.name || ''}${x.subject ? ': ' + x.subject : ''}${x.group_key ? ' 👥' : ''} — ${durLabel(sMins(x))} = ${fmt(charges(x).fam, 2)} ${cur}`; }).join('\n')
        : perStudentSummary(m.all).map(y => `• *${y.st?.name || ''}*: ${nSess(y.n)} (${Object.entries(y.subj).map(([s2, n]) => `${s2} ${n}`).join('، ')}) — ${durLabel(y.mins)} = ${fmt(y.amt, 2)} ${cur}`).join('\n');
      return `📅 *حساب ${mName(k)}*\n${lines}\nإجمالي الشهر: ${fmt(part ? m.amt : m.due, 2)} ${cur}${!part && m.amt - m.due >= 0.01 ? ` (بعد ${m.amt - m.due <= discTot + 0.001 ? `خصم ${m.amt - m.due < 1 ? 'الكسر ' : ''}${fmt(m.amt - m.due, 2)}` : `${fmt(m.amt - m.due, 2)} من دفعة سابقة`})` : ''}${part ? `\nاتدفع منه: ${fmt(m.amt - m.due, 2)} ${cur} — المتبقي: *${fmt(m.due, 2)} ${cur}*` : ''}`; };
    const egp = cur !== 'EGP' && !!f.invoice_egp, rate = egp ? (Number(_invRate[familyId]) || Math.round(fxRate(cur) * 100) / 100) : 0;
    const text = open.length ? `السلام عليكم ورحمة الله 🌷
كشف حساب ${f.name}${open.length > 1 ? ` (${open.map(mName).join(' + ')})` : ` — ${mName(open[0])}`}

${open.map(block).join('\n\n')}
${open.length > 1 ? `\n${open.map(k => `${mName(k)}: ${fmt(months[k].due, 2)} ${cur}`).join('\n')}\n` : ''}
${fracOf(totalDue).frac && fracOf(totalDue).whole > 0 ? `الإجمالي: ${fmt(totalDue, 2)} ${cur}\n🎁 خصم الكسر: ${fmt(fracOf(totalDue).frac, 2)} ${cur}\n` : ''}الإجمالي المطلوب سداده: *${fmt(fracOf(totalDue).whole > 0 ? fracOf(totalDue).whole : totalDue, 2)} ${cur}*${egp && rate > 0 ? `\nبالجنيه المصري: *${fmt(Math.round((fracOf(totalDue).whole > 0 ? fracOf(totalDue).whole : totalDue) * rate * 100) / 100, 2)} ج.م*\n(سعر الصرف: 1 ${cur} = ${fmt(rate, 2)} ج — بتاريخ ${new Date().toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' })})` : ''}${cur !== 'EGP' ? `\n💱 في حالة السداد بالجنيه المصري، يُحسب المبلغ بسعر صرف البنك يوم الدفع.` : ''}${payBlk || cashPickupLine(f)}

برجاء التكرم بسداد المستحق، ولأي استفسار إحنا موجودين 🙏
${SIGN_F}` : '';
    const chip = (w, label) => `<button class="chip ${w === 'open' ? 'active' : ''}" onclick="openFamilyInvoice(${F}, ${jsq(w)}, ${detailed})">${label}</button>`;
    openModal(`فاتورة — ${f.name}`, `
      <div class="chips"><span class="sub small" style="align-self:center">${CYCLES[cycle]}:</span>${chip('open', '📌 كل المستحق')}${chip(0, periodFor(cycle, 0).label)}${chip(-1, periodFor(cycle, -1).label)}</div>
      <div class="chips"><button class="chip ${!detailed ? 'active' : ''}" onclick="openFamilyDues(${F}, false)">ملخص لكل طالب</button>
        <button class="chip ${detailed ? 'active' : ''}" onclick="openFamilyDues(${F}, true)">بالتفصيل حصة حصة</button></div>
      ${cur !== 'EGP' ? `<div class="chips"><button class="chip ${egp ? 'active' : ''}" onclick="toggleInvoiceEgp(${F}, 'open', ${detailed})">💱 ${egp ? 'المقابل بالمصري ظاهر' : 'اكتب المقابل بالجنيه المصري'}</button>
        ${egp ? `<input class="input" type="number" step="0.01" style="width:90px" value="${rate}" onchange="_invRate[${F}]=Number(this.value)||0; openFamilyDues(${F}, ${detailed})">` : ''}</div>` : ''}
      ${open.length ? `<div class="msg-preview">${esc(text)}</div>${msgActionsHtml(text, { group: f.whatsapp_group, phone: f.whatsapp, country: f.country, editFamily: f.id })}<button class="btn btn-ghost sm mt" onclick="copyPayMethods()">💳 انسخ بيانات الدفع</button>
        <p class="sub small mt">ℹ️ الدفعات بتتحسب على أقدم الحصص الأول، فاللي ظاهر هنا الشهور اللي لسه عليها فلوس بس.</p>`
        : `<div class="empty">مفيش مستحقات على الأسرة دي 👌${credit > 0.009 ? ` — ليها رصيد ${fmt(credit, 2)} ${cur}` : ''}</div>`}`);
  } catch (e) { showToast(dbError(e), true); }
}

/* ----- 📌 الحصص اللي لسه ماتحوّلتش للمعلم (u181) -----
   الصرفات اللي ليها session_ids بتقفل حصصها بالظبط؛ الباقي بيتوزّع على أقدم الحصص الأول */
const occIds = o => (o._members || [o]).map(x => x.id);
async function tutorUnpaid(tutorId) {
  const [ss, po] = await Promise.all([
    fetchAll(() => sb.from('sessions').select('*').eq('tutor_id', tutorId).eq('status', 'done').order('scheduled_at').order('id')),
    q(sb.from('tutor_payouts').select('*').eq('tutor_id', tutorId).eq('paid', true).order('paid_at'))]);
  const oc = occurrences(ss), claimed = new Set(po.flatMap(p => p.session_ids || []));
  let pool = 0;
  po.forEach(p => { const ids = p.session_ids || [];
    pool += Number(p.total_egp) - (ids.length ? oc.filter(o => occIds(o).some(id => ids.includes(id))).reduce((a, o) => a + occTutExact(o), 0) : 0); });
  const unpaid = [];
  for (const o of oc) {
    if (occIds(o).some(id => claimed.has(id))) continue;
    const amt = occTutExact(o);
    if (pool >= amt - 0.01) { pool -= amt; continue; }
    const left = Math.round((amt - Math.max(0, pool)) * 100) / 100; pool = 0;
    unpaid.push({ o, amt: left, partial: left < amt - 0.01 });
  }
  return { unpaid, credit: Math.max(0, Math.round(pool * 100) / 100), po };
}
async function openTutorDues(tutorId, detailed = false) {
  const t = byId(state.tutors, tutorId), T = jsq(tutorId);
  try {
    const { unpaid, credit, po } = await tutorUnpaid(tutorId);
    const total = unpaid.reduce((a, x) => a + x.amt, 0), mins = unpaid.reduce((a, x) => a + sMins(x.o), 0);
    const mName = k => new Date(k + '-15T12:00:00').toLocaleDateString('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' });
    const byM = {}; unpaid.forEach(x => (byM[new Date(x.o.scheduled_at).toLocaleDateString('en-CA', { timeZone: CAIRO_TZ }).slice(0, 7)] ||= []).push(x));
    const keys = Object.keys(byM).sort();
    const body = keys.map(k => {
      const L = byM[k], part = L.filter(x => x.partial);
      const inner = detailed
        ? L.map(x => `• ${new Date(x.o.scheduled_at).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'numeric' })} — ${occWho(x.o)}${x.o.subject ? ' (' + x.o.subject + ')' : ''} — ${durLabel(sMins(x.o))} = ${fmt(x.amt, 2)} ج${x.partial ? ' (الباقي منها)' : ''}`).join('\n')
        : tutorBlocksText(L.flatMap(x => x.o._members || [x.o])).text;
      return `🗓️ *${mName(k)}* — ${L.length} ${L.length >= 3 && L.length <= 10 ? 'حصص' : 'حصة'} = ${fmt(L.reduce((a, x) => a + x.amt, 0), 2)} ج\n${inner}${part.length && !detailed ? `\n   (منهم حصة اتحوّل جزء منها قبل كده — الباقي ${fmt(part[0].amt, 2)} ج)` : ''}`;
    }).join('\n\n');
    const nW = n => n === 1 ? 'حصة' : n === 2 ? 'حصتين' : `${n} ${n <= 10 ? 'حصص' : 'حصة'}`;
    const ps = {}; unpaid.forEach(x => { const w = occWho(x.o), k = ps[w] ||= { n: 0, m: 0, a: 0, r: new Set() }; k.n++; k.m += sMins(x.o); k.a += x.amt;
      if (sMins(x.o) && !x.partial) k.r.add(Math.round(occTutExact(x.o) / sMins(x.o) * 60 * 100) / 100); });
    // u184: السعر جنب كل طالب (لو سعر واحد) علشان المعلم يراجع الضرب من غير ما يحسب
    const perStu = Object.entries(ps).sort((a, b) => b[1].a - a[1].a).map(([w, k]) => `• ${w}: ${nW(k.n)} — ${durLabel(k.m)}${k.r.size === 1 ? ` × ${fmt([...k.r][0])}` : ''} = ${fmt(k.a, 2)} ج`).join('\n');
    const last = [...po].sort((a, b) => (b.paid_at || '').localeCompare(a.paid_at || ''))[0];
    const lastTxt = last ? `🧾 آخر تحويل: ${fmt(Number(last.total_egp), 2)} ج يوم ${new Date(last.paid_at).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'numeric' })}${last.period_start ? ` (عن ${fmtShortDate(last.period_start)} → ${fmtShortDate(last.period_end)})` : ''}` : '';
    const text = unpaid.length ? `${greetTutor(t.name)}
كشف الحصص اللي لسه ماتحوّلتش ${tg(t, 'لكِ', 'لك')} 👇

${body}

━━━━━━━━━━━━${keys.length > 1 ? `
📊 *المجموع لكل طالب:*
${perStu}
` : ''}
🧮 الإجمالي: ${unpaid.length} ${unpaid.length >= 3 && unpaid.length <= 10 ? 'حصص' : 'حصة'} — ${durLabel(mins)}
✅ *المستحق ${tg(t, 'لكِ', 'لك')}: ${fmt(roundUp5(total))} ج*${roundUp5(total) - total >= 0.01 ? ` (${fmt(total, 2)} اتقرّب لأعلى)` : ''}${payTo(t) ? `\n💳 على: ${payTo(t)}` : ''}
${lastTxt}

لو فيه أي ملاحظة على الكشف ${tg(t, 'بلّغينا', 'بلّغنا')} قبل التحويل 🙏
${SIGN_T}` : '';
    openModal(`كشف المستحق — ${t.name}`, `<div class="chips"><button class="chip active">📌 كل اللي لسه ماتحوّلش</button><button class="chip" onclick="openTutorPeriodMessage(${T}, ${detailed}, true)">🗓️ كشف الشهر</button></div>
      <div class="chips"><button class="chip ${!detailed ? 'active' : ''}" onclick="openTutorDues(${T}, false)">ملخص لكل طالب</button><button class="chip ${detailed ? 'active' : ''}" onclick="openTutorDues(${T}, true)">بالتفصيل حصة حصة</button></div>
      ${unpaid.length ? `<div class="msg-preview">${esc(text)}</div>${msgActionsHtml(text, { group: t.whatsapp_group, phone: t.phone, editTutor: t.id })}
        <p class="sub small mt">ℹ️ كل حصة اتحسبت مرة واحدة: الحصص اللي اتحوّلت قبل كده مش ظاهرة، فالمعلم يقدر يراجع كل حصة في الكشف بتاريخها.</p>`
        : `<div class="empty">مفيش مستحقات ${tg(t, 'للمعلمة', 'للمعلم')} 👌${credit > 0.009 ? ` — ${tg(t, 'ليها', 'ليه')} مقدّم ${fmt(credit, 2)} ج` : ''}</div>`}`);
  } catch (e) { showToast(dbError(e), true); }
}
/* ----- كشف المعلمة عن فترة (للتسوية الشهرية) ----- */
async function openTutorPeriodMessage(tutorId, detailed = false, monthOnly = false) {
  const t = byId(state.tutors, tutorId), r = state.fin?.range || finRange();
  if (!monthOnly && tutBalance(t).due > 0.01) return openTutorDues(tutorId, detailed); // فيه مستحق → الكشف اللي بيبيّن كل حصة لسه ماتحوّلتش
  try {
    const [ss, po] = await Promise.all([
      fetchAll(() => sb.from('sessions').select('*').eq('tutor_id', tutorId).eq('status', 'done').gte('scheduled_at', r.fromD.toISOString()).lt('scheduled_at', r.toD.toISOString()).order('scheduled_at').order('id')),
      // u180: التحويلات اللي بتغطي الفترة دي نفسها (مش اللي اتعملت فيها) — زي تحويل نوفمبر اللي اتبعت يوم 3 ديسمبر
      q(sb.from('tutor_payouts').select('*').eq('tutor_id', tutorId).eq('paid', true).lte('period_start', r.toIncl).gte('period_end', r.from)),
    ]);
    const oc = occurrences(ss);
    const earned = oc.reduce((a, o) => a + occTutExact(o), 0), mins = oc.reduce((a, s) => a + sMins(s), 0);
    const paid = po.reduce((a, p) => a + Number(p.total_egp), 0);
    const b = tutBalance(t), carry = Math.round((b.due - (earned - paid)) * 100) / 100; // اللي فاضل من فترات قبل كده (أو مدفوع مقدّم)
    const label = r.fromD.getDate() === 1 && new Date(r.toD.getTime() - 1).getMonth() === r.fromD.getMonth()
      ? `شهر ${r.fromD.toLocaleDateString('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' })}` : `الفترة ${r.from} إلى ${r.toIncl}`;
    const lines = detailed
      ? oc.map(s => `• ${new Date(s.scheduled_at).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'numeric' })} — ${occWho(s)}${s.subject ? ' (' + s.subject + ')' : ''}${s.kind === 'regular' || s.kind === 'group' ? '' : ' ' + kindWord(s)} — ${durLabel(sMins(s))} = ${fmt(occTutExact(s), 2)} ج`).join('\n')
      : '\n' + tutorBlocksText(ss).text;
    const text = `${greetTutor(t.name)}
كشف حصصك عن ${label}:
${lines || '— لا توجد حصص —'}

━━━━━━━━━━━━
🧮 الإجمالي: ${oc.length} ${oc.length >= 3 && oc.length <= 10 ? 'حصص' : 'حصة'} — ${mins ? durLabel(mins) : '0'}
💰 مستحق ${label}: ${fmt(earned, 2)} ج${paid ? `\n✔️ اتحوّل عن الفترة دي: ${fmt(paid, 2)} ج` : ''}${carry > 0.01 ? `\n📌 باقي ${tg(t, 'لكِ', 'لك')} من قبل كده: ${fmt(carry, 2)} ج` : carry < -0.01 ? `\n💚 كان مدفوع ${tg(t, 'لكِ', 'لك')} مقدّم: ${fmt(-carry, 2)} ج` : ''}
${b.due > 0.01 ? `✅ *المتبقي ${tg(t, 'لكِ', 'لك')}: ${fmt(roundUp5(b.due))} ج*${roundUp5(b.due) - b.due >= 0.01 ? ` (${fmt(b.due, 2)} اتقرّب لأعلى)` : ''}${payTo(t) ? `\n💳 على: ${payTo(t)}` : ''}` : b.due < -0.01 ? `💚 مدفوع ${tg(t, 'لكِ', 'لك')} مقدّم: *${fmt(-b.due, 2)} ج* — هيتخصم من الحصص الجاية` : 'لا يوجد متبقي ✅'}

لو فيه أي ملاحظة على الكشف ${tg(t, 'بلّغينا', 'بلّغنا')} قبل التحويل 🙏
${SIGN_T}`;
    const T = jsq(tutorId);
    openModal(`كشف ${label} — ${t.name}`, `<div class="chips"><button class="chip" onclick="openTutorDues(${T}, ${detailed})">📌 كل اللي لسه ماتحوّلش</button><button class="chip active">🗓️ كشف الشهر</button></div>
      <div class="chips"><button class="chip ${!detailed ? 'active' : ''}" onclick="openTutorPeriodMessage(${T}, false, true)">ملخص لكل طالب</button>
      <button class="chip ${detailed ? 'active' : ''}" onclick="openTutorPeriodMessage(${T}, true, true)">بالتفصيل حصة حصة</button></div>
      <div class="msg-preview">${esc(text)}</div>${msgActionsHtml(text, { group: t.whatsapp_group, phone: t.phone, editTutor: t.id })}`);
  } catch (e) { showToast(dbError(e), true); }
}

/* ============================================================
   المعلمون
   ============================================================ */
function tutBalance(t) {
  const b = state.tutBal[t.id] || { earned_egp: 0, paid_egp: 0, done_count: 0 };
  const due = Number(b.earned_egp) - Number(b.paid_egp);
  // كسور تلت الساعة (83.33…) بتسيب فرق قروش بعد التحويل — أقل من جنيه = متسوّي
  return { earned: Number(b.earned_egp), paid: Number(b.paid_egp), due: Math.abs(due) < 1 ? 0 : due, count: Number(b.done_count) };
}
// مواعيد المعلمين المتاحة (للسطر اللي في الكارت وفلتر "ماسجلوش مواعيد") — بتتحمّل مرة كل دقيقة بالكتير
const AV_WD = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];
function loadTutorAvail() {
  if (state._avLoading || (state.tutorAvail && Date.now() - state._avAt < 60e3)) return;
  state._avLoading = true;
  Promise.all([q(sb.from('tutor_availability').select('tutor_id,weekday,start_time,end_time').order('weekday').order('start_time')),
    q(sb.from('tutor_invites').select('*').order('created_at', { ascending: false })).catch(() => []),
    fetchAll(() => sb.from('sessions').select('id,tutor_id,status,actual_minutes,duration_minutes,scheduled_at,group_key').gte('scheduled_at', new Date(Date.now() - 30 * 864e5).toISOString()).lte('scheduled_at', new Date().toISOString()).order('scheduled_at').order('id')).catch(() => []),
    q(sb.from('session_reports').select('session_id,group_key,tutor_id').gte('created_at', new Date(Date.now() - 32 * 864e5).toISOString())).catch(() => [])])
    .then(([rows, inv, ss, reps]) => { state.tutorAvail = rows; state.tutorInvites = inv; state.tutorKpi = tutorKpiCalc(ss, reps); state._avAt = Date.now(); if (document.getElementById('tutors-list')) renderTutors(); })
    .catch(() => { state.tutorAvail = state.tutorAvail || []; }).finally(() => { state._avLoading = false; });
}
// مؤشرات آخر 30 يوم لكل معلم: ساعات اتعملت، إلغاءات من المعلم، ونسبة التقارير (من بعد ما دخل البوابة)
function tutorKpiCalc(ss, reps) {
  const out = {}, repS = new Set(reps.map(r => r.session_id)), repG = new Set(reps.filter(r => r.group_key).map(r => r.group_key)), seenG = new Set();
  ss.forEach(x => { const k = out[x.tutor_id] ||= { mins: 0, tc: 0, n: 0, rep: 0 };
    if (x.group_key) { const gk = x.group_key + x.scheduled_at; if (seenG.has(gk)) return; seenG.add(gk); }
    if (x.status === 'done') { k.mins += Number(x.actual_minutes || x.duration_minutes || 60);
      const t = byId(state.tutors, x.tutor_id); if (t?.user_id && (!t.portal_joined_at || x.scheduled_at >= t.portal_joined_at)) { k.n++; if (repS.has(x.id) || (x.group_key && repG.has(x.group_key))) k.rep++; } }
    else if (x.status === 'cancelled_by_tutor') k.tc++; });
  return out;
}
function tutorKpiLine(t) {
  const k = (state.tutorKpi || {})[t.id]; if (!k || (!k.mins && !k.tc)) return '';
  const rp = k.n >= 3 ? Math.round(k.rep / k.n * 100) : null;
  return `<span>آخر 30 يوم: <b>${fmtU(k.mins / 60)}</b> ساعة${k.tc ? ` · <span class="${k.tc >= 3 ? 'neg' : 'warn-txt'}">${k.tc} إلغاء ${isMaleTutor(t) ? 'منه' : 'منها'}</span>` : ''}${rp != null ? ` · تقارير <b class="${rp >= 80 ? 'pos' : rp >= 50 ? 'warn-txt' : 'neg'}">${rp}%</b>` : ''}</span>`;
}
const avH = t => { const [h, m] = String(t).slice(0, 5).split(':').map(Number); if (h === 0 || h === 24) return '12 بالليل'; const hh = h % 12 || 12; return `${hh}${m ? ':' + String(m).padStart(2, '0') : ''}${h < 12 ? 'ص' : 'م'}`; };
function tutorAvailLine(t) {
  if (!state.tutorAvail) return '';
  const rows = state.tutorAvail.filter(a => a.tutor_id === t.id);
  const m = isMaleTutor(t);
  if (!rows.length) return `<div class="sub small mt">🗓️ <span class="neg">${m ? 'ماسجلش مواعيده المتاحة' : 'ماسجلتش مواعيدها المتاحة'}</span></div>`;
  const by = {}; rows.forEach(a => (by[a.weekday] ||= []).push(`${avH(a.start_time)}–${avH(a.end_time)}`));
  const groups = []; [6, 0, 1, 2, 3, 4, 5].filter(d => by[d]).forEach(d => { const k = by[d].join('، '); const g = groups.find(x => x.k === k); g ? g.d.push(d) : groups.push({ k, d: [d] }); });
  const stale = !t.availability_updated_at || Date.now() - new Date(t.availability_updated_at) > 30 * 864e5;
  return `<div class="sub small mt">🗓️ ${m ? 'متاح' : 'متاحة'}: ${esc(groups.map(g => `${g.d.map(d => AV_WD[d]).join(' و')} ${g.k}`).join(' · '))}
    ${t.availability_updated_at ? `<span class="${stale ? 'warn-txt' : ''}">· اتحدّثت ${ago(t.availability_updated_at)}</span>` : ''}</div>`;
}
function renderTutors() {
  loadTutorAvail();
  const term = normAr(document.getElementById('tutor-search').value || '');
  const el = document.getElementById('tutors-list');
  if (!state.tutors.length) {
    el.innerHTML = `<div class="card empty">لسه مفيش معلمين مسجّلين.<br><button class="btn btn-brand" onclick="openTutorForm()">+ أضف أول معلم</button></div>`;
    return;
  }
  const TF = { all: () => true, due: t => tutBalance(t).due > 0, norate: t => tutorMissingRates(t).length > 0, nogroup: t => !t.whatsapp_group, noavail: t => !!state.tutorAvail && !state.tutorAvail.some(a => a.tutor_id === t.id),
    noportal: t => !t.user_id && state.subjects.some(x => x.tutor_id === t.id && !x.ended_at) };
  const tc = Object.fromEntries(Object.entries(TF).map(([k, fn]) => [k, state.tutors.filter(fn).length]));
  document.getElementById('tutor-chips').innerHTML = [['all', 'الكل'], ['due', '💰 ليه مستحقات'], ['norate', 'طلاب بدون أجر متفق عليه'], ['noportal', '📲 لسه ما دخلوش البوابة'], ['nogroup', 'بدون جروب'], ['noavail', '🗓️ ماسجلوش مواعيد']]
    .filter(([k]) => k === 'all' || tc[k] || state.tutFilter === k)
    .map(([k, l]) => `<button class="chip ${(state.tutFilter || 'all') === k ? 'active' : ''}" onclick="state.tutFilter='${k}'; renderTutors()">${l} (${tc[k]})</button>`).join('');
  { const act = state.act || { tut: new Set() }; const due = state.tutors.filter(t => tutBalance(t).due > 0.01);
    document.getElementById('tutors-stats').innerHTML = `<div class="sstat"><b class="num">${state.tutors.length}</b><span>معلم/ة</span></div><div class="sstat"><b class="num pos">${act.tut.size}</b><span>شغالين آخر 30 يوم</span></div>
      <div class="sstat"><b class="num">${state.tutors.filter(t => t.user_id).length}</b><span>على البوابة</span></div><div class="sstat"><b class="num">${new Set(state.plans.filter(p => p.tutor_id).map(p => p.student_id)).size}</b><span>طالب ليه معلم ثابت</span></div>
      <div class="sstat"><b class="num ${due.length ? 'neg' : ''}">${fmt(Math.round(due.reduce((a, t) => a + tutBalance(t).due, 0)))}</b><span>ج مستحقات لـ ${due.length}</span></div>`; }
  const list = state.tutors.filter(TF[state.tutFilter || 'all'] || TF.all).filter(t => {
    if (!term) return true;
    const subs = state.subjects.filter(s => s.tutor_id === t.id).map(s => s.subject).join(' ');
    const studs = state.plans.filter(p => p.tutor_id === t.id).map(p => byId(state.students, p.student_id)?.name || '').join(' ');
    return normAr(`${t.name} ${t.phone || ''} ${subs} ${studs}`).includes(term);
  });
  el.innerHTML = (term ? qNote(document.getElementById('tutor-search').value, list.length, state.tutors.filter(TF[state.tutFilter || 'all'] || TF.all).length, 'tutor-search') : '') +
    (list.map(tutorCardHtml).join('') || `<div class="card empty">لا توجد نتائج.</div>`);
}
function tutorCardHtml(t) {
    const subs = state.subjects.filter(s => s.tutor_id === t.id);
    const b = tutBalance(t);
    const tid = jsq(t.id), g = (m, f) => (isMaleTutor(t) ? m : f);
    return `<div class="card item">
      <div class="item-head">
        <div>
          <div class="item-title">${esc(t.name)}${t.subject_label ? ` <span class="sub small">· ${esc(t.subject_label)}</span>` : ''}</div>
          <div class="sub small" dir="ltr" style="text-align:right">${esc(t.phone || '')}${t.wa_username ? `${t.phone ? ' · ' : ''}${esc(t.wa_username)} <span dir="rtl">(يوزر واتساب${t.phone ? '' : ' — الرقم مخفي'})</span>` : ''}</div>
          ${tutorAvailLine(t)}
        </div>
        <div style="text-align:left">
          <div class="num ${b.due > 0.01 ? 'neg' : b.due < -0.01 ? 'pos' : ''}" style="font-weight:800">${money(Math.abs(b.due), 'EGP')}</div>
          <div class="sub small">${b.due < -0.01 ? 'مدفوع مقدّم (للحصص الجاية)' : b.due > 0.01 ? 'مستحقات لم تُصرف' : '✓ متسوّي'}</div>
        </div>
      </div>
      ${t.whatsapp_group || t.phone ? `<div class="actions" style="margin-top:8px">
        ${t.whatsapp_group ? `<a class="btn btn-wa sm" href="${esc(t.whatsapp_group)}" target="_blank" rel="noopener">💬 جروب المعلم</a>` : ''}
        ${t.phone ? `<a class="btn btn-ghost sm" href="https://wa.me/${waNumber(t.phone, 'مصر')}" target="_blank" rel="noopener">واتساب خاص</a>` : ''}
      </div>` : ''}
      <div class="meta">
        ${(() => { const miss = tutorMissingRates(t); return miss.length
          ? `<span class="neg">⚠️ ${miss.length === 1 ? 'طالب' : miss.length + ' طلاب'} بدون أجر متفق عليه: <b>${esc(miss.map(p => byId(state.students, p.student_id)?.name || '').join('، '))}</b></span>`
          : `<span>الأجر: <b>${tutorRateLabel(t)}</b></span>`; })()}
        ${(() => { const pp = pendingRates().filter(p => p.tutor_id === t.id); return pp.length ? `<span class="warn-txt" style="cursor:pointer" onclick="openPendingRates()">💰 سعر مؤقت مع: <b>${esc(pp.map(p => byId(state.students, p.student_id)?.name || '').join('، '))}</b></span>` : ''; })()}
        <span>حصص تمت: <b>${b.count}</b></span>
        ${tutorKpiLine(t)}
        <span>البوابة: ${t.user_id ? `<b class="pos">✅ مفعّلة</b>${t.portal_last_seen ? ` <span class="sub small">(آخر دخول ${ago(t.portal_last_seen)})</span>` : ''}` : (state.tutorInvites || []).some(x => x.tutor_id === t.id && !x.used_at && new Date(x.expires_at) > new Date()) || t.email ? `<b class="warn-txt">${g('اتبعتله دعوة — مستني يدخل', 'اتبعتلها دعوة — مستنية تدخل')}</b>` : '<span class="sub">مش مفعّلة</span>'}</span>
        ${tPays(t).length ? `<span>التحويل: ${tPays(t).map(m => `<b dir="auto">${m.pref ? '⭐ ' : ''}${esc(payLabel(m))}</b>`).join(' · ')}</span>` : '<span class="warn-txt">💳 مفيش طريقة تحويل متسجلة</span>'}
      </div>
      ${subs.length ? `<div class="meta"><span>المواد: <b>${[...new Set(subs.map(s => esc(s.subject) + (s.curriculum && s.curriculum !== 'arabic' ? ' (EN)' : '') + (s.grade_level ? ` (${esc(s.grade_level)})` : '')))].join('، ')}</b></span></div>` : ''}
      ${(() => { const ps = state.plans.filter(p => p.tutor_id === t.id); if (!ps.length) return '';
        const weekly = ps.reduce((a, p) => a + (p.weekly_sessions || 0), 0);
        return `<div class="sub small mt">الطلاب (${ps.length})${weekly ? ` · ${weekly} حصة/أسبوع على الأقل` : ''}</div>
        <div class="students">${ps.map(p => { const st = byId(state.students, p.student_id); const fam = st && byId(state.families, st.family_id);
          return `<button class="stu" onclick="openStudentForm(${jsq(st?.family_id)}, ${jsq(p.student_id)})" title="${esc(fam?.name || '')}">${esc(st?.name || '')} · ${esc(p.subject)}${p.weekly_sessions ? ' ×' + p.weekly_sessions : ''}</button>`; }).join('')}</div>`; })()}
      ${t.notes ? `<div class="sub small mt">📝 ${esc(t.notes)}</div>` : ''}
      ${(() => { const mk = new Date().toISOString().slice(0, 7), th = (state.thanksAll || []).filter(x => x.tutor_id === t.id), m = th.filter(x => (x.created_at || '').startsWith(mk)).length; return th.length ? `<div class="small mt"><a href="#" onclick="openThanksMsgs(${tid});return false">💐 ${m ? `${m} شكر الشهر ده` : 'مفيش شكر الشهر ده'} · ${th.length} من أول السنة${th.some(x => x.message) ? ` · 💌 ${th.filter(x => x.message).length} كلمة` : ''}</a></div>` : ''; })()}
      <div class="actions">
        ${b.due > 0 ? `<button class="btn btn-brand sm" onclick="openPayoutForm(${tid})">صرف مستحقات</button>
        <button class="btn btn-wa sm" onclick="openTutorStatementMessage(${tid})">📲 ${g('كشف للمعلم', 'كشف للمعلمة')}</button>` : ''}
        ${!t.user_id ? (() => { const iv = (state.tutorInvites || []).find(x => x.tutor_id === t.id && !x.used_at); const live = iv && new Date(iv.expires_at) > new Date();
          const n = t.invite_count || 0;
          return `<button class="btn ${live && n < 2 ? 'btn-ghost' : 'btn-brand'} sm" onclick="openTutorInvite(${tid})" title="${n ? `اتبعتت ${n} مرة — آخر مرة ${ago(t.last_invite_at)}` : ''}">📲 ${n ? (n >= 3 ? `ما ${g('دخلش', 'دخلتش')} 😕` : `تذكير ${n}`) : live ? `${g('اتبعتله', 'اتبعتلها')} دعوة ${ago(iv.created_at)}` : iv ? 'الدعوة انتهت — ابعت تاني' : 'دعوة للبوابة'}</button>`; })() : ''}
        <button class="btn btn-ghost sm" onclick="openTutorStatement(${tid})">كشف حساب</button>
        <button class="btn btn-ghost sm more-btn" onclick="tutorMore(${tid})">⋯ المزيد</button>
      </div>
    </div>`;
  }
function tutorMore(id) {
  const t = byId(state.tutors, id); if (!t) return; const g = (m, f) => (isMaleTutor(t) ? m : f);
  actionSheet(t.name, [
    { i: '📋', l: 'الجدول', sub: 'حصصه الجاية ورسالة المواعيد', fn: () => openSchedule('tutor', id) },
    { i: '🔔', l: g('فكّره بحاجة', 'فكّرها بحاجة'), sub: 'كارت في بوابته + إشعار', fn: () => openTutorNudge({ tutor_id: id }) },
    { i: '👁', l: g('شوف بوابته', 'شوف بوابتها'), fn: () => tutorPreview(id) },
    { i: '💬', l: g('أسئلتك وردوده', 'أسئلتك وردودها'), sub: g('كل اللي سألته فيه وردوده', 'كل اللي سألتها فيه وردودها'), fn: () => openNudgeHistory(id) },
    { i: '💌', l: 'رسايل الشكر', sub: 'كل الشكر والكلام اللي الأهالي كتبوه', fn: () => openThanksMsgs(id) },
    { i: '💵', l: g('أسعاره', 'أسعارها'), sub: 'بياخد كام في كل صف ومنهج — من الحصص الفعلية', fn: () => openTutorRateBook(id) },
    t.user_id ? null : { i: '📲', l: 'دعوة للبوابة', fn: () => openTutorInvite(id) },
    { i: '🏷', l: 'انسخ اسم الجروب', fn: () => copyText(tutGroupName(t), 'اتنسخ اسم الجروب ✓') },
    { i: '✏️', l: 'تعديل البيانات', sub: 'الرقم، التحويل، المواد، الصيغة', fn: () => openTutorForm(id) },
    isAdmin ? { i: '🗑', l: 'حذف', danger: true, fn: () => confirmDelete('المعلم ' + t.name, () => q(sb.from('tutors').delete().eq('id', id))) } : null,
  ]);
}
// 💵 دفتر أسعار المعلم: من الحصص الفعلية (فردي، مش تجريبي) — بياخد كام في كل صف ومنهج ومادة
async function openTutorRateBook(id) {
  const t = byId(state.tutors, id); if (!t) return;
  openModal('💵 أسعار ' + t.name, '<div class="empty">جاري التحميل…</div>');
  try {
    const { data, error } = await sb.rpc('tutor_rate_book', { p_tutor: id }); if (error) throw error;
    const L = data || [], CUR = { arabic: 'عربي', languages: 'لغات', international: 'دولي' };
    const all = L.flatMap(x => Array(x.n).fill(+x.tutor_cost)), avg = all.length ? all.reduce((a, b) => a + b, 0) / all.length : 0;
    const by = {}; L.forEach(x => { (by[x.grade] = by[x.grade] || []).push(x); });
    document.getElementById('modal-body').innerHTML = !L.length ? '<div class="empty">مفيش حصص فردية متسجلة لسه</div>' : `
      <div class="kpis mb">${kpiCard('أقل', fmt(Math.min(...all)), 'ج/ساعة')}${kpiCard('المتوسط', fmt(Math.round(avg)), 'ج/ساعة')}${kpiCard('أعلى', fmt(Math.max(...all)), 'ج/ساعة')}${kpiCard('الافتراضي', t.default_rate_egp != null ? fmt(t.default_rate_egp) : '—', 'ج/ساعة')}</div>
      <p class="sub small">من الحصص الفعلية اللي اتحاسب عليها (فردي). لما تيجي تعرض ${isMaleTutor(t) ? 'عليه' : 'عليها'} طالب جديد، شوف الصف والمنهج الأقرب.</p>
      <div class="list">${Object.entries(by).map(([gr, xs]) => `<div class="card item"><b>${esc(gr)}</b>${xs.map(x => `<div class="item-head small mt"><span>${esc(x.subject || '')}${x.curriculum ? ` · ${esc(CUR[x.curriculum] || x.curriculum)}` : ''} <span class="sub">— ${esc(x.names || '')}</span></span>
        <span><b>${fmt(x.tutor_cost)} ج</b> <span class="sub">(${x.n} حصة · آخرها ${fmtShortDate(x.last_at)})</span></span></div>`).join('')}</div>`).join('')}</div>`;
  } catch (e) { document.getElementById('modal-body').innerHTML = `<div class="empty">${esc(dbError(e))}</div>`; }
}
function familyMore(id) {
  const f = byId(state.families, id); if (!f) return;
  const owe = famBalance(f).balance < -0.01, pl = (state.parentLinkBy || {})[id];
  actionSheet(f.name, [
    { i: '💰', l: '+ دفعة', fn: () => openPaymentForm(id) },
    { i: '📄', l: f.billing_cycle === 'prepaid' ? 'كشف رصيد' : 'فاتورة', sub: 'رسالة جاهزة للأسرة', fn: () => openFamilyInvoice(id) },
    owe ? { i: '📲', l: 'مطالبة', sub: 'تذكير بالمبلغ المستحق', fn: () => openPaymentReminder(id) } : null,
    f.whatsapp_group ? { i: '💬', l: 'جروب الأسرة', fn: () => window.open(f.whatsapp_group, '_blank') } : null,
    { i: '📋', l: 'الجدول', sub: 'حصص الأسرة الجاية ورسالة المواعيد', fn: () => openSchedule('family', id) },
    { i: '📒', l: 'كشف حساب', sub: 'كل الحصص والمدفوعات', fn: () => openFamilyStatement(id) },
    { i: '📱', l: 'بوابة ولي الأمر', sub: pl?.last_seen ? 'آخر فتح ' + ago(pl.last_seen) : pl ? 'لسه ما فتحوهاش' : 'لسه ما اتبعتتش دعوة', fn: () => openParentLink(id) },
    { i: '🏖', l: 'إجازة الأسرة', sub: 'وقف كل الحصص فترة', fn: () => openFamilyHoliday(id) },
    { i: '🏷', l: 'انسخ اسم الجروب', fn: () => copyText(famGroupName(f), 'اتنسخ اسم الجروب ✓') },
    { i: '✏️', l: 'تعديل البيانات', fn: () => openFamilyForm(id) },
    isAdmin ? { i: '🗑', l: 'حذف الأسرة', danger: true, fn: () => confirmDelete('أسرة ' + f.name + ' وكل طلابها', () => q(sb.from('families').delete().eq('id', id))) } : null,
  ]);
}
function subjRowHtml(s = {}) {
  return `<div class="subj-row">
    <input class="input sj-subject" placeholder="المادة" value="${esc(s.subject || '')}" list="subj-list">
    <select class="input sj-curr">${Object.entries(CURRICULA).map(([v, l]) => `<option value="${v}" ${s.curriculum === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <input class="input sj-grade" placeholder="المرحلة (اختياري)" value="${esc(s.grade_level || '')}">
    <button type="button" class="btn btn-ghost icon" onclick="this.parentElement.remove()">✕</button>
  </div>`;
}
// دعوة المعلم للبوابة: لينك خاص بيه بيشتغل مرة واحدة ولمدة 7 أيام — يدخل بأي حساب ويتربط بملفه لوحده
async function openTutorInvite(id, fresh) {
  const t = byId(state.tutors, id); if (!t) return;
  if (t.user_id) return showToast(`${t.name} على البوابة بالفعل ✅`);
  let inv;
  try {
    const open = fresh ? [] : await q(sb.from('tutor_invites').select('*').eq('tutor_id', id).is('used_at', null).gt('expires_at', new Date(Date.now() + 864e5).toISOString()).order('created_at', { ascending: false }).limit(1));
    inv = open[0] || (await q(sb.from('tutor_invites').insert({ tutor_id: id }).select()))[0];
  } catch (e) { return showToast(dbError(e), true); }
  state.tutorInvites = [inv, ...(state.tutorInvites || []).filter(x => x.tutor_id !== id)];
  const male = isMaleTutor(t), g = (m, f) => (male ? m : f);
  const url = `${location.origin + location.pathname}?inv=${inv.token}${male ? '&m=1' : ''}`;
  const text = `${greetTutor(t.name)}
عملنا لحضرتك حساب على *بوابة المعلمين — أستاذ أونلاين* 🎉

هتلاقي فيها:
📝 تقرير الحصة في دقيقة (الطالب حضر؟ اتشرح إيه؟ الواجب) — وإحنا بنوصّله لولي الأمر
💰 حصصك ومستحقاتك والتحويلات قدامك أول بأول
📨 أي طلب (حصة إضافية، تأجيل، طالب جديد) يوصلنا على طول و${g('تشوف', 'تشوفي')} ردّنا
🗓️ ${g('تسجّل', 'تسجّلي')} مواعيدك المتاحة، فنرشّحك لأي طالب جديد في ميعاد يناسبك
🔗 لينك الحصة لكل طالب في مكان واحد
🎯 تمرين قصير للطالب بعد كل حصة بيتعمل من تقريرك — ${g('تراجعه', 'تراجعيه')} بضغطة ويوصله
📘 خريطة منهج المدرسة جوه تقرير الحصة: ${g('تعلّم', 'تعلّمي')} على الدروس اللي ${g('شرحتها', 'شرحتيها')}، فولي الأمر يشوف الطالب وصل فين، والطالب يذاكرها «رحلة» مع صقّور (شرح بالصوت وأسئلة وتحدي)
📸 الطلاب بيرفعوا حل الواجب (صورة أو صوت) و${g('تصحّحه', 'تصحّحيه')} و${g('تكتب', 'تكتبي')} ردّك
💌 شكر أولياء الأمور وكلامهم ${g('ليك', 'ليكي')} في «حائط الشكر»، و${g('تقدر تردّ', 'تقدري تردّي')} عليهم
🔔 تذكير قبل كل حصة بيتكرر لحد ما ${g('تأكد', 'تأكدي')} — ولو البوابة مفتوحة بترنّ ⏰
🔒 التواصل مع الأسر بيكون عن طريق الإشراف بس (من غير أرقام أو حسابات)

${g('ادخل', 'ادخلي')} من اللينك ده (خاص ${g('بيك', 'بيكي')}، ${g('ماتبعتهوش', 'ماتبعتيهوش')} لحد):
${url}
و${g('دوس', 'دوسي')} *"الدخول بحساب جوجل"* — أو "سجّل حساب جديد" بأي إيميل وباسورد. حسابك هيتربط لوحده.

📱 على الآيفون: ${g('افتح', 'افتحي')} اللينك من Safari ← زرار المشاركة ⬆︎ ← "إضافة إلى الشاشة الرئيسية".
📱 على أندرويد: من Chrome ← ⋮ ← "إضافة إلى الشاشة الرئيسية".
وبعدها ${g('فعّل', 'فعّلي')} الإشعارات لما التطبيق يسألك 🔔
${SIGN_T}`;
  // 📩 على مراحل زي دعوة الأسر: الكاملة ← تذكير قصير ← تذكير + مساعدة
  const cnt = t.invite_count || 0, stage = Math.min(3, cnt + 1), lastInv = t.last_invite_at;
  const tooSoon = cnt && lastInv && Date.now() - new Date(lastInv) < 2 * 864e5;
  window._tInv = { id, t, stage, msgs: { 1: text, 2: tutorInviteNudge(t, url, 2), 3: tutorInviteNudge(t, url, 3) } };
  const box = k => `<div class="msg-preview">${esc(window._tInv.msgs[k])}</div><div onclick="markTutorInvite(${jsq(id)}, window._tInv.stage)">${msgActionsHtml(window._tInv.msgs[k], { group: t.whatsapp_group, phone: t.phone, editTutor: t.id })}</div>`;
  window._tInvBox = box;
  openModal(`دعوة ${t.name} للبوابة`, `${cnt ? `<div class="card item small">📩 اتبعتت ${cnt === 1 ? 'الدعوة مرة' : cnt + ' مرات'} — آخر مرة ${ago(lastInv)} — <b>لسه ما ${g('دخلش', 'دخلتش')}</b>${tooSoon ? '<br>⏳ الأحسن تستنى يومين بين كل رسالة والتانية.' : ''}</div>` : ''}
    <div class="chips" id="tinv-stages">${[[1, 'الدعوة الكاملة'], [2, 'تذكير قصير'], [3, 'تذكير + مساعدة']].map(([k, l]) => `<button class="chip ${k === stage ? 'active' : ''}" onclick="tInvPick(${k})">${k === stage ? '⭐ ' : ''}${l}</button>`).join('')}</div>
    <div id="tinv-box">${box(stage)}</div>
    <p class="sub small mt">اللينك بيشتغل مرة واحدة، ولحد ${esc(fmtShortDate(inv.expires_at))}. أول ما ${g('يدخل بيه هيتربط بملفه وكارته', 'تدخل بيه هتتربط بملفها وكارتها')} هيبقى "✅ مفعّلة". مش هتشوف أي بيانات أو أرقام للأسر ولا أسعارهم.</p>
    <div class="actions"><button class="btn btn-ghost sm" onclick="openTutorInvite(${jsq(id)}, true)">🔄 لينك جديد (لو القديم ضاع)</button></div>`);
}
function tInvPick(k) { window._tInv.stage = k; document.querySelectorAll('#tinv-stages .chip').forEach((c, i) => c.classList.toggle('active', i + 1 === k)); const b = document.getElementById('tinv-box'); if (b) b.innerHTML = window._tInvBox(k); }
async function markTutorInvite(id, stage = 1) {
  const key = id + ':' + stage; if ((window._sentTInv ||= new Set()).has(key)) return; window._sentTInv.add(key);
  const now = new Date().toISOString();
  try { await sb.from('tutors').update({ invite_count: stage, last_invite_at: now }).eq('id', id).lt('invite_count', stage);
    const t = byId(state.tutors, id); if (t && (t.invite_count || 0) < stage) { t.invite_count = stage; t.last_invite_at = now; } } catch (e) {}
}
function tutorInviteNudge(t, url, stage) {
  const g = (m, f) => (isMaleTutor(t) ? m : f);
  return stage === 2 ? `${greetTutor(t.name)}
تذكير بسيط 🌷 بوابة المعلمين جاهزة ${g('ليك', 'ليكي')} — وأهم حاجتين فيها:
📝 تقرير الحصة في دقيقة، وإحنا بنوصّله لولي الأمر
💰 حصصك ومستحقاتك قدامك أول بأول

${url}
${g('دوس', 'دوسي')} *"الدخول بحساب جوجل"* وخلاص ✨
${SIGN_T}`
  : `${greetTutor(t.name)}
لاحظنا إن ${g('حضرتك لسه ما دخلتش', 'حضرتك لسه ما دخلتيش')} بوابة المعلمين 🙂
لو اللينك مش بيفتح أو ${g('محتاج', 'محتاجة')} مساعدة، ${g('ردّ', 'ردّي')} على الرسالة دي بكلمة «مساعدة» ونكلّم ${g('حضرتك', 'حضرتك')} دقيقة ونخلّصها سوا 🙏

${url}
${SIGN_T}`;
}
function openTutorForm(id) {
  const t = id ? byId(state.tutors, id) : null;
  const subs = t ? state.subjects.filter(s => s.tutor_id === t.id) : [];
  const fields = [
    { name: 'name', label: 'اسم المعلم', required: true, value: t?.name, placeholder: 'أ. …', hint: 'الاسم بس من غير المادة — ده اللي بيظهر في الرسايل وللأسر' },
    [{ name: 'subject_label', label: 'المادة (للعرض عندنا)', value: t?.subject_label, placeholder: 'رياضيات / إنجليزي…', hint: 'بتظهر جنب الاسم في القوايم بس' },
     { name: 'gender', label: 'الصيغة', type: 'select', value: t?.gender || 'f', options: [{ v: 'f', l: '👩 مس (مؤنث)' }, { v: 'm', l: '👨 مستر (مذكر)' }] }],
    { name: 'whatsapp_group', label: 'لينك جروب واتساب المعلم', type: 'url', value: t?.whatsapp_group, placeholder: 'https://chat.whatsapp.com/…' },
    [{ name: 'phone', label: 'رقم الموبايل / واتساب', type: 'tel', value: t?.phone, placeholder: '01xxxxxxxxx', hint: 'داخلي فقط — لا يظهر لولي الأمر' },
     { name: 'default_rate_egp', label: 'أجر الساعة (EGP)', type: 'number', value: t?.default_rate_egp, hint: 'بيتضرب في مدة الحصة الفعلية' }],
    { name: 'meeting_link', label: 'لينك الحصة الثابت (زووم / ميت)', type: 'url', value: t?.meeting_link, placeholder: 'https://zoom.us/j/…', hint: 'بيتحط لوحده على كل حصص المعلمة اللي مالهاش لينك خاص بالطالب' },
    { name: 'email', label: 'إيميل المعلمة (للدخول على بوابة المعلمات)', type: 'email', value: t?.email, placeholder: 'name@gmail.com',
      hint: t?.user_id ? `✅ ${tg(t, 'المعلمة دخلت', 'المعلم دخل')} البوابة بالإيميل ده` : 'بعد الحفظ دوس "📲 دعوة للبوابة" من كارت المعلمة' },
    { name: 'wa_username', label: 'اسم المستخدم على واتساب (لو رقمه مخفي)', value: t?.wa_username, placeholder: '@username', hint: 'مش منشن — ده اليوزر اللي المعلم عامله بدل ما يظهر رقمه' },
    { name: 'notes', label: 'ملاحظات', type: 'textarea', value: t?.notes },
  ];
  const subjBlock = `<div class="field"><label>المواد اللي بيدرّسها</label>
    <datalist id="subj-list">${['رياضيات', 'لغة عربية', 'English', 'علوم', 'فيزياء', 'كيمياء', 'أحياء', 'Math', 'Science', 'French', 'دراسات اجتماعية', 'قرآن'].map(x => `<option value="${x}">`).join('')}</datalist>
    <div id="subj-rows">${(subs.length ? subs : [{}]).map(subjRowHtml).join('')}</div>
    <button type="button" class="btn btn-ghost sm" onclick="document.getElementById('subj-rows').insertAdjacentHTML('beforeend', subjRowHtml())">+ مادة</button></div>`;
  openModal(t ? 'تعديل معلم' : 'معلم جديد', formHtml(fields, 'حفظ', payBlockHtml(t) + subjBlock));
  window._formSubmit = () => runSubmit(async () => {
    const row = { name: fv('name').replace(/\s*\([^)]*\)\s*/g, ' ').trim(), subject_label: fv('subject_label').trim() || null, gender: fv('gender') || null, phone: fv('phone') || null, wa_username: (v => v ? (v.startsWith('@') ? v : '@' + v) : null)(fv('wa_username').trim()), whatsapp_group: cleanGroup(fv('whatsapp_group')), default_rate_egp: fnum('default_rate_egp'),
      ...payFromForm(), notes: fv('notes') || null, email: fv('email').toLowerCase() || null, meeting_link: fv('meeting_link').trim() || null };
    if (t && t.user_id && (t.email || '') !== (row.email || '') && !confirm('المعلمة مربوطة بالإيميل القديم — تغيير الإيميل مش هيفصلها. تكمل؟')) return;
    let tutorId = t?.id;
    if (t) await q(sb.from('tutors').update(row).eq('id', t.id));
    if (t && row.meeting_link && row.meeting_link !== t.meeting_link) { // اللينك الجديد يتطبق على الطلاب والحصص الجاية اللي ماخدتش لينك خاص
      await q(sb.from('student_subjects').update({ meeting_link: row.meeting_link }).eq('tutor_id', t.id).or(`meeting_link.is.null${t.meeting_link ? `,meeting_link.eq."${t.meeting_link}"` : ''}`));
      await q(sb.from('sessions').update({ meeting_link: row.meeting_link }).eq('tutor_id', t.id).eq('status', 'scheduled').gte('scheduled_at', new Date().toISOString()).or(`meeting_link.is.null${t.meeting_link ? `,meeting_link.eq."${t.meeting_link}"` : ''}`));
    }
    else { const [nt] = await q(sb.from('tutors').insert(row).select()); tutorId = nt.id; }
    const seen = new Set();
    const subjRows = [...document.querySelectorAll('#subj-rows .subj-row')].map(r => ({
      tutor_id: tutorId, subject: r.querySelector('.sj-subject').value.trim(),
      curriculum: r.querySelector('.sj-curr').value, grade_level: r.querySelector('.sj-grade').value.trim() || null,
    })).filter(x => x.subject && !seen.has(x.subject + x.curriculum + x.grade_level) && seen.add(x.subject + x.curriculum + x.grade_level));
    if (t) await q(sb.from('tutor_subjects').delete().eq('tutor_id', tutorId));
    if (subjRows.length) await q(sb.from('tutor_subjects').insert(subjRows));
    closeModal(); showToast('تم الحفظ ✓'); await refreshAll();
  });
}
async function openTutorStatement(tutorId) {
  const t = byId(state.tutors, tutorId);
  try {
    const [ss, po] = await Promise.all([
      fetchAll(() => sb.from('sessions').select('*').eq('tutor_id', tutorId).eq('status', 'done').order('id')),
      q(sb.from('tutor_payouts').select('*').eq('tutor_id', tutorId)),
    ]);
    const rows = [
      ...occurrences(ss).map(s => ({ at: s.scheduled_at, desc: `${s.group_key ? '' : kindWord(s) + ' '}${occWho(s)}${s.subject ? ' — ' + s.subject : ''} (${durLabel(sMins(s))})`, amt: occTut(s) })),
      ...po.filter(p => p.paid).map(p => ({ at: p.paid_at || p.created_at, desc: `صرف${p.method ? ' (' + p.method + ')' : ''}${p.note ? ' — ' + p.note : ''}`, amt: -Number(p.total_egp), id: p.id })),
    ].sort((a, b) => new Date(a.at) - new Date(b.at));
    let run = 0;
    const body = rows.map(r => { run += r.amt; return `<tr><td class="num">${fmtShortDate(r.at)}</td><td>${esc(r.desc)}</td>
      <td class="num ${r.amt < 0 ? 'neg' : ''}">${fmt(r.amt, 2)}</td><td class="num">${fmt(run, 2)}</td>
      <td>${r.id && isAdmin ? `<button class="btn btn-danger sm" onclick="closeModal(); confirmDelete('عملية الصرف دي', () => q(sb.from('tutor_payouts').delete().eq('id', ${jsq(r.id)})))">حذف</button>` : ''}</td></tr>`; }).reverse().join('');
    openModal(`كشف حساب — ${t.name}`, `
      <div class="kpis mb"><div class="card kpi"><div class="l">المستحق الآن</div><div class="v num">${money(run, 'EGP')}</div></div></div>
      <div class="scrollx"><table><thead><tr><th>التاريخ</th><th>البيان</th><th>EGP</th><th>الرصيد</th><th></th></tr></thead>
      <tbody>${body || '<tr><td colspan="5" class="empty">لا توجد حركات بعد</td></tr>'}</tbody></table></div>
      ${run > 0 ? `<div class="modal-foot"><button class="btn btn-brand" onclick="openPayoutForm(${jsq(tutorId)})">صرف المستحقات</button>
        <button class="btn btn-wa" onclick="openTutorStatementMessage(${jsq(tutorId)})">📲 إرسال الكشف ${tg(byId(state.tutors, tutorId), 'للمعلمة', 'للمعلم')}</button></div>` : ''}`);
  } catch (e) { showToast(dbError(e), true); }
}
/* 💳 طرق التحويل للمعلم: أكتر من طريقة (محفظة / InstaPay / حساب بنكي) وواحدة ⭐ مفضّلة
   pay_methods = [{t, v, name?, pref}] — والأعمدة القديمة vodafone_cash/bank_account بتتزامن منها */
const PAY_T = { wallet: { ic: '📱', l: 'محفظة', m: 'محفظة', ph: '01xxxxxxxxx' }, instapay: { ic: '🏦', l: 'InstaPay', m: 'InstaPay', ph: '01xxxxxxxxx أو name@instapay' }, bank: { ic: '🏛️', l: 'حساب بنكي', m: 'تحويل بنكي', ph: 'اسم البنك + رقم الحساب / IBAN' } };
function tPays(t) {
  const a = Array.isArray(t?.pay_methods) ? t.pay_methods.filter(x => x && x.v) : [];
  if (a.length) return a.some(x => x.pref) ? a : a.map((x, i) => ({ ...x, pref: i === 0 }));
  const o = [], num = v => (String(v).match(/01\d{9}|\d{10,}/) || [String(v).replace(/^[^:]+:\s*/, '')])[0];
  if (t?.vodafone_cash) o.push({ t: /InstaPay/.test(t.vodafone_cash) ? 'instapay' : 'wallet', v: num(t.vodafone_cash) });
  if (t?.bank_account) o.push({ t: /^حساب بنكي/.test(t.bank_account) ? 'bank' : 'instapay', v: num(t.bank_account) });
  return o.map((x, i) => ({ ...x, pref: i === 0 }));
}
const tPayPref = t => tPays(t).find(x => x.pref) || null;
const payLabel = m => `${PAY_T[m.t]?.ic || '💳'} ${PAY_T[m.t]?.l || m.t}: ${m.v}${m.name ? ` (باسم ${m.name})` : ''}`;
function payLegacy(a) { // للتوافق مع الأجزاء القديمة
  const w = a.find(x => x.t === 'wallet'), ib = a.find(x => x.t === 'instapay') || a.find(x => x.t === 'bank'), p = a.find(x => x.pref);
  return { vodafone_cash: w ? w.v + (w.name ? ` · اسم الحساب: ${w.name}` : '') : null,
    bank_account: ib ? `${ib.t === 'bank' ? 'حساب بنكي' : 'InstaPay'}: ${ib.v}${ib.name ? ` · اسم الحساب: ${ib.name}` : ''}${p && p === ib && w ? ' (المفضّل)' : ''}` : null };
}
function payRowHtml(m = {}) {
  const t = m.t || 'wallet';
  return `<div class="pay-row"><select class="input pay-t" onchange="this.parentNode.querySelector('.pay-v').placeholder=PAY_T[this.value].ph">${Object.entries(PAY_T).map(([k, x]) => `<option value="${k}" ${k === t ? 'selected' : ''}>${x.ic} ${x.l}</option>`).join('')}</select>
    <input class="input pay-v" dir="ltr" value="${esc(m.v || '')}" placeholder="${PAY_T[t].ph}">
    <input class="input pay-n" value="${esc(m.name || '')}" placeholder="باسم مين؟ (لو مش باسمها)">
    <label class="pay-p" title="المفضّلة"><input type="radio" name="pay_pref" ${m.pref ? 'checked' : ''}> ⭐</label>
    <button type="button" class="btn btn-ghost sm" onclick="this.parentNode.remove()" aria-label="حذف">🗑</button></div>`;
}
function payBlockHtml(t) {
  const a = tPays(t);
  return `<div class="field"><label>💳 طرق التحويل</label>
    <div id="pay-rows">${(a.length ? a : [{ pref: true }]).map(payRowHtml).join('')}</div>
    <button type="button" class="btn btn-ghost sm" onclick="document.getElementById('pay-rows').insertAdjacentHTML('beforeend', payRowHtml())">+ طريقة تانية</button>
    <div class="sub small">⭐ = اللي بنحوّل عليها عادةً. ممكن تضيف أكتر من محفظة أو InstaPay</div></div>`;
}
function payFromForm() {
  const norm = v => v.trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/^\+?20(?=1\d{9}$)/, '0').replace(/(?<=\d)[\s-]+(?=\d)/g, '');
  const rows = [...document.querySelectorAll('#pay-rows .pay-row')].map(r => ({ t: r.querySelector('.pay-t').value, v: norm(r.querySelector('.pay-v').value), name: r.querySelector('.pay-n').value.trim() || undefined, pref: r.querySelector('.pay-p input').checked })).filter(x => x.v);
  if (rows.length && !rows.some(x => x.pref)) rows[0].pref = true;
  return { pay_methods: rows, ...payLegacy(rows) };
}
// المعلم بيستلم على إيه (للتوافق): المفضّلة
const payDest = t => { const p = tPayPref(t); if (p) return PAY_T[p.t]?.m || 'محفظة'; const v = `${t.bank_account || ''} ${t.vodafone_cash || ''}`;
  return /بتفضّل إنستاباي|المفضّل|InstaPay —/.test(v) || (/^InstaPay/.test(t.bank_account || '') && !t.vodafone_cash) ? 'InstaPay' : t.vodafone_cash ? 'محفظة' : /^InstaPay/.test(t.bank_account || '') ? 'InstaPay' : 'محفظة'; };
function openPayoutForm(tutorId) {
  const t = byId(state.tutors, tutorId);
  const b = tutBalance(t);
  const range = finRange();
  const fields = [
    { name: 'total_egp', label: 'المبلغ المصروف (EGP)', type: 'number', required: true, value: roundUp5(b.due), hint: b.due < -0.01 ? `${tg(t, 'ليها', 'ليه')} رصيد مقدّم ${money(-b.due, 'EGP')} — أي مبلغ هتصرفه هيزود المقدّم` : `المستحق بالظبط ${money(b.due, 'EGP')} — اتقرّب لأعلى لأقرب 5. فرق التقريب هدية ${tg(t, 'للمعلمة', 'للمعلم')} ومش بيتخصم الشهر الجاي` },
    { name: 'pay_to', label: 'وصلت للمعلم على', type: 'select', value: String(Math.max(0, tPays(t).findIndex(x => x.pref))),
      options: [...tPays(t).map((m, i) => ({ v: String(i), l: `${m.pref ? '⭐ ' : ''}${payLabel(m)}` })), { v: 'cash', l: '💵 كاش (إيد بإيد)' }, { v: 'other', l: '✏️ رقم تاني (اكتبه في الملاحظة)' }],
      hint: 'الرقم اللي الفلوس وصلت عليه — بيتسجّل مع الصرفة نفسها، فلو الرقم اتغير بعدين الصرفة دي تفضل على رقمها. تعدّل الأرقام من «تعديل» في ملف المعلم.' },
    { name: 'fee_egp', label: 'رسوم التحويل (EGP)', type: 'number', step: 0.01, value: instaFee(roundUp5(b.due)), hint: 'InstaPay: 0.1% (أقل 0.5 وأقصى 20 جنيه) — بتتسجل مصروف «رسوم تحويل» على الأكاديمية. خليها 0 لو مفيش رسوم' },
    [{ name: 'period_start', label: 'عن الفترة من', type: 'date', value: range.from }, { name: 'period_end', label: 'إلى', type: 'date', value: range.toIncl }],
    { name: 'note', label: 'ملاحظة', placeholder: 'رقم العملية / المرجع مثلاً' },
  ];
  openModal(`صرف مستحقات — ${t.name}`, formHtml(fields, 'تأكيد الصرف', `<div id="po-pick" class="mt"><div class="sub small">⏳ بيحمّل الحصص…</div></div>`));
  // u183: اختيار الحصص اللي التحويل ده بيغطيها (الافتراضي: كلها) — لو هتصرف جزء، شيل علامة الطالب أو الحصص اللي مش هتتصرف دلوقتي
  let PO = null;
  const poSum = () => PO ? PO.filter((x, i) => document.getElementById('po-s' + i)?.checked).reduce((a, x) => a + x.amt, 0) : b.due;
  const poSync = () => { const v = Math.round(poSum() * 100) / 100, el = document.getElementById('f_total_egp');
    if (el) { el.value = roundUp5(v); el.dispatchEvent(new Event('input')); }
    const sm = document.getElementById('po-sum'); if (sm) sm.textContent = `المختار: ${PO.filter((x, i) => document.getElementById('po-s' + i)?.checked).length} حصة = ${fmt(v, 2)} ج`; };
  window.poStu = (k, on) => { PO.forEach((x, i) => { if (x.k === k) { const c = document.getElementById('po-s' + i); if (c) c.checked = on; } }); poSync(); };
  window.poOne = k => { const all = PO.map((x, i) => [x, i]).filter(([x]) => x.k === k), c = all.filter(([, i]) => document.getElementById('po-s' + i)?.checked).length, h = document.getElementById('po-k' + k);
    if (h) { h.checked = c > 0; h.indeterminate = c > 0 && c < all.length; } poSync(); };
  tutorUnpaid(t.id).then(({ unpaid }) => {
    const box = document.getElementById('po-pick'); if (!box) return;
    if (!unpaid.length) { box.innerHTML = ''; return; }
    const ks = []; PO = unpaid.map(x => { const w = occWho(x.o); let k = ks.indexOf(w); if (k < 0) { ks.push(w); k = ks.length - 1; } return { ...x, k, ids: occIds(x.o) }; });
    const dd = iso => new Date(iso).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'numeric' });
    box.innerHTML = `<label class="lbl">التحويل ده عن أنهي حصص؟</label><div class="sub small mb">الافتراضي كله. لو هتصرف جزء بس، شيل العلامة من الطالب أو من الحصص اللي هتتأجل — والمبلغ بيتحسب لوحده، والباقي يفضل ظاهر في الكشف الجاي.</div>
      ${ks.map((w, k) => { const L = PO.map((x, i) => [x, i]).filter(([x]) => x.k === k), a = L.reduce((s, [x]) => s + x.amt, 0);
        return `<details class="card po-stu"><summary><label onclick="event.stopPropagation()"><input type="checkbox" id="po-k${k}" checked onchange="poStu(${k}, this.checked)"> <b>${esc(w)}</b></label> — ${L.length} حصة = ${fmt(a, 2)} ج <span class="sub small">(افتح علشان تختار حصص)</span></summary>
          ${L.map(([x, i]) => `<label class="po-row"><input type="checkbox" id="po-s${i}" checked onchange="poOne(${k})"> ${dd(x.o.scheduled_at)}${x.o.subject ? ' · ' + esc(x.o.subject) : ''} · ${durLabel(sMins(x.o))} = ${fmt(x.amt, 2)} ج${x.partial ? ' (الباقي منها)' : ''}</label>`).join('')}</details>`; }).join('')}
      <div class="sub small" id="po-sum"></div>`;
    poSync();
  }).catch(() => { const box = document.getElementById('po-pick'); if (box) box.innerHTML = ''; });
  // الرسوم بتتحسب لوحدها مع المبلغ، لحد ما المستخدم يعدّلها بإيده
  const amtEl = document.getElementById('f_total_egp'), feeEl = document.getElementById('f_fee_egp');
  let feeTouched = false;
  feeEl?.addEventListener('input', () => { feeTouched = true; });
  amtEl?.addEventListener('input', () => { if (!feeTouched && feeEl) feeEl.value = instaFee(Number(amtEl.value) || 0); });
  window._formSubmit = () => runSubmit(async () => {
    const amt = fnum('total_egp');
    if (!(amt > 0)) return formError('اكتب مبلغ صحيح');
    // التقريب لأعلى (أقل من 5 جنيه فوق المستحق) = هدية: الصرف يتسجل بالمستحق بالظبط والفرق مصروف لوحده، فمفيش مقدّم يتخصم بعدين
    const picked = PO ? PO.filter((x, i) => document.getElementById('po-s' + i)?.checked) : null;
    if (picked && !picked.length) return formError('اختار حصة واحدة على الأقل');
    const due = Math.round((picked ? picked.reduce((a, x) => a + x.amt, 0) : b.due) * 100) / 100, tip = Math.round((amt - due) * 100) / 100;
    const isTip = due > 0 && tip > 0.004 && tip < 5;
    const now = new Date(), pt = fv('pay_to'), pm = /^\d+$/.test(pt) ? tPays(t)[Number(pt)] : null;
    if (pt === 'other' && !fv('note').trim()) return formError('اكتب الرقم اللي حوّلت عليه في الملاحظة');
    const method = pm ? PAY_T[pm.t]?.m || 'محفظة' : pt === 'cash' ? 'كاش' : 'أخرى', dest = pm ? `على ${PAY_T[pm.t]?.l} ${pm.v}${pm.name ? ` (باسم ${pm.name})` : ''}` : '';
    // u181: الصرفة بتفتكر الحصص اللي قفلتها (الأقدم الأول لحد المبلغ) — علشان الكشف الجاي يبيّن بالظبط اللي فاضل
    let sids = null;
    if (picked && Math.abs((isTip ? due : amt) - due) < 0.01) sids = picked.filter(x => !x.partial).flatMap(x => x.ids);   // الحصص المختارة بالظبط
    else try { const { unpaid } = await tutorUnpaid(t.id); let left = (isTip ? due : amt) + 0.01; sids = [];
      for (const x of unpaid) { if (x.partial || x.amt > left) break; left -= x.amt; sids.push(...occIds(x.o)); } } catch (e) {}
    if (sids && !sids.length) sids = null;
    const skipped = PO && picked && picked.length < PO.length ? [...new Set(PO.filter(x => !picked.includes(x)).map(x => occWho(x.o)))] : [];
    await q(sb.from('tutor_payouts').insert({ tutor_id: t.id, total_egp: isTip ? due : amt, method, session_ids: sids,
      note: [dest, fv('note'), skipped.length ? `مش شامل: ${skipped.join('، ')} (لسه)` : '', isTip ? `اتحوّل ${fmt(amt)} ج (${fmt(tip, 2)} تقريب هدية)` : ''].filter(Boolean).join(' — ') || null,
      period_start: fv('period_start'), period_end: fv('period_end'), paid: true, paid_at: now.toISOString() }));
    if (isTip) try {
      await q(sb.from('expenses').insert({ category: 'rounding', payee: t.name, amount_egp: tip, method, paid_at: now.toISOString(),
        period_month: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`, note: 'تقريب التحويل لأعلى — هدية' }));
    } catch (e) {}
    const fee = Math.round((Number(fv('fee_egp')) || 0) * 100) / 100;
    if (fee > 0) try {
      await q(sb.from('expenses').insert({ category: 'fees', payee: t.name, amount_egp: fee, method, paid_at: now.toISOString(),
        period_month: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`, note: `رسوم تحويل على ${fmt(amt, 2)} ج` }));
    } catch (e) {}
    closeModal(); showToast('تم تسجيل الصرف ✓'); await refreshAll();
  });
}

// شريط "انت بتشوف نتايج بحث" فوق القايمة — عشان مايتنسيش البحث مكتوب وتفتكر إن دي كل الأسماء
function qNote(term, n, total, inputId) {
  return `<div class="q-note"><span>🔎 بتشوف نتايج البحث عن «<b>${esc(String(term).trim())}</b>»: <b class="num">${n}</b> من <b class="num">${total}</b></span>
    <button class="btn btn-ghost sm" onclick="clearSearch(${jsq(inputId)})">✕ امسح البحث</button></div>`;
}
function clearSearch(id) {
  const i = document.getElementById(id); if (!i) return;
  i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true }));
}
// كارت الأسرة/المعلم يفتح فوق الصفحة اللي انت فيها (لوحة جانبية على اللاب، من تحت على الموبايل)
function openFamilyCard(id) {
  const f = byId(state.families, id); if (!f) return;
  openModal((COUNTRIES[f.country]?.flag || '') + ' ' + f.name, `<div class="peek">${familyCardHtml(f)}</div>`);
}
function openTutorCard(id) {
  const t = byId(state.tutors, id); if (!t) return;
  openModal('🧑‍🏫 ' + t.name, `<div class="peek">${tutorCardHtml(t)}</div>`);
}
