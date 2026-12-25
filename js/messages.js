// js/messages.js — تنبيهات الحصص، شريط "محتاج انتباهك"، الرسائل الجاهزة، أسماء الجروبات، التأجيل، التصدير، التقارير، ملف الطالب، البحث، الإعدادات والنسخ الاحتياطية
// (جزء من app.js القديم — الملفات بتتحمّل بالترتيب في index.html وكلها بتشارك نفس النطاق العام)
/* ============================================================
   تنبيهات الحصص (والصفحة مفتوحة)
   ============================================================ */
let alertsOn = false, alertTimer = null;
const alerted = new Set();
function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.35, 0.7].forEach(t => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'square'; o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.25, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.3);
      o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.3);
    });
  } catch (e) {}
}
async function toggleInPageAlerts() {
  alertsOn = !alertsOn;
  try { localStorage.setItem('ostaz_alerts', alertsOn ? '1' : '0'); } catch (e) {}
  if (alertsOn) { beep(); startAlerts(); showToast('صوت التنبيه شغال طول ما اللوحة مفتوحة'); }
  else { clearInterval(alertTimer); showToast('تم إيقاف صوت التنبيه'); }
  openAlertsPanel();
}

/* ----- إشعارات حقيقية (Web Push) — بتوصل والتطبيق مقفول ----- */
const VAPID_PUBLIC = 'BNg8dUDp2rzXqgQHiFpGdVOpnISXlN-0HO36wH9C9_ENwGFm0zi7KApfg_D4KmdhGJDVc0L4TQrzzdCiciFJgzs';
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isAndroid = /Android/i.test(navigator.userAgent);
const isBrave = () => !!navigator.brave;
const ANDROID_HELP = `<details class="mt" open><summary><b>📱 أندرويد: عشان التنبيه يوصل والموبايل مقفول</b></summary>
  <ol class="steps small">
    <li>استخدم <b>Google Chrome</b>. لو بتستخدم <b>Brave</b>: افتح brave://settings/privacy وفعّل <b>"Use Google services for push messaging"</b>، وإلا الإشعارات مش هتوصل خالص.</li>
    <li>ثبّت اللوحة: قائمة Chrome <b>⋮</b> ← <b>"إضافة إلى الشاشة الرئيسية" / Install app</b>، وافتحها من الأيقونة.</li>
    <li>الإعدادات ← التطبيقات ← <b>Chrome</b> ← الإشعارات: مسموح، وخلي إشعارات موقع اللوحة على <b>"تنبيه / صوت"</b> مش "صامت".</li>
    <li>الإعدادات ← التطبيقات ← <b>Chrome</b> ← البطارية: <b>"غير مقيّد / Unrestricted"</b> (مهم جداً في شاومي، أوبو، ريلمي، هواوي، سامسونج).</li>
    <li>شاومي/ريدمي: فعّل <b>"التشغيل التلقائي / Autostart"</b> لـ Chrome. سامسونج: شيل Chrome من <b>"التطبيقات النائمة"</b>.</li>
    <li>اتأكد إن "عدم الإزعاج" مقفول، وبعدها جرّب زرار <b>"تجربة والتطبيق مقفول"</b> واقفل الشاشة.</li>
  </ol></details>`;
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
function b64uToUint8(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
  const bin = atob(s); return Uint8Array.from(bin, c => c.charCodeAt(0));
}
let swReg = null;
async function registerSW() {
  if (!('serviceWorker' in navigator)) return null;
  try { swReg = await navigator.serviceWorker.register('sw.js'); return swReg; } catch (e) { console.warn('SW register failed', e); return null; }
}
async function currentPushSub() {
  if (!pushSupported()) return null;
  const reg = swReg || await navigator.serviceWorker.getRegistration();
  return reg ? reg.pushManager.getSubscription() : null;
}
async function refreshAlertIcon() {
  const sub = await currentPushSub().catch(() => null);
  const on = !!sub && Notification.permission === 'granted';
  document.getElementById('btn-alerts').textContent = on ? '🔔' : '🔕';
  return on;
}
async function enablePush() {
  const btn = document.getElementById('push-enable'); if (btn) btn.disabled = true;
  try {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') { showToast('لازم تسمح بالإشعارات عشان توصلك التنبيهات', true); return openAlertsPanel(); }
    const reg = swReg || await registerSW();
    await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToUint8(VAPID_PUBLIC) });
    const j = sub.toJSON();
    await q(sb.from('push_subscriptions').upsert({ user_id: currentUser.id, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, user_agent: navigator.userAgent.slice(0, 200) }, { onConflict: 'endpoint' }));
    showToast('تم تفعيل الإشعارات على الجهاز ده ✓');
    await sendTestPush(true);
  } catch (e) {
    const m = String(e.message || e);
    if (/push service|Registration failed|AbortError/i.test(m) && (isBrave() || isAndroid)) {
      showToast(isBrave() ? 'Brave قافل خدمة الإشعارات: فعّل "Use Google services for push messaging" من brave://settings/privacy أو استخدم Chrome' : 'خدمة الإشعارات مش متاحة: اتأكد إن Google Play Services شغالة أو جرّب Chrome', true);
    } else showToast('تعذر التفعيل: ' + m, true);
  }
  finally { await refreshAlertIcon(); openAlertsPanel(); }
}
async function disablePush() {
  try {
    const sub = await currentPushSub();
    if (sub) { await sb.from('push_subscriptions').delete().eq('endpoint', sub.endpoint); await sub.unsubscribe(); }
    showToast('تم إيقاف الإشعارات على الجهاز ده');
  } catch (e) { showToast(dbError(e), true); }
  if (typeof T !== 'undefined' && T.me) return;
  await refreshAlertIcon(); openAlertsPanel();
}
async function sendTestPush(quiet) {
  try {
    const { data, error } = await sb.functions.invoke('session-alerts', { body: { action: 'test' } });
    if (error) throw error;
    if (!quiet) showToast(data.sent ? `اتبعت إشعار تجريبي لـ ${data.sent} جهاز ✓ اقفل التطبيق واستناه` : 'مفيش أجهزة مفعّل عليها الإشعارات لحسابك', !data.sent);
    return data;
  } catch (e) { if (!quiet) showToast('فشل الإرسال التجريبي: ' + (e.message || e), true); }
}
async function delayedTestPush() {
  try {
    await q(sb.from('push_test_requests').insert({}));
    closeModal();
    showToast('اقفل الموبايل دلوقتي 🔒 — الإشعار هيوصل خلال دقيقة لدقيقتين');
  } catch (e) { showToast(dbError(e), true); }
}
/* ----- منبه بصوت عالي عبر تطبيق ntfy (مجاني) ----- */
async function loadAlarm() { try { return (await q(sb.from('alarm_channels').select('*').eq('user_id', currentUser.id)))[0] || null; } catch (e) { return null; } }
function newAlarmTopic() { const a = crypto.getRandomValues(new Uint8Array(18)); return 'ostaz-' + [...a].map(b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join(''); }
async function enableAlarm() {
  try { await q(sb.from('alarm_channels').insert({ user_id: currentUser.id, ntfy_topic: newAlarmTopic(), enabled: true })); await openAlertsPanel(); document.getElementById('alarm-box')?.scrollIntoView({ block: 'start' }); }
  catch (e) { showToast(dbError(e), true); }
}
async function setAlarmEnabled(v) {
  try { await q(sb.from('alarm_channels').update({ enabled: v }).eq('user_id', currentUser.id)); await openAlertsPanel(); } catch (e) { showToast(dbError(e), true); }
}
async function testAlarm(delay) {
  showToast(delay ? 'اقفل الموبايل دلوقتي 🔒 — هيرن خلال 20 ثانية' : 'جاري الإرسال…');
  try {
    const { data, error } = await sb.functions.invoke('session-alerts', { body: { action: 'alarm_test', delay } });
    if (error) throw error;
    const ok = (data.sent || []).some(r => r.status >= 200 && r.status < 300);
    if (!delay || !ok) showToast(ok ? 'اتبعت ✓ لو ماسمعتش حاجة راجع إنك مشترك في القناة في تطبيق ntfy' : 'فشل الإرسال — جرّب تاني', !ok);
  } catch (e) { showToast('فشل الإرسال: ' + (e.message || e), true); }
}
function alarmHtml(ch) {
  const help = `<p class="sub small" style="margin:0 0 8px">تنبيه إضافي من تطبيق <b>ntfy</b> المجاني بيرن بصوت عالي قبل الحصة بـ 15 دقيقة وعند بدايتها، حتى والموبايل مقفول وبعيد عنك. على أندرويد ممكن يفضل يرن زي المنبه لحد ما تفتحه.</p>`;
  if (!ch) return `<div id="alarm-box"><b>🔊 منبه بصوت عالي (مجاني)</b>${help}<button class="btn btn-brand sm" onclick="enableAlarm()">تفعيل المنبه</button></div>`;
  const t = ch.ntfy_topic;
  return `<div id="alarm-box"><div class="item-head"><b>🔊 منبه بصوت عالي (ntfy)</b>
      <span class="badge ${ch.enabled ? 'b-done' : 'b-cancel'}">${ch.enabled ? (ch.last_ok_at ? 'شغال' : 'مستني الاشتراك') : 'متوقف'}</span></div>${help}
    <ol class="steps small">
      <li>نزّل تطبيق <b>ntfy</b>: ${isIOS ? '' : '<a href="https://play.google.com/store/apps/details?id=io.heckel.ntfy" target="_blank" rel="noopener">أندرويد (Google Play)</a>'}${!isIOS && !isAndroid ? ' · ' : ''}${isAndroid ? '' : '<a href="https://apps.apple.com/app/ntfy/id1625396347" target="_blank" rel="noopener">آيفون (App Store)</a>'}</li>
      <li>اشترك في قناتك: ${isAndroid ? `<a class="btn btn-ghost sm" href="ntfy://ntfy.sh/${esc(t)}">فتح في ntfy واشتراك</a> أو ` : ''}افتح ntfy ودوس <b>+</b> والصق اسم القناة ده:
        <div class="row-gap mt"><code dir="ltr" style="user-select:all;padding:4px 8px;border-radius:6px;background:var(--bg)">${esc(t)}</code>
        <button class="btn btn-ghost sm" onclick="copyText(${jsq(t)}, 'تم نسخ اسم القناة ✓')">نسخ</button></div></li>
      ${isIOS ? `<li>لما يسألك اسمح بالإشعارات، ومن إعدادات الآيفون ← الإشعارات ← ntfy فعّل <b>الأصوات</b> و<b>Time Sensitive</b>.</li>`
        : `<li>في ntfy: ⋮ ← <b>Settings</b> ← Notifications ← فعّل <b>"Keep alerting for highest priority"</b> عشان يفضل يرن لحد ما تفتحه.</li>
           <li>من إعدادات الموبايل ← التطبيقات ← ntfy ← البطارية ← <b>بدون قيود</b>.</li>`}
      <li>جرّب: دوس "تجربة بعد 20 ثانية" واقفل الشاشة.</li>
    </ol>
    <div class="modal-foot" style="flex-wrap:wrap;position:static;padding:8px 0 0">
      <button class="btn btn-brand sm" onclick="testAlarm(20)">🔒 تجربة بعد 20 ثانية</button>
      <button class="btn btn-ghost sm" onclick="testAlarm(0)">رن دلوقتي</button>
      <button class="btn btn-ghost sm" onclick="setAlarmEnabled(${!ch.enabled})">${ch.enabled ? 'إيقاف المنبه' : 'تشغيل المنبه'}</button>
    </div>
    <p class="sub small">اسم القناة سري وخاص بيك — ماتبعتهوش لحد.</p></div>`;
}
async function openAlertsPanel() {
  const on = await refreshAlertIcon();
  const alarmCh = await loadAlarm();
  let body = '';
  if (isIOS && !isStandalone()) {
    body = `<p><b>على الآيفون، الإشعارات بتشتغل بس لو اللوحة متثبتة كتطبيق على الشاشة الرئيسية:</b></p>
      <ol class="steps">
        <li>افتح الرابط ده في <b>Safari</b> (مش Brave ولا Chrome).</li>
        <li>دوس زرار المشاركة <b>⬆︎</b> تحت.</li>
        <li>اختار <b>"إضافة إلى الشاشة الرئيسية" / Add to Home Screen</b> ← إضافة.</li>
        <li>افتح اللوحة من الأيقونة الجديدة وسجّل دخول، وبعدها ادخل هنا ودوس <b>تفعيل الإشعارات</b>.</li>
      </ol>
      <p class="sub small">محتاج iOS 16.4 أو أحدث.</p>
      <div class="modal-foot"><button class="btn btn-ghost" onclick="copyText(location.origin + location.pathname, 'تم نسخ الرابط ✓ الصقه في Safari')">نسخ رابط اللوحة</button></div>`;
  } else if (!pushSupported()) {
    body = `<p>المتصفح ده مش بيدعم الإشعارات في الخلفية. جرّب Chrome على أندرويد أو الكمبيوتر، أو Safari على الآيفون بعد تثبيت اللوحة على الشاشة الرئيسية.</p>${isAndroid ? ANDROID_HELP : ''}`;
  } else if (Notification.permission === 'denied') {
    body = `<p class="neg"><b>الإشعارات مقفولة للوحة دي من إعدادات الجهاز/المتصفح.</b></p>
      <p>${isIOS ? 'افتح الإعدادات ← الإشعارات ← "أستاذ أونلاين" ← فعّل السماح بالإشعارات والأصوات.' : 'دوس على القفل 🔒 جنب الرابط ← الأذونات ← الإشعارات ← سماح، وبعدين حدّث الصفحة.'}</p>${isAndroid ? ANDROID_HELP : ''}`;
  } else if (on) {
    body = `<p class="pos"><b>✓ الإشعارات شغالة على الجهاز ده.</b></p>
      <p class="sub">هيوصلك تنبيه قبل كل حصة بـ 15 دقيقة، وتاني عند موعدها، حتى لو التطبيق مقفول والموبايل مقفول. التنبيه بيوصل لكل المشرفين اللي مفعّلينه.</p>
      <div class="modal-foot" style="flex-wrap:wrap">
        <button class="btn btn-brand" onclick="delayedTestPush()">🔒 تجربة والتطبيق مقفول (بعد دقيقة)</button>
        <button class="btn btn-ghost" onclick="sendTestPush()">إشعار تجريبي الآن</button>
        <button class="btn btn-ghost" onclick="disablePush()">إيقاف على الجهاز ده</button>
      </div>
      ${isIOS ? `<details class="mt"><summary><b>الإشعار مش بيظهر؟</b></summary>
        <ol class="steps small">
          <li>الإعدادات ← الإشعارات ← <b>أستاذ أونلاين</b>: فعّل السماح، وشاشة القفل، والشعارات (Banners)، والأصوات.</li>
          <li>اتأكد إن وضع التركيز (Focus / عدم الإزعاج) مقفول أو إن "أستاذ أونلاين" مسموح له.</li>
          <li>لازم تفتح اللوحة دايماً من <b>الأيقونة على الشاشة الرئيسية</b>، مش من Safari.</li>
          <li>لو لسه مش شغال: دوس "إيقاف على الجهاز ده" وبعدين فعّل تاني.</li>
        </ol></details>` : ''}${isAndroid ? ANDROID_HELP.replace('<details class="mt" open>', '<details class="mt">') : ''}`;
  } else {
    body = `<p>فعّل الإشعارات عشان يوصلك تنبيه <b>قبل كل حصة بـ 15 دقيقة وعند موعدها</b> — حتى والتطبيق مقفول والموبايل مقفول.</p>
      <div class="modal-foot"><button class="btn btn-brand" id="push-enable" onclick="enablePush()">🔔 تفعيل الإشعارات</button></div>
      ${isAndroid && isBrave() ? '<p class="warn-txt small">⚠️ إنت على Brave: قبل التفعيل افتح brave://settings/privacy وفعّل "Use Google services for push messaging".</p>' : ''}${isAndroid ? ANDROID_HELP : ''}`;
  }
  body += `<hr class="sep">${alarmHtml(alarmCh)}`;
  body += `<hr class="sep"><div class="item-head"><div><b>صوت تنبيه واللوحة مفتوحة</b><div class="sub small">صفارة قوية من جوه الصفحة وهي مفتوحة قدامك (إضافي).</div></div>
    <button class="btn ${alertsOn ? 'btn-ok' : 'btn-ghost'} sm" onclick="toggleInPageAlerts()">${alertsOn ? 'شغال' : 'تشغيل'}</button></div>`;
  const np = currentSupervisor?.notify_prefs || {};
  body += `<hr class="sep"><b>إشعارات تانية توصلك إنت</b><div class="sub small mb">خاصة بيك بس — باقي المشرفين بيختاروا لنفسهم. تنبيهات الحصص نفسها شغالة دايماً.</div>
    <div class="list">${NOTIFY_CATS.map(([k, l, sub]) => `<label class="radio"><input type="checkbox" ${np[k] !== false ? 'checked' : ''} onchange="setNotifyPref('${k}', this.checked)"> ${l} <span class="sub small">${sub}</span></label>`).join('')}</div>`;
  openModal('إشعارات الحصص', body);
}
const NOTIFY_CATS = [['requests', '📨 طلبات المعلمين وردودهم', 'وملخص الطلبات المتأخرة'], ['relay', '📎 ملفات ورسايل من المعلمين للأسر', ''], ['claims', '💳 إيصالات دفع من أولياء الأمور', ''],
  ['joined', '🎉 معلم دخل البوابة', ''], ['followup', '⚠️ طالب محتاج متابعة حصتين ورا بعض', ''], ['storage', '📦 تحذير مساحة قاعدة البيانات', '']];
async function setNotifyPref(k, on) {
  const p = { ...(currentSupervisor?.notify_prefs || {}) }; if (on) delete p[k]; else p[k] = false;
  try { const { error } = await sb.rpc('supervisor_set_notify_prefs', { p }); if (error) throw error; currentSupervisor.notify_prefs = p; showToast(on ? 'هيوصلك ✓' : 'مش هيوصلك تاني'); }
  catch (e) { showToast(dbError(e), true); }
}
function startAlerts() {
  clearInterval(alertTimer);
  loadUpcomingForAlerts().then(checkAlerts).catch(() => {});
  alertTimer = setInterval(() => { checkAlerts(); }, 30000);
  if (!window._alertReload) window._alertReload = setInterval(() => { if (alertsOn) loadUpcomingForAlerts().catch(() => {}); }, 5 * 60000);
}
function checkAlerts() {
  if (!alertsOn) return;
  const now = Date.now();
  (state.alertSessions || []).forEach(s => {
    if (s.status !== 'scheduled') return;
    const t = new Date(s.scheduled_at).getTime();
    const { st, tu } = sessionView(s);
    [[15, 'بعد 15 دقيقة'], [0, 'دلوقتي']].forEach(([mins, label]) => {
      const key = s.id + ':' + mins;
      const at = t - mins * 60e3;
      if (now >= at && now < at + 5 * 60e3 && !alerted.has(key)) {
        alerted.add(key);
        const msg = `حصة ${st?.name || ''} مع ${tu?.name || ''} ${label}`;
        beep(); showToast('⏰ ' + msg);
      }
    });
  });
}

/* ============================================================
   شريط "محتاج انتباهك" أعلى الجدول
   ============================================================ */
async function loadAttention() {
  const now = new Date();
  state.unrecorded = await q(sb.from('sessions').select('*').in('status', ['scheduled', 'in_progress'])
    .gte('scheduled_at', new Date(now.getTime() - 21 * 864e5).toISOString())
    .lte('scheduled_at', now.toISOString()).order('scheduled_at'));
  state.unrecorded = state.unrecorded.filter(needsConfirm);
  const todayEnd = parseDay(todayStr()); todayEnd.setDate(todayEnd.getDate() + 1);
  const nxt = await q(sb.from('sessions').select('*').eq('status', 'scheduled')
    .gte('scheduled_at', now.toISOString()).lt('scheduled_at', todayEnd.toISOString()).order('scheduled_at').limit(1));
  state.nextSession = nxt[0] || null;
  try { state.tutorReqs = await q(sb.from('tutor_requests').select('*').eq('status', 'pending').order('created_at')); } catch (e) { state.tutorReqs = []; }
  try { const fu = await sb.rpc('students_need_followup'); state.followup = fu.data || []; } catch (e) { state.followup = []; }
  try { state.claims = await q(sb.from('payment_claims').select('*').eq('status', 'pending').order('created_at')); } catch (e) { state.claims = []; }
  try { state.selfAdded = await q(sb.from('sessions').select('*').eq('tutor_added', true).is('reviewed_at', null).order('scheduled_at')); } catch (e) { state.selfAdded = []; }
  try { state.thanksAll = await q(sb.from('report_thanks').select('session_id,family_id,tutor_id,message,message_at,created_at,reply,reply_at').gte('created_at', new Date(Date.now() - 365 * 864e5).toISOString()).order('created_at', { ascending: false })); } catch (e) { state.thanksAll = []; }
  state.thxMsgs = (state.thanksAll || []).filter(x => x.message && x.message_at && Date.now() - new Date(x.message_at) < 7 * 864e5).sort((a, b) => (b.message_at > a.message_at ? 1 : -1));
  try { state.hwFlagged = await q(sb.from('homework_submissions').select('*').eq('scan_status', 'flagged').order('submitted_at')); } catch (e) { state.hwFlagged = []; }
  try { state.nudgeReplies = await q(sb.from('tutor_nudges').select('*').not('reply', 'is', null).is('reply_seen_at', null).order('replied_at', { ascending: false })); } catch (e) { state.nudgeReplies = []; }
  try { state.reports = await q(sb.from('session_reports').select('*').gte('created_at', new Date(now.getTime() - 40 * 864e5).toISOString()).order('created_at', { ascending: false })); } catch (e) { state.reports = []; }
  try { // حصص خلصت من أكتر من ساعة ومعلمتها على البوابة ولسه مالهاش تقرير
    const tuList = (state.tutors.length ? state.tutors : await q(sb.from('tutors').select('id,user_id,portal_joined_at'))).filter(t => t.user_id);
    const linked = tuList.map(t => t.id), joinedAt = Object.fromEntries(tuList.map(t => [t.id, t.portal_joined_at ? new Date(t.portal_joined_at).getTime() : 0]));
    const recent = linked.length ? await q(sb.from('sessions').select('*').in('tutor_id', linked).in('status', ['scheduled', 'in_progress', 'done'])
      .gte('scheduled_at', new Date(now.getTime() - 3 * 864e5).toISOString()).lte('scheduled_at', now.toISOString()).order('scheduled_at')) : [];
    state.missingReports = occurrences(recent.filter(x => sEnd(x) < now.getTime() - 60 * 60e3 && sStart(x) >= (joinedAt[x.tutor_id] || 0))).filter(x => !repFor(x)); // من أول ما المعلم دخل البوابة
  } catch (e) { state.missingReports = []; }
  try { // أسر بتبعد: كان ليها حصص في آخر 45 يوم، وآخر حصة من 10 أيام أو أكتر، ومفيش ولا حصة جاية
    const [dn, upc] = await Promise.all([fetchAll(() => sb.from('sessions').select('student_id,scheduled_at').eq('status', 'done').gte('scheduled_at', new Date(now.getTime() - 45 * 864e5).toISOString()).order('scheduled_at').order('id')),
      fetchAll(() => sb.from('sessions').select('student_id').in('status', ['scheduled', 'in_progress']).gte('scheduled_at', new Date(now.getTime() - 864e5).toISOString()).lte('scheduled_at', new Date(now.getTime() + 45 * 864e5).toISOString()).order('scheduled_at').order('id'))]);
    const famOf = id => byId(state.students, id)?.family_id, last = {}, hasUp = new Set(upc.map(x => famOf(x.student_id)));
    dn.forEach(x => { const f = famOf(x.student_id); if (f && (!last[f] || x.scheduled_at > last[f])) last[f] = x.scheduled_at; });
    state.famLast = last; state.famUp = hasUp;
    const snooze = (() => { try { return JSON.parse(localStorage.getItem('drift_snooze') || '{}'); } catch (e) { return {}; } })();
    state.drifting = Object.entries(last).map(([fid, at]) => ({ f: byId(state.families, fid), days: Math.floor((now - new Date(at)) / 864e5) }))
      .filter(x => x.f && x.days >= 10 && !hasUp.has(x.f.id) && !(snooze[x.f.id] && now - new Date(snooze[x.f.id]) < 14 * 864e5)).sort((a, b) => a.days - b.days);
  } catch (e) { state.drifting = []; }
  try { state.leaks = isAdmin ? (await q(sb.rpc('leak_risk'))) || [] : []; } catch (e) { state.leaks = []; }
  try { state.alertsCov = await q(sb.rpc('alerts_coverage')); } catch (e) { state.alertsCov = null; }
  state.pendingTrials = await q(sb.from('sessions').select('*').eq('kind', 'trial').eq('status', 'done')
    .or('trial_outcome.is.null,trial_outcome.eq.thinking,and(trial_outcome.eq.switched,trial_outcome_reason.is.null)').gte('scheduled_at', new Date(now.getTime() - 45 * 864e5).toISOString()).order('scheduled_at'));
  try { // قرروا يكملوا بعد التجريبية ولسه مالهمش ولا حصة عادية (المواعيد لسه بتتنسق) — بعد يوم من التجربة
    const won = await q(sb.from('sessions').select('*').eq('kind', 'trial').eq('status', 'done').in('trial_outcome', ['converted', 'switched'])
      .gte('scheduled_at', new Date(now.getTime() - 30 * 864e5).toISOString()).lte('scheduled_at', new Date(now.getTime() - 864e5).toISOString()).order('scheduled_at'));
    const ids = [...new Set(won.map(x => x.student_id))];
    const later = ids.length ? await q(sb.from('sessions').select('student_id,tutor_id,subject,scheduled_at').in('student_id', ids).neq('kind', 'trial')
      .in('status', ['scheduled', 'in_progress', 'done']).gte('scheduled_at', won[0].scheduled_at)) : [];
    const n = x => String(x || '').replace(/\s/g, '').toLowerCase();
    state.noScheduleTrials = won.filter(t => { const tutor = t.trial_outcome === 'switched' ? t.trial_switched_to : t.tutor_id;
      return !later.some(x => x.student_id === t.student_id && x.scheduled_at > t.scheduled_at && (x.tutor_id === tutor || (t.subject && n(x.subject) === n(t.subject)))); });
  } catch (e) { state.noScheduleTrials = []; }
}
function openNoScheduleTrials() {
  const list = state.noScheduleTrials || [];
  openModal(`قرروا يكملوا ولسه مالهمش مواعيد (${list.length})`, `<p class="sub">الطلاب دول قالوا هيكملوا بعد الحصة التجريبية، بس لسه مفيش ولا حصة عادية متسجلة ليهم. نسّق المواعيد مع الأسرة والمعلمة وسجّلها.</p>
    <div class="list">${list.map(s => { const v = sessionView(s); const tid = s.trial_outcome === 'switched' ? s.trial_switched_to : s.tutor_id; const tu = byId(state.tutors, tid);
      return `<div class="card item"><div class="item-head"><div><b>${esc(v.st?.name || '')}</b> <span class="sub small">${esc(v.fam?.name || '')}</span>
      <div class="small">${esc(s.subject || '')} · ${esc(tu?.name || '')} · التجربة ${ago(s.scheduled_at)}</div>${s.trial_outcome_note ? `<div class="sub small">📝 ${esc(s.trial_outcome_note)}</div>` : ''}</div></div>
      <div class="actions"><button class="btn btn-brand sm" onclick="openSessionForm(null, { student_id: ${jsq(s.student_id)}, tutor_id: ${jsq(tid)}, subject: ${jsq(s.subject || '')}, kind: 'regular' })">📅 سجّل المواعيد</button>
        <button class="btn btn-ghost sm" onclick="openTrialOutcome(${jsq(s.id)})">غيّر النتيجة</button></div></div>`; }).join('') || '<div class="empty">مفيش 👌</div>'}</div>`);
}
function renderAttention() {
  const el = document.getElementById('attention'); if (!el) return;
  const items = [];
  const ns = state.nextSession;
  if (ns) {
    const v = sessionView(ns); if (ns.group_key) v.st = { name: '👥 ' + (ns.group_name || 'مجموعة') }; const mins = Math.round((sStart(ns) - Date.now()) / 60e3);
    items.push(`<button class="att att-next" onclick="setDayMode('day'); setDay(todayStr())">⏰ الجاية: <b>${esc(v.st?.name || '')}</b> ${esc(ns.subject || '')} — ${timeStr(new Date(ns.scheduled_at))} <span class="sub">(${mins < 60 ? `بعد ${mins} د` : `بعد ${durLabel(Math.round(mins / 5) * 5)}`})</span></button>`);
  }
  const tr = (state.tutorReqs || []).length;
  const trLate = (state.tutorReqs || []).filter(r => Date.now() - new Date(r.created_at) >= 3 * 864e5 || r.nudged_at).length;
  if (tr) items.push(`<button class="att ${trLate ? 'att-warn' : 'att-next'}" onclick="openTutorRequests()">📨 <b>${tr}</b> ${tr === 1 ? 'طلب' : 'طلبات'} من المعلمات مستنية ردك${trLate ? ` <span class="sub">(${trLate} متأخر أو المعلمة فكّرت)</span>` : ''}</button>`);
  const nrp = (state.nudgeReplies || []).length;
  if (nrp) items.push(`<button class="att att-next" onclick="openNudgeReplies()">💬 <b>${nrp}</b> ${nrp === 1 ? 'رد جديد' : 'ردود جديدة'} من المعلمات على أسئلتك</button>`);
  const fu = (state.followup || []).length;
  if (fu) items.push(`<button class="att att-warn" onclick="openFollowup()">⚠️ <b>${fu}</b> ${fu === 1 ? 'طالب' : 'طلاب'} "محتاج متابعة" حصتين ورا بعض</button>`);
  const thxSeen = (() => { try { return localStorage.getItem('thxSeen') || ''; } catch (e) { return ''; } })();
  const tn = (state.thxMsgs || []).filter(x => x.message_at > thxSeen).length;
  if (tn) items.push(`<button class="att" onclick="openThanksMsgs()">💌 <b>${tn}</b> ${tn === 1 ? 'رسالة شكر' : 'رسايل شكر'} من الأسر للمعلمين — وصلت لهم في البوابة</button>`);
  const hf = (state.hwFlagged || []).length;
  if (hf) items.push(`<button class="att att-warn" onclick="openHwReview()">🔒 <b>${hf}</b> ${hf === 1 ? 'واجب اتوقف' : 'واجبات اتوقفت'} — فيه شبهة بيانات تواصل، راجعها</button>`);
  const cf = (state.reports || []).filter(r => r.contact_flag && !r.sent_at).length;
  if (cf) items.push(`<button class="att att-warn" onclick="openReports()">🔒 <b>${cf}</b> ${cf === 1 ? 'تقرير اتوقف' : 'تقارير اتوقفت'} — فيه شبهة بيانات تواصل</button>`);
  const pc = (state.claims || []).length;
  const sa = (state.selfAdded || []).length;
  if (sa) items.push(`<button class="att" onclick="openSelfAdded()">📌 <b>${sa}</b> ${sa === 1 ? 'حصة سجلها معلم' : 'حصص سجلها المعلمين'} بنفسهم — راجعها</button>`);
  if (pc) items.push(`<button class="att att-warn" onclick="openClaims()">💳 <b>${pc}</b> ${pc === 1 ? 'دفعة مستنية تأكيد' : 'دفعات مستنية تأكيد'} — ولي الأمر رفع إيصال</button>`);
  const mr = (state.missingReports || []).length;
  if (mr) items.push(`<button class="att att-warn" onclick="openMissingReports()">⏳ <b>${mr}</b> ${mr === 1 ? 'حصة لسه مالهاش تقرير' : 'حصص لسه مالهاش تقرير'} من المعلمة</button>`);
  const _ls = allLoadedSessions();
  const nr = (state.reports || []).filter(r => !r.sent_at || _ls.some(x => (x.id === r.session_id || (r.group_key && x.group_key === r.group_key)) && (x.status === 'scheduled' || x.status === 'in_progress'))).length;
  const rb = document.getElementById('btn-reports'); if (rb) { rb.textContent = nr ? `📝 التقارير (${nr} جديد)` : '📝 التقارير'; rb.classList.toggle('btn-brand', !!nr); rb.classList.toggle('btn-ghost', !nr); }
  if (nr) items.push(`<button class="att att-next" onclick="openReports()">📝 <b>${nr}</b> ${nr === 1 ? 'تقرير حصة جديد' : 'تقارير حصص جديدة'} — ابعتها للأسر</button>`);
  const un = state.unrecorded || [];
  const unNo = occurrences(un).filter(x => { const r = repFor(x); return r && !r.attended; }).length;
  if (un.length) items.push(`<button class="att att-warn" onclick="openUnrecorded()">⏳ <b>${occurrences(un).length}</b> حصة عدّت ولسه ماتسجلتش${unNo ? ` <span class="sub">(منهم ${unNo} المعلم قال ماتعملتش)</span>` : ''}</button>`);
  const pt = (state.pendingTrials || []).length;
  const ptWhy = (state.pendingTrials || []).filter(x => x.trial_outcome === 'switched').length;
  if (pt) items.push(`<button class="att att-warn" onclick="openPendingTrials()">🧪 <b>${pt}</b> ${pt - ptWhy ? 'تجريبية مستنية نتيجة' : ''}${pt - ptWhy && ptWhy ? ' — منهم ' : ''}${ptWhy ? `${ptWhy} كمّل مع معلم تاني ومحتاجين السبب` : ''}</button>`);
  const ns2 = (state.noScheduleTrials || []).length;
  if (ns2) items.push(`<button class="att att-warn" onclick="openNoScheduleTrials()">📅 <b>${ns2}</b> ${ns2 === 1 ? 'طالب قرر يكمل ولسه مالوش' : 'طلاب قرروا يكملوا ولسه مالهمش'} مواعيد</button>`);
  { const g = alertsGaps(); if (g.n) items.push(`<button class="att" onclick="openAlertsCoverage()">🔕 <b>${g.n}</b> ${g.n === 1 ? 'حد' : 'أشخاص'} عندهم حصص ولسه ما فعّلوش تنبيهات الحصص (${g.f} ${g.f === 1 ? 'أسرة' : 'أسر'} · ${g.t} ${g.t === 1 ? 'معلم' : 'معلمين'})</button>`); }
  const lk = (state.leaks || []).length;
  if (lk) items.push(`<button class="att att-warn" onclick="openLeaks()">🕵️ <b>${lk}</b> ${lk === 1 ? 'إشارة' : 'إشارات'} تسرّب محتمل — حصص وقفت مع معلم بشكل يستاهل تبص عليه</button>`);
  const dr = (state.drifting || []).length;
  if (dr) items.push(`<button class="att" onclick="openDrifting()">🌫️ <b>${dr}</b> ${dr === 1 ? 'أسرة حصصها وقفت' : 'أسر حصصها وقفت'} ومفيش مواعيد جاية — اطمن عليهم</button>`);
  const relay = state.relay.filter(r => r.status !== 'done').length;
  if (relay) items.push(`<button class="att" onclick="switchTab('relay')">🔁 <b>${relay}</b> مهمة ترحيل مفتوحة</button>`);
  const owing = state.families.filter(f => famBalance(f).balance < 0).length;
  if (owing) items.push(`<button class="att" onclick="switchTab('fin')">💸 <b>${owing}</b> أسرة عليها مستحقات</button>`);
  const empty = state.families.filter(emptyPrepaid).length;
  if (empty) items.push(`<button class="att" onclick="openFamFilter('empty')">🔴 <b>${empty}</b> ${empty === 1 ? 'باقة خلصت' : 'باقات خلصت'} — محتاجة تجديد</button>`);
  const low = state.families.filter(lowPrepaid).length;
  if (low) items.push(`<button class="att att-warn" onclick="openFamFilter('low')">🪫 <b>${low}</b> ${low === 1 ? 'باقة قربت تخلص' : 'باقات قربت تخلص'}</button>`);
  const pr = pendingRates().length + pendingPrices().length;
  if (pr) items.push(`<button class="att att-warn" onclick="openPendingRates()">💰 <b>${pr}</b> ${pr === 1 ? 'سعر لسه مؤقت' : 'أسعار لسه مؤقتة'} — مستني تأكيد</button>`);
  const noRate = state.tutors.filter(t => tutorMissingRates(t).length).length;
  if (noRate) items.push(`<button class="att" onclick="state.tutFilter='norate'; switchTab('tutors'); renderTutors()">🧑‍🏫 <b>${noRate}</b> معلم عنده طالب بدون أجر متفق عليه</button>`);
  const noPrice = state.students.filter(s => s.default_price == null).length;
  if (noPrice) items.push(`<button class="att" onclick="switchTab('families')">🏷️ <b>${noPrice}</b> طالب بدون سعر ساعة</button>`);
  // 📋 كارت واحد مرتب: الحصة الجاية ← اللي محتاج تصرّف (⚠️) ← الباقي — وأول 4 بس لحد ما تدوس «الكل»
  const rank = x => /att-next[^"]*" onclick="setDayMode/.test(x) ? 0 : /att-warn/.test(x) ? 1 : /att-next/.test(x) ? 2 : 3;
  const sorted = items.map((x, i) => [rank(x), i, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
  const SHOW = 4, more = sorted.length - SHOW, open = !!state.attOpen;
  el.innerHTML = sorted.length ? `<div class="att-head"><b>📋 محتاج انتباهك</b><span class="att-n">${sorted.length}</span></div>
    ${sorted.slice(0, open ? sorted.length : SHOW).join('')}
    ${more > 0 ? `<button class="att-more" onclick="state.attOpen=!state.attOpen; renderAttention()">${open ? 'أقل ▲' : `+ ${more} كمان ▼`}</button>` : ''}` : '';
  el.classList.toggle('hidden', !items.length);
}
function openDrifting() {
  const list = state.drifting || [];
  openModal(`🌫️ أسر حصصها وقفت (${list.length})`, `<p class="sub">آخر حصة ليهم من 10 أيام أو أكتر ومفيش ولا حصة جاية متسجلة. رسالة اطمئنان بدري بترجّع ناس كتير قبل ما يمشوا.</p>
    <div class="list">${list.map(x => { const p = String(x.f.name || '').replace(/^(أسرة|عائلة)\s+/, '').replace(/\s*\(.*\)\s*/g, '').trim();
      const t = `السلام عليكم ورحمة الله يا ${p} 🌷\nإزيكم وإزي الولاد؟\nلاحظنا إن الحصص وقفت من حوالي ${x.days} يوم، وحابين نطمن إن كل حاجة تمام 🙏\nلو محتاجين نرجّع المواعيد، أو نغيّر الوقت أو المعلمة، أو فيه أي حاجة مش مريحاكم — قولولنا وإحنا نظبطها على طول.\nأكاديمية أستاذ أونلاين 💙`;
      return `<div class="card item"><div class="item-head"><div><b>${esc(x.f.name)}</b><div class="sub small">آخر حصة من ${x.days} يوم</div></div>
        <button class="btn btn-ghost sm" onclick="driftSnooze(${jsq(x.f.id)})">اطمنّا ✓</button></div>
        ${msgActionsHtml(t, { group: x.f.whatsapp_group, phone: x.f.whatsapp, country: x.f.country, editFamily: x.f.id })}</div>`; }).join('') || '<div class="empty">مفيش 👌</div>'}</div>
    <p class="sub small">"اطمنّا ✓" بيخفي الأسرة من التنبيه أسبوعين (على الجهاز ده).</p>`);
}
function driftSnooze(fid) {
  try { const m = JSON.parse(localStorage.getItem('drift_snooze') || '{}'); m[fid] = new Date().toISOString(); localStorage.setItem('drift_snooze', JSON.stringify(m)); } catch (e) {}
  state.drifting = (state.drifting || []).filter(x => x.f.id !== fid); renderAttention(); openDrifting();
}
async function openParentRollout() {
  openModal('👪 بوابة أولياء الأمور', '<div class="empty">جاري التحميل…</div>');
  try {
    const links = await q(sb.from('parent_links').select('family_id,last_seen,created_at,sent_at').eq('revoked', false));
    const by = {}; links.forEach(l => { const x = by[l.family_id]; if (!x || (l.last_seen || '') > (x.last_seen || '')) by[l.family_id] = l; });
    const actTxt = f => { if (state.famUp?.has(f.id)) return ' · 🟢 عندها حصص جاية'; const t = state.famLast?.[f.id]; if (!t) return state.famLast ? ' · ⚪ مفيش حصص آخر 45 يوم' : '';
      const d = Math.floor((Date.now() - new Date(t)) / 864e5); return d <= 10 ? ' · 🟢 حصصها شغالة' : ` · 🌫️ آخر حصة من ${d} يوم`; };
    const rows = state.families.map(f => ({ f, l: by[f.id] })).map(r => ({ ...r, st: !r.l || (!r.l.sent_at && !r.l.last_seen) ? 0 : !r.l.last_seen ? 1 : 2 }))
      .sort((a, b) => a.st - b.st || String(a.f.name).localeCompare(b.f.name, 'ar'));
    const n = [0, 1, 2].map(k => rows.filter(r => r.st === k).length);
    const lbl = ['❌ لسه ما اتبعتلهاش الدعوة', '📩 اتبعتت ولسه ما فتحوهاش', '✅ فتحوها'];
    document.getElementById('modal-body').innerHTML = `<p class="sub">ابعت اللينك للأسر اللي لسه معندهاش — من البوابة بيشوفوا الحصص والتقارير والحساب، وبيقدروا يرفعوا إيصال التحويل بنفسهم.</p>
      <div class="chips mb">${lbl.map((l, i) => `<span class="chip">${l} (${n[i]})</span>`).join('')}</div>
      <div class="list">${rows.map(r => `<div class="card item"><div class="item-head"><div><b>${esc(r.f.name)}</b>
        <div class="sub small">${lbl[r.st]}${r.l?.last_seen ? ' · آخر فتح ' + ago(r.l.last_seen) : r.l?.sent_at ? ' · اتبعتت ' + ago(r.l.sent_at) : ''}${actTxt(r.f)}</div></div>
        <button class="btn ${r.st ? 'btn-ghost' : 'btn-brand'} sm" onclick="openParentLink(${jsq(r.f.id)})">${r.st ? 'الدعوة' : 'ابعت الدعوة'}</button></div></div>`).join('')}</div>
      <p class="sub small">«ابعت الدعوة» بيفتح الرسالة الجاهزة (فيها لينك الأسرة ولينك كل ابن) — وزرار «نسخ وفتح الجروب» هو جروب واتساب الأسرة اللي هتلزق فيه الرسالة.</p>`;
  } catch (e) { document.getElementById('modal-body').innerHTML = `<div class="empty">${esc(e.message || String(e))}</div>`; }
}
function openFollowup() {
  const list = state.followup || [];
  openModal('⚠️ طلاب محتاجين متابعة', `<p class="sub">المعلم قيّم الطالب "محتاج متابعة" في آخر حصتين. كلّم المعلم تعرف المشكلة فين، وطمّن ولي الأمر بخطة (حصة زيادة، مراجعة، تغيير طريقة) قبل ما يزهق.</p>
    <div class="list">${list.map(x => { const st = byId(state.students, x.student_id), t = byId(state.tutors, x.tutor_id), f = byId(state.families, st?.family_id);
      return `<div class="card item"><div class="item-head"><div><b>${esc(st?.name || '')}</b> <span class="sub small">· ${esc(x.subject || '')} · ${esc(f?.name || '')}</span>
        <div class="sub small">${esc(t?.name || '')} · آخر حصة ${ago(x.last_at)}</div>${x.focus ? `<div class="small">🎯 ${esc(x.focus)}</div>` : ''}</div>
        ${t ? `<button class="btn btn-ghost sm" onclick="openTutorNudge({ tutor_id: ${jsq(t.id)} })">💬 كلّم المعلم</button>` : ''}</div></div>`; }).join('') || '<div class="empty">مفيش 👌</div>'}</div>`);
}
async function openClaims() {
  const list = state.claims || [];
  openModal(`💳 دفعات مستنية تأكيد (${list.length})`, `<p class="sub">أولياء الأمور رفعوا إيصالات من البوابة. افتح الإيصال، اتأكد إن الفلوس وصلت، وبعدين "تأكيد" يفتح فورم الدفعة متعبّي.</p>
    <div class="list">${list.map(c => { const f = byId(state.families, c.family_id);
      return `<div class="card item"><div class="item-head"><div><b>${esc(f?.name || 'أسرة')}</b>
        <div class="small">${c.amount ? fmt(c.amount, 2) + ' ' + esc(c.currency || f?.currency || '') : 'المبلغ مش مكتوب'} · ${ago(c.created_at)}</div>
        ${c.note ? `<div class="sub small">📝 ${esc(c.note)}</div>` : ''}</div>
        <button class="btn btn-ghost sm" onclick="openClaimFile(${jsq(c.file_path)})">🧾 الإيصال</button></div>
      <div class="actions"><button class="btn btn-ok sm" onclick="confirmClaim(${jsq(c.id)})">✓ تأكيد وتسجيل</button>
        <button class="btn btn-ghost sm" onclick="rejectClaim(${jsq(c.id)})">مش واصل</button></div></div>`; }).join('') || '<div class="empty">مفيش 👌</div>'}</div>`);
}
async function openClaimFile(path) {
  const w = window.open('', '_blank');
  try { const { data, error } = await sb.storage.from('receipts').createSignedUrl(path, 600); if (error) throw error;
    if (w) w.location = data.signedUrl; else location.href = data.signedUrl; }
  catch (e) { if (w) w.close(); showToast('تعذر فتح الإيصال: ' + (e.message || e), true); }
}
function confirmClaim(id) {
  const c = (state.claims || []).find(x => x.id === id); if (!c) return;
  openPaymentForm(c.family_id, { amount: c.amount, note: 'إيصال من البوابة' + (c.note ? ' — ' + c.note : ''), claimId: c.id });
}
async function rejectClaim(id) {
  if (!confirm('تعليم الإيصال إنه "مش واصل"؟ ولي الأمر هيشوف إنه محتاج يتواصل مع الإشراف.')) return;
  try { await q(sb.from('payment_claims').update({ status: 'rejected', decided_at: new Date().toISOString(), decided_by: currentSupervisor?.id || null }).eq('id', id));
    state.claims = (state.claims || []).filter(x => x.id !== id); renderAttention(); openClaims(); }
  catch (e) { showToast(e.message || String(e), true); }
}
async function cancelPerReport(id) { // المعلم قال ماتعملتش → ملغاة ومش متحاسبة، والسبب بيفضل في سجل الحصة
  const s = findSession(id), r = s && repFor(s); if (!s) return;
  if (!confirm('هتتسجل ملغاة زي التقرير ومش هتتحسب على الأسرة ولا للمعلم. لو طلع بعدين إنها اتعملت، "إرجاع لمجدولة" من ⋯ المزيد والسجل هيوضح اللي حصل. تمام؟')) return;
  try {
    await q(sb.from('sessions').update({ status: MISS[r?.miss_by]?.status || 'cancelled_by_student', cancel_reason: r?.miss_reason || 'لم يحضر',
      cancel_note: ['حسب تقرير المعلم', r?.miss_other, r?.tutor_note].filter(Boolean).join(' — '), cancelled_at: new Date().toISOString(), cancelled_by_user: currentUser.id, cancel_scope: 'once' }).eq('id', id));
    showToast('اتسجلت ملغاة ✓ — السبب محفوظ في سجل الحصة'); closeModal(); await refreshAll();
  } catch (e) { showToast(e.message || String(e), true); }
}
function openUnrecorded() {
  const un = state.unrecorded || [];
  openModal(`حصص محتاجة تسجيل (${occurrences(un).length})`, `
    <p class="sub">دي حصص معادها عدّى ولسه متسجلتش "تمت" أو "ملغاة". الحصة مش بتتحسب على الأسرة ولا للمعلم غير لما تتسجل.</p>
    <div class="list">${occurrences(un).map(s => { const v = sessionView(s); return `<div class="card item">
      <div class="item-head"><div><b>${esc(s.group_key ? occWho(s) : v.st?.name || '')}</b> <span class="sub small">${s.group_key ? '' : esc(v.fam?.name || '')}</span>
        <div class="small">${fmtShortDate(s.scheduled_at)} · ${timeStr(new Date(s.scheduled_at))} · ${durLabel(sMins(s))} · ${esc(s.subject || '')} · ${esc(v.tu?.name || '')}</div></div></div>
      ${(() => { const r = repFor(s); return r && !r.attended ? `<div class="small neg mt">📝 المعلم قال في التقرير: ماتعملتش — ${esc(missText(r))}${r.tutor_note ? ` — «${esc(r.tutor_note)}»` : ''}</div>` : ''; })()}
      <div class="actions">${(() => { const r = repFor(s); return r && !r.attended && !s.group_key ? `<button class="btn btn-brand sm" onclick="cancelPerReport(${jsq(s.id)})">❌ ماتعملتش (زي التقرير)</button>` : ''; })()}
        <button class="btn btn-ok sm" onclick="openDone(${jsq(s.id)})">✓ تمت…</button>
        <button class="btn btn-ghost sm" onclick="${s.group_key ? `openGroupCancel(${jsq(s.group_key)})` : `openCancel(${jsq(s.id)})`}">اتلغت…</button>
        <button class="btn btn-ghost sm" onclick="openSessionLog(${jsq(s.id)})">🕘 السجل</button></div></div>`; }).join('') || '<div class="empty">مفيش 👌</div>'}</div>`);
}

/* ============================================================
   رسائل جاهزة (نسخ + فتح الجروب) — بدون كشف أرقام أي طرف للتاني
   ============================================================ */
function msgActionsHtml(text, { group, phone, country, editFamily, editTutor } = {}) {
  const key = 'm' + Math.random().toString(36).slice(2, 8);
  (window._msgs ||= {})[key] = text;
  const num = phone ? waNumber(phone, country || 'مصر') : '';
  return `<div class="modal-foot" style="flex-wrap:wrap;position:static;padding:8px 0 0">
    ${group ? `<button class="btn btn-wa sm" onclick="copyAndOpen(window._msgs[${jsq(key)}], ${jsq(group)})">نسخ وفتح الجروب</button>` : ''}
    ${num ? `<a class="btn ${group ? 'btn-ghost' : 'btn-wa'} sm" href="https://wa.me/${num}?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">رقم خاص</a>` : ''}
    <button class="btn btn-ghost sm" onclick="copyText(window._msgs[${jsq(key)}],'تم نسخ الرسالة ✓')">نسخ النص</button>
    ${!group && !num ? `<span class="sub small">مفيش جروب ولا رقم — <a href="javascript:void(0)" onclick="${editFamily ? `openFamilyForm(${jsq(editFamily)})` : `openTutorForm(${jsq(editTutor)})`}">أضفهم</a></span>` : ''}
  </div>`;
}
function msgBlock(title, text, opts) {
  return `<details class="card item msg-item"><summary><b>${esc(title)}</b></summary>
    <div class="msg-preview mt">${esc(text)}</div>${msgActionsHtml(text, opts)}</details>`;
}
const greetTutor = n => `أهلاً ${/^(أ\.|أ\/|أستاذ|م\.|د\.)/.test(n || '') ? n : 'أ/ ' + (n || '')} 👋`;
const SIGN_T = 'فريق الإشراف – أستاذ أونلاين';
const SIGN_F = 'فريق الإشراف – أكاديمية أستاذ أونلاين';

// جدول اليوم لكل معلمة
function tutorDayMessage(tu, list, dayIso) {
  const lines = occurrences(list).map(s => { const v = sessionView(s);
    return `• ${fmtTime(s.scheduled_at, CAIRO_TZ)} – ${fmtTime(new Date(sStart(s) + (s.duration_minutes || 60) * 60e3).toISOString(), CAIRO_TZ)}: ${s.group_key ? `👥 ${s.group_name || 'مجموعة'}: ${groupNames(s._members)}` : `${v.st?.name || ''} (${v.st?.grade_level || ''})`}${s.subject ? ' — ' + s.subject + enTxt(s.student_id, s.subject) : ''}${s.kind === 'regular' || s.kind === 'group' ? '' : ` [${kindWord(s)}]`}${s.meeting_link ? `\n   🔗 ${linkHref(s.meeting_link)}` : ''}`; }).join('\n');
  return `${greetTutor(tu?.name)}
جدول حصصك ${relDayLabel(dayIso, CAIRO_TZ)} (${fmtDate(dayIso, CAIRO_TZ)}) بتوقيت القاهرة:
${lines}

لو فيه أي تعارض أو الطالب طلب وقت زيادة ${tg(tu, 'بلّغينا', 'بلّغنا')} هنا.
${SIGN_T}`;
}
function openTutorSchedules() {
  const list = state.daySessions.filter(s => s.status === 'scheduled' || s.status === 'in_progress');
  const byTutor = {};
  list.forEach(s => (byTutor[s.tutor_id] ||= []).push(s));
  const dayIso = parseDay(state.day).toISOString();
  const blocks = Object.entries(byTutor).map(([tid, ss]) => {
    const tu = byId(state.tutors, tid);
    return msgBlock(`${tu?.name || ''} — ${occurrences(ss).length} حصة`, tutorDayMessage(tu, ss, ss[0].scheduled_at || dayIso),
      { group: tu?.whatsapp_group, phone: tu?.phone, editTutor: tid });
  });
  openModal(`جداول المعلمين — ${fmtDate(dayIso)}`, blocks.length
    ? `<p class="sub small">رسالة واحدة لكل معلمة فيها كل حصصها في اليوم ده. افتح أي واحدة وابعتها لجروبها.</p><div class="list">${blocks.join('')}</div>`
    : '<div class="empty">مفيش حصص مجدولة في اليوم ده.</div>');
}

// جدول اليوم لكل أسرة (بتوقيت بلدها) — كل حصص الأولاد في رسالة واحدة مع لينك كل حصة
function familyDayMessage(fam, list) {
  const c = COUNTRIES[fam?.country] || COUNTRIES['مصر'];
  const occ = occurrences([...list].sort((a, b) => sStart(a) - sStart(b)));
  const lines = occ.map(s => {
    const who = s._members ? `👥 ${s.group_name || 'مجموعة'} (${groupNames(s._members)})` : s.family_block ? famKids(fam).join(' و') : (byId(state.students, s.student_id)?.name || '');
    return `• ${fmtTime(s.scheduled_at, c.tz)} — ${who}${s.subject ? ': ' + s.subject : ''} (${durLabel(s.duration_minutes || 60)})${s.kind === 'trial' ? ' — 🧪 تجريبية مجانية' : s.kind === 'revision' ? ' — 📝 مراجعة' : ''}
   🔗 ${s.meeting_link ? linkHref(s.meeting_link) : 'هنبعت الرابط قبل الحصة'}`;
  }).join('\n');
  return `السلام عليكم ورحمة الله 🌷
جدول حصص ${relDayLabel(occ[0].scheduled_at, c.tz)} (${fmtDate(occ[0].scheduled_at, c.tz)}) بتوقيت ${c.tzName}:

${lines}

برجاء الدخول قبل الموعد بدقيقتين 🙏 ولو فيه أي اعتذار أو تعديل بلّغونا هنا بدري عشان نرتّب مع المعلمة.
${SIGN_F}`;
}
function openFamilyDaySchedules() {
  const list = state.daySessions.filter(s => s.status === 'scheduled' || s.status === 'in_progress');
  const byFam = {};
  list.forEach(s => { const f = sessionView(s).fam; if (f) (byFam[f.id] ||= []).push(s); });
  const noLink = occurrences(list).filter(s => !s.meeting_link);
  const dayIso = parseDay(state.day).toISOString();
  const blocks = Object.entries(byFam).sort((a, b) => Math.min(...a[1].map(sStart)) - Math.min(...b[1].map(sStart))).map(([fid, ss]) => {
    const f = byId(state.families, fid);
    return msgBlock(`${f?.name || ''} — ${occurrences(ss).length} حصة`, familyDayMessage(f, ss),
      { group: f?.whatsapp_group, phone: f?.whatsapp, country: f?.country, editFamily: fid });
  });
  openModal(`جداول الأسر — ${fmtDate(dayIso)}`, blocks.length
    ? `<p class="sub small">رسالة واحدة لكل أسرة فيها كل حصص ولادها في اليوم ده بتوقيت بلدها، ولينك كل حصة — من غير أي اسم أو رقم معلمة. راجع الجدول الأول قبل ما تبعت.</p>
       ${noLink.length ? `<div class="card item mb neg small">⚠️ ${noLink.length} حصة من غير لينك: ${noLink.map(s => esc(occWho(s))).join('، ')} — الرسالة هتقول "هنبعت الرابط قبل الحصة".</div>` : ''}
       <div class="list">${blocks.join('')}</div>`
    : '<div class="empty">مفيش حصص مجدولة في اليوم ده.</div>');
}

// جدول الأسبوع لكل أسرة (بتوقيت بلدها)
function familyWeekMessage(fam, list) {
  const c = COUNTRIES[fam.country] || COUNTRIES['مصر'];
  const byDay = {};
  list.forEach(s => { const k = new Intl.DateTimeFormat('en-CA', { timeZone: c.tz }).format(new Date(s.scheduled_at)); (byDay[k] ||= []).push(s); });
  const body = Object.keys(byDay).sort().map(k => {
    const ss = byDay[k];
    return `*${fmtDate(ss[0].scheduled_at, c.tz)}*\n` + ss.map(s => { const v = sessionView(s);
      return `• ${fmtTime(s.scheduled_at, c.tz)} — ${v.st?.name || ''}${s.subject ? ': ' + s.subject : ''} (${durLabel(s.duration_minutes || 60)})${s.kind === 'regular' ? '' : ' — ' + kindWord(s)}`; }).join('\n');
  }).join('\n\n');
  return `السلام عليكم ورحمة الله 🌷
جدول حصص الأسبوع بتوقيت ${c.tzName}:

${body}

لأي تعديل في المواعيد تواصلوا معنا هنا.
${SIGN_F}`;
}
/* ============================================================
   أسماء جروبات الواتساب: صيغة ثابتة عشان البحث على واتساب
   المعلمة: "مس حنين · إنجليزي · حمدان، رسمية · أستاذ"  (أسماء الطلاب بس، من غير أسماء الأسر)
   الأسرة: "أسرة أم حمدان · حمدان، حمدة، رسمية · أستاذ"  (من غير أي اسم معلمة)
   ============================================================ */
const isMaleTutor = t => t?.gender ? t.gender === 'm' : MALE_TUTOR.test(tutBareName(t));
const tg = (t, f, m) => (isMaleTutor(t) ? m : f);              // صيغة الكلام للمعلم/ة
const sg = (st, m, f) => (st?.gender === 'm' ? m : f);         // صيغة الكلام عن الطالب/ة
const stuWord = st => sg(st, 'الطالب', 'الطالبة');
const tutLabel = t => t ? t.name + (t.subject_label ? ` · ${t.subject_label}` : '') : '';
const MALE_TUTOR = /^(محمود|البيومي|عبد ?الرحمن|أحمد|احمد|محمد|مصطفى|مصطفي|عمر|علي|حسن|حسين|إبراهيم|ابراهيم|خالد|يوسف|كريم|طارق|هشام|عمرو|مستر)/;
function tutBareName(t) { return String(t?.name || '').replace(/\(.*?\)/g, '').replace(/^\s*(أ\.|أ\/|ا\.|أستاذة?|استاذة?|مس|مستر)\s*/, '').trim(); }
function tutTitle(t) { const n = String(t?.name || '').trim(); if (/^د\./.test(n)) return 'د. ' + tutBareName(t).replace(/^د\.\s*/, ''); const b = tutBareName(t); return (isMaleTutor(t) ? 'مستر ' : 'مس ') + b; }
function grpSubj(s) { const x = String(s || '').trim(); if (!x) return ''; if (/physics/i.test(x)) return 'فيزياء'; if (/chem/i.test(x)) return 'كيمياء'; if (/^قرآن/.test(x)) return 'قرآن'; return x; }
function activePairs() { // حصة الأسرة بتتسجل على طالب واحد — نوزّعها على كل إخواته
  // (إلا الأخ اللي بياخد نفس المادة لوحده مع معلمة تانية — يبقى مش داخل الحصة دي)
  const out = [], rows = (state.actPairs || []).filter(x => x.student_id && x.tutor_id);
  const solo = new Set(rows.filter(x => !x.family_block).map(x => `${x.student_id}|${grpSubj(x.subject)}|${x.tutor_id}`));
  const soloOther = (sid, subj, tid) => rows.some(x => !x.family_block && x.student_id === sid && grpSubj(x.subject) === subj && x.tutor_id !== tid && !solo.has(`${sid}|${subj}|${tid}`));
  rows.forEach(x => {
    const st = x.family_block && byId(state.students, x.student_id);
    if (!st) { out.push(x); return; }
    state.students.filter(k => k.family_id === st.family_id && (k.id === x.student_id || !soloOther(k.id, grpSubj(x.subject), x.tutor_id))).forEach(k => out.push({ ...x, student_id: k.id }));
  });
  return out;
}
function tutGroupName(t) {
  const ps = activePairs().filter(x => x.tutor_id === t.id);
  const subj = [...new Set(ps.map(x => grpSubj(x.subject)).filter(Boolean))];
  if (!subj.length) { const m = String(t.name).match(/\((.*?)\)/); if (m) subj.push(m[1]); }
  const kids = [...new Set(ps.map(x => byId(state.students, x.student_id)?.name).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ar'));
  const head = `${tutTitle(t)}${subj.length ? ' · ' + subj.join('، ') : ''}`, tail = ' · أستاذ';
  let k = kids.join('، ');
  while (k && (head + ' · ' + k + tail).length > 100) { kids.pop(); k = kids.join('، ') + '…'; } // واتساب: أقصى 100 حرف
  return head + (k ? ' · ' + k : '') + tail;
}
function famGroupName(f) {
  const all = state.students.filter(s => s.family_id === f.id), act = new Set(activePairs().map(x => x.student_id));
  const kids = (all.some(s => act.has(s.id)) ? all.filter(s => act.has(s.id)) : all).map(s => s.name);
  let n = String(f.name).replace(/\s*\(.*?\)\s*/g, ' ').trim(); if (!/^(أسرة|اسرة|عائلة)/.test(n)) n = 'أسرة ' + n;
  return `${n}${kids.length ? ' · ' + [...new Set(kids)].join('، ') : ''} · أستاذ`.slice(0, 100);
}
// رسالة "مين بيدرّس مين" — لجروب الإشراف بس (فيها أسماء الأسر والمعلمات)
function whoTeachesWhomText() {
  const by = {};
  activePairs().forEach(x => { const st = byId(state.students, x.student_id), t = byId(state.tutors, x.tutor_id); if (!st || !t) return;
    const m = (by[st.id] ||= { st, subj: {} }); const sj = grpSubj(x.subject) || 'حصة'; (m.subj[sj] ||= new Set()).add(tutTitle(t)); });
  const fams = {};
  Object.values(by).forEach(x => { const f = byId(state.families, x.st.family_id); const k = f ? famGroupName(f).split(' · ')[0] : 'بدون أسرة'; (fams[k] ||= []).push(x); });
  const d = new Date().toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' });
  return `📌 مين بيدرّس مين — تحديث ${d}\n(اكتب اسم الطالب في بحث واتساب وهتلاقي الرسالة دي)\n\n` +
    Object.keys(fams).sort((a, b) => a.localeCompare(b, 'ar')).map(fk => `*${fk}*\n` + fams[fk].sort((a, b) => a.st.name.localeCompare(b.st.name, 'ar'))
      .map(x => `• ${x.st.name}: ${Object.entries(x.subj).map(([sj, ts]) => `${sj} ← ${[...ts].join(' / ')}`).join(' · ')}`).join('\n')).join('\n\n');
}
function openGroupNames() {
  const tuts = state.tutors.filter(t => activePairs().some(x => x.tutor_id === t.id)).sort((a, b) => tutBareName(a).localeCompare(tutBareName(b), 'ar'));
  const famIds = new Set(activePairs().map(x => byId(state.students, x.student_id)?.family_id).filter(Boolean));
  const fams = state.families.filter(f => famIds.has(f.id)).sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  const who = whoTeachesWhomText();
  window._gnCopy = (kind, id) => copyText(kind === 't' ? tutGroupName(byId(state.tutors, id)) : famGroupName(byId(state.families, id)), 'اتنسخ اسم الجروب ✓');
  window._gnWho = () => copyText(whoTeachesWhomText(), 'اتنسخت الرسالة ✓ — ابعتها في جروب الإشراف وثبّتها 📌');
  const row = (kind, x, name) => `<div class="card item"><div class="item-head" style="align-items:center"><div style="min-width:0"><b>${esc(name)}</b></div>
      <div class="row-gap" style="flex-shrink:0"><button class="btn btn-brand sm" onclick="_gnCopy('${kind}', ${jsq(x.id)})">📋 نسخ</button>${x.whatsapp_group ? `<a class="btn btn-wa sm" href="${esc(x.whatsapp_group)}" target="_blank" rel="noopener">فتح الجروب</a>` : '<span class="sub small">مفيش جروب</span>'}</div></div></div>`;
  openModal('🏷 أسماء الجروبات', `
    <p class="sub small mb">الاسم بيتعمل لوحده من الطلاب اللي ليهم حصص (آخر 30 يوم + الجاية). انسخه وغيّر بيه اسم الجروب على واتساب (افتح الجروب ← اضغط على الاسم ← تعديل). لما طالب يمشي أو ييجي، ارجع هنا وانسخ الاسم الجديد.<br>⚠️ جروب الأسرة مفيهوش أسماء معلمات، وجروب المعلمة مفيهوش أسماء أسر.</p>
    <details open><summary class="section-title" style="cursor:pointer"><h3>📌 رسالة "مين بيدرّس مين" لجروب الإشراف</h3></summary>
      <pre class="card item small" style="white-space:pre-wrap;max-height:260px;overflow:auto">${esc(who)}</pre>
      <button class="btn btn-wa mb" onclick="_gnWho()">📋 نسخ الرسالة</button></details>
    <details open><summary class="section-title" style="cursor:pointer"><h3>👩‍🏫 جروبات المعلمين (${tuts.length})</h3></summary><div class="list">${tuts.map(t => row('t', t, tutGroupName(t))).join('')}</div></details>
    <details class="mt"><summary class="section-title" style="cursor:pointer"><h3>👨‍👩‍👧 جروبات الأسر (${fams.length})</h3></summary><div class="list">${fams.map(f => row('f', f, famGroupName(f))).join('')}</div></details>`);
}

function openFamilySchedules() {
  const ws = (state.weekSessions || []).filter(s => !s.status.startsWith('cancelled') && sStart(s) >= Date.now() - 3600e3);
  const byFam = {};
  ws.forEach(s => { const v = sessionView(s); if (v.fam) (byFam[v.fam.id] ||= []).push(s); });
  const blocks = Object.entries(byFam).map(([fid, ss]) => {
    const fam = byId(state.families, fid);
    return msgBlock(`${fam.name} — ${ss.length} حصة`, familyWeekMessage(fam, ss),
      { group: fam.whatsapp_group, phone: fam.whatsapp, country: fam.country, editFamily: fid });
  });
  openModal('جداول الأسر — الحصص الجاية في الأسبوع ده', blocks.length
    ? `<p class="sub small">رسالة لكل أسرة فيها حصصها الجاية الأسبوع ده، بتوقيت بلدها. (من غير أسماء أو أرقام المعلمين.)</p><div class="list">${blocks.join('')}</div>`
    : '<div class="empty">مفيش حصص جاية في الأسبوع ده.</div>');
}

// مطالبة بالسداد
async function openPaymentReminder(familyId, fromRound) {
  const f = byId(state.families, familyId);
  if (!f) return showToast('الأسرة مش لاقيها — اعمل تحديث للصفحة', true);
  openModal(`مطالبة — ${f.name}`, '<div class="empty">جاري تجهيز الرسالة…</div>'); // يفتح فوراً حتى لو النت بطيء
  try { await _paymentReminderBody(f, fromRound); }
  catch (e) { const mb = document.getElementById('modal-body'); if (mb) mb.innerHTML = `<div class="empty">تعذر تجهيز المطالبة: ${esc(e.message || String(e))}</div>`; }
}
async function _paymentReminderBody(f, fromRound) {
  const familyId = f.id, b = famBalance(f);
  let last = null;
  try { const tx = await Promise.race([q(sb.from('family_transactions').select('*').eq('family_id', familyId).eq('type', 'payment').order('created_at', { ascending: false }).limit(1)),
    new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 6000))]); last = tx[0]; } catch (e) {}
  const text = `السلام عليكم ورحمة الله 🌷
نحيطكم علماً إن رصيد حصص الأسرة حالياً عليه مستحقات بقيمة *${fmt(-b.balance, 2)} ${f.currency}*.
عدد الحصص اللي تمت حتى الآن: ${b.count}${last ? `\nآخر دفعة: ${fmt(last.amount, 2)} ${last.currency} بتاريخ ${fmtShortDate(last.created_at)}` : ''}

${f.currency !== 'EGP' ? '💱 في حالة السداد بالجنيه المصري، يُحسب المبلغ بسعر صرف البنك يوم الدفع.\n' : ''}برجاء التكرم بالسداد لضمان استمرار الحصص بدون انقطاع، ولو حابين كشف حساب تفصيلي نبعتهولكم فوراً.
شكراً لتعاونكم 🙏
${SIGN_F}`;
  openModal(`مطالبة — ${f.name}`, `<div class="msg-preview">${esc(text)}</div>${msgActionsHtml(text, { group: f.whatsapp_group, phone: f.whatsapp, country: f.country, editFamily: f.id })}`);
  // أول ما تتبعت (نسخ/جروب/رقم) بتتسجل "آخر مطالبة"
  document.querySelectorAll('#modal-body .modal-foot .btn').forEach(el => el.addEventListener('click', () => {
    f.last_reminder_at = new Date().toISOString();
    q(sb.from('families').update({ last_reminder_at: f.last_reminder_at }).eq('id', f.id)).catch(() => {});
    if (fromRound) setTimeout(openDuesRound, 600);
  }, { once: true }));
}

// رسوم InstaPay (من 1 أبريل 2025): 0.1% بحد أدنى 50 قرش وأقصى 20 جنيه
const instaFee = amt => amt > 0 ? Math.min(20, Math.max(0.5, Math.round(amt * 0.1) / 100)) : 0;
// التحويل دايماً بيتقرّب لأعلى لأقرب 5 جنيه (32 → 35، 37 → 40)
const roundUp5 = v => v > 0.009 ? Math.ceil((v - 0.009) / 5) * 5 : 0;
// أجر الحصة: المجموعة تتحسب من أجر المجموعة نفسه (عشان 250 ÷ 3 ما تطلعش 249.99)
const occTutExact = o => o._members && o.group_rate_egp != null ? Number(o.group_rate_egp) * sMins(o) / 60 : occTut(o);
// أيام الحصص مجمعة بالشهر: "2، 5، 14 ×2 أكتوبر"
function daysLine(isoList) {
  const byM = {};
  isoList.forEach(iso => { const d = new Date(iso); const k = d.getFullYear() * 100 + d.getMonth();
    const m = byM[k] ||= { name: d.toLocaleDateString('ar-EG-u-nu-latn', { month: 'long' }), days: {} };
    m.days[d.getDate()] = (m.days[d.getDate()] || 0) + 1; });
  return Object.keys(byM).sort().map(k => { const m = byM[k];
    return Object.keys(m.days).map(Number).sort((a, b) => a - b).map(d => m.days[d] > 1 ? `${d} ×${m.days[d]}` : d).join('، ') + ' ' + m.name; }).join(' — ');
}
// الكشف مقسّم على الطلاب: لكل طالب عدد الحصص والوقت والأجر والتواريخ
function tutorBlocksText(ss) {
  const m = {};
  occurrences(ss).forEach(o => {
    const key = o.group_key ? 'g:' + (o.group_series || o.group_name || o.group_key) : (o.family_block ? 'f:' : 's:') + o.student_id;
    const x = m[key] ||= { group: !!o.group_key, fam: !!o.family_block, who: o.group_key ? `${o.group_name || 'مجموعة'} (${groupNames(o._members)})` : sName(o),
      n: 0, mins: 0, amt: 0, subj: new Set(), durs: new Set(), rates: new Set(), days: [], extra: {} };
    const mins = sMins(o), amt = occTutExact(o);
    x.n++; x.mins += mins; x.amt += amt; x.days.push(o.scheduled_at); x.durs.add(mins);
    if (o.subject) x.subj.add(o.subject);
    if (mins) x.rates.add(Math.round(amt / mins * 60 * 100) / 100);
    if (o.kind && o.kind !== 'regular' && o.kind !== 'group') { const w = kindWord(o); x.extra[w] = (x.extra[w] || 0) + 1; }
  });
  const rows = Object.values(m).sort((a, b) => a.group - b.group || b.mins - a.mins);
  const nWord = n => n === 1 ? 'حصة واحدة' : n === 2 ? 'حصتين' : `${n} ${n <= 10 ? 'حصص' : 'حصة'}`;
  const text = rows.map(x => {
    const rate = x.rates.size === 1 ? [...x.rates][0] : null;
    if (rate != null && Math.abs(rate * x.mins / 60 - x.amt) < 0.1) x.amt = rate * x.mins / 60;   // 73.33 × 8 → 586.67 مش 586.64
    const oneDur = x.durs.size === 1 ? [...x.durs][0] : null;
    let calc = oneDur && oneDur !== 60 && x.n > 1 ? `${x.n} × ${durLabel(oneDur)} = ${durLabel(x.mins)}` : durLabel(x.mins);
    calc += rate != null ? ` × ${fmt(rate)} = ${fmt(x.amt, 2)} ج` : ` = ${fmt(x.amt, 2)} ج`;
    const extra = Object.entries(x.extra).map(([k, v]) => `${v > 1 ? v + ' ' : ''}${k}`).join('، ');
    return `${x.group ? '👥 ' : x.fam ? '' : '👤 '}*${x.who}* — ${nWord(x.n)}${x.subj.size ? ' · ' + [...x.subj].join('، ') : ''}${extra ? ` (منهم ${extra})` : ''}
     ⏱ ${calc}
     📅 ${daysLine(x.days)}`;
  }).join('\n\n');
  return { text, n: rows.reduce((a, x) => a + x.n, 0), mins: rows.reduce((a, x) => a + x.mins, 0), amt: rows.reduce((a, x) => a + x.amt, 0) };
}
const payTo = t => { const p = typeof tPayPref === 'function' ? tPayPref(t) : null; return p ? `${PAY_T[p.t]?.l || ''} ${p.v}` : [t.vodafone_cash, t.bank_account].filter(Boolean).join(' أو '); }; // الطريقة المفضّلة ⭐

// كشف مستحقات للمعلمة (من بعد آخر صرف)
async function openTutorStatementMessage(tutorId) {
  const t = byId(state.tutors, tutorId);
  try {
    const po = await q(sb.from('tutor_payouts').select('*').eq('tutor_id', tutorId).eq('paid', true).order('paid_at', { ascending: false }).limit(1));
    const since = po[0]?.paid_at || po[0]?.created_at || null;
    let qq = sb.from('sessions').select('*').eq('tutor_id', tutorId).eq('status', 'done').order('scheduled_at');
    if (since) qq = qq.gt('scheduled_at', since);
    qq = qq.order('id');
    const ss = await fetchAll(() => qq);
    const b = tutBalance(t);
    const bl = tutorBlocksText(ss);
    const due = Math.round(b.due * 100) / 100;
    const prev = Math.round((due - bl.amt) * 100) / 100;   // متبقي أو مقدّم من قبل الفترة
    const send = roundUp5(due);
    const text = `${greetTutor(t.name)}
📋 كشف حصصك${since ? ` من بعد آخر تحويل (${fmtShortDate(since)})` : ''}

${bl.text || '— لا توجد حصص مسجلة —'}

━━━━━━━━━━━━
🧮 الإجمالي: ${bl.n} ${bl.n >= 3 && bl.n <= 10 ? 'حصص' : 'حصة'} — ${durLabel(bl.mins)} = ${fmt(bl.amt, 2)} ج${Math.abs(prev) >= 1 ? `
${prev > 0 ? `➕ متبقي ${tg(t, 'لكِ', 'لك')} من قبل كده: ${fmt(prev, 2)} ج` : `➖ مدفوع ${tg(t, 'لكِ', 'لك')} مقدّم قبل كده: ${fmt(-prev, 2)} ج`}` : ''}
${due < -0.01 ? `💚 *مدفوع ${tg(t, 'لكِ', 'لك')} مقدّم: ${fmt(-due, 2)} ج* — هيتخصم من الحصص الجاية` : `💰 المستحق: ${fmt(due, 2)} ج
✅ *هيتحوّل ${tg(t, 'لكِ', 'لك')}: ${fmt(send)} ج*${send - due >= 0.01 ? ' (اتقرّبت لأعلى 🎁)' : ''}${payTo(t) ? `\n💳 على: ${payTo(t)}` : ''}`}

لو فيه أي ملاحظة على الكشف ${tg(t, 'بلّغينا', 'بلّغنا')} قبل التحويل 🙏
${SIGN_T}`;
    openModal(`كشف ${tg(t, 'للمعلمة', 'للمعلم')} — ${t.name}`, `<div class="msg-preview">${esc(text)}</div>${msgActionsHtml(text, { group: t.whatsapp_group, phone: t.phone, editTutor: t.id })}`);
  } catch (e) { showToast(dbError(e), true); }
}

/* ============================================================
   تأجيل سريع + رسائل للطرفين
   ============================================================ */
function openPostpone(id) { return openReschedule(id); }
function openPostponeOld(id) {
  const s = findSession(id); if (!s) return;
  if (s.group_key) return openGroupPostpone(s.group_key);
  const d = new Date(s.scheduled_at); d.setDate(d.getDate() + 1);
  openModal('تأجيل / تغيير موعد الحصة', formHtml([
    [{ name: 'date', label: 'التاريخ الجديد', type: 'date', required: true, value: dateStr(d) },
     { name: 'time', label: 'الوقت الجديد (بتوقيتك)', type: 'time', required: true, value: timeStr(d) }],
    { name: 'duration_minutes', label: 'المدة', type: 'number', required: true, value: s.duration_minutes || 60, step: 5, min: 5 },
    { name: 'reason', label: 'السبب (اختياري — بيتكتب في ملاحظات الحصة)', placeholder: 'مثال: طلب ولي الأمر' },
  ], 'تأجيل الحصة'));
  window._formSubmit = () => runSubmit(async () => {
    const start = new Date(`${fv('date')}T${fv('time')}`);
    if (isNaN(start)) return formError('التاريخ أو الوقت غير صحيح');
    const dur = fnum('duration_minutes');
    const row = { scheduled_at: start.toISOString(), duration_minutes: dur, status: 'scheduled', actual_minutes: null };
    const conflicts = await findConflicts([{ ...s, ...row }], s.id);
    if (conflicts.length && !confirm(`⚠️ الموعد الجديد فيه تعارض:\n${conflicts.slice(0, 4).map(({ o }) => { const v = sessionView(o); return `• ${timeStr(new Date(o.scheduled_at))}: ${v.st?.name || ''} مع ${v.tu?.name || ''}`; }).join('\n')}\n\nتكمل برضه؟`)) return;
    const oldIso = s.scheduled_at;
    const reason = fv('reason');
    if (reason) row.notes = [s.notes, `تأجيل من ${fmtShortDate(oldIso)} ${timeStr(new Date(oldIso))}: ${reason}`].filter(Boolean).join(' | ');
    await q(sb.from('sessions').update(row).eq('id', s.id));
    await refreshAll();
    const ns = { ...s, ...row };
    const { st, fam, tu } = sessionView(ns);
    const c = COUNTRIES[fam?.country] || COUNTRIES['مصر'];
    const parentText = `السلام عليكم ورحمة الله 🌷
تم تغيير موعد حصة ${st?.name || ''}${s.subject ? ` (${s.subject})` : ''}:
❌ الموعد القديم: ${fmtDate(oldIso, c.tz)} الساعة ${fmtTime(oldIso, c.tz)}
✅ الموعد الجديد: ${fmtDate(ns.scheduled_at, c.tz)} الساعة ${fmtTime(ns.scheduled_at, c.tz)} بتوقيت ${c.tzName}
هنبعت الرابط والتذكير قبل الحصة إن شاء الله.
${SIGN_F}`;
    const tutorText = `${greetTutor(tu?.name)}
تم تغيير موعد حصة ${st?.name || ''}${s.subject ? ` (${s.subject})` : ''}:
❌ القديم: ${fmtDate(oldIso, CAIRO_TZ)} الساعة ${fmtTime(oldIso, CAIRO_TZ)}
✅ الجديد: ${fmtDate(ns.scheduled_at, CAIRO_TZ)} الساعة ${fmtTime(ns.scheduled_at, CAIRO_TZ)} بتوقيت القاهرة (${durLabel(dur)})
برجاء التأكيد 🙏
${SIGN_T}`;
    openModal('تم التأجيل ✓ — بلّغ الطرفين', `<div class="list">
      ${msgBlock('رسالة ولي الأمر', parentText, { group: fam?.whatsapp_group, phone: fam?.whatsapp, country: fam?.country, editFamily: fam?.id })}
      ${msgBlock('رسالة المعلم', tutorText, { group: tu?.whatsapp_group, phone: tu?.phone, editTutor: tu?.id })}</div>`);
    document.querySelectorAll('.msg-item').forEach(d => d.open = true);
  });
}

/* ============================================================
   تصدير Excel (CSV)
   ============================================================ */
function downloadCSV(filename, header, rows) {
  const escCsv = v => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const csv = '﻿' + [header, ...rows].map(r => r.map(escCsv).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function exportSessionsCSV() {
  if (!state.fin) return;
  const r = state.fin.range;
  const rows = [...state.fin.sessions].sort((a, b) => sStart(a) - sStart(b)).map(s => {
    const v = sessionView(s), c = charges(s);
    const done = s.status === 'done';
    return [dateStr(new Date(s.scheduled_at)), timeStr(new Date(s.scheduled_at)), v.st?.name, v.fam?.name, v.tu?.name, s.subject,
      s.kind === 'regular' ? 'عادية' : kindWord(s), (STATUS[s.status] || {}).label, s.duration_minutes, s.actual_minutes ?? '',
      s.student_price, s.student_currency, done ? c.fam.toFixed(2) : '', s.tutor_cost_egp, done ? c.tut.toFixed(2) : '',
      done && isAdmin ? Number(s.fx_rate_to_egp).toFixed(4) : '', done && isAdmin ? Number(s.revenue_egp).toFixed(2) : '', done && isAdmin ? Number(s.margin_egp).toFixed(2) : '',
      s.cancel_reason || '', s.cancel_note || '', cancelNoticeHours(s) == null ? '' : cancelNoticeHours(s).toFixed(1), s.makeup_of ? 'نعم' : '', s.group_name || '', s.group_rate_egp ?? '', s.notes];
  });
  downloadCSV(`حصص_${r.from}_${r.toIncl}.csv`, ['التاريخ', 'الوقت', 'الطالب', 'الأسرة', 'المعلم', 'المادة', 'النوع', 'الحالة', 'المدة المخططة (د)', 'المدة الفعلية (د)',
    'سعر الساعة للأسرة', 'العملة', 'إجمالي الأسرة', 'أجر الساعة للمعلم (EGP)', 'إجمالي المعلم (EGP)', 'سعر الصرف', 'الإيراد (EGP)', 'الهامش (EGP)', 'سبب الإلغاء', 'تفاصيل الإلغاء', 'الإلغاء قبلها بكام ساعة', 'تعويضية', 'المجموعة', 'أجر ساعة المجموعة (EGP)', 'ملاحظات'], rows);
}
function exportPaymentsCSV() {
  if (!state.fin) return;
  const r = state.fin.range;
  const rows = state.fin.tx.map(t => { const d = txFxDiff(t); return [dateStr(new Date(t.created_at)), byId(state.families, t.family_id)?.name, t.type === 'refund' ? 'استرداد' : t.type === 'discount' ? 'خصم' : 'دفعة', t.amount, t.currency,
    t.method, isAdmin ? t.received_egp ?? '' : '', isAdmin ? t.market_rate ?? '' : '', d == null || !isAdmin ? '' : d.toFixed(2), t.note]; });
  const po = state.fin.payouts.map(p => [dateStr(new Date(p.paid_at || p.created_at)), byId(state.tutors, p.tutor_id)?.name, 'صرف لمعلم', p.total_egp, 'EGP', p.method, p.total_egp, '', '', p.note]);
  downloadCSV(`مدفوعات_${r.from}_${r.toIncl}.csv`, ['التاريخ', 'الأسرة / المعلم', 'النوع', 'المبلغ', 'العملة', 'الطريقة', 'وصل/اتحوّل بالجنيه', 'سعر السوق يومها', 'فرق العملة (EGP)', 'ملاحظة'], [...rows, ...po]);
}

/* ============================================================
   التقارير: الالتزام، أسباب الإلغاء، الساعات
   ============================================================ */
state.repPeriod = 'this';
function repRange() {
  const now = new Date(); let from, to = new Date(now.getFullYear(), now.getMonth() + 1, 1), label;
  if (state.repPeriod === 'last') { from = new Date(now.getFullYear(), now.getMonth() - 1, 1); to = new Date(now.getFullYear(), now.getMonth(), 1); label = 'الشهر اللي فات'; }
  else if (state.repPeriod === '3m') { from = new Date(now.getFullYear(), now.getMonth() - 2, 1); label = 'آخر 3 شهور'; }
  else if (state.repPeriod === 'year') { from = new Date(now.getFullYear(), 0, 1); to = new Date(now.getFullYear() + 1, 0, 1); label = 'السنة دي'; }
  else { from = new Date(now.getFullYear(), now.getMonth(), 1); label = 'الشهر ده'; }
  return { from, to, label };
}
async function loadReports() {
  const r = repRange();
  setLoading(true);
  try {
    state.rep = { rows: (await fetchAll(() => sb.from('sessions').select('*').gte('scheduled_at', r.from.toISOString()).lt('scheduled_at', r.to.toISOString()).order('scheduled_at').order('id'))).filter(s => !isCleanup(s)), r };
    renderReports();
  } catch (e) { showToast(dbError(e), true); } finally { setLoading(false); }
}
function setRepPeriod(p) { state.repPeriod = p; loadReports(); }
const isLate = s => { const h = cancelNoticeHours(s); return h != null && h < LATE_HOURS; };
function commitment(done, cancels) {
  const total = done + cancels;
  if (total < 3) return { rate: total ? done / total : null, label: 'بيانات قليلة', cls: 'b-cancel' };
  const rate = done / total;
  return rate >= 0.9 ? { rate, label: 'ملتزم ✅', cls: 'b-done' } : rate >= 0.75 ? { rate, label: 'متوسط', cls: 'b-pending' } : { rate, label: 'محتاج متابعة', cls: 'b-now' };
}
function bars(entries, max, cls = '') {
  return entries.map(([k, v]) => `<div class="bar-row"><span class="bar-label">${esc(k)}</span>
    <span class="bar-track"><span class="bar-fill ${cls}" style="width:${max ? Math.max(4, v / max * 100) : 0}%"></span></span><span class="num bar-val">${v}</span></div>`).join('');
}
function renderReports() {
  const el = document.getElementById('reports-content'); if (!el) return;
  const view = state.repView || 'biz';
  const sw = `<div class="chips fin-tabs no-print"><button class="chip ${view === 'biz' ? 'active' : ''}" onclick="state.repView='biz'; renderReports()">🏢 لوحة الأعمال</button>
    <button class="chip ${view === 'ret' ? 'active' : ''}" onclick="state.repView='ret'; renderReports()">🔁 متابعة الأسر</button>
    <button class="chip ${view === 'ops' ? 'active' : ''}" onclick="state.repView='ops'; renderReports()">📋 الالتزام والتشغيل</button>
    <button class="chip ${view === 'tut' ? 'active' : ''}" onclick="state.repView='tut'; renderReports()">👩‍🏫 أداء المعلمات</button></div>`;
  if (view === 'biz') { el.innerHTML = sw + renderBusiness(); return; }
  if (view === 'tut') { el.innerHTML = sw + renderTutorPerf(); return; }
  if (view === 'ret') { el.innerHTML = sw + renderRetention(); return; }
  if (!state.rep) { el.innerHTML = sw + '<div class="card empty">بيحمّل…</div>'; return; }
  const { rows, r } = state.rep;
  const past = rows.filter(s => s.status !== 'scheduled' || sStart(s) < Date.now());
  const done = past.filter(s => s.status === 'done');
  const byParty = k => past.filter(s => s.status === k);
  const cS = byParty('cancelled_by_student'), cT = byParty('cancelled_by_tutor'), cA = byParty('cancelled_by_academy');
  const cancels = [...cS, ...cT, ...cA];
  const hours = occurrences(done).reduce((a, s) => a + sMins(s), 0) / 60;
  const attend = done.length + cS.length + cT.length ? done.length / (done.length + cS.length + cT.length) : null;
  const makeups = rows.filter(s => s.makeup_of).length;
  const unrec = past.filter(needsConfirm).length;

  // أسباب
  const reasonCount = list => { const m = {}; list.forEach(s => { const k = s.cancel_reason || 'بدون سبب'; m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  const rS = reasonCount(cS), rT = reasonCount(cT), rA = reasonCount(cA);
  const maxR = Math.max(1, ...[...rS, ...rT, ...rA].map(x => x[1]));

  // أسبوعي
  const weeks = {};
  occurrences(past.filter(s => s.status === 'done')).forEach(s => { const w = dateStr(weekStart(dateStr(new Date(s.scheduled_at)))); const x = weeks[w] ||= { h: 0, c: 0 }; x.h += sMins(s) / 60; });
  past.filter(s => s.status.startsWith('cancelled')).forEach(s => { const w = dateStr(weekStart(dateStr(new Date(s.scheduled_at)))); const x = weeks[w] ||= { h: 0, c: 0 }; x.c++; });
  const wk = Object.entries(weeks).sort();
  const maxH = Math.max(1, ...wk.map(([, v]) => v.h));

  // الأسر
  const fam = {};
  past.forEach(s => { const st = byId(state.students, s.student_id); if (!st) return; const x = fam[st.family_id] ||= { d: 0, h: 0, c: 0, late: 0, ns: 0, other: 0 };
    if (s.status === 'done') { x.d++; x.h += sMins(s) / 60; }
    else if (s.status === 'cancelled_by_student') { x.c++; if (isLate(s)) x.late++; if (s.cancel_reason === 'لم يحضر') x.ns++; }
    else if (s.status.startsWith('cancelled')) x.other++; });
  const famRows = Object.entries(fam).map(([id, x]) => ({ f: byId(state.families, id), x, k: commitment(x.d, x.c) })).filter(r => r.f)
    .sort((a, b) => (a.k.rate ?? 1) - (b.k.rate ?? 1) || b.x.c - a.x.c);
  // المعلمين
  const tut = {};
  const seenOcc = new Set();
  past.forEach(s => { if (s.group_key) { const k = s.group_key + '|' + s.status; if (seenOcc.has(k)) return; seenOcc.add(k); } const x = tut[s.tutor_id] ||= { d: 0, h: 0, c: 0, late: 0, ns: 0 };
    if (s.status === 'done') { x.d++; x.h += sMins(s) / 60; }
    else if (s.status === 'cancelled_by_tutor') { x.c++; if (isLate(s)) x.late++; if (s.cancel_reason === 'لم يحضر') x.ns++; } });
  const tutRows = Object.entries(tut).map(([id, x]) => ({ t: byId(state.tutors, id), x, k: commitment(x.d, x.c) })).filter(r => r.t)
    .sort((a, b) => (a.k.rate ?? 1) - (b.k.rate ?? 1) || b.x.c - a.x.c);

  el.innerHTML = sw + `
    <div class="chips">${[['this', 'الشهر ده'], ['last', 'الشهر اللي فات'], ['3m', 'آخر 3 شهور'], ['year', 'السنة دي']].map(([k, l]) => `<button class="chip ${state.repPeriod === k ? 'active' : ''}" onclick="setRepPeriod('${k}')">${l}</button>`).join('')}</div>
    <div class="kpis">
      <div class="card kpi"><div class="l">حصص تمت</div><div class="v num">${occurrences(done).length}</div><div class="s">${fmt(hours, 1)} ساعة تدريس</div></div>
      <div class="card kpi"><div class="l">نسبة الالتزام العامة</div><div class="v num ${attend == null ? '' : attend >= .9 ? 'pos' : attend >= .75 ? 'warn-txt' : 'neg'}">${attend == null ? '—' : Math.round(attend * 100) + '%'}</div><div class="s">حصص تمت ÷ (تمت + إلغاء أسرة/معلم)</div></div>
      <div class="card kpi"><div class="l">إلغاءات</div><div class="v num">${cancels.length}</div><div class="s">أسر ${cS.length} · معلمين ${cT.length} · أكاديمية ${cA.length}</div></div>
      <div class="card kpi"><div class="l">إلغاءات متأخرة</div><div class="v num ${cancels.filter(isLate).length ? 'neg' : ''}">${cancels.filter(isLate).length}</div><div class="s">أقل من ${LATE_HOURS} ساعات قبل الحصة</div></div>
      <div class="card kpi"><div class="l">لم يحضر</div><div class="v num">${cancels.filter(s => s.cancel_reason === 'لم يحضر').length}</div><div class="s">طلاب ${cS.filter(s => s.cancel_reason === 'لم يحضر').length} · معلمين ${cT.filter(s => s.cancel_reason === 'لم يحضر').length}</div></div>
      <div class="card kpi"><div class="l">تغييرات المواعيد / المعلمات</div><div class="v num">${rows.filter(x => x.reschedule_kind).length}</div><div class="s">مرة ${rows.filter(x => x.reschedule_kind === 'once').length} · مؤقت ${rows.filter(x => x.reschedule_kind === 'temp').length} · دايم ${rows.filter(x => x.reschedule_kind === 'permanent').length} · بديلة ${rows.filter(x => x.reschedule_kind === 'substitute').length}</div></div>
      <div class="card kpi"><div class="l">حصص تعويضية</div><div class="v num">${makeups}</div><div class="s">${unrec ? `<span class="neg">${unrec} حصة لسه ماتسجلتش</span>` : 'كل الحصص متسجلة ✓'}</div></div>
    </div>

    ${trialReportHtml(rows)}
    ${wk.length ? `<div class="section-title"><h2>ساعات التدريس أسبوعياً</h2></div>
    <div class="card item">${wk.map(([w, v]) => `<div class="bar-row"><span class="bar-label">${new Date(parseDay(w)).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short' })}</span>
      <span class="bar-track"><span class="bar-fill" style="width:${Math.max(3, v.h / maxH * 100)}%"></span></span><span class="num bar-val">${fmt(v.h, 1)} س${v.c ? ` <span class="neg small">· ${v.c} إلغاء</span>` : ''}</span></div>`).join('')}</div>` : ''}

    <div class="section-title"><h2>أسباب الإلغاء</h2></div>
    <div class="grid2">
      <div class="card item"><h3>👨‍👩‍👧 من الأسر (${cS.length})</h3>${rS.length ? bars(rS, maxR, 'fill-fam') : '<div class="sub small">مفيش</div>'}</div>
      <div class="card item"><h3>🧑‍🏫 من المعلمين (${cT.length})</h3>${rT.length ? bars(rT, maxR, 'fill-tut') : '<div class="sub small">مفيش</div>'}</div>
      ${rA.length ? `<div class="card item"><h3>🏫 من الأكاديمية (${cA.length})</h3>${bars(rA, maxR)}</div>` : ''}
    </div>

    <div class="section-title"><h2>التزام الأسر</h2></div>
    <div class="card scrollx"><table class="rep-table"><thead><tr><th>الأسرة</th><th>تمت</th><th>ألغت</th><th>متأخر</th><th>لم يحضر</th><th>الالتزام</th></tr></thead><tbody>
      ${famRows.map(({ f, x, k }) => `<tr class="clickable" onclick="openCommitDetail('family', ${jsq(f.id)})"><td>${esc(f.name)}<div class="sub small">${fmt(x.h, 1)} ساعة</div></td>
        <td class="num">${x.d}</td><td class="num ${x.c ? 'neg' : ''}">${x.c}</td><td class="num">${x.late || '—'}</td><td class="num">${x.ns || '—'}</td>
        <td><span class="badge ${k.cls}">${k.rate == null ? '' : Math.round(k.rate * 100) + '% · '}${k.label}</span></td></tr>`).join('') || '<tr><td colspan="6" class="empty">لا توجد بيانات في الفترة</td></tr>'}
    </tbody></table></div>

    <div class="section-title"><h2>التزام المعلمين</h2></div>
    <div class="card scrollx"><table class="rep-table"><thead><tr><th>المعلم</th><th>تمت</th><th>ألغى</th><th>متأخر</th><th>لم يحضر</th><th>الالتزام</th></tr></thead><tbody>
      ${tutRows.map(({ t, x, k }) => `<tr class="clickable" onclick="openCommitDetail('tutor', ${jsq(t.id)})"><td>${esc(t.name)}<div class="sub small">${fmt(x.h, 1)} ساعة</div></td>
        <td class="num">${x.d}</td><td class="num ${x.c ? 'neg' : ''}">${x.c}</td><td class="num">${x.late || '—'}</td><td class="num">${x.ns || '—'}</td>
        <td><span class="badge ${k.cls}">${k.rate == null ? '' : Math.round(k.rate * 100) + '% · '}${k.label}</span></td></tr>`).join('') || '<tr><td colspan="6" class="empty">لا توجد بيانات في الفترة</td></tr>'}
    </tbody></table></div>
    <p class="sub small">الالتزام = الحصص اللي تمت ÷ (اللي تمت + اللي الطرف ده لغاها). الإلغاء المتأخر = أقل من ${LATE_HOURS} ساعات قبل معاد الحصة. دوس على أي صف عشان تشوف التفاصيل.</p>`;
}
function openCommitDetail(kind, id) {
  const { rows, r } = state.rep;
  const list = rows.filter(s => s.status.startsWith('cancelled') && (kind === 'family' ? byId(state.students, s.student_id)?.family_id === id : s.tutor_id === id));
  const name = kind === 'family' ? byId(state.families, id)?.name : byId(state.tutors, id)?.name;
  openModal(`إلغاءات ${name} — ${r.label}`, list.length ? `<div class="list">${list.map(s => { const v = sessionView(s);
    return `<div class="card item"><div class="item-head"><div><b>${esc(v.st?.name || '')}</b> · ${esc(s.subject || '')} · ${esc(v.tu?.name || '')}
      <div class="sub small">${fmtDate(s.scheduled_at)} ${timeStr(new Date(s.scheduled_at))}</div></div><span class="badge b-cancel">${STATUS[s.status].label}</span></div>
      <div class="cancel-info mt">${cancelInfo(s) || 'بدون سبب مسجّل'}</div></div>`; }).join('')}</div>` : '<div class="empty">مفيش إلغاءات في الفترة 👌</div>');
}

/* ============================================================
   ملف الطالب (من البحث أو من كارت الحصة)
   ============================================================ */
async function openStudentProfile(studentId) {
  const st = byId(state.students, studentId); if (!st) return;
  const fam = byId(state.families, st.family_id);
  let rows = [];
  try { rows = await q(sb.from('sessions').select('*').eq('student_id', studentId).gte('scheduled_at', new Date(Date.now() - 90 * 864e5).toISOString()).order('scheduled_at')); } catch (e) {}
  const now = Date.now();
  const upcoming = rows.filter(s => s.status === 'scheduled' && sStart(s) > now).slice(0, 5);
  const recent = rows.filter(s => sStart(s) <= now || s.status !== 'scheduled').slice(-6).reverse();
  const d = rows.filter(s => s.status === 'done').length, c = rows.filter(s => s.status === 'cancelled_by_student').length;
  const k = commitment(d, c);
  const b = famBalance(fam);
  const line = s => { const v = sessionView(s); const bd = needsConfirm(s) ? { label: 'محتاجة تسجيل', cls: 'b-pending' } : STATUS[s.status];
    return `<button class="wk-row" onclick="closeModal(); setDayMode('day'); setDay(${jsq(dateStr(new Date(s.scheduled_at)))}); switchTab('daily')">
      <span class="num"><b>${new Date(s.scheduled_at).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short' })}</b> ${timeStr(new Date(s.scheduled_at))}</span>
      <span>${esc(s.subject || '')} <span class="sub small">${esc(v.tu?.name || '')} · ${durLabel(sMins(s))}</span></span><span class="badge ${bd.cls}">${bd.label}</span></button>`; };
  openModal(`${st.name}`, `
    <div class="sub mb">${fam ? `<a href="javascript:void(0)" onclick="openFamilyCard(${jsq(fam.id)})">👨‍👩‍👧 ${esc(fam.name)}</a>` : ''} · ${esc(st.grade_level)} · ${esc(CURRICULA[st.curriculum])}${st.default_price != null ? ` · ${fmt(st.default_price)} ${fam?.currency}/ساعة` : ''}</div>
    <div class="stats">
      <div class="card stat"><div class="v">${d}</div><div class="l">حصص تمت (90 يوم)</div></div>
      <div class="card stat"><div class="v">${c}</div><div class="l">إلغاءات الأسرة</div></div>
      <div class="card stat"><div class="v"><span class="badge ${k.cls}">${k.rate == null ? '—' : Math.round(k.rate * 100) + '%'}</span></div><div class="l">${k.label}</div></div>
      <div class="card stat"><div class="v num ${b.balance < 0 ? 'neg' : 'pos'}" style="font-size:16px">${fmt(b.balance, 0)} ${fam?.currency}</div><div class="l">رصيد الأسرة</div></div>
    </div>
    ${(() => { const nw = new Date(); const months = [0, -1, -2].map(i => { const from = new Date(nw.getFullYear(), nw.getMonth() + i, 1), to = new Date(nw.getFullYear(), nw.getMonth() + i + 1, 1);
        const list = rows.filter(r => r.status === 'done' && sStart(r) >= from.getTime() && sStart(r) < to.getTime()); const x = perStudentSummary(list)[0];
        return { label: from.toLocaleDateString('ar-EG-u-nu-latn', { month: 'long' }), x }; });
      return `<h3>الحصص اللي تمت</h3><div class="card scrollx mb"><table><thead><tr><th>الشهر</th><th>الحصص</th><th>المواد</th><th>الوقت</th></tr></thead><tbody>
        ${months.map(m => `<tr><td>${m.label}</td><td class="num"><b>${m.x ? fmtU(m.x.n) : 0}</b></td><td class="small">${m.x ? Object.entries(m.x.subj).map(([k, n]) => `${esc(k)} ${n}`).join('، ') : '—'}</td><td class="num">${m.x ? durLabel(m.x.mins) : '—'}</td></tr>`).join('')}
        </tbody></table></div>`; })()}
    ${plansOf(st.id).length ? `<h3>المواد</h3><div class="plan-lines mb">${plansOf(st.id).map(p => `<span class="plan ${p.tutor_id ? '' : 'no-tutor'}">${esc(planLabel(p))}${p.student_price != null ? ` · <b>${fmt(p.student_price)} ${esc(fam?.currency || '')}</b>` : ''}</span>`).join('')}</div>` : ''}
    ${st.notes ? `<div class="warn-note small mb">⚠️ ${esc(st.notes)}</div>` : ''}
    <h3>الحصص الجاية</h3>${upcoming.map(line).join('') || '<div class="sub small mb">مفيش حصص جاية محجوزة</div>'}
    <h3 class="mt">آخر الحصص</h3>${recent.map(line).join('') || '<div class="sub small">لا يوجد</div>'}
    <div class="modal-foot" style="flex-wrap:wrap">
      <button class="btn btn-brand" onclick="openSessionForm(null, {student_id:${jsq(st.id)}})">+ حصة</button>
      <button class="btn btn-wa" onclick="openSchedule('student', ${jsq(st.id)})">📋 الجدول</button>
      <button class="btn btn-ghost" onclick="openFamilyInvoice(${jsq(st.family_id)})">📄 فاتورة الأسرة</button>
      <button class="btn btn-ghost" onclick="openStudentForm(${jsq(st.family_id)}, ${jsq(st.id)})">تعديل</button>
    </div>`);
}

/* ============================================================
   بحث شامل من أعلى الشاشة
   ============================================================ */
function openGlobalSearch() {
  openModal('بحث', `<input id="gs-input" class="input" placeholder="🔍 اسم طالب، أسرة، معلم، أو مادة…" autocomplete="off">
    <div id="gs-results" class="list mt"></div>`);
  const inp = document.getElementById('gs-input');
  const run = () => {
    const qn = normAr(inp.value); const words = qn.split(' ').filter(Boolean);
    const out = document.getElementById('gs-results');
    if (!words.length) { out.innerHTML = '<div class="sub small">ابدأ اكتب…</div>'; return; }
    const match = t => words.every(w => normAr(t).includes(w));
    const studs = state.students.filter(s => { const f = byId(state.families, s.family_id); return match(`${s.name} ${f?.name || ''} ${plansOf(s.id).map(p => p.subject).join(' ')}`); }).slice(0, 12);
    const fams = state.families.filter(f => match(`${f.name} ${f.parent_name || ''}`)).slice(0, 6);
    const tuts = state.tutors.filter(t => match(`${t.name} ${state.subjects.filter(x => x.tutor_id === t.id).map(x => x.subject).join(' ')}`)).slice(0, 8);
    out.innerHTML = [
      studs.length ? `<div class="sub small">طلاب</div>` + studs.map(s => `<button class="wk-row" onclick="openStudentProfile(${jsq(s.id)})"><span>🎒</span><span><b>${esc(s.name)}</b> <span class="sub small">${esc(byId(state.families, s.family_id)?.name || '')} · ${esc(s.grade_level)}</span></span><span class="chip" onclick="event.stopPropagation(); openSchedule('student', ${jsq(s.id)})">📋 جدول</span></button>`).join('') : '',
      fams.length ? `<div class="sub small mt">أسر</div>` + fams.map(f => `<button class="wk-row" onclick="openFamilyCard(${jsq(f.id)})"><span>👨‍👩‍👧</span><span><b>${esc(f.name)}</b> <span class="sub small">${esc(f.country)}</span></span><span class="chip" onclick="event.stopPropagation(); openSchedule('family', ${jsq(f.id)})">📋 جدول</span></button>`).join('') : '',
      tuts.length ? `<div class="sub small mt">معلمين</div>` + tuts.map(t => `<button class="wk-row" onclick="openTutorCard(${jsq(t.id)})"><span>🧑‍🏫</span><span><b>${esc(t.name)}</b></span><span class="chip" onclick="event.stopPropagation(); openSchedule('tutor', ${jsq(t.id)})">📋 جدول</span></button>`).join('') : '',
    ].join('') || '<div class="empty">مفيش نتايج</div>';
  };
  inp.addEventListener('input', run); run(); setTimeout(() => inp.focus(), 50);
}

/* ============================================================
   قائمة الإعدادات + الوضع الليلي
   ============================================================ */
function applyTheme(t) {
  if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t); else document.documentElement.removeAttribute('data-theme');
}
try { applyTheme(localStorage.getItem('ostaz_theme')); } catch (e) {}
function setTheme(t) { try { localStorage.setItem('ostaz_theme', t); } catch (e) {} applyTheme(t); openMenu(); }
/* ----- طرق الدفع اللي بتظهر لولي الأمر في البوابة (حساب بنكي / إنستاباي / محفظة) — الأدمن بس ----- */
async function openPaymentMethods() {
  openModal('💳 طرق الدفع', '<div class="empty">جاري التحميل…</div>');
  try {
    const list = state.payMethods = await q(sb.from('payment_methods').select('*').order('sort').order('created_at'));
    document.getElementById('modal-body').innerHTML = `<p class="sub">دي البيانات اللي ولي الأمر بيشوفها في البوابة (تبويب الحساب) مع زرار نسخ جنب كل سطر — يدخلها في تطبيق الصرافة (الأنصاري، لولو…) ويحوّل على حسابك مباشرة من غير ويسترن يونيون، وبعدين يرفع الإيصال من نفس الصفحة.</p>
      <div class="list">${list.map(m => `<div class="card item"><div class="item-head"><div><b>${esc(m.icon || '💳')} ${esc(m.title)}</b>${m.active ? '' : ' <span class="badge b-pending">مخفية</span>'}
        <div class="sub small">${m.countries?.length ? m.countries.map(c => (COUNTRIES[c]?.flag || '') + ' ' + c).join('، ') : 'كل الدول'}</div>
        ${(m.fields || []).map(f => `<div class="small">${esc(f.label)}: <b dir="ltr">${esc(f.value)}</b></div>`).join('')}${m.note ? `<div class="sub small">📝 ${esc(m.note)}</div>` : ''}</div>
        ${isAdmin ? `<button class="btn btn-ghost sm" onclick="openPaymentMethodForm(${jsq(m.id)})">تعديل</button>` : ''}</div></div>`).join('') || '<div class="empty">لسه مفيش طرق دفع</div>'}</div>
      ${list.some(m => m.active) ? `<button class="btn btn-wa block mt" onclick="copyPayMethods()">📋 انسخ بيانات الدفع كرسالة لولي الأمر</button>` : ''}
      ${isAdmin ? `<button class="btn btn-brand block mt" onclick="openPaymentMethodForm()">➕ طريقة دفع جديدة</button>` : ''}`;
  } catch (e) { document.getElementById('modal-body').innerHTML = `<div class="empty">${esc(dbError ? dbError(e) : e.message)}</div>`; }
}
function payMethodsText(list) {
  return `بيانات التحويل 🌷\n\n` + list.filter(m => m.active).map(m => `${m.icon || '💳'} *${m.title}*\n` + (m.fields || []).map(f => `${f.label}: ${f.value}`).join('\n') + (m.note ? `\nℹ️ ${m.note}` : '')).join('\n\n')
    + `\n\nبعد التحويل ابعتولنا صورة الإيصال 🙏\n${SIGN_F}`;
}
async function copyPayMethods() {
  try {
    const list = state.payMethods || await q(sb.from('payment_methods').select('*').order('sort').order('created_at'));
    if (!list.some(m => m.active)) return showToast('مفيش طرق دفع متسجلة', true);
    await copyText(payMethodsText(list), 'اتنسخت بيانات الدفع ✓ الصقها لولي الأمر');
  } catch (e) { showToast(e.message || String(e), true); }
}
const PM_TEMPLATES = {
  bank: { icon: '🏦', title: 'تحويل على حساب بنكي في مصر', lines: 'اسم صاحب الحساب: \nالبنك: \nرقم الحساب: \nIBAN: \nSWIFT: ', note: 'من تطبيق الصرافة (الأنصاري / لولو / الفردان…) اختاروا "تحويل لحساب بنكي في مصر" — مش استلام نقدي.' },
  instapay: { icon: '⚡', title: 'إنستاباي (تحويل فوري)', lines: 'الاسم: \nعنوان إنستاباي: \nرقم الموبايل: ', note: 'متاح من صرافات زي لولو والفردان والرستماني — بيوصل فوراً بالجنيه.' },
  wallet: { icon: '📱', title: 'محفظة موبايل', lines: 'الاسم: \nنوع المحفظة: فودافون كاش\nالرقم: ', note: '' },
};
function openPaymentMethodForm(id, tpl) {
  const m = id ? (state.payMethods || []).find(x => x.id === id) : null, T = !m && tpl ? PM_TEMPLATES[tpl] : null;
  const lines = m ? (m.fields || []).map(f => `${f.label}: ${f.value}`).join('\n') : T ? T.lines : '';
  const ctr = m?.countries || [];
  openModal(m ? 'تعديل طريقة الدفع' : 'طريقة دفع جديدة', `${m ? '' : `<div class="chips mb">${Object.entries(PM_TEMPLATES).map(([k, v]) => `<button class="chip ${tpl === k ? 'active' : ''}" onclick="openPaymentMethodForm(null, '${k}')">${v.icon} ${esc(v.title.split(' (')[0])}</button>`).join('')}</div>`}
    ${formHtml([
      { name: 'title', label: 'العنوان', required: true, value: m?.title || T?.title || '' },
      { name: 'icon', label: 'أيقونة', value: m?.icon || T?.icon || '💳' },
      { name: 'lines', label: 'البيانات — كل سطر: العنوان: القيمة (ولي الأمر هيلاقي زرار نسخ جنب كل قيمة)', type: 'textarea', required: true, value: lines },
      { name: 'note', label: 'ملاحظة لولي الأمر (اختياري)', type: 'textarea', value: m?.note ?? T?.note ?? '' },
      { name: 'sort', label: 'الترتيب', type: 'number', value: m?.sort ?? 0 },
    ], 'حفظ', `<div class="field"><label>تظهر لأسر</label><div class="chips">${Object.entries(COUNTRIES).map(([c, v]) => `<label class="chip"><input type="checkbox" class="pm-ctr" value="${esc(c)}" ${!ctr.length || ctr.includes(c) ? 'checked' : ''}> ${v.flag} ${esc(c)}</label>`).join('')}</div></div>
      <label class="small"><input type="checkbox" id="pm-active" ${m && !m.active ? '' : 'checked'}> ظاهرة لأولياء الأمور</label>
      ${m ? `<button type="button" class="btn btn-ghost sm mt" style="color:var(--bad,#c33)" onclick="deletePaymentMethod(${jsq(m.id)})">🗑 حذف</button>` : ''}`)}`);
  window._formSubmit = () => runSubmit(async () => {
    const fields = fv('lines').split('\n').map(l => { const i = l.indexOf(':'); return i < 0 ? { label: '', value: l.trim() } : { label: l.slice(0, i).trim(), value: l.slice(i + 1).trim() }; }).filter(f => f.value);
    if (!fields.length) throw new Error('اكتب البيانات (سطر واحد على الأقل فيه قيمة)');
    const all = [...document.querySelectorAll('.pm-ctr')], on = all.filter(x => x.checked).map(x => x.value);
    if (!on.length) throw new Error('اختار دولة واحدة على الأقل');
    const row = { title: fv('title'), icon: fv('icon') || '💳', fields, note: fv('note') || null, sort: Number(fv('sort')) || 0,
      countries: on.length === all.length ? null : on, active: document.getElementById('pm-active').checked };
    await q(m ? sb.from('payment_methods').update(row).eq('id', m.id) : sb.from('payment_methods').insert(row));
    showToast('اتحفظت ✓'); openPaymentMethods();
  });
}
async function deletePaymentMethod(id) {
  if (!confirm('تحذف طريقة الدفع دي؟ (لو عايز تخفيها بس، شيل علامة "ظاهرة")')) return;
  try { await q(sb.from('payment_methods').delete().eq('id', id)); showToast('اتحذفت'); openPaymentMethods(); } catch (e) { showToast(e.message || String(e), true); }
}
/* 🏅 معلم الشهر — للأدمن بس: مقارنة جودة الشغل (مش الساعات)، والمعلمين نفسهم مايشوفوش ترتيب */
const TOM_SORT = {
  best: ['⭐ الترشيح', (a, b) => (a.ok === b.ok ? 0 : a.ok ? -1 : 1) || a.s.tutor_cancels - b.s.tutor_cancels || (b.ot ?? -1) - (a.ot ?? -1) || (b.s.thanks || 0) - (a.s.thanks || 0) || (b.s.self_added || 0) / (b.s.done || 1) - (a.s.self_added || 0) / (a.s.done || 1) || b.streak - a.streak || b.s.done - a.s.done],
  cx: ['🛡️ الأقل إلغاءات', (a, b) => (a.ok === b.ok ? 0 : a.ok ? -1 : 1) || a.s.tutor_cancels - b.s.tutor_cancels || b.s.done - a.s.done],
  self: ['📌 بيسجل حصصه بنفسه', (a, b) => (b.s.self_added || 0) / (b.s.done || 1) - (a.s.self_added || 0) / (a.s.done || 1) || b.s.self_added - a.s.self_added],
  rep: ['📝 التقارير في وقتها', (a, b) => (b.ot ?? -1) - (a.ot ?? -1) || b.s.portal_done - a.s.portal_done],
  streak: ['🔥 أطول سلسلة', (a, b) => b.streak - a.streak],
};
async function openTutorOfMonth(off = 0, sort = 'best') {
  const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + off);
  const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`, label = d.toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' });
  openModal('🏅 معلم الشهر', '<div class="empty">جاري الحساب…</div>');
  try {
    const { data, error } = await sb.rpc('tutors_month_scores', { p_month: key }); if (error) throw error;
    const pct = (a, n) => n ? Math.round(a / n * 100) : null;
    const rows = (data || []).map(x => ({ ...x, ot: pct(x.s.on_time, x.s.portal_done), rp: pct(x.s.reported, x.s.portal_done), ok: x.s.done >= 4 })).sort(TOM_SORT[sort][1]);
    window._tom = rows;
    document.getElementById('modal-body').innerHTML = `
      <div class="chips mb">${[[-1, 'الشهر اللي فات'], [0, 'الشهر ده']].map(([o, l]) => `<button class="chip ${off === o ? 'active' : ''}" onclick="openTutorOfMonth(${o}, '${sort}')">${l}</button>`).join('')}</div>
      <div class="chips mb">${Object.entries(TOM_SORT).map(([k, [l]]) => `<button class="chip ${sort === k ? 'active' : ''}" onclick="openTutorOfMonth(${off}, '${k}')">${l}</button>`).join('')}</div>
      <p class="sub small">${esc(label)} — الترتيب ده ليك إنت بس. المعلمين بيشوفوا إنجازاتهم الشخصية من غير مقارنة. الإلغاءات هنا = اللي من المعلم نفسه (مش غياب الطالب ولا "الحصة ماتعملتش" من التقرير). التقارير بتتحسب للي على البوابة بس.</p>
      <div class="list">${rows.map((x, i) => `<div class="card item"><div class="item-head"><div>
          <b>${i < 3 && x.ok ? ['🥇', '🥈', '🥉'][i] + ' ' : ''}${esc(x.name)}</b>${x.ok ? '' : ' <span class="sub small">(أقل من 4 حصص)</span>'}
          <div class="small">${x.s.done} حصة · ${x.s.students} طالب · <span class="${x.s.tutor_cancels ? (x.s.tutor_cancels >= 3 ? 'neg' : 'warn-txt') : ''}">${x.s.tutor_cancels} إلغاء ${isMaleTutor(x) ? 'منه' : 'منها'}</span></div>
          <div class="sub small">${x.portal ? (x.s.portal_done ? `📝 تقارير ${x.rp}% · في وقتها ${x.ot}% · 🔥 ${x.streak}${x.s.reply_median_min != null ? ` · 💬 بيرد في ${x.s.reply_median_min} د` : ''}${x.s.thanks ? ` · 💐 ${x.s.thanks} شكر` : ''}${x.s.self_added ? ` · 📌 سجّل ${x.s.self_added} من ${x.s.done} بنفسه` : ''}` : '📝 لسه مفيش حصص على البوابة الشهر ده') : 'مش على البوابة'}</div></div>
          ${x.ok ? `<button class="btn btn-ghost sm" onclick="tomCongrats(${i}, ${jsq(label)})">💌 تهنئة</button>` : ''}</div></div>`).join('') || '<div class="empty">مفيش حصص في الشهر ده</div>'}</div>`;
  } catch (e) { document.getElementById('modal-body').innerHTML = `<div class="empty">${esc(e.message || String(e))}</div>`; }
}
function tomCongrats(i, label) {
  const x = (window._tom || [])[i]; if (!x) return; const m = isMaleTutor(x), first = String(x.name).replace(/^(أ\.|د\.)\s*/, '').split(' (')[0];
  const good = [x.s.tutor_cancels === 0 && `مفيش ولا حصة اتلغت ${m ? 'منك' : 'منك'}`, x.ot >= 90 && 'تقاريرك كانت في نفس يوم الحصة', x.streak >= 5 && `${x.streak} تقرير ورا بعض في وقتهم`, x.s.students >= 3 && `${x.s.students} طلاب معاك${m ? '' : 'ي'}`, x.s.thanks && `${x.s.thanks === 1 ? 'شكر' : x.s.thanks + ' شكر'} من أولياء الأمور 💐`, x.s.done >= 4 && x.s.self_added / x.s.done >= 0.5 && `بتسجل${m ? '' : 'ي'} حصصك بنفسك 📌`].filter(Boolean);
  window._tomGood = good;
  const text = `${m ? 'أستاذ' : 'مس'} ${first} 🌟\nمبروك! ${m ? 'إنت' : 'إنتي'} *${m ? 'معلم' : 'معلمة'} الشهر* في أستاذ أونلاين — ${label} 🏅\n${good.length ? '\n' + good.map(g => '✔️ ' + g).join('\n') + '\n' : ''}\nشكراً على التزامك واهتمامك بالطلاب، ${m ? 'إنت' : 'إنتي'} فرق معانا فعلاً 💙\n${SIGN_F}`;
  openModal('💌 رسالة تهنئة', `<div class="msg-preview">${esc(text)}</div>${msgActionsHtml(text, { group: byId(state.tutors, x.id)?.whatsapp_group, phone: byId(state.tutors, x.id)?.phone, editTutor: x.id })}<button class="btn btn-brand sm mt" onclick="tomCertificate(${i}, ${jsq(label)})">📜 شهادة تقدير</button> <button class="btn btn-ghost sm mt" onclick="openTutorOfMonth(0)">← رجوع</button>`);
}
/* 📜 شهادة تقدير "معلم/معلمة الشهر" — تصميم ذهبي (js/cert.js): صورة عالية الجودة + PDF A4 + مشاركة واتساب */
const tomCount = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${many}`;
function tomCertGood(x) {
  const m = isMaleTutor(x), s = x.s || {};
  return [
    s.tutor_cancels === 0 && 'التزام كامل بدون أي إلغاء',
    x.ot >= 90 && 'التقارير في نفس يوم الحصة',
    x.streak >= 5 && `${x.streak} تقرير متتالي في موعده`,
    s.thanks && `${tomCount(s.thanks, 'رسالة شكر', 'رسالتين شكر', 'رسائل شكر', 'رسالة شكر')} من أولياء الأمور`,
    s.students >= 3 && `${m ? 'يتابع' : 'تتابع'} ${s.students} ${s.students <= 10 ? 'طلاب' : 'طالباً'} بانتظام`,
    s.done >= 4 && s.self_added / s.done >= 0.5 && (m ? 'يسجّل حصصه بنفسه أولاً بأول' : 'تسجّل حصصها بنفسها أولاً بأول'),
    s.done && `${s.done} حصة خلال الشهر`,
  ].filter(Boolean).slice(0, 3);
}
async function tomCertificate(i, label, again) {
  const x = (window._tom || [])[i]; if (!x) return; const m = isMaleTutor(x);
  if (typeof CERT === 'undefined') return showToast('حدّث الصفحة وجرّب تاني', true);
  const orig = String(x.name).split(' (')[0].replace(/^أ\.\s*/, m ? 'أستاذ ' : 'أستاذة ').replace(/^د\.\s*/, m ? 'دكتور ' : 'دكتورة ').trim();
  const lat = String(label).replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c));
  const nk = 't_' + x.id, name = CERT.nameGet(nk) || orig; // ✏️ اسم مخصّص للشهادة لو اتكتب
  if (!again) showToast('بنجهّز الشهادة… ✨');
  const cv = document.createElement('canvas');
  await CERT.drawTutor(cv, { name, m, monthLabel: lat, year: (lat.match(/\d{4}/) || [''])[0], good: tomCertGood(x), key: x.id,
    issued: new Date().toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }) });
  CERT.show({ cv, again, rename: { key: nk, name, orig, apply: () => tomCertificate(i, label, true) }, title: `شهادة تقدير — ${name}`, fname: `شهادة-${name}-${lat}`.replace(/\s+/g, '-'),
    head: `🏅 ${m ? 'معلم الشهر' : 'معلمة الشهر'}`, sub: `${name} — ${lat}` });
}
/* ----- 📌 حصص سجلها المعلمين بنفسهم من البوابة — مراجعة سريعة ----- */
function openSelfAdded() {
  const list = state.selfAdded || [];
  if (!list.length) { closeModal(); return showToast('مفيش حصص مستنية مراجعة ✓'); }
  const byT = {}; list.forEach(s => (byT[s.tutor_id] ||= []).push(s));
  openModal('📌 حصص سجلها المعلمين', `<p class="sub small">المعلمين بقوا يسجلوا حصصهم بنفسهم (النهارده/بكرة/ميعاد ثابت) والحصة بتظهر في الجدول على طول بالأسعار المتسجلة للطالب. راجع المعاد والمدة — لو تمام دوس ✓، ولو فيه غلط عدّل.</p>
    ${Object.entries(byT).map(([tid, ss]) => `<div class="section-title"><h2>${esc(byId(state.tutors, tid)?.name || 'معلم')}</h2></div><div class="list">${ss.map(s => { const v = sessionView(s);
      return `<div class="card item"><div class="item-head"><div><b>${esc(v.st?.name || '')}</b> <span class="sub small">· ${esc(s.subject || '')}${v.fam ? ' · ' + esc(v.fam.name) : ''}</span>
        <div class="small">${fmtShortDate(s.scheduled_at)} ${timeStr(new Date(s.scheduled_at))} · ${durLabel(s.actual_minutes || s.duration_minutes)} · <span class="${s.status === 'done' ? 'pos' : ''}">${s.status === 'done' ? 'تمت' : s.status === 'scheduled' ? 'مجدولة' : esc(s.status)}</span>${isAdmin ? ` · ${fmt(s.student_price, 2)} ${esc(s.student_currency || '')} / ${fmt(s.tutor_cost_egp, 0)} ج` : ''}</div>
        ${s.notes && s.notes.includes(' — ') ? `<div class="sub small">${esc(s.notes.split(' — ').slice(1).join(' — '))}</div>` : ''}</div>
        <div class="actions" style="margin:0"><button class="btn btn-ok sm" onclick="reviewSelfAdded([${jsq(s.id)}])">✓</button><button class="btn btn-ghost sm" onclick="closeModal(); openSessionForm(${jsq(s.id)})">تعديل</button></div></div></div>`; }).join('')}</div>`).join('')}
    <button class="btn btn-brand block mt" onclick="reviewSelfAdded(null)">✓ كله تمام (${list.length})</button>`);
}
async function reviewSelfAdded(ids) {
  const all = (state.selfAdded || []).map(s => s.id), use = ids || all; if (!use.length) return;
  try { await q(sb.from('sessions').update({ reviewed_at: new Date().toISOString() }).in('id', use));
    state.selfAdded = (state.selfAdded || []).filter(s => !use.includes(s.id)); renderAttention(); openSelfAdded(); showToast(use.length > 1 ? `اتراجعت ${use.length} حصص ✓` : 'اتراجعت ✓');
  } catch (e) { showToast(e.message || String(e), true); }
}
/* 📣 إعلانات التحديثات جوه البوابات (بدل رسايل الجروب) */
const ANN_CTA_L = { tutor: { '': 'من غير زرار', add: '📌 سجّلي حصة', ach: '🏅 إنجازاتي', avail: '🗓️ مواعيدي', link: '🔗 لينكي الثابت', students: '🎒 طلابي', money: '💰 حسابي' },
  parent: { '': 'من غير زرار', kids: '🎒 الأبناء', sess: '📅 الحصص', money: '💳 الحساب', alerts: '🔔 التنبيهات' } };
async function openAnnouncements() {
  openModal('📣 جديد في البوابة', '<div class="empty">جاري التحميل…</div>');
  try {
    const [list, seen] = await Promise.all([q(sb.from('announcements').select('*').order('created_at', { ascending: false }).limit(30)), q(sb.from('announcement_seen').select('announcement_id'))]);
    const cnt = {}; seen.forEach(x => cnt[x.announcement_id] = (cnt[x.announcement_id] || 0) + 1);
    const tutorsOn = state.tutors.filter(t => t.user_id).length;
    state.anns = list;
    document.getElementById('modal-body').innerHTML = `<p class="sub small">أي تحديث مهم بيظهر كارت "جديد ✨" في أول البوابة لحد ما كل واحد يدوس "تمام". أسرع وأوضح من رسالة الجروب، وبتعرف مين شافه.</p>
      <button class="btn btn-brand block mb" onclick="openAnnForm()">➕ إعلان جديد</button>
      <div class="list">${list.map(a => `<div class="card item"><div class="item-head"><div><b>${esc(a.emoji || '📣')} ${esc(a.title)}</b> <span class="badge ${a.audience === 'tutor' ? 'b-done' : 'b-trial'}">${a.audience === 'tutor' ? 'للمعلمين' : 'للأسر'}</span>${a.active ? '' : ' <span class="badge b-cancel">موقوف</span>'}
        <div class="sub small" style="white-space:pre-line">${esc(a.body)}</div>
        <div class="small mt">👁 شافه ${cnt[a.id] || 0}${a.audience === 'tutor' ? ` من ${tutorsOn} على البوابة` : ' أسرة'} · ${fmtShortDate(a.created_at)}</div></div>
        <button class="btn btn-ghost sm" onclick="annToggle(${jsq(a.id)}, ${!a.active})">${a.active ? 'إيقاف' : 'تشغيل'}</button></div></div>`).join('') || '<div class="empty">لسه مفيش إعلانات</div>'}</div>`;
  } catch (e) { document.getElementById('modal-body').innerHTML = `<div class="empty">${esc(e.message || String(e))}</div>`; }
}
function openAnnForm(aud = 'tutor') {
  openModal('➕ إعلان جديد', `<div class="chips mb">${[['tutor', '🧑‍🏫 للمعلمين'], ['parent', '👪 لأولياء الأمور']].map(([k, l]) => `<button class="chip ${aud === k ? 'active' : ''}" onclick="openAnnForm('${k}')">${l}</button>`).join('')}</div>
    ${formHtml([{ name: 'emoji', label: 'إيموجي', value: '✨' }, { name: 'title', label: 'العنوان', required: true, placeholder: 'جديد: …' },
      { name: 'body', label: 'التفاصيل (سطر لكل خطوة)', type: 'textarea', required: true },
      { name: 'cta', label: 'زرار يودّي على', type: 'select', value: '', options: Object.entries(ANN_CTA_L[aud]).map(([v, l]) => ({ v, l })) }], 'نشر')}`);
  window._formSubmit = () => runSubmit(async () => {
    await q(sb.from('announcements').insert({ audience: aud, emoji: fv('emoji') || '📣', title: fv('title'), body: document.getElementById('f_body').value.trim(), cta: fv('cta') || null, created_by: currentUser.id }));
    showToast('اتنشر ✓ هيظهر في البوابة'); openAnnouncements();
  });
}
async function annToggle(id, on) { try { await q(sb.from('announcements').update({ active: on }).eq('id', id)); openAnnouncements(); } catch (e) { showToast(e.message, true); } }
function openMenu() {
  let t = 'auto'; try { t = localStorage.getItem('ostaz_theme') || 'auto'; } catch (e) {}
  openModal('الإعدادات', `
    <div class="sub small mb">${esc(currentSupervisor?.name || '')} · ${isAdmin ? 'أدمن' : 'مشرف'}</div>
    <div class="list">
      <button class="wk-row" onclick="openAlertsPanel()"><span>🔔</span><span><b>إشعارات الحصص</b></span><span></span></button>
      <button class="wk-row" onclick="openTutorRollout()"><span>🧑‍🏫</span><span><b>بوابة المعلمين</b> <span class="sub small">مين دخل وسجّل مواعيده وكتب تقارير</span></span><span></span></button>
      <button class="wk-row" onclick="openPaymentMethods()"><span>💳</span><span><b>طرق الدفع</b> <span class="sub small">${isAdmin ? 'اللي بتظهر لأولياء الأمور في البوابة' : 'انسخها وابعتها لولي الأمر'}</span></span><span></span></button>
      <button class="wk-row" onclick="openParentRollout()"><span>👪</span><span><b>بوابة أولياء الأمور</b> <span class="sub small">مين معاه لينك ومين فتحه</span></span><span></span></button>
      ${isAdmin ? `<button class="wk-row" onclick="closeModal(); switchTab('admin')"><span>🛡️</span><span><b>إدارة المشرفين</b> <span class="sub small">موافقة وصلاحيات</span></span><span></span></button>
      <button class="wk-row" onclick="closeModal(); switchTab('fin'); setTimeout(openFxForm, 400)"><span>💱</span><span><b>أسعار الصرف</b></span><span></span></button>
      <button class="wk-row" onclick="openAnnouncements()"><span>📣</span><span><b>جديد في البوابة</b> <span class="sub small">إعلانات التحديثات للمعلمين والأسر</span></span><span></span></button>
      <button class="wk-row" onclick="openTutorOfMonth(0)"><span>🏅</span><span><b>معلم الشهر</b> <span class="sub small">جودة الشغل: التقارير والإلغاءات</span></span><span></span></button>
      <button class="wk-row" onclick="openBackups()"><span>💾</span><span><b>النسخ الاحتياطية</b> <span class="sub small">كل جمعة تلقائي + تنزيل</span></span><span></span></button>` : ''}
    </div>
    <div class="field mt"><label>المظهر</label><div class="seg-wrap">
      ${[['auto', 'تلقائي'], ['light', '☀️ فاتح'], ['dark', '🌙 غامق']].map(([k, l]) => `<button class="chip ${t === k ? 'active' : ''}" onclick="setTheme('${k}')">${l}</button>`).join('')}
    </div></div>
    <div class="modal-foot"><button class="btn btn-ghost" onclick="closeModal(); signOut()">تسجيل الخروج</button></div>`);
}

// النسخ الاحتياطية: كل جمعة 5:23 الصبح بتتعمل نسخة كاملة (JSON مضغوط) في Storage، وبنحتفظ بآخر 12
async function openBackups() {
  openModal('💾 النسخ الاحتياطية', '<div class="sub small">بيحمّل…</div>');
  let files = [];
  try { const { data, error } = await sb.storage.from('backups').list('', { limit: 50, sortBy: { column: 'name', order: 'desc' } }); if (error) throw error; files = (data || []).filter(f => f.name.startsWith('ostaz-backup-')); }
  catch (e) { return openModal('💾 النسخ الاحتياطية', `<div class="err">${esc(dbError(e))}</div>`); }
  const when = n => { const m = n.match(/(\d{4})-(\d{2})-(\d{2})-(\d{2})-(\d{2})/); return m ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5])) : null; };
  openModal('💾 النسخ الاحتياطية', `<p class="sub small">كل <b>جمعة الصبح</b> بتتعمل نسخة كاملة من بيانات الأكاديمية (الأسر، الطلاب، الحصص، التقارير، المدفوعات، التحويلات، المصاريف…) وبنحتفظ بآخر 12 نسخة (~3 شهور). نزّل نسخة كل فترة واحفظها عندك على Drive أو الكمبيوتر.</p>
    <div class="list">${files.map(f => { const d = when(f.name); return `<div class="card item"><div class="item-head"><span><b>${d ? esc(d.toLocaleDateString('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) : esc(f.name)}</b>
      <span class="sub small">${d ? fmtTime(d.toISOString(), CAIRO_TZ) + ' · ' : ''}${Math.round((f.metadata?.size || 0) / 1024)} KB</span></span>
      <button class="btn btn-ghost sm" onclick="_bkGet(${jsq(f.name)})">📥 نزّل</button></div></div>`; }).join('') || '<div class="card empty small">لسه مفيش نسخ</div>'}</div>
    <div id="form-error" class="err hidden"></div>
    <div class="modal-foot"><button class="btn btn-brand" id="form-submit" onclick="_bkNow()">💾 اعمل نسخة دلوقتي</button><button class="btn btn-ghost" onclick="closeModal()">قفل</button></div>`);
  window._bkGet = async name => {
    try { const { data, error } = await sb.storage.from('backups').createSignedUrl(name, 300, { download: name }); if (error) throw error; location.href = data.signedUrl; }
    catch (e) { showToast(dbError(e), true); }
  };
  window._bkNow = () => runSubmit(async () => {
    const { data, error } = await sb.functions.invoke('weekly-backup', { body: {} });
    if (error || data?.error) throw new Error(data?.error || error.message);
    showToast(`اتعملت نسخة ✓ (${data.kb} KB)`); openBackups();
  });
}

/* 🔔 مين مفعّل تنبيهات الحصص (التذكير المتكرر + الرنّة) ومين لأ — للأسر والمعلمين اللي عندهم حصص في الأسبوعين الجايين */
function alertsGaps() {
  const c = state.alertsCov || {}; const snooze = (() => { try { return JSON.parse(localStorage.getItem('alerts_snooze') || '{}'); } catch (e) { return {}; } })();
  const fresh = id => !(snooze[id] && Date.now() - new Date(snooze[id]) < 7 * 864e5);
  const f = (c.families || []).filter(x => !x.n_push && fresh(x.id)).length, t = (c.tutors || []).filter(x => !x.n_push && fresh(x.id)).length;
  return { f, t, n: f + t };
}
function alertsSnooze(id) { try { const m = JSON.parse(localStorage.getItem('alerts_snooze') || '{}'); m[id] = new Date().toISOString(); localStorage.setItem('alerts_snooze', JSON.stringify(m)); } catch (e) {} renderAttention(); openAlertsCoverage(true); }
async function openAlertsCoverage(noReload) {
  if (!noReload) { try { state.alertsCov = await q(sb.rpc('alerts_coverage')); } catch (e) { return showToast(dbError(e), true); } renderAttention(); }
  const c = state.alertsCov || { families: [], tutors: [] };
  const ago = d => { if (!d) return 'عمرها ما فتحت البوابة'; const n = Math.floor((Date.now() - new Date(d)) / 864e5); return n < 1 ? 'فتحت البوابة النهارده' : `آخر فتح للبوابة من ${n} يوم`; };
  const famTxt = x => { const fam = String(x.name || '').replace(/^(أسرة|عائلة)\s+/, '').replace(/\s*\(.*\)\s*/g, '').trim();
    return `السلام عليكم يا ${fam} 🌷\nعلشان ما تفوتكمش أي حصة، فعّلوا تنبيهات الحصص من البوابة (مرة واحدة بس):\n1️⃣ افتحوا لينك البوابة بتاعتكم\n2️⃣ دوسوا على 🔕 فوق ← «تفعيل التنبيهات» ← سماح\n${'📱 على الآيفون: لازم الأول تضيفوا البوابة للشاشة الرئيسية من Safari (زرار المشاركة ⬆︎ ← إضافة إلى الشاشة الرئيسية) وتفتحوها من الأيقونة.'}\n\nبعدها هيوصلكم تذكير قبل الحصة بساعة وبربع ساعة، ولو ما أكدتوش بيتكرر كل دقيقة في آخر 5 دقايق — ولو البوابة مفتوحة الجوال هيرن لحد ما تدوسوا «داخلين» ⏰\nوتقدروا تجربوا الرنّة من نفس المكان 🔔`; };
  const tutTxt = x => { const tu = byId(state.tutors, x.id) || {}; const m = tu.gender === 'm'; const n = String(x.name || '').replace(/^(أ|د|م)\.\s*/, '').split(' ')[0];
    return `${m ? 'أستاذ' : 'مس'} ${n} إزيك 🌷\nعلشان التذكير يوصلك قبل كل حصة حتى والموبايل مقفول:\n1️⃣ افتح${m ? '' : 'ي'} بوابة المعلمين وسجّل${m ? '' : 'ي'} دخول\n2️⃣ دوس${m ? '' : 'ي'} على 🔕 فوق ← «تفعيل الإشعارات» ← سماح\n📱 على الآيفون لازم البوابة تتضاف للشاشة الرئيسية من Safari الأول.\n\nبعدها التذكير بيتكرر كل دقيقة في آخر 5 دقايق لحد ما ${m ? 'تدوس' : 'تدوسي'} «تمام»، ولو البوابة مفتوحة هترن ⏰ — و${m ? 'تقدر تجرب' : 'تقدري تجربي'} الرنّة من نفس المكان 🔔`; };
  const row = (x, kind) => { const on = x.n_push > 0;
    const sub = kind === 'f' ? `${x.n_sess} حصة جاية · ${x.has_link ? ago(x.last_seen) : '⚠️ مالهاش لينك بوابة لسه'}${x.kid_seen ? ' · الطالب فتح بوابته' : ''}`
      : `${x.n_sess} حصة جاية · ${x.has_login ? (x.has_alarm ? '⏰ المنبه القوي (ntfy) شغال' : '') : '⚠️ مالوش حساب على البوابة'}`;
    const f = kind === 'f' ? byId(state.families, x.id) || {} : null, tu = kind === 't' ? byId(state.tutors, x.id) || {} : null;
    return `<div class="card item"><div class="item-head"><div><b>${esc(x.name)}</b><div class="sub small">${esc(sub)}</div></div>
      <span class="badge ${on ? 'b-done' : 'b-pending'}">${on ? `🔔 مفعّل${x.n_push > 1 ? ' على ' + x.n_push + ' أجهزة' : ''}` : '🔕 مش مفعّل'}</span></div>
      ${on ? '' : `<details class="mt"><summary class="small">💬 رسالة تفعيل جاهزة</summary>${kind === 'f'
        ? msgActionsHtml(famTxt(x), { group: f.whatsapp_group, phone: f.whatsapp, country: f.country, editFamily: f.id })
        : msgActionsHtml(tutTxt(x), { group: tu.whatsapp_group, phone: tu.phone, editTutor: tu.id })}</details>
        <button class="btn btn-ghost sm mt" onclick="alertsSnooze(${jsq(x.id)})">⏸ بعتلهم — فكّرني بعد أسبوع</button>`}</div>`; };
  const F = c.families || [], Tt = c.tutors || [];
  openModal('🔔 تنبيهات الحصص — مين مفعّل', `<p class="sub small">اللي مفعّل التنبيهات بيوصله تذكير قبل الحصة، وفي آخر 5 دقايق بيتكرر كل دقيقة لحد ما يأكد، ولو البوابة مفتوحة بترن بصوت عالي. اللي مش مفعّل مش بيوصله أي حاجة — ابعتله الرسالة الجاهزة.</p>
    <div class="section-title"><h2>👨‍👩‍👧 الأسر (${F.filter(x => x.n_push).length}/${F.length} مفعّلين)</h2></div><div class="list">${F.map(x => row(x, 'f')).join('') || '<div class="card empty">مفيش أسر عندها حصص في الأسبوعين الجايين</div>'}</div>
    <div class="section-title"><h2>👩‍🏫 المعلمين (${Tt.filter(x => x.n_push).length}/${Tt.length} مفعّلين)</h2></div><div class="list">${Tt.map(x => row(x, 't')).join('') || '<div class="card empty">مفيش</div>'}</div>`);
}
/* 🕵️ إشارات تسرّب محتمل: طالب وقف مع معلم معيّن ومحدش كمّل المادة، والمعلم نفسه ساعاته قلّت، والأسرة كانت مبسوطة… */
const LEAK_V = { ok: '✓ عادي — فيه سبب معروف', watch: '👀 تحت المراقبة', leak: '🚩 تسرّب مؤكد' };
async function openLeaks() {
  try { state.leaks = (await q(sb.rpc('leak_risk'))) || []; } catch (e) {}
  renderAttention();
  const L = state.leaks || [];
  openModal(`🕵️ إشارات تسرّب محتمل (${L.length})`, `<p class="sub">دي مش اتهام — دي حالات النظام شايف فيها النمط اللي بيحصل لما معلم وأسرة يتفقوا برا: الحصص مع المعلم ده وقفت ومحدش كمّل المادة مع حد تاني، وغالباً ساعات المعلم كله قلّت في نفس الوقت. اطمن على الأسرة الأول، وبعدها اختار الحكم — الحالة بتختفي ومش بترجع غير لو حاجة اتغيرت.</p>
    <div class="list">${L.map((x, i) => { const f = byId(state.families, x.family_id) || {}, tu = byId(state.tutors, x.tutor_id) || {};
      const fam = String(x.family || '').replace(/^(أسرة|عائلة)\s+/, '').replace(/\s*\(.*\)\s*/g, '').trim();
      const t = `السلام عليكم ورحمة الله يا ${fam} 🌷\nإزيكم وإزي ${x.students}؟\nحابين نطمن عليكم — لاحظنا إن حصص ${x.subjects || 'المادة'} وقفت من حوالي ${x.days} يوم.\nهل فيه أي ملاحظة على الحصص أو المعلم، أو حابين نغيّر المواعيد أو نرشّح معلم تاني؟ رأيكم يهمنا جداً 🙏\nفريق الإشراف – أكاديمية أستاذ أونلاين`;
      return `<div class="card item"><div class="item-head"><div><b>${esc(x.students)}</b> <span class="sub">· ${esc(x.family || '')}</span>
          <div class="small">${esc(x.subjects || '')} مع <b>${esc(x.tutor || '')}</b> · آخر حصة من ${x.days} يوم · كان ${x.base_wk}/أسبوع ← ${x.recent_wk}</div></div>
          <span class="badge ${x.score >= 5 ? 'b-cancel' : 'b-pending'}">${x.score >= 5 ? 'قوية' : 'متوسطة'}</span></div>
        <ul class="small" style="margin:6px 0;padding-inline-start:18px">${(x.reasons || []).map(r => `<li>${esc(r)}</li>`).join('')}</ul>
        ${x.review_note ? `<div class="sub small">📝 آخر مراجعة: ${esc(LEAK_V[x.verdict] || '')} — ${esc(x.review_note)}</div>` : ''}
        <details class="mt"><summary class="small">💬 رسالة اطمئنان للأسرة (من غير ذكر المعلم)</summary>${msgActionsHtml(t, { group: f.whatsapp_group, phone: f.whatsapp, country: f.country, editFamily: f.id })}</details>
        <div class="row-gap mt" style="flex-wrap:wrap">
          <button class="btn btn-ghost sm" onclick="openTutorNudge({tutor_id:${jsq(x.tutor_id)}})">🔔 اسأل المعلم</button>
          <input id="lk-n${i}" class="input" style="flex:1;min-width:140px" placeholder="ملاحظة (السبب / اللي عرفته)">
        </div>
        <div class="row-gap mt" style="flex-wrap:wrap">${Object.entries(LEAK_V).map(([k, l]) => `<button class="btn ${k === 'leak' ? 'btn-danger' : 'btn-ghost'} sm" onclick="leakReview(${i}, '${k}')">${l}</button>`).join('')}</div></div>`; }).join('') || '<div class="empty">مفيش إشارات دلوقتي 👌</div>'}</div>
    <p class="sub small">💡 "عادي" بيخفيها 45 يوم، "تحت المراقبة" أسبوعين، وأي حصة جديدة مع نفس المعلم بتلغي الإشارة لوحدها. نصيحة: مكالمة اطمئنان لولي الأمر كل شهرين بسؤال بسيط «حد كلّمكم برا الأكاديمية؟» بتكشف وبتردع.</p>`);
}
async function leakReview(i, verdict) {
  const x = (state.leaks || [])[i]; if (!x) return;
  const note = document.getElementById('lk-n' + i)?.value?.trim() || null;
  if (verdict !== 'ok' && !note) return showToast('اكتب ملاحظة صغيرة باللي عرفته', true);
  try {
    await q(sb.from('leak_reviews').upsert((x.student_ids || []).map(sid => ({ student_id: sid, tutor_id: x.tutor_id, reviewed_at: new Date().toISOString(), reviewed_by: currentUser.id, verdict, note }))));
    showToast(verdict === 'leak' ? '🚩 اتسجل — راجع عقد المعلم والخطوة الجاية' : 'اتسجل ✓'); openLeaks();
  } catch (e) { showToast(dbError(e), true); }
}

/* 💌 رسايل الشكر: الشريط فوق للجديد بس — والمكان الثابت هنا (كل المعلمين أو معلم واحد، بفلتر الشهر) */
function openThanksMsgs(tutorId) {
  const L0 = state.thanksAll || [];
  if (!tutorId) { try { localStorage.setItem('thxSeen', state.thxMsgs?.[0]?.message_at || new Date().toISOString()); } catch (e) {} renderAttention(); }
  const months = [...new Set(L0.map(x => (x.message_at || x.created_at).slice(0, 7)))];
  window._thxF = { tutor: tutorId || '', month: '', onlyMsg: !tutorId };
  const tids = [...new Set(L0.map(x => x.tutor_id))].map(id => byId(state.tutors, id)).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  openModal(tutorId ? '💌 شكر ' + (byId(state.tutors, tutorId)?.name || '') : '💌 كل رسايل الشكر', `
    <div class="row-gap mb" style="flex-wrap:wrap">
      <select class="input" style="flex:1;min-width:140px" onchange="_thxF.tutor=this.value;thxRender()"><option value="">كل المعلمين</option>${tids.map(t => `<option value="${t.id}" ${t.id === tutorId ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select>
      <select class="input" style="flex:1;min-width:120px" onchange="_thxF.month=this.value;thxRender()"><option value="">كل الشهور</option>${months.map(m => `<option value="${m}">${esc(new Date(m + '-01').toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' }))}</option>`).join('')}</select>
      <label class="small row-gap" style="align-items:center"><input type="checkbox" ${!tutorId ? 'checked' : ''} onchange="_thxF.onlyMsg=this.checked;thxRender()"> اللي فيها كلام بس</label>
    </div><div id="thx-list"></div>`);
  thxRender();
}
function thxRender() {
  const F = window._thxF || {}, el = document.getElementById('thx-list'); if (!el) return;
  const L = (state.thanksAll || []).filter(x => (!F.tutor || x.tutor_id === F.tutor) && (!F.month || (x.message_at || x.created_at).startsWith(F.month)) && (!F.onlyMsg || x.message));
  const nMsg = L.filter(x => x.message).length;
  el.innerHTML = `<div class="sub small mb">${L.length} ${L.length === 1 ? 'شكر' : 'شكر'}${nMsg ? ` · ${nMsg} فيها كلام` : ''}</div><div class="list">${L.map(x => { const f = byId(state.families, x.family_id), t = byId(state.tutors, x.tutor_id), se = byId(allLoadedSessions(), x.session_id), st = se ? byId(state.students, se.student_id) : null;
    return `<div class="card item"><div class="small"><b>${esc(f?.name || '')}</b>${st ? ` · ${esc(st.name)}` : ''} → <b>${esc(t?.name || '')}</b>${se ? ` <span class="sub">· ${esc(se.subject || '')} ${fmtShortDate(se.scheduled_at)}</span>` : ''} <span class="sub">· ${ago(x.message_at || x.created_at)}</span></div>
      ${x.message ? `<div class="mt" style="white-space:pre-wrap">💌 «${esc(x.message)}»</div>` : '<div class="sub small mt">💐 شكر من غير كلام</div>'}${x.reply ? `<div class="sub small mt">🤍 رد المعلم: «${esc(x.reply)}» · ${ago(x.reply_at)}</div>` : ''}</div>`; }).join('') || '<div class="empty">مفيش</div>'}</div>`;
}
