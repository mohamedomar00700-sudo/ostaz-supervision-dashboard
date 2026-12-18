/* ================= 🏠 بيت صقّور — أستاذ أونلاين =================
   البيت بايظ (شباك مكسور والتلج داخل، اللمبة محروقة، ماسورة بتنقّط، فار، رف واقع)
   والطالب بيصلّحه بنقط ⚡ اللي كسبها من المذاكرة (رحلات الدروس + التمارين + الحصص + الواجبات).
   - النقط ما بتقلّش من المستوى: الرصيد = كل النقط − اللي اتصرف في التصليح
   - الأسعار متسجّلة في السيرفر (_house_cost) علشان محدش يغيّرها
   بيستخدم: sMascot, pGame, lSfx, lConfetti, lSparks, lHaptic, sCelebrate, sTab */

const HS_ITEMS = [
  { k: 'window', ic: '🪟', name: 'الشباك', cost: 40, x: 23, y: 30, say: 'بررر 🥶 الشباك مكسور والتلج داخل علينا! يلا نصلّحه؟', ok: 'الشباك اتصلّح والبرد وقف! 🥳 دفيت أخيرًا' },
  { k: 'lamp', ic: '💡', name: 'اللمبة', cost: 60, x: 50, y: 18, say: 'الأوضة ضلمة أوي 😕 اللمبة محروقة', ok: 'نوّرت الدنيا! 💡 كده أقدر أذاكر معاك' },
  { k: 'pipe', ic: '🔧', name: 'الماسورة', cost: 80, x: 88, y: 42, say: 'الماسورة بتنقّط وعملت بركة مية على الأرض 💧', ok: 'الماسورة بقت زي الفل 🔧 والأرض نشفت' },
  { k: 'mouse', ic: '🐭', name: 'جحر الفار', cost: 100, x: 72, y: 76, say: 'إيه ده؟! 😱 فار طالع من الحيطة!', ok: 'قفلنا الجحر والفار مشي 👋 وجبنا سجادة حلوة' },
  { k: 'shelf', ic: '📚', name: 'رف الكتب', cost: 120, x: 64, y: 47, say: 'الرف وقع والكتب كلها على الأرض 📚', ok: 'الرف رجع والكتب اترصّت 📚 ومعاها كاس البطولة 🏆' },
];
const hsKid = () => (P.data?.kids || [])[0];
const hsFixed = () => new Set((P.house || []).map(x => x.item));
function hsWallet() {
  const k = hsKid(); if (!k || typeof pGame !== 'function') return 0;
  const spent = (P.house || []).reduce((a, x) => a + (Number(x.cost) || 0), 0);
  return Math.max(0, pGame(k.id).xp - spent);
}
const hsNext = () => HS_ITEMS.find(i => !hsFixed().has(i.k));

// 🖼️ الأوضة (رسم أصلي SVG) — كل عطل ليه شكل بايظ وشكل متصلّح
function hsRoomSvg(F) {
  const f = k => F.has(k);
  const snow = Array.from({ length: 14 }, (_, i) => `<circle class="hs-flake" cx="${40 + (i * 37) % 110}" cy="${70 + (i * 23) % 90}" r="${1.5 + (i % 3)}" style="--d:${(i % 7) * .35}s;--x:${(i % 5) * 9 + 10}px"/>`).join('');
  const books = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#ec4899'];
  return `<svg class="hs-svg" viewBox="0 0 360 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="hsWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1db"/><stop offset="1" stop-color="#f7d9ad"/></linearGradient>
    <linearGradient id="hsSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e3a8a"/><stop offset="1" stop-color="#60a5fa"/></linearGradient>
    <linearGradient id="hsFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d4975e"/><stop offset="1" stop-color="#b06f38"/></linearGradient>
    <radialGradient id="hsGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff7c2" stop-opacity=".9"/><stop offset="1" stop-color="#fff7c2" stop-opacity="0"/></radialGradient>
    <pattern id="hsPaper" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M12 4 l2 4 4 .6-3 3 .8 4-3.8-2-3.8 2 .8-4-3-3 4-.6z" fill="#f2c98f" opacity=".35"/></pattern>
  </defs>
  <rect width="360" height="300" fill="url(#hsWall)"/><rect width="360" height="300" fill="url(#hsPaper)"/>
  <rect y="300" width="360" height="120" fill="url(#hsFloor)"/>
  ${[330, 360, 395].map(y => `<line x1="0" y1="${y}" x2="360" y2="${y}" stroke="#9a5d2c" stroke-opacity=".35"/>`).join('')}
  ${[60, 150, 240, 320].map((x, i) => `<line x1="${x + (i % 2) * 30}" y1="300" x2="${x + (i % 2) * 30}" y2="420" stroke="#9a5d2c" stroke-opacity=".25"/>`).join('')}
  <rect y="292" width="360" height="10" fill="#8b5e34"/>

  <!-- 🪟 الشباك -->
  <g class="hs-it hs-window">
    <rect x="28" y="58" width="114" height="114" rx="6" fill="#8b5e34"/>
    <rect x="36" y="66" width="98" height="98" fill="url(#hsSky)"/>
    <circle cx="112" cy="86" r="9" fill="#fef9c3"/>
    <path d="M36 150 q20-12 40-2 t58-6 v22 h-98z" fill="#e0f2fe"/>
    ${f('window') ? `<line x1="85" y1="66" x2="85" y2="164" stroke="#8b5e34" stroke-width="5"/><line x1="36" y1="115" x2="134" y2="115" stroke="#8b5e34" stroke-width="5"/>
      <path d="M44 74 l16 0 l-16 16z" fill="#fff" opacity=".35"/>
      <path d="M22 52 q22 60 6 124 l18 0 q10-64-4-124z" fill="#f472b6"/><path d="M148 52 q-22 60-6 124 l-18 0 q-10-64 4-124z" fill="#f472b6"/>
      <rect x="18" y="48" width="134" height="8" rx="4" fill="#be185d"/>`
    : `<path d="M60 66 l14 30 l-20 18 l26 12 l-8 38 M74 96 l40-10 l20 24 M80 126 l30 18" stroke="#fff" stroke-width="2" fill="none" opacity=".9"/>
      <path d="M86 66 l26 0 l-12 22z" fill="#0b1640"/>
      <g class="hs-snow">${snow}</g>`}
  </g>

  <!-- 💡 اللمبة -->
  <g class="hs-it hs-lamp">
    <line x1="180" y1="0" x2="180" y2="38" stroke="#334155" stroke-width="2"/>
    ${f('lamp') ? `<circle cx="180" cy="72" r="120" fill="url(#hsGlow)" class="hs-glow"/>` : ''}
    <path d="M160 40 h40 l12 26 h-64z" fill="${f('lamp') ? '#f59e0b' : '#64748b'}"/>
    <circle cx="180" cy="70" r="8" fill="${f('lamp') ? '#fde047' : '#94a3b8'}"/>
    ${f('lamp') ? '' : '<path d="M176 66 l4 4 l-3 3" stroke="#334155" stroke-width="1.5" fill="none"/>'}
  </g>

  <!-- 📚 الرف -->
  <g class="hs-it hs-shelf">
    ${f('shelf') ? `<rect x="196" y="150" width="96" height="7" rx="2" fill="#8b5e34"/><rect x="196" y="200" width="96" height="7" rx="2" fill="#8b5e34"/>
      ${books.map((c, i) => `<rect x="${200 + i * 11}" y="${122 + (i % 2) * 4}" width="9" height="${28 - (i % 2) * 4}" rx="1.5" fill="${c}"/>`).join('')}
      <g transform="translate(272 172)"><path d="M-8 0 h16 l-3 14 h-10z" fill="#f59e0b"/><rect x="-6" y="14" width="12" height="5" fill="#b45309"/><path d="M-8 2 q-7 2-5 8 M8 2 q7 2 5 8" stroke="#f59e0b" stroke-width="2" fill="none"/></g>
      ${books.slice(0, 4).map((c, i) => `<rect x="${202 + i * 12}" y="${176 + (i % 2) * 3}" width="10" height="${24 - (i % 2) * 3}" rx="1.5" fill="${c}"/>`).join('')}`
    : `<rect x="196" y="150" width="96" height="7" rx="2" fill="#8b5e34"/>
      <rect x="196" y="200" width="96" height="7" rx="2" fill="#8b5e34" transform="rotate(14 196 203)"/>
      ${books.map((c, i) => `<rect x="${200 + i * 14}" y="${376 - (i % 3) * 4}" width="20" height="8" rx="1.5" fill="${c}" transform="rotate(${(i % 2 ? 1 : -1) * (8 + i * 5)} ${210 + i * 14} 380)"/>`).join('')}
      <rect x="203" y="128" width="9" height="22" rx="1.5" fill="#3b82f6" transform="rotate(-20 207 150)"/>`}
  </g>

  <!-- 🔧 الماسورة -->
  <g class="hs-it hs-pipe">
    <rect x="322" y="0" width="14" height="296" fill="#94a3b8"/><rect x="322" y="0" width="4" height="296" fill="#cbd5e1"/>
    <rect x="318" y="140" width="22" height="14" rx="3" fill="${f('pipe') ? '#475569' : '#64748b'}"/>
    ${f('pipe') ? `<rect x="316" y="143" width="26" height="4" fill="#f59e0b"/>
      <g transform="translate(300 300)"><path d="M-14 0 h28 l-4 24 h-20z" fill="#c2410c"/><path d="M0 0 q-14-26 -4-40 M0 0 q12-22 6-38 M0 0 q-2-20 0-34" stroke="#16a34a" stroke-width="5" fill="none" stroke-linecap="round"/></g>`
    : `<ellipse class="hs-drop" cx="329" cy="160" rx="3" ry="5" fill="#38bdf8"/><ellipse class="hs-drop d2" cx="329" cy="160" rx="3" ry="5" fill="#38bdf8"/>
      <ellipse cx="320" cy="338" rx="34" ry="9" fill="#7dd3fc" opacity=".7" class="hs-puddle"/>`}
  </g>

  <!-- 🐭 جحر الفار -->
  <g class="hs-it hs-mouse">
    ${f('mouse') ? `<rect x="238" y="270" width="34" height="26" rx="3" fill="#a16207"/><circle cx="243" cy="276" r="1.6" fill="#422006"/><circle cx="267" cy="276" r="1.6" fill="#422006"/><circle cx="243" cy="290" r="1.6" fill="#422006"/><circle cx="267" cy="290" r="1.6" fill="#422006"/>
      <ellipse cx="170" cy="372" rx="112" ry="26" fill="#7c3aed" opacity=".85"/><ellipse cx="170" cy="372" rx="92" ry="19" fill="none" stroke="#fde68a" stroke-width="3" stroke-dasharray="6 5"/>`
    : `<path d="M240 296 v-14 a15 15 0 0 1 30 0 v14z" fill="#1f2937"/>
      <g class="hs-mous"><ellipse cx="262" cy="292" rx="15" ry="9" fill="#9ca3af"/><circle cx="251" cy="284" r="5" fill="#9ca3af"/><circle cx="251" cy="284" r="2.6" fill="#f9a8d4"/>
      <circle cx="250" cy="291" r="1.8" fill="#111"/><circle cx="246" cy="293" r="1.4" fill="#f472b6"/><path d="M277 293 q14 2 18 -8" stroke="#9ca3af" stroke-width="2" fill="none"/></g>`}
  </g>

  ${f('window') ? '' : '<rect width="360" height="420" fill="#93c5fd" opacity=".16" pointer-events="none"/>'}
  ${f('lamp') ? '' : '<rect width="360" height="420" fill="#0f172a" opacity=".32" pointer-events="none" class="hs-dark"/>'}
</svg>`;
}

// 🏠 كارت الرئيسية
function hsCardHtml() {
  if (P.mode !== 'student' || !hsKid()) return '';
  const F = hsFixed(), n = HS_ITEMS.filter(i => F.has(i.k)).length, nx = hsNext(), w = hsWallet(), can = nx && w >= nx.cost;
  return `<button class="s-card hs-card ${can ? 'can' : ''}" onclick="hsOpen()">
    <div class="hs-card-art">${n >= HS_ITEMS.length ? '🏡' : '🏚️'}</div>
    <div class="hs-card-t"><b>🏠 بيت صقّور</b>
      <div class="sub small">${n >= HS_ITEMS.length ? 'البيت اتصلّح كله! 🎉 الأوضة الجاية قريب' : can ? `معاك ⚡${w} — تقدر تصلّح ${nx.name} دلوقتي! 🔨` : `${nx.say.split(/[!؟]/)[0]}… ذاكر واكسب ⚡ ونصلّحه`}</div>
      <div class="hs-dots">${HS_ITEMS.map(i => `<i class="${F.has(i.k) ? 'on' : ''}">${i.ic}</i>`).join('')}</div></div>
    <span class="hs-go">${can ? '🔨' : '⬅'}</span></button>`;
}

function hsOpen() {
  let el = document.getElementById('hs'); if (!el) { el = document.createElement('div'); el.id = 'hs'; el.className = 'hs'; document.body.appendChild(el); }
  document.body.style.overflow = 'hidden'; hsRender(); if (typeof lSfx === 'function') lSfx('whoosh');
}
function hsClose() { document.getElementById('hs')?.remove(); document.body.style.overflow = ''; if (typeof parentRender === 'function') parentRender(); }
function hsRender(msg) {
  const el = document.getElementById('hs'); if (!el) return;
  const F = hsFixed(), n = HS_ITEMS.filter(i => F.has(i.k)).length, all = n >= HS_ITEMS.length, nx = hsNext(), w = hsWallet();
  const mood = all ? 'sq-cheer sq-fly' : n >= 3 ? 'sq-wave' : n >= 1 ? 'sq-wave' : 'sq-sad';
  const say = msg || (all ? 'البيت بقى تحفة! 🏡 شكرًا يا بطل — الأوضة الجاية جاية قريب 🔜' : nx.say);
  el.innerHTML = `<div class="hs-top"><button class="les-x" onclick="hsClose()" aria-label="إغلاق">✕</button>
      <b>🏠 بيت صقّور</b><span class="hs-wal">⚡<b>${w}</b></span></div>
    <div class="hs-prog"><span style="width:${n / HS_ITEMS.length * 100}%"></span><em>${n}/${HS_ITEMS.length}</em></div>
    <div class="hs-bub">${say}</div>
    <div class="hs-stage ${F.has('window') ? '' : 'cold'}">
      ${hsRoomSvg(F)}
      <div class="hs-sq ${F.has('window') ? '' : 'shiver'}">${sMascot(118, mood)}</div>
      ${HS_ITEMS.filter(i => !F.has(i.k)).map(i => `<button class="hs-hot ${w >= i.cost ? 'can' : ''} ${nx && nx.k === i.k ? 'nx' : ''}" style="left:${i.x}%;top:${i.y}%" onclick="hsAsk('${i.k}')" aria-label="صلّح ${i.name}">${w >= i.cost ? '🔨' : '!'}</button>`).join('')}
    </div>
    <div class="hs-list">${HS_ITEMS.map(i => `<button class="hs-row ${F.has(i.k) ? 'done' : ''}" onclick="${F.has(i.k) ? '' : `hsAsk('${i.k}')`}">
      <span class="hs-ric">${i.ic}</span><b>${i.name}</b><span class="hs-rc">${F.has(i.k) ? '✓ اتصلّح' : `⚡${i.cost}`}</span></button>`).join('')}</div>
    <div class="sub small hs-how">⚡ بتكسبها من رحلات الدروس والتمارين والحصص والواجبات — والتصليح ما بيقلّلش مستواك 😉</div>
    <div id="hs-sheet"></div>`;
}
function hsAsk(k) {
  const it = HS_ITEMS.find(i => i.k === k), w = hsWallet(), sh = document.getElementById('hs-sheet'); if (!it || !sh) return;
  if (typeof lSfx === 'function') lSfx('tap');
  const ok = w >= it.cost;
  sh.innerHTML = `<div class="hs-sheet" onclick="if(event.target===this)this.parentNode.innerHTML=''"><div class="hs-sheet-in">
    <div class="hs-sh-ic">${it.ic}</div><b>صلّح ${it.name}</b>
    <div class="sub">${ok ? `هيتخصم ⚡${it.cost} من رصيدك (معاك ⚡${w})` : `محتاج ⚡${it.cost - w} كمان — خلّص رحلة درس أو تمرين وارجع 💪`}</div>
    ${ok ? `<button class="s-btn s-btn-go" onclick="hsFix('${k}')">🔨 صلّح بـ ⚡${it.cost}</button>`
      : `<button class="s-btn s-btn-go" onclick="hsClose(); sTab('study')">📚 يلا أذاكر وأكسب ⚡</button>`}
    <button class="s-btn s-btn-soft" onclick="document.getElementById('hs-sheet').innerHTML=''">بعدين</button></div></div>`;
}
async function hsFix(k) {
  const it = HS_ITEMS.find(i => i.k === k); if (!it || hsFixed().has(k) || hsWallet() < it.cost) return;
  document.getElementById('hs-sheet').innerHTML = '';
  const st = document.querySelector('.hs-stage'), fx = document.createElement('div');
  fx.className = 'hs-fx'; fx.style.left = it.x + '%'; fx.style.top = it.y + '%'; fx.innerHTML = '<span>🔨</span><i></i><i></i><i></i>'; st?.appendChild(fx);
  if (typeof lSfx === 'function') { lSfx('tick'); setTimeout(() => lSfx('tick'), 300); setTimeout(() => lSfx('tick'), 600); }
  if (typeof lHaptic === 'function') lHaptic([20, 60, 20, 60, 20]);
  let saved = true;
  if (!(typeof PORTAL_PREVIEW !== 'undefined' && PORTAL_PREVIEW)) {
    try { const { data, error } = await sb.rpc('student_house_fix', { p_token: P.token, p_item: k }); if (error || !data?.ok) saved = false; } catch (e) { saved = false; }
  }
  if (!saved) { fx.remove(); return showToast('ما اتسجّلش التصليح — جرّب تاني', true); }
  (P.house ||= []).push({ item: k, cost: it.cost, at: new Date().toISOString() });
  setTimeout(() => {
    hsRender(it.ok);
    const all = hsFixed().size >= HS_ITEMS.length, st2 = document.querySelector('.hs-stage');
    if (typeof lSfx === 'function') lSfx(all ? 'level' : 'win');
    if (typeof lConfetti === 'function' && st2) lConfetti(st2, all ? 80 : 30);
    if (all && typeof sCelebrate === 'function') setTimeout(() => sCelebrate({ title: '🏡 البيت اتصلّح كله!', sub: 'إنت بطل يا ' + (String(hsKid()?.name || '').split(/[\s(]/)[0] || 'بطل') + ' 💪 كل ده من مذاكرتك — الأوضة الجاية جاية قريب', kind: 'level', big: sMascot(150, 'sq-cheer sq-fly') }), 900);
  }, 950);
}
