/* ============================================================
   صقّور 🦅 — مساعد أستاذ أونلاين
   مساعد جوه التطبيق للإشراف والمعلمات: بيجاوب على "إزاي أعمل…"،
   بيعرض أرقام النهارده، بيلاقي أي أسرة/معلم بالاسم، وبيعمل جولة تعريفية.
   (من غير ذكاء اصطناعي — كله محلي ومجاني ومن غير ما يطلّع أي بيانات)
   ============================================================ */
(function () {
  'use strict';
  const LS = k => { try { return localStorage.getItem('sq_' + k); } catch (e) { return null; } };
  const LSset = (k, v) => { try { localStorage.setItem('sq_' + k, v); } catch (e) {} };
  const e = v => (typeof esc === 'function' ? esc(v) : String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const N = s => (typeof normAr === 'function' ? normAr(s) : String(s || '').toLowerCase());
  const SQ = { open: false, mode: null, actions: {}, aid: 0, lastAtt: null, greeted: false, busy: false };
  window.SQ = SQ;

  /* ---------------- الكاركتر ---------------- */
  function mascot(size, extra = '') {
    return `<svg class="sq-svg ${extra}" width="${size}" height="${size}" viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <radialGradient id="sqBody" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="#7cb6ff"/><stop offset=".45" stop-color="#2f6fea"/><stop offset="1" stop-color="#1a3a99"/></radialGradient>
        <radialGradient id="sqBelly" cx=".42" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#e6f0ff"/><stop offset="1" stop-color="#b9d3fb"/></radialGradient>
        <radialGradient id="sqHood" cx=".38" cy=".25" r=".9"><stop offset="0" stop-color="#4a73d9"/><stop offset=".55" stop-color="#1e3a8a"/><stop offset="1" stop-color="#14245c"/></radialGradient>
        <radialGradient id="sqFace" cx=".42" cy=".35" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".75" stop-color="#f1f6ff"/><stop offset="1" stop-color="#cddcf5"/></radialGradient>
        <linearGradient id="sqWing" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3360d1"/><stop offset="1" stop-color="#14245c"/></linearGradient>
        <radialGradient id="sqShine" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
        <radialGradient id="sqShade" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#0b1640" stop-opacity=".45"/><stop offset="1" stop-color="#0b1640" stop-opacity="0"/></radialGradient>
        <radialGradient id="sqEye" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset=".8" stop-color="#f4f7fc"/><stop offset="1" stop-color="#d5dfee"/></radialGradient>
        <radialGradient id="sqPupil" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#2b3d66"/><stop offset="1" stop-color="#060b18"/></radialGradient>
        <linearGradient id="sqGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset="1" stop-color="#f59e0b"/></linearGradient>
      </defs>
      <g class="sq-all">
        <ellipse cx="60" cy="113" rx="27" ry="4.5" fill="url(#sqShade)" class="sq-shadow"/>
        <g class="sq-bodyg">
          <path class="sq-wing sq-wing-l" d="M31 66 C15 74 13 98 24 108 C30 96 35 80 31 66Z" fill="url(#sqWing)" stroke="#0e1b47" stroke-opacity=".35" stroke-width="1"/>
          <path class="sq-wing sq-wing-r" d="M89 66 C105 74 107 98 96 108 C90 96 85 80 89 66Z" fill="url(#sqWing)" stroke="#0e1b47" stroke-opacity=".35" stroke-width="1"/>
          <path d="M60 30 C84 30 93 50 93 72 C93 96 80 107 60 107 C40 107 27 96 27 72 C27 50 36 30 60 30Z" fill="url(#sqBody)" stroke="#0e1b47" stroke-opacity=".3" stroke-width="1.2"/>
          <ellipse cx="74" cy="93" rx="13" ry="11" fill="url(#sqShade)" opacity=".6"/>
          <path d="M60 64 C75 64 79 76 79 87 C79 99 70 104 60 104 C50 104 41 99 41 87 C41 76 45 64 60 64Z" fill="url(#sqBelly)"/>
          <ellipse cx="54" cy="74" rx="8" ry="4.5" fill="url(#sqShine)" opacity=".8"/>
          <path d="M51 80 l4 3.5 4-3.5 M61 80 l4 3.5 4-3.5 M46 90 l4 3.5 4-3.5 M56 90 l4 3.5 4-3.5 M66 90 l4 3.5 4-3.5" stroke="#93c5fd" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M33 54 C33 41 45 35 60 35 C75 35 87 41 87 54 C87 66 76 73 60 73 C44 73 33 66 33 54Z" fill="url(#sqFace)"/>
          <path d="M29 56 C27 36 42 26 60 26 C78 26 93 36 91 56 C86 46 76 42 60 42 C44 42 34 46 29 56Z" fill="url(#sqHood)" stroke="#0e1b47" stroke-opacity=".3" stroke-width="1"/>
          <ellipse cx="47" cy="33" rx="11" ry="4.5" transform="rotate(-14 47 33)" fill="url(#sqShine)"/>
          <path d="M41 53 C38 61 40 68 45 72 C47 66 48 59 46 53Z" fill="url(#sqHood)"/>
          <path d="M79 53 C82 61 80 68 75 72 C73 66 72 59 74 53Z" fill="url(#sqHood)"/>
          <g class="sq-eyes">
            <circle cx="47" cy="51" r="9.5" fill="url(#sqEye)" stroke="#fbbf24" stroke-width="2.6"/><circle cx="73" cy="51" r="9.5" fill="url(#sqEye)" stroke="#fbbf24" stroke-width="2.6"/>
            <g class="sq-pupils"><circle cx="48" cy="52" r="5.6" fill="url(#sqPupil)"/><circle cx="74" cy="52" r="5.6" fill="url(#sqPupil)"/>
              <circle cx="50" cy="49.8" r="1.9" fill="#fff"/><circle cx="76" cy="49.8" r="1.9" fill="#fff"/><circle cx="46.5" cy="54.2" r=".9" fill="#fff" opacity=".7"/><circle cx="72.5" cy="54.2" r=".9" fill="#fff" opacity=".7"/></g>
            <rect class="sq-lid" x="36" y="40" width="48" height="22" fill="#1e3a8a"/>
          </g>
          <g class="sq-happy-eyes"><path d="M39 54 Q47 44 55 54" stroke="#0f172a" stroke-width="4" fill="none" stroke-linecap="round"/>
            <path d="M65 54 Q73 44 81 54" stroke="#0f172a" stroke-width="4" fill="none" stroke-linecap="round"/></g>
          <path d="M38 40 Q46 37 54 41 M66 41 Q74 37 82 40" stroke="#0f172a" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".55"/>
          <g class="sq-beak">
          <path d="M53 59 Q60 54 67 59 Q67 65 61 71 Q60 67 57 65 Q53 63 53 59Z" fill="url(#sqGold)" stroke="#b45309" stroke-opacity=".45" stroke-width=".8"/>
          <ellipse cx="58" cy="58.5" rx="3" ry="1.3" fill="#fff" opacity=".7"/>
          <path d="M61 71 Q60.5 67 58 65.5" stroke="#92400e" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>
          <ellipse class="sq-mouth" cx="59.5" cy="66.5" rx="4.2" ry="2.4" fill="#7f1d1d"/>
          <ellipse cx="38" cy="64" rx="4.5" ry="3" fill="#f9a8d4" opacity=".6"/><ellipse cx="82" cy="64" rx="4.5" ry="3" fill="#f9a8d4" opacity=".6"/>
          <path d="M50 105 l-3 6 M50 105 l0 7 M50 105 l3 6 M70 105 l-3 6 M70 105 l0 7 M70 105 l3 6" stroke="#f59e0b" stroke-width="3" stroke-linecap="round"/>
          <g class="sq-cap" transform="rotate(-9 60 22)">
            <path d="M48 24 L48 30 Q60 35 72 30 L72 24Z" fill="#1e293b"/>
            <path d="M36 22 L60 12 L84 22 L60 32Z" fill="#0f172a"/>
            <path class="sq-tassel" d="M60 22 L79 24 L80 33" stroke="url(#sqGold)" stroke-width="2" fill="none" stroke-linecap="round"/>
            <circle cx="80" cy="34" r="2.6" fill="#f59e0b"/><circle cx="60" cy="22" r="1.8" fill="#f59e0b"/>
          </g>
        </g>
      </g></svg>`;
  }

  /* ---------------- الستايل ---------------- */
  const css = `
  .sq-fab{position:fixed;left:16px;bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:45;width:66px;height:66px;border-radius:50%;
    border:none;padding:0;cursor:pointer;background:radial-gradient(circle at 30% 25%,#ffffff,#e0ecff 60%,#bfdbfe);box-shadow:0 8px 24px rgba(29,78,216,.35),0 2px 6px rgba(0,0,0,.12);
    display:flex;align-items:center;justify-content:center;transition:transform .25s cubic-bezier(.34,1.56,.64,1)}
  .sq-fab:hover{transform:scale(1.08) rotate(-4deg)} .sq-fab:active{transform:scale(.94)}
  .sq-fab.sq-hide{transform:scale(0);pointer-events:none}
  .sq-fab .sq-ring{position:absolute;inset:-4px;border-radius:50%;border:3px solid #f59e0b;opacity:0;pointer-events:none}
  .sq-fab.sq-attn .sq-ring{animation:sqRing 2.2s ease-out infinite}
  .sq-badge{position:absolute;top:-2px;right:-2px;min-width:22px;height:22px;border-radius:11px;background:#ef4444;color:#fff;font-size:12px;font-weight:700;
    display:flex;align-items:center;justify-content:center;padding:0 6px;border:2px solid var(--card,#fff);transform:scale(0);transition:transform .3s cubic-bezier(.34,1.56,.64,1)}
  .sq-fab.sq-attn .sq-badge{transform:scale(1)}
  @media (max-width:700px){.sq-fab{bottom:calc(84px + env(safe-area-inset-bottom,0px));width:52px;height:52px;left:10px}}
  .sq-fab{transition:transform .25s, opacity .25s}
  .sq-fab.sq-mini{transform:scale(.55) translateX(-26px);opacity:.45}
  .sq-svg .sq-all{animation:sqFloat 3.2s ease-in-out infinite;transform-origin:60px 100px}
  .sq-svg .sq-shadow{animation:sqShadow 3.2s ease-in-out infinite;transform-origin:60px 112px}
  .sq-svg .sq-lid{transform:scaleY(0);transform-origin:60px 40px;animation:sqBlink 4.6s infinite}
  .sq-svg .sq-tassel{animation:sqTassel 2.4s ease-in-out infinite;transform-origin:60px 22px}
  @keyframes sqTassel{0%,100%{transform:rotate(0)}50%{transform:rotate(6deg)}}
  .sq-svg .sq-happy-eyes{opacity:0}
  .sq-svg.sq-happy .sq-eyes{opacity:0} .sq-svg.sq-happy .sq-happy-eyes{opacity:1}
  .sq-svg.sq-happy .sq-all{animation:sqHop .6s ease-in-out 3}
  .sq-svg .sq-wing-r{transform-origin:90px 66px} .sq-svg .sq-wing-l{transform-origin:30px 66px}
  .sq-svg.sq-wave .sq-wing-r{animation:sqWave .5s ease-in-out 4}
  .sq-svg.sq-think .sq-bodyg{animation:sqTilt 1.2s ease-in-out infinite;transform-origin:60px 90px}
  .sq-svg.sq-think .sq-pupils{transform:translate(2px,-3px);transition:transform .3s}
  .sq-svg .sq-pupils{transition:transform .3s}
  @keyframes sqFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
  @keyframes sqShadow{0%,100%{transform:scaleX(1);opacity:1}50%{transform:scaleX(.82);opacity:.6}}
  @keyframes sqBlink{0%,92%,100%{transform:scaleY(0)}95%{transform:scaleY(1)}}
  @keyframes sqWave{0%,100%{transform:rotate(0)}50%{transform:rotate(-38deg)}}
  @keyframes sqHop{0%,100%{transform:translateY(0)}40%{transform:translateY(-12px)}}
  @keyframes sqTilt{0%,100%{transform:rotate(0)}50%{transform:rotate(-6deg)}}
  @keyframes sqRing{0%{transform:scale(.9);opacity:.9}100%{transform:scale(1.35);opacity:0}}
  .sq-tip{position:fixed;left:92px;bottom:calc(30px + env(safe-area-inset-bottom,0px));z-index:45;max-width:min(300px,calc(100vw - 120px));background:var(--card,#fff);color:var(--text,#111);
    border:1px solid var(--border,#e5e7eb);border-radius:16px 16px 16px 4px;padding:12px 34px 12px 14px;box-shadow:0 10px 30px rgba(0,0,0,.15);font-size:14px;line-height:1.6;
    transform-origin:left bottom;animation:sqPop .45s cubic-bezier(.34,1.56,.64,1);cursor:pointer}
  .sq-tip .sq-x{position:absolute;top:6px;right:8px;border:none;background:none;color:var(--sub,#6b7280);font-size:16px;cursor:pointer}
  @media (max-width:700px){.sq-tip{left:78px;bottom:calc(92px + env(safe-area-inset-bottom,0px))}}
  @keyframes sqPop{from{transform:scale(.4);opacity:0}to{transform:scale(1);opacity:1}}
  .sq-panel.sq-practice{box-shadow:0 0 0 3px #f59e0b,0 20px 50px rgba(0,0,0,.25)}.sq-panel.sq-practice .sq-head{background:linear-gradient(135deg,#d97706,#f59e0b)}
  .sq-trainbar{background:#fef3c7;color:#92400e;font-size:12.5px;padding:6px 10px;text-align:center;border-bottom:1px solid #fcd34d}
  .sq-panel{position:fixed;left:16px;bottom:calc(96px + env(safe-area-inset-bottom,0px));z-index:48;width:min(400px,calc(100vw - 32px));height:min(600px,calc(100vh - 140px));
    background:var(--card,#fff);color:var(--text,#111);border:1px solid var(--border,#e5e7eb);border-radius:22px;box-shadow:0 20px 60px rgba(0,0,0,.25);
    display:flex;flex-direction:column;overflow:hidden;transform-origin:left bottom;animation:sqPop .4s cubic-bezier(.34,1.56,.64,1)}
  @media (max-width:700px){.sq-panel{left:0;right:0;bottom:0;width:100%;height:min(86vh,680px);border-radius:22px 22px 0 0;transform-origin:center bottom;animation:sqUp .35s ease-out}}
  @keyframes sqUp{from{transform:translateY(100%)}to{transform:translateY(0)}}
  .sq-head{display:flex;align-items:center;gap:10px;padding:12px 14px;background:linear-gradient(135deg,#1d4ed8,#3b82f6);color:#fff;position:relative}
  .sq-head .sq-av{width:48px;height:48px;border-radius:50%;background:rgba(255,255,255,.95);display:flex;align-items:center;justify-content:center;flex:none;box-shadow:0 2px 8px rgba(0,0,0,.15)}
  .sq-head b{font-size:17px} .sq-head .sq-st{font-size:12px;opacity:.9;display:flex;align-items:center;gap:5px}
  .sq-head .sq-dot{width:7px;height:7px;border-radius:50%;background:#4ade80;box-shadow:0 0 0 3px rgba(74,222,128,.3)}
  .sq-head .sq-hb{margin-inline-start:auto;display:flex;gap:6px}
  .sq-head .sq-hb button{border:none;background:rgba(255,255,255,.18);color:#fff;width:34px;height:34px;border-radius:10px;cursor:pointer;font-size:16px}
  .sq-head .sq-hb button:hover{background:rgba(255,255,255,.3)}
  .sq-body{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px;background:var(--bg,#f4f6f8);scroll-behavior:smooth}
  .sq-msg{max-width:88%;padding:10px 13px;border-radius:16px;font-size:14px;line-height:1.7;animation:sqIn .3s ease-out;word-wrap:break-word}
  .sq-bot{align-self:flex-start;background:var(--card,#fff);border:1px solid var(--border,#e5e7eb);border-top-right-radius:4px}
  .sq-me{align-self:flex-end;background:var(--brand,#1d4ed8);color:#fff;border-top-left-radius:4px;white-space:pre-wrap}
  .sq-msg{-webkit-user-select:text;user-select:text}
  .sq-mewrap{align-self:flex-end;display:flex;flex-direction:column;align-items:flex-end;gap:3px;max-width:88%}
  .sq-mewrap .sq-msg{max-width:100%}
  .sq-cp{border:none;background:transparent;color:var(--muted,#6b7280);font-size:12px;cursor:pointer;font-family:inherit;padding:2px 6px}
  @keyframes sqIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
  .sq-row{display:flex;gap:8px;align-items:flex-end}
  .sq-row .sq-mini{width:30px;height:30px;flex:none;border-radius:50%;background:#e0ecff;display:flex;align-items:center;justify-content:center}
  .sq-steps{margin:6px 0 0;padding:0;list-style:none;counter-reset:s}
  .sq-steps li{counter-increment:s;position:relative;padding:4px 30px 4px 0;font-size:13.5px}
  .sq-steps li::before{content:counter(s);position:absolute;right:0;top:5px;width:20px;height:20px;border-radius:50%;background:var(--brand-soft,#dbeafe);color:var(--brand,#1d4ed8);
    font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center}
  .sq-go{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
  .sq-go button{border:1px solid var(--brand,#1d4ed8);background:var(--brand,#1d4ed8);color:#fff;border-radius:999px;padding:6px 13px;font-size:13px;cursor:pointer;font-family:inherit}
  .sq-go button.sq-alt{background:transparent;color:var(--brand,#1d4ed8)}
  .sq-go button:hover{filter:brightness(1.08)}
  .sq-stat{display:grid;grid-template-columns:repeat(3,minmax(68px,1fr));gap:6px;margin-top:8px}
  .sq-stat div{background:var(--bg,#f4f6f8);border-radius:12px;padding:8px;text-align:center;font-size:12px;color:var(--sub,#6b7280)}
  .sq-stat b{display:block;font-size:20px;color:var(--text,#111)}
  .sq-list{margin-top:6px;display:flex;flex-direction:column;gap:5px}
  .sq-list button{text-align:right;border:1px solid var(--border,#e5e7eb);background:var(--bg,#f4f6f8);color:var(--text,#111);border-radius:12px;padding:8px 10px;font-size:13px;cursor:pointer;font-family:inherit}
  .sq-list button:hover{border-color:var(--brand,#1d4ed8)}
  .sq-typing{display:inline-flex;gap:4px;padding:12px 14px}
  .sq-typing i{width:7px;height:7px;border-radius:50%;background:var(--sub,#9ca3af);animation:sqDot 1s infinite}
  .sq-typing i:nth-child(2){animation-delay:.15s} .sq-typing i:nth-child(3){animation-delay:.3s}
  @keyframes sqDot{0%,60%,100%{transform:translateY(0);opacity:.5}30%{transform:translateY(-5px);opacity:1}}
  .sq-chips{display:flex;gap:6px;overflow-x:auto;padding:8px 12px 2px;scrollbar-width:none;background:var(--card,#fff)}
  .sq-chips::-webkit-scrollbar{display:none}
  .sq-chips button{flex:none;border:1px solid var(--border,#e5e7eb);background:var(--bg,#f4f6f8);color:var(--text,#111);border-radius:999px;padding:6px 12px;font-size:12.5px;cursor:pointer;font-family:inherit;white-space:nowrap}
  .sq-chips button:hover{border-color:var(--brand,#1d4ed8);color:var(--brand,#1d4ed8)}
  .sq-foot{display:flex;gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom,0px));background:var(--card,#fff);border-top:1px solid var(--border,#e5e7eb)}
  .sq-foot textarea{flex:1;border:1px solid var(--border,#e5e7eb);background:var(--bg,#f4f6f8);color:var(--text,#111);border-radius:20px;padding:10px 16px;font-size:14px;font-family:inherit;outline:none;resize:none;max-height:140px;line-height:1.5}
  .sq-foot .sq-mic{background:var(--bg,#f4f6f8);color:var(--text,#111);border:1px solid var(--border,#e5e7eb);font-size:20px}
  .sq-foot .sq-mic.rec{background:#dc2626;color:#fff;border-color:#dc2626;animation:sqPulse 1s infinite;font-size:13px;font-weight:700}
  @keyframes sqPulse{0%,100%{box-shadow:0 0 0 0 rgba(220,38,38,.5)}50%{box-shadow:0 0 0 8px rgba(220,38,38,0)}}
  .sq-foot textarea:focus{border-color:var(--brand,#1d4ed8)}
  .sq-foot button{width:44px;height:44px;border-radius:50%;border:none;background:var(--brand,#1d4ed8);color:#fff;font-size:18px;cursor:pointer;flex:none}
  .sq-tour-hole{position:fixed;z-index:70;border-radius:14px;box-shadow:0 0 0 9999px rgba(15,23,42,.62);transition:all .45s cubic-bezier(.4,0,.2,1);pointer-events:none;outline:3px solid #f59e0b;outline-offset:3px}
  .sq-tour-card{position:fixed;z-index:71;width:min(320px,calc(100vw - 24px));background:var(--card,#fff);color:var(--text,#111);border-radius:18px;padding:14px;box-shadow:0 20px 50px rgba(0,0,0,.35);
    transition:top .45s cubic-bezier(.4,0,.2,1),left .45s cubic-bezier(.4,0,.2,1);display:flex;gap:10px;align-items:flex-start}
  .sq-tour-card .sq-tt{font-size:14px;line-height:1.7;flex:1}
  .sq-tour-card .sq-tn{display:flex;gap:6px;margin-top:10px;align-items:center}
  .sq-tour-card .sq-tn span{font-size:12px;color:var(--sub,#6b7280);margin-inline-end:auto}
  .sq-tour-card button{border:none;border-radius:999px;padding:6px 14px;cursor:pointer;font-family:inherit;font-size:13px}
  .sq-tour-card .sq-n{background:var(--brand,#1d4ed8);color:#fff} .sq-tour-card .sq-s{background:transparent;color:var(--sub,#6b7280)}
  .sq-confetti{position:fixed;inset:0;pointer-events:none;z-index:80;overflow:hidden}
  .sq-confetti i{position:absolute;top:-12px;width:9px;height:14px;border-radius:2px;animation:sqFall linear forwards}
  @keyframes sqFall{to{transform:translateY(105vh) rotate(720deg);opacity:.9}}
  @media (prefers-reduced-motion: reduce){.sq-svg *, .sq-fab .sq-ring{animation:none!important}}
  `;

  /* ---------------- أدوات ---------------- */
  const vis = id => { const el = document.getElementById(id); return !!el && !el.classList.contains('hidden'); };
  function mode() { if (vis('view-tutor')) return 'tutor'; if (vis('view-app')) return 'sup'; return null; }
  function firstName() {
    let n = mode() === 'tutor' ? (window.T && T.me && T.me.name) : (typeof currentSupervisor !== 'undefined' && currentSupervisor && currentSupervisor.name);
    n = String(n || '').replace(/^(أ\.|د\.|مس|مستر|ميس)\s*/, '').trim().split(/\s+/)[0] || '';
    return n;
  }
  function hello() { const h = new Date().getHours(); return h < 12 ? 'صباح الخير' : h < 17 ? 'أهلاً' : 'مساء الخير'; }
  // سطر "متسجلة بالفعل" بيتداس عليه → يفتح الحصة من الداتا بيز نفسها (دليل إنها متسجلة بجد)
  function sessLink(id) { const k = 'a' + (++SQ.aid); SQ.actions[k] = () => showSess(id); return `<span data-sq-act="${k}" style="cursor:pointer;display:inline">`; }
  async function showSess(id) {
    const { data: s, error } = await sb.from('sessions').select('id,scheduled_at,duration_minutes,actual_minutes,status,subject,kind,family_block,notes,created_at,created_by,students(name,families(name)),tutors!sessions_tutor_id_fkey(name)').eq('id', id).maybeSingle();
    if (error) { console.warn(error); botSay('معلش، ما عرفتش أفتح الحصة دلوقتي — جرّب تاني'); return; }
    if (!s) { botSay('⚠️ الحصة دي مش موجودة في السيستم — ممكن تكون اتمسحت'); return; }
    let by = 'محمد عمر (الإدارة)';
    if (s.created_by) { try { const { data: sp } = await sb.from('supervisors').select('name').eq('id', s.created_by).maybeSingle(); if (sp?.name) by = sp.name; } catch (_) {} }
    else if (/صقّور/.test(s.notes || '')) by = 'صقّور';
    const cairo = iso => new Intl.DateTimeFormat('ar-EG', { timeZone: 'Africa/Cairo', weekday: 'long', day: 'numeric', month: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
    const ST = { scheduled: '🕒 مجدولة', in_progress: '▶ جارية', done: '✅ تمت', cancelled_by_student: '✖ ملغية (الطالب)', cancelled_by_tutor: '✖ ملغية (المعلم)', cancelled_by_academy: '✖ ملغية (الأكاديمية)' };
    const row = (k, v) => v ? `<div style="display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px solid var(--border,#eee)"><span class="sub">${k}</span><b style="text-align:left">${v}</b></div>` : '';
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date(s.scheduled_at));
    const html = `<div>
      ${row('الطالب', e(s.students?.name || '') + (s.family_block ? ' (حصة أسرة)' : ''))}
      ${row('الأسرة', e(s.students?.families?.name || ''))}
      ${row('المعلم', e(s.tutors?.name || ''))}
      ${row('المادة', e(s.subject || '') + (s.kind === 'trial' ? ' · تجريبية' : s.kind === 'revision' ? ' · مراجعة' : ''))}
      ${row('الميعاد', cairo(s.scheduled_at))}
      ${row('المدة', dl(s.actual_minutes || s.duration_minutes))}
      ${row('الحالة', ST[s.status] || s.status)}
      ${row('سجّلها', e(by))}
      ${row('اتسجلت', cairo(s.created_at))}
      ${s.notes ? `<div class="sub" style="margin-top:8px">📝 ${e(s.notes)}</div>` : ''}
      <div class="sub" style="margin-top:8px;font-size:11px">رقم الحصة في السيستم: ${String(s.id).slice(0, 8)}</div>
      <button class="btn btn-brand" style="width:100%;margin-top:12px" id="sq-goday">📅 افتح يوم الحصة في الجدول</button>
    </div>`;
    if (typeof openModal !== 'function') { botSay(html); return; }
    openModal('الحصة متسجلة في السيستم ✅', html);
    const b = document.getElementById('sq-goday');
    if (b) b.onclick = () => { if (typeof closeModal === 'function') closeModal(); closePanel(); try { if (typeof setDay === 'function') setDay(day); } catch (_) {} };
  }
  function act(label, fn, alt) { const id = 'a' + (++SQ.aid); SQ.actions[id] = fn; return `<button class="${alt ? 'sq-alt' : ''}" data-sq-act="${id}">${label}</button>`; }
  function go(fn) { closePanel(); setTimeout(() => { try { fn(); } catch (err) { console.warn(err); } }, 220); }
  function attItems() { return [...document.querySelectorAll('#attention .att')]; }
  function safe(fn, d) { try { return fn(); } catch (err) { return d; } }
  function todayCount() {
    if (mode() === 'tutor') {
      const td = new Date().toDateString();
      const rows = safe(() => (typeof tOcc === 'function' ? tOcc(T.week || []) : (T.week || T.sessions || [])).filter(s => new Date(s.scheduled_at).toDateString() === td && !String(s.status).startsWith('cancelled')), []);
      return { n: rows.length, done: rows.filter(s => s.status === 'done').length, rows };
    }
    if (typeof state === 'undefined' || state.day !== (typeof todayStr === 'function' ? todayStr() : '')) return null;
    let rows = (state.daySessions || []).filter(s => !String(s.status).startsWith('cancelled'));
    if (typeof occurrences === 'function') rows = occurrences(rows);
    return { n: rows.length, done: rows.filter(s => s.status === 'done').length, rows };
  }

  /* ---------------- قاعدة المعرفة ---------------- */
  const KB_SUP = [
    { id: 'today', t: '📅 حصص النهارده', k: ['حصص النهارده', 'النهارده', 'انهارده', 'حصص اليوم', 'جدول اليوم', 'عندي كام حصه', 'كام حصه'], live: liveToday },
    { id: 'att', t: '🔔 إيه اللي محتاج انتباهي؟', k: ['انتباه', 'المطلوب', 'مطلوب مني', 'اعمل ايه', 'محتاج ايه', 'متاخر', 'ناقص', 'تنبيهات', 'مهام'], live: liveAttention },
    { id: 'next', t: '⏰ الحصة الجاية', k: ['الحصه الجايه', 'الجايه', 'اللي بعدها', 'امتي الحصه'], live: liveNext },
    { id: 'tour', t: '🧭 لفّني في التطبيق', k: ['جوله', 'لفني', 'عرفني', 'اشرحلي التطبيق', 'ابدا منين', 'مش فاهم', 'تعليمات'], live: () => { go(startTour); return null; } },
    { id: 'done', t: '✅ أسجل إن الحصة تمت', ctx: ['daily'], k: ['تمت', 'خلصت', 'اتعملت', 'اسجل الحصه', 'اقفل الحصه', 'تسجيل حصه', 'خلصنا', 'ادت الحصه'],
      steps: ['من تبويب <b>📅 الجدول</b> اضغط على كارت الحصة', 'اختار <b>✅ تمت</b>', 'لو المدة اختلفت (ساعة ونص مثلاً) غيّرها قبل الحفظ — الحساب بيمشي على الوقت'], go: ['📅 افتح الجدول', () => switchTab('daily')], note: 'الحصة مش بتتحسب على الأسرة ولا للمعلم غير لما تتسجل "تمت".' },
    { id: 'cancel', t: '❌ ألغي حصة', ctx: ['daily'], k: ['الغي', 'الغاء', 'اتلغت', 'لغت', 'اعتذرت', 'اعتذر', 'غياب', 'محضرش', 'محضرتش', 'مش هتحضر'],
      steps: ['اضغط على كارت الحصة في <b>📅 الجدول</b>', 'اختار <b>❌ إلغاء</b>', 'حدد <b>مين اللي لغى</b>: الأسرة ولا المعلم ولا الأكاديمية — ده بيفرق في الحساب', 'اكتب السبب، ولو الإلغاء دايم اختار "كل الحصص الجاية"'], go: ['📅 افتح الجدول', () => switchTab('daily')] },
    { id: 'move', t: '🔁 أأجل أو أغير معاد حصة', ctx: ['daily'], k: ['اجل', 'تاجيل', 'اغير المعاد', 'غير المعاد', 'ميعاد تاني', 'معاد تاني', 'انقل الحصه', 'تعويض', 'بدل الحصه'],
      steps: ['اضغط على كارت الحصة', 'اختار <b>📆 تأجيل / تغيير معاد</b>', 'حدد المعاد الجديد — وقول هل التغيير مرة واحدة ولا دايم', 'المعلمة بيوصلها إشعار بالتغيير لوحدها لو على التطبيق'], go: ['📅 افتح الجدول', () => switchTab('daily')] },
    { id: 'add', t: '➕ أضيف حصة جديدة', k: ['اضيف حصه', 'حصه جديده', 'احجز', 'اضافه حصه', 'حصه زياده', 'اعمل حصه'],
      steps: ['اضغط <b>+ حصة</b> من الجدول', 'اختار الطالب والمعلم والمادة', 'حدد المعاد والمدة — السعر بيتملا لوحده من بيانات الطالب والمعلم', 'لو الحصة بتتكرر كل أسبوع فعّل التكرار'], go: ['➕ حصة جديدة', () => openSessionForm(null)] },
    { id: 'remind', t: '💬 أبعت تذكير واتساب', ctx: ['daily'], k: ['تذكير', 'فكر', 'ذكر', 'ابعت رساله', 'واتساب', 'رساله تذكير', 'لينك الحصه'],
      steps: ['في كارت الحصة اضغط <b>💬 تذكير</b>', 'هتلاقي رسالتين جاهزين: واحدة لولي الأمر وواحدة للمعلم — من غير أرقام الطرف التاني', 'اضغط نسخ وابعتها على الجروب'], go: ['📅 افتح الجدول', () => switchTab('daily')] },
    { id: 'reports', t: '📝 تقارير الحصص', k: ['تقرير', 'تقارير', 'اعتمد', 'ابعت التقرير', 'تقرير الحصه'],
      steps: ['افتح <b>📝 التقارير</b>', 'كل تقرير جنبه حالتين: الحصة اتسجلت؟ واتعتمد للأسرة؟', 'زرار <b>⚡ سجّل واعتمد الكل</b> بيخلص كله مرة واحدة'], go: ['📝 افتح التقارير', () => openReports()] },
    { id: 'missing', t: '⏳ حصص من غير تقرير', k: ['مالهاش تقرير', 'ناقص تقرير', 'من غير تقرير', 'مبعتتش تقرير'], go: ['⏳ اعرضها', () => openMissingReports()], steps: ['دي حصص عدّى معادها والمعلمة لسه ما كتبتش تقريرها', 'ابعتلها فكّرها من الجروب بتاعها'] },
    { id: 'unrec', t: '🕓 حصص عدّت ومتسجلتش', k: ['متسجلتش', 'عدت', 'مفتوحه', 'ما اتسجلتش', 'لسه مفتوحه'], go: ['🕓 اعرضها', () => openUnrecorded()], steps: ['دي حصص معادها عدّى ولسه ما اتقالش عليها تمت ولا اتلغت', 'سجّل كل واحدة: ✅ تمت أو ❌ اتلغت'] },
    { id: 'family', t: '👨‍👩‍👧 أضيف أسرة جديدة', k: ['اسره جديده', 'اضيف اسره', 'عميل جديد', 'عيله جديده', 'ولي امر جديد'],
      steps: ['اضغط <b>+ أسرة</b>', 'اكتب الاسم والدولة — العملة بتتحدد لوحدها (درهم/ريال/جنيه)', 'اختار طريقة الدفع: شهري أو أسبوعي أو باقة', 'بعد الحفظ ضيف الطلاب من كارت الأسرة'], go: ['👨‍👩‍👧 أسرة جديدة', () => openFamilyForm()] },
    { id: 'student', t: '🎒 أضيف طالب لأسرة', k: ['طالب جديد', 'اضيف طالب', 'ابن جديد', 'بنت جديده'],
      steps: ['من تبويب <b>👨‍👩‍👧 الأسر</b> افتح كارت الأسرة', 'اضغط <b>+ طالب</b>', 'اكتب الصف والمنهج و<b>سعر الساعة</b> بعملة الأسرة', 'ضيف المواد والمعلمين وسعر كل معلم'], go: ['👨‍👩‍👧 افتح الأسر', () => switchTab('families')] },
    { id: 'pay', t: '💵 أسجل دفعة من أسرة', k: ['دفع', 'دفعه', 'دفعت', 'فلوس وصلت', 'حولت', 'تحويل', 'استلمت', 'سداد', 'سددت'],
      steps: ['اضغط <b>+ دفعة</b>', 'اختار الأسرة واكتب المبلغ بعملتها', 'لو وصلت بالجنيه اكتب اللي وصل فعلاً عشان فرق العملة يتحسب صح'], go: ['💵 دفعة جديدة', () => openPaymentForm()] },
    { id: 'invoice', t: '📄 أطلع حساب أسرة', k: ['فاتوره', 'حساب الاسره', 'ابعت الحساب', 'كشف حساب', 'حسابهم', 'عليهم كام', 'مستحقات الاسره'], ent: 'family',
      steps: ['افتح الأسرة ← <b>📒 كشف حساب</b>', 'هتشوف كل شهر: الحصص واللي عليها واللي دفعته والرصيد', 'تحت فيه <b>🔍 تفصيل الحصص</b>: كل طالب خد كام ساعة في كل مادة ومع مين', 'زرار <b>📄 فاتورة</b> بيطلعلك رسالة جاهزة لولي الأمر'], go: ['👨‍👩‍👧 افتح الأسر', () => switchTab('families')] },
    { id: 'holiday', t: '🏖 أسجل إجازة لأسرة', k: ['اجازه', 'مسافرين', 'سفر', 'مسافره', 'العيد', 'اسبوع اجازه'], ent: 'family',
      steps: ['افتح كارت الأسرة ← <b>🏖 إجازة</b>', 'اختار من يوم لحد يوم والسبب', 'هتشوف الحصص اللي هتتلغي قبل التأكيد — ومش بتتحسب لا على الأسرة ولا للمعلم'], go: ['👨‍👩‍👧 افتح الأسر', () => switchTab('families')] },
    { id: 'portal', t: '🔗 لينك بوابة ولي الأمر', k: ['بوابه ولي الامر', 'لينك الاسره', 'رابط ولي الامر', 'بوابه الاسره', 'لينك ولي الامر'], ent: 'family',
      steps: ['افتح كارت الأسرة ← <b>🔗 بوابة ولي الأمر</b>', 'انسخ الرسالة الجاهزة اللي فيها اللينك وابعتها للأسرة', 'ولي الأمر بيشوف جدول ولاده وتقاريرهم وحساباتهم من غير ما يحتاج يعمل حساب'], go: ['👨‍👩‍👧 افتح الأسر', () => switchTab('families')] },
    { id: 'relay', t: '🔁 أرحّل رسالة أو ماتيريال', k: ['ترحيل', 'ماتيريال', 'ورقه', 'شيت', 'ملف', 'رساله للمعلم', 'رساله لولي الامر', 'طلب من الام', 'الام عايزه', 'الاب عايز'],
      steps: ['تبويب <b>🔁 الترحيل</b> ← <b>+ مهمة</b>', 'اكتب الطلب: مين طلبه، ولمين، وإيه المطلوب', 'لما تخلّصه اضغط <b>✓ اتسلم</b> — كده الطرفين ما بيتواصلوش مباشرة أبداً'], go: ['🔁 مهمة ترحيل', () => openRelayForm()] },
    { id: 'tutor', t: '🧑‍🏫 أضيف معلم جديد', k: ['معلم جديد', 'مدرس جديد', 'معلمه جديده', 'مدرسه جديده', 'اضيف معلم', 'اضيف مدرس'],
      steps: ['تبويب <b>🧑‍🏫 المعلمون</b> ← <b>+ معلم</b>', 'اكتب الاسم و<b>سعر الساعة</b> بالجنيه ورقم التحويل ولينك الجروب', 'لما تربطه بطالب تقدر تحدد سعر مختلف للطالب ده'], go: ['🧑‍🏫 معلم جديد', () => openTutorForm()] },
    { id: 'tpay', t: '💰 حساب معلم ومستحقاته', k: ['حساب المعلم', 'حساب المعلمه', 'مستحقات', 'ادفع للمعلم', 'صرف', 'اصرف', 'فلوس المدرس', 'فلوس المعلمه', 'كام للمعلمه'], ent: 'tutor',
      steps: ['افتح المعلم ← <b>كشف حساب</b>', 'هتشوف كل حصة اتعملت وكل صرف والمستحق دلوقتي', 'زرار <b>صرف المستحقات</b> بيسجل إنك دفعتله'], go: ['🧑‍🏫 افتح المعلمين', () => switchTab('tutors')] },
    { id: 'invite', t: '📲 أدخّل معلمة على التطبيق', k: ['دعوه', 'ادخل المعلمه', 'حساب للمعلمه', 'بوابه المعلمه', 'المعلمه تدخل', 'تفعيل المعلمه'], ent: 'tutor',
      steps: ['افتح المعلمة ← <b>📲 دعوة</b>', 'ابعتلها الرسالة الجاهزة باللينك', 'هتشوف حصصها بس وتكتب تقاريرها وتعرف حسابها — من غير أي بيانات للأسر'], go: ['🧑‍🏫 افتح المعلمين', () => switchTab('tutors')] },
    { id: 'treq', t: '📨 طلبات المعلمات', k: ['طلبات المعلمات', 'طلب من المعلمه', 'المعلمه طالبه', 'طلبات'], go: ['📨 اعرض الطلبات', () => openTutorRequests()], steps: ['المعلمات بيبعتوا من التطبيق: تغيير معاد، اعتذار، حصة زيادة، طالب حضر بدل التاني', 'وافق أو ارفض — والتعديل بيتنفذ لوحده'] },
    { id: 'trial', t: '🧪 الحصص التجريبية', k: ['تجريبيه', 'تجربه', 'حصه تجربه', 'نتيجه التجريبيه'], go: ['🧪 اللي مستنية نتيجة', () => openPendingTrials()], steps: ['الحصة التجريبية مجانية على الأسرة والمعلم بياخدها', 'بعدها سجّل النتيجة: كمّلت ولا لأ ولو لأ ليه'] },
    { id: 'group', t: '👥 حصة جماعية (إخوات مع بعض)', k: ['جروب', 'مجموعه', 'جماعي', 'جماعيه', 'اخوات مع بعض', 'توائم'], go: ['👥 مجموعة جديدة', () => openGroupForm(null)], steps: ['اضغط <b>+ مجموعة</b> واختار الطلاب', 'اكتب سعر الساعة للمعلم <b>للجروب كله</b> وسعر كل طالب', 'لو طالب غاب بيتخصم نصيبه من الحصة دي بس'] },
    { id: 'alerts', t: '🔔 التنبيهات والمنبه', k: ['اشعار', 'اشعارات', 'منبه', 'تنبيه', 'صوت', 'رن', 'يرن', 'نوتيفيكيشن'], go: ['🔔 إعدادات التنبيه', () => openAlertsPanel()], steps: ['فعّل الإشعارات عشان يوصلك تنبيه قبل كل حصة بربع ساعة', 'على الآيفون: من إعدادات ntfy فعّل <b>Time Sensitive</b> عشان التنبيه يعدي حتى في وضع التركيز'] },
    { id: 'search', t: '🔍 أدوّر على أي حاجة', k: ['ابحث', 'دور', 'بحث', 'الاقي'], go: ['🔍 افتح البحث', () => openGlobalSearch()], steps: ['اكتب اسم أسرة أو طالب أو معلم', 'البحث مش بيفرق بين أ وإ وا ولا ة وه', 'أو اكتب الاسم هنا لصقّور وأنا أجيبهولك 😉'] },
    { id: 'week', t: '🗓 جدول الأسبوع', k: ['الاسبوع', 'جدول الاسبوع', 'الاسبوع ده', 'الايام الجايه'], go: ['🗓 اعرض الأسبوع', () => { switchTab('daily'); setDayMode('week'); }], steps: ['من الجدول اختار <b>أسبوع</b> بدل <b>يوم</b>'] },
    { id: 'scheds', t: '📋 جداول الأسر والمعلمين', k: ['جدول الاسره', 'جدول المعلم', 'جدول المعلمه', 'مواعيد ثابته', 'جداول'], go: ['📋 جداول الأسر', () => openFamilySchedules()], go2: ['📋 جداول المعلمين', () => openTutorSchedules()], steps: ['كل أسرة وكل معلم ليه جدول أسبوعي تقدر تنسخه وتبعته'] },
    { id: 'lead', t: '🌱 عميل جديد من الإعلان', k: ['عميل محتمل', 'ليد', 'ليدز', 'اعلان', 'متابعه', 'كلمني من الاعلان'], go: ['🌱 عميل محتمل جديد', () => openLeadForm()], steps: ['سجّله أول ما يكلمك: الاسم والبلد وعدد الأولاد ومنين عرفنا', 'حدّث حالته: اتكلمنا ← تجريبية ← اشترك', 'التطبيق بيفكرك بالمتابعة'] },
    { id: 'owe', t: '💸 مين عليه فلوس؟', k: ['عليه فلوس', 'عليهم فلوس', 'متاخرين في الدفع', 'مدفعوش', 'مدفعتش', 'مستحقات الاسر'], live: liveOwing },
  ];
  const KB_TUT = [
    { id: 'ttoday', t: '📅 حصصي النهارده', k: ['النهارده', 'حصصي', 'عندي كام حصه', 'حصص اليوم', 'جدولي'], live: liveToday },
    { id: 'ttour', t: '🧭 لفّني في البوابة', k: ['جوله', 'لفني', 'عرفني', 'اشرحلي', 'ابدا منين', 'مش فاهمه'], live: () => { go(startTour); return null; } },
    { id: 'trep', t: '📝 أكتب تقرير الحصة', k: ['تقرير', 'اكتب التقرير', 'التقرير'], steps: ['من <b>📅 حصصي</b> اضغط <b>📝 التقرير</b> تحت الحصة بعد ما تخلص', 'اكتب اللي اتشرح والواجب ومستوى الطالب', 'جاوبي: الطالب عمل واجب الحصة اللي فاتت؟', 'الإشراف بيراجعه ويبعته لولي الأمر'], go: ['📅 حصصي', () => tutorTab('today')] },
    { id: 'tjoin', t: '🎥 أدخل الحصة', k: ['ادخل الحصه', 'لينك', 'زووم', 'zoom', 'الدخول'], steps: ['قبل الحصة بشوية هيظهر زرار <b>🎥 دخول الحصة</b> في كارتها', 'الضغط عليه بيأكد كمان إنك جاية — فمش هيوصلك تذكير تاني'], go: ['📅 حصصي', () => tutorTab('today')] },
    { id: 'tnewstu', t: '🆕 أسجّل طالب جديد', k: ['طالب جديد', 'مش لاقيه', 'مش لاقياه', 'مش موجود', 'اسجل طالب', 'مش في القايمه', 'طالبه جديده'], steps: ['اضغطي <b>🆕 طالب جديد</b> في <b>📅 حصصي</b> أو <b>🎒 طلابي</b>', 'اكتبي اسم الطالب والمادة وميعاد الحصة واللي اتعمل فيها', 'الإشراف بيربطه بملفه، وبعدها يظهر في طلابك وحصصك'], go: ['🆕 سجّلي طالب جديد', () => tutorNewStudent()] },
    { id: 'tlink', t: '🔗 أغير لينك الزووم', k: ['اغير اللينك', 'لينك جديد', 'تغيير اللينك', 'لينك الزووم'], steps: ['من <b>🎒 طلابي</b> اختاري الطالب', 'اضغطي ✏️ جنب اللينك واكتبي الجديد'], go: ['🎒 طلابي', () => tutorTab('students')] },
    { id: 'tmoney', t: '💰 حسابي ومستحقاتي', k: ['حسابي', 'فلوسي', 'مستحقاتي', 'كشف', 'كام ليا', 'اتدفعلي'], go: ['💰 كشف حسابي', () => tutorStatement(false)], go2: ['📋 بالتفصيل', () => tutorStatement(true)], steps: ['تبويب <b>💰 حسابي</b> فيه حصص الشهر والمدفوع والباقي', '"كشف حسابي" بيطلعلك رسالة جاهزة تنسخيها'] },
    { id: 'tpayreq', t: '💸 أطلب صرف مستحقاتي', k: ['اطلب فلوسي', 'صرف', 'عايزه فلوسي', 'تحويل', 'ادفعولي'], go: ['💸 طلب صرف', () => tutorPaymentRequest()] },
    { id: 'treq', t: '📆 أغير معاد أو أعتذر عن حصة', k: ['اعتذر', 'الغي', 'اغير المعاد', 'تاجيل', 'اجل', 'مش هقدر', 'حصه زياده', 'تعويض'], steps: ['في كارت الحصة اضغطي <b>طلب تغيير</b>', 'اختاري: تأجيل، اعتذار، أو الطالب ما حضرش', 'الإشراف بيوافق ويبلغ الأسرة — من غير ما تكلميهم مباشرة'], go: ['📅 حصصي', () => tutorTab('today')] },
    { id: 'talerts', t: '🔔 تنبيه قبل الحصة', k: ['تنبيه', 'منبه', 'اشعار', 'صوت', 'يرن', 'تذكير'], go: ['🔔 فعّلي التنبيه', () => tutorAlertsPanel()], steps: ['فعّلي الإشعارات عشان يوصلك تذكير قبل كل حصة', 'لو عايزاه يرن بصوت عالي فعّلي "المنبه" من نفس الشاشة'] },
    { id: 'tavail', t: '🗓️ أسجّل مواعيدي المتاحة', k: ['مواعيدي', 'متاحه', 'فاضيه', 'اوقاتي', 'مواعيد', 'الاوقات اللي اقدر', 'مشغوله'], go: ['🗓️ افتح مواعيدي', () => tutorTab('avail')], steps: ['من <b>🗓️ مواعيدي</b> دوسي على المربعات اللي تناسبك تبقى خضرا', 'دوسة على <b>اسم اليوم</b> تعلّم اليوم كله، ودوسة على <b>الساعة</b> تعلّمها في كل الأيام', 'تعلّمي كذا مربع مرة واحدة: اضغطي على مربع شوية لحد ما يهتز وحرّكي صباعك — ولو غلطتي دوسي <b>↶ تراجع</b>', 'يوم معيّن مشغولة فيه؟ سجّليه تحت في "يوم معيّن مشغولة فيه"', 'بيتحفظ لوحده، وحصص الأكاديمية بتتشال من وقتك المتاح لوحدها'] },
    { id: 'tmyreq', t: '📨 طلبي لسه مستني / أسحبه', k: ['طلبي', 'طلباتي', 'مستني', 'محدش رد', 'فكر الاشراف', 'اسحب الطلب', 'الغي الطلب', 'تذكير الاشراف'], go: ['📅 افتح حصصي', () => tutorTab('today')], steps: ['طلباتك تحت في <b>📅 حصصي</b> ← <b>طلباتي</b>، وجنب كل طلب حالته ومن إمتى اتبعت', 'لو عدّى يوم من غير رد هيظهر زرار <b>🔔 فكّري الإشراف</b>', 'ولو الطلب مبقاش محتاجاه دوسي <b>↩ اسحبي الطلب</b>', 'ولو الإشراف سألك عن طلب هيظهرلك كارت فوق فيه الطلب نفسه وزرار <b>✍️ ردّي</b>'] },
    { id: 'tperf', t: '📊 أدائي الشهر ده', k: ['اداء', 'ادائي', 'تقييم', 'نقاط', 'معلمه الشهر'], go: ['💰 افتح حسابي', () => tutorTab('money')], steps: ['في <b>💰 حسابي</b> هتلاقي كارت "أداءك الشهر ده": الحصص، الالتزام بالتقارير، والطلاب'] },
  ];
  const TALK = [
    { k: ['شكرا', 'تسلم', 'متشكر', 'مرسي', 'thanks', 'جزاك الله'], r: ['العفو 🦅 ده شغلي!', 'تحت أمرك دايماً 💙', 'ولا يهمك، أنا موجود هنا لو احتجت أي حاجة'] },
    { k: ['انت مين', 'اسمك', 'مين صقور', 'مين انت'], r: ['أنا <b>صقّور</b> 🦅 مساعد أستاذ أونلاين — نظري حاد ومش بفوّت حصة! اسألني عن أي حاجة في التطبيق.'] },
    { k: ['السلام عليكم', 'سلام عليكم'], r: ['وعليكم السلام ورحمة الله 🌹 أقدر أساعدك في إيه؟'] },
    { k: ['ازيك', 'عامل ايه', 'اخبارك', 'هاي', 'hello', 'hi'], r: ['الحمد لله تمام 🦅 وانت؟ قولّي محتاج إيه وأنا معاك.'] },
    { k: ['برافو', 'شاطر', 'جامد', 'حلو'], r: ['🥹 ده من ذوقك! يلا نكمل؟'] },
  ];
  const STOP = new Set(['ازاي', 'ازاى', 'عايز', 'عايزه', 'عاوز', 'اعمل', 'ممكن', 'فين', 'هل', 'انا', 'يا', 'في', 'من', 'على', 'علي', 'ده', 'دي', 'اللي', 'ايه', 'اي', 'لو', 'و', 'او', 'عن', 'مع', 'لي', 'ليا', 'هو', 'هي', 'صقور', 'ابغي', 'اريد', 'كيف', 'محتاج', 'محتاجه', 'بتاع', 'بتاعه', 'بتاعت', 'حساب', 'كام', 'اسره', 'المعلمه', 'المعلم', 'مس', 'مستر', 'استاذ', 'ميس']);

  function kb() { return mode() === 'tutor' ? KB_TUT : KB_SUP; }
  function scoreEntry(q, it) {
    let s = 0; const qn = ' ' + q + ' ';
    it.k.forEach(k => { const kn = N(k); if (kn && qn.includes(kn)) s += 2 + kn.length / 4; });
    N(it.t).replace(/[^؀-ۿa-z ]/g, '').split(' ').filter(w => w.length > 2 && !STOP.has(w)).forEach(w => { if (qn.includes(' ' + w) || qn.includes(w + ' ')) s += 1; });
    if (it.ctx && typeof currentTab !== 'undefined' && it.ctx.includes(currentTab)) s += .3;
    return s;
  }
  function findEntities(q) {
    if (mode() !== 'sup' || typeof state === 'undefined') return [];
    const words = q.split(' ').filter(w => w.length >= 3 && !STOP.has(w));
    if (!words.length) return [];
    const strip = s => N(s).replace(/^(اسره|عائله|عيله)\s+/, '').replace(/^(ا\.|د\.)\s*/, '');
    const hit = name => { const n = strip(name); return words.some(w => n.split(/[\s()]+/).some(p => p.length >= 3 && (p === w || (w.length >= 4 && p.startsWith(w))))); };
    const out = [];
    (state.families || []).forEach(f => { if (hit(f.name)) out.push({ type: 'family', f }); });
    (state.tutors || []).forEach(t => { if (hit(t.name)) out.push({ type: 'tutor', t }); });
    (state.students || []).forEach(s => { if (hit(s.name) && !s.name.includes('مكررة')) out.push({ type: 'student', s, f: byId(state.families, s.family_id) }); });
    return out.slice(0, 8);
  }
  function entityHtml(x, focus) {
    if (x.type === 'family') {
      const f = x.f, kids = (state.students || []).filter(s => s.family_id === f.id).map(s => s.name).join('، ');
      const bal = safe(() => famBalance(f).balance, null);
      return `<div class="sq-ent"><b>👨‍👩‍👧 ${e(f.name)}</b><div class="small sub">${e(kids)}${bal != null ? ` · ${bal < -0.01 ? 'عليها ' : 'ليها '}${fmt(Math.abs(bal), 2)} ${e(f.currency)}` : ''}</div>
        <div class="sq-go">${act('📒 كشف حساب', () => go(() => openFamilyStatement(f.id)), focus !== 'invoice')}${act('📄 فاتورة', () => go(() => openFamilyInvoice(f.id)), focus !== 'invoice')}${act('📋 الجدول', () => go(() => openSchedule('family', f.id)), true)}
        ${act('🏖 إجازة', () => go(() => openFamilyHoliday(f.id)), focus !== 'holiday')}${act('🔗 بوابة ولي الأمر', () => go(() => openParentLink(f.id)), focus !== 'portal')}${act('💵 دفعة', () => go(() => openPaymentForm(f.id)), true)}</div></div>`;
    }
    if (x.type === 'tutor') {
      const t = x.t;
      return `<div class="sq-ent"><b>🧑‍🏫 ${e(t.name)}</b><div class="small sub">${t.default_rate_egp ? fmt(t.default_rate_egp) + ' ج للساعة' : ''}${t.vodafone_cash || t.bank_account ? ' · 💰 ' + e(t.vodafone_cash || t.bank_account) : ''}</div>
        <div class="sq-go">${act('💰 كشف حسابه', () => go(() => openTutorStatement(t.id)), focus !== 'tpay')}${act('📋 جدوله', () => go(() => openSchedule('tutor', t.id)), true)}${act('👁 بوابته', () => go(() => tutorPreview(t.id)), true)}${act('📲 دعوة', () => go(() => openTutorInvite(t.id)), focus !== 'invite')}</div></div>`;
    }
    const s = x.s, f = x.f;
    return `<div class="sq-ent"><b>🎒 ${e(s.name)}</b> <span class="small sub">${e(s.grade_level || '')}${f ? ' · ' + e(f.name) : ''}</span>
      <div class="sq-go">${act('👤 ملفه', () => go(() => openStudentProfile(s.id)))}${f ? act('📒 حساب الأسرة', () => go(() => openFamilyStatement(f.id)), true) : ''}</div></div>`;
  }

  /* ---------------- إجابات حيّة ---------------- */
  function liveToday() {
    const c = todayCount();
    if (!c) return { html: 'الجدول مفتوح على يوم تاني دلوقتي — خليني أرجعك للنهارده 👇', go: act('📅 حصص النهارده', () => go(() => { switchTab('daily'); setDayMode('day'); setDay(todayStr()); })) };
    const left = c.n - c.done;
    const mood = c.n === 0 ? 'النهارده مفيش حصص — يوم هادي 😌' : left === 0 ? 'كل حصص النهارده خلصت ومتسجلة 🎉 برافو!' : `فاضل <b>${left}</b> ${left === 1 ? 'حصة' : 'حصص'} — يلا بينا 💪`;
    return { html: `${mood}<div class="sq-stat"><div><b>${c.n}</b>حصة النهارده</div><div><b>${c.done}</b>اتسجلت ✅</div><div><b>${left}</b>فاضل</div></div>`,
      go: mode() === 'tutor' ? act('📅 حصصي', () => go(() => tutorTab('today'))) : act('📅 افتح الجدول', () => go(() => { switchTab('daily'); setDayMode('day'); })), happy: c.n > 0 && left === 0 };
  }
  function liveAttention() {
    const items = attItems();
    if (!items.length) return { html: 'مفيش ولا حاجة مستنياك دلوقتي 🎉<br>كل التقارير والحصص والطلبات متظبطة — نَفَس عميق واشرب شاي ☕', happy: true, confetti: true };
    return { html: `فيه <b>${items.length}</b> ${items.length === 1 ? 'حاجة' : 'حاجات'} محتاجين انتباهك — اضغط على أي واحدة:<div class="sq-list">${items.map(b => act(e(b.textContent.trim()), () => go(() => b.click()))).join('')}</div>` };
  }
  function liveNext() {
    const ns = typeof state !== 'undefined' && state.nextSession;
    if (!ns) return { html: 'مفيش حصص جاية متسجلة النهارده ⏰' };
    const v = safe(() => sessionView(ns), {}); const d = new Date(ns.scheduled_at), mins = Math.round((d - Date.now()) / 60e3);
    return { html: `الحصة الجاية: <b>${e(ns.group_key ? (ns.group_name || 'مجموعة') : (v.st && v.st.name) || '')}</b> ${e(ns.subject || '')} مع <b>${e((v.tu && v.tu.name) || (byId(state.tutors, ns.tutor_id) || {}).name || '')}</b><br>⏰ ${d.toLocaleTimeString('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit' })} ${mins > 0 ? `(بعد ${mins < 60 ? mins + ' دقيقة' : Math.floor(mins / 60) + ' ساعة و' + (mins % 60) + ' دقيقة'})` : '(دلوقتي!)'}`,
      go: act('💬 تذكير', () => go(() => openReminder(ns.id)), false) };
  }
  function liveOwing() {
    if (typeof state === 'undefined') return { html: '—' };
    const rows = (state.families || []).map(f => ({ f, b: safe(() => famBalance(f).balance, 0) })).filter(x => x.b < -0.01).sort((a, b) => a.b - b.b);
    if (!rows.length) return { html: 'كل الأسر مسددة 👌 مفيش حد عليه فلوس.', happy: true };
    return { html: `فيه <b>${rows.length}</b> ${rows.length === 1 ? 'أسرة عليها' : 'أسر عليهم'} مستحقات:<div class="sq-list">${rows.slice(0, 8).map(x => act(`${e(x.f.name)} — ${fmt(-x.b, 2)} ${e(x.f.currency)}`, () => go(() => openFamilyStatement(x.f.id)))).join('')}</div>`,
      go: act('💰 افتح المالية', () => go(() => switchTab('fin')), true) };
  }

  /* ---------------- الواجهة ---------------- */
  let fab, panel, body, chips, input, tipEl;
  function build() {
    if (fab) return;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    fab = document.createElement('button'); fab.className = 'sq-fab sq-hide'; fab.title = 'صقّور — مساعدك';
    fab.innerHTML = `${mascot(56)}<span class="sq-ring"></span><span class="sq-badge">0</span>`;
    fab.onclick = () => (SQ.open ? closePanel() : openPanel());
    document.body.appendChild(fab);
    document.addEventListener('click', ev => { const b = ev.target.closest('[data-sq-act]'); if (b && SQ.actions[b.dataset.sqAct]) { ev.preventDefault(); SQ.actions[b.dataset.sqAct](); } });
    setInterval(tick, 1500); tick();
  }
  function tick() {
    const m = mode();
    if (m !== SQ.mode) { SQ.mode = m; if (SQ.open) closePanel(); if (body) body.innerHTML = ''; SQ.greeted = false; }
    fab.classList.toggle('sq-hide', !m || !!document.querySelector('.sq-tour-hole'));
    if (!m) { hideTip(); return; }
    const n = m === 'sup' ? attItems().length : safe(() => (typeof tNeedReports === 'function' ? tNeedReports().length : 0), 0);
    fab.classList.toggle('sq-attn', n > 0 && !SQ.open);
    fab.querySelector('.sq-badge').textContent = n > 9 ? '9+' : n;
    if (SQ.lastAtt != null && SQ.lastAtt > 0 && n === 0 && m === 'sup') celebrate('برافو! خلّصت كل المطلوب 🎉 كل حاجة متظبطة.');
    SQ.lastAtt = n;
    if (!SQ.greeted && firstName() !== '' && document.readyState === 'complete') { SQ.greeted = true; setTimeout(autoGreet, 2200); }
  }
  function autoGreet() {
    if (!mode() || SQ.open || document.querySelector('.modal')) return;
    const day = new Date().toDateString();
    if (!LS('tour_' + mode())) { showTip(`${hello()} يا ${e(firstName())} 👋 أنا <b>صقّور</b> 🦅 مساعدك الجديد!<br>تحب ألفّك لفة سريعة في التطبيق؟ <b>(دقيقة واحدة)</b>`, () => { hideTip(); startTour(); }, 'wave'); return; }
    if (LS('greet_' + mode()) === day) return;
    LSset('greet_' + mode(), day);
    const c = todayCount(), n = mode() === 'sup' ? attItems().length : 0;
    const parts = [];
    if (c) parts.push(c.n ? `النهارده عندك <b>${c.n}</b> ${c.n === 1 ? 'حصة' : 'حصص'}` : 'النهارده مفيش حصص');
    if (n) parts.push(`و<b>${n}</b> ${n === 1 ? 'حاجة محتاجة' : 'حاجات محتاجين'} انتباهك`);
    showTip(`${hello()} يا ${e(firstName())} 👋 ${parts.join(' ')}${parts.length ? '.' : 'أقدر أساعدك في إيه؟'}`, () => { hideTip(); openPanel(n ? 'att' : null); }, 'wave');
  }
  function showTip(html, onclick, anim) {
    hideTip(); tipEl = document.createElement('div'); tipEl.className = 'sq-tip';
    tipEl.innerHTML = `<button class="sq-x" aria-label="إغلاق">×</button>${html}`;
    tipEl.onclick = ev => { if (ev.target.classList.contains('sq-x')) { hideTip(); return; } onclick && onclick(); };
    document.body.appendChild(tipEl);
    if (anim) mood(fab.querySelector('.sq-svg'), anim, 2200);
    clearTimeout(SQ.tipT); SQ.tipT = setTimeout(hideTip, 14000);
  }
  function hideTip() { if (tipEl) { tipEl.remove(); tipEl = null; } }
  function mood(svg, m, ms) { if (!svg) return; svg.classList.add('sq-' + m); setTimeout(() => svg.classList.remove('sq-' + m), ms || 1800); }

  function openPanel(autoId) {
    hideTip(); SQ.open = true; fab.classList.remove('sq-attn');
    if (!panel) {
      panel = document.createElement('div'); panel.className = 'sq-panel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'صقّور');
      panel.innerHTML = `<div class="sq-head"><div class="sq-av">${mascot(44, 'sq-headsvg')}</div><div><b>صقّور</b><div class="sq-st"><span class="sq-dot"></span>مساعدك في أستاذ أونلاين</div></div>
        <div class="sq-hb">${mode() === 'sup' ? '<button data-x="train" title="وضع التدريب">🎓</button>' : ''}<button data-x="tour" title="جولة في التطبيق">🧭</button><button data-x="close" title="إغلاق">✕</button></div></div>
        <div class="sq-body"></div><div class="sq-chips"></div>
        <form class="sq-foot"><textarea rows="1" placeholder="${mode() === 'sup' ? 'اكتبلي زي الواتساب: جدول بكرة، تقرير النهارده، إلغاء، سؤال…' : 'اسألني أي حاجة…'}" autocomplete="off"></textarea>${mode() === 'sup' && navigator.mediaDevices && (window.AudioContext || window.webkitAudioContext) ? '<button type="button" class="sq-mic" aria-label="فويس" title="اتكلم بدل ما تكتب">🎙️</button>' : ''}${mode() === 'sup' && typeof isAdmin !== 'undefined' && isAdmin ? '<button type="button" class="sq-att" aria-label="مرفق" title="صورة إيصال أو PDF">📎</button><input type="file" class="sq-file" accept="image/*,application/pdf" multiple hidden>' : ''}<button type="submit" aria-label="إرسال">➤</button></form><div class="sq-attl small"></div>`;
      document.body.appendChild(panel);
      body = panel.querySelector('.sq-body'); chips = panel.querySelector('.sq-chips'); input = panel.querySelector('textarea');
      const grow = () => { input.style.height = 'auto'; input.style.height = Math.min(140, input.scrollHeight) + 'px'; };
      input.addEventListener('input', grow);
      input.addEventListener('keydown', ev => { if (ev.key === 'Enter' && !ev.shiftKey && window.innerWidth > 700) { ev.preventDefault(); panel.querySelector('form').requestSubmit(); } });
      panel.querySelector('[data-x=close]').onclick = closePanel;
      panel.querySelector('[data-x=tour]').onclick = () => { closePanel(); setTimeout(startTour, 250); };
      const tr = panel.querySelector('[data-x=train]'); if (tr) tr.onclick = () => togglePractice();
      const mic = panel.querySelector('.sq-mic'); if (mic) mic.onclick = () => voiceToggle(mic);
      const att = panel.querySelector('.sq-att'), fin = panel.querySelector('.sq-file');
      if (att && fin) { att.onclick = () => fin.click(); fin.onchange = async () => {
        for (const f of [...fin.files].slice(0, 3 - (AI.files || []).length)) {
          if (f.size > 5e6) { botSay(`الملف ${e(f.name)} كبير (أكتر من 5 ميجا) — ابعت صورة أصغر 🙏`); continue; }
          const data = await new Promise(r => { const rd = new FileReader(); rd.onload = () => r(String(rd.result).split(',')[1] || ''); rd.readAsDataURL(f); });
          (AI.files ||= []).push({ name: f.name, mime: f.type || (/\.pdf$/i.test(f.name) ? 'application/pdf' : 'image/jpeg'), data });
        } fin.value = ''; renderAtt(); input.focus(); }; }
      panel.querySelector('form').onsubmit = ev => { ev.preventDefault(); const v = input.value.trim(); if (!v && !(AI.files || []).length) return; input.value = ''; input.style.height = 'auto';
        if (!v && AI.files?.length) { meSay('📎 ' + AI.files.map(f => f.name).join('، ')); aiAsk('شوف المرفق ده وقولّي أسجّل إيه'); return; }
        if (AI.files?.length) { meSay(v + '\n📎 ' + AI.files.map(f => f.name).join('، ')); aiAsk(v); return; }
        ask(v); };
    } else panel.style.display = '';
    renderChips();
    if (!body.children.length) {
      const c = todayCount();
      botSay(`${hello()} يا ${e(firstName())} 👋 أنا <b>صقّور</b> 🦅<br>اسألني "إزاي أعمل…" أو اكتب اسم أي ${mode() === 'tutor' ? 'حاجة' : 'أسرة أو معلم'} وأنا أجيبهولك.${c && c.n ? `<br>النهارده عندك <b>${c.n}</b> ${c.n === 1 ? 'حصة' : 'حصص'} 📅` : ''}`, 'wave');
    }
    if (autoId) setTimeout(() => runIntent(kb().find(x => x.id === autoId)), 500);
    setTimeout(() => window.innerWidth > 700 && input.focus(), 350);
    document.addEventListener('keydown', escClose);
  }
  function escClose(ev) { if (ev.key === 'Escape') closePanel(); }
  function closePanel() { SQ.open = false; if (panel) panel.style.display = 'none'; document.removeEventListener('keydown', escClose); }
  function renderChips() {
    const ctx = typeof currentTab !== 'undefined' ? currentTab : '';
    let list = kb().slice();
    if (mode() === 'sup') {
      const pri = { daily: ['today', 'att', 'done', 'cancel', 'move', 'remind'], families: ['invoice', 'pay', 'family', 'student', 'holiday', 'portal'], tutors: ['tpay', 'tutor', 'invite', 'treq'], relay: ['relay', 'att'], fin: ['owe', 'pay', 'invoice', 'tpay'], reports: ['owe', 'today'] }[ctx] || ['today', 'att'];
      list.sort((a, b) => (pri.includes(b.id) ? 10 - pri.indexOf(b.id) : 0) - (pri.includes(a.id) ? 10 - pri.indexOf(a.id) : 0));
    }
    chips.innerHTML = list.slice(0, 9).map(it => `<button data-q="${it.id}">${e(it.t)}</button>`).join('');
    chips.querySelectorAll('button').forEach(b => b.onclick = () => { const it = kb().find(x => x.id === b.dataset.q); meSay(it.t); runIntent(it); });
  }
  function scroll() { body.scrollTop = body.scrollHeight; }
  function cpBtn(text, label) { return act(label || '📋 نسخ', () => copyIt(text), true).replace('class="sq-alt"', 'class="sq-cp"'); }
  async function copyIt(text) {
    try { await navigator.clipboard.writeText(text); }
    catch (_) { const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (__) {} ta.remove(); }
    if (typeof showToast === 'function') showToast('اتنسخ ✓ — الزقه في الواتساب');
  }
  function meSay(t) { body.insertAdjacentHTML('beforeend', `<div class="sq-mewrap"><div class="sq-msg sq-me">${e(t)}</div>${cpBtn(String(t).replace(/^🎙️ /, ''))}</div>`); scroll(); }
  function botSay(html, anim) {
    const row = document.createElement('div'); row.className = 'sq-row';
    row.innerHTML = `<div class="sq-mini">${mascot(26)}</div><div class="sq-msg sq-bot">${html}</div>`;
    body.appendChild(row); scroll();
    if (anim) mood(panel.querySelector('.sq-headsvg'), anim, 2000);
  }
  function typing(ms) {
    return new Promise(res => {
      const row = document.createElement('div'); row.className = 'sq-row';
      row.innerHTML = `<div class="sq-mini">${mascot(26)}</div><div class="sq-msg sq-bot sq-typing"><i></i><i></i><i></i></div>`;
      body.appendChild(row); scroll();
      const hs = panel.querySelector('.sq-headsvg'); hs && hs.classList.add('sq-think');
      setTimeout(() => { row.remove(); hs && hs.classList.remove('sq-think'); res(); }, ms);
    });
  }
  async function runIntent(it, ents) {
    if (!it) return;
    await typing(450 + Math.random() * 350);
    if (it.live) {
      const r = it.live(); if (!r) return;
      botSay(r.html + (r.go ? `<div class="sq-go">${r.go}</div>` : ''), r.happy ? 'happy' : null);
      if (r.confetti) confetti();
      return;
    }
    let html = it.steps ? `<b>${e(it.t.replace(/^[^؀-ۿ]+/, ''))}</b><ol class="sq-steps">${it.steps.map(s => `<li>${s}</li>`).join('')}</ol>` : '';
    if (it.note) html += `<div class="small sub" style="margin-top:6px">💡 ${it.note}</div>`;
    const gos = [];
    if (ents && ents.length && it.ent) ents.filter(x => x.type === it.ent || (it.ent === 'family' && x.type === 'student')).slice(0, 3).forEach(x => html += `<div style="margin-top:8px">${entityHtml(x.type === 'student' && x.f ? { type: 'family', f: x.f } : x, it.id)}</div>`);
    else { if (it.go) gos.push(act(it.go[0], () => go(it.go[1]))); if (it.go2) gos.push(act(it.go2[0], () => go(it.go2[1]), true)); }
    botSay(html + (gos.length ? `<div class="sq-go">${gos.join('')}</div>` : ''));
  }
  /* ---------------- صقّور الذكي (Gemini): كلام عادي → عمليات على الحصص بعد التأكيد ---------------- */
  const AI = { hist: [], pending: {}, n: 0, files: [] };
  function renderAtt() { const el = panel && panel.querySelector('.sq-attl'); if (!el) return;
    el.innerHTML = (AI.files || []).length ? `📎 ${AI.files.map((f, i) => `${e(f.name)} <a href="#" data-rm="${i}">✕</a>`).join(' · ')} — اكتب كلمة معاه (زي «وصلت» أو «لسه ماوصلتش») وابعت` : '';
    el.querySelectorAll('[data-rm]').forEach(a => a.onclick = ev => { ev.preventDefault(); AI.files.splice(+a.dataset.rm, 1); renderAtt(); }); }
  const STATUS_AR = { done: 'تمت ✅', cancelled_by_student: 'اتلغت من الطالب ❌', cancelled_by_tutor: 'اتلغت من المعلم ❌', cancelled_by_academy: 'اتلغت (الأكاديمية) ❌', scheduled: 'مجدولة' };
  function aiWanted(text, ranked, talk) {
    if (mode() !== 'sup') return false;
    const t = String(text);
    if (/\n/.test(t) || t.length > 20 || t.trim().split(/\s+/).length >= 4) return true; // أي جملة حقيقية → الذكاء (الكلمتين القصيرين بس للردود الجاهزة)
    if (/(سجل|سجّل|ضيف|أضف|اضف|الغي|ألغي|لغي|اتلغ|اتأجل|أجّل|اجل|تمت|اتعمل|دخل|دخلت|بكرة|بكره|النهارده|امبارح|كله تمام|الساعة|الساعه|مين بيدرس|مين بتدرس|مدرس|مدرسة|عندنا)/.test(t)) return true;
    if (/\d/.test(t) && t.length > 12) return true;
    return !(talk || (ranked[0] && ranked[0].s >= 2));                               // مافهمش محلياً → نسأل الذكاء
  }
  function cairoDate(d) { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(d); }
  function dayLbl(date) {
    const today = cairoDate(new Date()), tm = cairoDate(new Date(Date.now() + 864e5)), ys = cairoDate(new Date(Date.now() - 864e5));
    if (date === today) return 'النهارده'; if (date === tm) return 'بكرة'; if (date === ys) return 'امبارح';
    const d = new Date(date + 'T12:00:00'); return d.toLocaleDateString('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'numeric' });
  }
  // وقت تسجيل الحصة: "النهارده 9:12 م" / "امبارح 4 م" / "الخميس 5/11 9:12 م"
  function regAt(iso) {
    const d = new Date(iso); if (isNaN(d)) return '';
    const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(d).reduce((o, p) => (o[p.type] = p.value, o), {});
    const date = `${f.year}-${f.month}-${f.day}`, hm = `${f.hour === '24' ? '00' : f.hour}:${f.minute}`;
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date());
    const yest = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date(Date.now() - 864e5));
    const day = date === today ? 'النهارده' : date === yest ? 'امبارح' : `يوم ${new Intl.DateTimeFormat('ar-EG', { timeZone: 'Africa/Cairo', weekday: 'long' }).format(d)} ${Number(f.day)}/${Number(f.month)}`;
    return `${day} الساعة ${t12(hm)}`;
  }
  function t12(hm) { if (!hm) return ''; let [h, m] = hm.split(':').map(Number); const ap = h < 12 ? 'ص' : 'م'; h = h % 12 || 12; return `${h}${m ? ':' + String(m).padStart(2, '0') : ''} ${ap}`; }
  const dl = m => (typeof durLabel === 'function' ? durLabel(m) : m + ' د');
  function actHtml(a, i, k) {
    const who = `<b>${e(a.student_name)}</b>${a.subject ? ' · ' + e(a.subject) : ''} · ${e(a.tutor_name)}`;
    let h = '';
    if (a.op === 'add_session') {
      const tags = [a.kind === 'trial' ? '🧪 تجريبية' : a.kind === 'revision' ? '📝 مراجعة' : '', a.family_block ? '👨‍👩‍👧 حصة أسرة' : '', a.status === 'done' ? '✅ تمت' : ''].filter(Boolean).join(' · ');
      h = `➕ ${who}<div class="small">${dayLbl(a.date)} ${t12(a.time)} · ${dl(a.duration_minutes)}${a.status === 'done' && a.actual_minutes !== a.duration_minutes ? ` (فعلي ${dl(a.actual_minutes)})` : ''}${tags ? ' · ' + tags : ''}</div>
        <div class="small sub">${a.kind === 'trial' ? 'مجانية للأسرة والمعلم' : `${a.student_price} ${e(a.student_currency)}/ساعة للأسرة · ${a.tutor_cost_egp} ج/ساعة للمعلم`}${a.rate_tentative ? ' <b style="color:#b45309">💰 سعر مؤقت — لسه مش مؤكد</b>' : ''}</div>
        ${a.duplicate_of ? `<div class="small" style="color:#b45309">⚠️ فيه حصة للطالب ده متسجلة ${t12(a.duplicate_of.time)} (${STATUS_AR[a.duplicate_of.status] || ''}) — اتأكد إنها مش مكررة</div>` : ''}`;
    } else if (a.op === 'set_status') {
      h = `${a.status === 'done' ? '✅' : '❌'} ${who}<div class="small">${dayLbl(a.date)} ${t12(a.time)} ← <b>${STATUS_AR[a.status] || a.status}</b>${a.status === 'done' && a.actual_minutes && a.actual_minutes !== (a.old?.actual_minutes || a.old?.duration_minutes) ? ` · المدة ${dl(a.actual_minutes)}` : ''}${a.cancel_reason ? ' · ' + e(a.cancel_reason) : ''}</div>`;
    } else if (a.op === 'update_session') {
      const ch = [a.new_date || a.new_time ? `الميعاد ← ${dayLbl(a.new_date)} ${t12(a.new_time)}` : '', a.patch?.duration_minutes ? `المدة ← ${dl(a.patch.duration_minutes)}` : '', a.new_tutor_name ? `المعلم ← ${e(a.new_tutor_name)}` : '', a.patch?.subject ? `المادة ← ${e(a.patch.subject)}` : '', a.patch?.family_block ? '👪 تبقى حصة أسرة' : ''].filter(Boolean).join(' · ');
      h = `✏️ ${who}<div class="small">${dayLbl(a.date)} ${t12(a.time)} · ${ch}</div>`;
    }
    else if (a.op === 'family_payment' || a.op === 'family_discount') {
      const rest = Math.round((a.due_before - a.amount) * 100) / 100;
      h = `${a.op === 'family_discount' ? '🎁 خصم' : '💰 دفعة'} <b>${e(a.family_name)}</b>: <b>${a.amount} ${e(a.currency)}</b>${a.received_egp ? ` = ${a.received_egp} ج` : ''}${a.method ? ' · ' + e(a.method) : ''}
        <div class="small">كان عليها ${a.due_before} ${e(a.currency)} ← ${rest > 0.009 ? `يفضل عليها ${rest}${rest < 1 ? ' (كسر هيتسجل خصم لوحده)' : ''}` : rest < -0.009 ? `يبقى ليها ${-rest}` : 'تتقفل ✅'}${a.recv_how === 'cash_egp' ? ' · 💵 كاش بالجنيه (الأسرة هتتعلّم)' : a.recv_how === 'cash_usd' ? ' · 💵 كاش بالدولار' : ''}${a.paid_date ? ' · ' + dayLbl(a.paid_date) : ''}</div>`;
    } else if (a.op === 'tutor_payout') {
      h = `💸 تحويل لـ <b>${e(a.tutor_name)}</b>: <b>${a.amount} ج</b>${a.method ? ' · ' + e(a.method) : ''}${a.dest ? ' على ' + e(a.dest) : ''}${a.fee_egp ? ` · رسوم ${a.fee_egp} ج` : ''}
        <div class="small">المستحق ${a.due_before} ج ← ${Math.abs(a.due_before - a.amount) < 5.01 && a.amount >= a.due_before - 0.01 ? 'يتقفل ✅' : a.amount < a.due_before ? `يفضل ليها ${Math.round((a.due_before - a.amount) * 100) / 100} ج` : `مقدّم ${Math.round((a.amount - a.due_before) * 100) / 100} ج`}</div>`;
    } else if (a.op === 'expense') {
      h = `🧾 مصروف ${({ salary: 'راتب', fees: 'رسوم تحويل', marketing: 'تسويق', other: '' })[a.category] || ''}: <b>${e(a.payee)}</b> — <b>${a.amount} ج</b><div class="small">عن شهر ${e(String(a.period_month).slice(0, 7))}</div>`;
    } else if (a.op === 'tutor_contact' || a.op === 'family_contact') {
      const p = a.patch || {}, L = [p.name && `الاسم ← ${e(p.name)}`, p.phone && `الرقم ← ${e(p.phone)}`, p.whatsapp && `الواتساب ← ${e(p.whatsapp)}`, p.whatsapp_group && 'لينك الجروب ✓', p.meeting_link && 'لينك الحصة ✓', p.acquisition && `جت منين ← ${e(p.acquisition)}`,
        a.pay_add && `طريقة تحويل ← ${a.pay_add.t === 'instapay' ? 'InstaPay' : a.pay_add.t === 'bank' ? 'بنك' : 'محفظة'} ${e(a.pay_add.v)}`].filter(Boolean);
      h = `📇 <b>${e(a.tutor_name || a.family_name)}</b><div class="small">${L.join(' · ')}</div>`;
    }
    if (a.note) h += `<div class="small sub">📝 ${e(a.note)}</div>`;
    return `<label style="display:flex;gap:8px;align-items:flex-start;padding:7px 0;border-top:1px solid rgba(0,0,0,.07);cursor:pointer"><input type="checkbox" data-ai="${k}" data-i="${i}" ${a._unchk ? '' : 'checked'} style="margin-top:5px"><div style="flex:1;min-width:0">${h}</div></label>`;
  }
  function actsText(acts, reply) { // نسخة نص عادي من الكارت للواتساب (من غير أسعار)
    const L = acts.filter(a => ['add_session', 'set_status', 'update_session'].includes(a.op)).map(a => {
      const who = `${a.student_name}${a.subject ? ' ' + a.subject : ''} مع ${(() => { const t = (state.tutors || []).find(x => x.id === (a.tutor_id || a.old?.tutor_id)); return t ? tutTitle(t) : String(a.tutor_name || '').replace(/^أ\.\s*/, 'مس ').replace(/\s*\(.*?\)/, ''); })()}`;
      if (a.op === 'add_session') return `• ${who} — ${dayLbl(a.date)} ${t12(a.time)} (${dl(a.duration_minutes)})${a.kind === 'trial' ? ' — تجريبية' : ''}${a.family_block ? ' — حصة أسرة' : ''}${a.status === 'done' ? ' — تمت ✅' : ''}`;
      if (a.op === 'set_status') return `• ${who} — ${dayLbl(a.date)} ${t12(a.time)}: ${STATUS_AR[a.status] || a.status}${a.cancel_reason ? ' (' + a.cancel_reason + ')' : ''}${a.status === 'done' && a.actual_minutes ? ' — ' + dl(a.actual_minutes) : ''}`;
      return `• ${who} — ${dayLbl(a.date)} ${t12(a.time)} ← ${a.new_date || a.new_time ? dayLbl(a.new_date) + ' ' + t12(a.new_time) : ''}${a.new_tutor_name ? ' مع ' + a.new_tutor_name : ''}${a.patch?.duration_minutes ? ' ' + dl(a.patch.duration_minutes) : ''}`;
    });
    return `🦅 صقّور\n${L.join('\n')}`; // من غير كلام Gemini — الأسطر من الداتا نفسها عشان ما ينتقلش كلام غلط للجروب
  }
  async function aiAsk(text, retried = false) {
    const row = document.createElement('div'); row.className = 'sq-row';
    row.innerHTML = `<div class="sq-mini">${mascot(26)}</div><div class="sq-msg sq-bot sq-typing"><i></i><i></i><i></i></div>`;
    body.appendChild(row); scroll();
    const hs = panel.querySelector('.sq-headsvg'); hs && hs.classList.add('sq-think');
    let data, error;
    for (let tryN = 0; tryN < 2; tryN++) { // لو النت/السيرفر وقع مرة نجرّب تاني تلقائي
      data = null; error = null;
      const sup = (typeof currentSupervisor !== 'undefined' && currentSupervisor) || {};
      const who = sup.name ? `(ملاحظة للمساعد مش جزء من الرسالة: اللي بيكلمك ${sup.gender === 'm' ? 'مشرف راجل اسمه' : 'مشرفة اسمها'} ${String(sup.name).split(' ')[0]} — كلّمه${sup.gender === 'm' ? '' : 'ا'} بصيغة ${sup.gender === 'm' ? 'المذكر' : 'المؤنث'} في reply والأسئلة، وكلمة "المشرفة" في القواعد معناها ${sup.gender === 'm' ? 'هو' : 'هي'}.)\n` : '';
      const rules = '(قاعدة المواد للمساعد: من أولى لتامن المادة اسمها "علوم" — أو "ساينس" لو منهج لغات — مش أحياء ولا فيزياء ولا كيمياء — ما عدا المنهج الأمريكي/الدولي اللي ممكن يقسّمها. لو اتكتب أحياء/فيزياء/كيمياء لطالب صف تامن أو أقل في منهج عربي/إماراتي، اسأل بخيارات قبل التسجيل، وحدّد المادة من الصف والتقارير ومواد الطالب المسجلة.)\n';
      const files = AI.files || [];
      try { ({ data, error } = await sb.functions.invoke('saqqour-ai', { body: { text: who + rules + text, history: AI.hist, files: files.map(f => ({ mime: f.mime, data: f.data })) } })); } catch (err) { error = err; }
      if (!(error && (/Failed to send|fetch|network/i.test(String(error.message || error)) || [502, 503, 504, 546].includes(Number(error.context?.status))))) break;
    }
    row.remove(); hs && hs.classList.remove('sq-think');
    if (!error && data && !data.error) { AI.files = []; renderAtt(); }
    if (error || !data || data.error) {
      let msg = data?.error || error?.message || 'حصلت مشكلة';
      try { const j = await error?.context?.json?.(); if (j?.error) msg = j.error; } catch (_) {}
      if (/Failed to send|non-2xx/i.test(msg)) msg = 'جوجل (Gemini) اتأخر في الرد وجرّبت تاني ومنفعش — ابعت الرسالة تاني كمان دقيقة';
      botSay(`معلش 😅 ${e(msg)}`); return;
    }
    // Gemini ساعات بيقول "هسجّل…" وينسى يبعت العملية نفسها → نعيد السؤال مرة واحدة لوحدنا
    if (!retried && !(data.actions || []).length && !data.already?.length && !data.choices?.length && !data.new_tutors?.length && !data.new_students?.length && !data.questions?.length && !data.warnings?.length && /ه(سج|ضيف|عد|لغ|نقل)/.test(data.reply || ''))
      return aiAsk(text, true);
    AI.hist.push({ role: 'user', text }, { role: 'model', text: data.reply || '' }); AI.hist = AI.hist.slice(-6);
    let acts = data.actions || [];
    // معلمة جديدة لسه مش متسجلة: Gemini ساعات بيحط حصتها على معلمة تانية (زينة اتحطت على مس روعة بدل مس فداء)
    // → نشيل حصص طلابها من الكارت ده، وهتيجي صح بعد ما تضيف المعلمة
    if (data.new_tutors?.length) {
      const nn = s => String(s || '').replace(/[ًٌٍَُِّْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();
      const ntStu = new Set(data.new_tutors.flatMap(t => t.students || []).map(nn));
      const before = acts.length;
      acts = acts.filter(a => !(a.op === 'add_session' && ntStu.has(nn(a.student_name))));
      if (acts.length < before) (data.warnings ||= []).push('حصص المعلمة الجديدة هتظهر بعد ما تضيفها من الكارت ده 👇');
    }
    // حارس الأسماء: اسم أول عند أكتر من طالب ("سلطان" = سلطان أخو لطيفة ولا سلطان محسن؟) → نسأل قبل التسجيل
    // إلا لو اسمه مكتوب بالكامل، أو هو بس اللي بياخد مع المعلم ده، أو ده رد على سؤال ("قصدي …")
    if (!/قصدي|فعلا|فعلاً/.test(text) && typeof state !== 'undefined') {
      const nz = s => normAr(s).replace(/\s+/g, ''), fName = n => { const w = normAr(String(n || '').replace(/\s*\(.*?\)/g, '')).split(' '); return /^(عبد|ابو)$/.test(w[0]) && w[1] ? w[0] + w[1] : w[0]; };
      const typed = nz(text), paired = (sid, tid) => (state.plans || []).some(p => p.student_id === sid && p.tutor_id === tid);
      const asked = new Set();
      acts = acts.filter(a => {
        if (a.op !== 'add_session') return true;
        const st = (state.students || []).find(s => s.id === a.student_id); if (!st) return true;
        const twins = (state.students || []).filter(x => x.id !== st.id && fName(x.name) === fName(st.name));
        if (!twins.length) return true;
        if (String(st.name).trim().includes(' ') && fName(st.name) !== nz(st.name) && typed.includes(nz(st.name))) return true;
        if (paired(st.id, a.tutor_id) && !twins.some(x => paired(x.id, a.tutor_id))) return true;
        const key = fName(st.name) + '|' + a.tutor_id; if (asked.has(key)) return false; asked.add(key);
        const fam = x => (state.families || []).find(f => f.id === x.family_id)?.name || '';
        const sib = x => { const s2 = (state.students || []).filter(y => y.family_id === x.family_id && y.id !== x.id).map(y => y.name).slice(0, 2); return s2.length ? '، أخو/أخت ' + s2.join(' و') : ''; };
        (data.choices ||= []).push({ question: `فيه أكتر من طالب اسمه ${fName(st.name) === nz(st.name) ? st.name : String(st.name).split(' ')[0]} — ${a.subject || ''} مع ${a.tutor_name} ${dayLbl(a.date)}: أنهي واحد؟`,
          options: [st, ...twins].slice(0, 3).map(x => `قصدي ${x.name} (${fam(x)}${x.grade_level ? '، ' + x.grade_level : ''}${sib(x)}) ${a.subject || ''} مع ${a.tutor_name} ${dayLbl(a.date)}`) });
        (data.warnings ||= []).push(`❓ ${st.name}: الاسم ده عند أكتر من طالب — ما سجّلتهاش لحد ما تختار 👇`);
        return false;
      });
    }
    // حارس الأسعار بالمبلغ: سعر الأسرة دايماً صغير (حوالي 15–30 درهم/ريال)، وسعر المعلم بالجنيه (80–200).
    // لو صقّور حط مبلغ كبير في سعر الأسرة أو مبلغ صغير في سعر المعلم → نصلّحه ونقول
    const FAM_MAX = 60, TUT_MIN = 50;
    acts.forEach(a => {
      if (a.op !== 'add_session' || a.kind === 'trial') return;
      const st = (typeof state !== 'undefined' && state.students || []).find(s => s.id === a.student_id);
      const famDef = Number(st?.default_price) || null;
      if (Number(a.student_price) >= FAM_MAX) {
        const v = Number(a.student_price); a.tutor_cost_egp = v; if (famDef) a.student_price = famDef;
        (data.warnings ||= []).push(`${a.student_name}: ${v} ده سعر معلم مش أسرة (مفيش أسرة بتدفع ${v} في الحصة) — حطيته للمعلم ${v} ج${famDef ? ' والأسرة ' + famDef + ' زي العادي' : ''}`);
      } else if (!Number(a.tutor_cost_egp)) {
        (data.warnings ||= []).push(`${a.student_name} مع ${a.tutor_name}: سعر المعلمة لسه مش متحدد — هتتسجل بـ 0 لحد ما تبعتوا السعر.`);
      } else if (Number(a.tutor_cost_egp) > 0 && Number(a.tutor_cost_egp) < TUT_MIN) {
        const v = Number(a.tutor_cost_egp);
        (data.warnings ||= []).push(`${a.student_name}: سعر المعلم ${v} ج قليل قوي — غالباً ده سعر الأسرة. راجعه قبل التنفيذ.`);
      }
    });
    // حارس اليوم: المشرفة قالت يوم واحد (امبارح/النهارده/بكرة) والحصة اللي هتتلمس في يوم تاني → ما نلمسهاش
    if (!/قصدي/.test(text)) {
      const offs = [...new Set([[/(^|\s)امبارح(ه)?(\s|$|[،,.:؟?])/, -1], [/(^|\s)(النهارد(ه|ة)|انهارده|اليوم)(\s|$|[،,.:؟?])/, 0], [/(^|\s)بكر(ه|ة)(\s|$|[،,.:؟?])/, 1]].filter(([re]) => re.test(text)).map(x => x[1]))];
      if (offs.length === 1) { const want = cairoDate(new Date(Date.now() + offs[0] * 864e5));
        acts = acts.filter(a => { if (a.op === 'add_session' || !a.date || a.date === want) return true; (data.warnings ||= []).push(`ما لمستش حصة ${a.student_name} (${dayLbl(a.date)}) لأنها مش في اليوم اللي اتكتب — لو هي المقصودة اكتب تاريخها.`); return false; }); }
    }
    // حارس التقارير: حصة المعلم كاتب تقريرها إنها اتعملت وصقّور عايز يلغيها → تتعرض من غير ✓ ومعاها تنبيه
    const toCancel = acts.filter(a => a.op === 'set_status' && String(a.status).startsWith('cancelled') && a.session_id);
    if (toCancel.length) { try { const { data: rr } = await sb.from('session_reports').select('session_id,attended').in('session_id', toCancel.map(a => a.session_id));
      const has = new Set((rr || []).filter(x => x.attended !== false).map(x => x.session_id));
      toCancel.filter(a => has.has(a.session_id)).forEach(a => { a._unchk = true; (data.warnings ||= []).push(`${a.student_name} (${dayLbl(a.date)}): المعلم كاتب تقرير إنها اتعملت — شلت علامة ✓ من إلغاءها، علّمها بنفسك لو اتلغت فعلاً.`); }); } catch (_) {} }
    // حارس التقارير (العكس): المعلم كاتب في تقريره إن الحصة ماتعملتش وصقّور عايز يعلّمها تمت → من غير ✓ ومعاها تنبيه (درس 23/12: حصة فطوم مع مس وفاء)
    const toDone = acts.filter(a => a.op === 'set_status' && a.status === 'done' && a.session_id);
    if (toDone.length) { try { const { data: rr } = await sb.from('session_reports').select('session_id,attended').in('session_id', toDone.map(a => a.session_id));
      const no = new Set((rr || []).filter(x => x.attended === false).map(x => x.session_id));
      toDone.filter(a => no.has(a.session_id)).forEach(a => { a._unchk = true; (data.warnings ||= []).push(`${a.student_name} (${dayLbl(a.date)}): المعلم كاتب في تقريره إن الحصة دي ماتعملتش — شلت علامة ✓. اتأكد الأول، وعلّمها بنفسك لو اتعملت فعلاً.`); }); } catch (_) {} }
    // طالب مش متسجل وصقّور سأل عنه من غير اختيارات → نعرض كارت الإضافة
    if (!data.choices?.some(c => (c.options || []).some(o => /طالب(ه|ة)?\s*جديد/.test(o)))) {
      const m = (data.reply + ' ' + (data.questions || []).join(' ')).match(/مش لاقي(ه|ها)? (?:أي )?(?:طالب(?:ة|ه)?|حد) (?:باسم|اسمه|اسمها|بالاسم ده)?\s*["«]?([^\s"»؟?،,.]+)/);
      if (m && m[2] && !/ده|دي/.test(m[2])) (data.new_students ||= []).push({ name: m[2], family_hint: famHintOf(text) });
    }
    // لو كله متسجل ومفيش أي تغيير، ما نعرضش كلام Gemini اللي بيقول "هعدّل…" (بيلخبط)
    // لو السيرفر رفض/صحّح حاجة (زي تغيير معلم غلط)، كلام Gemini ممكن يكون بيقول عكسها → نكتب ملخص من الكارت نفسه
    if (data.warnings?.length && (acts.length || data.already?.length)) data.reply = acts.length ? `جهزتلك ${acts.length} ${acts.length === 1 ? 'عملية' : 'عمليات'} — راجع الكارت تحت (فيه تنبيهات ⚠️) قبل ما تنفّذ.` : 'مفيش حاجة محتاجة تتسجل — بص على التنبيهات ⚠️ تحت.';
    if (!acts.length && data.already?.length && !data.questions?.length && !data.warnings?.length) data.reply = `كل الحصص دي متسجلة بالفعل ✅ — مفيش حاجة محتاجة تتسجل أو تتعدل.`;
    if (!acts.length && !data.already?.length && /ه(سج|ضيف|عد|لغ|نقل)/.test(data.reply || '')) // "هسجلها" من غير أي عملية = مستني رد، مش هيسجل لوحده
      data.reply = (data.choices?.length || data.questions?.length || data.new_tutors?.length || data.new_students?.length) ? `${data.reply}\n⚠️ لسه ما سجّلتش حاجة — كمّل من تحت الأول.` : 'ما قدرتش أطلع حصة أسجّلها من الرسالة دي ⚠️ — اكتبها تاني بالمعلم واليوم والساعة.';
    // صقّور يفتكر اللي اتعرض في الكارت (مش الرد بس) — عشان "اتعدل ميعادها" / "خليها 3" تتفهم على الحصة اللي فوق
    try {
      const ctx = [data.reply || ''];
      if (acts.length) ctx.push('اقترحت:\n' + actsText(acts, '').trim());
      (data.already || []).forEach(x => ctx.push(`متسجلة بالفعل: ${x.student_name}${x.subject ? ' ' + x.subject : ''} مع ${x.tutor_name} يوم ${x.date} الساعة ${x.time} (${x.minutes} دقيقة)`));
      (data.warnings || []).forEach(w => ctx.push('تنبيه: ' + w));
      (data.choices || []).forEach(c => ctx.push('سألت: ' + c.question));
      const last = AI.hist[AI.hist.length - 1]; if (last && last.role === 'model') last.text = ctx.join('\n').slice(0, 2500);
    } catch (_) {}
    let html = e(data.reply || '');
    if (data.questions?.length) html += `<div style="margin-top:6px">${data.questions.map(q => `❓ ${e(q)}`).join('<br>')}</div>`;
    // اختيارات جاهزة لما صقّور يحتار — الضغطة بتتبعت كرسالة
    if (data.choices?.length) html += data.choices.map(c => `<div style="margin-top:8px"><div>❓ ${e(c.question)}</div><div class="sq-go" style="flex-wrap:wrap">${(c.options || []).map(o => act(e(o), /طالب(ه|ة)?\s*جديد/.test(o) ? () => { meSay(o); botSay(newStudentCard({ name: (o.match(/(?:🆕\s*)?(?:قصدي\s+)?(?:إن\s+|ان\s+)?([^\s—-]+(?:\s[^\s—-]+)?)\s+(?:طالب|طالبه|طالبة)/) || [])[1] || '', family_hint: famHintOf(text) }, text)); } : () => { meSay(o); aiAsk(o); }, true)).join('')}${act('✍️ حاجة تانية', () => { input && input.focus(); }, true)}</div></div>`).join('');
    // معلمة مش متسجلة → نضيفها من هنا ونكمّل تسجيل حصصها
    if (data.new_tutors?.length) html += data.new_tutors.map(t => newTutorCard(t, text)).join('');
    if (data.new_students?.length) html += data.new_students.map(x => newStudentCard(x, text)).join('');
    if (data.warnings?.length) html += `<div class="small" style="margin-top:6px;color:#b45309">${data.warnings.map(w => '⚠️ ' + e(w)).join('<br>')}</div>`;
    if (data.already?.length) html += `<div class="small" style="margin-top:8px;padding:8px;border-radius:10px;background:rgba(22,163,74,.08)"><b>✅ متسجلة بالفعل (مش هتتكرر):</b><br>${data.already.map(x => `${x.session_id ? sessLink(x.session_id) : ''}• ${e(x.student_name)}${x.subject ? ' · ' + e(x.subject) : ''} · ${e(x.tutor_name)} — ${dayLbl(x.date)} ${t12(x.time)} (${dl(x.minutes)}) <span class="sub">— سجّلها ${e(x.by)}${x.at ? ' ' + regAt(x.at) : ''}</span>${x.differs ? ' <span style="color:#b45309">⚠️ فيه اختلاف في الميعاد/المعلم/المدة عن كلامك — راجع الحصة دي</span>' : ''}${x.differs && x.session_id ? ' ' + act('✏️ عدّلها', () => { input && (input.value = `عدّل حصة ${x.student_name}${x.subject ? ' ' + x.subject : ''} مع ${String(x.tutor_name).replace(/\s*\(.*?\)/, '')} يوم ${x.date} (اللي الساعة ${x.time}) — خليها الساعة `); input && input.focus(); }, true) : ''}${x.session_id ? ' <u style="color:#2563eb">👁 شوفها</u></span>' : ''}`).join('<br>')}<div class="sub" style="margin-top:4px">دوسي على أي حصة عشان تشوفها من السيستم نفسه</div></div>`;
    // كل محادثة مع صقّور بتتسجل (مش بس اللي اتنفذ) — عشان نراجع ردوده ونحسّنه
    let logP = null;
    if (!SQ.practice) logP = sb.from('saqqour_log').insert({ input: text, reply: data.reply || '', actions: acts.length ? acts : null,
      results: { proposed: true, choices: data.choices || [], questions: data.questions || [], warnings: data.warnings || [], new_students: data.new_students || [], new_tutors: data.new_tutors || [] } }).select('id').single().then(r => r.data?.id || null, () => null);
    if (acts.length) {
      const k = 'p' + (++AI.n); AI.pending[k] = { acts, text, reply: data.reply, logP };
      html += `<div style="margin-top:8px">${acts.map((a, i) => actHtml(a, i, k)).join('')}</div>
        <div class="sq-go">${act(`✅ نفّذ (${acts.length})${SQ.practice ? ' — تدريب' : ''}`, () => aiExec(k))}${act('📋 نسخ للواتساب', () => copyIt(actsText(acts, data.reply)), true)}${act('إلغاء', () => { delete AI.pending[k]; botSay('تمام، ما عملتش حاجة 👍'); }, true)}</div>
        <div class="small sub" style="margin-top:4px">شيل علامة ✓ من أي سطر مش عايزه — أو اكتبلي التعديل وأنا أعيد.</div>`;
    }
    if (!acts.length && data.reply) html += `<div style="margin-top:4px">${cpBtn(data.reply)}</div>`;
    botSay(html, acts.length ? 'happy' : null);
  }
  const inSt = 'width:100%;box-sizing:border-box;margin-top:5px;padding:7px 10px;border-radius:9px;border:1px solid var(--border,#d1d5db);background:var(--card,#fff);color:inherit;font:inherit;font-size:13px';
  const ntNorm = x => String(x || '').replace(/^(أ|د|م)\.\s*/, '').replace(/^(مس|ميس|مستر|استاذة?|أستاذة?)\s+/, '').replace(/\s*\(.*?\)/g, '').replace(/[ًٌٍَُِّْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();
  // معلمة "جديدة" اسمها هو أول اسم لمعلمة موجودة (هبه = أ. هبة حامد) → غالباً هي نفسها
  const ntSimilar = t => { const n = ntNorm(t.name); if (!n) return [];
    return (typeof state !== 'undefined' && state.tutors || []).filter(x => { const m = ntNorm(x.name); return m === n || m.split(' ')[0] === n.split(' ')[0]; }).slice(0, 3); };
  const ntStudents = t => (t.students || []).map(nm => ({ nm, st: (typeof state !== 'undefined' && state.students || []).find(s => ntNorm(s.name) === ntNorm(nm)) }));
  function newTutorCard(t, origText) {
    const id = 'nt' + (++SQ.aid);
    const nm = /^(أ|د|م)\./.test(t.name) ? t.name : 'أ. ' + String(t.name).replace(/^(مس|ميس|مستر)\s*/, '');
    const boy = /^(مستر|م\.)/.test(String(t.name).trim());
    const sim = ntSimilar(t);
    const pick = x => () => { const b = document.getElementById(id); b && (b.innerHTML = `✅ تمام — ${e(tutLabel0(x))}`); aiAsk(`${origText}\n\n(ملحوظة: "${t.name}" اللي في الرسالة هي ${x.name}${x.subject_label ? ' (' + x.subject_label + ')' : ''} المتسجلة عندنا — مش معلمة جديدة. سجّل حصصها عليها.)`); };
    return `<div id="${id}" style="margin-top:8px;padding:9px;border-radius:10px;background:rgba(37,99,235,.07)">👩‍🏫 <b>${e(nm)}</b> ${sim.length ? 'مش لاقيها بالاسم ده بالظبط' : 'مش متسجلة عندنا'}${t.students?.length ? ` — حصص <b>${e(t.students.join('، '))}</b> معاها مستنية` : ''}
      ${sim.length ? `<div style="margin-top:4px">تقصد${sim.length > 1 ? ' واحدة من دول' : ''}؟</div><div class="sq-go" style="flex-wrap:wrap">${sim.map(x => act(`✅ ${e(tutLabel0(x))}`, pick(x))).join('')}</div>` : ''}
      <div class="sq-go" style="flex-wrap:wrap">${act('➕ ضيفها معلمة جديدة', () => ntForm(id, nm, t.subject || '', boy, origText, t), !!sim.length)}${sim.length ? '' : act('لا، دي معلمة موجودة', () => { input && (input.value = `مس ${String(t.name).replace(/^(مس|ميس|مستر)\s*/, '')} قصدي بيها مس `); input && input.focus(); }, true)}</div></div>`;
  }
  const tutLabel0 = x => x.name + (x.subject_label ? ` · ${x.subject_label}` : '');
  const famHintOf = t => (String(t || '').match(/(?:أسرة|اسرة|عيلة)?\s*((?:أم|ام|أبو|ابو)\s+[^\s،,.]+)/) || [])[1] || null;
  // 🎒 طالب مش متسجل: "قصدي فلان؟" (اسم قريب) أو نضيفه في أسرته وبعدين نكمّل تسجيل الحصة
  function newStudentCard(x, origText) {
    const id = 'ns' + (++SQ.aid), n0 = s => N(String(s || '').replace(/\s*\(.*?\)/g, ' ')).replace(/\s+/g, ' ').trim();
    const nm = n0(x.name), lev = (a, b) => { const d = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return d[b.length]; };
    const S = typeof state !== 'undefined' ? state : {}, famName = st => (S.families || []).find(f => f.id === st.family_id)?.name || '';
    const sim = (S.students || []).filter(st => { const a = n0(st.name).split(' ')[0]; return a.length > 2 && nm.length > 2 && (a.startsWith(nm) || nm.startsWith(a) || lev(a, nm) <= (nm.length > 4 ? 2 : 1)); }).slice(0, 3);
    const hint = n0(x.family_hint || '').replace(/^(اسره|عائله|عيله)\s+/, '');
    const fams = hint ? (S.families || []).filter(f => { const fn = n0(f.name).replace(/^(اسره|عائله)\s+/, ''); return fn.includes(hint) || hint.includes(fn) || hint.split(' ').filter(w => w.length > 2 && !/^(ام|ابو)$/.test(w)).some(w => fn.includes(w)); }).slice(0, 3) : [];
    const pre = (fid) => () => go(() => { if (fid) openStudentForm(fid); else openFamilyForm(null, { name: x.family_hint ? 'أسرة ' + String(x.family_hint).replace(/^أسرة\s*/, '') : '' });
      setTimeout(() => { const f = document.getElementById(fid ? 'f_name' : 'f_st_name'); if (f && !f.value) f.value = x.name; const g = document.getElementById(fid ? 'f_grade_level' : 'f_st_grade'); if (g && x.grade && !g.value) g.value = x.grade; }, 120); });
    const pick = st => () => { const b = document.getElementById(id); b && (b.innerHTML = `✅ تمام — ${e(st.name)} (${e(famName(st))})`); aiAsk(`${origText}\n\n(ملحوظة: "${x.name}" اللي في الرسالة هو/هي ${st.name} من ${famName(st)} المتسجل عندنا — سجّل الحصة عليه.)`); };
    return `<div id="${id}" style="margin-top:8px;padding:9px;border-radius:10px;background:rgba(16,185,129,.08)">🎒 <b>${e(x.name)}</b> مش متسجل${x.grade ? ' — ' + e(x.grade) : ''}${x.subject ? ' · ' + e(x.subject) : ''}${x.tutor_name ? ' مع ' + e(x.tutor_name) : ''}${x.trial ? ' (تجريبية)' : ''}
      ${sim.length ? `<div style="margin-top:4px">تقصد${sim.length > 1 ? ' واحد من دول' : ''}؟</div><div class="sq-go" style="flex-wrap:wrap">${sim.map(st => act(`✅ ${e(st.name)} · ${e(famName(st))}`, pick(st))).join('')}</div>` : ''}
      <div class="sq-go" style="flex-wrap:wrap">${fams.map(f => act(`➕ ضيفه في ${e(f.name)}`, pre(f.id), !!sim.length)).join('')}${act('👨‍👩‍👧 أسرة جديدة', pre(null), true)}${!fams.length ? act('🔎 أسرة موجودة', () => go(() => { switchTab('families'); }), true) : ''}</div>
      <div class="sq-go">${act('🔁 ضفته — كمّل تسجيل الحصة', () => aiAsk(origText), true)}</div></div>`;
  }
  function ntForm(id, nm, subj, boy, origText, t) {
    const box = document.getElementById(id); if (!box) return;
    const sts = ntStudents(t || {});
    // كل طالب ممكن يكون بسعر مختلف مع نفس المعلمة (معروف 120 / رزان 110) → خانة لكل طالب
    const rateHtml = sts.length > 1
      ? `<div class="small" style="margin-top:6px">سعر الساعة للمعلمة بالجنيه — لكل طالب لوحده (سيبه فاضي لو لسه مش معروف):</div>${sts.map((x, i) => `<input style="${inSt}" data-f="rate_${i}" type="number" inputmode="numeric" placeholder="${e(x.nm)} — سعر الساعة">`).join('')}`
      : `<input style="${inSt}" data-f="rate" type="number" inputmode="numeric" placeholder="سعر الساعة بالجنيه — سيبيه فاضي لو لسه مش معروف">`;
    box.innerHTML = `<b>➕ معلمة جديدة</b>
      <input style="${inSt}" data-f="name" value="${e(nm)}" placeholder="الاسم (أ. …)">
      <input style="${inSt}" data-f="subject" value="${e(subj)}" placeholder="المادة">
      <select style="${inSt}" data-f="gender"><option value="f" ${boy ? '' : 'selected'}>👩 مس</option><option value="m" ${boy ? 'selected' : ''}>👨 مستر</option></select>
      ${rateHtml}
      <input style="${inSt}" data-f="phone" inputmode="tel" placeholder="رقمها (اختياري)">
      <input style="${inSt}" data-f="group" placeholder="لينك جروب الواتساب (اختياري)">
      <input style="${inSt}" data-f="link" placeholder="لينك زوم/ميت ثابت (اختياري)">
      <div class="sq-go">${act('💾 حفظ وكمّل تسجيل حصصها', () => ntSave(id, origText, sts))}</div>`;
  }
  async function ntSave(id, origText, sts = []) {
    const box = document.getElementById(id); if (!box) return;
    const v = f => (box.querySelector(`[data-f="${f}"]`)?.value || '').trim();
    let name = v('name').replace(/\s*\([^)]*\)\s*/g, ' ').trim(); if (!name) return botSay('اكتب اسم المعلمة الأول 🙏');
    if (SQ.practice) { box.innerHTML = '🎓 في وضع التدريب مش بنضيف معلمين بجد — بس كده بالظبط الخطوات لما تيجي معلمة جديدة ✓'; return; }
    if (!/^(أ|د|م)\./.test(name)) name = 'أ. ' + name.replace(/^(مس|ميس|مستر)\s*/, '');
    const per = sts.length > 1 ? sts.map((x, i) => ({ ...x, rate: Number(v('rate_' + i)) || null })) : [];
    const rate = per.length ? (per.find(x => x.rate)?.rate || null) : (Number(v('rate')) || null);
    const subject = v('subject') || null;
    const row = { name, subject_label: subject, gender: v('gender') || 'f', default_rate_egp: rate, phone: (v('phone') || '').replace(/[^\d+]/g, '') || null,
      whatsapp_group: v('group') ? v('group').replace(/\?.*$/, '') : null, meeting_link: v('link') || null,
      notes: `اتضافت من صقّور ${new Date().toLocaleDateString('ar-EG')}${rate ? '' : ' — السعر لسه ما اتحددش'}` };
    const { data: nt, error } = await sb.from('tutors').insert(row).select().single();
    if (error) return botSay('معلش 😅 ما قدرتش أضيفها: ' + e(error.message));
    if (typeof state !== 'undefined' && Array.isArray(state.tutors)) state.tutors.push(nt);
    // سعر كل طالب مع المعلمة دي يتحفظ في خطته عشان صقّور ياخده لوحده بعد كده
    const plans = per.filter(x => x.st && x.rate).map(x => ({ student_id: x.st.id, tutor_id: nt.id, subject: subject || 'عام', tutor_rate_egp: x.rate }));
    if (plans.length) { const { error: pe } = await sb.from('student_subjects').insert(plans); if (pe) console.warn('plans', pe); }
    // الكارت القديم اللي فوق اتعمل قبل المعلمة ما تتضاف → نقفله عشان ما يتنفذش بالغلط
    const bub = box.closest('.sq-msg'); if (bub) { bub.querySelectorAll('input[data-ai]').forEach(x => { delete AI.pending[x.dataset.ai]; x.disabled = true; }); bub.querySelectorAll('.sq-go').forEach(g => { if (/نفّذ/.test(g.textContent)) g.innerHTML = '<span class="small sub">↓ الكارت الجديد تحت هو اللي هيتنفذ</span>'; }); }
    const rateTxt = per.length ? per.filter(x => x.rate).map(x => `${x.nm} ${x.rate} ج/ساعة`).join('، ') : (rate ? `${rate} ج/ساعة` : '');
    box.innerHTML = `✅ ضفت <b>${e(name)}</b>${rateTxt ? ` — ${e(rateTxt)}` : ' (السعر لسه — حصصها هتتسجل بـ 0 لحد ما يتحدد)'}`;
    aiAsk(`${origText}\n\n(ملحوظة: ${name}${subject ? ' (' + subject + ')' : ''} اتضافت دلوقتي كمعلمة جديدة — سجّل حصصها${rateTxt ? '؛ سعر المعلمة: ' + rateTxt + ' (حطه في tutor_rate_egp لكل طالب)' : ''}؛ والحصص التانية لو متسجلة سيبها)`);
  }
  async function aiExec(k) {
    const P = AI.pending[k]; if (!P) return; delete AI.pending[k];
    const sel = [...document.querySelectorAll(`input[data-ai="${k}"]`)].filter(x => x.checked).map(x => { const a = P.acts[+x.dataset.i]; if (a._unchk) a._force = true; return a; }); // علّمها بنفسه رغم التنبيه = مقصودة
    document.querySelectorAll(`input[data-ai="${k}"]`).forEach(x => x.disabled = true);
    if (!sel.length) { botSay('ما اخترتش حاجة، فما عملتش حاجة 👍'); return; }
    if (SQ.practice) { // وضع التدريب: ولا حاجة بتتكتب في قاعدة البيانات
      const nAdd = sel.filter(a => a.op === 'add_session').length, nSt = sel.filter(a => a.op === 'set_status').length, nUp = sel.filter(a => a.op === 'update_session').length;
      botSay(`🎓 <b>تدريب — ما اتسجلش حاجة بجد.</b><br>لو ده كان بجد، كان اتنفذ: ${[nAdd && nAdd + ' إضافة', nSt && nSt + ' تغيير حالة (تمت/اتلغت)', nUp && nUp + ' تعديل ميعاد/مدة/معلم'].filter(Boolean).join('، ')} ✓<br><span class="small sub">برافو 👏 كده عرفتي تراجعي الكارت وتنفّذيه. جرّبي مهمة تانية من تحت، أو دوسي 🎓 فوق عشان تخرجي من التدريب.</span>`, 'happy');
      practiceMissions(); return;
    }
    const uid = (typeof currentSupervisor !== 'undefined' && currentSupervisor) ? currentSupervisor.id : null;
    const results = []; let ok = 0;
    for (const a of sel) {
      try {
        if (a.op === 'add_session') {
          // حماية من التكرار: لو حد سجّل نفس الحصة بعد ما الكارت ده طلع (أو الكارت اتضغط مرتين)
          const t0 = new Date(a.scheduled_at).getTime();
          const { data: ex } = await sb.from('sessions').select('id,status,scheduled_at,tutor_id,subject').eq('student_id', a.student_id)
            .gte('scheduled_at', new Date(t0 - 30 * 60e3).toISOString()).lte('scheduled_at', new Date(t0 + 30 * 60e3).toISOString()); // نفس الحصة = نفس المعلم/المادة في حدود نص ساعة (مايد 10 و11 حصتين)
          // مكررة بس لو نفس المعلم أو نفس المادة — رسمية رياضيات 5 وعلوم 6 حصتين مختلفتين
          const sn = x => String(x || '').replace(/\s/g, '');
          if ((ex || []).some(x => !String(x.status).startsWith('cancelled') && (x.tutor_id === a.tutor_id || sn(x.subject) === sn(a.subject)))) { results.push({ op: a.op, ok: false, dup: true, who: a.student_name, err: 'متسجلة بالفعل — ما اتكررتش' }); continue; }
          const row = { student_id: a.student_id, tutor_id: a.tutor_id, scheduled_at: a.scheduled_at, duration_minutes: a.duration_minutes, actual_minutes: a.actual_minutes, status: a.status,
            subject: a.subject, kind: a.kind, family_block: !!a.family_block, student_price: a.student_price, student_currency: a.student_currency, tutor_cost_egp: a.tutor_cost_egp, rate_tentative: !!a.rate_tentative,
            notes: '🦅 صقّور' + (a.note ? ': ' + a.note : ''), created_by: uid };
          // جروب؟ لو آخر حصة للطالب ده مع نفس المعلم كانت جروب → نسجّل الحصة لكل أعضاء الجروب (كل واحد بسعره، والمعلم بسعر الجروب)
          const { data: lg } = await sb.from('sessions').select('group_key,group_name,group_rate_egp').eq('student_id', a.student_id).eq('tutor_id', a.tutor_id)
            .not('group_key', 'is', null).neq('status', 'cancelled_by_academy').order('scheduled_at', { ascending: false }).limit(1);
          if (lg && lg[0] && lg[0].group_rate_egp != null) {
            const { data: mem } = await sb.from('sessions').select('student_id,student_price,student_currency').eq('group_key', lg[0].group_key);
            const byStu = new Map(); (mem || []).forEach(m => byStu.set(m.student_id, m)); if (!byStu.has(a.student_id)) byStu.set(a.student_id, { student_id: a.student_id, student_price: a.student_price, student_currency: a.student_currency });
            const gk = (crypto.randomUUID ? crypto.randomUUID() : ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)));
            const n = byStu.size, rate = Number(lg[0].group_rate_egp);
            const rows = [...byStu.values()].map(m => ({ ...row, student_id: m.student_id, student_price: m.student_price, student_currency: m.student_currency || row.student_currency,
              family_block: false, group_key: gk, group_name: lg[0].group_name, group_rate_egp: rate, tutor_cost_egp: Math.round(rate / n * 100) / 100,
              notes: row.notes + ` (${lg[0].group_name || 'جروب'})` }));
            const { data: ins, error } = await sb.from('sessions').insert(rows).select('id'); if (error) throw error;
            (ins || []).forEach(x => results.push({ op: a.op, id: x.id, ok: true })); ok += (ins || []).length - 1;
          } else {
            const { data, error } = await sb.from('sessions').insert(row).select('id').single(); if (error) throw error;
            results.push({ op: a.op, id: data.id, ok: true });
          }
        } else if (a.op === 'set_status') {
          const patch = { status: a.status };
          if (a.status === 'done') patch.actual_minutes = a.actual_minutes;
          if (a.status.startsWith('cancelled')) Object.assign(patch, { cancel_reason: a.cancel_reason, cancel_note: a.note || null, cancelled_at: new Date().toISOString(), cancelled_by_user: uid, actual_minutes: null });
          const { error } = await sb.from('sessions').update(patch).eq('id', a.session_id); if (error) throw error;
          results.push({ op: a.op, id: a.session_id, ok: true, old: a.old });
        } else if (a.op === 'update_session') {
          const { error } = await sb.from('sessions').update(a.patch).eq('id', a.session_id); if (error) throw error;
          results.push({ op: a.op, id: a.session_id, ok: true, old: a.old });
        } else if (a.op === 'family_payment' || a.op === 'family_discount') {
          const disc = a.op === 'family_discount', since = new Date(Date.now() - 4 * 864e5).toISOString();
          // حماية من التكرار: نفس الأسرة ونفس المبلغ آخر 4 أيام (محادثة تانية سجّلتها؟)
          const { data: ex } = await sb.from('family_transactions').select('id').eq('family_id', a.family_id).eq('type', disc ? 'discount' : 'payment').eq('amount', a.amount).gte('created_at', since);
          if ((ex || []).length && !a._force) { results.push({ op: a.op, ok: false, dup: true, who: a.family_name, err: 'متسجلة بالفعل في آخر 4 أيام — ما اتكررتش' }); continue; }
          const at = a.paid_date ? new Date(`${a.paid_date}T${a.paid_date === cairoDate(new Date()) ? new Date().toTimeString().slice(0, 8) : '12:00:00'}`).toISOString() : new Date().toISOString();
          const cashTxt = a.recv_how === 'cash_egp' ? 'استلام كاش بالجنيه' : a.recv_how === 'cash_usd' ? 'استلام كاش بالدولار' : '';
          const row = { family_id: a.family_id, type: disc ? 'discount' : 'payment', amount: a.amount, currency: a.currency, method: disc ? 'خصم' : (a.method || null), received_egp: disc ? null : a.received_egp,
            market_rate: !disc && a.received_egp && a.amount ? Math.round(a.received_egp / a.amount * 10000) / 10000 : null, note: ['🦅 صقّور', a.note, cashTxt].filter(Boolean).join(' — '), created_at: at };
          const { data: tx, error } = await sb.from('family_transactions').insert(row).select('id').single(); if (error) throw error;
          const ids = [tx.id];
          // كسر الإجمالي (أقل من 1) بيتسجل خصم لوحده — على إجمالي المستحق مرة واحدة
          if (!disc && typeof fracOf === 'function') { const fr = fracOf(a.due_before);
            if (fr.frac && Math.abs(a.amount - fr.whole) < 0.005) { const { data: d2 } = await sb.from('family_transactions').insert({ family_id: a.family_id, type: 'discount', amount: fr.frac, currency: a.currency, method: 'خصم', note: `خصم الكسر من إجمالي المستحق (${a.due_before} → ${fr.whole})`, created_at: at }).select('id').single(); if (d2) ids.push(d2.id); } }
          let flagged = false;
          if (!disc && a.recv_how === 'cash_egp') { const { error: fe } = await sb.from('families').update({ no_cash_pickup: true }).eq('id', a.family_id); flagged = !fe; }
          results.push({ op: a.op, ok: true, tx_ids: ids, fam_flag: flagged ? a.family_id : null });
        } else if (a.op === 'tutor_payout') {
          const since = new Date(Date.now() - 4 * 864e5).toISOString();
          const { data: ex } = await sb.from('tutor_payouts').select('id,total_egp').eq('tutor_id', a.tutor_id).eq('paid', true).gte('created_at', since);
          if ((ex || []).some(x => Math.abs(Number(x.total_egp) - a.amount) < 5.01) && !a._force) { results.push({ op: a.op, ok: false, dup: true, who: a.tutor_name, err: 'متسجل بالفعل في آخر 4 أيام — ما اتكررش' }); continue; }
          // نفس منطق شاشة الصرف: التقريب لأعلى (أقل من 5) هدية — الصرفة بالمستحق بالظبط والفرق مصروف لوحده، والصرفة بتفتكر الحصص اللي قفلتها
          const due = Math.round(a.due_before * 100) / 100, tip = Math.round((a.amount - due) * 100) / 100, isTip = due > 0 && tip > 0.004 && tip < 5;
          const total = isTip ? due : a.amount;
          let sids = null, p0 = null, p1 = null;
          try { const { unpaid } = await tutorUnpaid(a.tutor_id); let left = total + 0.01; sids = [];
            for (const x of unpaid) { if (x.partial || x.amt > left) break; left -= x.amt; sids.push(...occIds(x.o)); const d = cairoDate(new Date(x.o.scheduled_at)); p0 = p0 || d; p1 = d; } if (!sids.length) sids = null; } catch (_) {}
          const at = a.paid_date && a.paid_date !== cairoDate(new Date()) ? new Date(`${a.paid_date}T12:00:00`).toISOString() : new Date().toISOString();
          const { data: po, error } = await sb.from('tutor_payouts').insert({ tutor_id: a.tutor_id, total_egp: total, method: a.method || null, paid: true, paid_at: at, session_ids: sids, period_start: p0, period_end: p1,
            note: ['🦅 صقّور', a.dest ? 'على ' + a.dest : '', a.note, isTip ? `اتحوّل ${a.amount} ج (${tip} تقريب هدية)` : ''].filter(Boolean).join(' — ') }).select('id').single(); if (error) throw error;
          const exIds = []; const pm = at.slice(0, 7) + '-01';
          if (isTip) { const { data: x1 } = await sb.from('expenses').insert({ category: 'rounding', payee: a.tutor_name, amount_egp: tip, method: a.method, paid_at: at, period_month: pm, note: 'تقريب التحويل لأعلى — هدية' }).select('id').single(); if (x1) exIds.push(x1.id); }
          if (a.fee_egp) { const { data: x2 } = await sb.from('expenses').insert({ category: 'fees', payee: a.tutor_name, amount_egp: a.fee_egp, method: a.method, paid_at: at, period_month: pm, note: `رسوم تحويل — ${a.amount} ج` }).select('id').single(); if (x2) exIds.push(x2.id); }
          results.push({ op: a.op, ok: true, po_id: po.id, ex_ids: exIds });
        } else if (a.op === 'expense') {
          const at = a.paid_date && a.paid_date !== cairoDate(new Date()) ? new Date(`${a.paid_date}T12:00:00`).toISOString() : new Date().toISOString();
          const { data: x, error } = await sb.from('expenses').insert({ category: a.category, payee: a.payee, amount_egp: a.amount, paid_at: at, period_month: a.period_month, note: ['🦅 صقّور', a.note].filter(Boolean).join(' — ') }).select('id').single(); if (error) throw error;
          results.push({ op: a.op, ok: true, ex_ids: [x.id] });
        } else if (a.op === 'tutor_contact') {
          const patch = { ...(a.patch || {}) };
          if (a.pay_add) { const cur = Array.isArray(a.old?.pay_methods) ? a.old.pay_methods : [];
            if (!cur.some(m => m.t === a.pay_add.t && String(m.v) === String(a.pay_add.v))) patch.pay_methods = [...cur.map(m => ({ ...m, pref: false })), { ...a.pay_add, pref: true }]; }
          if (!Object.keys(patch).length) { results.push({ op: a.op, ok: false, who: a.tutor_name, err: 'البيانات دي متسجلة بالفعل' }); continue; }
          const { error } = await sb.from('tutors').update(patch).eq('id', a.tutor_id); if (error) throw error;
          results.push({ op: a.op, ok: true, id: a.tutor_id, old: a.old, keys: Object.keys(patch) });
        } else if (a.op === 'family_contact') {
          const f0 = (state.families || []).find(f => f.id === a.family_id) || {};
          const old = Object.fromEntries(Object.keys(a.patch).map(k => [k, f0[k] ?? null]));
          const { error } = await sb.from('families').update(a.patch).eq('id', a.family_id); if (error) throw error;
          results.push({ op: a.op, ok: true, id: a.family_id, old });
        }
        ok++;
      } catch (err) { results.push({ op: a.op, ok: false, err: String(err?.message || err).slice(0, 200), who: a.student_name }); }
    }
    let logId = null;
    try { logId = P.logP ? await P.logP : null;
      if (logId) await sb.from('saqqour_log').update({ actions: sel, results, executed_at: new Date().toISOString() }).eq('id', logId);
      else { const { data } = await sb.from('saqqour_log').insert({ input: P.text, reply: P.reply, actions: sel, results, executed_at: new Date().toISOString() }).select('id').single(); logId = data?.id; } } catch (_) {}
    try { if (typeof refreshAll === 'function') await refreshAll(); } catch (_) {}
    const bad = results.filter(r => !r.ok);
    botSay(`${ok ? `اتنفّذ ${ok} ${ok === 1 ? 'حاجة' : 'حاجات'} ✓` : ''}${bad.length ? `<div class="small" style="color:#b91c1c">${bad.map(b => `ما اتنفّذش (${e(b.who || '')}): ${e(b.err)}`).join('<br>')}</div>` : ''}
      ${ok && logId ? `<div class="sq-go">${act('↩️ تراجع', () => aiUndo(logId, results))}</div>` : ''}`, ok ? 'happy' : null);
  }
  async function aiUndo(logId, results) {
    let n = 0;
    for (const r of results.filter(x => x.ok).reverse()) {
      try {
        if (r.op === 'add_session') await sb.from('sessions').update({ status: 'cancelled_by_academy', cancel_reason: 'اتسجلت بالغلط', cancel_note: 'تراجع من صقّور', actual_minutes: null }).eq('id', r.id);
        else if (r.op === 'family_payment' || r.op === 'family_discount') { await sb.from('family_transactions').delete().in('id', r.tx_ids || []); if (r.fam_flag) await sb.from('families').update({ no_cash_pickup: false }).eq('id', r.fam_flag); }
        else if (r.op === 'tutor_payout') { await sb.from('tutor_payouts').delete().eq('id', r.po_id); if ((r.ex_ids || []).length) await sb.from('expenses').delete().in('id', r.ex_ids); }
        else if (r.op === 'expense') await sb.from('expenses').delete().in('id', r.ex_ids || []);
        else if (r.op === 'tutor_contact') await sb.from('tutors').update(Object.fromEntries((r.keys || []).map(k => [k, r.old?.[k] ?? null]))).eq('id', r.id);
        else if (r.op === 'family_contact') await sb.from('families').update(r.old || {}).eq('id', r.id);
        else if (r.old) {
          const back = { status: r.old.status, scheduled_at: r.old.scheduled_at, duration_minutes: r.old.duration_minutes, actual_minutes: r.old.actual_minutes, tutor_id: r.old.tutor_id, subject: r.old.subject };
          if (!String(r.old.status).startsWith('cancelled')) Object.assign(back, { cancel_reason: null, cancel_note: null, cancelled_at: null });
          await sb.from('sessions').update(back).eq('id', r.id);
        }
        n++;
      } catch (_) {}
    }
    try { await sb.from('saqqour_log').update({ undone_at: new Date().toISOString() }).eq('id', logId); } catch (_) {}
    try { if (typeof refreshAll === 'function') await refreshAll(); } catch (_) {}
    botSay(`رجّعت ${n} ${n === 1 ? 'حاجة' : 'حاجات'} زي ما كانت ↩️`);
  }

  /* ---------------- الفويس: المشرفة تتكلم بدل ما تكتب → Gemini يكتب الكلام → صقّور يكمّل عادي ---------------- */
  // بنسجّل WAV (16kHz مونو) بنفسنا بدل MediaRecorder عشان Gemini يقبله من أي موبايل (آيفون بيسجّل mp4 مش مدعوم)
  const VOICE = { on: false, ctx: null, src: null, proc: null, stream: null, bufs: [], rate: 48000, t0: 0, timer: null };
  async function voiceToggle(btn) {
    if (VOICE.on) { voiceStop(btn); return; }
    VOICE.prevSess = null; // u199: أصوات الألعاب بتخلي جلسة الصوت في الآيفون 'playback' فبيرفض المايك (InvalidStateError) — نحوّلها لتسجيل وبعدين نرجّعها
    try { if (navigator.audioSession && navigator.audioSession.type !== 'play-and-record') { VOICE.prevSess = navigator.audioSession.type; navigator.audioSession.type = 'play-and-record'; } } catch (_) {}
    try { // u198: لو الإعدادات المتقدمة اترفضت (InvalidStateError على آيفون iOS 26) نجرّب بالإعداد البسيط
      try { VOICE.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
      catch (e1) { if (e1 && (e1.name === 'NotAllowedError' || e1.name === 'NotFoundError')) throw e1; await new Promise(r => setTimeout(r, 300)); VOICE.stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } }
    catch (err) { // u197: رسالة حسب الجهاز والسبب بدل رسالة عامة
      const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      const pwa = window.matchMedia && matchMedia('(display-mode: standalone)').matches || navigator.standalone;
      const nm = err && err.name || '';
      const how = ios
        ? (pwa ? '📱 على الآيفون (التطبيق من الشاشة الرئيسية):<br>1) افتح <b>الإعدادات ← Safari ← الميكروفون</b> وخليها <b>اسأل</b> أو <b>السماح</b>.<br>2) اقفل التطبيق خالص (اسحبه من الخلفية) وافتحه تاني ودوس 🎙️ ووافق.<br>لو لسه مش شغال: افتح الموقع من Safari نفسه، ودوس <b>aA</b> جنب العنوان ← <b>إعدادات موقع الويب</b> ← <b>الميكروفون: السماح</b>.'
               : '📱 على الآيفون: دوس علامة <b>☰</b> (أو <b>aA</b>) اللي جنب عنوان الموقع تحت ← <b>إعدادات موقع الويب</b> ← <b>الميكروفون</b> ← <b>السماح</b>، وبعدين دوس 🎙️ تاني.<br>ولو مش لاقيها: <b>الإعدادات ← Safari ← الميكروفون</b> ← <b>اسأل</b>.')
        : 'دوس على علامة 🔒 جنب عنوان الموقع ← <b>الميكروفون</b> ← <b>السماح</b>، وبعدين جرّب تاني.';
      botSay(nm === 'NotFoundError' ? 'مش لاقي ميكروفون في الجهاز ده 🎙️' : nm === 'NotReadableError' ? 'الميكروفون مشغول في تطبيق تاني (مكالمة أو تسجيل) — اقفله وجرّب تاني 🎙️' : `المتصفح رافض يدّيني الميكروفون 🎙️<br>${how}<div class="small sub" style="margin-top:4px">(${e(nm || 'error')})</div>`);
      voiceSessBack(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    VOICE.ctx = new AC(); VOICE.rate = VOICE.ctx.sampleRate; VOICE.bufs = [];
    try { await VOICE.ctx.resume(); } catch (_) {}
    VOICE.src = VOICE.ctx.createMediaStreamSource(VOICE.stream);
    VOICE.proc = VOICE.ctx.createScriptProcessor(4096, 1, 1);
    VOICE.proc.onaudioprocess = ev => { if (VOICE.on) VOICE.bufs.push(new Float32Array(ev.inputBuffer.getChannelData(0))); };
    VOICE.src.connect(VOICE.proc); VOICE.proc.connect(VOICE.ctx.destination);
    VOICE.on = true; VOICE.t0 = Date.now(); btn.classList.add('rec');
    const tick = () => { const s = Math.floor((Date.now() - VOICE.t0) / 1000); btn.textContent = `⏹ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (s >= 300) voiceStop(btn); };
    tick(); VOICE.timer = setInterval(tick, 500);
    if (navigator.vibrate) navigator.vibrate(30);
  }
  function voiceSessBack() { try { if (VOICE.prevSess && navigator.audioSession) navigator.audioSession.type = VOICE.prevSess; } catch (_) {} VOICE.prevSess = null; }
  function voiceStop(btn) {
    VOICE.on = false;
    try { VOICE.proc.disconnect(); VOICE.src.disconnect(); } catch (_) {}
    try { VOICE.stream.getTracks().forEach(t => t.stop()); } catch (_) {}
    try { VOICE.ctx.close(); } catch (_) {}
    voiceSessBack();
    voiceDone(btn);
  }
  function wavB64() { // دمج + تحويل لـ 16kHz + WAV 16-bit
    const len = VOICE.bufs.reduce((a, b) => a + b.length, 0); const all = new Float32Array(len); let o = 0; VOICE.bufs.forEach(b => { all.set(b, o); o += b.length; });
    const ratio = VOICE.rate / 16000, n = Math.floor(len / ratio), pcm = new Int16Array(n);
    for (let i = 0; i < n; i++) { const st = Math.floor(i * ratio), en = Math.min(len, Math.floor((i + 1) * ratio)); let sum = 0, c = 0; for (let j = st; j < en; j++) { sum += all[j]; c++; } const v = Math.max(-1, Math.min(1, c ? sum / c : 0)); pcm[i] = v < 0 ? v * 0x8000 : v * 0x7fff; }
    const buf = new ArrayBuffer(44 + pcm.length * 2), dv = new DataView(buf); const w = (p, str) => { for (let i = 0; i < str.length; i++) dv.setUint8(p + i, str.charCodeAt(i)); };
    w(0, 'RIFF'); dv.setUint32(4, 36 + pcm.length * 2, true); w(8, 'WAVE'); w(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
    dv.setUint32(24, 16000, true); dv.setUint32(28, 32000, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); w(36, 'data'); dv.setUint32(40, pcm.length * 2, true);
    new Uint8Array(buf, 44).set(new Uint8Array(pcm.buffer));
    const bytes = new Uint8Array(buf); let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return { b64: btoa(bin), secs: n / 16000 };
  }
  async function voiceDone(btn) {
    clearInterval(VOICE.timer); btn.classList.remove('rec'); btn.textContent = '🎙️';
    const wav = wavB64(); VOICE.bufs = [];
    if (wav.secs < 0.8) { botSay('الفويس كان قصير قوي 😅 اضغط 🎙️ واتكلم، واضغط تاني لما تخلص.'); return; }
    const row = document.createElement('div'); row.className = 'sq-row';
    row.innerHTML = `<div class="sq-mini">${mascot(26)}</div><div class="sq-msg sq-bot sq-typing"><i></i><i></i><i></i></div>`;
    body.appendChild(row); scroll();
    let data, error;
    try {
      ({ data, error } = await sb.functions.invoke('saqqour-voice', { body: { audio: wav.b64, mime: 'audio/wav' } }));
    } catch (err) { error = err; }
    row.remove();
    if (error || !data || data.error || !data.text) {
      let msg = data?.error || error?.message || 'ما قدرتش أسمع الفويس';
      try { const j = await error?.context?.json?.(); if (j?.error) msg = j.error; } catch (_) {}
      botSay(`معلش 😅 ${e(msg)} — جرّب تاني أو اكتبها.`); return;
    }
    ask('🎙️ ' + data.text);
  }

  async function ask(text) {
    meSay(text);
    if (mode() === 'sup' && /^\s*(وضع ال)?(تدريب|اتدرب|عايز(ة)? اتدرب|عاوز(ة)? اتدرب)\s*[؟?!.]*\s*$/.test(text)) { togglePractice(true); return; }
    const voice = /^🎙️ /.test(text); if (voice) text = text.replace(/^🎙️ /, '');
    const q = N(text).replace(/[؟?!.,،]/g, ' ').replace(/\s+/g, ' ').trim();
    const talk = TALK.find(t => t.k.some(k => (' ' + q + ' ').includes(' ' + N(k))));
    const ranked = kb().map(it => ({ it, s: scoreEntry(q, it) })).sort((a, b) => b.s - a.s);
    if (voice || aiWanted(text, ranked, talk)) { await aiAsk(text); return; }
    const ents = findEntities(q);
    if (talk && (!ranked[0] || ranked[0].s < 2.5)) { await typing(500); botSay(talk.r[Math.floor(Math.random() * talk.r.length)], 'happy'); return; }
    if (ranked[0] && ranked[0].s >= 2) { await runIntent(ranked[0].it, ents); return; }
    if (ents.length) {
      await typing(600);
      botSay(`لقيت ${ents.length === 1 ? 'ده' : 'دول'} 👇${ents.map(x => `<div style="margin-top:8px">${entityHtml(x)}</div>`).join('')}`, 'happy'); return;
    }
    await typing(650);
    const sug = ranked.filter(r => r.s > 0).slice(0, 3).map(r => r.it);
    const fallback = sug.length ? sug : kb().slice(0, 4);
    botSay(`مش متأكد فهمتك 🤔 تقصد حاجة من دول؟<div class="sq-list">${fallback.map(it => act(e(it.t), () => { meSay(it.t); runIntent(it); })).join('')}</div>
      <div class="small sub" style="margin-top:6px">جرّب تكتب بكلمات بسيطة زي: "إلغاء حصة" أو "فاتورة أبو معروف".</div>`);
  }

  /* ---------------- 🎓 وضع التدريب ----------------
     صقّور بيقرا الداتا الحقيقية ويطلّع الكارت عادي، بس "نفّذ" ما بيكتبش حاجة.
     المهام بتتبني من أسامي طلاب ومعلمات حقيقيين عشان التدريب يبقى زي الشغل بالظبط. */
  function practicePairs() {
    const P = (typeof state !== 'undefined' && state.actPairs || []).filter(x => x.student_id && x.tutor_id);
    const seen = new Set(), out = [];
    for (const x of P) { const k = x.student_id + x.tutor_id; if (seen.has(k)) continue; seen.add(k);
      const st = (state.students || []).find(y => y.id === x.student_id), tu = (state.tutors || []).find(y => y.id === x.tutor_id);
      if (st && tu) out.push({ st: st.name, tu: (typeof tutTitle === 'function' ? tutTitle(tu) : tu.name), subj: x.subject || tu.subject_label || '' }); }
    return out.sort(() => Math.random() - .5);
  }
  function practiceMissions() {
    const p = practicePairs(); if (p.length < 3) { botSay('محتاج حصص في التطبيق الأول عشان أعمل مهام تدريب 🙏'); return; }
    const [a, b, c, d] = [p[0], p[1], p[2], p[3] || p[0]];
    const M = [
      ['📅 سجّلي جدول بكرة', `جدول بكرة\n${a.st} ${a.subj} مع ${a.tu} الساعة 4\n${b.st} ${b.subj} مع ${b.tu} الساعة 5`],
      ['❌ إلغاء حصة', `${c.st} مش هتدخل ${c.subj} النهارده عشان تعبانة`],
      ['✅ تقرير آخر اليوم', `تقرير النهارده: كله تمام ما عدا ${a.st} اتلغت من المعلمة`],
      ['📝 الزقي تقرير معلمة', `🌟 تقرير الحصة اليومية 🌟\n👤 الطالب: ${d.st}\n📚 المادة: ${d.subj}\n🔢 رقم الحصة: 2\n📅 التاريخ (يوم/شهر): ${new Date().getDate()}/${new Date().getMonth() + 1}\n⏱️ مدة الحصة: ساعة ونص\n📝 ما تم إنجازه في الحصة: مراجعة الوحدة\n🎯 تقييم أداء الطالب اليوم: جيد جداً`],
      ['❓ اسألي سؤال', `مين بتدرّس ${b.st} ${b.subj}؟`],
    ];
    botSay(`🎯 <b>مهام التدريب</b> — دوسي على أي مهمة، هكتبهالك في الخانة تحت، راجعيها وابعتيها. وبعدين راجعي الكارت اللي هيطلع ودوسي <b>نفّذ</b> (مش هيتسجل حاجة):<div class="sq-list">${M.map(([t, msg]) => act(e(t), () => { input.value = msg; input.dispatchEvent(new Event('input')); input.focus(); }, true)).join('')}</div>`);
  }
  function togglePractice(on = !SQ.practice) {
    SQ.practice = on;
    if (!SQ.open) openPanel();
    panel.classList.toggle('sq-practice', on);
    let bar = panel.querySelector('.sq-trainbar');
    if (on && !bar) { bar = document.createElement('div'); bar.className = 'sq-trainbar'; bar.textContent = '🎓 وضع التدريب — جرّبي براحتك، مفيش أي حاجة بتتسجل بجد'; panel.querySelector('.sq-head').after(bar); }
    if (!on && bar) bar.remove();
    AI.hist = []; Object.keys(AI.pending).forEach(k => delete AI.pending[k]);
    if (on) { botSay(`🎓 <b>أهلاً بيكي في وضع التدريب!</b><br>هنا تقدري تجرّبي كل حاجة بتعمليها في الشغل: تسجيل جدول، إلغاء، تقرير آخر اليوم، لزق تقرير معلمة… صقّور هيشتغل على الداتا الحقيقية ويطلّعلك الكارت عادي، بس زرار <b>نفّذ</b> مش هيسجّل حاجة.`, 'wave'); practiceMissions(); }
    else botSay('✅ خرجنا من وضع التدريب — من دلوقتي أي <b>نفّذ</b> بيتسجل بجد.');
  }
  SQ.practice = false; SQ.train = () => togglePractice(true);

  /* ---------------- الجولة ---------------- */
  const TOUR = {
    sup: [
      { sel: '.topbar .brand', t: 'أهلاً بيك في <b>لوحة الإشراف</b> 👋 أنا هلفّك لفّة سريعة في أهم الحاجات.' },
      { sel: '[data-tab=daily]', t: '<b>📅 الجدول</b>: حصص النهارده والأسبوع. اضغط على أي حصة عشان تسجّلها <b>تمت</b> أو <b>اتلغت</b> أو تبعت <b>تذكير واتساب</b>.' },
      { sel: '#attention', t: 'هنا <b>اللي محتاج انتباهك</b>: تقارير جديدة، حصص ما اتسجلتش، طلبات المعلمات… لو فاضي يبقى كله تمام 🎉', opt: true },
      { sel: '[data-tab=relay]', t: '<b>🔁 الترحيل</b>: أي رسالة أو ماتيريال بين ولي الأمر والمعلم بيعدّي من هنا — عشان محدش يتواصل مباشرة.' },
      { sel: '[data-tab=families]', t: '<b>👨‍👩‍👧 الأسر</b>: كل أسرة وولادها، كشف حسابها وفاتورتها، إجازاتها، ولينك بوابة ولي الأمر.' },
      { sel: '[data-tab=tutors]', t: '<b>🧑‍🏫 المعلمون</b>: بيانات كل معلم، أسعاره، حسابه ومستحقاته، ودعوته للتطبيق.' },
      { sel: '[data-tab=fin]', t: '<b>💰 المالية</b>: الدفعات اللي وصلت، المستحقات، وحسابات آخر الشهر.' },
      { sel: '.top-actions', t: '<b>🔍 البحث</b> عن أي اسم، و<b>🔕 التنبيهات</b> عشان يوصلك إشعار قبل كل حصة.' },
      { sel: '.sq-fab', t: 'وأنا <b>صقّور</b> 🦅 موجود هنا دايماً — اسألني "إزاي…" أو اكتب اسم أي أسرة وأنا أجيبهالك. يلا بينا! 🚀', fab: true },
    ],
    tutor: [
      { sel: '#view-tutor .topbar .brand', t: 'أهلاً بيكي في <b>بوابة المعلمات</b> 👋 لفّة سريعة في أهم الحاجات.' },
      { sel: '#tutor-tabs [data-tab=today]', t: '<b>📅 حصصي</b>: مواعيدك وزرار <b>🎥 دخول الحصة</b>، وبعد الحصة اكتبي <b>📝 التقرير</b> من هنا. وتحت هتلاقي <b>طلباتي</b>: أي طلب بعتيه للإشراف وحالته، وتقدري تفكّري الإشراف بيه أو تسحبيه.' },
      { sel: '#tutor-tabs [data-tab=students]', t: '<b>🎒 طلابي</b>: طلابك ومستواهم ولينك الزووم لكل طالب — ولو بدأتي مع طالب مش في القايمة دوسي <b>🆕 طالب جديد</b>.' },
      { sel: '#tutor-tabs [data-tab=avail]', t: '<b>🗓️ مواعيدي</b>: علّمي الساعات اللي تقدري تاخدي فيها حصص كل أسبوع (دوسة على المربع)، وكده الإشراف يرشّحك لأي طالب جديد في ميعاد يناسبك.' },
      { sel: '#tutor-tabs [data-tab=money]', t: '<b>💰 حسابي</b>: حصص الشهر، اللي اتدفع، واللي ليكي — وكشف جاهز تنسخيه.' },
      { sel: '#t-btn-alerts', t: '<b>🔔 التنبيه</b>: فعّليه عشان يوصلك تذكير قبل كل حصة.' },
      { sel: '.sq-fab', t: 'وأنا <b>صقّور</b> 🦅 هنا لو احتجتي أي حاجة. بالتوفيق! 💙', fab: true },
    ],
  };
  let tourI = 0, tourSteps = [], hole, card;
  function startTour() {
    closePanel(); hideTip();
    const m = mode(); if (!m) return;
    tourSteps = TOUR[m].filter(s => { const el = document.querySelector(s.sel); return el && (s.fab || (el.offsetParent !== null && !(s.opt && el.classList.contains('hidden')))); });
    tourI = 0;
    hole = document.createElement('div'); hole.className = 'sq-tour-hole';
    card = document.createElement('div'); card.className = 'sq-tour-card';
    document.body.append(hole, card);
    showStep();
    window.addEventListener('resize', showStep);
  }
  function showStep() {
    const s = tourSteps[tourI]; if (!s) return endTour();
    if (s.fab) fab.classList.remove('sq-hide');
    const el = document.querySelector(s.sel); if (!el) { tourI++; return showStep(); }
    el.scrollIntoView({ block: 'nearest' });
    const r = el.getBoundingClientRect(), pad = 6;
    Object.assign(hole.style, { top: r.top - pad + 'px', left: r.left - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
    const last = tourI === tourSteps.length - 1;
    card.innerHTML = `<div>${mascot(48, last ? 'sq-happy' : (tourI === 0 ? 'sq-wave' : ''))}</div><div class="sq-tt">${s.t}
      <div class="sq-tn"><span>${tourI + 1} / ${tourSteps.length}</span>${last ? '' : '<button class="sq-s">تخطي</button>'}<button class="sq-n">${last ? 'يلا نبدأ 🚀' : 'التالي ←'}</button></div></div>`;
    const cw = card.offsetWidth, ch = card.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
    let top = r.bottom + 16; if (top + ch > vh - 10) top = Math.max(10, r.top - ch - 16);
    let left = Math.min(Math.max(10, r.left + r.width / 2 - cw / 2), vw - cw - 10);
    Object.assign(card.style, { top: top + 'px', left: left + 'px' });
    card.querySelector('.sq-n').onclick = () => { tourI++; showStep(); };
    const sk = card.querySelector('.sq-s'); if (sk) sk.onclick = endTour;
  }
  function endTour() {
    const done = tourI >= tourSteps.length - 1;
    hole && hole.remove(); card && card.remove(); hole = card = null;
    window.removeEventListener('resize', showStep);
    LSset('tour_' + mode(), '1');
    if (done) { confetti(); const sup = mode() === 'sup'; setTimeout(() => showTip(sup ? `تمام كده 🎉 تحبي تجرّبي صقّور في <b>وضع التدريب</b>؟ تسجّلي حصص وتقارير على سبيل التجربة من غير ما يتسجل حاجة بجد 🎓` : `تمام كده 🎉 لو احتجت أي حاجة دوس عليّا 🦅`, () => { hideTip(); sup ? togglePractice(true) : openPanel(); }, 'happy'), 600); }
  }

  /* ---------------- احتفال ---------------- */
  function confetti() {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = document.createElement('div'); box.className = 'sq-confetti';
    const colors = ['#1d4ed8', '#3b82f6', '#f59e0b', '#fcd34d', '#10b981', '#ec4899'];
    for (let i = 0; i < 90; i++) {
      const p = document.createElement('i');
      p.style.left = Math.random() * 100 + 'vw'; p.style.background = colors[i % colors.length];
      p.style.animationDuration = 1.8 + Math.random() * 1.8 + 's'; p.style.animationDelay = Math.random() * .5 + 's';
      p.style.transform = `rotate(${Math.random() * 360}deg)`; if (i % 3 === 0) p.style.borderRadius = '50%';
      box.appendChild(p);
    }
    document.body.appendChild(box); setTimeout(() => box.remove(), 4200);
  }
  function celebrate(msg) { confetti(); if (!SQ.open) showTip(msg, () => { hideTip(); openPanel(); }, 'happy'); }
  SQ.prefill = t => { openPanel(); setTimeout(() => { if (input) { input.value = t; input.focus(); input.setSelectionRange(t.length, t.length); } }, 400); };
  SQ.openPanel = openPanel; SQ.tour = startTour; SQ.confetti = confetti; SQ.mascot = mascot;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();

// صقّور بيصغر ويبعد على جنب وإنت بتعمل scroll، عشان مايغطيش زراير الكروت — ويرجع لما توقف
(function () {
  let t = null;
  window.addEventListener('scroll', () => {
    const f = document.querySelector('.sq-fab'); if (!f) return;
    f.classList.add('sq-mini'); clearTimeout(t); t = setTimeout(() => f.classList.remove('sq-mini'), 1200);
  }, { passive: true });
})();
