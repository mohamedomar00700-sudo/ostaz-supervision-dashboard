// js/sessions.js — حصص المجموعات، جداول الطلاب/المعلمين، تغيير المعاد/المعلم، تقارير الحصص، طلبات المعلمين، إجراءات الحصة، التجريبيات
// (جزء من app.js القديم — الملفات بتتحمّل بالترتيب في index.html وكلها بتشارك نفس النطاق العام)
/* ============================================================
   حصص المجموعات: صف لكل طالب بسعره وعملة أسرته،
   والمعلمة لها أجر ساعة ثابت عن المجموعة كلها (بيتقسم تلقائياً على اللي حضروا)
   ============================================================ */
const isCancelled = s => String(s.status).startsWith('cancelled');
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));
// يدمج صفوف نفس حصة المجموعة في عنصر واحد (للساعات والعدّ وكشوف المعلمة)
function occurrences(list) {
  const out = [], idx = {};
  for (const s of list) {
    if (!s.group_key) { out.push(s); continue; }
    const g = idx[s.group_key];
    if (g) { g._members.push(s); continue; }
    const o = { ...s, _members: [s] }; idx[s.group_key] = o; out.push(o);
  }
  return out;
}
const occTut = o => o._members ? o._members.reduce((a, m) => a + charges(m).tut, 0) : charges(o).tut;
const groupNames = rows => rows.map(m => byId(state.students, m.student_id)?.name || '').filter(Boolean).join('، ');
const occWho = o => o._members && o.group_key ? `👥 ${o.group_name || 'مجموعة'} (${groupNames(o._members)})` : sName(o);
function loadedGroup(key) {
  const seen = new Set();
  return allLoadedSessions().filter(s => s.group_key === key && !seen.has(s.id) && seen.add(s.id)).sort((a, b) => a.id < b.id ? -1 : 1);
}
async function fetchGroup(key) {
  const rows = await q(sb.from('sessions').select('*').eq('group_key', key));
  return rows.sort((a, b) => (byId(state.students, a.student_id)?.name || '').localeCompare(byId(state.students, b.student_id)?.name || '', 'ar'));
}
function groupStatus(rows) {
  const active = rows.filter(r => !isCancelled(r));
  if (!active.length) return { ...STATUS[rows[0].status], label: 'المجموعة اتلغت' };
  if (active.some(needsConfirm)) return { label: 'محتاجة تسجيل', cls: 'b-pending' };
  if (active.every(r => r.status === 'done')) return STATUS.done;
  if (active.some(isNow)) return { label: 'دلوقتي', cls: 'b-now' };
  return STATUS[active.some(r => r.status === 'in_progress') ? 'in_progress' : 'scheduled'];
}
function groupMoney(rows) {
  const active = rows.filter(r => !isCancelled(r));
  const s0 = active[0] || rows[0];
  const done = active.filter(r => r.status === 'done');
  const mins = sMins(s0);
  const rev = active.reduce((a, r) => a + charges(r).rev, 0);
  const enrolled = rows.filter(r => !(isCancelled(r) && r.cancel_scope === 'permanent')).length || 1;
  const tut = done.length ? done.reduce((a, r) => a + charges(r).tut, 0) : Number(s0.group_rate_egp || 0) * mins / 60 * active.length / enrolled;
  return { mins, rev, tut, margin: rev - tut, final: active.length && done.length === active.length };
}

function groupCard(rows) {
  const s = rows.find(r => !isCancelled(r)) || rows[0];
  const K = jsq(s.group_key);
  const tu = byId(state.tutors, s.tutor_id);
  const badge = groupStatus(rows);
  const m = groupMoney(rows);
  const open = rows.some(r => r.status === 'scheduled' || r.status === 'in_progress');
  const confirmNeeded = rows.some(needsConfirm);
  const now = rows.some(isNow);
  const extended = s.actual_minutes && s.actual_minutes !== s.duration_minutes;
  const tzs = [...new Set(rows.map(r => sessionView(r).fam?.country).filter(c => c && c !== 'مصر'))];
  const member = r => {
    const { st, fam } = sessionView(r);
    const b = isCancelled(r) ? { label: r.cancel_reason === 'لم يحضر' ? 'غاب' : 'اعتذر', cls: 'b-cancel' } : r.status === 'done' ? { label: 'حضر', cls: 'b-done' } : null;
    return `<div class="gm-row">
      <a href="javascript:void(0)" onclick="openStudentProfile(${jsq(r.student_id)})"><b>${esc(st?.name || 'طالب محذوف')}</b></a>
      <span class="sub small">${esc(fam?.name || '')} · ${fmt(r.student_price, 2)} ${r.student_currency}/س</span>
      <span class="gm-act">${b ? `<span class="badge ${b.cls}">${b.label}</span>` : ''}
        ${r.status === 'scheduled' || r.status === 'in_progress' ? `<button class="btn btn-ghost sm" title="الطالب ده بس مش هيحضر" onclick="openCancel(${jsq(r.id)})">✖ اعتذار</button>` : ''}
        ${isCancelled(r) && open ? `<button class="btn btn-ghost sm" title="رجّعه للمجموعة" onclick="setStatus(${jsq(r.id)},'scheduled')">↺</button>` : ''}</span>
    </div>`;
  };
  return `<div class="card item session group-card ${now ? 's-now' : ''} ${confirmNeeded ? 's-confirm' : ''}">
    <div class="left">
      <div class="time">${timeHtml(timeStr(new Date(s.scheduled_at)))}</div>
      <div class="sub small">حتى ${esc(timeStr(new Date(sEnd(s))))}</div>
      ${tzs.map(c => `<div class="sub small">${COUNTRIES[c].flag} ${esc(fmtTime(s.scheduled_at, COUNTRIES[c].tz))}</div>`).join('')}
    </div>
    <div>
      <div class="item-head">
        <div>
          <div class="item-title">👥 ${esc(s.group_name || 'مجموعة')} <span class="badge b-group">${rows.some(r => r.status === 'done') ? `حضر ${rows.filter(r => r.status === 'done').length} من ${rows.length}` : `${rows.filter(r => !isCancelled(r)).length} طلاب`}</span></div>
          <div class="sub small">${[...new Set(rows.map(r => sessionView(r).fam?.name).filter(Boolean))].map(esc).join(' · ')}</div>
        </div>
        <span class="badge ${badge.cls}">${badge.label}</span>
      </div>
      <div class="meta">
        <span>المعلم: <b>${esc(tu?.name || '—')}</b></span>
        ${s.subject ? `<span>المادة: <b>${esc(s.subject)}</b>${enTag(s.student_id, s.subject)}</span>` : ''}
        <span>المدة: <b>${durLabel(m.mins)}</b>${extended ? ` <span class="${s.actual_minutes > s.duration_minutes ? 'pos' : 'neg'}">(المخطط ${durLabel(s.duration_minutes)})</span>` : ''}</span>
        ${s.meeting_link ? `<span><a href="${esc(linkHref(s.meeting_link))}" target="_blank" rel="noopener">رابط الحصة ↗</a></span>` : (open ? '<span class="neg">لا يوجد رابط</span>' : '')}
      </div>
      <div class="gm-list">${rows.map(member).join('')}</div>
      ${s.notes ? `<div class="sub small mt">📝 ${esc(s.notes)}</div>` : ''}
      ${reportLine(s)}
      ${m.rev || m.tut ? `<div class="money">
        <span class="pill" title="مجموع اللي على الأسر بالجنيه">الأسر: ${fmt(m.rev)} EGP</span>
        <span class="pill" title="${fmt(s.group_rate_egp)} EGP في الساعة عن المجموعة كلها">المعلم: ${money(m.tut, 'EGP')}</span>
        <span class="pill owner-only ${m.margin >= 0 ? 'ok' : 'bad'}">الهامش: ${fmt(m.margin)} EGP${m.final ? '' : ' (تقديري)'}</span>
      </div>` : ''}
      <div class="actions">
        ${open && !confirmNeeded ? `
          <button class="btn btn-wa sm" onclick="openGroupReminder(${K},'parent')">📲 الأسر</button>
          <button class="btn btn-wa sm" onclick="openGroupReminder(${K},'tutor')">📲 المعلم</button>` : ''}
        ${open ? `<button class="btn btn-ok sm" onclick="openGroupDone(${K})">✓ تمت… (الحضور)</button>` : ''}
        ${reportBtn(s)}
        <button class="btn btn-ghost sm" onclick="openGroupActions(${K})">⋯ المزيد</button>
      </div>
    </div>
  </div>`;
}

/* ----- تذكير المجموعة: رسالة لكل أسرة (بتوقيتها) + رسالة واحدة للمعلمة ----- */
function groupReminderText(rows, who, fam) {
  const s = rows[0];
  const link = s.meeting_link ? linkHref(s.meeting_link) : '(سيتم إرسال الرابط قبل الحصة)';
  const durLine = `\n⏳ المدة: ${durLabel(s.duration_minutes || 60)}`;
  if (who === 'parent') {
    const c = COUNTRIES[fam?.country] || COUNTRIES['مصر'];
    const mine = rows.filter(r => sessionView(r).fam?.id === fam?.id).map(r => byId(state.students, r.student_id)?.name).filter(Boolean);
    return `السلام عليكم ورحمة الله 🌷
تذكير بحصة المجموعة لـ ${mine.join(' و')} ${relDayLabel(s.scheduled_at, c.tz)}
👥 ${s.group_name || 'مجموعة'}${s.subject ? ` — ${s.subject}` : ''}
⏰ الساعة ${fmtTime(s.scheduled_at, c.tz)} بتوقيت ${c.tzName}${durLine}
🔗 رابط الحصة: ${link}

برجاء الدخول قبل الموعد بدقيقتين. لأي تعديل أو ملاحظات تواصلوا معنا هنا مباشرة.
${SIGN_F}`;
  }
  const tu = byId(state.tutors, s.tutor_id);
  const list = rows.map(r => { const st = byId(state.students, r.student_id); return `• ${st?.name || ''}${st?.grade_level ? ` (${st.grade_level})` : ''}`; }).join('\n');
  return `${greetTutor(tu?.name)}
تذكير بحصة المجموعة ${relDayLabel(s.scheduled_at, CAIRO_TZ)}
👥 ${s.group_name || 'مجموعة'}${s.subject ? ` — ${s.subject}` : ''} (${rows.length} طلاب)
${list}
⏰ الساعة ${fmtTime(s.scheduled_at, CAIRO_TZ)} بتوقيت القاهرة${durLine}
🔗 رابط الحصة: ${link}

بعد الحصة ${tg(byId(state.tutors, s.tutor_id), 'بلّغينا', 'بلّغنا')} مين حضر ومين غاب، ولو الوقت اتمد ${tg(byId(state.tutors, s.tutor_id), 'اكتبي', 'اكتب')} المدة الفعلية.
${SIGN_T}`;
}
async function openGroupReminder(key, who) {
  const rows = (await fetchGroup(key)).filter(r => !isCancelled(r));
  if (!rows.length) return showToast('مفيش طلاب في المجموعة دي', true);
  const tu = byId(state.tutors, rows[0].tutor_id);
  let blocks;
  if (who === 'tutor') blocks = [msgBlock(`للمعلم — ${tu?.name || ''}`, groupReminderText(rows, 'tutor'), { group: tu?.whatsapp_group, phone: tu?.phone, editTutor: tu?.id })];
  else {
    const fams = [...new Map(rows.map(r => sessionView(r).fam).filter(Boolean).map(f => [f.id, f])).values()];
    blocks = fams.map(f => msgBlock(f.name, groupReminderText(rows, 'parent', f), { group: f.whatsapp_group, phone: f.whatsapp, country: f.country, editFamily: f.id }));
  }
  openModal(who === 'tutor' ? 'تذكير المعلم — المجموعة' : `تذكير الأسر (${blocks.length})`,
    `${who === 'parent' ? '<p class="sub small">رسالة لكل أسرة في جروبها، بتوقيت بلدها — ومن غير أسماء أو بيانات الأسر التانية.</p>' : ''}<div class="list">${blocks.join('')}</div>`);
  if (blocks.length <= 3) document.querySelectorAll('.msg-item').forEach(d => d.open = true);
}

/* ----- تسجيل المجموعة "تمت": المدة الفعلية + مين حضر ----- */
async function openGroupDone(key) {
  const rows = (await fetchGroup(key)).filter(r => !isCancelled(r) || r.cancel_reason === 'لم يحضر');
  if (!rows.length) return;
  const s = rows[0];
  const planned = s.duration_minutes || 60;
  const current = s.actual_minutes || planned;
  const present = new Set(rows.filter(r => !isCancelled(r)).map(r => r.id));
  const opts = [...new Set([planned, planned + 15, planned + 30, planned + 60, Math.max(15, planned - 15), Math.max(15, planned - 30)])].sort((a, b) => a - b);
  openModal(`👥 ${s.group_name || 'المجموعة'}: الحضور والمدة`, `
    <div class="field"><label>مين حضر؟</label><div class="gm-list" id="gd-list">
      ${rows.map(r => { const v = sessionView(r); return `<label class="gm-row gm-check"><input type="checkbox" data-id="${esc(r.id)}" ${present.has(r.id) ? 'checked' : ''} onchange="_gdPrev()">
        <b>${esc(v.st?.name || '')}</b> <span class="sub small">· ${esc(v.fam?.name || '')}</span></label>`; }).join('')}
    </div><div class="hint">اللي مش متعلّم عليه بيتسجل "لم يحضر" ومش بيتحسب على أسرته، ونصيبه بيتخصم من أجر المعلمة في الحصة دي.</div></div>
    <div class="field"><label>المدة الفعلية</label>
      <div class="chips" id="dur-chips">${opts.map(m => `<button type="button" class="chip" data-m="${m}" onclick="_pickDur(${m})">${durLabel(m)}${m === planned ? ' (المخطط)' : ''}</button>`).join('')}</div>
      <input id="f_actual" type="hidden" value="${current}">${hmHtml('f_hm', current)}</div>
    <div id="done-preview" class="card item" style="background:var(--bg)"></div>
    <div id="form-error" class="err hidden"></div>
    <div class="modal-foot"><button class="btn btn-ok" id="form-submit" onclick="_saveGroupDone()">حفظ</button><button class="btn btn-ghost" onclick="closeModal()">إلغاء</button></div>`);
  const inp = document.getElementById('f_actual');
  const picked = () => [...document.querySelectorAll('#gd-list input')].filter(x => x.checked).map(x => x.dataset.id);
  const preview = () => {
    const m = Number(inp.value) || planned, ids = picked();
    document.querySelectorAll('#dur-chips .chip').forEach(c => c.classList.toggle('active', Number(c.dataset.m) === m));
    const att = rows.filter(r => ids.includes(r.id));
    const rev = att.reduce((a, r) => a + toEGP(Number(r.student_price) * m / 60, r.student_currency), 0);
    const tut = Number(s.group_rate_egp || 0) * m / 60 * att.length / (rows.length || 1);
    document.getElementById('done-preview').innerHTML = `<div class="meta" style="margin:0">
      <span>حضر: <b>${att.length} من ${rows.length}</b></span><span>المدة: <b>${durLabel(m)}</b></span>
      <span>الأسر: <b>≈ ${fmt(rev)} EGP</b></span><span>للمعلم: <b>${money(tut, 'EGP')}</b>${att.length < rows.length ? ` <span class="sub small">(من ${fmt(Number(s.group_rate_egp || 0) * m / 60)} — اتخصم نصيب ${rows.length - att.length})</span>` : ''}</span>
      <span class="owner-only">الهامش: <b>${fmt(rev - tut)} EGP</b></span></div>
      <div class="sub small mt">كل طالب بيتحسب بسعر ساعته (${att.map(r => `${byId(state.students, r.student_id)?.name || ''} ${fmt(r.student_price, 2)} ${r.student_currency}`).join('، ') || '—'}).</div>`;
  };
  window._gdPrev = preview;
  const hm = hmWire('f_hm', v => { inp.value = v; preview(); });
  window._pickDur = m => { inp.value = m; hm.set(m); preview(); };
  preview();
  window._saveGroupDone = () => runSubmit(async () => {
    const m = Math.round(Number(inp.value));
    if (!(m >= 5 && m <= 720)) return formError('المدة لازم تكون بين 5 دقايق و12 ساعة');
    const ids = picked();
    if (!ids.length) return formError('محدش حضر؟ استخدم "إلغاء المجموعة" من ⋯ المزيد بدل كده');
    const absent = rows.filter(r => !ids.includes(r.id)).map(r => r.id);
    await q(sb.from('sessions').update({ status: 'done', actual_minutes: m, cancel_reason: null, cancel_note: null, cancelled_at: null, cancel_scope: null, cancelled_by_user: null }).in('id', ids));
    if (absent.length) await q(sb.from('sessions').update({ status: 'cancelled_by_student', cancel_reason: 'لم يحضر', cancel_scope: 'once',
      cancelled_at: new Date().toISOString(), cancelled_by_user: currentUser.id, actual_minutes: null }).in('id', absent));
    closeModal(); showToast(`تم تسجيل المجموعة ✓ (حضر ${ids.length})`); await refreshAll();
  });
}

/* ----- قائمة إجراءات المجموعة ----- */
async function openGroupActions(key) {
  const rows = await fetchGroup(key); if (!rows.length) return;
  const s = rows.find(r => !isCancelled(r)) || rows[0];
  const open = rows.some(r => r.status === 'scheduled' || r.status === 'in_progress');
  const allCancelled = rows.every(isCancelled), anyDone = rows.some(r => r.status === 'done');
  const K = jsq(key);
  const a = (icon, label, fn, cls = '') => `<button class="wk-row ${cls}" onclick="closeModal(); ${fn}"><span>${icon}</span><span><b>${label}</b></span><span></span></button>`;
  openModal(`👥 ${s.group_name || 'مجموعة'} · ${timeStr(new Date(s.scheduled_at))}`, `<div class="list">
    ${rows.some(r => r.status === 'scheduled') ? a('▶', 'الحصة بدأت', `_groupSet(${K},'in_progress')`) : ''}
    ${open ? a('🔁', 'تأجيل / تغيير الموعد (للمجموعة كلها)', `openGroupPostpone(${K})`) : ''}
    ${open ? a('✖', 'إلغاء المجموعة…', `openGroupCancel(${K})`) : ''}
    ${anyDone ? a('⏱', 'تعديل الحضور / المدة', `openGroupDone(${K})`) : ''}
    ${anyDone || allCancelled ? a('↺', 'إرجاع المجموعة لمجدولة', `_groupSet(${K},'scheduled')`) : ''}
    ${a('✏️', 'تعديل المجموعة (الطلاب، الأسعار، الموعد)', `openGroupForm(${K})`)}
    ${a('📋', 'رسائل التذكير', `openGroupReminder(${K},'parent')`)}
    ${a('🔁', 'مهمة ترحيل', `openRelayForm({tutor_id:${jsq(s.tutor_id)}, session_id:${jsq(s.id)}, requested_by:'tutor'})`)}
    ${isAdmin ? a('🗑', 'حذف حصة المجموعة', `confirmDelete('حصة المجموعة دي (كل الطلاب)', () => q(sb.from('sessions').delete().eq('group_key', ${K})))`, 'danger-row') : ''}
  </div>`);
}
async function _groupSet(key, status) {
  try {
    const patch = { status };
    if (status === 'scheduled') Object.assign(patch, { cancel_reason: null, cancel_note: null, cancelled_at: null, cancelled_by_user: null, cancel_scope: null, actual_minutes: null });
    let qq = sb.from('sessions').update(patch).eq('group_key', key);
    if (status === 'in_progress') qq = qq.eq('status', 'scheduled');
    await q(qq);
    showToast('تم تحديث المجموعة ✓'); await refreshAll();
  } catch (e) { showToast(dbError(e), true); }
}

/* ----- إلغاء المجموعة كلها (مرة أو كل الجاي) ----- */
async function openGroupCancel(key) {
  const rows = (await fetchGroup(key)).filter(r => r.status === 'scheduled' || r.status === 'in_progress');
  if (!rows.length) return;
  const s = rows[0];
  let later = [];
  if (s.group_series) try {
    later = await q(sb.from('sessions').select('*').eq('group_series', s.group_series).eq('status', 'scheduled').gt('scheduled_at', s.scheduled_at).order('scheduled_at'));
  } catch (e) {}
  const laterKeys = [...new Set(later.map(r => r.group_key))];
  const cs = { party: 'cancelled_by_tutor', reason: '', scope: 'once', note: '' };
  window._gc = cs;
  const render = () => {
    const P = CANCEL_PARTIES[cs.party];
    document.getElementById('modal-body').innerHTML = `
      <div class="sub small mb">👥 ${esc(s.group_name || 'مجموعة')} · ${esc(s.subject || '')} · ${fmtDate(s.scheduled_at)} ${timeStr(new Date(s.scheduled_at))} · ${rows.length} طلاب</div>
      <p class="sub small">لو طالب واحد بس هو اللي مش هيحضر، استخدم "✖ اعتذار" جنب اسمه في الكارت بدل إلغاء المجموعة.</p>
      <div class="field"><label>مين اللي لغى؟</label><div class="seg-wrap">
        ${Object.entries(CANCEL_PARTIES).map(([k, p]) => `<button type="button" class="chip ${cs.party === k ? 'active' : ''}" onclick="_gc.party='${k}'; _gc.reason=''; _gcRender()">${p.icon} ${p.l}</button>`).join('')}
      </div></div>
      <div class="field"><label>السبب</label><div class="chips" style="margin:0">
        ${P.reasons.map(r => `<button type="button" class="chip ${cs.reason === r ? 'active' : ''}" onclick="_gc.reason=${esc(JSON.stringify(r))}; _gcRender()">${r}</button>`).join('')}
      </div></div>
      <div class="field"><label>تفاصيل (اختياري)</label><input class="input" value="${esc(cs.note)}" oninput="_gc.note=this.value"></div>
      ${laterKeys.length ? `<div class="field"><label>الإلغاء لحد إمتى؟</label>
        <label class="radio"><input type="radio" name="gc-scope" ${cs.scope === 'once' ? 'checked' : ''} onchange="_gc.scope='once'"> الحصة دي بس</label>
        <label class="radio"><input type="radio" name="gc-scope" ${cs.scope === 'permanent' ? 'checked' : ''} onchange="_gc.scope='permanent'"> كل حصص المجموعة الجاية (${laterKeys.length}) — إيقاف المجموعة</label></div>` : ''}
      <div id="form-error" class="err hidden"></div>
      <div class="modal-foot"><button class="btn btn-danger" style="background:var(--danger);color:#fff" id="form-submit" onclick="_saveGroupCancel()">تأكيد الإلغاء</button>
        <button class="btn btn-ghost" onclick="closeModal()">رجوع</button></div>`;
  };
  window._gcRender = render;
  openModal('إلغاء حصة المجموعة', ''); render();
  window._saveGroupCancel = () => runSubmit(async () => {
    if (!cs.reason) return formError('اختار سبب الإلغاء');
    const patch = { status: cs.party, cancel_reason: cs.reason, cancel_note: cs.note || null, cancelled_at: new Date().toISOString(), cancelled_by_user: currentUser.id, cancel_scope: cs.scope };
    await q(sb.from('sessions').update(patch).eq('group_key', key).in('status', ['scheduled', 'in_progress']));
    if (cs.scope === 'permanent' && later.length) await q(sb.from('sessions').update(patch).in('id', later.map(r => r.id)));
    await refreshAll();
    const tu = byId(state.tutors, s.tutor_id);
    const dates = tz => [s, ...(cs.scope === 'permanent' ? laterKeys.map(k => later.find(r => r.group_key === k)) : [])].slice(0, 8)
      .map(r => `• ${fmtDate(r.scheduled_at, tz)} الساعة ${fmtTime(r.scheduled_at, tz)}`).join('\n');
    const blocks = [];
    if (cs.party !== 'cancelled_by_tutor') blocks.push(msgBlock(`للمعلم — ${tu?.name || ''}`, `${greetTutor(tu?.name)}
تم إلغاء حصة المجموعة (${s.group_name || ''}${s.subject ? ' — ' + s.subject : ''}):
${dates(CAIRO_TZ)}
${cs.scope === 'permanent' ? 'ده إيقاف للمجموعة لحد إشعار آخر.' : 'هنبلغك بأي موعد تعويضي.'}
${SIGN_T}`, { group: tu?.whatsapp_group, phone: tu?.phone, editTutor: tu?.id }));
    const fams = [...new Map(rows.map(r => sessionView(r).fam).filter(Boolean).map(f => [f.id, f])).values()];
    fams.forEach(f => { const c = COUNTRIES[f.country] || COUNTRIES['مصر'];
      blocks.push(msgBlock(f.name, `السلام عليكم ورحمة الله 🌷
نعتذر عن إلغاء حصة المجموعة${s.subject ? ` (${s.subject})` : ''}${cs.party === 'cancelled_by_tutor' ? ` لظرف طارئ عند ${tg(tu, 'المعلمة', 'المعلم')}` : cs.reason === 'إجازة رسمية' ? ' بمناسبة الإجازة الرسمية' : ''}:
${dates(c.tz)}
${cs.scope === 'permanent' ? 'وهنرتب مع حضراتكم البديل المناسب في أقرب وقت.' : 'وهنبلغكم بالموعد التعويضي قريب إن شاء الله.'}
شكراً لتفهمكم 🙏
${SIGN_F}`, { group: f.whatsapp_group, phone: f.whatsapp, country: f.country, editFamily: f.id })); });
    openModal('تم إلغاء المجموعة ✓ — بلّغ الأطراف', `<div class="list">${blocks.join('')}</div>`);
  });
}

/* ----- تأجيل المجموعة كلها ----- */
async function openGroupPostpone(key) {
  const rows = (await fetchGroup(key)).filter(r => !isCancelled(r));
  if (!rows.length) return;
  const s = rows[0];
  const d = new Date(s.scheduled_at); d.setDate(d.getDate() + 1);
  openModal('تأجيل حصة المجموعة', formHtml([
    [{ name: 'date', label: 'التاريخ الجديد', type: 'date', required: true, value: dateStr(d) },
     { name: 'time', label: 'الوقت الجديد (بتوقيتك)', type: 'time', required: true, value: timeStr(d) }],
    { name: 'duration_minutes', label: 'المدة', type: 'number', required: true, value: s.duration_minutes || 60, step: 5, min: 5 },
  ], 'تأجيل المجموعة', `<div class="field"><label>السبب</label><div id="gp-rs">${rsReasonChips('_gp', { reason: '' }, '_gpRs')}</div></div>`));
  window._gp = { reason: '' };
  window._gpRs = () => { const el = document.getElementById('gp-rs'); if (el) el.innerHTML = rsReasonChips('_gp', _gp, '_gpRs'); };
  attachHm(document.getElementById('f_duration_minutes'));
  window._formSubmit = () => runSubmit(async () => {
    const start = new Date(`${fv('date')}T${fv('time')}`);
    if (isNaN(start)) return formError('التاريخ أو الوقت غير صحيح');
    const dur = fnum('duration_minutes');
    const conflicts = await groupConflicts(s.tutor_id, rows.map(r => r.student_id), [{ start: start.getTime(), dur }], [key]);
    if (conflicts.length && !confirm(`⚠️ الموعد الجديد فيه تعارض:\n${conflicts.slice(0, 4).join('\n')}\n\nتكمل برضه؟`)) return;
    const oldIso = s.scheduled_at, reason = _gp.reason;
    const row = { scheduled_at: start.toISOString(), duration_minutes: dur, status: 'scheduled', actual_minutes: null };
    if (reason) row.notes = [s.notes, `تأجيل من ${fmtShortDate(oldIso)} ${timeStr(new Date(oldIso))}: ${reason}`].filter(Boolean).join(' | ');
    await q(sb.from('sessions').update(row).eq('group_key', key).in('status', ['scheduled', 'in_progress', 'done']));
    await refreshAll();
    const tu = byId(state.tutors, s.tutor_id), nsIso = row.scheduled_at;
    const blocks = [msgBlock(`للمعلم — ${tu?.name || ''}`, `${greetTutor(tu?.name)}
تم تغيير موعد حصة المجموعة (${s.group_name || ''}${s.subject ? ' — ' + s.subject : ''}):
❌ القديم: ${fmtDate(oldIso, CAIRO_TZ)} الساعة ${fmtTime(oldIso, CAIRO_TZ)}
✅ الجديد: ${fmtDate(nsIso, CAIRO_TZ)} الساعة ${fmtTime(nsIso, CAIRO_TZ)} بتوقيت القاهرة (${durLabel(dur)})
برجاء التأكيد 🙏
${SIGN_T}`, { group: tu?.whatsapp_group, phone: tu?.phone, editTutor: tu?.id })];
    const fams = [...new Map(rows.map(r => sessionView(r).fam).filter(Boolean).map(f => [f.id, f])).values()];
    fams.forEach(f => { const c = COUNTRIES[f.country] || COUNTRIES['مصر'];
      blocks.push(msgBlock(f.name, `السلام عليكم ورحمة الله 🌷
تم تغيير موعد حصة المجموعة${s.subject ? ` (${s.subject})` : ''}:
❌ الموعد القديم: ${fmtDate(oldIso, c.tz)} الساعة ${fmtTime(oldIso, c.tz)}
✅ الموعد الجديد: ${fmtDate(nsIso, c.tz)} الساعة ${fmtTime(nsIso, c.tz)} بتوقيت ${c.tzName}
هنبعت الرابط والتذكير قبل الحصة إن شاء الله.
${SIGN_F}`, { group: f.whatsapp_group, phone: f.whatsapp, country: f.country, editFamily: f.id })); });
    openModal('تم التأجيل ✓ — بلّغ الأطراف', `<div class="list">${blocks.join('')}</div>`);
  });
}

/* ----- تعارض مواعيد للمعلمة أو أي طالب في المجموعة ----- */
async function groupConflicts(tutorId, studentIds, slots, excludeKeys = []) {
  if (!slots.length) return [];
  const starts = slots.map(x => x.start);
  const from = new Date(Math.min(...starts) - 12 * 3600e3).toISOString(), to = new Date(Math.max(...starts) + 12 * 3600e3).toISOString();
  const ors = [`tutor_id.eq.${tutorId}`, ...studentIds.map(id => `student_id.eq.${id}`)].join(',');
  const others = await q(sb.from('sessions').select('*').or(ors).gte('scheduled_at', from).lte('scheduled_at', to)
    .not('status', 'in', '(cancelled_by_student,cancelled_by_tutor,cancelled_by_academy)'));
  const out = [], seen = new Set();
  for (const { start, dur } of slots) for (const o of others) {
    if (o.group_key && excludeKeys.includes(o.group_key)) continue;
    const k = o.group_key || o.id;
    if (seen.has(k)) continue;
    if (start < sEnd(o) && sStart(o) < start + dur * 60e3) {
      seen.add(k);
      const v = sessionView(o);
      out.push(`• ${fmtShortDate(o.scheduled_at)} ${timeStr(new Date(o.scheduled_at))}–${timeStr(new Date(sEnd(o)))}: ${o.group_key ? '👥 ' + (o.group_name || 'مجموعة') : v.st?.name || ''} مع ${v.tu?.name || ''}`);
    }
  }
  return out;
}

/* ----- إنشاء / تعديل مجموعة ----- */
async function openGroupForm(key, prefill = {}) {
  if (!state.students.length || !state.tutors.length) return showToast('لازم تضيف طلاب ومعلم الأول', true);
  const rows = key ? await fetchGroup(key) : [];
  const s = rows.find(r => !isCancelled(r)) || rows[0] || null;
  const when = s ? new Date(s.scheduled_at) : (() => { const d = parseDay(prefill.day || state.day); const n = new Date(); d.setHours(Math.min(n.getHours() + 1, 22), 0, 0, 0); return d; })();
  // الأعضاء: {sid, price, rowId?}
  const members = s ? rows.map(r => ({ sid: r.student_id, price: r.student_price, rowId: r.id, status: r.status }))
    : (prefill.students || []).map(sid => { const st = byId(state.students, sid); return { sid, price: st?.group_price ?? '' }; });
  const fields = [
    { name: 'group_name', label: 'اسم المجموعة', required: true, value: s?.group_name ?? prefill.group_name, placeholder: 'مثال: مجموعة إنجليزي — خامسة ابتدائي' },
    { name: 'tutor_id', label: 'المعلم', type: 'select', searchable: true, required: true, placeholder: 'اختر المعلم…', options: tutorOptions(), value: s?.tutor_id || prefill.tutor_id },
    { name: 'subject', label: 'المادة', value: s?.subject ?? prefill.subject, placeholder: 'مثال: إنجليزي', list: [...new Set([...SUBJECT_LIST, ...state.subjects.map(x => x.subject)])] },
    { name: 'add_student', label: 'الطلاب', type: 'select', searchable: true, placeholder: '+ أضف طالب للمجموعة…', options: studentOptions() },
    [{ name: 'date', label: 'التاريخ', type: 'date', required: true, value: dateStr(when) },
     { name: 'time', label: 'الوقت (بتوقيتك)', type: 'time', required: true, value: timeStr(when) }],
    { name: 'duration_minutes', label: 'المدة', type: 'number', required: true, value: s?.duration_minutes ?? prefill.duration ?? 60, step: 5, min: 5 },
    { name: 'group_rate_egp', label: 'أجر الساعة للمعلم عن المجموعة كلها (EGP)', type: 'number', required: true, value: s?.group_rate_egp,
      hint: 'سعر المجموعة كلها. بيتقسم على عدد الطلاب، ولو طالب غاب بيتخصم نصيبه من الحصة دي (150 ج ÷ 3 = 50 لكل طالب → لو واحد غاب المعلمة تاخد 100).' },
    { name: 'meeting_link', label: 'رابط الحصة', value: s?.meeting_link, placeholder: 'meet.google.com/…' },
    { name: 'notes', label: 'ملاحظات', type: 'textarea', value: s?.notes },
  ];
  if (!s) fields.push({ name: 'repeat', label: 'تكرار أسبوعي', type: 'select', value: '1',
    options: [1, 2, 4, 8, 12, 16].map(n => ({ v: n, l: n === 1 ? 'بدون تكرار (حصة واحدة)' : `نفس الموعد لمدة ${n} أسابيع` })) });
  let futureCount = 0;
  if (s?.group_series) try {
    const fut = await q(sb.from('sessions').select('group_key').eq('group_series', s.group_series).eq('status', 'scheduled').gt('scheduled_at', s.scheduled_at));
    futureCount = new Set(fut.map(r => r.group_key)).size;
  } catch (e) {}
  const extra = futureCount ? `<label class="radio mb"><input type="checkbox" id="f_apply_future" checked> طبّق التعديل كمان على حصص المجموعة الجاية (${futureCount})</label>` : '';
  openModal(s ? '✏️ تعديل المجموعة' : '👥 حصة مجموعة جديدة', formHtml(fields, s ? 'حفظ التعديل' : 'إضافة المجموعة', extra));
  const $ = n => document.getElementById('f_' + n);
  document.getElementById('wrap_add_student').insertAdjacentHTML('beforeend', '<div id="grp-members" class="gm-list mt"></div>');
  document.getElementById('wrap_duration_minutes').insertAdjacentHTML('beforeend',
    `<div class="chips" id="dur-chips" style="margin:6px 0 0">${DUR_CHOICES.map(m => `<button type="button" class="chip" data-m="${m}" onclick="_setDur(${m})">${durLabel(m)}</button>`).join('')}</div>`);
  document.getElementById('wrap_group_rate_egp').insertAdjacentHTML('afterend', '<div id="sess-total" class="card item" style="background:var(--bg);margin-bottom:12px"></div>');
  const durIn = $('duration_minutes');
  let hmD = null;
  const totals = () => {
    hmD && hmD.sync();
    const m = Number(durIn.value) || 60, rate = Number($('group_rate_egp').value) || 0;
    document.querySelectorAll('#dur-chips .chip').forEach(x => x.classList.toggle('active', Number(x.dataset.m) === m));
    const rev = members.reduce((a, x) => { const f = byId(state.families, byId(state.students, x.sid)?.family_id); return a + toEGP(Number(x.price || 0) * m / 60, f?.currency); }, 0);
    const tut = rate * m / 60;
    document.getElementById('sess-total').innerHTML = `<div class="meta" style="margin:0">
      <span>الحصة (${durLabel(m)}) لو الكل حضر:</span><span>الأسر <b>≈ ${fmt(rev)} EGP</b></span>
      <span>المعلم <b>${money(tut, 'EGP')}</b></span><span class="owner-only">الهامش <b class="${rev - tut >= 0 ? 'pos' : 'neg'}">${fmt(rev - tut)} EGP</b></span></div>
      ${members.length ? `<div class="sub small mt">نصيب كل طالب من أجر المعلم: ${fmt(tut / members.length, 2)} ج — لو غاب بيتخصم من الحصة دي بس.</div>` : ''}
      ${s && members.length < rows.length ? `<div class="warn-txt small mt">⚠️ شلت طالب من المجموعة — اتفق مع المعلمة: سعر المجموعة هيفضل ${fmt(rate)} ج ولا هيتغير؟ عدّله فوق لو اتغير.</div>` : ''}`;
  };
  const renderMembers = () => {
    document.getElementById('grp-members').innerHTML = members.length ? members.map((x, i) => {
      const st = byId(state.students, x.sid), f = st ? byId(state.families, st.family_id) : null;
      return `<div class="gm-row gm-edit"><span><b>${esc(st?.name || '')}</b> <span class="sub small">${esc(f?.name || '')} · ${esc(st?.grade_level || '')}</span></span>
        <span class="gm-price"><input class="input" type="number" min="0" step="0.5" inputmode="decimal" value="${esc(x.price ?? '')}" placeholder="سعر الساعة" oninput="_gm[${i}].price=this.value; _gmTot()"><span class="sub small">${f?.currency || ''}/س</span></span>
        <button type="button" class="btn btn-ghost icon" title="شيله من المجموعة" onclick="_gmDel(${i})">✕</button></div>`;
    }).join('') : '<div class="sub small">لسه مفيش طلاب — اختار من القائمة فوق.</div>';
    totals();
  };
  window._gm = members; window._gmTot = totals;
  window._gmDel = i => { members.splice(i, 1); renderMembers(); };
  window._setDur = m => { durIn.value = m; totals(); };
  hmD = attachHm(durIn, totals);
  $('add_student').addEventListener('change', () => {
    const sid = $('add_student').value; if (!sid) return;
    if (!members.some(x => x.sid === sid)) {
      const st = byId(state.students, sid);
      members.push({ sid, price: st?.group_price ?? '' });
    } else showToast('الطالب ده موجود في المجموعة بالفعل');
    $('add_student').value = '';
    renderMembers();
  });
  $('tutor_id').addEventListener('change', () => { if (!$('subject').value) { const t = state.subjects.filter(x => x.tutor_id === $('tutor_id').value); if (t.length === 1) $('subject').value = t[0].subject; } });
  ['input', 'change'].forEach(ev => [durIn, $('group_rate_egp')].forEach(el => el.addEventListener(ev, totals)));
  renderMembers();

  window._formSubmit = () => runSubmit(async () => {
    if (members.length < 2) return formError('المجموعة لازم يكون فيها طالبين على الأقل');
    const noPrice = members.filter(x => x.price === '' || x.price == null || isNaN(Number(x.price)));
    if (noPrice.length) return formError(`اكتب سعر الساعة لـ: ${noPrice.map(x => byId(state.students, x.sid)?.name).join('، ')}`);
    const start = new Date(`${fv('date')}T${fv('time')}`);
    if (isNaN(start)) return formError('التاريخ أو الوقت غير صحيح');
    const dur = fnum('duration_minutes');
    if (!(dur >= 5 && dur <= 720)) return formError('المدة لازم تكون بين 5 دقايق و12 ساعة');
    const rate = fnum('group_rate_egp');
    if (rate == null || rate < 0) return formError('اكتب أجر الساعة للمعلم عن المجموعة');
    const common = { kind: 'group', group_name: fv('group_name'), tutor_id: fv('tutor_id'), subject: fv('subject') || null, duration_minutes: dur,
      meeting_link: fv('meeting_link') || null, notes: fv('notes') || null, group_rate_egp: rate };
    const memberRow = x => { const st = byId(state.students, x.sid), f = byId(state.families, st.family_id);
      return { student_id: x.sid, student_price: Number(x.price), student_currency: f.currency, tutor_cost_egp: Math.round(rate / members.length * 100) / 100 }; };
    const sids = members.map(x => x.sid);

    if (!s) {
      const n = Number(fv('repeat') || 1), series = uuid();
      const slots = Array.from({ length: n }, (_, i) => ({ start: start.getTime() + i * 7 * 864e5, dur }));
      const conflicts = await groupConflicts(common.tutor_id, sids, slots);
      if (conflicts.length && !confirm(`⚠️ فيه تعارض في المواعيد (المعلم أو أحد الطلاب):\n${conflicts.slice(0, 5).join('\n')}${conflicts.length > 5 ? `\n… و${conflicts.length - 5} كمان` : ''}\n\nتكمل الحفظ برضه؟`)) return;
      const ins = [];
      slots.forEach(sl => { const gk = uuid(); members.forEach(x => ins.push({ ...common, ...memberRow(x), group_key: gk, group_series: series, scheduled_at: new Date(sl.start).toISOString() })); });
      await q(sb.from('sessions').insert(ins));
      const newPrices = members.filter(x => byId(state.students, x.sid)?.group_price == null);
      for (const x of newPrices) await sb.from('students').update({ group_price: Number(x.price) }).eq('id', x.sid);
      showToast(n > 1 ? `تمت إضافة ${n} حصص للمجموعة ✓` : 'تمت إضافة حصة المجموعة ✓');
      state.day = fv('date');
      closeModal(); await refreshAll(); return;
    }

    // تعديل: الحصة دي (+ الجاية لو متعلّم)
    const delta = start.getTime() - new Date(s.scheduled_at).getTime();
    const applyFuture = document.getElementById('f_apply_future')?.checked;
    let targets = [{ key, rows, at: start.getTime() }];
    if (applyFuture) {
      const fut = await q(sb.from('sessions').select('*').eq('group_series', s.group_series).gt('scheduled_at', s.scheduled_at));
      const byKey = {}; fut.forEach(r => (byKey[r.group_key] ||= []).push(r));
      Object.entries(byKey).filter(([, rs]) => rs.some(r => r.status === 'scheduled')).forEach(([k, rs]) => targets.push({ key: k, rows: rs, at: new Date(rs[0].scheduled_at).getTime() + delta }));
    }
    const conflicts = await groupConflicts(common.tutor_id, sids, targets.map(t => ({ start: t.at, dur })), targets.map(t => t.key));
    if (conflicts.length && !confirm(`⚠️ فيه تعارض في المواعيد:\n${conflicts.slice(0, 5).join('\n')}\n\nتكمل الحفظ برضه؟`)) return;
    let skipped = 0;
    for (const t of targets) {
      await q(sb.from('sessions').update({ ...common, scheduled_at: new Date(t.at).toISOString() }).eq('group_key', t.key));
      for (const x of members) {
        const ex = t.rows.find(r => r.student_id === x.sid);
        if (ex) { if (Number(ex.student_price) !== Number(x.price)) await q(sb.from('sessions').update({ student_price: Number(x.price) }).eq('id', ex.id)); }
        else await q(sb.from('sessions').insert({ ...common, ...memberRow(x), group_key: t.key, group_series: s.group_series, scheduled_at: new Date(t.at).toISOString() }));
      }
      const gone = t.rows.filter(r => !sids.includes(r.student_id));
      const del = gone.filter(r => r.status === 'scheduled'); skipped += gone.length - del.length;
      if (del.length) await q(sb.from('sessions').delete().in('id', del.map(r => r.id)));
    }
    closeModal();
    showToast(`تم حفظ التعديل ✓${targets.length > 1 ? ` (${targets.length} حصص)` : ''}${skipped ? ` — ${skipped} طالب ماتشالش لأن حصته متسجلة` : ''}`);
    await refreshAll();
  });
}

/* ============================================================
   جدول أي طالب / أسرة / معلم — عرض + رسالة جاهزة للنسخ والإرسال
   ============================================================ */
const SCHED_RANGES = { week: 'الأسبوع ده', next: 'الأسبوع الجاي', d14: 'أسبوعين جايين', month: 'باقي الشهر' };
function schedRange(k) {
  const today = parseDay(todayStr()), ws = weekStart(todayStr());
  if (k === 'next') return { from: new Date(ws.getTime() + 7 * 864e5), to: new Date(ws.getTime() + 14 * 864e5) };
  if (k === 'd14') return { from: today, to: new Date(today.getTime() + 14 * 864e5) };
  if (k === 'month') return { from: today, to: new Date(today.getFullYear(), today.getMonth() + 1, 1) };
  return { from: today, to: new Date(ws.getTime() + 7 * 864e5) };
}
function schedSubject(kind, id) {
  if (kind === 'tutor') { const t = byId(state.tutors, id); return { name: t?.name || '', tz: 'مصر', group: t?.whatsapp_group, phone: t?.phone, edit: { editTutor: id } }; }
  if (kind === 'family') { const f = byId(state.families, id); return { name: f?.name || '', tz: f?.country || 'مصر', group: f?.whatsapp_group, phone: f?.whatsapp, country: f?.country, edit: { editFamily: id } }; }
  const st = byId(state.students, id), f = st ? byId(state.families, st.family_id) : null;
  return { name: st?.name || '', tz: f?.country || 'مصر', group: f?.whatsapp_group, phone: f?.whatsapp, country: f?.country, edit: { editFamily: f?.id } };
}
function scheduleText(sc, rows) {
  const c = COUNTRIES[sc.tz] || COUNTRIES['مصر'];
  const subj = schedSubject(sc.kind, sc.id);
  const list = sc.kind === 'student' ? rows : occurrences(rows);
  const byDay = {};
  list.forEach(s => { const k = new Intl.DateTimeFormat('en-CA', { timeZone: c.tz }).format(new Date(s.scheduled_at)); (byDay[k] ||= []).push(s); });
  const line = s => {
    const st = byId(state.students, s.student_id), tu = byId(state.tutors, s.tutor_id);
    const t = `${fmtTime(s.scheduled_at, c.tz)} – ${fmtTime(new Date(sStart(s) + (s.duration_minutes || 60) * 60e3).toISOString(), c.tz)}`;
    let what;
    if (sc.kind === 'tutor') what = s.group_key ? `👥 ${s.group_name || 'مجموعة'}: ${groupNames(s._members)}` : `${st?.name || ''}${st?.grade_level ? ` (${st.grade_level})` : ''}`;
    else what = `${sc.kind === 'family' ? (s._members ? s._members.map(m => byId(state.students, m.student_id)?.name).filter(Boolean).join(' و') : st?.name || '') + ': ' : ''}${s.subject || 'حصة'}${s.group_key ? ' 👥 مجموعة' : ''}`;
    const subjPart = sc.kind === 'tutor' && s.subject ? ` — ${s.subject}` : '';
    const kindPart = s.kind === 'revision' || s.kind === 'trial' ? ` [${kindWord(s)}]` : '';
    const tutPart = sc.kind !== 'tutor' && sc.names && tu ? ` — ${tu.name}` : '';
    const link = sc.links && s.meeting_link ? `\n   🔗 ${linkHref(s.meeting_link)}` : '';
    return `• ${t}: ${what}${subjPart}${kindPart}${tutPart} (${durLabel(s.duration_minutes || 60)})${link}`;
  };
  const body = Object.keys(byDay).sort().map(k => `*${fmtDate(byDay[k][0].scheduled_at, c.tz)}*\n${byDay[k].map(line).join('\n')}`).join('\n\n');
  const mins = list.reduce((a, s) => a + (s.duration_minutes || 60), 0);
  const greet = sc.kind === 'tutor' ? greetTutor(subj.name) : 'السلام عليكم ورحمة الله 🌷';
  const title = sc.kind === 'tutor' ? 'جدول حصصك' : `جدول حصص ${sc.kind === 'family' ? 'الأسرة' : subj.name}`;
  return `${greet}
📅 ${title} — ${SCHED_RANGES[sc.range]} (بتوقيت ${c.tzName}):

${body || '— لا توجد حصص محجوزة في الفترة دي —'}
${list.length ? `\nالإجمالي: ${list.length} ${list.length > 2 && list.length < 11 ? 'حصص' : 'حصة'} · ${durLabel(mins)}\n` : ''}
لأي تعديل في المواعيد تواصلوا معنا هنا.
${sc.kind === 'tutor' ? SIGN_T : SIGN_F}`;
}
async function shareText(key) {
  const text = window._msgs?.[key]; if (!text) return;
  if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  copyText(text, 'تم نسخ الجدول ✓');
}
async function openSchedule(kind, id, range = 'week') {
  const sc = window._sc && window._sc.kind === kind && window._sc.id === id ? { ...window._sc, range } : { kind, id, range, tz: schedSubject(kind, id).tz, names: false, links: false };
  window._sc = sc;
  const r = schedRange(range);
  let qq = sb.from('sessions').select('*').gte('scheduled_at', r.from.toISOString()).lt('scheduled_at', r.to.toISOString())
    .not('status', 'in', '(cancelled_by_student,cancelled_by_tutor,cancelled_by_academy)').order('scheduled_at');
  if (kind === 'tutor') qq = qq.eq('tutor_id', id);
  else if (kind === 'family') { const ids = state.students.filter(s => s.family_id === id).map(s => s.id); if (!ids.length) return showToast('الأسرة مفيهاش طلاب', true); qq = qq.in('student_id', ids); }
  else qq = qq.eq('student_id', id);
  let rows;
  try { qq = qq.order('id'); rows = await fetchAll(() => qq); } catch (e) { return showToast(dbError(e), true); }
  window._scRows = rows;
  const subj = schedSubject(kind, id);
  const render = () => {
    const text = scheduleText(sc, rows);
    const key = 'sc' + Math.random().toString(36).slice(2, 8); (window._msgs ||= {})[key] = text;
    const chip = (on, label, fn) => `<button class="chip ${on ? 'active' : ''}" onclick="${fn}">${label}</button>`;
    document.getElementById('modal-body').innerHTML = `
      <div class="chips" style="margin-bottom:6px">${Object.entries(SCHED_RANGES).map(([k, l]) => chip(sc.range === k, l, `openSchedule(${jsq(kind)}, ${jsq(id)}, '${k}')`)).join('')}</div>
      <div class="chips" style="margin-bottom:6px"><span class="sub small" style="align-self:center">التوقيت:</span>
        ${Object.entries(COUNTRIES).map(([k, c]) => chip(sc.tz === k, `${c.flag} ${c.tzName}`, `_sc.tz=${jsq(k)}; _scRender()`)).join('')}</div>
      <div class="chips" style="margin-bottom:8px">
        ${kind !== 'tutor' ? chip(sc.names, '🧑‍🏫 أسماء المعلمين', `_sc.names=!_sc.names; _scRender()`) : ''}
        ${chip(sc.links, '🔗 روابط الحصص', `_sc.links=!_sc.links; _scRender()`)}</div>
      <div class="msg-preview">${esc(text)}</div>
      <div class="modal-foot" style="flex-wrap:wrap;position:static;padding:8px 0 0">
        <button class="btn btn-brand sm" onclick="copyText(window._msgs[${jsq(key)}],'تم نسخ الجدول ✓')">📋 نسخ</button>
        <button class="btn btn-ghost sm" onclick="shareText(${jsq(key)})">📤 مشاركة / إرسال لأي حد</button>
      </div>
      ${msgActionsHtml(text, { group: subj.group, phone: subj.phone, country: subj.country, ...subj.edit })}
      <p class="sub small mt">${kind === 'tutor' ? 'الجدول فيه أسماء الطلاب بس — من غير أسماء أو أرقام الأسر.' : 'الجدول من غير أرقام المعلمين. أسماء المعلمين مخفية إلا لو فعّلتها.'} الحصص الملغاة مش ظاهرة.</p>`;
  };
  window._scRender = render;
  openModal(`📋 جدول ${subj.name}`, '');
  render();
}

/* ============================================================
   تغيير معاد / معلمة: الحصة دي بس، مؤقت لعدد حصص، أو دايم
   ============================================================ */
// مكوّنات التاريخ والوقت بتوقيت بلد معيّن
function tzParts(iso, tz) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'short' })
    .formatToParts(new Date(iso)).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour === '24' ? '00' : p.hour}:${p.minute}`, wd: p.weekday };
}
// تاريخ + ساعة بتوقيت بلد ← ISO
function zoned(dateS, timeS, tz) {
  const [y, m, d] = dateS.split('-').map(Number), [hh, mm] = timeS.split(':').map(Number);
  let t = Date.UTC(y, m - 1, d, hh, mm);
  for (let i = 0; i < 2; i++) { const p = tzParts(new Date(t).toISOString(), tz); const [py, pm, pd] = p.date.split('-').map(Number); const [ph, pmi] = p.time.split(':').map(Number);
    t -= Date.UTC(py, pm - 1, pd, ph, pmi) - Date.UTC(y, m - 1, d, hh, mm); }
  return new Date(t).toISOString();
}
const addDays = (dateS, n) => { const d = new Date(dateS + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5);
const famTz = s => (COUNTRIES[sessionView(s).fam?.country] || COUNTRIES['مصر']).tz;
// الحصص الجاية في نفس الموعد الثابت (نفس الطالب والمعلمة والمادة واليوم والساعة بتوقيت الأسرة)
async function slotSeries(s) {
  const tz = famTz(s), p0 = tzParts(s.scheduled_at, tz);
  const rows = await q(sb.from('sessions').select('*').eq('student_id', s.student_id).eq('tutor_id', s.original_tutor_id || s.tutor_id).eq('status', 'scheduled')
    .gt('scheduled_at', s.scheduled_at).order('scheduled_at').limit(60));
  return rows.filter(r => !r.group_key && norm(r.subject) === norm(s.subject) && (() => { const p = tzParts(r.scheduled_at, tz); return p.wd === p0.wd && p.time === p0.time; })());
}
// أسعار مؤقتة: حصة أولى اتسجلت بسعر المعلمة المعتاد لأن السعر المتفق عليه لسه مش معروف
// (student_subjects.rate_confirmed=false + sessions.rate_tentative) — بتفضل ظاهرة لحد ما حد يأكدها
const pendingRates = () => (state.plans || []).filter(p => p.rate_confirmed === false && p.tutor_id);
const pendingPrices = () => (state.students || []).filter(s => s.price_tentative);
function openPendingRates() {
  const ps = pendingRates(), sp = pendingPrices();
  if (!ps.length && !sp.length) { closeModal(); showToast('كل الأسعار مؤكدة ✓'); return; }
  const famHtml = sp.length ? `<h4 class="mt">سعر الأسرة (للطالب)</h4><div class="list">${sp.map(st => { const fam = byId(state.families, st.family_id);
      return `<div class="card item"><div class="item-title">${esc(st.name)}</div><div class="sub small">${esc(fam?.name || '')} · مؤقتاً <b>${st.default_price != null ? fmt(st.default_price) + ' ' + esc(fam?.currency || '') + '/ساعة' : '—'}</b></div>
        <div class="mt" style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><input type="number" inputmode="decimal" min="1" id="pp-${st.id}" value="${st.default_price ?? ''}" style="width:110px"> <span class="sub small">${esc(fam?.currency || '')}/ساعة</span>
          <button class="btn btn-brand sm" onclick="confirmPendingPrice('${st.id}')">✅ ده السعر المؤكد</button></div></div>`; }).join('')}</div>` : '';
  openModal('💰 أسعار لسه مش مؤكدة', `<p class="sub small">الأسعار دي اتسجلت <b>مؤقتاً</b> عشان الشغل ما يقفش. أول ما تعرف السعر المتفق عليه اكتبه هنا — هيتعدّل لوحده في كل الحصص اللي اتسجلت بالسعر المؤقت.</p>${famHtml}
    ${ps.length ? '<h4 class="mt">أجر المعلمة</h4>' : ''}<div class="list">${ps.map(p => { const st = byId(state.students, p.student_id), tu = byId(state.tutors, p.tutor_id), fam = st && byId(state.families, st.family_id);
      return `<div class="card item"><div class="item-title">${esc(st?.name || '')} مع ${esc(tu?.name || '')}</div>
        <div class="sub small">${esc(p.subject || '')}${fam ? ' · ' + esc(fam.name) : ''} · مؤقتاً <b>${p.tutor_rate_egp != null ? fmt(p.tutor_rate_egp) + ' ج/ساعة' : '—'}</b></div>
        <div class="mt" style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><input type="number" inputmode="numeric" min="1" id="pr-${p.id}" value="${p.tutor_rate_egp ?? ''}" style="width:110px"> <span class="sub small">ج/ساعة</span>
          <button class="btn btn-brand sm" onclick="confirmPendingRate('${p.id}')">✅ ده السعر المؤكد</button></div></div>`; }).join('')}</div>`);
}
async function confirmPendingPrice(studentId) {
  const v = Number(document.getElementById('pp-' + studentId)?.value);
  if (!(v > 0)) { showToast('اكتب السعر الأول', true); return; }
  const { data, error } = await sb.rpc('confirm_student_price', { p_student: studentId, p_price: v });
  if (error) { showToast('ما اتحفظش: ' + error.message, true); return; }
  showToast(`اتأكد سعر ${byId(state.students, studentId)?.name || ''} ${fmt(v)}${data ? ' — واتعدّلت ' + data + ' حصة' : ''} ✓`);
  await refreshAll(); openPendingRates();
}
async function confirmPendingRate(planId) {
  const p = (state.plans || []).find(x => x.id === planId); const v = Number(document.getElementById('pr-' + planId)?.value);
  if (!p || !(v > 0)) { showToast('اكتب السعر الأول', true); return; }
  const { data, error } = await sb.rpc('confirm_pair_rate', { p_student: p.student_id, p_tutor: p.tutor_id, p_rate: v });
  if (error) { showToast('ما اتحفظش: ' + error.message, true); return; }
  showToast(`اتأكد السعر ${fmt(v)} ج/ساعة${data ? ' — واتعدّلت ' + data + ' حصة' : ''} ✓`);
  await refreshAll(); openPendingRates();
}
// الأجر بيتحدد لكل طالب (student_subjects.tutor_rate_egp)، وأجر المعلم العام مجرد احتياطي.
// المعلم "ناقصه أجر" بس لو عنده طالب مفيش له أجر متفق عليه ولا أجر عام يغطيه.
function tutorMissingRates(t) {
  return state.plans.filter(p => p.tutor_id === t.id && tutorRateFor(t.id, p.student_id) == null);
}
const tutorRateLabel = t => t.default_rate_egp != null ? `${fmt(t.default_rate_egp)} ج/ساعة` : 'أجر حسب الطالب';
function tutorRateFor(tutorId, studentId) {
  const pl = state.plans.find(p => p.student_id === studentId && p.tutor_id === tutorId && p.tutor_rate_egp != null);
  return pl ? pl.tutor_rate_egp : byId(state.tutors, tutorId)?.default_rate_egp ?? null;
}
const SCOPE_L = { once: 'الحصة دي بس', temp: 'مؤقت', permanent: 'دايم (كل الجاي)' };

async function openReschedule(id, preset = {}) {
  const s = findSession(id) || preset.session; if (!s) return;
  if (s.group_key) return openGroupPostpone(s.group_key);
  const { st, fam, tu } = sessionView(s);
  let series = [];
  try { series = await slotSeries(s); } catch (e) {}
  const tz = famTz(s), c = COUNTRIES[fam?.country] || COUNTRIES['مصر'];
  const prop = preset.proposed_at ? new Date(preset.proposed_at) : (() => { const d = new Date(s.scheduled_at); d.setDate(d.getDate() + 1); return d; })();
  const R = { scope: preset.scope || 'once', n: 1, what: preset.what || 'time', date: dateStr(prop), time: timeStr(prop), dur: s.duration_minutes || 60, tutor: s.tutor_id, reason: preset.reason || '' };
  window._rs = R;
  const render = () => {
    const nAff = R.scope === 'once' ? 0 : R.scope === 'temp' ? Math.min(R.n, series.length) : series.length;
    const tutorChanged = R.tutor !== s.tutor_id;
    document.getElementById('modal-body').innerHTML = `
      <div class="sub small mb">${esc(st?.name || '')} · ${esc(s.subject || '')} · ${esc(tu?.name || '')} · ${fmtDate(s.scheduled_at)} ${timeStr(new Date(s.scheduled_at))}${tz !== CAIRO_TZ ? ` <span class="sub">(${c.flag} ${fmtTime(s.scheduled_at, tz)})</span>` : ''}</div>
      <div class="field"><label>إيه اللي هيتغير؟</label><div class="seg-wrap">
        ${[['time', '🕒 المعاد'], ['tutor', '🧑‍🏫 المعلمة (بديلة)'], ['both', 'الاتنين']].map(([k, l]) => `<button type="button" class="chip ${R.what === k ? 'active' : ''}" onclick="_rs.what='${k}'; ${k === 'time' ? `_rs.tutor=${jsq(s.tutor_id)};` : ''} _rsRender()">${l}</button>`).join('')}</div></div>
      ${R.what !== 'tutor' ? `<div class="field-row"><div class="field"><label>المعاد الجديد</label><input type="date" class="input" value="${R.date}" onchange="_rs.date=this.value; _rsRender()"></div>
        <div class="field"><label>الساعة (بتوقيتك)</label><input type="time" class="input" value="${R.time}" onchange="_rs.time=this.value; _rsRender()"></div></div>
        <div class="field"><label>المدة</label><div class="chips" style="margin:0">${[30, 45, 60, 90, 120, 150, 180, 240].map(m => `<button type="button" class="chip ${R.dur === m ? 'active' : ''}" onclick="_rs.dur=${m}; _rsRender()">${durLabel(m)}</button>`).join('')}</div></div>
        ${hmHtml('rs_hm', R.dur)}
        ${tz !== CAIRO_TZ ? `<div class="sub small mb">= ${c.flag} ${fmtTime(new Date(`${R.date}T${R.time}`).toISOString(), tz)} بتوقيت ${c.tzName}</div>` : ''}` : ''}
      ${R.what !== 'time' ? `<div class="field"><label>المعلمة البديلة</label><select class="input" onchange="_rs.tutor=this.value; _rsRender()">${state.tutors.map(t => `<option value="${esc(t.id)}" ${t.id === R.tutor ? 'selected' : ''}>${esc(tutLabel(t))}${t.id === s.tutor_id ? ' (الحالية)' : ''}</option>`).join('')}</select>
        ${tutorChanged ? `<div class="hint">أجرها: ${fmt(tutorRateFor(R.tutor, s.student_id) ?? 0)} ج/ساعة — الحصة بتتحسب للي ادّتها فعلاً.</div>` : ''}</div>` : ''}
      <div class="field"><label>التغيير ده لحد إمتى؟</label>
        <label class="radio"><input type="radio" name="rs-sc" ${R.scope === 'once' ? 'checked' : ''} onchange="_rs.scope='once'; _rsRender()"> الحصة دي بس</label>
        ${series.length ? `<label class="radio"><input type="radio" name="rs-sc" ${R.scope === 'temp' ? 'checked' : ''} onchange="_rs.scope='temp'; _rsRender()"> مؤقت: الحصة دي و
          <select class="input inline" onchange="_rs.n=Number(this.value); _rs.scope='temp'; _rsRender()">${Array.from({ length: Math.min(series.length, 8) }, (_, i) => i + 1).map(n => `<option ${R.n === n ? 'selected' : ''} value="${n}">${n}</option>`).join('')}</select>
          ${R.n === 1 ? 'حصة' : 'حصص'} بعدها — وبعدين ترجع لمعادها الأصلي</label>
        <label class="radio"><input type="radio" name="rs-sc" ${R.scope === 'permanent' ? 'checked' : ''} onchange="_rs.scope='permanent'; _rsRender()"> دايم: كل الحصص الجاية في الموعد ده (${series.length})</label>`
        : '<div class="sub small">مفيش حصص جاية في نفس الموعد الثابت — هيتغير الحصة دي بس.</div>'}
        ${nAff ? `<div class="sub small mt">هيتغير كمان: ${series.slice(0, nAff).slice(0, 6).map(r => fmtShortDate(r.scheduled_at)).join('، ')}${nAff > 6 ? ` و${nAff - 6} كمان` : ''}</div>` : ''}
        ${R.scope === 'permanent' && tutorChanged ? `<div class="sub small mt">✓ والمعلمة الجديدة هتتسجل في خطة ${esc(st?.name || '')} لمادة ${esc(s.subject || '')}.</div>` : ''}
      </div>
      <div class="field"><label>السبب</label>${rsReasonChips('_rs', R, '_rsRender')}</div>
      <div id="form-error" class="err hidden"></div>
      <div class="modal-foot"><button class="btn btn-brand" id="form-submit" onclick="_rsSave()">تأكيد التغيير${nAff ? ` (${nAff + 1} حصص)` : ''}</button><button class="btn btn-ghost" onclick="closeModal()">رجوع</button></div>`;
  };
  window._rsRender = () => { render(); hmWire('rs_hm', v => { R.dur = v; }); };
  openModal(preset.title || 'تغيير معاد / معلمة الحصة', ''); window._rsRender();
  window._rsSave = () => runSubmit(async () => {
    const changeTime = R.what !== 'tutor', changeTutor = R.what !== 'time' && R.tutor !== s.tutor_id;
    if (!changeTime && !changeTutor) return formError('اختار المعلمة البديلة');
    if (changeTime && !(R.dur >= 5 && R.dur <= 720)) return formError('المدة لازم تكون بين 5 دقايق و12 ساعة');
    const newStart = changeTime ? new Date(`${R.date}T${R.time}`) : new Date(s.scheduled_at);
    if (isNaN(newStart)) return formError('التاريخ أو الوقت غير صحيح');
    const affected = R.scope === 'once' ? [] : R.scope === 'temp' ? series.slice(0, R.n) : series;
    // المعاد الجديد لكل حصة بتوقيت الأسرة: نفس الفرق في الأيام ونفس الساعة الجديدة
    const p0 = tzParts(s.scheduled_at, tz), pn = tzParts(newStart.toISOString(), tz), shift = dayDiff(p0.date, pn.date);
    const kind = changeTutor && !changeTime && R.scope !== 'permanent' ? 'substitute' : R.scope === 'once' ? 'once' : R.scope;
    const rate = changeTutor ? tutorRateFor(R.tutor, s.student_id) : null;
    const plan = [s, ...affected].map(r => ({ r, at: changeTime ? (r.id === s.id ? newStart.toISOString() : zoned(addDays(tzParts(r.scheduled_at, tz).date, shift), pn.time, tz)) : r.scheduled_at }));
    const conflicts = changeTime || changeTutor ? await findConflicts(plan.map(x => ({ ...x.r, scheduled_at: x.at, duration_minutes: changeTime ? R.dur : x.r.duration_minutes, tutor_id: changeTutor ? R.tutor : x.r.tutor_id })), null) : [];
    const real = conflicts.filter(({ o }) => !plan.some(x => x.r.id === o.id));
    if (real.length && !confirm(`⚠️ فيه تعارض:\n${real.slice(0, 4).map(({ o }) => { const v = sessionView(o); return `• ${fmtShortDate(o.scheduled_at)} ${timeStr(new Date(o.scheduled_at))}: ${v.st?.name || ''} مع ${v.tu?.name || ''}`; }).join('\n')}\n\nتكمل برضه؟`)) return;
    const note = `${kind === 'substitute' ? 'معلمة بديلة' : kind === 'temp' ? `تغيير مؤقت (${plan.length} حصص)` : kind === 'permanent' ? 'تغيير دايم' : 'تغيير معاد'} من ${fmtShortDate(s.scheduled_at)} ${timeStr(new Date(s.scheduled_at))}${R.reason ? ': ' + R.reason : ''}`;
    for (const { r, at } of plan) {
      const patch = { reschedule_kind: kind, notes: [r.notes, note].filter(Boolean).join(' | ') };
      if (changeTime) Object.assign(patch, { scheduled_at: at, duration_minutes: R.dur, status: 'scheduled', actual_minutes: null });
      if (changeTutor) Object.assign(patch, { tutor_id: R.tutor, original_tutor_id: r.original_tutor_id || r.tutor_id, ...(rate != null ? { tutor_cost_egp: rate } : {}),
        meeting_link: state.plans.find(p => p.student_id === s.student_id && p.tutor_id === R.tutor)?.meeting_link || r.meeting_link });
      await q(sb.from('sessions').update(patch).eq('id', r.id));
    }
    if (R.scope === 'permanent' && changeTutor) {
      const pl = plansOf(s.student_id).find(p => norm(p.subject) === norm(s.subject));
      if (pl) await q(sb.from('student_subjects').update({ tutor_id: R.tutor, tutor_rate_egp: rate }).eq('id', pl.id));
    }
    if (preset.onDone) await preset.onDone();
    await refreshAll();
    rescheduleNotices(s, plan, { kind, changeTime, changeTutor, newTutor: R.tutor, dur: R.dur, series, scope: R.scope });
  });
}
function rescheduleNotices(s, plan, o) {
  const { st, fam, tu } = sessionView(s);
  const c = COUNTRIES[fam?.country] || COUNTRIES['مصر'];
  const nt = byId(state.tutors, o.newTutor);
  const dl = (iso, tz) => `${fmtDate(iso, tz)} الساعة ${fmtTime(iso, tz)}`;
  const lines = tz => plan.slice(0, 8).map(x => `• ${o.changeTime ? `${dl(x.r.scheduled_at, tz)} ← ${dl(x.at, tz)}` : dl(x.at, tz)}`).join('\n') + (plan.length > 8 ? `\n… و${plan.length - 8} حصص كمان` : '');
  const back = o.kind === 'temp' && o.series.length > plan.length - 1 ? o.series[plan.length - 1] : null;
  const subj = `${st?.name || ''}${s.subject ? ` (${s.subject})` : ''}`;
  const famText = `السلام عليكم ورحمة الله 🌷
${!o.changeTime ? `بخصوص حصص ${subj}${o.kind === 'permanent' ? ' — من الحصة الجاية:' : ' في المواعيد دي:'}` : o.kind === 'permanent' ? `تم تغيير الموعد الثابت لحصة ${subj} — من الحصة الجاية:` : o.kind === 'temp' ? `تغيير مؤقت في مواعيد حصة ${subj}:` : `تم تغيير موعد حصة ${subj}:`}
${o.kind === 'permanent' && o.changeTime ? `✅ الموعد الجديد: كل ${new Date(plan[0].at).toLocaleDateString('ar-EG-u-nu-latn', { weekday: 'long', timeZone: c.tz })} الساعة ${fmtTime(plan[0].at, c.tz)} بتوقيت ${c.tzName}` : o.kind === 'permanent' ? 'المواعيد زي ما هي بدون تغيير.' : lines(c.tz)}${back ? `\nوبعدها الحصص بترجع لموعدها المعتاد بداية من ${dl(back.scheduled_at, c.tz)}.` : ''}${o.changeTutor ? `\n\n${o.kind === 'permanent' ? `وهتكون الحصص مع ${tg(nt, 'معلمة جديدة', 'معلم جديد')} إن شاء الله.` : `الحصص دي هتكون مع ${tg(nt, 'معلمة بديلة', 'معلم بديل')} لظرف عند ${tg(tu, 'المعلمة', 'المعلم')}، وبعدها ${tg(tu, 'ترجع المعلمة المعتادة', 'يرجع المعلم المعتاد')} إن شاء الله.`}` : ''}
هنبعت الرابط والتذكير قبل كل حصة إن شاء الله 🙏
${SIGN_F}`;
  const blocks = [msgBlock(`رسالة ${fam?.name || 'الأسرة'}`, famText, { group: fam?.whatsapp_group, phone: fam?.whatsapp, country: fam?.country, editFamily: fam?.id })];
  const tutorMsg = (t, intro) => `${greetTutor(t?.name)}
${intro}
${lines(CAIRO_TZ)}${back && t?.id === s.tutor_id && !o.changeTutor ? `\nوبعدها بترجع لمعادها المعتاد من ${dl(back.scheduled_at, CAIRO_TZ)}.` : ''}
${SIGN_T}`;
  if (o.changeTutor) {
    blocks.push(msgBlock(`${tg(nt, 'للمعلمة البديلة', 'للمعلم البديل')} — ${nt?.name || ''}`, tutorMsg(nt, `${o.kind === 'permanent' ? `انضم ${tg(nt, 'ليكي', 'ليك')} طالب جديد` : `${tg(nt, 'معاكي', 'معاك')} حصص بديلة`}: ${st?.name || ''} (${st?.grade_level || ''})${s.subject ? ' — ' + s.subject : ''}${isEN(s.student_id, s.subject) ? ' (بالإنجليزي)' : ''}:`), { group: nt?.whatsapp_group, phone: nt?.phone, editTutor: nt?.id }));
    blocks.push(msgBlock(`${tg(tu, 'للمعلمة الأصلية', 'للمعلم الأصلي')} — ${tu?.name || ''}`, `${greetTutor(tu?.name)}
${o.kind === 'permanent' ? `بنبلغك إن حصص ${subj} اتنقلت ${tg(nt, 'لمعلمة تانية', 'لمعلم تاني')} من الحصة الجاية. شكراً على مجهودك 🙏` : `الحصص دي مع ${subj} هتكون مع ${tg(nt, 'معلمة بديلة', 'معلم بديل')}:\n${lines(CAIRO_TZ)}\nوبعدها ترجعلك إن شاء الله.`}
${SIGN_T}`, { group: tu?.whatsapp_group, phone: tu?.phone, editTutor: tu?.id }));
  } else {
    blocks.push(msgBlock(`${tg(tu, 'للمعلمة', 'للمعلم')} — ${tu?.name || ''}`, tutorMsg(tu, `${o.kind === 'permanent' ? 'تم تغيير الموعد الثابت' : o.kind === 'temp' ? 'تغيير مؤقت في مواعيد' : 'تم تغيير موعد'} حصة ${subj}${o.changeTime ? ` (${durLabel(o.dur)})` : ''} — بتوقيت القاهرة:`), { group: tu?.whatsapp_group, phone: tu?.phone, editTutor: tu?.id }));
  }
  openModal(`تم ✓ ${SCOPE_L[o.scope]}${plan.length > 1 ? ` — ${plan.length} حصص` : ''} — بلّغ الأطراف`, `<div class="list">${blocks.join('')}</div>`);
  document.querySelectorAll('.msg-item').forEach(d => d.open = true);
}

/* ============================================================
   تقارير الحصص: المعلمة بتكتب بعد الحصة ← الإشراف بيبعته للأسرة
   ============================================================ */
const REP_HW = { done: '📘 واجب الحصة اللي فاتت: اتعمل ✅', partial: '📘 واجب الحصة اللي فاتت: اتعمل جزء منه 🟡', not: '📘 واجب الحصة اللي فاتت: ماتعملش ❌' };
const REP_LEVEL = { excellent: 'ممتاز 🌟', good: 'كويس 👍', average: 'متوسط', needs: 'محتاج متابعة ⚠️' };
const repFor = s => (state.reports || []).find(r => r.session_id === s.id || (s.group_key && r.group_key === s.group_key));
// كلام المعلم مختلف عن تسجيل الإدارة في حاجة تفرق: اتعملت ولا لأ، أو الإلغاء من المعلم ولا لأ. للأدمن بس
function missDiff(r, s) {
  if (!r || !s || s.status === 'scheduled' || s.status === 'in_progress') return '';
  if (!r.attended && s.status === 'done') return `المعلم كاتب إنها ماتعملتش (${missText(r)})، والإدارة مسجلاها "تمت"`;
  if (r.attended && !s.group_key && isCancelled(s)) return `المعلم كاتب إنها اتعملت، والإدارة مسجلاها "${SE_STATUS[s.status]}"`;
  if (!r.attended && r.miss_by && r.miss_by !== 'academy' && isCancelled(s) && (r.miss_by === 'tutor') !== (s.status === 'cancelled_by_tutor'))
    return `المعلم كاتب: ${missText(r)}. الإدارة مسجلة: ${SE_STATUS[s.status]}${s.cancel_reason ? ` (${s.cancel_reason})` : ''}`;
  return '';
}
function reportLine(s) {
  const r = repFor(s);
  if (!r) {
    const tu = byId(state.tutors, s.tutor_id);
    const ended = sEnd(s) < Date.now() - 15 * 60e3 && sEnd(s) > Date.now() - 7 * 864e5;
    return tu?.user_id && ended && !(isCancelled(s) && s.status !== 'done') ? `<div class="rep-line mt warn-txt">⏳ ${tg(tu, 'لسه المعلمة ماكتبتش', 'لسه المعلم ماكتبش')} تقرير الحصة <a href="javascript:void(0)" onclick="nudgeReport(${jsq(s.id)})">📲 ${tg(tu, 'فكّرها', 'فكّره')}</a></div>` : '';
  }
  const planned = s.duration_minutes || 60;
  return `<div class="rep-line mt">📝 تقرير ${tg(byId(state.tutors, s.tutor_id), 'المعلمة', 'المعلم')}: ${r.attended ? `<b>${durLabel(r.minutes)}</b>${r.minutes !== planned ? ` <span class="${r.minutes > planned ? 'pos' : 'neg'}">(المخطط ${durLabel(planned)})</span>` : ''}${r.absent_ids?.length ? ` · غاب ${r.absent_ids.length}` : ''}${r.present_ids?.length ? ` · 👨‍👩‍👧 حضر: <b>${esc(r.present_ids.map(id => byId(state.students, id)?.name).filter(Boolean).join('، '))}</b>` : ''}` : `<b class="neg">${esc(missText(r))}</b>`}
    · ${r.sent_at ? `<span class="pos">${r.sent_by ? 'اتعتمد للأسرة ✓' : 'ظهر للأسرة تلقائياً ✓'}</span>` : r.contact_flag ? '<span class="warn-txt">🔒 موقوف — شبهة بيانات تواصل</span>' : r.held ? '<span class="warn-txt">⏸ موقوف عن الأسرة</span>' : r.attended ? '<span class="sub">⏱ هيظهر للأسرة تلقائياً</span>' : '<span class="warn-txt">لسه ماتعتمدش للأسرة</span>'}</div>`;
}
function reportBtn(s) {
  const r = repFor(s); if (!r) return '';
  const diff = r.attended && Number(r.minutes) > 0 && Number(r.minutes) !== Number(s.actual_minutes || s.duration_minutes || 60);
  return `<button class="btn ${r.sent_at ? 'btn-ghost' : 'btn-brand'} sm" onclick="openReport(${jsq(r.id)})" title="${r.attended ? 'المدة في التقرير: ' + durLabel(r.minutes) : 'التقرير: ' + esc(missText(r))}">📝 التقرير${!r.attended ? ' 🚫' : diff ? ' ' + durLabel(r.minutes) + ' ⚠️' : ''}${r.sent_at ? ' ✓' : ''}</button>`;
}
async function repSessionRows(r) {
  let rows = allLoadedSessions().filter(x => x.id === r.session_id || (r.group_key && x.group_key === r.group_key));
  if (!rows.length || (r.group_key && rows.length < 2)) {
    try { rows = await q(r.group_key ? sb.from('sessions').select('*').eq('group_key', r.group_key) : sb.from('sessions').select('*').eq('id', r.session_id)); } catch (e) {}
  }
  return rows;
}
function seqLine(q) {
  if (!q || !q.seq) return '';
  const month = new Date(q.cycle_start + 'T12:00:00').toLocaleDateString('ar-EG-u-nu-latn', { month: 'long' });
  const units = q.total_minutes / 60, rem = q.package_size ? q.package_size - units : null;
  // u191: سطر «المجموع» بيظهر بس لما يفرق: باقة (فاضل كام) أو مُدد مختلفة (الساعات ≠ عدد الحصص) — لو كل الحصص ساعة، رقم الحصة كفاية
  const showTot = rem != null || Math.abs(units - q.seq) > 0.01;
  return `🔢 الحصة رقم ${q.seq}${q.is_package ? (q.package_size ? ` من باقة ${q.package_size} حصة` : ' في الباقة الحالية') : ` في شهر ${month}`}${showTot ? `
⏳ المجموع لحد دلوقتي: ${durLabel(q.total_minutes)}${Math.abs(units - q.seq) > 0.01 ? ` (= ${fmtU(units)} حصة)` : ''}${rem != null ? (rem > 0.01 ? ` · فاضل ${fmtU(rem)} من الباقة` : rem > -0.01 ? ' · الباقة خلصت ✅' : ` · زيادة ${fmtU(-rem)} عن الباقة`) : ''}` : ''}`;
}
async function sessionSeq(id) { try { const { data } = await sb.rpc('session_seq', { p_session: id }); return Array.isArray(data) ? data[0] : data; } catch (e) { return null; } }
function reportFamilyText(r, s, st, fam, absent, q) {
  const c = COUNTRIES[fam?.country] || COUNTRIES['مصر'];
  const subj = s.subject ? ` — ${s.subject}` : '';
  if (!r.attended && isCancelled(s) && (s.status !== 'cancelled_by_student' || (s.cancel_reason && !['لم يحضر', 'غياب'].includes(s.cancel_reason)))) {
    const when = `حصة ${st?.name || stuWord(st)}${subj} يوم ${fmtDate(s.scheduled_at, c.tz)} الساعة ${fmtTime(s.scheduled_at, c.tz)} بتوقيت ${c.tzName}`;
    return `السلام عليكم ورحمة الله 🌷
${s.status === 'cancelled_by_tutor' ? `بنعتذر لكم، ${when} ماتعملتش لظرف عند ${tg(byId(state.tutors, s.tutor_id), 'المعلمة', 'المعلم')}.\nهنرتب معاكم معاد تعويض 🙏` : `${when} اتسجلت ملغية ومش محسوبة عليكم.\nلو حابين نرتب حصة تعويضية بلّغونا 🙏`}
${SIGN_F}`;
  }
  if (absent) return `السلام عليكم ورحمة الله 🌷
بنبلغكم إن ${st?.name || stuWord(st)} ${sg(st, 'ماحضرش', 'ماحضرتش')} حصة${subj} يوم ${fmtDate(s.scheduled_at, c.tz)} الساعة ${fmtTime(s.scheduled_at, c.tz)} بتوقيت ${c.tzName}.
لو فيه ظرف أو حابين نرتب حصة تعويضية بلّغونا 🙏
${SIGN_F}`;
  const kidsLine = s.family_block && (r.present_ids || []).length ? (r.present_ids.map(id => byId(state.students, id)?.name).filter(Boolean).join(' و')) : null;
  return `السلام عليكم ورحمة الله 🌷
📝 تقرير حصة ${kidsLine || (s.family_block ? 'الأولاد' : st?.name || '')}${subj}
📅 ${fmtDate(s.scheduled_at, c.tz)} الساعة ${fmtTime(s.scheduled_at, c.tz)} بتوقيت ${c.tzName}
⏱ مدة الحصة: ${durLabel(r.minutes)}${q && q.seq ? `\n${seqLine(q)}` : ''}${r.topics ? `\n📚 اللي اتشرح: ${r.topics}` : ''}${r.homework ? `\n✍️ الواجب: ${r.homework}` : ''}${r.level ? `\n⭐ مستوى ${s.family_block ? 'الطالب' : (st?.gender === 'f' ? 'الطالبة' : 'الطالب')}: ${REP_LEVEL[r.level]}` : ''}${r.focus ? `\n🎯 ${s.family_block ? 'محتاج يركز' : (st?.gender === 'f' ? 'محتاجة تركز' : 'محتاج يركز')} على: ${r.focus}` : ''}${r.hw_done && REP_HW[r.hw_done] ? `\n${REP_HW[r.hw_done]}` : ''}
لو عندكم أي ملاحظة على الحصة بلّغونا 🙏
${SIGN_F}`;
}
async function openReport(id) {
  const r = (state.reports || []).find(x => x.id === id); if (!r) return showToast('التقرير مش موجود', true);
  const rows = await repSessionRows(r);
  const s0 = rows.find(x => x.id === r.session_id) || rows[0]; if (!s0) return showToast('الحصة مش موجودة', true);
  const tu = byId(state.tutors, r.tutor_id), planned = s0.duration_minutes || 60;
  const live = rows.filter(x => !isCancelled(x) || x.status === 'done');
  const allDone = live.length && live.every(x => x.status === 'done');
  const anyOpen = rows.some(x => x.status === 'scheduled' || x.status === 'in_progress');
  const curMins = s0.actual_minutes || planned;
  const who = s0.group_key ? `👥 ${s0.group_name || 'مجموعة'}` : sName(s0);
  const presentNames = (r.present_ids || []).map(sid => byId(state.students, sid)?.name).filter(Boolean);
  // رسالة لكل أسرة (في المجموعة: الغايب بياخد رسالة غياب)
  const brows = (s0.group_key ? rows : [s0]).filter(x => !isCancelled(x) || x.status === 'done' || (r.absent_ids || []).includes(x.student_id));
  const seqs = await Promise.all(brows.map(x => sessionSeq(x.id)));
  const blocks = brows.map((x, i) => {
    const st = byId(state.students, x.student_id), fam = st ? byId(state.families, st.family_id) : null;
    const absent = !r.attended || (r.absent_ids || []).includes(x.student_id);
    return msgBlock(`رسالة ${fam?.name || 'الأسرة'}${s0.group_key ? ` (${st?.name || ''})` : ''}${absent ? ' — غياب' : ''}`, reportFamilyText(r, x, st, fam, absent, absent ? null : seqs[i]), { group: fam?.whatsapp_group, phone: fam?.whatsapp, country: fam?.country, editFamily: fam?.id });
  });
  const q0 = !s0.group_key && r.attended ? seqs[0] : null;
  const absentNames = (r.absent_ids || []).map(sid => byId(state.students, sid)?.name).filter(Boolean);
  openModal(`📝 تقرير حصة ${who}`, `
    <div class="sub small mb">${esc(tu?.name || '')} · ${esc(s0.subject || '')} · ${fmtDate(s0.scheduled_at)} ${timeStr(new Date(s0.scheduled_at))} · اتكتب ${ago(r.updated_at || r.created_at)}</div>
    ${r.contact_flag ? `<div class="card item mb" style="background:var(--bad-soft,#fde8e8)">🔒 <b>التقرير اتوقف تلقائياً:</b> فيه ${esc(r.contact_flag)}. راجعه — ولو فعلاً فيه بيانات تواصل عدّله أو كلّم ${tg(tu, 'المعلمة', 'المعلم')} قبل ما تعتمده.</div>` : ''}
    ${r.attended && r.minutes !== planned ? `<div class="pill bad mb" style="display:inline-block">⚠️ المدة اتغيرت: ${durLabel(planned)} ← ${durLabel(r.minutes)} — اتأكد قبل التسجيل</div>` : ''}
    <div class="card item rep-card">
      ${r.attended ? `<div class="meta" style="margin:0"><span>المدة حسب ${tg(tu, 'المعلمة', 'المعلم')}: <b>${durLabel(r.minutes)}</b>${r.minutes !== planned ? ` <span class="${r.minutes > planned ? 'pos' : 'neg'}">(المخطط ${durLabel(planned)})</span>` : ''}</span>
        ${absentNames.length ? `<span class="neg">غاب: <b>${esc(absentNames.join('، '))}</b></span>` : ''}${presentNames.length ? `<span>👨‍👩‍👧 حضر: <b>${esc(presentNames.join('، '))}</b></span>` : ''}${r.level ? `<span>المستوى: <b>${REP_LEVEL[r.level]}</b></span>` : ''}${r.focus ? `<span>🎯 ${esc(r.focus)}</span>` : ''}</div>
        ${r.topics ? `<div class="mt">📚 <b>اللي اتشرح:</b> ${esc(r.topics)}</div>` : ''}${r.homework ? `<div class="mt">✍️ <b>الواجب:</b> ${esc(r.homework)}</div>` : ''}`
        : `<div class="neg"><b>🚫 ماتعملتش — ${esc(missText(r))}</b></div>${isCancelled(s0) ? `<div class="small mt">المتسجل دلوقتي: <b>${SE_STATUS[s0.status]}</b>${s0.cancel_reason ? ` — ${esc(s0.cancel_reason)}` : ''}</div>` : ''}`}
      ${isAdmin && missDiff(r, s0) ? `<div class="small warn-txt mt">🔎 ${esc(missDiff(r, s0))}</div>` : ''}
      ${q0 && q0.seq ? `<div class="mt" style="white-space:pre-line">${esc(seqLine(q0))}</div>` : ''}
      ${r.tutor_note ? `<div class="mt sub">🔒 ملاحظة للإشراف بس: ${esc(r.tutor_note)}</div>` : ''}
    </div>
    <div class="rep-states mb"><span class="badge ${repRecorded(r, rows) ? 'b-done' : 'b-pending'}">${repRecorded(r, rows) ? '✓ الحصة اتسجلت' : '⏳ الحصة لسه متسجلتش'}</span><span class="badge ${r.sent_at ? 'b-done' : 'b-pending'}">${r.sent_at ? '✓ اتعتمد للأسرة ' + ago(r.sent_at) : '⏳ لسه ماتعتمدش للأسرة'}</span></div>
    ${!(repRecorded(r, rows) && r.sent_at) ? `<div class="card item mb" style="background:var(--warn-soft)"><button class="btn btn-ok" onclick="approveReport(${jsq(r.id)})">✓ ${repRecorded(r, rows) ? '' : r.attended ? `سجّل الحصة (${durLabel(r.minutes)}) و` : 'سجّل الغياب و'}اعتمد التقرير</button>
      <div class="sub small mt">بعدها التقرير بيظهر للأسرة في البوابة، وتقدر تنسخ رسالته للجروب من تحت.</div></div>` : ''}
    ${!r.sent_at && r.attended ? `<div class="card item mb"><div class="item-head"><div class="small">${r.held ? '⏸ <b>موقوف</b> — مش هيظهر للأسرة غير لما تعتمده بنفسك.' : `⏱ هيظهر للأسرة <b>تلقائياً</b> ${Math.max(0, 12 - (Date.now() - new Date(r.created_at)) / 3600e3) < 0.1 ? 'خلال ساعة' : `بعد حوالي ${Math.ceil(Math.max(0, 12 - (Date.now() - new Date(r.created_at)) / 3600e3))} ساعة`} (لو الحصة متسجلة "تمت").`}</div>
      <button class="btn btn-ghost sm" onclick="holdReport(${jsq(r.id)}, ${!r.held})">${r.held ? '▶ رجّع التلقائي' : '⏸ وقّف'}</button></div></div>` : ''}
    ${r.attended && allDone && curMins !== r.minutes ? `<div class="card item mb" style="background:var(--warn-soft)">متسجلة ${durLabel(curMins)} و${tg(tu, 'المعلمة كاتبة', 'المعلم كاتب')} ${durLabel(r.minutes)}. <button class="btn btn-ghost sm" onclick="applyReport(${jsq(r.id)}, 'done')">عدّل المدة لـ ${durLabel(r.minutes)}</button></div>` : ''}
    ${r.attended && hwReal(r.homework) ? '<div id="rep-hw" class="mb"></div>' : ''}
    <div class="section-title"><h2>ابعته للأسرة</h2></div>
    <div class="list">${blocks.join('')}</div>
    <div class="modal-foot">${r.sent_at ? `<button class="btn btn-ghost" onclick="markReportSent(${jsq(r.id)}, false)">إلغاء الاعتماد</button>` : ''}
      <button class="btn btn-ghost" onclick="openReports()">← كل التقارير</button></div>`);
  if (blocks.length === 1) document.querySelectorAll('.msg-item').forEach(d => d.open = true);
  if (r.attended && hwReal(r.homework)) { window._repHwRowsCur = brows.filter(x => !(r.absent_ids || []).includes(x.student_id)); repHwLoad(window._repHwRowsCur); }
}
/* 📸 واجب الحصة: الطالب رفعه من البوابة؟ ولو بعته على الواتساب — ارفعه انت هنا */
const hwReal = t => !!String(t || '').trim() && !/^\s*(لا\s*يوجد|لايوجد|مفيش|مافيش|لا شيء|لا شئ|none|no|n\/?a|-+|\.+)\s*[.!]*\s*$/i.test(String(t));
async function repHwLoad(rows) {
  const el = document.getElementById('rep-hw'); if (!el || !rows.length) return;
  let subs = [];
  try { subs = await q(sb.from('homework_submissions').select('*').in('session_id', rows.map(x => x.id))); } catch (e) {}
  const lbl = { submitted: '⏳ اترفع — مستني تصحيح المعلم', ok: '✅ المعلم صحّحه: تمام', redo: '✏️ المعلم طلب تعديل', open: '— لسه ماترفعش' };
  el.innerHTML = `<div class="card item"><b>📸 حل الواجب</b>${rows.map(x => { const h = subs.find(y => y.session_id === x.id);
    return `<div class="item-head mt" style="align-items:center"><div class="small">${rows.length > 1 ? `<b>${esc(byId(state.students, x.student_id)?.name || '')}</b> · ` : ''}${h ? lbl[h.status] || h.status : '— لسه ماترفعش'}${h && h.status === 'submitted' ? { pending: ' <span class="sub">(🔍 بيتفحص)</span>', flagged: ` <span class="neg">🔒 اتوقف: ${esc(h.scan_note || '')}</span>`, removed: ' <span class="neg">(اتمسح)</span>' }[h.scan_status] || '' : ''}${h?.via === 'supervisor' ? ' <span class="sub">(رفعه الإشراف)</span>' : ''}${h?.tutor_note ? ` <span class="sub">«${esc(h.tutor_note)}»</span>` : ''}${h && (h.files || []).length ? ` <a href="#" onclick="repHwView(${jsq(h.id)});return false">👀 ${(h.files || []).length}</a>` : ''}</div>
      ${h?.status === 'ok' ? '' : `<button class="btn btn-ghost sm" onclick="repHwAdd(${jsq(x.id)})">📲 جه على الواتساب؟ ارفعه</button>`}</div>`; }).join('')}
    <div class="sub small mt">الطالب بيرفعه من بوابته، ولو بعته على الواتساب ارفعه انت من هنا — يوصل للمعلم يصحّحه في بوابته من غير ما تبعته ليه.</div></div>`;
  window._repHw = subs;
}
function repHwAdd(sessionId) {
  let inp = document.getElementById('rep-hw-file');
  if (!inp) { inp = document.createElement('input'); inp.type = 'file'; inp.id = 'rep-hw-file'; inp.accept = 'image/*,application/pdf,audio/*'; inp.multiple = true; inp.style.display = 'none'; document.body.appendChild(inp); }
  inp.value = ''; inp.onchange = async () => {
    const files = [...(inp.files || [])].slice(0, 10); if (!files.length) return;
    showToast('⏳ بيرفع…');
    try {
      const paths = [];
      // بنعمل التسليم الأول عشان الملفات تتحط في فولدره
      const sid = (await sb.rpc('sup_hw_add', { p_session: sessionId, p_files: [], p_note: null })).data;
      if (!sid) throw new Error('مش قادر أعمل التسليم');
      for (let i = 0; i < files.length; i++) { const f = files[i], ext = (f.name.split('.').pop() || 'bin').toLowerCase();
        const path = `${sid}/${Date.now()}_${i}.${ext}`; const up = await sb.storage.from('homework').upload(path, f, { contentType: f.type || 'application/octet-stream' }); if (up.error) throw up.error; paths.push(path); }
      const r = await sb.rpc('sup_hw_add', { p_session: sessionId, p_files: paths, p_note: 'وصل على الواتساب' }); if (r.error) throw r.error;
      showToast(`اترفع ✓ (${paths.length}) — المعلم هيلاقيه في بوابته يصحّحه`);
      document.querySelector('#rep-hw') && repHwLoad(window._repHwRowsCur || []);
    } catch (e) { showToast(dbError(e), true); }
  };
  inp.click();
}
async function repHwView(id) {
  const h = (window._repHw || []).find(x => x.id === id); if (!h) return;
  try { const { data, error } = await sb.storage.from('homework').createSignedUrls(h.files || [], 3600); if (error) throw error;
    (data || []).forEach(f => f.signedUrl && window.open(f.signedUrl, '_blank', 'noopener'));
  } catch (e) { showToast(dbError(e), true); }
}
async function holdReport(id, held) {
  try { await q(sb.from('session_reports').update({ held }).eq('id', id));
    const r = (state.reports || []).find(x => x.id === id); if (r) r.held = held;
    showToast(held ? 'اتوقف ✓ مش هيظهر للأسرة غير باعتمادك' : 'رجع للنشر التلقائي ✓'); openReport(id);
  } catch (e) { showToast(e.message || String(e), true); }
}
async function markReportSent(id, sent) {
  try {
    await q(sb.from('session_reports').update(sent ? { sent_at: new Date().toISOString(), sent_by: currentUser.id, held: false } : { sent_at: null, sent_by: null, held: true }).eq('id', id));
    const r = (state.reports || []).find(x => x.id === id); if (r) r.sent_at = sent ? new Date().toISOString() : null;
    showToast(sent ? 'اتعلّم إنه اتبعت ✓' : 'رجع لسه ماتبعتش');
    renderAttention(); renderDaily(); openReports();
  } catch (e) { showToast(dbError(e), true); }
}
async function applyReport(id, what) {
  const r = (state.reports || []).find(x => x.id === id); if (!r) return;
  const rows = await repSessionRows(r);
  try {
    if (what === 'absent') {
      await q(sb.from('sessions').update({ status: 'cancelled_by_student', cancel_reason: 'لم يحضر', cancel_note: 'حسب تقرير المعلمة', cancelled_at: new Date().toISOString(), cancelled_by_user: currentUser.id, cancel_scope: 'once', actual_minutes: null }).in('id', rows.map(x => x.id)));
    } else {
      const absent = rows.filter(x => (r.absent_ids || []).includes(x.student_id)).map(x => x.id);
      const present = rows.filter(x => !absent.includes(x.id) && (!isCancelled(x) || x.status === 'done')).map(x => x.id);
      if (present.length) await q(sb.from('sessions').update({ status: 'done', actual_minutes: r.minutes, cancel_reason: null, cancel_note: null, cancelled_at: null, cancel_scope: null, cancelled_by_user: null }).in('id', present));
      if (absent.length) await q(sb.from('sessions').update({ status: 'cancelled_by_student', cancel_reason: 'لم يحضر', cancel_note: 'حسب تقرير المعلمة', cancelled_at: new Date().toISOString(), cancelled_by_user: currentUser.id, cancel_scope: 'once', actual_minutes: null }).in('id', absent));
    }
    showToast(what === 'absent' ? 'اتسجل غياب ✓' : `اتسجلت ${durLabel(r.minutes)} ✓`);
    await refreshAll(); openReport(id);
  } catch (e) { showToast(dbError(e), true); }
}
function nudgeText(list) {
  const tu = byId(state.tutors, list[0].tutor_id);
  return `${greetTutor(tu?.name)}
فكرة بسيطة 🌷 لسه تقرير ${list.length === 1 ? 'الحصة دي' : 'الحصص دي'} مااتكتبش على البوابة:
${list.map(x => `• ${x.group_key ? '👥 ' + (x.group_name || 'مجموعة') : byId(state.students, x.student_id)?.name || ''}${x.subject ? ' — ' + x.subject : ''} (${relDayLabel(x.scheduled_at, CAIRO_TZ)} ${fmtTime(x.scheduled_at, CAIRO_TZ)})`).join('\n')}
ياريت ${tg(tu, 'تكتبيه من زرار "📝 اكتبي تقرير الحصة"', 'تكتبه من زرار "📝 اكتب تقرير الحصة"')} عشان نبعته لولي الأمر 🙏
${APP_URL_PUBLIC}
${SIGN_T}`;
}
const APP_URL_PUBLIC = 'https://mohamedomar00700-sudo.github.io/ostaz-supervision-dashboard/';
function nudgeReport(sessionId) {
  const s = allLoadedSessions().find(x => x.id === sessionId) || (state.missingReports || []).find(x => x.id === sessionId); if (!s) return;
  const tu = byId(state.tutors, s.tutor_id);
  openModal(`📲 ${tg(tu, 'تذكير المعلمة', 'تذكير المعلم')} بالتقرير`, `<div class="list">${msgBlock(`${tg(tu, 'للمعلمة', 'للمعلم')} — ${tu?.name || ''}`, nudgeText([s]), { group: tu?.whatsapp_group, phone: tu?.phone, editTutor: tu?.id })}</div>`);
  document.querySelectorAll('.msg-item').forEach(d => d.open = true);
}
function openMissingReports() {
  const list = state.missingReports || [];
  const byT = {}; list.forEach(x => (byT[x.tutor_id] ||= []).push(x));
  openModal(`⏳ حصص لسه مالهاش تقرير (${list.length})`, `
    <p class="sub small">حصص خلصت من أكتر من ساعة (آخر 3 أيام) والمعلمة لسه ماكتبتش تقريرها. المعلمة بيوصلها تذكير لوحده بعد الحصة وبعدها بساعتين — ولو لسه، ابعتلها الرسالة دي.</p>
    <div class="list">${Object.entries(byT).map(([tid, ss]) => { const tu = byId(state.tutors, tid);
      return msgBlock(`${tu?.name || ''} — ${ss.length} ${ss.length === 1 ? 'حصة' : 'حصص'}`, nudgeText(ss), { group: tu?.whatsapp_group, phone: tu?.phone, editTutor: tu?.id }); }).join('')}</div>`);
  if (Object.keys(byT).length === 1) document.querySelectorAll('.msg-item').forEach(d => d.open = true);
}
// حالة التقرير: (1) الحصة اتسجلت في السيستم؟ (2) اتعتمد واتبعت للأسرة؟ — الاتنين لازم يخلصوا عشان يختفي من "محتاج منك"
const repRecorded = (r, rows) => { const live = rows.filter(x => !isCancelled(x) || x.status === 'done');
  return r.attended ? live.length > 0 && live.every(x => x.status === 'done' || ((r.absent_ids || []).includes(x.student_id) && isCancelled(x)))
                    : rows.every(x => x.status !== 'scheduled' && x.status !== 'in_progress'); };
async function openReports() {
  const list = state.reports || [];
  const ids = [...new Set(list.map(r => r.session_id))], gks = [...new Set(list.map(r => r.group_key).filter(Boolean))];
  let sess = [];
  try {
    const [a, b] = await Promise.all([ids.length ? q(sb.from('sessions').select('*').in('id', ids)) : [], gks.length ? q(sb.from('sessions').select('*').in('group_key', gks)) : []]);
    sess = [...a, ...b.filter(x => !a.some(y => y.id === x.id))];
  } catch (e) { sess = allLoadedSessions().filter(x => ids.includes(x.id)); }
  const rowsOf = r => sess.filter(x => x.id === r.session_id || (r.group_key && x.group_key === r.group_key));
  window._repRows = Object.fromEntries(list.map(r => [r.id, rowsOf(r)]));
  const card = r => { const rows = rowsOf(r), s = rows.find(x => x.id === r.session_id) || rows[0]; if (!s) return '';
    const rec = repRecorded(r, rows), sent = !!r.sent_at;
    const who = s.group_key ? `👥 ${s.group_name || 'مجموعة'}` : (byId(state.students, s.student_id)?.name || ''), fam = s.group_key ? null : sessionView(s).fam;
    return `<div class="card item ${rec && sent ? '' : 's-confirm'}" style="cursor:pointer" onclick="openReport(${jsq(r.id)})"><div class="item-head">
      <div><b>${esc(who)}</b> <span class="sub small">${esc(fam?.name || '')}</span><div class="sub small">${esc(byId(state.tutors, r.tutor_id)?.name || '')} · ${esc(s.subject || '')} · ${fmtShortDate(s.scheduled_at)} ${timeStr(new Date(s.scheduled_at))}</div>
        <div class="small mt">${r.attended ? `⏱ ${durLabel(r.minutes)}${s.duration_minutes && r.minutes !== s.duration_minutes ? ` <span class="neg">⚠️ (المعاد ${durLabel(s.duration_minutes)})</span>` : ''}${r.topics ? ' · 📚 ' + esc(r.topics.slice(0, 70)) + (r.topics.length > 70 ? '…' : '') : ''}` : `<span class="neg">🚫 ${esc(missText(r))}</span>`}</div>${isAdmin && missDiff(r, s) ? `<div class="small warn-txt">🔎 ${esc(missDiff(r, s))}</div>` : ''}</div>
      <div class="rep-states"><span class="badge ${rec ? 'b-done' : 'b-pending'}">${rec ? '✓ الحصة اتسجلت' : '⏳ الحصة لسه'}</span><span class="badge ${sent ? 'b-done' : 'b-pending'}">${sent ? '✓ اتعتمد للأسرة' : '⏳ لسه للأسرة'}</span></div></div></div>`; };
  const todo = list.filter(r => !(repRecorded(r, rowsOf(r)) && r.sent_at)), done = list.filter(r => repRecorded(r, rowsOf(r)) && r.sent_at).slice(0, 20);
  const diffs = isAdmin ? list.filter(r => missDiff(r, rowsOf(r).find(x => x.id === r.session_id) || rowsOf(r)[0])) : [];
  const warn = todo.filter(r => { const s = rowsOf(r)[0]; return r.attended && s && r.minutes !== (s.duration_minutes || 60); }).length;
  openModal(`📝 تقارير الحصص${todo.length ? ` (${todo.length} محتاجة منك)` : ''}`, `
    <p class="sub small">كل تقرير ليه خطوتين: <b>تسجيل الحصة</b> في السيستم (بالمدة اللي كتبتها المعلمة) و<b>اعتماده للأسرة</b> (بيظهر في بوابة ولي الأمر، وتقدر تنسخ رسالته للجروب). أول ما الاتنين يخلصوا التقرير بينزل تحت.</p>
    ${todo.length > 1 ? `<div class="card item mb"><button class="btn btn-ok" onclick="approveAllReports()">⚡ سجّل واعتمد الكل (${todo.length})</button>${warn ? `<div class="small warn-txt mt">⚠️ ${warn} منهم المدة فيها مختلفة عن المعاد — هتتسجل بمدة المعلمة. افتحهم الأول لو عايز تراجع.</div>` : ''}</div>` : ''}
    ${todo.length ? `<div class="list">${todo.map(card).join('')}</div>` : '<div class="empty">كل التقارير خلصت 👌</div>'}
    ${diffs.length ? `<details class="mt"><summary class="sub">🔎 كلام المعلم مختلف عن تسجيل الإدارة (${diffs.length}) — ليك إنت بس</summary><div class="list mt">${diffs.map(card).join('')}</div></details>` : ''}
    ${done.length ? `<details class="mt"><summary class="sub">اللي خلصت (${done.length})</summary><div class="list mt">${done.map(card).join('')}</div></details>` : ''}`);
}
// تسجيل الحصة حسب التقرير (من غير ما يعيد رسم أي حاجة)
async function recordReport(r, rows) {
  if (!r.attended) {
    const open = rows.filter(x => x.status === 'scheduled' || x.status === 'in_progress').map(x => x.id);
    if (open.length) await q(sb.from('sessions').update({ status: MISS[r.miss_by]?.status || 'cancelled_by_student', cancel_reason: r.miss_reason || 'لم يحضر', cancel_note: 'حسب تقرير المعلمة', cancelled_at: new Date().toISOString(), cancelled_by_user: currentUser.id, cancel_scope: 'once', actual_minutes: null }).in('id', open));
    return;
  }
  const absent = rows.filter(x => (r.absent_ids || []).includes(x.student_id) && x.status !== 'done').map(x => x.id);
  const present = rows.filter(x => !(r.absent_ids || []).includes(x.student_id) && (!isCancelled(x) || x.status === 'done')).map(x => x.id);
  if (present.length) await q(sb.from('sessions').update({ status: 'done', actual_minutes: r.minutes, cancel_reason: null, cancel_note: null, cancelled_at: null, cancel_scope: null, cancelled_by_user: null }).in('id', present));
  if (absent.length) await q(sb.from('sessions').update({ status: 'cancelled_by_student', cancel_reason: 'لم يحضر', cancel_note: 'حسب تقرير المعلمة', cancelled_at: new Date().toISOString(), cancelled_by_user: currentUser.id, cancel_scope: 'once', actual_minutes: null }).in('id', absent));
}
async function setReportSent(r, sent) {
  await q(sb.from('session_reports').update(sent ? { sent_at: new Date().toISOString(), sent_by: currentUser.id, held: false } : { sent_at: null, sent_by: null, held: true }).eq('id', r.id));
  r.sent_at = sent ? new Date().toISOString() : null;
}
// الزرار الأساسي: سجّل الحصة + اعتمد التقرير — ويرجع لقائمة التقارير
async function approveReport(id) {
  const r = (state.reports || []).find(x => x.id === id); if (!r) return;
  try {
    const rows = await repSessionRows(r);
    if (!repRecorded(r, rows)) await recordReport(r, rows);
    else if (r.attended && Number(r.minutes) > 0) { // الحصة متسجلة قبل كده بمدة تانية → اسأل
      const done = rows.filter(x => x.status === 'done' && !(r.absent_ids || []).includes(x.student_id)), cur = done[0] ? Number(done[0].actual_minutes || done[0].duration_minutes || 60) : 0;
      if (cur && cur !== Number(r.minutes) && confirm(`الحصة متسجلة ${durLabel(cur)} والتقرير بيقول ${durLabel(r.minutes)}.\n\nOK = سجّلها ${durLabel(r.minutes)} زي التقرير\nCancel = سيبها ${durLabel(cur)}`))
        await q(sb.from('sessions').update({ actual_minutes: r.minutes }).in('id', done.map(x => x.id)));
    }
    if (!r.sent_at) await setReportSent(r, true);
    showToast('✓ الحصة اتسجلت والتقرير اتعتمد');
    await refreshAll(); openReports();
  } catch (e) { showToast(dbError(e), true); }
}
async function approveAllReports() {
  const list = (state.reports || []).filter(r => !(repRecorded(r, window._repRows?.[r.id] || []) && r.sent_at));
  if (!list.length || !confirm(`هتتسجل ${list.length} حصة بمدة المعلمات وتتعتمد تقاريرها للأسر. تكمل؟`)) return;
  let ok = 0;
  for (const r of list) {
    try { const rows = window._repRows?.[r.id]?.length ? window._repRows[r.id] : await repSessionRows(r);
      if (!repRecorded(r, rows)) await recordReport(r, rows); if (!r.sent_at) await setReportSent(r, true); ok++; } catch (e) { console.error(e); }
  }
  showToast(`✓ خلص ${ok} من ${list.length}`, ok < list.length);
  await refreshAll(); openReports();
}

/* ============================================================
   طلبات المعلمات (تأجيل / إلغاء / غياب / مدة / إيقاف طالب)
   ============================================================ */
const REQ_KIND = { reschedule: '🔁 تأجيل / تغيير المعاد', cancel: '✖ إلغاء الحصة', absent: '🚫 الطالب ماحضرش', extend: '⏱ الحصة اتمدت', remove_student: '⛔ إيقاف الطالب', other: '💬 طلب', payment_info: '💳 تغيير رقم التحويل', add_session: '➕ حصة إضافية / تعويض', swap_student: '👥 حضر أخ/أخت بدل الطالب', new_student: '🆕 حصة مع طالب جديد' };
async function openTutorRequests() {
  let list = [];
  try { list = await q(sb.from('tutor_requests').select('*').order('created_at', { ascending: false }).limit(40)); } catch (e) { return showToast(dbError(e), true); }
  const sessIds = list.map(r => r.session_id).filter(Boolean);
  const sess = sessIds.length ? await q(sb.from('sessions').select('*').in('id', sessIds)) : [];
  let nudges = []; try { const ids = list.map(r => r.id); nudges = ids.length ? await q(sb.from('tutor_nudges').select('*').in('request_id', ids).order('created_at', { ascending: false })) : []; } catch (e) {}
  window._reqData = { list, sess };
  const lastNudge = r => r.nudged_at ? new Date(r.nudged_at).getTime() : 0;
  const pending = list.filter(r => r.status === 'pending').sort((a, b) => lastNudge(b) - lastNudge(a) || new Date(a.created_at) - new Date(b.created_at)), done = list.filter(r => r.status !== 'pending').slice(0, 10);
  const ageD = r => Math.floor((Date.now() - new Date(r.created_at).getTime()) / 864e5);
  const card = r => {
    const s = sess.find(x => x.id === r.session_id), tu = byId(state.tutors, r.tutor_id), st = byId(state.students, r.student_id), fam = st ? byId(state.families, st.family_id) : null;
    const late = s && r.kind === 'cancel' && (sStart(s) - new Date(r.created_at).getTime()) < LATE_HOURS * 3600e3;
    return `<div class="card item ${r.status === 'pending' ? 's-confirm' : ''}">
      <div class="item-head"><div><div class="item-title">${REQ_KIND[r.kind]}</div>
        <div class="sub small">${esc(tu?.name || '')} · ${ago(r.created_at)}</div></div>
        ${r.status === 'pending' ? '<span class="badge b-pending">مستني</span>' : r.status === 'approved' ? '<span class="badge b-done">اتوافق</span>' : r.status === 'withdrawn' ? `<span class="badge b-cancel">${tg(tu, 'المعلمة سحبته', 'المعلم سحبه')}</span>` : '<span class="badge b-cancel">اترفض</span>'}</div>
      ${r.status === 'pending' && (ageD(r) >= 3 || r.nudged_at) ? `<div class="actions" style="margin-top:4px">${ageD(r) >= 3 ? `<span class="pill bad">⏰ مستني من ${ageD(r)} يوم</span>` : ''}${r.nudged_at ? `<span class="pill bad">🔔 ${tg(tu, 'المعلمة فكّرت', 'المعلم فكّر')} ${ago(r.nudged_at)}${r.nudge_count > 1 ? ` (${r.nudge_count} مرات)` : ''}</span>` : ''}</div>` : ''}
      ${r.kind === 'payment_info' ? `<div class="meta"><span>القديم: <b>${esc(r.old_value || '—')}</b></span><span>الجديد: <b class="pos">${esc(r.new_value || '')}</b></span></div>
        ${r.status === 'pending' ? `<div class="pill bad mt" style="display:inline-block;white-space:normal">⚠️ ${tg(tu, 'كلّم المعلمة على رقمها المعروف واتأكد إنها هي', 'كلّم المعلم على رقمه المعروف واتأكد إنه هو')} اللي طلب${tg(tu, 'ت', '')} قبل الموافقة</div>` : ''}` : `
      <div class="meta"><span>الطالب: <b>${esc(s?.group_key ? '👥 ' + (s.group_name || 'مجموعة') : st?.name || (r.kind === 'new_student' ? r.old_value || '' : ''))}</b> <span class="sub small">${esc(fam?.name || (r.kind === 'new_student' && !st ? 'طالب جديد — محتاج يتربط بملفه' : ''))}</span></span>
        ${r.kind === 'new_student' && r.new_value ? `<span>المادة: <b>${esc(r.new_value)}</b></span>` : ''}
        ${s ? `<span>الحصة: <b>${fmtShortDate(s.scheduled_at)} ${timeStr(new Date(s.scheduled_at))}</b>${s.subject ? ' · ' + esc(s.subject) : ''}${isCancelled(s) ? ' <span class="neg">(ملغاة)</span>' : ''}</span>` : ''}
        ${r.proposed_at ? `<span>${r.kind === 'add_session' ? (r.scope === 'permanent' ? 'من' : 'المعاد') : 'المقترح'}: <b>${fmtShortDate(r.proposed_at)} ${timeStr(new Date(r.proposed_at))}</b> <span class="sub small">(القاهرة ${fmtTime(r.proposed_at, CAIRO_TZ)})</span></span>` : ''}
        ${r.proposed_minutes ? `<span>المدة: <b>${durLabel(r.proposed_minutes)}</b></span>` : ''}
        ${r.kind === 'swap_student' ? `<span>اللي حضر فعلاً: <b class="pos">${esc(byId(state.students, r.new_value)?.name || '')}</b></span>` : ''}
        ${r.kind === 'reschedule' ? `<span>النوع: <b>${r.scope === 'permanent' ? '♾ تغيير دايم' : 'الحصة دي بس'}</b></span>` : ''}
        ${r.kind === 'add_session' ? `${r.new_value ? `<span>المادة: <b>${esc(r.new_value)}</b></span>` : ''}<span>النوع: <b>${r.scope === 'permanent' ? '🔁 ميعاد ثابت كل أسبوع' : 'مرة واحدة'}</b></span>` : ''}</div>`}
      ${r.reason && r.kind !== 'payment_info' ? `<div class="mt" style="white-space:pre-wrap">📝 ${esc(r.reason)}</div>` : ''}
      ${late ? `<div class="pill bad mt" style="display:inline-block">⚠️ إلغاء متأخر — أقل من ${LATE_HOURS} ساعات قبل الحصة</div>` : ''}
      ${nudges.filter(n => n.request_id === r.id).slice(0, 2).map(n => `<div class="card item mt" style="background:var(--bg)"><div class="small">🔔 ${tg(tu, 'سألتها', 'سألته')}: ${esc(n.message)} <span class="sub">· ${ago(n.created_at)}</span></div>
        ${n.reply ? `<div class="mt">💬 ${tg(tu, 'ردّها', 'ردّه')}: <b>${esc(n.reply)}</b> <span class="sub small">· ${ago(n.replied_at)}</span></div>` : `<div class="sub small mt">${n.seen_at ? `${tg(tu, 'شافته', 'شافه')} ${ago(n.seen_at)} — ${tg(tu, 'لسه ماردّتش', 'لسه ماردّش')}` : tg(tu, 'لسه ماشافتهوش', 'لسه ماشافهوش')}</div>`}</div>`).join('')}
      ${r.decision_note ? `<div class="sub small mt">ردّك: ${esc(r.decision_note)}</div>` : ''}
      ${r.status === 'pending' ? `<div class="actions"><button class="btn btn-ok sm" onclick="approveTutorRequest(${jsq(r.id)})">${r.kind === 'payment_info' ? '✓ اتأكدت — اعتمد الرقم' : '✓ موافقة وتنفيذ'}</button>
        <button class="btn btn-ghost sm" onclick="rejectTutorRequest(${jsq(r.id)})">✕ رفض</button>
        ${st ? `<button class="btn btn-ghost sm" onclick="openStudentProfile(${jsq(st.id)})">🎒 ملف الطالب</button>` : ''}
        <button class="btn btn-ghost sm" onclick="openTutorNudge({tutor_id:${jsq(r.tutor_id)}, request_id:${jsq(r.id)}, session_id:${jsq(r.session_id || null)}, back:'req'})">🔔 اسأل ${tg(tu, 'المعلمة', 'المعلم')}</button></div>` : ''}
    </div>`;
  };
  openModal(`طلبات المعلمات${pending.length ? ` (${pending.length})` : ''}`, `
    ${pending.length ? `<div class="list">${pending.map(card).join('')}</div>` : '<div class="empty">مفيش طلبات مستنية 👌</div>'}
    ${done.length ? `<details class="mt"><summary class="sub">آخر الطلبات اللي اتردّ عليها</summary><div class="list mt">${done.map(card).join('')}</div></details>` : ''}`);
}
// طلب "طالب جديد" من بوابة المعلمة: اختار الطالب الصح (لازم يكون متضاف في الأسر الأول) → الحصة تتسجل، ولو معادها فات تتعلم "تمت" ويتحفظ تقريرها، والطالب يتربط بالمعلمة
function linkNewStudentRequest(r, qry) {
  const tu = byId(state.tutors, r.tutor_id), want = norm(qry ?? r.old_value ?? '');
  const score = st => { const n = norm(st.name || ''); return !want ? 0 : n === want ? 3 : n.startsWith(want) || want.startsWith(n) ? 2 : n.includes(want) || want.includes(n) ? 1 : 0; };
  const list = state.students.map(st => ({ st, sc: score(st) })).filter(x => !want || x.sc > 0).sort((a, b) => b.sc - a.sc || (a.st.name || '').localeCompare(b.st.name || '', 'ar')).slice(0, 15);
  openModal(`🆕 ربط طالب ${tu?.name || tg(tu, 'المعلمة', 'المعلم')}`, `
    <div class="card item mb" style="background:var(--warn-soft)">${tg(tu, 'المعلمة كتبت', 'المعلم كتب')}: <b>${esc(r.old_value || '')}</b>${r.new_value ? ` · ${esc(r.new_value)}` : ''} — ${fmtShortDate(r.proposed_at)} ${timeStr(new Date(r.proposed_at))} · ${durLabel(r.proposed_minutes || 60)}
      ${r.reason ? `<div class="small mt" style="white-space:pre-wrap">${esc(r.reason)}</div>` : ''}</div>
    <div class="field"><label>دوّر على الطالب</label><input id="nsl-q" class="input" value="${esc(qry ?? r.old_value ?? '')}" onkeydown="if(event.key==='Enter')linkNewStudentRequest(window._nslR, this.value)"></div>
    <div class="actions mb"><button class="btn btn-ghost sm" onclick="linkNewStudentRequest(window._nslR, document.getElementById('nsl-q').value)">🔎 بحث</button></div>
    <div class="list">${list.length ? list.map(({ st }) => `<button class="card item" style="text-align:right;width:100%;cursor:pointer" onclick="_nslPick(${jsq(st.id)})"><b>${esc(st.name)}</b> <span class="sub small">· ${esc(byId(state.families, st.family_id)?.name || '')} · ${esc(st.grade_level || '')}</span></button>`).join('')
      : '<div class="empty">مفيش طالب بالاسم ده — ضيفه الأول في أسرته وارجع للطلب</div>'}</div>
    <div class="modal-foot"><button class="btn btn-ghost" onclick="openTutorRequests()">رجوع</button></div>`);
  window._nslR = r;
  window._nslPick = studentId => {
    const st = byId(state.students, studentId);
    const pl = state.plans.find(p => p.student_id === studentId && p.tutor_id === r.tutor_id && (!r.new_value || norm(p.subject) === norm(r.new_value))) || state.plans.find(p => p.student_id === studentId && p.tutor_id === r.tutor_id);
    const past = new Date(r.proposed_at) < new Date();
    const topics = (r.reason || '').match(/📝 اللي اتعمل في الحصة: ([\s\S]*?)(\n💬|$)/)?.[1]?.trim() || null;
    return openSessionForm(null, { student_id: studentId, tutor_id: r.tutor_id, subject: r.new_value || pl?.subject, plan_id: pl?.id, at: r.proposed_at, duration: r.proposed_minutes, repeat: 1,
      notes: `بطلب ${tu?.name || 'المعلمة'} (طالب جديد من البوابة)`, title: `🆕 ${st?.name || ''} مع ${tu?.name || ''}`, notify: !past,
      intro: `<div class="card item mb" style="background:var(--warn-soft)">${past ? `<b>المعاد فات — الحصة هتتسجل "تمت" وتقرير ${tg(tu, 'المعلمة', 'المعلم')} هيتحفظ عليها.</b><br>` : ''}${pl ? '' : `⚠️ أول مرة الطالب ده مع ${tg(tu, 'المعلمة', 'المعلم')} — <b>اكتب سعر ${tg(tu, 'المعلمة', 'المعلم')}</b> (هيتسجل في الخطة كسعر مؤقت لحد ما تأكده).<br>`}راجع السعر قبل الحفظ.</div>`,
      onDone: async rows => {
        const at = rows[0].scheduled_at, dur = rows[0].duration_minutes;
        const ses = await q(sb.from('sessions').select('id').eq('student_id', studentId).eq('tutor_id', r.tutor_id).eq('scheduled_at', at).limit(1));
        const sid = ses[0]?.id;
        if (sid && past) {
          await q(sb.from('sessions').update({ status: 'done', actual_minutes: dur }).eq('id', sid));
          if (topics) await sb.from('session_reports').insert({ session_id: sid, tutor_id: r.tutor_id, attended: true, minutes: dur, topics });
        }
        if (!pl) await sb.from('student_subjects').insert({ student_id: studentId, tutor_id: r.tutor_id, subject: rows[0].subject || r.new_value || 'مادة', tutor_rate_egp: rows[0].tutor_cost_egp, rate_confirmed: false });
        await q(sb.from('tutor_requests').update({ student_id: studentId, session_id: sid || null }).eq('id', r.id));
        await decideRequest(r, 'approved', `اتسجلت الحصة على ${st?.name || ''}${past ? ' ✓' : ''}`);
      } });
  };
}
/* ----- 🔔 تذكير للمعلمة: كارت في بوابتها + إشعار، ونشوف إمتى شافته ----- */
async function openTutorNudge(o) {
  const tu = byId(state.tutors, o.tutor_id); if (!tu) return;
  const s = o.session_id ? findSession(o.session_id) : null;
  const sv = s ? sessionView(s) : null;
  const when = s ? `${sv?.st?.name || ''} ${relDayLabel ? relDayLabel(s.scheduled_at, CAIRO_TZ) : ''} الساعة ${fmtTime(s.scheduled_at, CAIRO_TZ)}` : '';
  const tpl = o.request_id ? ['الحصة دي اتعملت فعلاً؟ وكانت مدتها قد إيه؟', 'محتاجين منك تفاصيل أكتر عن الطلب ده.', tg(tu, 'لو الطلب ده مش محتاجاه خلاص اسحبيه.', 'لو الطلب ده مش محتاجه خلاص اسحبه.')]
    : s ? [`${tg(tu, 'متنسيش', 'متنساش')} حصة ${when} 🙏`, `محتاجين تقرير حصة ${when}.`, `${tg(tu, 'ضيفي', 'ضيف')} لينك حصة ${sv?.st?.name || 'الطالب'} من "طلابي".`]
    : ['محتاجين تقارير الحصص اللي فاتت 🙏', `${tg(tu, 'سجّلي', 'سجّل')} مواعيدك المتاحة من تبويب "🗓️ مواعيدي".`, `${tg(tu, 'ابعتي', 'ابعت')} كشف حصص الشهر من "حسابي".`];
  let hist = [];
  try { hist = await q(sb.from('tutor_nudges').select('*').eq('tutor_id', tu.id).order('created_at', { ascending: false }).limit(5)); } catch (e) {}
  const back = o.back === 'req' ? 'openTutorRequests()' : 'closeModal()';
  openModal(`🔔 تذكير لـ ${tu.name}`, `
    ${!tu.user_id ? `<div class="pill bad mb" style="display:block;white-space:normal">⚠️ ${esc(tu.name)} مش على البوابة — التذكير مش ${tg(tu, 'هيوصلها. ابعتلها', 'هيوصله. ابعتله')} على جروب الواتساب بدل كده.</div>` : `<p class="sub small">${tg(tu, 'هيظهرلها', 'هيظهرله')} كارت في صفحة "حصصي" + إشعار على الموبايل، ولما ${tg(tu, 'تدوس', 'يدوس')} "تمام، شفت" هيبان هنا.</p>`}
    <div class="chips" style="margin:0 0 8px">${tpl.map((t, i) => `<button type="button" class="chip" onclick="document.getElementById('nd-msg').value=_ndTpl[${i}]">${esc(t.length > 38 ? t.slice(0, 36) + '…' : t)}</button>`).join('')}</div>
    <div class="field"><label>الرسالة</label><textarea id="nd-msg" class="input" rows="3" maxlength="600" placeholder="اكتب التذكير…"></textarea></div>
    <div id="form-error" class="err hidden"></div>
    <div class="modal-foot">${tu.user_id ? `<button class="btn btn-brand" id="form-submit" onclick="_ndSend()">🔔 ابعت</button>` : `<button class="btn btn-wa" onclick="copyText(document.getElementById('nd-msg').value, 'اتنسخت ✓ ابعتها على الجروب')">📋 انسخ للواتساب</button>`}<button class="btn btn-ghost" onclick="${back}">رجوع</button></div>
    ${hist.length ? `<div class="section-title"><h2>آخر التذكيرات</h2></div><div class="list">${hist.map(n => `<div class="card item"><div class="small" style="white-space:pre-line">${esc(n.message)}</div>
      ${n.reply ? `<div class="mt">💬 ${tg(tu, 'ردّها', 'ردّه')}: <b>${esc(n.reply)}</b></div>` : ''}
      <div class="sub small mt">${ago(n.created_at)} · ${n.reply ? `<span class="pos">✓ ${tg(tu, 'ردّت', 'ردّ')} ${ago(n.replied_at)}</span>` : n.seen_at ? `<span class="pos">✓ ${tg(tu, 'شافته', 'شافه')} ${ago(n.seen_at)}</span>` : `<span class="neg">${tg(tu, 'لسه ماشافتهوش', 'لسه ماشافهوش')}</span>`}</div></div>`).join('')}</div>` : ''}`);
  window._ndTpl = tpl;
  window._ndSend = () => runSubmit(async () => {
    const msg = document.getElementById('nd-msg').value.trim(); if (msg.length < 2) return formError('اكتب التذكير');
    await q(sb.from('tutor_nudges').insert({ tutor_id: tu.id, session_id: o.session_id || null, request_id: o.request_id || null, message: msg }));
    showToast(`اتبعت لـ ${tu.name} ✓`); o.back === 'req' ? openTutorRequests() : openTutorNudge(o);
  });
}
// ردود المعلمات على التذكيرات — بتفضل في الشريط لحد ما المشرف يدوس "تمام"
// 💬 سجل الأسئلة اللي اتبعتت للمعلم وردوده (الشريط فوق للجديد بس — ده المكان الثابت)
async function openNudgeHistory(tutorId) {
  const t = byId(state.tutors, tutorId);
  openModal('💬 أسئلتك لـ' + (t?.name || 'المعلم') + tg(t, ' وردودها', ' وردوده'), '<div class="empty">جاري التحميل…</div>');
  try {
    const L = await q(sb.from('tutor_nudges').select('*').eq('tutor_id', tutorId).order('created_at', { ascending: false }).limit(60));
    document.getElementById('modal-body').innerHTML = `<div class="list">${L.map(n => `<div class="card item"><div class="sub small">${fmtShortDate(n.created_at)} · ${ago(n.created_at)}</div>
      <div class="small mt">🔔 ${esc(n.message || '')}</div>
      ${n.reply ? `<div class="mt" style="white-space:pre-line">💬 <b>${esc(n.reply)}</b> <span class="sub small">· ${ago(n.replied_at)}</span></div>` : `<div class="sub small mt">⏳ ${tg(t, 'لسه مارديتش', 'لسه ماردّش')}</div>`}</div>`).join('') || '<div class="empty">مفيش أسئلة اتبعتت</div>'}</div>
      <div class="modal-foot"><button class="btn btn-brand" onclick="openTutorNudge({tutor_id:${jsq(tutorId)}})">🔔 سؤال جديد</button></div>`;
  } catch (e) { document.getElementById('modal-body').innerHTML = `<div class="empty">${esc(dbError(e))}</div>`; }
}
async function openNudgeReplies() {
  const list = state.nudgeReplies || [];
  if (!list.length) return showToast('مفيش ردود جديدة');
  openModal('💬 ردود المعلمات', `<div class="list">${list.map(n => { const tu = byId(state.tutors, n.tutor_id);
    return `<div class="card item"><div class="item-head"><b>${esc(tu?.name || 'المعلمة')}</b><span class="sub small">${ago(n.replied_at)}</span></div>
      <div class="sub small mt">🔔 ${tg(tu, 'سألتها', 'سألته')}: ${esc(n.message)}</div>
      <div class="mt" style="white-space:pre-line">💬 <b>${esc(n.reply)}</b></div>
      <div class="actions mt">${n.request_id ? `<button class="btn btn-brand sm" onclick="_nrSeen(${jsq(n.id)}, true)">📨 افتح الطلب</button>` : ''}
        <button class="btn btn-ghost sm" onclick="openTutorNudge({tutor_id:${jsq(n.tutor_id)}, request_id:${jsq(n.request_id)}, session_id:${jsq(n.session_id)}})">🔔 ${tg(tu, 'اسألها', 'اسأله')} تاني</button>
        <button class="btn btn-ghost sm" onclick="_nrSeen(${jsq(n.id)})">✓ تمام</button></div></div>`; }).join('')}</div>`);
  window._nrSeen = async (id, openReq) => {
    try { await q(sb.from('tutor_nudges').update({ reply_seen_at: new Date().toISOString() }).eq('id', id)); } catch (e) {}
    state.nudgeReplies = (state.nudgeReplies || []).filter(x => x.id !== id); renderAttention?.();
    if (openReq) return openTutorRequests();
    state.nudgeReplies.length ? openNudgeReplies() : closeModal();
  };
}
async function decideRequest(r, status, note) {
  await q(sb.from('tutor_requests').update({ status, decision_note: note || null, decided_by: currentUser.id, decided_at: new Date().toISOString() }).eq('id', r.id));
}
function rejectTutorRequest(id) {
  const r = window._reqData.list.find(x => x.id === id);
  openModal('رفض الطلب', `<div class="field"><label>سبب الرفض (هيوصل للمعلمة)</label><textarea id="rj-note" class="input" placeholder="مثال: الأسرة مش هتقدر في المعاد ده — هنكلمك نتفق على معاد تاني"></textarea></div>
    <div class="modal-foot"><button class="btn btn-danger" style="background:var(--danger);color:#fff" id="form-submit" onclick="_rj()">رفض</button><button class="btn btn-ghost" onclick="openTutorRequests()">رجوع</button></div>`);
  window._rj = () => runSubmit(async () => { await decideRequest(r, 'rejected', document.getElementById('rj-note').value.trim()); showToast(`اترفض ✓ ${tg(byId(state.tutors, r.tutor_id), 'واتبلغت المعلمة', 'واتبلغ المعلم')}`); await refreshAll(); openTutorRequests(); });
}
async function approveTutorRequest(id) {
  const { list, sess } = window._reqData;
  const r = list.find(x => x.id === id), s = sess.find(x => x.id === r.session_id);
  const tu = byId(state.tutors, r.tutor_id), st = byId(state.students, r.student_id);
  try {
    if (r.kind === 'add_session') {
      const pl = state.plans.find(p => p.student_id === r.student_id && p.tutor_id === r.tutor_id && (!r.new_value || norm(p.subject) === norm(r.new_value)))
        || state.plans.find(p => p.student_id === r.student_id && p.tutor_id === r.tutor_id);
      return openSessionForm(null, { student_id: r.student_id, tutor_id: r.tutor_id, subject: r.new_value || pl?.subject, plan_id: pl?.id, at: r.proposed_at,
        duration: r.proposed_minutes, repeat: r.scope === 'permanent' ? 8 : 1, notes: `بطلب ${tu?.name || 'المعلمة'}${r.reason ? ': ' + r.reason : ''}`,
        title: `➕ موافقة على طلب ${tu?.name || 'المعلمة'}`, notify: true,
        intro: `<div class="card item mb" style="background:var(--warn-soft)">${new Date(r.proposed_at) < new Date() ? `<b>⚠️ الحصة دي معادها فات — ${tg(tu, 'المعلمة بتقول', 'المعلم بيقول')} إنها اتعملت ومتسجلتش. بعد الإضافة سجّلها "تمت".</b><br>` : ''}راجع المعاد والسعر${r.scope === 'permanent' ? ' وعدد الأسابيع' : ''} قبل الإضافة — الحصة هتتعمل ${tg(tu, 'والمعلمة هيوصلها', 'والمعلم هيوصله')} إشعار بالموافقة.${r.reason ? `<div class="small mt">📝 ${esc(r.reason)}</div>` : ''}</div>`,
        onDone: () => decideRequest(r, 'approved') });
    }
    if (r.kind === 'new_student') return linkNewStudentRequest(r);
    if (r.kind === 'swap_student') {
      const to = byId(state.students, r.new_value);
      if (!s || !to) return showToast('الحصة أو الطالب مش موجودين', true);
      if (to.family_id !== st?.family_id) return showToast('ده مش من نفس الأسرة', true);
      const priceNote = Number(to.default_price) !== Number(st?.default_price) ? `\n\n⚠️ سعر ${to.name} (${to.default_price}) مختلف عن ${st?.name} (${st?.default_price}) — الحصة هتفضل بسعرها الحالي ${s.student_price}، عدّله من الحصة لو محتاج.` : '';
      if (!confirm(`حصة ${fmtShortDate(s.scheduled_at)} ${timeStr(new Date(s.scheduled_at))}${s.subject ? ' — ' + s.subject : ''}\nهتتحسب على ${to.name} بدل ${st?.name || ''}؟${priceNote}`)) return;
      await q(sb.from('sessions').update({ student_id: to.id, notes: [s.notes, `حضر ${to.name} بدل ${st?.name || ''} (بطلب ${tu?.name || 'المعلمة'})`].filter(Boolean).join(' | ') }).eq('id', s.id));
      await decideRequest(r, 'approved', `اتسجلت الحصة على ${to.name}`);
      await refreshAll(); showToast(`اتسجلت على ${to.name} ✓ ${tg(tu, 'واتبلغت المعلمة', 'واتبلغ المعلم')}`); return openTutorRequests();
    }
    if (r.kind === 'payment_info') {
      if (!confirm(`اعتماد رقم التحويل الجديد لـ ${tu?.name || 'المعلمة'}؟\n\nالقديم: ${r.old_value || '—'}\nالجديد: ${r.new_value}\n\nاتأكدت ${tg(tu, 'منها', 'منه')} بنفسك؟`)) return;
      // الرقم الجديد بيبقى الطريقة ⭐ المفضّلة، والقديمة بتفضل محفوظة تحتها
      const m = (r.new_value || '').match(/^([^:]+):\s*([^·]+?)\s*(?:·\s*اسم الحساب:\s*(.+))?$/) || [];
      const nt = /InstaPay/.test(m[1] || '') ? 'instapay' : /بنك/.test(m[1] || '') ? 'bank' : 'wallet', nv = (m[2] || r.new_value || '').trim();
      const list = tPays(tu || {}).filter(x => !(x.t === nt && x.v === nv)).map(x => ({ ...x, pref: false }));
      list.unshift({ t: nt, v: nv, ...(m[3] ? { name: m[3].trim() } : {}), pref: true });
      await q(sb.from('tutors').update({ pay_methods: list, ...payLegacy(list) }).eq('id', r.tutor_id));
      await decideRequest(r, 'approved', `اتأكدنا ${tg(tu, 'معاكي', 'معاك')} واتعتمد الرقم الجديد`);
      await refreshAll(); showToast(`اتعتمد الرقم الجديد ✓ ${tg(tu, 'واتبلغت المعلمة', 'واتبلغ المعلم')}`); return openTutorRequests();
    }
    if (r.kind === 'reschedule' && s && !s.group_key) {
      return openReschedule(s.id, { session: s, proposed_at: r.proposed_at, scope: r.scope === 'permanent' ? 'permanent' : 'once', reason: r.reason || '', title: `موافقة على طلب ${tu?.name || 'المعلمة'}`,
        onDone: () => decideRequest(r, 'approved') });
    }
    if (r.kind === 'reschedule' && s) { // مجموعة: الحصة دي بس
      const conflicts = await findConflicts([{ ...s, scheduled_at: r.proposed_at }], s.id);
      if (conflicts.length && !confirm(`⚠️ المعاد الجديد فيه تعارض:\n${conflicts.slice(0, 4).map(({ o }) => { const v = sessionView(o); return `• ${timeStr(new Date(o.scheduled_at))}: ${v.st?.name || ''} مع ${v.tu?.name || ''}`; }).join('\n')}\n\nتوافق برضه؟`)) return;
      const oldIso = s.scheduled_at;
      const patch = { scheduled_at: r.proposed_at, status: 'scheduled', actual_minutes: null, notes: [s.notes, `تأجيل بطلب المعلمة من ${fmtShortDate(oldIso)} ${timeStr(new Date(oldIso))}${r.reason ? ': ' + r.reason : ''}`].filter(Boolean).join(' | ') };
      await q(s.group_key ? sb.from('sessions').update(patch).eq('group_key', s.group_key).in('status', ['scheduled', 'in_progress']) : sb.from('sessions').update(patch).eq('id', s.id));
      await decideRequest(r, 'approved');
      await refreshAll();
      const fams = s.group_key ? [...new Map((await q(sb.from('sessions').select('student_id').eq('group_key', s.group_key))).map(x => sessionView(x).fam).filter(Boolean).map(f => [f.id, f])).values()] : [sessionView(s).fam].filter(Boolean);
      const blocks = fams.map(f => { const c = COUNTRIES[f.country] || COUNTRIES['مصر'];
        return msgBlock(`رسالة ${f.name}`, `السلام عليكم ورحمة الله 🌷
نعتذر، تم تغيير موعد حصة ${s.group_key ? 'المجموعة' : st?.name || ''}${s.subject ? ` (${s.subject})` : ''}:
❌ الموعد القديم: ${fmtDate(oldIso, c.tz)} الساعة ${fmtTime(oldIso, c.tz)}
✅ الموعد الجديد: ${fmtDate(r.proposed_at, c.tz)} الساعة ${fmtTime(r.proposed_at, c.tz)} بتوقيت ${c.tzName}
لو المعاد مش مناسب بلّغونا ونرتب معاد تاني إن شاء الله 🙏
${SIGN_F}`, { group: f.whatsapp_group, phone: f.whatsapp, country: f.country, editFamily: f.id }); });
      openModal('✅ اتوافق واتغير المعاد — بلّغ الأسرة', `<p class="sub small">${tg(tu, 'المعلمة وصلها', 'المعلم وصله')} إشعار بالموافقة.</p><div class="list">${blocks.join('')}</div>
        <div class="modal-foot"><button class="btn btn-ghost" onclick="openTutorRequests()">باقي الطلبات</button></div>`);
      document.querySelectorAll('.msg-item').forEach(d => d.open = true);
      return;
    }
    if (r.kind === 'cancel' && s) {
      const patch = { status: 'cancelled_by_tutor', cancel_reason: 'ظرف طارئ', cancel_note: r.reason || null, cancelled_at: r.created_at, cancelled_by_user: currentUser.id, cancel_scope: 'once' };
      await q(s.group_key ? sb.from('sessions').update(patch).eq('group_key', s.group_key).in('status', ['scheduled', 'in_progress']) : sb.from('sessions').update(patch).eq('id', s.id));
      await decideRequest(r, 'approved');
      await refreshAll();
      if (!s.group_key) return showCancelNotices(s, [s], { party: 'cancelled_by_tutor', scope: 'once', reason: 'ظرف طارئ' });
      showToast('اتلغت حصة المجموعة ✓ — بلّغ الأسر من كارت المجموعة'); return openTutorRequests();
    }
    if (r.kind === 'absent' && s) {
      await q(sb.from('sessions').update({ status: 'cancelled_by_student', cancel_reason: 'لم يحضر', cancel_note: r.reason || 'بلاغ من المعلمة', cancelled_at: new Date().toISOString(), cancelled_by_user: currentUser.id, cancel_scope: 'once', actual_minutes: null }).eq('id', s.id));
    } else if (r.kind === 'extend' && s) {
      await q(sb.from('sessions').update({ status: 'done', actual_minutes: r.proposed_minutes }).eq(s.group_key ? 'group_key' : 'id', s.group_key || s.id));
    } else if (r.kind === 'remove_student') {
      if (!confirm(`إيقاف ${st?.name || 'الطالب'} مع ${tu?.name || 'المعلمة'}: ${(st?.gender === 'f' ? 'هتتشال من خطتها' : 'هيتشال من خطته')} مع ${tg(tu, 'المعلمة دي، والحصص الجاية معاها', 'المعلم ده، والحصص الجاية معاه')} هتتلغي. تكمل؟`)) return;
      const fut = await q(sb.from('sessions').select('id').eq('student_id', r.student_id).eq('tutor_id', r.tutor_id).eq('status', 'scheduled').gt('scheduled_at', new Date().toISOString()));
      if (fut.length) await q(sb.from('sessions').update({ status: 'cancelled_by_tutor', cancel_reason: 'اعتذار عن الطالب', cancel_note: r.reason || null, cancelled_at: new Date().toISOString(), cancelled_by_user: currentUser.id, cancel_scope: 'permanent' }).in('id', fut.map(x => x.id)));
      await q(sb.from('student_subjects').update({ tutor_id: null, tutor_rate_egp: null, meeting_link: null }).eq('student_id', r.student_id).eq('tutor_id', r.tutor_id));
      await decideRequest(r, 'approved', fut.length ? `اتلغت ${fut.length} حصة جاية` : null);
      showToast(`تم ✓${fut.length ? ` واتلغت ${fut.length} حصة جاية` : ''} — دوّر على معلمة بديلة للطالب`); await refreshAll(); return openTutorRequests();
    }
    await decideRequest(r, 'approved');
    showToast(`اتوافق ✓ ${tg(tu, 'واتبلغت المعلمة', 'واتبلغ المعلم')}`); await refreshAll(); openTutorRequests();
  } catch (e) { showToast(dbError(e), true); }
}

/* ============================================================
   قائمة إجراءات الحصة (⋯)
   ============================================================ */
/* سجل الحصة: كل تغيير اتعمل عليها + تقارير المعلم — مش بيتمسح حتى لو الحصة اتلغت أو اتمسحت */
const SE_STATUS = { scheduled: 'مجدولة', in_progress: 'جارية', done: 'تمت', cancelled_by_student: 'ملغاة من الطالب', cancelled_by_tutor: 'ملغاة من المعلم', cancelled_by_academy: 'ملغاة من الأكاديمية' };
function seLine(e) {
  const d = e.detail || {}, st = x => SE_STATUS[x] || x || '', tn = id => byId(state.tutors, id)?.name || '—';
  const dt = x => x ? `${fmtShortDate(x)} ${timeStr(new Date(x))}` : '';
  switch (e.event) {
    case 'request': return `📨 طلبت الحصة من البوابة${d.reason ? `: «${esc(d.reason)}»` : ''}${d.approved_by ? ` — وافق ${esc(d.approved_by)}${d.approved_at ? ' ' + ago(d.approved_at) : ''}` : ''}`;
    case 'created': return `➕ اتسجلت — ${dt(d.at)} · ${durLabel(d.min)} · ${esc(tn(d.tutor))}${d.note ? `<div class="sub small">📝 ${esc(d.note)}</div>` : ''}`;
    case 'report': return d.attended === false ? `📝 <b class="neg">التقرير: ماتعملتش — ${esc(missText(d))}</b>${d.note ? ` — «${esc(d.note)}»` : ''}`
      : `📝 التقرير: اتعملت${d.minutes ? ' ' + durLabel(d.minutes) : ''}${d.note ? ` — «${esc(d.note)}»` : ''}${d.edit ? ' <span class="sub">(تعديل)</span>' : ''}`;
    case 'status': return `🔄 ${e.old_status ? st(e.old_status) + ' ← ' : ''}<b>${st(e.new_status)}</b>${d.actual ? ' · ' + durLabel(d.actual) : ''}${d.reason ? ` — ${esc(d.reason)}` : ''}${d.note ? `<div class="sub small">📝 ${esc(d.note)}</div>` : ''}${d.prev_reason || d.prev_note ? `<div class="sub small">كان: ${esc([d.prev_reason, d.prev_note].filter(Boolean).join(' — '))}</div>` : ''}`;
    case 'moved': return `🔁 الميعاد اتغير: ${dt(d.from)} ← <b>${dt(d.to)}</b>`;
    case 'duration': return `⏱ المدة: ${d.to != null ? `${durLabel(d.from)} ← <b>${durLabel(d.to)}</b>` : ''}${d.actual_to != null || d.actual_from != null ? ` الفعلية: ${d.actual_from ? durLabel(d.actual_from) : '—'} ← <b>${d.actual_to ? durLabel(d.actual_to) : '—'}</b>` : ''}`;
    case 'tutor': return `👩‍🏫 المعلم اتغير: ${esc(tn(d.from))} ← <b>${esc(tn(d.to))}</b>`;
    case 'deleted': return `🗑 <b class="neg">الحصة اتمسحت</b>`;
    default: return esc(e.event);
  }
}
async function openSessionLog(id) {
  const s = findSession(id), v = s ? sessionView(s) : {};
  openModal(`🕘 سجل الحصة${v.st ? ' — ' + esc(v.st.name) : ''}`, '<div class="empty">بيحمّل…</div>');
  try {
    const ev = await q(sb.from('session_events').select('*').eq('session_id', id).order('at'));
    document.getElementById('modal-body').innerHTML = `<p class="sub">كل اللي حصل للحصة دي بالترتيب — مش بيتمسح، فلو حصلت لخبطة بعدين نرجعله.</p>
      <div class="list">${ev.map(e => `<div class="card item"><div class="small">${seLine(e)}</div>
        <div class="sub small">${esc(e.by_name || '—')} · ${fmtShortDate(e.at)} ${timeStr(new Date(e.at))}${e.detail?.backfill ? ' · (من البيانات القديمة)' : ''}</div></div>`).join('') || '<div class="empty">مفيش سجل للحصة دي</div>'}</div>`;
  } catch (e) { document.getElementById('modal-body').innerHTML = `<div class="empty">${esc(e.message || String(e))}</div>`; }
}
function openSessionActions(id) {
  const s = findSession(id); if (!s) return;
  if (s.group_key) return openGroupActions(s.group_key);
  const v = sessionView(s), open = s.status === 'scheduled' || s.status === 'in_progress', cancelled = s.status.startsWith('cancelled');
  const I = jsq(id);
  const a = (icon, label, fn, cls = '') => `<button class="wk-row ${cls}" onclick="closeModal(); ${fn}"><span>${icon}</span><span><b>${label}</b></span><span></span></button>`;
  openModal(`${v.st?.name || ''} · ${timeStr(new Date(s.scheduled_at))}`, `<div class="list">
    ${s.status === 'scheduled' ? a('▶', 'الحصة بدأت', `setStatus(${I},'in_progress')`) : ''}
    ${open ? a('🔁', 'تأجيل / تغيير المعاد أو المعلمة (مرة / مؤقت / دايم)', `openReschedule(${I})`) : ''}
    ${open ? a('✖', 'إلغاء…', `openCancel(${I})`) : ''}
    ${s.status === 'done' ? a('⏱', 'تعديل المدة الفعلية', `openDone(${I})`) : ''}
    ${cancelled ? a('📅', 'حجز حصة تعويضية', `openSessionForm(null, {student_id:${jsq(s.student_id)}, tutor_id:${jsq(s.tutor_id)}, subject:${jsq(s.subject || '')}, makeup_of:${I}, duration:${s.duration_minutes || 60}})`) : ''}
    ${s.status === 'done' || cancelled ? a('↺', 'إرجاع لمجدولة', `setStatus(${I},'scheduled')`) : ''}
    ${a('✏️', 'تعديل الحصة', `openSessionForm(${I})`)}
    ${a('🔁', 'مهمة ترحيل', `openRelayForm({student_id:${jsq(s.student_id)}, session_id:${I}, tutor_id:${jsq(s.tutor_id)}})`)}
    ${a('🔔', tg(byId(state.tutors, s.tutor_id), 'فكّر المعلمة بحاجة (يظهرلها في التطبيق)', 'فكّر المعلم بحاجة (يظهرله في التطبيق)'), `openTutorNudge({tutor_id:${jsq(s.tutor_id)}, session_id:${I}})`)}
    ${a('🕘', 'سجل الحصة (مين عمل إيه وإمتى)', `openSessionLog(${I})`)}
    ${a('🎒', 'ملف الطالب', `openStudentProfile(${jsq(s.student_id)})`)}
    ${a('📋', 'جدول الطالب', `openSchedule('student', ${jsq(s.student_id)})`)}
    ${a('📋', 'جدول المعلم', `openSchedule('tutor', ${jsq(s.tutor_id)})`)}
    ${isAdmin ? a('🗑', 'حذف الحصة', `deleteSession(${I})`, 'danger-row') : ''}
  </div>`);
}

/* ============================================================
   الحصص التجريبية: النتيجة والمتابعة
   ============================================================ */
const TRIAL_OUT = {
  converted: { l: '✅ هيكمل مع المعلمة', short: 'اشترك', cls: 'b-done' },
  another_tutor: { l: '🔄 هيجرب معلمة تانية', short: 'هيجرب تانية', cls: 'b-pending' },
  switched: { l: '✅ كمّل مع معلمة تانية', short: 'كمّل مع معلمة تانية', cls: 'b-done' },
  thinking: { l: '🤔 لسه بيفكر', short: 'بيفكر', cls: 'b-scheduled' },
  lost: { l: '❌ مش هيحجز', short: 'مش هيحجز', cls: 'b-cancel' },
};
const TRIAL_REASONS = {
  another_tutor: ['أسلوب المعلمة', 'مستوى الشرح', 'الطالب مش مرتاح', 'المواعيد', 'أخرى'],
  switched: ['أسلوب المعلمة', 'مستوى الشرح', 'الطالب مش مرتاح', 'المواعيد', 'أخرى'],
  lost: ['السعر', 'المواعيد مش مناسبة', 'أسلوب / مستوى المعلمة', 'الطالب مش مرتاح', 'مش محتاج دلوقتي', 'لم يرد', 'أخرى'],
};
const trialPending = s => s.kind === 'trial' && s.status === 'done' && (!s.trial_outcome || s.trial_outcome === 'thinking' || (s.trial_outcome === 'switched' && !s.trial_outcome_reason));
function trialOutcomeLine(s) {
  if (s.kind !== 'trial' || s.status !== 'done') return '';
  if (!s.trial_outcome) return `<div class="cancel-info mt" style="background:var(--warn-soft);color:var(--warn)">🧪 نتيجة التجربة لسه ماتسجلتش</div>`;
  const o = TRIAL_OUT[s.trial_outcome];
  return `<div class="cancel-info mt"><span class="badge ${o.cls}">${o.short}${s.trial_outcome === 'switched' && s.trial_switched_to ? ': ' + esc(byId(state.tutors, s.trial_switched_to)?.name || '') : ''}</span>${s.trial_outcome_reason ? ' · ' + esc(s.trial_outcome_reason) : ''}${s.trial_outcome_note ? ' — ' + esc(s.trial_outcome_note) : ''}</div>`;
}
function openTrialOutcome(id) {
  const s = findSession(id); if (!s) return;
  const { st, fam, tu } = sessionView(s);
  const to = { out: s.trial_outcome || '', reason: s.trial_outcome_reason || '', note: s.trial_outcome_note || '', other: s.trial_switched_to || (plansOf(s.student_id).find(p => norm(p.subject) === norm(s.subject) && p.tutor_id && p.tutor_id !== s.tutor_id) || {}).tutor_id
    || (allLoadedSessions().find(x => x.student_id === s.student_id && x.tutor_id !== s.tutor_id && x.kind !== 'trial' && norm(x.subject) === norm(s.subject) && sStart(x) > sStart(s)) || {}).tutor_id || '' };
  window._to = to;
  const feedback = `السلام عليكم ورحمة الله 🌷
نتمنى تكون الحصة التجريبية${s.subject ? ` (${s.subject})` : ''} عجبت ${st?.name || ''} 😊
يسعدنا نعرف رأيكم في الحصة و${tg(tu, 'المعلمة', 'المعلم')}: تحبوا نكمل ونثبّت مواعيد أسبوعية مناسبة ليكم؟
ولو حابين تجربوا معلمة تانية مفيش أي مشكلة.
${SIGN_F}`;
  const render = () => {
    const reasons = TRIAL_REASONS[to.out] || [];
    document.getElementById('modal-body').innerHTML = `
      <div class="sub small mb">${esc(st?.name || '')} · ${esc(s.subject || '')} · ${esc(tu?.name || '')} · ${fmtShortDate(s.scheduled_at)}</div>
      ${msgBlock('📲 اسأل الأسرة عن رأيها', feedback, { group: fam?.whatsapp_group, phone: fam?.whatsapp, country: fam?.country, editFamily: fam?.id })}
      <div class="field mt"><label>النتيجة</label><div class="seg-wrap">
        ${Object.entries(TRIAL_OUT).map(([k, o]) => `<button type="button" class="chip ${to.out === k ? 'active' : ''}" onclick="_to.out='${k}'; _to.reason=''; _toRender()">${o.l}</button>`).join('')}
      </div></div>
      ${to.out === 'switched' ? `<div class="field"><label>كمّل مع مين؟</label><select class="input" onchange="_to.other=this.value"><option value="">اختار المعلمة…</option>${state.tutors.filter(t => t.id !== s.tutor_id).map(t => `<option value="${esc(t.id)}" ${to.other === t.id ? 'selected' : ''}>${esc(tutLabel(t))}</option>`).join('')}</select></div>` : ''}
      ${reasons.length ? `<div class="field"><label>${to.out === 'lost' ? 'السبب' : to.out === 'switched' ? 'ليه مكمّلش مع المعلمة دي؟' : 'ليه عايز يغيّر؟'}</label><div class="chips" style="margin:0">
        ${reasons.map(r => `<button type="button" class="chip ${to.reason === r ? 'active' : ''}" onclick="_to.reason=${esc(JSON.stringify(r))}; _toRender()">${r}</button>`).join('')}</div></div>` : ''}
      <div class="field"><label>ملاحظة (اختياري)</label><input class="input" id="to-note" value="${esc(to.note)}" oninput="_to.note=this.value" placeholder="مثال: عايز مواعيد بعد 6 مساءً"></div>
      <div id="form-error" class="err hidden"></div>
      <div class="modal-foot"><button class="btn btn-brand" id="form-submit" onclick="_saveTrial()">حفظ${to.out === 'converted' ? ' وتثبيت المواعيد' : to.out === 'another_tutor' ? ' وحجز تجربة تانية' : ''}</button>
        <button class="btn btn-ghost" onclick="closeModal()">بعدين</button></div>`;
  };
  window._toRender = render;
  openModal('🧪 نتيجة الحصة التجريبية', '');
  render();
  window._saveTrial = () => runSubmit(async () => {
    if (!to.out) return formError('اختار النتيجة');
    if ((to.out === 'lost') && !to.reason) return formError('اختار السبب — مهم عشان نعرف ليه بنخسر طلاب');
    if (to.out === 'switched' && !to.reason) return formError('اختار ليه اتغيّر المعلم — عشان نعرف لو المشكلة في المعلم ولا المواعيد');
    if (to.out === 'switched' && !to.other) return formError('اختار المعلمة اللي كمّل معاها');
    await q(sb.from('sessions').update({ trial_outcome: to.out, trial_outcome_reason: to.reason || null, trial_outcome_note: to.note || null,
      trial_switched_to: to.out === 'switched' ? to.other : null, trial_outcome_at: new Date().toISOString() }).eq('id', s.id));
    if (to.out === 'switched' && s.subject) { // خطة الطالب للمادة دي بقت مع المعلمة الجديدة
      const pl = plansOf(s.student_id).filter(p => norm(p.subject) === norm(s.subject));
      if (!pl.length) await q(sb.from('student_subjects').insert({ student_id: s.student_id, subject: s.subject, tutor_id: to.other }));
      else if (pl[0].tutor_id !== to.other) await q(sb.from('student_subjects').update({ tutor_id: to.other, tutor_rate_egp: null }).eq('id', pl[0].id));
    }
    if (to.out === 'converted' && s.subject) {
      const pl = plansOf(s.student_id).filter(p => norm(p.subject) === norm(s.subject));
      if (!pl.length) await q(sb.from('student_subjects').insert({ student_id: s.student_id, subject: s.subject, tutor_id: s.tutor_id }));
      else if (!pl[0].tutor_id || pl[0].tutor_id !== s.tutor_id) await q(sb.from('student_subjects').update({ tutor_id: s.tutor_id }).eq('id', pl[0].id));
    }
    await refreshAll();
    if (to.out === 'converted') {
      showToast(`✓ ${st?.name || ''} اشترك مع ${tu?.name || ''} — حدد المواعيد الثابتة`);
      openSessionForm(null, { student_id: s.student_id, tutor_id: s.tutor_id, subject: s.subject || '', kind: 'regular' });
    } else if (to.out === 'another_tutor') {
      showToast('اختار المعلمة التانية للتجربة');
      openSessionForm(null, { student_id: s.student_id, subject: s.subject || '', kind: 'trial' });
    } else { closeModal(); showToast('تم الحفظ ✓'); }
  });
}
function openPendingTrials() {
  const list = state.pendingTrials || [];
  openModal(`تجريبية مستنية نتيجة (${list.length})`, `<p class="sub">حصص تجريبية خلصت ولسه ماتعرفناش الطالب هيكمل ولا لأ. تابع مع الأسرة وسجّل النتيجة.<br><span class="small">لو الطالب أخد حصة عادية بعد التجربة في نفس المادة، النتيجة بتتسجل لوحدها: مع نفس المعلم = كمّل ✅، مع معلم تاني = كمّل مع معلم تاني (ومحتاجين نعرف ليه اتغيّر).</span></p>
    <div class="list">${list.map(s => { const v = sessionView(s); return `<div class="card item"><div class="item-head"><div><b>${esc(v.st?.name || '')}</b> <span class="sub small">${esc(v.fam?.name || '')}</span>
      <div class="small">${esc(s.subject || '')} · ${esc(v.tu?.name || '')} · ${ago(s.scheduled_at)}</div></div>
      ${s.trial_outcome === 'thinking' ? '<span class="badge b-scheduled">بيفكر</span>' : s.trial_outcome === 'switched' ? `<span class="badge b-done">كمّل مع ${esc(byId(state.tutors, s.trial_switched_to)?.name || 'معلم تاني')}</span>` : ''}</div>
      <div class="actions"><button class="btn btn-brand sm" onclick="openTrialOutcome(${jsq(s.id)})">${s.trial_outcome === 'switched' ? '❓ ليه اتغيّر المعلم؟' : '🧪 سجّل النتيجة'}</button></div></div>`; }).join('') || '<div class="empty">مفيش 👌</div>'}</div>`);
}
function trialReportHtml(rows) {
  const trials = rows.filter(s => s.kind === 'trial' && s.status === 'done');
  if (!trials.length) return '';
  const by = k => trials.filter(s => s.trial_outcome === k).length;
  const conv = by('converted'), sw = by('switched'), other = by('another_tutor'), lost = by('lost'), pend = trials.length - conv - sw - other - lost;
  const decided = conv + sw + other + lost, stayed = conv + sw; // اللي كمّل مع معلمة تانية فضل مع الأكاديمية
  const cost = trials.reduce((a, s) => a + charges(s).tut, 0);
  const perTutor = {};
  trials.forEach(s => { const x = perTutor[s.tutor_id] ||= { n: 0, c: 0, o: 0, l: 0 }; x.n++; if (s.trial_outcome === 'converted') x.c++; if (['another_tutor', 'switched'].includes(s.trial_outcome)) x.o++; if (s.trial_outcome === 'lost') x.l++; });
  const tRows = Object.entries(perTutor).map(([id, x]) => ({ t: byId(state.tutors, id), x, rate: (x.c + x.o + x.l) ? x.c / (x.c + x.o + x.l) : null }))
    .filter(r => r.t).sort((a, b) => (b.rate ?? -1) - (a.rate ?? -1) || b.x.n - a.x.n);
  const reasons = {}; trials.filter(s => ['lost', 'another_tutor', 'switched'].includes(s.trial_outcome)).forEach(s => { const k = s.trial_outcome_reason || 'بدون سبب'; reasons[k] = (reasons[k] || 0) + 1; });
  const rs = Object.entries(reasons).sort((a, b) => b[1] - a[1]);
  return `<div class="section-title"><h2>🧪 الحصص التجريبية</h2></div>
    <div class="kpis">
      <div class="card kpi"><div class="l">تجريبية تمت</div><div class="v num">${trials.length}</div><div class="s">تكلفة المعلمات: ${fmt(cost)} EGP</div></div>
      <div class="card kpi"><div class="l">فضلوا معانا</div><div class="v num ${decided ? (stayed / decided >= .5 ? 'pos' : 'warn-txt') : ''}">${decided ? Math.round(stayed / decided * 100) + '%' : '—'}</div><div class="s">${conv} مع نفس المعلمة${sw ? ` + ${sw} مع معلمة تانية` : ''} من ${decided}</div></div>
      <div class="card kpi"><div class="l">غيّروا المعلمة</div><div class="v num">${other + sw}</div><div class="s">لسه بيجربوا: ${other} · مش هيحجزوا: ${lost}</div></div>
      <div class="card kpi"><div class="l">مستنية نتيجة</div><div class="v num ${pend ? 'warn-txt' : ''}">${pend}</div><div class="s">${pend ? '<a href="javascript:void(0)" onclick="openPendingTrials()">تابعهم ←</a>' : 'كله متسجل ✓'}</div></div>
    </div>
    <div class="grid2 mt">
      <div class="card scrollx"><table><thead><tr><th>المعلمة</th><th>تجارب</th><th>اشترك</th><th>غيّر/مشي</th><th>نسبة الاشتراك</th></tr></thead><tbody>
        ${tRows.map(({ t, x, rate }) => `<tr><td>${esc(t.name)}</td><td class="num">${x.n}</td><td class="num pos">${x.c}</td><td class="num">${x.o + x.l || '—'}</td>
          <td>${rate == null ? '<span class="sub small">لسه</span>' : `<span class="badge ${rate >= .6 ? 'b-done' : rate >= .35 ? 'b-pending' : 'b-now'}">${Math.round(rate * 100)}%</span>`}</td></tr>`).join('')}
      </tbody></table></div>
      <div class="card item"><h3>ليه بنخسر بعد التجربة؟</h3>${rs.length ? bars(rs, Math.max(...rs.map(x => x[1])), 'fill-fam') : '<div class="sub small">مفيش لسه</div>'}</div>
    </div>`;
}

/* 🔒 الواجبات اللي الفحص التلقائي وقّفها (شبهة رقم/حساب/لينك) — المشرف يعدّيها أو يمسحها */
async function openHwReview() {
  try { state.hwFlagged = await q(sb.from('homework_submissions').select('*').eq('scan_status', 'flagged').order('submitted_at')); } catch (e) {}
  const L = state.hwFlagged || []; renderAttention();
  if (!L.length) return openModal('🔒 مراجعة الواجبات', '<div class="empty">مفيش واجبات موقوفة ✓</div><div class="modal-foot"><button class="btn btn-ghost" onclick="closeModal()">تمام</button></div>');
  const sess = {}; try { (await q(sb.from('sessions').select('id,subject,scheduled_at,tutor_id,student_id').in('id', L.map(h => h.session_id)))).forEach(s => sess[s.id] = s); } catch (e) {}
  openModal('🔒 واجبات اتوقفت', `<div class="sub small mb">الفحص التلقائي لقى في الواجبات دي حاجة شبه رقم تليفون / حساب / لينك / طلب تواصل. مش هتوصل للمعلم غير لما تعدّيها انت.</div>
    ${L.map(h => { const s = sess[h.session_id] || {}, st = byId(state.students, h.student_id), tu = byId(state.tutors, h.tutor_id);
      return `<div class="card item mb"><div class="item-head"><div><b>${esc(st?.name || '')}</b> → ${esc(tu?.name || '')} <span class="sub small">· ${esc(s.subject || '')} · ${s.scheduled_at ? fmtDate(s.scheduled_at) : ''}${h.via === 'supervisor' ? ' · رفعه الإشراف' : ''}</span>
        <div class="neg small mt">🔒 ${esc(h.scan_note || '')}</div>${h.note ? `<div class="small">💬 ${esc(h.note)}</div>` : ''}</div></div>
        <div id="hwr-${h.id}" class="t-hw-files mt"><button class="btn btn-ghost sm" onclick="hwReviewFiles(${jsq(h.id)})">👀 افتح الملفات (${(h.files || []).length})</button></div>
        <div class="row-gap mt" style="flex-wrap:wrap"><button class="btn btn-ok sm" onclick="hwReviewDecide(${jsq(h.id)}, 'approve')">✓ سليم — وصّله للمعلم</button>
          <button class="btn btn-ghost sm" onclick="hwReviewDecide(${jsq(h.id)}, 'remove')">🗑 امسحه (الطالب يرفع تاني)</button></div></div>`; }).join('')}
    <div class="modal-foot"><button class="btn btn-ghost" onclick="closeModal()">إغلاق</button></div>`);
}
async function hwReviewFiles(id) {
  const h = (state.hwFlagged || []).find(x => x.id === id), el = document.getElementById('hwr-' + id); if (!h || !el) return;
  try { const { data, error } = await sb.storage.from('homework').createSignedUrls(h.files || [], 3600); if (error) throw error;
    el.innerHTML = (data || []).map(f => !f.signedUrl ? '' : /\.(mp3|m4a|aac|webm|ogg|wav|mp4)$/i.test(f.path || '') ? `<audio controls src="${esc(f.signedUrl)}" style="width:100%"></audio>`
      : /\.pdf$/i.test(f.path || '') ? `<a class="btn btn-ghost sm" target="_blank" rel="noopener" href="${esc(f.signedUrl)}">📄 افتح الملف</a>` : `<a href="${esc(f.signedUrl)}" target="_blank" rel="noopener"><img src="${esc(f.signedUrl)}" alt="واجب"></a>`).join('');
  } catch (e) { showToast(dbError(e), true); }
}
async function hwReviewDecide(id, act) {
  const h = (state.hwFlagged || []).find(x => x.id === id); if (!h) return;
  if (act === 'remove' && !confirm('هيتمسح الملف نهائي والطالب هيقدر يرفع تاني. تمام؟')) return;
  try {
    if (act === 'approve') await q(sb.from('homework_submissions').update({ scan_status: 'approved', scan_note: (h.scan_note || '') + ' · عدّاه الإشراف' }).eq('id', id));
    else { if ((h.files || []).length) await sb.storage.from('homework').remove(h.files);
      await q(sb.from('homework_submissions').update({ scan_status: 'removed', files: [], status: 'open', scan_note: (h.scan_note || '') + ' · اتمسح' }).eq('id', id)); }
    state.hwFlagged = (state.hwFlagged || []).filter(x => x.id !== id);
    showToast(act === 'approve' ? 'اتعدّى ✓ — وصل للمعلم' : 'اتمسح ✓'); openHwReview();
  } catch (e) { showToast(dbError(e), true); }
}

/* أسباب تغيير المعاد — اختيارات بدل كتابة */
const RS_REASONS = ['طلب ولي الأمر', 'امتحانات / مذاكرة', 'سفر', 'مرض الطالب', 'ظرف عند المعلم', 'تعارض مواعيد', 'مشكلة إنترنت / كهرباء', 'إجازة رسمية', 'تنظيم الجدول'];
function rsReasonChips(v, R, re) {
  const other = R.reason && !RS_REASONS.includes(R.reason);
  const set = x => `${v}._oth=false; ${v}.reason=${esc(JSON.stringify(x))}; ${re}()`;
  return `<div class="chips" style="margin:0">${RS_REASONS.map(r => `<button type="button" class="chip ${R.reason === r ? 'active' : ''}" onclick="${set(R.reason === r ? '' : r)}">${r}</button>`).join('')}<button type="button" class="chip ${other || R._oth ? 'active' : ''}" onclick="${v}._oth=true; ${v}.reason=''; ${re}()">أخرى ✏️</button></div>${other || R._oth ? `<input class="input mt" value="${esc(R.reason)}" oninput="${v}.reason=this.value" placeholder="اكتب السبب">` : ''}`;
}
