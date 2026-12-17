// فحص سريع قبل أي نشر:  node scripts/smoke.js
// 1) كل ملفات JS سليمة نحوياً  2) كل دالة متنادية من onclick/oninput… موجودة فعلاً
// 3) (لو Playwright متسطب) التطبيق بيتحمّل في متصفح من غير أخطاء — بقاعدة بيانات وهمية، مفيش أي اتصال حقيقي
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const files = ['parent.js', 'learn.js', 'tutor.js', 'helper.js', 'update.js', 'sw.js', ...fs.readdirSync(path.join(root, 'js')).map(f => 'js/' + f)];
let bad = 0;
for (const f of files) { try { execFileSync(process.execPath, ['--check', path.join(root, f)], { stdio: 'pipe' }); } catch (e) { bad++; console.log('✗ syntax', f, String(e.stderr).split('\n').slice(0, 4).join('\n')); } }

const src = files.filter(f => f !== 'sw.js').map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n') + fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const defined = new Set();
for (const m of src.matchAll(/(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(|(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=|window\.([A-Za-z_$][\w$]*)\s*=/g)) defined.add(m[1] || m[2] || m[3]);
const BUILTIN = new Set(['if', 'confirm', 'alert', 'prompt', 'event', 'this', 'return', 'history', 'location', 'document', 'window', 'setTimeout', 'navigator', 'state', 'T', 'P', 'SQ', 'Number', 'String', 'JSON', 'Math', 'Date', 'encodeURIComponent', 'open', 'print', 'scrollTo', 'async', 'Set', 'Object', 'Array', 'Boolean', 'parseInt', 'parseFloat']);
const missing = new Map();
for (const m of src.matchAll(/on(?:click|change|input|submit|keydown|keyup)="([^"]*)"/g)) {
  for (const c of m[1].matchAll(/(?:^|[;\s(!&|?:])([A-Za-z_$][\w$]*)\s*\(/g)) {
    const n = c[1]; if (BUILTIN.has(n) || defined.has(n)) continue;
    if (/\.\s*$/.test(m[1].slice(0, c.index + c[0].indexOf(n)))) continue; // obj.method(
    missing.set(n, (missing.get(n) || 0) + 1);
  }
}
if (missing.size) { bad++; console.log('✗ دوال متنادية ومش موجودة:', [...missing.keys()].join(', ')); }
// 4) رقم النسخة في index.html لازم يساوي version.json — لو اختلفوا التطبيق هيفضل يعمل ريفرش لوحده كل شوية
{ const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), meta = (html.match(/name="app-version" content="([^"]+)"/) || [])[1], v = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8')).v;
  if (meta !== v) { bad++; console.log(`✗ نسخة index.html (${meta}) مش زي version.json (${v})`); } }
console.log(bad ? '' : `✓ ${files.length} ملف سليم، و${defined.size} دالة/ثابت معرّفين`);

let pw; try { pw = require('playwright'); } catch (e) { console.log('— Playwright مش متسطب: اتخطينا فحص المتصفح'); process.exit(bad ? 1 : 0); }
const http = require('http');
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep) || f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(root)) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : f.endsWith('.json') ? 'application/json' : 'text/html' }); r.end(d); }); }).listen(0, async () => {
  const port = srv.address().port, b = await pw.chromium.launch(), p = await b.newPage(), errs = [];
  p.on('pageerror', e => errs.push('ERR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('CONSOLE ' + m.text().slice(0, 150)); });
  await p.route(/^https?:\/\/(?!localhost|127\.0\.0\.1).*/, r => /cdn\.jsdelivr\.net.*supabase/.test(r.request().url()) ? r.fulfill({ contentType: 'text/javascript', body: `
    const chain = () => new Proxy(function(){}, { get: (t, k) => k === 'then' ? (res => res({ data: [], error: null })) : chain(), apply: () => chain() });
    window.supabase = { createClient: () => ({ auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: {} } }), getUser: async () => ({ data: { user: null } }) },
      from: () => chain(), rpc: () => chain(), functions: { invoke: async () => ({ data: null }) }, storage: { from: () => chain() }, channel: () => chain(), removeChannel(){} }) };` }) : r.abort());
  await p.goto(`http://localhost:${port}/index.html`); await p.waitForTimeout(1500);
  const und = await p.evaluate(names => names.filter(n => typeof window[n] === 'undefined'), ['openMenu', 'renderAttention', 'openClaims', 'openMonthClose', 'openTutorRollout', 'openParentRollout', 'openDrifting', 'tutorRender', 'parentReceiptForm']);
  if (und.length) errs.push('ناقص: ' + und.join(', '));
  console.log(errs.length ? '✗ المتصفح:\n' + errs.join('\n') : '✓ التطبيق اتحمّل في المتصفح من غير أخطاء');
  await b.close(); srv.close(); process.exit(bad || errs.length ? 1 : 0);
});
