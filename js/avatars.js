/* ============================================================
   🎭 أفاتار الطالب — أستاذ أونلاين
   12 شخصية أصلية بنفس ستايل صقّور (SVG vector، من غير صور خارجية)
   AV.svg(id, size, { lvl, cls }) — lvl من 0 لـ 6 = إطار المستوى
   ============================================================ */
(function (root) {
  'use strict';
  let uid = 0;
  const D = '#0f172a';
  const grad = (id, type, stops, a) => `<${type}Gradient id="${id}" ${a}>${stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join('')}</${type}Gradient>`;
  const rad = (id, stops, a = 'cx=".36" cy=".3" r=".85"') => grad(id, 'radial', stops, a);
  const lin = (id, stops, a = 'x1="0" y1="0" x2="1" y2="1"') => grad(id, 'linear', stops, a);
  const ol = 'stroke="#0b1640" stroke-opacity=".28" stroke-width="1.2"';

  // عين: رينج ملوّن اختياري، بؤبؤ لامع ونقطتين نور
  const eye = (P, cx, cy, r, ring) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${P}e)" ${ring ? `stroke="${ring}" stroke-width="${(r * .27).toFixed(1)}"` : `stroke="${D}" stroke-opacity=".22" stroke-width="1"`}/>
    <circle cx="${cx + .5}" cy="${cy + .8}" r="${(r * .6).toFixed(1)}" fill="url(#${P}p)"/>
    <circle cx="${(cx + r * .3).toFixed(1)}" cy="${(cy - r * .22).toFixed(1)}" r="${(r * .21).toFixed(1)}" fill="#fff"/>
    <circle cx="${(cx - r * .15).toFixed(1)}" cy="${(cy + r * .32).toFixed(1)}" r="${(r * .1).toFixed(1)}" fill="#fff" opacity=".75"/>`;
  const eyes = (P, a, b, y, r, ring) => `<g class="av-eye">${eye(P, a, y, r, ring)}${eye(P, b, y, r, ring)}</g>`;
  const cheeks = (a, b, y, c = '#f9a8d4') => `<ellipse cx="${a}" cy="${y}" rx="5" ry="3.2" fill="${c}" opacity=".6"/><ellipse cx="${b}" cy="${y}" rx="5" ry="3.2" fill="${c}" opacity=".6"/>`;
  const shine = (P, x, y, rx = 11, ry = 4.5, rot = -14) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${x} ${y})" fill="url(#${P}s)"/>`;
  const shoulders = (P, f = 'b') => `<path d="M16 124 C16 96 34 84 60 84 C86 84 104 96 104 124Z" fill="url(#${P}${f})" ${ol}/>`;
  const dots = (arr, c = '#fff', o = .55) => arr.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${o}"/>`).join('');
  const sparkle = (x, y, s, c = '#fff', o = .85) => `<path d="M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s}Z" fill="${c}" opacity="${o}"/>`;

  /* ---------------- الشخصيات ---------------- */
  const LIST = [
    { id: 'owl', name: 'حكيم', kind: 'بومة', bg: ['#f5f3ff', '#a78bfa', '#5b21b6'], b: ['#d8b4fe', '#8b5cf6', '#3b0764'], f: ['#ffffff', '#faf5ff', '#e9d5ff'], lvl: 0,
      draw: P => `${sparkle(18, 30, 5)}${sparkle(102, 92, 4)}
      <path d="M18 124 C18 96 36 82 60 82 C84 82 102 96 102 124Z" fill="url(#${P}b)" ${ol}/>
      <ellipse cx="60" cy="112" rx="22" ry="18" fill="url(#${P}f)"/>
      <path d="M50 104 l4 3 4-3 M62 104 l4 3 4-3 M44 113 l4 3 4-3 M56 113 l4 3 4-3 M68 113 l4 3 4-3" stroke="#c4b5fd" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M31 40 L21 13 L46 31Z" fill="url(#${P}b)" ${ol}/><path d="M89 40 L99 13 L74 31Z" fill="url(#${P}b)" ${ol}/>
      <path d="M60 24 C87 24 97 42 97 62 C97 83 80 94 60 94 C40 94 23 83 23 62 C23 42 33 24 60 24Z" fill="url(#${P}b)" ${ol}/>
      ${shine(P, 45, 33)}
      <circle cx="46" cy="58" r="17.5" fill="url(#${P}f)"/><circle cx="74" cy="58" r="17.5" fill="url(#${P}f)"/>
      ${eyes(P, 46, 74, 58, 9.5, '#fbbf24')}
      <circle cx="46" cy="58" r="13.6" fill="none" stroke="#1e1b4b" stroke-width="2.6"/><circle cx="74" cy="58" r="13.6" fill="none" stroke="#1e1b4b" stroke-width="2.6"/>
      <path d="M57.8 56 Q60 52.5 62.2 56" stroke="#1e1b4b" stroke-width="2.6" fill="none"/>
      <path d="M54 72 Q60 67 66 72 Q64 79 60 83 Q56 79 54 72Z" fill="url(#${P}g)" stroke="#b45309" stroke-opacity=".45" stroke-width=".8"/>
      <ellipse cx="58" cy="71.5" rx="2.6" ry="1.1" fill="#fff" opacity=".7"/>` },

    { id: 'fox', name: 'فلفل', kind: 'ثعلب', bg: ['#f0fdfa', '#5eead4', '#0f766e'], b: ['#fdba74', '#f97316', '#9a3412'], f: ['#ffffff', '#fff7ed', '#fed7aa'], lvl: 0,
      draw: P => `${sparkle(20, 92, 4)}${sparkle(100, 28, 5)}
      ${shoulders(P)}<path d="M42 124 C42 104 50 94 60 94 C70 94 78 104 78 124Z" fill="url(#${P}f)"/>
      <path d="M29 52 L24 13 L56 33Z" fill="url(#${P}b)" ${ol}/><path d="M91 52 L96 13 L64 33Z" fill="url(#${P}b)" ${ol}/>
      <path d="M32 44 L29 21 L49 34Z" fill="#7c2d12" opacity=".55"/><path d="M88 44 L91 21 L71 34Z" fill="#7c2d12" opacity=".55"/>
      <path d="M60 28 C84 28 97 44 97 61 C97 79 81 93 60 95 C39 93 23 79 23 61 C23 44 36 28 60 28Z" fill="url(#${P}b)" ${ol}/>
      ${shine(P, 46, 36)}
      <path d="M25 63 C38 62 50 68 60 77 C70 68 82 62 95 63 C93 82 79 95 60 96 C41 95 27 82 25 63Z" fill="url(#${P}f)"/>
      ${eyes(P, 44, 76, 57, 8.8)}
      <path d="M36 46 Q44 43 51 47 M69 47 Q76 43 84 46" stroke="${D}" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".5"/>
      <ellipse cx="60" cy="78" rx="5.4" ry="3.8" fill="#1f2937"/><ellipse cx="58.6" cy="76.8" rx="1.8" ry=".9" fill="#fff" opacity=".7"/>
      <path d="M55 85 Q60 89 65 85" stroke="${D}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      ${cheeks(34, 86, 72, '#fb7185')}` },

    { id: 'cat', name: 'مشمشة', kind: 'قطة', bg: ['#fdf2f8', '#f9a8d4', '#be185d'], b: ['#ffffff', '#f1f5f9', '#94a3b8'], f: ['#ffffff', '#ffffff', '#e2e8f0'], lvl: 0,
      draw: P => `${sparkle(18, 34, 5)}${sparkle(104, 96, 4)}
      ${shoulders(P)}<path d="M44 124 C44 106 50 96 60 96 C70 96 76 106 76 124Z" fill="#fff" opacity=".8"/>
      <path d="M28 54 L28 16 L56 34Z" fill="url(#${P}b)" ${ol}/><path d="M92 54 L92 16 L64 34Z" fill="url(#${P}b)" ${ol}/>
      <path d="M32 46 L32 26 L49 36Z" fill="#f9a8d4"/><path d="M88 46 L88 26 L71 36Z" fill="#f9a8d4"/>
      <path d="M60 30 C85 30 97 46 97 64 C97 83 81 95 60 95 C39 95 23 83 23 64 C23 46 35 30 60 30Z" fill="url(#${P}b)" ${ol}/>
      <path d="M60 32 L60 42 M52 33.5 L54 41 M68 33.5 L66 41" stroke="#94a3b8" stroke-width="3" stroke-linecap="round"/>
      ${shine(P, 44, 38, 9, 3.6)}
      ${eyes(P, 45, 75, 60, 9.6, '#34d399')}
      <path d="M56 72 L64 72 L60 76.5Z" fill="#f472b6" stroke="#db2777" stroke-width=".8" stroke-linejoin="round"/>
      <path d="M60 76.5 Q56 82 51.5 78.5 M60 76.5 Q64 82 68.5 78.5" stroke="${D}" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M37 74 L19 70 M37 78 L19 81 M83 74 L101 70 M83 78 L101 81" stroke="#64748b" stroke-width="1.5" stroke-linecap="round" opacity=".7"/>
      ${cheeks(35, 85, 72)}
      <g transform="rotate(12 84 30)"><path d="M84 30 L72 21 L72 39Z" fill="#ec4899" stroke="#9d174d" stroke-opacity=".4"/><path d="M84 30 L96 21 L96 39Z" fill="#ec4899" stroke="#9d174d" stroke-opacity=".4"/><circle cx="84" cy="30" r="4" fill="#f472b6" stroke="#9d174d" stroke-opacity=".4"/></g>` },

    { id: 'panda', name: 'بندق', kind: 'باندا', bg: ['#ecfdf5', '#6ee7b7', '#047857'], b: ['#ffffff', '#f8fafc', '#cbd5e1'], k: ['#6b7280', '#1f2937', '#030712'], f: ['#ffffff', '#ffffff', '#e2e8f0'], lvl: 0,
      draw: P => `${sparkle(16, 88, 4)}${sparkle(104, 40, 5)}
      ${shoulders(P, 'k')}<path d="M42 124 C42 104 50 96 60 96 C70 96 78 104 78 124Z" fill="url(#${P}b)"/>
      <circle cx="31" cy="37" r="12.5" fill="url(#${P}k)"/><circle cx="89" cy="37" r="12.5" fill="url(#${P}k)"/>
      <ellipse cx="60" cy="64" rx="37" ry="32" fill="url(#${P}b)" ${ol}/>
      ${shine(P, 45, 40)}
      <ellipse cx="44" cy="61" rx="11" ry="13.5" transform="rotate(28 44 61)" fill="url(#${P}k)"/><ellipse cx="76" cy="61" rx="11" ry="13.5" transform="rotate(-28 76 61)" fill="url(#${P}k)"/>
      ${eyes(P, 45, 75, 60, 6.8)}
      <ellipse cx="60" cy="75" rx="5.6" ry="3.8" fill="#1f2937"/><ellipse cx="58.6" cy="73.9" rx="1.8" ry=".9" fill="#fff" opacity=".7"/>
      <path d="M60 78.5 L60 81 M55 82 Q60 86 65 82" stroke="${D}" stroke-width="2" fill="none" stroke-linecap="round"/>
      ${cheeks(34, 86, 77)}
      <path d="M60 33 Q65 19 78 20 Q72 32 60 33Z" fill="#22c55e" stroke="#15803d" stroke-width="1"/><path d="M61 32 Q68 26 74 23" stroke="#15803d" stroke-width="1" fill="none"/>` },

    { id: 'bunny', name: 'نطّاط', kind: 'أرنب', bg: ['#eff6ff', '#93c5fd', '#1d4ed8'], b: ['#ffffff', '#f5f3ff', '#c4b5fd'], f: ['#ffffff', '#ffffff', '#ede9fe'], lvl: 0,
      draw: P => `${sparkle(18, 64, 4)}${sparkle(104, 70, 5)}
      ${shoulders(P)}
      <path d="M44 48 C35 32 35 7 44 5 C53 4 55 28 53 48Z" fill="url(#${P}b)" ${ol}/><path d="M45 41 C40 29 40 14 44.5 11 C49 12 50 28 49.5 41Z" fill="#f9a8d4"/>
      <path d="M76 48 C83 32 89 9 81 5 C72 3 67 28 67 48Z" fill="url(#${P}b)" ${ol}/><path d="M75 41 C79 30 84 15 80.5 11 C75.5 11 71.5 28 71.5 41Z" fill="#f9a8d4"/>
      <ellipse cx="60" cy="67" rx="33" ry="29" fill="url(#${P}b)" ${ol}/>
      ${shine(P, 45, 47, 10, 4)}
      ${eyes(P, 47, 73, 63, 8.8)}
      <path d="M56.5 74.5 Q60 72 63.5 74.5 Q60 79 56.5 74.5Z" fill="#f472b6"/>
      <path d="M60 78 Q56 82.5 52.5 80 M60 78 Q64 82.5 67.5 80" stroke="${D}" stroke-width="2" fill="none" stroke-linecap="round"/>
      <rect x="57.3" y="80.5" width="5.4" height="5.6" rx="1.3" fill="#fff" stroke="#94a3b8" stroke-width=".8"/><path d="M60 80.5 L60 86" stroke="#94a3b8" stroke-width=".7"/>
      ${cheeks(36, 84, 75)}` },

    { id: 'penguin', name: 'تلج', kind: 'بطريق', bg: ['#f0f9ff', '#7dd3fc', '#0369a1'], b: ['#64748b', '#1e293b', '#020617'], f: ['#ffffff', '#ffffff', '#e2e8f0'], lvl: 0,
      draw: P => `${dots([[18, 30, 2.4], [26, 46, 1.6], [100, 26, 2], [106, 60, 1.6], [14, 70, 1.8], [98, 44, 1.2]], '#fff', .9)}
      ${shoulders(P)}<ellipse cx="60" cy="118" rx="22" ry="20" fill="url(#${P}f)"/>
      <ellipse cx="60" cy="60" rx="34" ry="33" fill="url(#${P}b)" ${ol}/>
      ${shine(P, 45, 37, 11, 4.5)}
      <path d="M60 46 C66 37 83 39 85 54 C87 71 75 85 60 87 C45 85 33 71 35 54 C37 39 54 37 60 46Z" fill="url(#${P}f)"/>
      ${eyes(P, 49, 71, 58, 8.2)}
      <path d="M53.5 67 Q60 63 66.5 67 Q60 76 53.5 67Z" fill="#fb923c" stroke="#c2410c" stroke-width=".8"/>
      ${cheeks(41, 79, 72)}
      <path d="M27 88 Q60 101 93 88 L93 98 Q60 111 27 98Z" fill="#ef4444" stroke="#991b1b" stroke-opacity=".4"/>
      <path d="M77 97 L84 118 L73 116 L71 99Z" fill="#dc2626" stroke="#991b1b" stroke-opacity=".4"/>
      <path d="M35 92 L40 97 M45 95 L50 100 M55 96 L60 101 M65 96 L70 101 M75 95 L80 100" stroke="#fff" stroke-width="1.6" opacity=".5"/>` },

    { id: 'turtle', name: 'رزين', kind: 'سلحفاة', bg: ['#fefce8', '#fde047', '#ca8a04'], b: ['#d9f99d', '#65a30d', '#365314'], m: ['#fcd34d', '#b45309', '#78350f'], f: ['#ffffff', '#ffffff', '#ffffff'], lvl: 1,
      draw: P => `${sparkle(20, 30, 5)}${sparkle(100, 24, 4)}
      <path d="M44 102 C44 88 50 80 60 80 C70 80 76 88 76 102Z" fill="url(#${P}b)" ${ol}/>
      <path d="M8 124 C8 96 30 86 60 86 C90 86 112 96 112 124Z" fill="url(#${P}m)" ${ol}/>
      <path d="M38 124 L42 104 L60 96 L78 104 L82 124 M42 104 L22 104 M78 104 L98 104 M60 96 L60 87" stroke="#78350f" stroke-width="2" fill="none" opacity=".45" stroke-linejoin="round"/>
      <path d="M8 124 C8 96 30 86 60 86 C90 86 112 96 112 124" stroke="#fde68a" stroke-width="2.5" fill="none" opacity=".6"/>
      <ellipse cx="60" cy="57" rx="31" ry="28" fill="url(#${P}b)" ${ol}/>
      ${shine(P, 46, 37)}
      ${dots([[78, 40, 3], [84, 50, 2], [72, 34, 1.8]], '#365314', .3)}
      ${eyes(P, 48, 72, 56, 8.8)}
      <path d="M50 70 Q60 79 70 70" stroke="${D}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      ${cheeks(38, 82, 66)}` },

    { id: 'dolphin', name: 'موجة', kind: 'دولفين', bg: ['#ecfeff', '#67e8f9', '#0e7490'], b: ['#7dd3fc', '#0284c7', '#0c4a6e'], f: ['#ffffff', '#f0f9ff', '#bae6fd'], lvl: 2,
      draw: P => `<circle cx="19" cy="44" r="4.5" fill="none" stroke="#fff" stroke-width="1.6" opacity=".7"/><circle cx="26" cy="30" r="2.6" fill="none" stroke="#fff" stroke-width="1.4" opacity=".7"/><circle cx="101" cy="72" r="3.4" fill="none" stroke="#fff" stroke-width="1.4" opacity=".7"/>
      <path d="M0 104 Q15 98 30 104 T60 104 T90 104 T120 104" stroke="#fff" stroke-width="2" fill="none" opacity=".35"/>
      <path d="M26 97 C13 99 9 108 11 114 C19 108 26 106 33 106Z" fill="url(#${P}b)" ${ol}/><path d="M94 97 C107 99 111 108 109 114 C101 108 94 106 87 106Z" fill="url(#${P}b)" ${ol}/>
      ${shoulders(P)}<ellipse cx="60" cy="116" rx="20" ry="18" fill="url(#${P}f)"/>
      <path d="M58 28 C64 14 77 10 85 11 C77 18 73 26 72 34Z" fill="url(#${P}b)" ${ol}/>
      <path d="M60 26 C85 26 95 44 95 62 C95 81 81 92 60 92 C39 92 25 81 25 62 C25 44 35 26 60 26Z" fill="url(#${P}b)" ${ol}/>
      ${shine(P, 45, 35)}
      <ellipse cx="60" cy="78" rx="19" ry="12.5" fill="url(#${P}f)"/>
      ${eyes(P, 46, 74, 57, 8.8)}
      <path d="M49 78 Q60 87 71 78" stroke="${D}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      ${cheeks(35, 85, 70)}` },

    { id: 'camel', name: 'سنام', kind: 'جمل', bg: ['#fff7ed', '#fdba74', '#ea580c'], b: ['#fde3b0', '#d6a35c', '#8a5a24'], f: ['#fffaf0', '#fde9c4', '#d9b27a'], lvl: 3,
      draw: P => `<circle cx="97" cy="27" r="10" fill="#fef08a" opacity=".9"/><circle cx="97" cy="27" r="15" fill="#fef08a" opacity=".25"/>
      <path d="M0 98 Q28 84 58 96 T120 90 L120 124 L0 124Z" fill="#fbbf24" opacity=".75"/><path d="M0 108 Q40 98 80 108 T120 104 L120 124 L0 124Z" fill="#f59e0b" opacity=".6"/>
      <path d="M43 124 C43 102 48 90 60 90 C72 90 77 102 77 124Z" fill="url(#${P}b)" ${ol}/>
      <ellipse cx="33" cy="40" rx="9" ry="4.6" transform="rotate(-32 33 40)" fill="url(#${P}b)" ${ol}/><ellipse cx="87" cy="40" rx="9" ry="4.6" transform="rotate(32 87 40)" fill="url(#${P}b)" ${ol}/>
      <circle cx="60" cy="50" r="27" fill="url(#${P}b)" ${ol}/>
      ${shine(P, 47, 34, 10, 4)}
      <ellipse cx="60" cy="78" rx="21" ry="15" fill="url(#${P}f)" ${ol}/>
      <path d="M49 27 Q50 13 57 19 Q60 8 64 19 Q71 13 71 27 Q60 22 49 27Z" fill="#8a5a24"/>
      ${eyes(P, 49, 71, 50, 7.8)}
      <path d="M41 43 L39 40 M44.5 41.5 L44 38 M76 41.5 L76.5 38 M79 43 L81 40" stroke="${D}" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M51.5 76 Q54 72.5 56.5 76 M63.5 76 Q66 72.5 68.5 76" stroke="#6b4423" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <path d="M52 84 Q60 89.5 68 84" stroke="${D}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      ${cheeks(38, 82, 62)}` },

    { id: 'robot', name: 'بيبو', kind: 'روبوت', bg: ['#eef2ff', '#a5b4fc', '#3730a3'], b: ['#ffffff', '#cbd5e1', '#475569'], f: ['#ffffff', '#ffffff', '#ffffff'], lvl: 4,
      draw: P => `${sparkle(16, 40, 4)}${sparkle(104, 90, 5)}
      <path d="M18 124 C18 102 32 94 60 94 C88 94 102 102 102 124Z" fill="url(#${P}b)" ${ol}/>
      <rect x="47" y="101" width="26" height="15" rx="4" fill="#0b1226"/><circle cx="53" cy="108.5" r="2.4" fill="#f43f5e"/><circle cx="60" cy="108.5" r="2.4" fill="#fbbf24"/><circle cx="67" cy="108.5" r="2.4" fill="#22c55e"/>
      <rect x="52" y="84" width="16" height="12" fill="#64748b"/>
      <path d="M60 30 L60 15" stroke="#64748b" stroke-width="3" stroke-linecap="round"/><circle cx="60" cy="13" r="9" fill="#f43f5e" opacity=".25"/><circle cx="60" cy="13" r="5" fill="#f43f5e"/><circle cx="58.5" cy="11.5" r="1.6" fill="#fff" opacity=".8"/>
      <rect x="16" y="48" width="12" height="22" rx="4" fill="#64748b"/><rect x="92" y="48" width="12" height="22" rx="4" fill="#64748b"/>
      <rect x="25" y="27" width="70" height="60" rx="19" fill="url(#${P}b)" ${ol}/>
      ${shine(P, 42, 33, 12, 4, -8)}
      <rect x="33" y="39" width="54" height="38" rx="13" fill="#0b1226"/>
      <g class="av-eye"><ellipse cx="47" cy="56" rx="9" ry="9.5" fill="#22d3ee" opacity=".22"/><ellipse cx="73" cy="56" rx="9" ry="9.5" fill="#22d3ee" opacity=".22"/>
      <ellipse cx="47" cy="56" rx="5.6" ry="6.6" fill="#67e8f9"/><ellipse cx="73" cy="56" rx="5.6" ry="6.6" fill="#67e8f9"/><circle cx="48.8" cy="53.6" r="1.8" fill="#fff"/><circle cx="74.8" cy="53.6" r="1.8" fill="#fff"/></g>
      <path d="M51 67 Q60 73 69 67" stroke="#67e8f9" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <rect x="36.5" y="66" width="5" height="3" rx="1" fill="#f472b6" opacity=".8"/><rect x="78.5" y="66" width="5" height="3" rx="1" fill="#f472b6" opacity=".8"/>` },

    { id: 'lion', name: 'زئير', kind: 'شبل أسد', bg: ['#fff1f2', '#fda4af', '#be123c'], b: ['#fef3c7', '#fbbf24', '#b45309'], m: ['#fdba74', '#ea580c', '#7c2d12'], f: ['#ffffff', '#fffbeb', '#fde68a'], lvl: 5,
      draw: P => `${sparkle(16, 82, 4)}${sparkle(104, 84, 5)}
      ${shoulders(P)}
      ${Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2; return `<circle cx="${(60 + Math.cos(a) * 31).toFixed(1)}" cy="${(62 + Math.sin(a) * 31).toFixed(1)}" r="12.5" fill="url(#${P}m)"/>`; }).join('')}
      <circle cx="60" cy="62" r="35" fill="url(#${P}m)"/>
      <circle cx="37" cy="41" r="8.5" fill="url(#${P}b)" ${ol}/><circle cx="83" cy="41" r="8.5" fill="url(#${P}b)" ${ol}/><circle cx="37" cy="41" r="4.5" fill="#b45309" opacity=".45"/><circle cx="83" cy="41" r="4.5" fill="#b45309" opacity=".45"/>
      <circle cx="60" cy="63" r="27" fill="url(#${P}b)" ${ol}/>
      ${shine(P, 48, 44, 9, 3.8)}
      <ellipse cx="53" cy="77" rx="9" ry="7" fill="url(#${P}f)"/><ellipse cx="67" cy="77" rx="9" ry="7" fill="url(#${P}f)"/>
      ${eyes(P, 49, 71, 60, 7.6)}
      <path d="M54 69.5 Q60 66.5 66 69.5 Q63.5 75 60 76 Q56.5 75 54 69.5Z" fill="#7c2d12"/><ellipse cx="58" cy="69.4" rx="2" ry=".9" fill="#fff" opacity=".6"/>
      <path d="M60 76 L60 79 M55 80.5 Q60 84.5 65 80.5" stroke="${D}" stroke-width="2" fill="none" stroke-linecap="round"/>
      ${cheeks(39, 81, 70)}
      <path d="M46 30 L48 17 L54 25 L60 13 L66 25 L72 17 L74 30Z" fill="url(#${P}g)" stroke="#92400e" stroke-width="1" stroke-linejoin="round"/><circle cx="60" cy="24.5" r="2.4" fill="#ef4444"/>` },

    { id: 'dragon', name: 'شعلة', kind: 'تنين', bg: ['#fde68a', '#f97316', '#4c0519'], b: ['#fca5a5', '#ef4444', '#7f1d1d'], f: ['#fefce8', '#fde68a', '#f59e0b'], lvl: 6,
      draw: P => `${dots([[18, 34, 2.2], [24, 58, 1.4], [102, 30, 2], [98, 54, 1.6], [14, 92, 1.8], [106, 96, 1.4]], '#fde047', .95)}
      <path d="M25 58 L9 46 L17 66Z" fill="url(#${P}b)" ${ol}/><path d="M95 58 L111 46 L103 66Z" fill="url(#${P}b)" ${ol}/>
      ${shoulders(P)}<path d="M44 124 C44 104 51 96 60 96 C69 96 76 104 76 124Z" fill="url(#${P}f)"/><path d="M47 106 H73 M45 115 H75" stroke="#d97706" stroke-width="1.6" opacity=".6"/>
      <path d="M38 36 Q29 17 22 11 Q34 15 47 31Z" fill="url(#${P}g)" stroke="#92400e" stroke-width="1"/><path d="M82 36 Q91 17 98 11 Q86 15 73 31Z" fill="url(#${P}g)" stroke="#92400e" stroke-width="1"/>
      <path d="M51 29 L55 17 L60 26 L65 17 L69 29Z" fill="#fbbf24" stroke="#92400e" stroke-width=".8" stroke-linejoin="round"/>
      <path d="M60 26 C85 26 95 42 95 60 C95 80 81 91 60 91 C39 91 25 80 25 60 C25 42 35 26 60 26Z" fill="url(#${P}b)" ${ol}/>
      ${shine(P, 45, 35)}
      <ellipse cx="60" cy="77" rx="20" ry="12.5" fill="url(#${P}f)"/>
      ${eyes(P, 46, 74, 56, 9, '#fbbf24')}
      <path d="M36 44 Q45 40 53 46 M67 46 Q75 40 84 44" stroke="${D}" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".55"/>
      <ellipse cx="53" cy="74" rx="2.3" ry="1.6" fill="#7f1d1d"/><ellipse cx="67" cy="74" rx="2.3" ry="1.6" fill="#7f1d1d"/>
      <path d="M50 81 Q60 88 70 81" stroke="${D}" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M63.5 84.6 L65.5 89 L67.5 83.4Z" fill="#fff" stroke="#94a3b8" stroke-width=".6"/>
      ${cheeks(35, 85, 68, '#fda4af')}` },
  ];

  /* ---------------- إطارات المستويات (نفس G_LEVELS) ---------------- */
  const FRAMES = [
    null,
    { s: ['#93c5fd', '#2563eb', '#1e3a8a'] },
    { s: ['#ffffff', '#cbd5e1', '#64748b', '#e2e8f0'] },
    { s: ['#fef3c7', '#fbbf24', '#b45309', '#fde68a'] },
    { s: ['#fef3c7', '#f59e0b', '#92400e', '#fde68a'], stars: 1 },
    { s: ['#f5d0fe', '#a855f7', '#4c1d95', '#fde68a'], crown: 1 },
    { s: ['#a5f3fc', '#818cf8', '#f0abfc', '#67e8f9', '#c4b5fd'], crown: 1, gems: 1 },
  ];
  const star = (x, y, r, fill) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; d += (i ? 'L' : 'M') + (x + Math.cos(a) * rr).toFixed(1) + ' ' + (y + Math.sin(a) * rr).toFixed(1); } return `<path d="${d}Z" fill="${fill}" stroke="#92400e" stroke-width=".8" stroke-linejoin="round"/>`; };
  function frame(P, lvl) {
    const F = FRAMES[lvl]; if (!F) return { defs: '', top: '' };
    const defs = lin(P + 'r', F.s);
    let top = `<circle cx="60" cy="60" r="62.5" fill="none" stroke="url(#${P}r)" stroke-width="6.5"/><circle cx="60" cy="60" r="59.4" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1"/>`;
    if (F.gems) top += [0, 1, 2, 3, 4, 5].map(i => { const a = Math.PI / 2 + i * Math.PI / 3, x = 60 + Math.cos(a) * 62.5, y = 60 + Math.sin(a) * 62.5; return `<path d="M${x.toFixed(1)} ${(y - 5).toFixed(1)} L${(x + 4).toFixed(1)} ${y.toFixed(1)} L${x.toFixed(1)} ${(y + 5).toFixed(1)} L${(x - 4).toFixed(1)} ${y.toFixed(1)}Z" fill="${['#67e8f9', '#f0abfc', '#a5b4fc'][i % 3]}" stroke="#fff" stroke-width="1"/>`; }).join('');
    if (F.stars) top += star(60, -2, 9, '#fbbf24') + star(36, 5, 6.5, '#fde68a') + star(84, 5, 6.5, '#fde68a');
    if (F.crown) top += `<path d="M42 4 L44 -12 L52 -3 L60 -16 L68 -3 L76 -12 L78 4Z" fill="url(#${P}g)" stroke="#92400e" stroke-width="1.2" stroke-linejoin="round"/><circle cx="60" cy="-3" r="2.8" fill="${F.gems ? '#67e8f9' : '#ef4444'}" stroke="#fff" stroke-width=".8"/><circle cx="48" cy="-1" r="1.8" fill="#fff"/><circle cx="72" cy="-1" r="1.8" fill="#fff"/>`;
    return { defs, top };
  }

  function svg(id, size = 96, o = {}) {
    const A = LIST.find(a => a.id === id) || LIST[0], P = 'av' + (++uid) + '_', lvl = Math.max(0, Math.min(6, o.lvl | 0)), Fr = frame(P, lvl);
    const vb = lvl ? '-10 -20 140 142' : '0 0 120 120';
    const defs = rad(P + 'bg', A.bg, 'cx=".5" cy=".32" r=".78"') + rad(P + 'b', A.b) + rad(P + 'f', A.f, 'cx=".42" cy=".3" r=".8"') +
      (A.m ? rad(P + 'm', A.m) : '') + (A.k ? rad(P + 'k', A.k) : '') +
      rad(P + 'e', ['#ffffff', '#f4f7fc', '#d5dfee'], 'cx=".4" cy=".35" r=".7"') + rad(P + 'p', ['#2b3d66', '#060b18'], 'cx=".4" cy=".35" r=".7"') +
      rad(P + 's', ['#ffffff', 'rgba(255,255,255,0)'], 'cx=".5" cy=".5" r=".5"') + lin(P + 'g', ['#fde68a', '#f59e0b']) +
      `<clipPath id="${P}c"><circle cx="60" cy="60" r="60"/></clipPath>` + Fr.defs;
    return `<svg class="av ${o.cls || ''}" width="${size}" height="${size}" viewBox="${vb}" role="img" aria-label="${A.kind} ${A.name}" xmlns="http://www.w3.org/2000/svg"><defs>${defs}</defs>
      <g clip-path="url(#${P}c)"><circle cx="60" cy="60" r="60" fill="url(#${P}bg)"/><g class="av-char">${A.draw(P)}</g></g>
      <circle cx="60" cy="60" r="59.4" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.2"/>${Fr.top}</svg>`;
  }

  root.AV = { LIST, svg };
})(typeof window !== 'undefined' ? window : globalThis);
