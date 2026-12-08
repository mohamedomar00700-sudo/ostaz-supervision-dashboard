// Service worker: shows session alerts pushed from the server even when the app is closed.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

// صيغة المذكر لإشعارات المعلم الراجل: البوابة بتحفظ صيغة المعلم اللي داخل على الجهاز ده (ostaz-meta)
const MASC = [['مش محتاجة', 'مش محتاج'], ['مشغولة فيه', 'مشغول فيه'], ['عايزة', 'عايز'], ['معاكي', 'معاك'], ['عليكي', 'عليك'], ['ليكي', 'ليك'], ['بيكي', 'بيك'], ['انتي', 'انت'], ['إنتي', 'إنت'],
  ['اكتبيه', 'اكتبه'], ['واكتبي', 'واكتب'], ['اكتبي', 'اكتب'], ['تكتبي', 'تكتب'], ['بتكتبيها', 'بتكتبها'], ['اختاري', 'اختار'], ['وسجّلي', 'وسجّل'], ['سجّليها', 'سجّلها'], ['سجّلي', 'سجّل'], ['ماسجلتيش', 'ماسجلتش'],
  ['وابعتيه', 'وابعته'], ['ابعتيه', 'ابعته'], ['تبعتيه', 'تبعته'], ['ابعتي', 'ابعت'], ['انسخيه', 'انسخه'], ['انسخي', 'انسخ'], ['فعّليها', 'فعّلها'], ['فعّلي', 'فعّل'], ['تبلّغي', 'تبلّغ'], ['بلّغي', 'بلّغ'],
  ['ودوسي', 'ودوس'], ['دوسي', 'دوس'], ['وتقدري', 'وتقدر'], ['تقدري', 'تقدر'], ['وافتحي', 'وافتح'], ['افتحي', 'افتح'], ['أكدتي', 'أكدت'], ['أكّدي', 'أكّد'], ['أكدي', 'أكد'], ['ضيفي', 'ضيف'], ['اطلبي', 'اطلب'], ['طلبتي', 'طلبت'],
  ['ردّي', 'ردّ'], ['تسحبي', 'تسحب'], ['اسحبي', 'اسحب'], ['الصقيه', 'الصقه'], ['تشيليها', 'تشيلها'], ['شيلي', 'شيل'], ['علّميه', 'علّمه'], ['تعلّمي', 'تعلّم'], ['علّمي', 'علّم'], ['تاخدي', 'تاخد'], ['عملتي', 'عملت'],
  ['تواصلي', 'تواصل'], ['حطي', 'حط'], ['جرّبي', 'جرّب'], ['جربي', 'جرب'], ['وحدّثي', 'وحدّث'], ['فكّرتي', 'فكّرت'], ['فكّري', 'فكّر'], ['بدأتي', 'بدأت'], ['راجعيهم', 'راجعهم'], ['كلّمي', 'كلّم'], ['متنسيش', 'متنساش'],
  ['حاولي', 'حاول'], ['كملي', 'كمّل'], ['تعدّلي', 'تعدّل'], ['عدّلي', 'عدّل'], ['اضغطي', 'اضغط'], ['حرّكي', 'حرّك'], ['تمسحي', 'تمسح'], ['شفتي', 'شفت'], ['خلصتي', 'خلصت'], ['حضرتي', 'حضرت'], ['اكتبيهم', 'اكتبهم'],
  ['بوابة المعلمات', 'بوابة المعلمين'], ['احتجتي', 'احتجت'], ['اسألي', 'اسأل'], ['بتعمليها', 'بتعملها'], ['تجرّبي', 'تجرّب'], ['جرّبي', 'جرّب'], ['تحبي', 'تحب'], ['تخرجي', 'تخرج'], ['تراجعي', 'تراجع'],
  ['تسجّلي', 'تسجّل'], ['تكلميهم', 'تكلمهم'], ['تنسخيه', 'تنسخه'], ['تنسخيها', 'تنسخها'], ['جاوبي', 'جاوب'], ['راجعيها', 'راجعها'], ['راجعي', 'راجع'], ['سيبيه', 'سيبه'], ['عرفتي', 'عرفت'],
  ['فعّليه', 'فعّله'], ['وابعتيها', 'وابعتها'], ['ابعتيها', 'ابعتها'], ['وتنفّذيه', 'وتنفّذه'], ['تنفّذي', 'تنفّذ'], ['نفّذي', 'نفّذ'], ['الزقي', 'الزق'], ['تعمليها', 'تعملها'], ['تعملي', 'تعمل'], ['عملتيها', 'عملتها'],
  ['لاقيتي', 'لاقيت'], ['قوليلي', 'قولّي'], ['قولي', 'قول'], ['استني', 'استنى'], ['متقلقيش', 'متقلقش'], ['ارجعي', 'ارجع'], ['اسمعي', 'اسمع'], ['اتكلمي', 'اتكلم']];
MASC.push(['وادخلي', 'وادخل'], ['ادخلي', 'ادخل'], ['وأكدي', 'وأكد'], ['واكتبيهم', 'واكتبهم'], ['ودوسي', 'ودوس']);
const MASC_RE = new RegExp(`(^|[^\u0600-\u06FF])(${MASC.map(x => x[0]).sort((a, b) => b.length - a.length).join('|')})(?=$|[^\u0600-\u06FF])`, 'g');
const MASC_MAP = Object.fromEntries(MASC);
const toMasc = s => typeof s === 'string' ? s.replace(MASC_RE, (m, pre, w) => pre + (MASC_MAP[w] || w)) : s;
async function deviceTutorMale() {
  try { const c = await caches.open('ostaz-meta'); const r = await c.match('/__tutor_gender'); return r ? (await r.text()) === 'm' : false; } catch (_) { return false; }
}

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data && e.data.text() }; }
  e.waitUntil((async () => {
  if (await deviceTutorMale()) { d.title = toMasc(d.title); d.body = toMasc(d.body); if (Array.isArray(d.actions)) d.actions = d.actions.map(a => ({ ...a, title: toMasc(a.title) })); }
  return self.registration.showNotification(d.title || 'أستاذ أونلاين', {
    body: d.body || '',
    tag: d.tag,
    renotify: !!d.tag,
    requireInteraction: !!d.requireInteraction,
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    vibrate: [400, 150, 400, 150, 800],
    dir: 'rtl',
    lang: 'ar',
    actions: Array.isArray(d.actions) ? d.actions.slice(0, 2) : undefined,
    data: { url: d.url || './', ack: d.ack || null },
  });
  })());
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const d = e.notification.data || {};
  const url = new URL(d.url || './', self.registration.scope).href;
  // أي ضغطة على الإشعار (أو زر «تم») = تأكيد إن الشخص شاف التذكير
  const ack = d.ack && d.ack.url ? fetch(d.ack.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d.ack.body) }).catch(() => {}) : Promise.resolve();
  if (e.action === 'ack') return e.waitUntil(ack);
  e.waitUntil((async () => {
    await ack;
    if (!url.startsWith(self.registration.scope)) return self.clients.openWindow(url); // لينك الحصة (زوم / ميت)
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of list) {
      if (c.url.startsWith(self.registration.scope)) {
        await c.focus();
        if ('navigate' in c) { try { await c.navigate(url); } catch (_) {} }
        return;
      }
    }
    await self.clients.openWindow(url);
  })());
});
