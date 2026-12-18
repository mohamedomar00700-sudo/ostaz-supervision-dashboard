/* ============================================================
   📊 متابعة التقدّم — ولي الأمر والمعلم (u146)
   ولي الأمر: أسبوع الابن على الرئيسية + مستوى كل مادة + تقرير الشهر (بنصايح للبيت)
   المعلم: حصتك الجاية بتحضيرها + ملف الطالب (آخر الحصص والمستوى والواجب والتمارين)
   كله من البيانات اللي البوابة بتجيبها أصلاً — مفيش أي أرقام أو تواصل مباشر
   ============================================================ */
const IN_LV = { excellent: 4, good: 3, average: 2, needs: 1 };
const IN_LV_COL = { excellent: '#ffc800', good: '#58cc02', average: '#1cb0f6', needs: '#ff9600' };
const IN_LV_P = { excellent: 'ممتاز', good: 'جيد', average: 'متوسط', needs: 'يحتاج متابعة' };
const IN_TR = { up: ['↗', 'بيتحسّن', 'up'], down: ['↘', 'محتاج دعم', 'down'], top: ['★', 'ثابت على الممتاز', 'top'], flat: ['→', 'ثابت', 'flat'] };
const inAvg = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const inPct = (a, b) => b ? Math.round(a / b * 100) : null;
// اتجاه المستوى: متوسط آخر الحصص مقارنة باللي قبلها
function inTrend(levels) {
  const v = levels.map(l => IN_LV[l]).filter(Boolean); if (v.length < 3) return null;
  const k = Math.min(3, Math.floor(v.length / 2)), a = inAvg(v.slice(-k)), b = inAvg(v.slice(-2 * k, -k));
  return a - b >= 0.5 ? 'up' : a - b <= -0.5 ? 'down' : a >= 3.5 ? 'top' : 'flat';
}
const inDots = (levels, n = 8) => `<span class="in-dots">${levels.slice(-n).map(l => `<i style="background:${IN_LV_COL[l] || '#c9cfd6'}" title="${esc(IN_LV_P[l] || '')}"></i>`).join('')}</span>`;
const inTrChip = t => t ? `<span class="in-tr in-tr-${IN_TR[t][2]}">${IN_TR[t][0]} ${IN_TR[t][1]}</span>` : '';

/* ======================= 👨‍👩‍👧 ولي الأمر ======================= */
const pInsF = k => k?.gender === 'f';
const pInsFirst = k => String(k?.name || '').trim().split(/\s+/)[0];
// مستوى كل مادة بالترتيب الزمني (من التقارير اللي وصلت للأسرة)
function pInsLevels(kidId, month) {
  const by = {};
  (P.data?.past || []).filter(s => s.student_id === kidId && s.status === 'done' && s.report?.level && s.report.attended !== false && (!month || pMonthKey(s.scheduled_at) === month))
    .sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at))
    .forEach(s => (by[s.subject || 'حصة'] ||= []).push(s.report.level));
  return Object.entries(by).map(([subj, lv]) => ({ subj, lv, tr: inTrend(lv) })).sort((a, b) => b.lv.length - a.lv.length);
}
function pInsLevelsHtml(k) {
  const L = pInsLevels(k.id); if (!L.length) return '';
  return `<div class="in-card mt"><div class="in-h"><b>📈 المستوى في كل مادة</b><span class="sub small">من تقارير المعلمين</span></div>
    ${L.map(x => `<div class="in-lv-row"><b class="in-lv-s">${esc(x.subj)}</b>${inDots(x.lv)}<span class="in-lv-last">${esc(IN_LV_P[x.lv[x.lv.length - 1]] || '')}</span>${inTrChip(x.tr)}</div>`).join('')}
    <div class="pj-legend small sub"><span><i style="background:#ffc800"></i>ممتاز</span><span><i style="background:#58cc02"></i>جيد</span><span><i style="background:#1cb0f6"></i>متوسط</span><span><i style="background:#ff9600"></i>يحتاج متابعة</span></div></div>`;
}
// أرقام فترة معيّنة لابن واحد (شهر، أو آخر 7 أيام)
// win = { inR(iso), dayOk('YYYY-MM-DD') }
function pInsStats(kidId, win) {
  const inR = win.inR;
  const H = (P.data?.history || []).filter(h => h[1] === kidId && inR(h[0]));
  const att = H.filter(h => h[4] !== false), abs = H.length - att.length;
  const units = Math.round(att.reduce((a, h) => a + (Number(h[3]) || 60) / 60, 0) * 100) / 100;
  const hwN = H.filter(h => ['done', 'partial', 'not'].includes(h[5])), hwScore = hwN.reduce((a, h) => a + (h[5] === 'done' ? 1 : h[5] === 'partial' ? 0.5 : 0), 0);
  const past = (P.data?.past || []).filter(s => s.student_id === kidId && inR(s.scheduled_at)), sAt = {};
  (P.data?.past || []).forEach(s => { sAt[s.id] = s.scheduled_at; });
  const pr = (P.pprac || []).filter(x => x.student_id === kidId && sAt[x.session_id] && inR(sAt[x.session_id]));
  const prDone = pr.filter(x => x.done >= x.total && x.total), prOpen = pr.filter(x => (x.done || 0) < x.total);
  const prAns = pr.reduce((a, x) => a + (x.done || 0), 0), prOk = pr.reduce((a, x) => a + (x.score || 0), 0);
  const hwUp = (P.phw || []).filter(x => x.student_id === kidId && x.submitted_at && inR(x.submitted_at));
  const reps = past.filter(s => s.status === 'done' && s.report && s.report.attended !== false).sort((a, b) => b.scheduled_at.localeCompare(a.scheduled_at));
  let study = null; if (typeof lActiveDays === 'function' && P.pact && P.pact[kidId]) { try { study = [...lActiveDays(kidId)].filter(win.dayOk).length; } catch (e) {} }
  return { n: H.length, abs, units, att: inPct(att.length, H.length), hw: hwN.length ? Math.round(hwScore / hwN.length * 100) : null, hwN: hwN.length,
    prDone: prDone.length, prOpen: prOpen.length, prAcc: prAns ? Math.round(prOk / prAns * 100) : null, prAns, hwUp: hwUp.length, hwOk: hwUp.filter(x => x.status === 'ok').length,
    reps, topics: reps.filter(s => s.report.topics).map(s => ({ subj: s.subject, t: s.report.topics, at: s.scheduled_at })),
    focus: [...new Set(reps.map(s => String(s.report.focus || '').trim()).filter(Boolean))].slice(0, 4), study };
}
const pInsMonthWin = mk => ({ inR: iso => pMonthKey(iso) === mk, dayOk: d => String(d).slice(0, 7) === mk });
const pInsWeekWin = () => { const now = Date.now(), d0 = pDayKey(new Date(now - 6 * 864e5).toISOString(), P.tz); return { inR: iso => { const t = new Date(iso).getTime(); return t > now - 7 * 864e5 && t <= now + 60e3; }, dayOk: d => String(d) >= d0 }; };
function pInsMonths(kidId) {
  const ms = new Set((P.data?.history || []).filter(h => h[1] === kidId).map(h => pMonthKey(h[0])));
  ms.add(pMonthKey(new Date().toISOString()));
  return [...ms].sort().reverse().slice(0, 4);
}
// 💡 نصايح للبيت من الأرقام نفسها
function pInsTips(k, st, lv) {
  const f = pInsF(k), he = f ? 'ها' : 'ه', out = [];
  const down = lv.find(x => x.tr === 'down');
  if (st.n >= 3 && st.att != null && st.att < 85) out.push(['📅', 'الالتزام بمواعيد الحصص بيفرق جداً في المستوى — ولو فيه ظرف، اطلبوا تأجيل بدل الغياب عشان الحصة تتعوّض.']);
  if (st.hw != null && st.hwN >= 2 && st.hw < 70) out.push(['✏️', `تابعوا الواجب يوم بيوم: 10 دقايق بعد الحصة بتثبّت اللي اتشرح، و${f ? 'تقدر ترفعه' : 'يقدر يرفعه'} صورة من بوابة الطالب.`]);
  if (st.prOpen) out.push(['🧠', `فيه ${st.prOpen === 1 ? 'تمرين بعد الحصة مستني يتحل' : st.prOpen + ' تمارين بعد الحصص مستنية تتحل'} — 5 دقايق على بوابة الطالب وبتفرق.`]);
  else if (st.prAcc != null && st.prAns >= 5 && st.prAcc < 60) out.push(['🧠', `إجابات التمارين الصح ${st.prAcc}% — المراجعة السريعة في بوابة الطالب بتساعد${he} ${f ? 'ترجع تصلّح غلطاتها' : 'يرجع يصلّح غلطاته'}.`]);
  if (down) out.push(['📈', `مستوى ${down.subj} محتاج شوية دعم الفترة دي — تقدروا تسألوا المعلم/ة عن خطة من «📈 سؤال عن المستوى».`, 'level']);
  if (st.focus[0]) out.push(['🎯', `ركّزوا مع${he} في البيت على: ${st.focus[0]}`]);
  if (!out.length && st.n) out.push(['🌟', `شهر جميل — قولوا ل${f ? 'ها' : 'ه'} إنكم فخورين ب${f ? 'يها' : 'يه'}، التشجيع من البيت بيفرق أكتر من أي حاجة.`]);
  return out.slice(0, 4);
}
// 📅 أسبوع الابن على الرئيسية
function pInsWeekHtml(k) {
  const now = Date.now(), st = pInsStats(k.id, pInsWeekWin());
  const recent = (P.data?.history || []).some(h => h[1] === k.id && now - new Date(h[0]) < 21 * 864e5);
  if (!recent) return '';
  const f = pInsF(k), first = pInsFirst(k), last = st.reps[0], lv = pInsLevels(k.id), top = lv.find(x => x.tr === 'up');
  const tile = (v, l, cls = '') => `<div><b class="${cls}">${v}</b><small>${l}</small></div>`;
  return `<div class="in-week mt" onclick="parentMonthReport(${jsq(k.id)})">
    <div class="in-h"><b>📅 أسبوع ${esc(first)}</b><span class="sub small">آخر 7 أيام · تقرير الشهر ←</span></div>
    <div class="in-tiles">${tile(st.n ? `${st.n - st.abs}/${st.n}` : '—', st.n ? (f ? 'حصص حضرتها' : 'حصص حضرها') : 'مفيش حصص الأسبوع ده', st.abs ? 'warn-txt' : '')}
      ${tile(st.hwUp, f ? 'واجب رفعته' : 'واجب رفعه')}${tile(st.prAcc != null ? st.prAcc + '%' : '—', 'صح في التمارين')}
      ${tile(st.study != null ? st.study : (last?.report?.level ? esc(IN_LV_P[last.report.level]) : '—'), st.study != null ? (f ? 'أيام ذاكرت' : 'أيام ذاكر') : 'آخر مستوى')}</div>
    ${last?.report?.topics ? `<div class="small mt">📚 <b>آخر حاجة اتشرحت:</b> ${esc(last.subject || '')} — ${esc(String(last.report.topics).slice(0, 90))}</div>` : ''}
    ${st.focus[0] ? `<div class="small">🎯 <b>للمتابعة في البيت:</b> ${esc(st.focus[0])}</div>` : top ? `<div class="small">↗ <b>مستوى ${esc(top.subj)} بيتحسّن</b> — برافو ${esc(first)} 👏</div>` : ''}
    ${st.prOpen ? `<div class="small warn-txt">🧠 ${st.prOpen === 1 ? 'فيه تمرين مستني يتحل' : `فيه ${st.prOpen} تمارين مستنية تتحل`} على بوابة الطالب</div>` : ''}
  </div>`;
}
// 📊 تقرير الشهر
function parentMonthReport(kidId, month) {
  const k = (P.data?.kids || []).find(x => x.id === kidId); if (!k) return;
  const months = pInsMonths(kidId); month = month || months[0];
  const st = pInsStats(kidId, pInsMonthWin(month));
  const prevK = (() => { const [y, m] = month.split('-').map(Number); return new Date(Date.UTC(y, m - 2, 15)).toISOString().slice(0, 7); })();
  const ps = pInsStats(kidId, pInsMonthWin(prevK));
  const [yy, mm] = month.split('-').map(Number), a = Date.UTC(yy, mm - 1, 1), b = Date.UTC(yy, mm, 1);
  const lvAll = pInsLevels(kidId), lvM = pInsLevels(kidId, month).map(x => ({ ...x, tr: (lvAll.find(y => y.subj === x.subj) || {}).tr || x.tr }));
  const f = pInsF(k), first = pInsFirst(k), cur = month === pMonthKey(new Date().toISOString());
  const delta = (v, p, unit = '') => v == null || p == null || !ps.n ? '' : v > p ? `<span class="in-d up">▲ ${fmt(Math.round((v - p) * 10) / 10, 1)}${unit}</span>` : v < p ? `<span class="in-d down">▼ ${fmt(Math.round((p - v) * 10) / 10, 1)}${unit}</span>` : '<span class="in-d">= زي اللي فات</span>';
  const kpi = (ic, v, l, d) => `<div class="in-kpi"><span>${ic}</span><b>${v}</b><small>${l}</small>${d || ''}</div>`;
  const g1 = pGame(kidId, new Date(b).toISOString()), g0 = pGame(kidId, new Date(a).toISOString());
  const badges = G_BADGES.filter(x => g1.earned[x.id] && !g0.earned[x.id]);
  const tips = pInsTips(k, st, lvM.length ? lvM : lvAll);
  const bySubj = {}; st.topics.slice().reverse().forEach(x => (bySubj[x.subj || 'حصة'] ||= []).push(x.t));
  P._insShare = pInsShareText(k, month, st, lvM, badges);
  openModal(`📊 تقرير ${first}`, `<div class="in-rep">
    ${months.length > 1 ? `<div class="chips mb">${months.map(m => `<button class="chip ${m === month ? 'active' : ''}" onclick="parentMonthReport(${jsq(kidId)}, '${m}')">${esc(pMonthLbl(m))}${m === pMonthKey(new Date().toISOString()) ? ' (لحد النهارده)' : ''}</button>`).join('')}</div>` : ''}
    <div class="in-rep-head"><div class="in-rep-ic">${g1.level.icon}</div><div><b>${esc(k.name)}</b><div class="sub small">شهر ${esc(pMonthLbl(month))}${cur ? ' — لحد النهارده' : ''} · المستوى: ${esc(g1.level.name)}</div></div></div>
    ${!st.n ? `<div class="card empty">لسه مفيش حصص مسجلة في الشهر ده.</div>` : `
    <div class="in-kpis">
      ${kpi('📘', fmt(st.units, 1), 'حصة اتعملت', delta(st.units, ps.units))}
      ${kpi('✅', st.att + '%', 'الحضور', delta(st.att, ps.att, '%'))}
      ${kpi('✏️', st.hw != null ? st.hw + '%' : '—', 'إنجاز الواجب', delta(st.hw, ps.hw, '%'))}
      ${kpi('🧠', st.prAcc != null ? st.prAcc + '%' : '—', st.prAns ? `صح من ${st.prAns} سؤال` : 'التمارين', delta(st.prAcc, ps.prAcc, '%'))}
      ${st.study != null ? kpi('🔥', st.study, f ? 'يوم ذاكرت فيه' : 'يوم ذاكر فيه', delta(st.study, ps.study)) : ''}
      ${kpi('📸', st.hwUp, 'واجب على البوابة', st.hwOk ? `<span class="in-d up">${st.hwOk} اتصحّح تمام</span>` : '')}
    </div>
    ${lvM.length ? `<div class="in-sec">📈 المستوى في كل مادة</div>${lvM.map(x => `<div class="in-lv-row"><b class="in-lv-s">${esc(x.subj)}</b>${inDots(x.lv, 10)}<span class="in-lv-last">${esc(IN_LV_P[x.lv[x.lv.length - 1]] || '')}</span>${inTrChip(x.tr)}</div>`).join('')}` : ''}
    ${Object.keys(bySubj).length ? `<div class="in-sec">📚 اللي اتشرح الشهر ده</div>${Object.entries(bySubj).map(([s, ts]) => `<div class="in-topic"><b>${esc(s)}</b><ul>${[...new Set(ts)].slice(0, 6).map(t => `<li>${esc(String(t).slice(0, 120))}</li>`).join('')}</ul></div>`).join('')}` : ''}
    ${badges.length ? `<div class="in-sec">🏅 أوسمة ${f ? 'كسبتها' : 'كسبها'} الشهر ده</div><div class="g-badges">${badges.map(x => `<div class="g-badge" title="${esc(x.desc)}"><span>${x.icon}</span><small>${esc(x.name)}</small></div>`).join('')}</div>` : ''}
    ${tips.length ? `<div class="in-sec">💡 إزاي تساعدوا ${esc(first)} في البيت</div>${tips.map(t => `<div class="in-tip"><span>${t[0]}</span><div>${esc(t[1])}${t[2] === 'level' ? ` <a href="#" onclick="event.preventDefault(); closeModal(); parentRequestForm({cat:'level'})">اسألوا دلوقتي</a>` : ''}</div></div>`).join('')}` : ''}
    ${st.focus.length > 1 ? `<div class="in-sec">🎯 نقاط المعلمين للمتابعة</div><ul class="in-ul">${st.focus.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`}
    <div class="modal-foot" style="flex-wrap:wrap">${st.n ? `<button class="btn btn-brand" onclick="pInsShare()">📤 مشاركة التقرير</button>` : ''}<button class="btn btn-ghost" onclick="parentCertificate(${jsq(kidId)}, '${month}')">📜 شهادة الشهر</button><button class="btn btn-ghost" onclick="closeModal()">إغلاق</button></div>
    <p class="sub small mt">الأرقام من الحصص وتقارير المعلمين وبوابة الطالب. الحضور بيتحسب من الحصص اللي اتعملت أو اتسجل فيها غياب.</p></div>`);
}
function pInsShareText(k, month, st, lv, badges) {
  const f = pInsF(k), L = [`📊 تقرير ${k.name} — ${pMonthLbl(month)}`, `أكاديمية أستاذ أونلاين`, ''];
  if (!st.n) return L.join('\n');
  L.push(`📘 ${fmt(st.units, 1)} حصة · ✅ حضور ${st.att}%${st.hw != null ? ` · ✏️ الواجب ${st.hw}%` : ''}${st.prAcc != null ? ` · 🧠 التمارين ${st.prAcc}% صح` : ''}`);
  lv.forEach(x => L.push(`• ${x.subj}: ${IN_LV_P[x.lv[x.lv.length - 1]] || ''}${x.tr ? ' ' + IN_TR[x.tr][0] + ' ' + IN_TR[x.tr][1] : ''}`));
  if (badges.length) L.push(`🏅 ${badges.map(b => b.name).join('، ')}`);
  L.push('', f ? 'فخورين بيها 🌷' : 'فخورين بيه 🌷');
  return L.join('\n');
}
async function pInsShare() {
  const t = P._insShare || ''; if (!t) return;
  try { if (navigator.share) { await navigator.share({ text: t }); return; } } catch (e) { if (e?.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(t); showToast('اتنسخ التقرير — الصقوه في أي محادثة 📋'); } catch (e) { showToast('مش قادر أنسخ على الجهاز ده', true); }
}

/* ======================= 👩‍🏫 المعلم ======================= */
// كل طالب: حصصه آخر 45 يوم + تقاريرها + الواجب + التمارين
function tInsIndex() {
  if (T._insIdx && T._insIdx.at === T._insStamp) return T._insIdx.v;
  const rows = [], seen = new Set();
  [...(T.hist || []), ...(T.week || []), ...(T.monthRows || [])].forEach(r => { const k = r.id + ':' + r.student_id; if (!seen.has(k)) { seen.add(k); rows.push(r); } });
  const bySes = {}; rows.forEach(r => { bySes[r.id] = r; });
  const repOf = r => (T.reports || []).find(x => x.session_id === r.id || (r.group_key && x.group_key === r.group_key));
  const S = {};
  const get = (id, name) => S[id] ||= { id, name: name || '', grade: '', subjects: new Set(), ses: [], hw: [], prac: [] };
  (T.students || []).forEach(s => { const x = get(s.student_id, s.student_name); x.grade = s.grade || x.grade; if (s.subject) x.subjects.add(s.subject); x.link = x.link || s.meeting_link; x.plan = true; });
  rows.forEach(r => { if (!r.student_id || r.family_block) return; const x = get(r.student_id, r.student_name); if (!x.grade && r.grade) x.grade = r.grade; if (r.subject) x.subjects.add(r.subject);
    const rep = repOf(r), absent = rep ? (rep.attended === false || (rep.absent_ids || []).includes(r.student_id)) : null;
    x.ses.push({ ...r, rep, absent }); });
  (T.hw || []).forEach(h => { const r = bySes[h.session_id]; const id = r?.student_id || Object.values(S).find(x => x.name === h.student)?.id; if (id && S[id]) S[id].hw.push(h); });
  (T.practice || []).filter(p => p.status === 'approved').forEach(p => (p.results || []).forEach(res => { const r = bySes[p.session_id];
    const id = Object.values(S).find(x => x.name === res.name)?.id || (r && !r.group_key ? r.student_id : null); if (id && S[id]) S[id].prac.push({ ...res, title: p.title, at: p.session_at, p }); }));
  Object.values(S).forEach(x => { x.ses.sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at));
    const now = Date.now(); x.past = x.ses.filter(s => !tCancelled(s) && new Date(s.scheduled_at).getTime() < now - 30 * 60e3 && (s.status === 'done' || s.rep));
    x.next = x.ses.find(s => !tCancelled(s) && s.status === 'scheduled' && new Date(s.scheduled_at).getTime() > now - 10 * 60e3);
    x.lv = x.past.filter(s => s.rep?.level && !s.absent).map(s => s.rep.level); x.tr = inTrend(x.lv);
    const withRep = x.past.filter(s => s.rep); x.att = inPct(withRep.filter(s => !s.absent).length, withRep.length);
    x.last = [...x.past].reverse().find(s => s.rep && !s.absent) || x.past[x.past.length - 1]; });
  T._insIdx = { at: T._insStamp, v: S };
  return S;
}
const tInsWhen = iso => new Date(iso).toLocaleDateString('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', timeZone: CAIRO_TZ });
const tInsHwSt = h => h.status === 'submitted' ? ['📸', 'سلّم الواجب — مستني تصحيحك', 'warn-txt'] : h.status === 'ok' ? ['✅', 'سلّم الواجب واتصحّح تمام', 'pos'] : ['✏️', 'سلّم الواجب وطلبتي تعديل', 'sub'];
// 🧭 تحضير الحصة: اللي اتعمل آخر مرة + الواجب اتسلّم ولا لأ + نتيجة التمرين
function tInsPrepLines(x, s) {
  if (!x) return [];
  const last = [...x.past].reverse().find(p => p.rep && !p.absent && (!s?.subject || !p.subject || p.subject === s.subject)) || x.last, out = [];
  if (last?.rep) {
    out.push(`📚 <b>آخر حصة (${esc(tInsWhen(last.scheduled_at))}):</b> ${esc(String(last.rep.topics || '—').slice(0, 110))}`);
    if (last.rep.homework && pHwRealT(last.rep.homework)) {
      const h = x.hw.find(z => z.session_id === last.id), st = h ? tInsHwSt(h) : null;
      out.push(`✏️ <b>الواجب:</b> ${esc(String(last.rep.homework).slice(0, 90))} — ${st ? `<span class="${st[2]}">${st[0]} ${st[1]}</span>` : '<span class="sub">لسه ماترفعش على البوابة</span>'}`);
    }
  } else if (last) out.push(`📚 آخر حصة ${esc(tInsWhen(last.scheduled_at))}${last.absent ? ' — <span class="neg">ماحضرش</span>' : ''}`);
  const pr = x.prac.slice().sort((a, b) => String(b.at).localeCompare(String(a.at)))[0];
  if (pr) { out.push(`🧠 <b>تمرين «${esc(pr.title || '')}»:</b> ${pr.done >= pr.total ? `<b class="num">${pr.score}/${pr.total}</b> ${pr.score === pr.total ? '🌟' : pr.score >= pr.total * 0.6 ? '👍' : '💪'}` : pr.done ? `بدأ يحل (${pr.done}/${pr.total})` : '<span class="sub">لسه ماتحلّش</span>'}`);
    const miss = typeof tPracMissed === 'function' && pr.p ? tPracMissed(pr.p) : ''; if (miss) out.push(miss); }
  if (x.lv.length) out.push(`⭐ <b>المستوى:</b> ${inDots(x.lv, 6)} ${esc(T_LEVEL[x.lv[x.lv.length - 1]] || '')} ${inTrChip(x.tr)}`);
  return out;
}
const pHwRealT = t => typeof pHwReal === 'function' ? pHwReal(t) : !!String(t || '').trim();
// ⏭ حصتك الجاية — أعلى صفحة النهارده: العدّ التنازلي + التحضير + دخول الحصة
function tInsNextHtml() {
  if (T.tab !== 'today') return '';
  const now = Date.now(), occ = tOcc(T.week || []).filter(s => !tCancelled(s) && s.status === 'scheduled');
  const s = occ.find(x => { const st = new Date(x.scheduled_at).getTime(); return st + tDur(x) * 60e3 > now && st - now < 24 * 3600e3; });
  if (!s) return '';
  const start = new Date(s.scheduled_at).getTime(), mins = Math.round((start - now) / 60e3), live = mins <= 10;
  const left = live ? (mins > 0 ? `بعد ${mins} دقيقة` : 'دلوقتي') : mins < 60 ? `بعد ${mins} دقيقة` : `بعد ${Math.floor(mins / 60)} ساعة${mins % 60 >= 5 ? ` و${mins % 60} دقيقة` : ''}`;
  const single = !s.group_key && !s.family_block, x = single ? tInsIndex()[s.student_id] : null, lines = single ? tInsPrepLines(x, s) : [];
  const who = s.group_key ? `👥 ${esc(s.group_name || 'مجموعة')}` : s.family_block ? `👨‍👩‍👧 ${esc(s.family_label || 'حصة أسرة')}` : esc(s.student_name);
  return `<div class="card in-next ${live ? 'live' : ''}">
    <div class="in-next-top"><div><div class="small in-next-k">${live ? '🔴 الحصة بتبدأ' : '⏭ حصتك الجاية'} · ${esc(relDayLabel(s.scheduled_at, CAIRO_TZ))}</div>
      <div class="in-next-who">${who}</div><div class="sub small">${esc(s.subject || '')}${s.grade ? ' · ' + esc(s.grade) : ''} · ${durLabel(tDur(s))}</div></div>
      <div class="in-next-t"><b class="num">${tTime(s.scheduled_at)}</b><span>${left}</span></div></div>
    ${lines.length ? `<div class="in-prep"><div class="in-prep-h">🧭 تحضير سريع قبل الحصة</div>${lines.map(l => `<div class="small">${l}</div>`).join('')}</div>` : single ? '<div class="in-prep small sub">🌱 أول حصة مسجلة مع الطالب ده هنا — بعد ما تكتبي التقرير هتلاقي ملخصه قبل كل حصة.</div>' : ''}
    <div class="actions">${s.meeting_link ? `<a class="btn ${live ? 'btn-brand' : 'btn-ghost'} sm" href="${esc(linkHref(s.meeting_link))}" target="_blank" rel="noopener" onclick="${T.preview ? '' : `tutorAck(${jsq(s.id)}, true)`}">🎥 دخول الحصة</a>` : ''}
      ${single && x ? `<button class="btn btn-ghost sm" onclick="tStudentFile(${jsq(s.student_id)})">📂 ملف الطالب</button>` : ''}
      ${!T.preview && start - now < 26 * 3600e3 ? (tAcked(s) ? '<span class="pos small">✓ أكدتي</span>' : `<button class="btn btn-ghost sm" onclick="tutorAck(${jsq(s.id)})">✅ تمام، شفت</button>`) : ''}</div></div>`;
}
// 📂 ملف الطالب
function tStudentFile(id) {
  const x = tInsIndex()[id]; if (!x) return showToast('مفيش بيانات للطالب ده لسه', true);
  const past = x.past, done = past.filter(s => !s.absent), units = done.reduce((a, s) => a + tDur(s), 0) / 60;
  const hwGiven = past.filter(s => s.rep?.homework && pHwRealT(s.rep.homework)), hwUp = x.hw.length, hwOk = x.hw.filter(h => h.status === 'ok').length;
  const pr = x.prac.filter(p => p.done), prAcc = inPct(pr.reduce((a, p) => a + p.score, 0), pr.reduce((a, p) => a + p.done, 0));
  const tl = [...past].reverse().slice(0, 10);
  openModal(`📂 ${x.name}`, `<div class="in-file">
    <div class="sub small mb">${esc(x.grade || '')}${x.subjects.size ? ' · ' + esc([...x.subjects].join('، ')) : ''}${x.next ? ` · الحصة الجاية: <b>${esc(relDayLabel(x.next.scheduled_at, CAIRO_TZ))} ${tTime(x.next.scheduled_at)}</b>` : ''}</div>
    <div class="tp-grid">
      <div><small>حصص آخر 45 يوم</small><b>${fmtU(units)}</b><span class="sub small">${past.length - done.length ? `غياب ${past.length - done.length}` : 'من غير غياب 👏'}</span></div>
      <div><small>الحضور</small><b class="${x.att != null && x.att < 85 ? 'warn-txt' : 'pos'}">${x.att != null ? x.att + '%' : '—'}</b><span class="sub small">من التقارير</span></div>
      <div><small>آخر مستوى</small><b style="font-size:15px">${esc(IN_LV_P[x.lv[x.lv.length - 1]] || '—')}</b>${inTrChip(x.tr) ? `<span>${inTrChip(x.tr)}</span>` : ''}</div>
      <div><small>واجبات اتدّت</small><b>${hwGiven.length}</b><span class="sub small">${hwUp ? `${hwUp} اترفع على البوابة` : 'ولا واحد اترفع'}</span></div>
      <div><small>صح في التمارين</small><b>${prAcc != null ? prAcc + '%' : '—'}</b><span class="sub small">${pr.length ? `${pr.length} تمرين` : 'مفيش لسه'}</span></div>
      <div><small>اتصحّح تمام</small><b>${hwUp ? hwOk : '—'}</b><span class="sub small">${hwUp ? `من ${hwUp} واجب` : 'مفيش واجب على البوابة'}</span></div>
    </div>
    ${x.lv.length >= 2 ? `<div class="in-sec">⭐ المستوى من تقاريرك</div><div class="in-lv-row">${inDots(x.lv, 14)}${inTrChip(x.tr)}</div>` : ''}
    ${tInsPrepLines(x, x.next).length && x.next ? `<div class="in-prep"><div class="in-prep-h">🧭 قبل الحصة الجاية</div>${tInsPrepLines(x, x.next).map(l => `<div class="small">${l}</div>`).join('')}</div>` : ''}
    <div class="in-sec">🗂️ آخر الحصص</div>
    ${tl.length ? `<div class="in-tl">${tl.map(s => { const r = s.rep, h = x.hw.find(z => z.session_id === s.id);
      return `<div class="in-tl-i ${s.absent ? 'abs' : ''}"><i style="background:${s.absent ? '#c9cfd6' : IN_LV_COL[r?.level] || '#8fa3ff'}"></i><div>
        <div class="small"><b>${esc(tInsWhen(s.scheduled_at))}</b> · ${esc(s.subject || '')}${s.group_key ? ' · 👥' : ''}${s.absent ? ' · <span class="neg">غياب</span>' : r?.level ? ' · ' + esc(T_LEVEL[r.level] || '') : ''}</div>
        ${r && !s.absent ? `${r.topics ? `<div class="small">📚 ${esc(r.topics)}</div>` : ''}${r.homework && pHwRealT(r.homework) ? `<div class="small sub">✏️ ${esc(r.homework)}${h ? ` — ${tInsHwSt(h)[0]}` : ''}</div>` : ''}` : !r ? '<div class="small sub">مفيش تقرير</div>' : ''}</div></div>`; }).join('')}</div>`
      : '<div class="sub small">لسه مفيش حصص مسجلة آخر 45 يوم.</div>'}
    ${x.prac.length ? `<div class="in-sec">🧠 التمارين</div>${x.prac.slice(0, 5).map(p => `<div class="small">${p.done >= p.total ? (p.score === p.total ? '🌟' : p.score >= p.total * 0.6 ? '👍' : '💪') : '⏳'} ${esc(p.title || '')}: <b class="num">${p.score}/${p.total}</b>${p.done < p.total ? ' <span class="sub">(لسه بيحل)</span>' : ''}</div>`).join('')}` : ''}
    <div class="modal-foot" style="flex-wrap:wrap">
      ${x.plan ? `<button class="btn btn-brand sm" onclick="closeModal(); tMaterial(${jsq(x.id)}, ${jsq(x.name)})">📎 ملف لولي الأمر</button>
      <button class="btn btn-ghost sm" onclick="closeModal(); tutorRequest(null, ${jsq(x.id)}, ${jsq([...x.subjects][0] || '')}, 'add_session')">➕ حصة إضافية</button>
      <button class="btn btn-ghost sm" onclick="closeModal(); tutorRequest(null, ${jsq(x.id)}, ${jsq([...x.subjects][0] || '')})">📨 طلب بخصوص الطالب</button>` : ''}
      <button class="btn btn-ghost sm" onclick="closeModal()">إغلاق</button></div>
    <p class="sub small mt">🔒 الملف ده ليكي إنتي بس — من حصصك وتقاريرك آخر 45 يوم.</p></div>`);
}
// 🎒 كارت الطالب في "طلابي": سطر سريع بالحالة
function tInsStuLine(id) {
  const x = tInsIndex()[id]; if (!x) return '';
  const bits = [];
  if (x.last) bits.push(`آخر حصة: <b>${esc(relDayLabel(x.last.scheduled_at, CAIRO_TZ))}</b>`);
  if (x.next) bits.push(`الجاية: <b>${esc(relDayLabel(x.next.scheduled_at, CAIRO_TZ))} ${tTime(x.next.scheduled_at)}</b>`);
  if (x.att != null) bits.push(`الحضور <b class="${x.att < 85 ? 'warn-txt' : ''}">${x.att}%</b>`);
  const pend = x.hw.filter(h => h.status === 'submitted').length;
  return `<div class="in-stu-line small">${bits.join(' · ')}${x.lv.length ? ` <span class="in-stu-lv">${inDots(x.lv, 5)} ${inTrChip(x.tr)}</span>` : ''}${pend ? ` <span class="warn-txt">· 📸 ${pend} واجب مستني تصحيح</span>` : ''}</div>`;
}
function tInsStuHead() {
  const S = Object.values(tInsIndex()).filter(x => x.plan), now = Date.now(), wk = now + 7 * 864e5;
  const week = tOcc(T.week || []).filter(s => !tCancelled(s) && s.status === 'scheduled' && new Date(s.scheduled_at).getTime() > now && new Date(s.scheduled_at).getTime() < wk).length;
  const up = S.filter(x => x.tr === 'up').length, down = S.filter(x => x.tr === 'down');
  if (!S.length) return '';
  return `<div class="in-stu-head"><div><b>${S.length}</b><small>طالب</small></div><div><b>${week}</b><small>حصة الأسبوع ده</small></div><div><b class="pos">${up}</b><small>مستواهم بيتحسّن ↗</small></div>${down.length ? `<div><b class="warn-txt">${down.length}</b><small>محتاجين دعم ↘</small></div>` : ''}</div>`;
}
