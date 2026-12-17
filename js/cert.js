/* 📜 شهادات أستاذ أونلاين: رسم عالي الجودة (طباعة A4 بدقة 300dpi) + شاشة تسليم احتفالية + صورة / PDF / مشاركة
   - شهادة الطالب الشهرية (بوابة ولي الأمر والطالب)   CERT.drawStudent
   - شهادة تقدير معلم/معلمة الشهر (الأدمن)            CERT.drawTutor
   الرسم كله vector على canvas (مفيش صور خارجية غير صقّور من helper.js لو موجود) */
(function (root) {
  const NAVY = '#16325C', NAVY_D = '#0b1d3a', INK = '#142238', ORANGE = '#F28C28', ORANGE_D = '#C9671A', GRAY = '#4A5568';
  const W_SCALE = 2; // الرسم بالوحدات المنطقية × 2 = 2480×3508 بكسل (A4 على 300dpi)

  const F = (w, s) => `${w} ${s}px Cairo, "IBM Plex Sans Arabic", Tahoma, Arial, sans-serif`;
  const PX = (w, s) => `${w} ${s}px "IBM Plex Sans Arabic", Cairo, Tahoma, Arial, sans-serif`;
  const RQ = s => `700 ${s}px "Aref Ruqaa", Cairo, "Times New Roman", serif`;

  async function fontsReady() {
    const d = root.document; if (!d || !d.fonts || !d.fonts.load) return;
    const list = ['700 120px "Aref Ruqaa"', '400 40px "Aref Ruqaa"', '900 90px Cairo', '800 60px Cairo', '700 40px Cairo', '600 32px Cairo', '600 30px "IBM Plex Sans Arabic"', '500 30px "IBM Plex Sans Arabic"'];
    try { await Promise.race([Promise.all(list.map(f => d.fonts.load(f, 'شهادة'))), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
  }

  /* ---------- أدوات رسم ---------- */
  function gold(x, x0, y0, x1, y1) {
    const g = x.createLinearGradient(x0, y0, x1, y1);
    [[0, '#7a4d07'], [0.16, '#d9a93c'], [0.32, '#fff0b3'], [0.46, '#c8961f'], [0.62, '#f6d778'], [0.8, '#a8740f'], [1, '#6e4405']].forEach(([o, c]) => g.addColorStop(o, c));
    return g;
  }
  function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function fit(x, txt, fontFn, max, min, width) { let s = max; for (; s > min; s -= 2) { x.font = fontFn(s); if (x.measureText(txt).width <= width) break; } x.font = fontFn(s); return s; }
  function spaced(x, txt, px) { if ('letterSpacing' in x) x.letterSpacing = px + 'px'; return () => { if ('letterSpacing' in x) x.letterSpacing = '0px'; }; }
  function txt(x, t, cx, y, font, fill, opt = {}) {
    x.save(); x.font = font; x.textAlign = opt.align || 'center'; x.direction = opt.dir || 'rtl'; x.textBaseline = 'alphabetic';
    if (opt.shadow) { x.shadowColor = opt.shadow; x.shadowBlur = opt.blur ?? 6; x.shadowOffsetY = opt.dy ?? 3; }
    if (opt.stroke) { x.lineJoin = 'round'; x.lineWidth = opt.sw || 6; x.strokeStyle = opt.stroke; x.strokeText(t, cx, y); x.shadowColor = 'transparent'; }
    x.fillStyle = fill; x.fillText(t, cx, y); x.restore();
  }
  function star(x, cx, cy, n, ro, ri, rot = -Math.PI / 2) {
    x.beginPath(); for (let i = 0; i < n * 2; i++) { const r = i % 2 ? ri : ro, a = rot + i * Math.PI / n; x[i ? 'lineTo' : 'moveTo'](cx + r * Math.cos(a), cy + r * Math.sin(a)); } x.closePath();
  }
  function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36).toUpperCase().padStart(6, '0').slice(-6); }

  /* نجمة ثمانية (زخرفة إسلامية) في الأركان */
  function rosette(x, cx, cy, r, col) {
    x.save(); x.translate(cx, cy);
    x.fillStyle = col; x.globalAlpha = 0.95;
    for (const rot of [0, Math.PI / 4]) { x.save(); x.rotate(rot); x.fillRect(-r * 0.62, -r * 0.62, r * 1.24, r * 1.24); x.restore(); }
    x.globalAlpha = 1; x.fillStyle = '#fffaf0'; star(x, 0, 0, 8, r * 0.62, r * 0.42, 0); x.fill();
    x.fillStyle = col; x.beginPath(); x.arc(0, 0, r * 0.3, 0, 7); x.fill();
    x.fillStyle = '#fffaf0'; star(x, 0, 0, 8, r * 0.22, r * 0.1, 0); x.fill();
    x.strokeStyle = col; x.lineWidth = r * 0.05; x.beginPath(); x.arc(0, 0, r * 0.95, 0, 7); x.stroke();
    x.restore();
  }

  /* شعار الأكاديمية (بيت + كتاب مفتوح + قبعة تخرج + واي فاي) مرسوم vector عشان يطلع حاد في الطباعة */
  function emblem(x, cx, cy, s) {
    x.save(); x.translate(cx, cy); x.scale(s, s); x.lineCap = 'round'; x.lineJoin = 'round';
    // واي فاي
    x.strokeStyle = ORANGE; x.lineWidth = 0.045;
    for (const r of [0.12, 0.2]) { x.beginPath(); x.arc(0.2, -0.27, r, -Math.PI * 0.48, -Math.PI * 0.02); x.stroke(); }
    // الحيطان
    const wall = x.createLinearGradient(0, -0.1, 0, 0.4); wall.addColorStop(0, '#2f7fd6'); wall.addColorStop(1, '#16325C');
    x.strokeStyle = wall; x.lineWidth = 0.06;
    x.beginPath(); x.moveTo(-0.33, -0.02); x.lineTo(-0.33, 0.3); x.moveTo(0.33, -0.02); x.lineTo(0.33, 0.3); x.stroke();
    // السقف + المدخنة
    x.fillStyle = ORANGE; x.fillRect(-0.31, -0.34, 0.08, 0.16);
    const roof = x.createLinearGradient(-0.45, 0, 0.45, 0); roof.addColorStop(0, '#f59e0b'); roof.addColorStop(1, '#e8701a');
    x.strokeStyle = roof; x.lineWidth = 0.09; x.beginPath(); x.moveTo(-0.46, 0.02); x.lineTo(0, -0.38); x.lineTo(0.46, 0.02); x.stroke();
    // الشباك
    x.fillStyle = '#2f7fd6'; x.fillRect(-0.075, -0.2, 0.15, 0.13); x.strokeStyle = '#fff'; x.lineWidth = 0.02;
    x.beginPath(); x.moveTo(0, -0.2); x.lineTo(0, -0.07); x.moveTo(-0.075, -0.135); x.lineTo(0.075, -0.135); x.stroke();
    // الكتاب
    x.fillStyle = '#16325C'; x.beginPath(); x.moveTo(-0.4, 0.3); x.quadraticCurveTo(-0.2, 0.36, 0, 0.42); x.quadraticCurveTo(0.2, 0.36, 0.4, 0.3); x.lineTo(0.4, 0.37); x.quadraticCurveTo(0.2, 0.43, 0, 0.48); x.quadraticCurveTo(-0.2, 0.43, -0.4, 0.37); x.closePath(); x.fill();
    for (const d of [-1, 1]) {
      const pg = x.createLinearGradient(0, 0, 0.36 * d, 0); pg.addColorStop(0, '#dbe7f7'); pg.addColorStop(1, '#ffffff');
      x.fillStyle = pg; x.strokeStyle = '#16325C'; x.lineWidth = 0.022;
      x.beginPath(); x.moveTo(0, 0.1); x.quadraticCurveTo(0.16 * d, 0.02, 0.36 * d, 0.06); x.lineTo(0.36 * d, 0.33); x.quadraticCurveTo(0.16 * d, 0.3, 0, 0.4); x.closePath(); x.fill(); x.stroke();
      x.strokeStyle = 'rgba(22,50,92,.35)'; x.lineWidth = 0.012;
      for (let i = 0; i < 3; i++) { const yy = 0.15 + i * 0.06; x.beginPath(); x.moveTo(0.06 * d, yy + 0.02); x.quadraticCurveTo(0.18 * d, yy - 0.04, 0.3 * d, yy); x.stroke(); }
    }
    // قبعة التخرج
    x.save(); x.translate(0.3, -0.05); x.rotate(-0.12);
    x.fillStyle = '#111827'; x.beginPath(); x.moveTo(-0.16, 0); x.lineTo(0, -0.07); x.lineTo(0.16, 0); x.lineTo(0, 0.07); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(-0.08, 0.035); x.lineTo(-0.08, 0.1); x.quadraticCurveTo(0, 0.14, 0.08, 0.1); x.lineTo(0.08, 0.035); x.fill();
    x.strokeStyle = '#f59e0b'; x.lineWidth = 0.018; x.beginPath(); x.moveTo(0, 0); x.lineTo(0.13, 0.02); x.lineTo(0.13, 0.12); x.stroke();
    x.fillStyle = '#f59e0b'; x.beginPath(); x.arc(0.13, 0.13, 0.022, 0, 7); x.fill();
    x.restore();
    x.restore();
  }

  /* الإطار: شريط كحلي بنقشة جيلوش ذهبي + إطار ذهبي مزدوج + ورقة عاجي + علامة مائية + أركان */
  function frame(x, W, H, o = {}) {
    const band = o.band || 58;
    const bg = x.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#0b1d3a'); bg.addColorStop(0.5, NAVY); bg.addColorStop(1, '#0b1d3a');
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    // جيلوش: موجتين متقاطعتين على كل ضلع
    x.save(); x.strokeStyle = 'rgba(233,196,106,.55)'; x.lineWidth = 1.3;
    const edge = (len, draw) => { const per = Math.max(8, Math.round(len / 34)); for (let k = 0; k < 4; k++) { x.beginPath(); for (let i = 0; i <= 240; i++) { const t = i / 240, ph = t * per * Math.PI * 2 + k * Math.PI / 2; draw(t * len, Math.sin(ph) * band * 0.22, i); } x.stroke(); } };
    const m = band / 2;
    edge(W, (s, a, i) => x[i ? 'lineTo' : 'moveTo'](s, m + a)); edge(W, (s, a, i) => x[i ? 'lineTo' : 'moveTo'](s, H - m + a));
    edge(H, (s, a, i) => x[i ? 'lineTo' : 'moveTo'](m + a, s)); edge(H, (s, a, i) => x[i ? 'lineTo' : 'moveTo'](W - m + a, s));
    x.restore();
    // الإطار الذهبي
    x.lineWidth = 7; x.strokeStyle = gold(x, 0, 0, W, H); x.strokeRect(band - 4, band - 4, W - 2 * band + 8, H - 2 * band + 8);
    // الورقة
    const P = band + 8, pw = W - 2 * P, ph = H - 2 * P;
    const paper = x.createRadialGradient(W / 2, H * 0.42, 40, W / 2, H / 2, Math.max(W, H) * 0.75);
    paper.addColorStop(0, '#fffefa'); paper.addColorStop(0.6, '#fdf8ec'); paper.addColorStop(1, '#f2e6c8');
    x.fillStyle = paper; x.fillRect(P, P, pw, ph);
    // نقشة خفيفة: نجوم صغيرة
    x.save(); x.beginPath(); x.rect(P, P, pw, ph); x.clip(); x.fillStyle = 'rgba(22,50,92,.045)';
    for (let yy = P + 30, r = 0; yy < P + ph; yy += 46, r++) for (let xx = P + 30 + (r % 2) * 23; xx < P + pw; xx += 46) { star(x, xx, yy, 4, 5, 1.8, 0); x.fill(); }
    // علامة مائية
    x.globalAlpha = 0.05; emblem(x, W / 2, H * (o.wmY || 0.55), Math.min(pw, ph) * 0.62); x.globalAlpha = 1;
    x.restore();
    // خط داخلي رفيع + زوايا
    x.strokeStyle = 'rgba(176,125,26,.85)'; x.lineWidth = 2.5; x.strokeRect(P + 18, P + 18, pw - 36, ph - 36);
    x.strokeStyle = 'rgba(176,125,26,.45)'; x.lineWidth = 1.2; x.strokeRect(P + 26, P + 26, pw - 52, ph - 52);
    const rc = 46; for (const [cx, cy] of [[P + 18, P + 18], [W - P - 18, P + 18], [P + 18, H - P - 18], [W - P - 18, H - P - 18]]) rosette(x, cx, cy, rc, '#b07d1a');
    return { P, pw, ph };
  }

  /* شريط (ربطة) عليه كلام */
  function ribbon(x, cx, cy, w, h, label, col = NAVY, col2 = '#0b1d3a') {
    x.save();
    const tail = h * 0.9, fold = h * 0.28;
    for (const d of [-1, 1]) { // الأطراف
      x.fillStyle = col2; x.beginPath();
      const ex = cx + d * (w / 2 - h * 0.25);
      x.moveTo(ex, cy - h / 2 + fold); x.lineTo(ex + d * tail, cy - h / 2 + fold); x.lineTo(ex + d * (tail - h * 0.32), cy + fold / 2); x.lineTo(ex + d * tail, cy + h / 2 + fold); x.lineTo(ex, cy + h / 2 + fold); x.closePath(); x.fill();
      x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.moveTo(ex, cy + h / 2); x.lineTo(ex + d * 0.0001, cy + h / 2 + fold); x.lineTo(ex - d * h * 0.25, cy + h / 2); x.closePath(); x.fill();
    }
    const g = x.createLinearGradient(0, cy - h / 2, 0, cy + h / 2); g.addColorStop(0, '#2a5694'); g.addColorStop(0.5, col); g.addColorStop(1, col2);
    x.fillStyle = g; x.beginPath(); x.moveTo(cx - w / 2, cy - h / 2); x.quadraticCurveTo(cx, cy - h / 2 - 10, cx + w / 2, cy - h / 2); x.lineTo(cx + w / 2, cy + h / 2); x.quadraticCurveTo(cx, cy + h / 2 - 10, cx - w / 2, cy + h / 2); x.closePath(); x.fill();
    x.strokeStyle = gold(x, cx - w / 2, 0, cx + w / 2, 0); x.lineWidth = 3;
    x.beginPath(); x.moveTo(cx - w / 2 + 10, cy - h / 2 + 8); x.quadraticCurveTo(cx, cy - h / 2 - 2, cx + w / 2 - 10, cy - h / 2 + 8); x.stroke();
    x.beginPath(); x.moveTo(cx - w / 2 + 10, cy + h / 2 - 8); x.quadraticCurveTo(cx, cy + h / 2 - 18, cx + w / 2 - 10, cy + h / 2 - 8); x.stroke();
    fit(x, label, s => F(800, s), h * 0.5, 18, w - 70);
    txt(x, label, cx, cy + h * 0.17, x.font, '#fff', { shadow: 'rgba(0,0,0,.4)', blur: 4, dy: 2 });
    x.restore();
  }

  /* غصن غار حوالين الختم: بيطلع من تحت لفوق على كل جنب */
  function laurel(x, cx, cy, r, d) {
    x.save(); x.translate(cx, cy);
    const lg = gold(x, -r, -r, r, r), A0 = Math.PI * 0.62, A1 = Math.PI * 1.32;
    const P = t => { const a = A0 + (A1 - A0) * t, aa = d > 0 ? Math.PI - a : a; return [r * Math.cos(aa), r * Math.sin(aa), aa]; };
    x.strokeStyle = lg; x.lineWidth = 3.5; x.lineCap = 'round'; x.beginPath();
    for (let i = 0; i <= 40; i++) { const [px, py] = P(i / 40); x[i ? 'lineTo' : 'moveTo'](px, py); } x.stroke();
    x.fillStyle = lg;
    const leaf = (px, py, ang, L) => { x.save(); x.translate(px, py); x.rotate(ang); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L * 0.5, -L * 0.42, L, 0); x.quadraticCurveTo(L * 0.5, L * 0.42, 0, 0); x.fill(); x.restore(); };
    const n = 8; const W0 = 1.25;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, [px, py, aa] = P(t), [qx, qy] = P(Math.min(1, t + 0.02)), th = Math.atan2(qy - py, qx - px), L = (24 - i * 0.9) * W0;
      const out = Math.atan2(Math.sin(th) + 0.9 * Math.sin(aa), Math.cos(th) + 0.9 * Math.cos(aa));
      const inn = Math.atan2(Math.sin(th) - 0.9 * Math.sin(aa), Math.cos(th) - 0.9 * Math.cos(aa));
      leaf(px, py, out, L); leaf(px, py, inn, L * 0.8);
    }
    const [ex, ey] = P(1), [fx, fy] = P(0.97); leaf(ex, ey, Math.atan2(ey - fy, ex - fx), 22);
    x.restore();
  }

  /* الختم الذهبي (بحواف مسننة) + شرايط */
  function seal(x, cx, cy, r, lines, o = {}) {
    x.save();
    // الشرايط تحت الختم
    for (const [d, c] of [[-1, ORANGE_D], [1, NAVY]]) {
      x.save(); x.translate(cx, cy); x.rotate(d * 0.32);
      const g = x.createLinearGradient(-r * 0.3, 0, r * 0.3, 0); g.addColorStop(0, c); g.addColorStop(0.5, d < 0 ? '#f6a54d' : '#2f5ea3'); g.addColorStop(1, c);
      x.fillStyle = g; x.beginPath(); x.moveTo(-r * 0.28, 0); x.lineTo(r * 0.28, 0); x.lineTo(r * 0.28, r * 1.55); x.lineTo(0, r * 1.3); x.lineTo(-r * 0.28, r * 1.55); x.closePath(); x.fill();
      x.restore();
    }
    x.shadowColor = 'rgba(70,40,0,.45)'; x.shadowBlur = 18; x.shadowOffsetY = 8;
    star(x, cx, cy, 32, r, r * 0.9, 0); x.fillStyle = gold(x, cx - r, cy - r, cx + r, cy + r); x.fill();
    x.shadowColor = 'transparent';
    x.lineWidth = 3; x.strokeStyle = 'rgba(110,68,5,.55)'; x.beginPath(); x.arc(cx, cy, r * 0.8, 0, 7); x.stroke();
    const inner = x.createRadialGradient(cx - r * 0.25, cy - r * 0.3, 4, cx, cy, r * 0.78); inner.addColorStop(0, '#fff6cf'); inner.addColorStop(0.55, '#e7bd55'); inner.addColorStop(1, '#a8740f');
    x.fillStyle = inner; x.beginPath(); x.arc(cx, cy, r * 0.74, 0, 7); x.fill();
    x.setLineDash([2, 6]); x.lineWidth = 2; x.strokeStyle = 'rgba(110,68,5,.6)'; x.beginPath(); x.arc(cx, cy, r * 0.66, 0, 7); x.stroke(); x.setLineDash([]);
    // النجوم والكلام
    x.fillStyle = '#7a4d07';
    for (const a of [-0.55, 0, 0.55]) { star(x, cx + Math.sin(a) * r * 0.48, cy - Math.cos(a) * r * 0.48 + 2, 5, r * 0.07, r * 0.03); x.fill(); }
    const [l1, l2, l3] = lines;
    if (l1) { fit(x, l1, s => F(800, s), r * 0.2, 10, r * 1.05); txt(x, l1, cx, cy - r * 0.06, x.font, '#5c3a05'); }
    if (l2) { fit(x, l2, s => F(900, s), r * 0.34, 10, r * 1.15); txt(x, l2, cx, cy + r * 0.3, x.font, '#4a2e02', { stroke: 'rgba(255,244,200,.6)', sw: 3 }); }
    if (l3) { fit(x, l3, s => F(800, s), r * 0.17, 10, r * 0.9); txt(x, l3, cx, cy + r * 0.55, x.font, '#6e4405'); }
    x.restore();
  }

  /* ميدالية رقم (إحصائية) */
  function statMedal(x, cx, cy, r, value, label, icon, c1, c2) {
    x.save();
    x.shadowColor = 'rgba(20,34,56,.25)'; x.shadowBlur = 14; x.shadowOffsetY = 6;
    x.fillStyle = gold(x, cx - r, cy - r, cx + r, cy + r); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.shadowColor = 'transparent';
    const g = x.createRadialGradient(cx - r * 0.3, cy - r * 0.35, 4, cx, cy, r * 0.9); g.addColorStop(0, c1); g.addColorStop(1, c2);
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r * 0.86, 0, 7); x.fill();
    x.fillStyle = 'rgba(255,255,255,.18)'; x.beginPath(); x.ellipse(cx - r * 0.18, cy - r * 0.45, r * 0.5, r * 0.22, -0.35, 0, 7); x.fill();
    txt(x, icon, cx, cy - r * 0.32, `${Math.round(r * 0.34)}px "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif`, '#fff');
    fit(x, String(value), s => F(900, s), r * 0.62, 20, r * 1.5);
    txt(x, String(value), cx, cy + r * 0.34, x.font, '#fff', { shadow: 'rgba(0,0,0,.35)', blur: 4, dy: 2 });
    txt(x, label, cx, cy + r + 44, F(800, Math.round(r * 0.36)), INK);
    x.restore();
  }

  /* خط زخرفي تحت الاسم */
  function flourish(x, cx, y, w) {
    x.save(); const g = gold(x, cx - w / 2, 0, cx + w / 2, 0);
    x.strokeStyle = g; x.lineWidth = 3; x.lineCap = 'round';
    x.beginPath(); x.moveTo(cx - w / 2, y); x.quadraticCurveTo(cx - w / 4, y - 10, cx - 30, y); x.moveTo(cx + 30, y); x.quadraticCurveTo(cx + w / 4, y - 10, cx + w / 2, y); x.stroke();
    x.fillStyle = g; x.beginPath(); x.moveTo(cx, y - 14); x.lineTo(cx + 16, y); x.lineTo(cx, y + 14); x.lineTo(cx - 16, y); x.closePath(); x.fill();
    for (const d of [-1, 1]) { x.beginPath(); x.arc(cx + d * (w / 2 + 10), y, 5, 0, 7); x.fill(); }
    x.restore();
  }

  /* توقيع/تاريخ: كلام فوق خط + عنوان تحته */
  function signBlock(x, cx, y, top, label, topFont) {
    txt(x, top, cx, y - 14, topFont || RQ(40), NAVY);
    x.strokeStyle = 'rgba(20,34,56,.55)'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx - 140, y); x.lineTo(cx + 140, y); x.stroke();
    txt(x, label, cx, y + 38, PX(600, 24), GRAY);
  }

  /* صقّور (لو helper.js محمّل) كصورة SVG */
  let mascotP = null;
  function mascotImage() {
    if (CERT.loadMascot) return CERT.loadMascot();
    if (mascotP) return mascotP;
    mascotP = new Promise(res => {
      try {
        if (!root.SQ || !root.SQ.mascot || typeof Image === 'undefined') return res(null);
        let svg = root.SQ.mascot(400, '').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
        svg = svg.replace('<defs>', '<style>.sq-eyes{opacity:0}.sq-lid{display:none}</style><defs>');
        const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null);
        im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      } catch (e) { res(null); }
    });
    return mascotP;
  }

  function prep(cv, W, H) {
    cv.width = W * W_SCALE; cv.height = H * W_SCALE;
    const x = cv.getContext('2d'); x.setTransform(W_SCALE, 0, 0, W_SCALE, 0, 0); x.imageSmoothingQuality = 'high';
    return x;
  }

  /* ================= شهادة الطالب (A4 طولي) =================
     d: { name, f (بنت؟), month (YYYY-MM), monthLabel, inProgress, stats:[[value,label,icon]], subjects:[], badges:[[icon,name]], level:{icon,name,i}, issued, key } */
  async function drawStudent(cv, d) {
    await fontsReady();
    const W = 1240, H = 1754, cx = W / 2, x = prep(cv, W, H);
    frame(x, W, H, { wmY: 0.56 });
    // الشعار فوق
    x.save(); x.shadowColor = 'rgba(20,34,56,.25)'; x.shadowBlur = 16; x.shadowOffsetY = 6;
    x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, 205, 86, 0, 7); x.fill(); x.restore();
    x.lineWidth = 6; x.strokeStyle = gold(x, cx - 86, 120, cx + 86, 290); x.beginPath(); x.arc(cx, 205, 86, 0, 7); x.stroke();
    emblem(x, cx, 205, 128);
    txt(x, 'أكاديمية أستاذ أونلاين', cx, 340, F(800, 40), NAVY);
    { const reset = spaced(x, 8); txt(x, 'USTAZ ONLINE ACADEMY', cx, 374, F(700, 19), '#a8740f', { dir: 'ltr' }); reset(); }
    // العنوان
    txt(x, 'شهادة تميّز', cx, 530, RQ(132), gold(x, cx - 330, 400, cx + 330, 540), { stroke: '#5c3a05', sw: 3, shadow: 'rgba(92,58,5,.35)', blur: 10, dy: 5 });
    { const reset = spaced(x, 10); txt(x, 'CERTIFICATE OF EXCELLENCE', cx, 594, F(700, 20), GRAY, { dir: 'ltr' }); reset(); }
    ribbon(x, cx, 660, 560, 72, `شهر ${d.monthLabel}${d.inProgress ? ' (حتى الآن)' : ''}`);
    // الاسم
    txt(x, `تُمنح بكل فخر وتقدير ${d.f ? 'للطالبة المتميّزة' : 'للطالب المتميّز'}`, cx, 768, PX(600, 34), GRAY);
    fit(x, d.name, s => F(900, s), 114, 54, 880);
    txt(x, d.name, cx, 888, x.font, INK, { shadow: 'rgba(20,34,56,.18)', blur: 8, dy: 4 });
    flourish(x, cx, 930, 640);
    txt(x, d.f ? 'تقديراً لاجتهادها والتزامها وحرصها على التعلّم' : 'تقديراً لاجتهاده والتزامه وحرصه على التعلّم', cx, 993, PX(600, 32), '#2d3748');
    // الإحصائيات
    const st = d.stats.slice(0, 3), r = 86, gap = 300, sx = cx + (st.length - 1) * gap / 2;
    const cols = [['#7be36b', '#2f9e0b'], ['#6ccbff', '#1479c9'], ['#ffc46b', '#e36b0a']];
    st.forEach(([v, l, ic], i) => statMedal(x, sx - i * gap, 1108, r, v, l, ic, ...cols[i % 3]));
    // المواد والشارات
    let y = 1290;
    if (d.subjects?.length) { fit(x, '📚 المواد: ' + d.subjects.join(' · '), s => PX(600, s), 30, 18, 900); txt(x, '📚 المواد: ' + d.subjects.join(' · '), cx, y, x.font, '#2d3748'); y += 50; }
    const chips = d.badges?.length ? d.badges.slice(0, 3).map(([i, n]) => `${i} ${n}`) : (d.level ? [`${d.level.icon} المستوى ${d.level.i + 1}: ${d.level.name}`] : []);
    if (chips.length) {
      x.font = F(800, 26); const ws = chips.map(c => x.measureText(c).width + 50), tw = ws.reduce((a, b) => a + b, 0) + (chips.length - 1) * 18;
      let px = cx + tw / 2;
      if (d.badges?.length) txt(x, d.f ? 'أوسمة نالتها هذا الشهر' : 'أوسمة نالها هذا الشهر', cx, y - 14, PX(600, 22), GRAY);
      chips.forEach((c, i) => { const w = ws[i], bx = px - w;
        x.fillStyle = '#fff8e6'; rr(x, bx, y, w, 52, 26); x.fill(); x.lineWidth = 2.5; x.strokeStyle = gold(x, bx, y, bx + w, y + 52); x.stroke();
        txt(x, c, bx + w / 2, y + 36, F(800, 26), '#5c3a05'); px = bx - 18; });
    }
    // الختم + صقّور + التوقيعات
    seal(x, cx, 1515, 94, ['أستاذ أونلاين', d.f ? '★ متميّزة ★' : '★ متميّز ★', d.month.slice(0, 4)]);
    signBlock(x, W - 290, 1590, 'فريق الإشراف', 'الإشراف الأكاديمي', RQ(38));
    signBlock(x, 290, 1590, d.issued, 'تاريخ الإصدار', F(700, 30));
    txt(x, `رقم الشهادة: OS-${d.month.replace('-', '').slice(2)}-${hash((d.key || d.name) + d.month)}`, 290, 1662, F(600, 18), '#8a8f98');
    const m = await mascotImage();
    if (m) { x.save(); x.shadowColor = 'rgba(11,29,58,.25)'; x.shadowBlur = 14; x.shadowOffsetY = 6; x.drawImage(m, 215, 1392, 150, 150); x.restore(); }
  }

  /* ================= شهادة معلم/معلمة الشهر (A4 عرضي) =================
     d: { name, m (راجل؟), monthLabel, good:[...], issued, key } */
  async function drawTutor(cv, d) {
    await fontsReady();
    const W = 1754, H = 1240, cx = W / 2, x = prep(cv, W, H);
    frame(x, W, H, { wmY: 0.55 });
    // الشعار
    x.save(); x.shadowColor = 'rgba(20,34,56,.25)'; x.shadowBlur = 14; x.shadowOffsetY = 5; x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, 172, 68, 0, 7); x.fill(); x.restore();
    x.lineWidth = 5; x.strokeStyle = gold(x, cx - 68, 104, cx + 68, 240); x.beginPath(); x.arc(cx, 172, 68, 0, 7); x.stroke();
    emblem(x, cx, 172, 100);
    txt(x, 'أكاديمية أستاذ أونلاين', cx, 284, F(800, 34), NAVY);
    { const reset = spaced(x, 8); txt(x, 'USTAZ ONLINE ACADEMY', cx, 314, F(700, 17), '#a8740f', { dir: 'ltr' }); reset(); }
    txt(x, 'شهادة تقدير', cx, 448, RQ(128), gold(x, cx - 320, 340, cx + 320, 460), { stroke: '#5c3a05', sw: 3, shadow: 'rgba(92,58,5,.35)', blur: 10, dy: 5 });
    { const reset = spaced(x, 10); txt(x, 'CERTIFICATE OF APPRECIATION', cx, 506, F(700, 19), GRAY, { dir: 'ltr' }); reset(); }
    txt(x, 'تتشرّف أكاديمية أستاذ أونلاين بمنح هذه الشهادة إلى', cx, 566, PX(600, 31), GRAY);
    fit(x, d.name, s => F(900, s), 100, 50, 1050);
    txt(x, d.name, cx, 672, x.font, INK, { shadow: 'rgba(20,34,56,.18)', blur: 8, dy: 4 });
    flourish(x, cx, 712, 720);
    ribbon(x, cx, 772, 640, 64, `${d.m ? 'معلم الشهر' : 'معلمة الشهر'} — ${d.monthLabel}`);
    txt(x, d.m ? 'تقديراً لالتزامه المتميّز واهتمامه الصادق بطلابه' : 'تقديراً لالتزامها المتميّز واهتمامها الصادق بطلابها', cx, 852, PX(600, 30), '#2d3748');
    // الإنجازات: كبسولات بعلامة صح
    const good = (d.good || []).slice(0, 3);
    if (good.length) {
      x.font = PX(600, 25); const ws = good.map(g => Math.min(520, x.measureText(g).width + 86)), tw = ws.reduce((a, b) => a + b, 0) + (good.length - 1) * 18;
      let px = cx + tw / 2; const y = 878;
      good.forEach((g, i) => { const w = ws[i], bx = px - w;
        x.fillStyle = 'rgba(45,106,79,.08)'; rr(x, bx, y, w, 54, 27); x.fill(); x.lineWidth = 2; x.strokeStyle = 'rgba(45,106,79,.45)'; x.stroke();
        x.fillStyle = '#2d6a4f'; x.beginPath(); x.arc(bx + w - 30, y + 27, 15, 0, 7); x.fill();
        x.strokeStyle = '#fff'; x.lineWidth = 3.5; x.lineCap = 'round'; x.beginPath(); x.moveTo(bx + w - 37, y + 27); x.lineTo(bx + w - 31, y + 33); x.lineTo(bx + w - 22, y + 21); x.stroke();
        fit(x, g, s => PX(600, s), 25, 16, w - 76); txt(x, g, bx + w - 56, y + 36, x.font, '#1f4d3a', { align: 'right' }); px = bx - 18; });
    }
    // الختم بإكليل غار + التوقيعات
    const sy = 1050; laurel(x, cx, sy, 106, -1); laurel(x, cx, sy, 106, 1);
    seal(x, cx, sy, 80, ['أستاذ أونلاين', d.m ? 'معلم الشهر' : 'معلمة الشهر', d.year || '']);
    signBlock(x, W - 340, 1070, 'إدارة الأكاديمية', 'إدارة أكاديمية أستاذ أونلاين', RQ(40));
    signBlock(x, 340, 1070, d.issued, 'تاريخ الإصدار', F(700, 30));
    txt(x, `رقم الشهادة: OS-T-${hash((d.key || d.name) + d.monthLabel)}`, 340, 1140, F(600, 17), '#8a8f98');
  }

  /* ================= PDF حقيقي (صفحة A4 فيها الشهادة كصورة JPEG) — بدون مكتبات ================= */
  async function toPdf(cv) {
    const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.93));
    const jpg = new Uint8Array(await blob.arrayBuffer());
    const land = cv.width > cv.height, pw = land ? 841.89 : 595.28, ph = land ? 595.28 : 841.89;
    const enc = s => new TextEncoder().encode(s), parts = [], offs = []; let len = 0;
    const push = p => { const b = typeof p === 'string' ? enc(p) : p; parts.push(b); len += b.length; };
    const obj = (n, body, stream) => { offs[n] = len; push(`${n} 0 obj\n${body}\n`); if (stream) { push('stream\n'); push(stream); push('\nendstream\n'); } push('endobj\n'); };
    push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
    obj(4, `<< /Type /XObject /Subtype /Image /Width ${cv.width} /Height ${cv.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>`, jpg);
    const cs = `q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`; obj(5, `<< /Length ${cs.length} >>`, cs);
    const xref = len; push(`xref\n0 6\n0000000000 65535 f \n${[1, 2, 3, 4, 5].map(n => String(offs[n]).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    return new Blob(parts, { type: 'application/pdf' });
  }

  /* ================= حفظ / مشاركة ================= */
  const toast = (m, bad) => (typeof root.showToast === 'function' ? root.showToast(m, bad) : null);
  function saveBlob(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  async function getBlob(cv, kind) { return kind === 'pdf' ? toPdf(cv) : new Promise(r => cv.toBlob(r, 'image/png')); }
  async function act(kind) {
    const s = CERT._cur; if (!s) return;
    try {
      if (kind === 'share') {
        const b = await getBlob(s.cv, 'png'), f = new File([b], s.fname + '.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: s.title }); } catch (e) { if (e.name !== 'AbortError') throw e; } return; }
        saveBlob(b, f.name); return toast('المشاركة مش مدعومة هنا — نزّلنا الصورة ✓');
      }
      const b = await getBlob(s.cv, kind); saveBlob(b, s.fname + (kind === 'pdf' ? '.pdf' : '.png'));
      toast(kind === 'pdf' ? 'تم حفظ الشهادة PDF ✓' : 'تم حفظ الصورة ✓');
    } catch (e) { toast('ماقدرناش نحفظ الشهادة — جرّب تاني', true); }
  }

  /* ================= شاشة تسليم الشهادة (احتفال) ================= */
  function confettiHtml(n = 46) {
    const cols = ['#f6d778', '#e9c46a', '#F28C28', '#58cc02', '#1cb0f6', '#ffffff', '#ce82ff'];
    return Array.from({ length: n }, (_, i) => `<i style="left:${(Math.random() * 100).toFixed(1)}%;background:${cols[i % cols.length]};animation-delay:${(0.5 + Math.random() * 1.2).toFixed(2)}s;animation-duration:${(2.4 + Math.random() * 1.6).toFixed(2)}s;--r:${Math.round(Math.random() * 720 - 360)}deg"></i>`).join('');
  }
  function close() { const o = document.getElementById('cert-ov'); if (!o) return; o.classList.add('out'); setTimeout(() => o.remove(), 260); CERT._cur = null; }
  /* ✏️ اسم مخصّص على الشهادة: بيتغيّر في الشهادة بس (مش في الحساب)، ومتخزّن على الجهاز لكل طالب/معلم */
  const NAME_MAX = 30;
  function nameGet(key) { try { return key ? localStorage.getItem('certname_' + key) || '' : ''; } catch (e) { return ''; } }
  function nameSet(key, v) { try { v ? localStorage.setItem('certname_' + key, v) : localStorage.removeItem('certname_' + key); } catch (e) {} }
  /* حروف (عربي/إنجليزي وتشكيل) ومسافات بس، من 2 لـ 30 حرف — وإلا null */
  function nameClean(v) {
    const s = String(v || '').normalize('NFC').replace(/\s+/g, ' ').trim();
    if ([...s].length < 2 || [...s].length > NAME_MAX) return null;
    return /^[\p{L}\p{M} ]+$/u.test(s) ? s : null;
  }
  function renameOpen() {
    const o = CERT._cur, f = document.querySelector('#cert-ov .cert-name'); if (!o || !o.rename || !f) return;
    const on = f.hidden; f.hidden = !on; document.querySelector('#cert-ov .cert-acts').hidden = on;
    if (on) { const i = f.querySelector('input'); i.value = o.rename.name; f.querySelector('.cn-err').textContent = ''; setTimeout(() => { i.focus(); i.select(); }, 30); }
  }
  async function renameSave(reset) {
    const o = CERT._cur, f = document.querySelector('#cert-ov .cert-name'); if (!o || !o.rename || !f) return;
    const r = o.rename;
    if (reset) { nameSet(r.key, ''); toast('رجعنا للاسم المسجّل ✓'); return r.apply(); }
    const v = nameClean(f.querySelector('input').value);
    if (!v) { f.querySelector('.cn-err').textContent = `اكتب الاسم بحروف ومسافات بس، من حرفين لـ ${NAME_MAX} حرف`; return; }
    nameSet(r.key, v === r.orig ? '' : v); toast('اتغيّر الاسم على الشهادة ✓'); return r.apply();
  }
  /* opts: { cv, title, fname, head, sub, chipsHtml, again(bool: بدون أنيميشن الدخول),
            rename?: { key, name (الحالي), orig (المسجّل), apply: () => إعادة رسم وعرض } } */
  function show(o) {
    const old = document.getElementById('cert-ov'); if (old) old.remove();
    CERT._cur = o;
    const url = o.cv.toDataURL('image/jpeg', 0.9), land = o.cv.width > o.cv.height, esc = root.esc || (s => String(s));
    const el = document.createElement('div'); el.id = 'cert-ov'; el.className = 'cert-ov' + (o.again ? ' again' : '');
    el.innerHTML = `<div class="cert-rays"></div><div class="cert-conf">${o.again ? '' : confettiHtml()}</div>
      <button class="cert-x" aria-label="قفل" onclick="CERT.close()">✕</button>
      <div class="cert-stage">
        ${o.head ? `<div class="cert-head">${esc(o.head)}</div>` : ''}${o.sub ? `<div class="cert-sub">${esc(o.sub)}</div>` : ''}
        ${o.chipsHtml ? `<div class="cert-chips">${o.chipsHtml}</div>` : ''}
        <div class="cert-card ${land ? 'land' : ''}"><img src="${url}" alt="${esc(o.title)}"><span class="cert-shine"></span><span class="cert-spark s1">✦</span><span class="cert-spark s2">✦</span><span class="cert-spark s3">✧</span></div>
        <div class="cert-acts">
          <button class="cert-b gold" onclick="CERT.act('share')">📤 مشاركة</button>
          <button class="cert-b" onclick="CERT.act('png')">🖼️ صورة</button>
          <button class="cert-b" onclick="CERT.act('pdf')">📄 PDF للطباعة</button>
          ${o.rename ? `<button class="cert-b" onclick="CERT.renameOpen()">✏️ الاسم</button>` : ''}
        </div>
        ${o.rename ? `<form class="cert-name" hidden onsubmit="event.preventDefault();CERT.renameSave()">
          <label>الاسم اللي يظهر على الشهادة</label>
          <input type="text" maxlength="${NAME_MAX}" dir="auto" autocomplete="off" enterkeyhint="done" aria-label="الاسم على الشهادة">
          <div class="cn-hint">حروف ومسافات بس، لحد ${NAME_MAX} حرف. بيتغيّر في الشهادة بس، مش في الحساب.</div><div class="cn-err" role="alert"></div>
          <div class="cn-row"><button type="submit" class="cert-b gold">حفظ ✓</button>${o.rename.name !== o.rename.orig ? `<button type="button" class="cert-b" onclick="CERT.renameSave(true)">↩️ الاسم المسجّل</button>` : ''}<button type="button" class="cert-b" onclick="CERT.renameOpen()">إلغاء</button></div>
        </form>` : ''}
      </div>`;
    el.addEventListener('click', e => { if (e.target === el || e.target.classList.contains('cert-stage')) close(); });
    document.body.appendChild(el);
    if (!o.again) { try { navigator.vibrate?.([20, 60, 40, 60, 90]); } catch (e) {} try { root.sChime?.('level'); } catch (e) {} }
  }
  /* ظرف مقفول بختم: دوسة → يتفتح والشهادة تطلع منه */
  function envelope({ head, sub, btn, onOpen }) {
    const old = document.getElementById('cert-ov'); if (old) old.remove();
    const esc = root.esc || (s => String(s));
    const el = document.createElement('div'); el.id = 'cert-ov'; el.className = 'cert-ov env';
    el.innerHTML = `<div class="cert-rays"></div><button class="cert-x" aria-label="بعدين" onclick="CERT.close()">✕</button>
      <div class="cert-stage"><div class="cert-head">${esc(head)}</div>${sub ? `<div class="cert-sub">${esc(sub)}</div>` : ''}
        <div class="cert-env" role="button" tabindex="0"><div class="ce-back"></div><div class="ce-letter"><b>شهادة</b><i>★ ★ ★</i></div><div class="ce-front"></div><div class="ce-flap"></div><div class="ce-seal">★</div></div>
        <button class="cert-b gold big">${esc(btn || 'افتح الشهادة ✨')}</button></div>`;
    let opened = false;
    const go = () => { if (opened) return; opened = true; el.classList.add('opening'); try { root.sChime?.('tap'); } catch (e) {} setTimeout(() => onOpen && onOpen(), 1050); };
    el.querySelector('.cert-env').onclick = go; el.querySelector('.cert-b').onclick = go;
    el.addEventListener('click', e => { if (e.target === el) close(); });
    document.body.appendChild(el);
    try { navigator.vibrate?.([30, 50, 30]); } catch (e) {}
  }
  if (root.addEventListener) {
    root.addEventListener('keydown', e => { if (e.key !== 'Escape' || !document.getElementById('cert-ov')) return; const f = document.querySelector('#cert-ov .cert-name'); if (f && !f.hidden) return renameOpen(); close(); });
    root.addEventListener('popstate', () => { if (document.getElementById('cert-ov')) close(); });
  }

  const CERT = { drawStudent, drawTutor, toPdf, show, envelope, close, act, hash, nameGet, nameClean, renameOpen, renameSave, _cur: null, loadMascot: null };
  root.CERT = CERT;
  if (typeof module !== 'undefined') module.exports = CERT;
})(typeof window !== 'undefined' ? window : globalThis);
