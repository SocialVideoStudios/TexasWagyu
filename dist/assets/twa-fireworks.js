/* New Year 2027 fireworks overlay. One self-contained file, no libraries.
   Plays on the home page only (first visit in a browsing session, and every refresh) until the end of January 5, 2027
   (Eastern time), then switches itself off. Not on other pages, and not when coming back to the home page through a link.
   Admin → Site settings → Holiday effects → New Year fireworks turns it on/off (settings key site_effects.fireworks).
   ?fireworks in the address forces it to play any time (preview). Skips bots, automated browsers and iframes.
   Sound: /assets/newyear-2027.m4a (if the file is missing, the show simply runs silent).
   Reduced motion: darkened screen, message and logo for ~7 s, no fireworks. */
(function () {
  'use strict';
  if (window.__twaFireworks) return; window.__twaFireworks = true;

  var END = new Date('2027-01-06T00:00:00-05:00').getTime();
  var SOUND = '/assets/newyear-2027.m4a?v=2';
  var LOGO = '/assets/twa-logo-cutout.png'; // the TWA Texas logo with its white background removed
  var force = /[?&]fireworks\b/.test(location.search);
  if (!force && Date.now() >= END) return;
  try { if (window.top !== window.self) return; } catch (e) { return; }
  var ua = navigator.userAgent || '';
  if (navigator.webdriver || /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|embedly|whatsapp|telegram|discord|bingpreview|inspectiontool|phantom|puppeteer|playwright|selenium/i.test(ua)) return;

  // Home page only: once per visit, and again on every refresh of the home page.
  // Going back to the home page through a link doesn't replay it; other pages never play it.
  var SEEN = 'twa-fw-seen-2027';
  if (!force) {
    if (!/^\/(index\.html)?$/.test(location.pathname)) return;
    var nav = '';
    try { var ne = performance.getEntriesByType && performance.getEntriesByType('navigation')[0]; nav = ne ? ne.type : (performance.navigation && performance.navigation.type === 1 ? 'reload' : ''); } catch (e) {}
    var seen = false; try { seen = sessionStorage.getItem(SEEN) === '1'; } catch (e) {}
    if (seen && nav !== 'reload') return;
    try { sessionStorage.setItem(SEEN, '1'); } catch (e) {}
  }

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function start() {
    if (!document.body) return setTimeout(start, 30);
    if (document.getElementById('twa-fw')) return;

    var SERIF = "'DM Serif Display', Georgia, 'Times New Roman', serif";
    var SANS = "'DM Sans', Arial, Helvetica, sans-serif";

    // ---------- styles ----------
    var st = document.createElement('style');
    st.textContent =
      '#twa-fw{position:fixed;inset:0;z-index:2147483000;opacity:0;transition:opacity .6s ease;cursor:crosshair;overflow:hidden;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
      '#twa-fw.on{opacity:1}#twa-fw.out{opacity:0;transition:opacity 1.4s ease}#twa-fw.out.quick{transition-duration:.7s}' +
      '#twa-fw .fw-bg{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 42%,rgba(9,12,30,.6) 0%,rgba(6,8,20,.78) 55%,rgba(4,5,14,.86) 100%),linear-gradient(to top,rgba(70,30,8,.42) 0%,rgba(40,16,6,.14) 30%,rgba(0,0,0,0) 55%);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}' +
      '#twa-fw canvas{position:absolute;inset:0;width:100%;height:100%;display:block}' +
      '#twa-fw .fw-msg{position:absolute;left:0;right:0;display:flex;flex-direction:column;align-items:center;gap:clamp(10px,2.4vh,22px);pointer-events:none;text-align:center;padding:0 16px}' +
      '#twa-fw .fw-hny{font-family:' + SERIF + ';font-weight:400;color:#fff4dc;font-size:clamp(34px,min(9.5vw,8vh),84px);line-height:1.05;letter-spacing:.01em;white-space:nowrap}' +
      '#twa-fw .fw-hny span{display:inline-block;opacity:0;transform:translateY(.55em) scale(.6);text-shadow:0 0 18px rgba(255,190,90,.75),0 0 42px rgba(255,150,40,.45)}' +
      '#twa-fw .fw-hny span.go{animation:twafwBounce .75s cubic-bezier(.2,1.6,.4,1) forwards}' +
      '#twa-fw .fw-hny .sp{width:.28em}' +
      '#twa-fw .fw-year{display:none;font-family:' + SANS + ';font-weight:800;color:#ffd36b;font-size:clamp(64px,22vw,200px);line-height:1;letter-spacing:.02em;text-shadow:0 0 24px rgba(255,190,80,.8),0 0 60px rgba(255,150,30,.5)}' +
      '#twa-fw .fw-brand{display:flex;flex-direction:column;align-items:center;gap:clamp(6px,1.2vh,12px);opacity:0;transform:translateY(10px);transition:opacity 1.2s ease,transform 1.2s ease}' +
      '#twa-fw .fw-brand.go{opacity:1;transform:none}' +
      '#twa-fw .fw-logo{height:clamp(64px,12vh,118px);width:auto;filter:brightness(0) invert(1) drop-shadow(0 0 10px rgba(255,200,90,.55))}' +
      '#twa-fw .fw-brand.go .fw-logo{animation:twafwGlow 2.6s ease-in-out infinite}' +
      '#twa-fw .fw-name{font-family:' + SERIF + ';color:#fff;font-size:clamp(20px,min(5.2vw,4.2vh),40px);line-height:1.1;letter-spacing:.02em;white-space:nowrap;text-shadow:0 0 14px rgba(255,190,90,.7),0 0 34px rgba(255,150,40,.35)}' +
      '#twa-fw .fw-x{position:absolute;top:max(14px,env(safe-area-inset-top));right:max(14px,env(safe-area-inset-right));width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.35);background:rgba(0,0,0,.35);color:#fff;font:400 26px/1 ' + SANS + ';cursor:pointer;display:flex;align-items:center;justify-content:center;z-index:3}' +
      '#twa-fw .fw-x:hover,#twa-fw .fw-x:focus-visible{background:rgba(255,255,255,.16);outline:none}' +
      '#twa-fw .fw-bottom{position:absolute;left:0;right:0;bottom:max(18px,env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:12px;z-index:3;pointer-events:none}' +
      '#twa-fw .fw-go{pointer-events:auto;border:0;border-radius:999px;padding:13px 26px;background:#af102c;color:#fff;font:700 15px/1 ' + SANS + ';letter-spacing:.02em;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.35)}' +
      '#twa-fw .fw-go:hover,#twa-fw .fw-go:focus-visible{background:#c8173a;outline:none}' +
      '#twa-fw .fw-hint{color:rgba(255,240,220,.72);font:500 13px/1.3 ' + SANS + ';letter-spacing:.03em;text-shadow:0 1px 4px rgba(0,0,0,.6)}' +
      '#twa-fw .fw-snd{position:absolute;top:max(14px,env(safe-area-inset-top));left:max(14px,env(safe-area-inset-left));z-index:3;border:1px solid rgba(255,255,255,.35);background:rgba(0,0,0,.35);color:#fff;border-radius:999px;padding:9px 14px;font:600 13px/1 ' + SANS + ';cursor:pointer;display:none}' +
      '#twa-fw.calm{cursor:default}#twa-fw.calm .fw-year{display:block;opacity:0;transition:opacity 1s ease}#twa-fw.calm .fw-year.go{opacity:1}' +
      '#twa-fw.calm .fw-hny span{transform:none;transition:opacity .8s ease}#twa-fw.calm .fw-hny span.go{animation:none;opacity:1}' +
      '#twa-fw.calm .fw-brand.go .fw-logo{animation:none}' +
      'html.twa-fw-lock,html.twa-fw-lock body{overflow:hidden!important}' +
      '@keyframes twafwBounce{0%{opacity:0;transform:translateY(.55em) scale(.6)}60%{opacity:1;transform:translateY(-.12em) scale(1.08)}100%{opacity:1;transform:none}}' +
      '@keyframes twafwGlow{0%,100%{filter:brightness(0) invert(1) drop-shadow(0 0 8px rgba(255,200,90,.45))}50%{filter:brightness(0) invert(1) drop-shadow(0 0 22px rgba(255,190,70,.95)) drop-shadow(0 0 44px rgba(255,160,40,.45))}}';
    document.head.appendChild(st);

    // ---------- DOM ----------
    var ov = document.createElement('div');
    ov.id = 'twa-fw'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Happy New Year 2027 from the Texas Wagyu Association');
    if (reduce) ov.className = 'calm';
    var words = 'Happy New Year';
    ov.innerHTML = '<div class="fw-bg"></div>' + (reduce ? '' : '<canvas aria-hidden="true"></canvas>') +
      '<div class="fw-msg"><div class="fw-year" aria-hidden="' + (reduce ? 'false' : 'true') + '">2027</div><div class="fw-hny">' +
      words.split('').map(function (c) { return c === ' ' ? '<span class="sp"> </span>' : '<span>' + c + '</span>'; }).join('') +
      '</div><div class="fw-brand"><img class="fw-logo" src="' + LOGO + '" alt=""><div class="fw-name">Texas Wagyu Association</div></div></div>' +
      '<button type="button" class="fw-x" aria-label="Close">\u00d7</button>' +
      '<button type="button" class="fw-snd">\ud83d\udd0a Sound on</button>' +
      '<div class="fw-bottom"><button type="button" class="fw-go">Continue to site \u2192</button>' + (reduce ? '' : '<div class="fw-hint">Tap anywhere to launch a firework</div>') + '</div>';
    document.body.appendChild(ov);
    var msg = ov.querySelector('.fw-msg'), letters = [].slice.call(ov.querySelectorAll('.fw-hny span')), logo = ov.querySelector('.fw-brand');
    var yearEl = ov.querySelector('.fw-year');

    // Hide floating buttons (cart, chat, back-to-top, the Herd Yard store's cart layer...) while the show runs.
    // Checked again a few times, because some load after the page.
    var hidden = [], FLOAT = /chat|cart|fab|float|launcher|embed-chrome|chrome-host|intercom|crisp|tawk|hubspot|drift|zendesk|tidio|back-?to-?top/i;
    function hideFloats() {
      if (closing) return;
      try {
        var all = document.body.getElementsByTagName('*');
        for (var i = 0; i < all.length && i < 8000; i++) {
          var el = all[i]; if (el === ov || ov.contains(el) || el.__twaFwHid) continue;
          var cs = getComputedStyle(el); if (cs.position !== 'fixed' || cs.display === 'none' || cs.visibility === 'hidden') continue;
          var r = el.getBoundingClientRect(), name = String(el.className && el.className.baseVal != null ? el.className.baseVal : el.className) + ' ' + el.id;
          if (FLOAT.test(name) || (r.width * r.height < 60000 && el.tagName !== 'CANVAS')) { el.__twaFwHid = true; hidden.push([el, el.style.visibility]); el.style.setProperty('visibility', 'hidden', 'important'); }
        }
      } catch (e) {}
    }
    var closing = false, stopAnim = false;
    hideFloats(); [600, 1800, 4000].forEach(function (ms) { setTimeout(hideFloats, ms); });
    document.documentElement.classList.add('twa-fw-lock');
    var prevFocus = document.activeElement;

    // ---------- sound ----------
    var audio = null, soundBtn = ov.querySelector('.fw-snd'), soundOk = true, soundStarted = false;
    try {
      audio = new Audio(SOUND); audio.preload = 'auto'; audio.volume = 0.5;
      audio.addEventListener('error', function () { soundOk = false; soundBtn.style.display = 'none'; });
    } catch (e) { audio = null; }
    function playSound() {
      if (!audio || !soundOk || soundStarted || closing) return;
      var p; try { p = audio.play(); } catch (e) { p = null; }
      if (p && p.then) p.then(function () { soundStarted = true; soundBtn.style.display = 'none'; unhook(); }, function () { if (soundOk && !closing) soundBtn.style.display = 'block'; });
      else soundStarted = true;
    }
    function firstGesture() { playSound(); }
    function unhook() { ['pointerdown', 'keydown', 'touchstart'].forEach(function (t) { window.removeEventListener(t, firstGesture, true); }); }
    ['pointerdown', 'keydown', 'touchstart'].forEach(function (t) { window.addEventListener(t, firstGesture, true); });
    soundBtn.addEventListener('click', function (e) { e.stopPropagation(); playSound(); });
    function fadeSound(ms) {
      if (!audio) return; var v0 = audio.volume, t0 = performance.now();
      (function step() { var k = Math.min(1, (performance.now() - t0) / ms); try { audio.volume = Math.max(0, v0 * (1 - k)); } catch (e) {} if (k < 1) requestAnimationFrame(step); else { try { audio.pause(); } catch (e) {} } })();
    }

    // ---------- close ----------
    function close(quick) {
      if (closing) return; closing = true; unhook();
      ov.classList.add('out'); if (quick) ov.classList.add('quick');
      fadeSound(quick ? 700 : 1400);
      setTimeout(function () {
        stopAnim = true; ov.remove(); st.remove();
        document.documentElement.classList.remove('twa-fw-lock');
        hidden.forEach(function (h) { h[0].style.removeProperty('visibility'); if (h[1]) h[0].style.visibility = h[1]; h[0].__twaFwHid = false; });
        document.removeEventListener('keydown', onKey);
        window.removeEventListener('resize', layout);
        try { if (prevFocus && prevFocus.focus) prevFocus.focus({ preventScroll: true }); } catch (e) {}
      }, quick ? 750 : 1450);
    }
    function onKey(e) { if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); close(true); } }
    document.addEventListener('keydown', onKey);
    ov.querySelector('.fw-x').addEventListener('click', function (e) { e.stopPropagation(); close(true); });
    ov.querySelector('.fw-go').addEventListener('click', function (e) { e.stopPropagation(); close(true); });

    var W = 0, H = 0, fontPx = 0, textY = 0;
    function layout() {
      W = window.innerWidth; H = window.innerHeight;
      fontPx = Math.min(W * 0.27, H * 0.21, 250);
      textY = Math.max(fontPx * 0.55 + 70, H * 0.27);
      msg.style.top = (reduce ? Math.max(70, H * 0.2) : textY + fontPx * 0.58) + 'px';
      if (canvas) sizeCanvas();
    }

    requestAnimationFrame(function () { ov.classList.add('on'); playSound(); try { ov.querySelector('.fw-go').focus({ preventScroll: true }); } catch (e) {} });

    // ---------- reduced motion: message and logo only ----------
    var canvas = ov.querySelector('canvas');
    if (reduce) {
      layout(); window.addEventListener('resize', layout);
      setTimeout(function () { yearEl.classList.add('go'); letters.forEach(function (s) { s.classList.add('go'); }); }, 400);
      setTimeout(function () { logo.classList.add('go'); }, 1300);
      setTimeout(function () { close(false); }, 7000);
      return;
    }

    // ---------- fireworks ----------
    var ctx = canvas.getContext('2d'), DPR = 1;
    function sizeCanvas() {
      DPR = Math.min(window.devicePixelRatio || 1, W * H > 1.4e6 ? 1.5 : 2);
      canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    layout(); window.addEventListener('resize', layout);
    var small = W < 700, DENS = small ? 0.62 : 1, MAXP = small ? 1800 : 3200;

    var COLORS = ['#ffd36b', '#ffb347', '#ff4d5e', '#bfe3ff', '#5aa9ff', '#7dff9a', '#c38bff', '#ff7ad9', '#f4f1ff', '#ff8a3d'];
    var GOLD = '#ffcf5a', WILLOW = '#ffb648';
    var sprites = {};
    function sprite(c) {
      if (sprites[c]) return sprites[c];
      var s = document.createElement('canvas'); s.width = s.height = 32;
      var g = s.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, c); gr.addColorStop(0.45, hexA(c, 0.35)); gr.addColorStop(1, hexA(c, 0));
      g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
      return (sprites[c] = s);
    }
    function hexA(h, a) { var n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }
    var rnd = function (a, b) { return a + Math.random() * (b - a); };
    var pick = function (a) { return a[(Math.random() * a.length) | 0]; };

    var parts = [], rockets = [], flash = 0, flashMax = 0;
    var G = 150; // gravity px/s² for sparks
    var RG = 820; // rockets rise in about 1.2 s
    function P(o) { if (parts.length < MAXP) parts.push(o); return o; }
    function spark(x, y, vx, vy, c, life, size, opt) {
      var o = { x: x, y: y, vx: vx, vy: vy, c: c, life: life, max: life, size: size, drag: 0.975, grav: G, trail: 0, glitter: false, split: 0, tx: null };
      if (opt) for (var k in opt) o[k] = opt[k];
      return P(o);
    }

    function burst(x, y, type, big) {
      var c = pick(COLORS), c2 = pick(COLORS), n, i, a, s;
      var R = (big ? 1.35 : 1) * Math.min(1, Math.max(0.62, Math.min(W, H) / 900));
      flash = Math.max(flash, big ? 0.55 : 0.28); flashMax = flash;
      switch (type) {
        case 'chrysanthemum':
          n = Math.round(130 * DENS);
          for (i = 0; i < n; i++) { a = Math.random() * 6.283; s = rnd(0.55, 1) * 300 * R; spark(x, y, Math.cos(a) * s, Math.sin(a) * s, i % 3 ? c : c2, rnd(1.4, 1.9), 2.2, { trail: 22, drag: 0.968 }); }
          break;
        case 'willow':
          n = Math.round((big ? 150 : 95) * DENS);
          for (i = 0; i < n; i++) { a = Math.random() * 6.283; s = rnd(0.6, 1) * (big ? 330 : 260) * R; spark(x, y, Math.cos(a) * s, Math.sin(a) * s, WILLOW, rnd(2.6, 3.4), 2.1, { trail: 30, drag: 0.955, grav: 70 }); }
          break;
        case 'ring':
          n = Math.round(64 * DENS); var tilt = rnd(0.3, 1), rot = rnd(0, 3.14);
          for (i = 0; i < n; i++) { a = i / n * 6.283; var rx = Math.cos(a), ry = Math.sin(a) * tilt; s = 260 * R;
            spark(x, y, (rx * Math.cos(rot) - ry * Math.sin(rot)) * s, (rx * Math.sin(rot) + ry * Math.cos(rot)) * s, c, rnd(1.2, 1.5), 2.4, { drag: 0.972 }); }
          spark(x, y, 0, 0, '#ffffff', 0.35, 9, { grav: 0 });
          break;
        case 'heart':
          n = Math.round(80 * DENS);
          for (i = 0; i < n; i++) { a = i / n * 6.283; var hx = 16 * Math.pow(Math.sin(a), 3), hy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)); s = 15 * R;
            spark(x, y, hx * s, hy * s, '#ff5a7a', rnd(1.3, 1.6), 2.4, { drag: 0.965, grav: 60 }); }
          break;
        case 'crossette':
          n = Math.round(26 * DENS);
          for (i = 0; i < n; i++) { a = i / n * 6.283 + rnd(-0.1, 0.1); s = rnd(0.85, 1) * 250 * R; spark(x, y, Math.cos(a) * s, Math.sin(a) * s, c, 1.6, 2.6, { split: 0.62, drag: 0.97, trail: 10 }); }
          break;
        case 'glitter':
          n = Math.round(95 * DENS);
          for (i = 0; i < n; i++) { a = Math.random() * 6.283; s = rnd(0.4, 1) * 270 * R; spark(x, y, Math.cos(a) * s, Math.sin(a) * s, i % 2 ? '#fff6d8' : GOLD, rnd(1.5, 2.1), 2, { glitter: true, trail: 14, drag: 0.965, grav: 110 }); }
          break;
        case 'palm':
          n = Math.round(9 + 3 * DENS);
          for (i = 0; i < n; i++) { a = -1.5708 + (i / n - 0.5) * 5.2 + rnd(-0.12, 0.12); s = rnd(250, 300) * R; spark(x, y, Math.cos(a) * s, Math.sin(a) * s, GOLD, rnd(1.6, 2), 4.2, { trail: 70, drag: 0.968, grav: 120, palm: true }); }
          spark(x, y, 0, 0, '#fff', 0.3, 12, { grav: 0 });
          break;
        default: // peony
          n = Math.round((big ? 150 : 100) * DENS);
          for (i = 0; i < n; i++) { a = Math.random() * 6.283; s = Math.sqrt(Math.random()) * 0.25 + 0.75; s *= (big ? 340 : 280) * R; spark(x, y, Math.cos(a) * s, Math.sin(a) * s, i % 4 ? c : c2, rnd(1.1, 1.5), 2.5, { drag: 0.97 }); }
      }
    }

    var TYPES = ['peony', 'chrysanthemum', 'willow', 'ring', 'heart', 'crossette', 'glitter', 'palm'];
    function launch(x, ty, type, big, onBurst) {
      var h = H + 10 - ty; var vy = -Math.sqrt(2 * RG * h) * rnd(1, 1.03);
      rockets.push({ x: x + rnd(-20, 20), y: H + 10, vx: (x - (x + rnd(-20, 20))) * 0.4 + rnd(-12, 12), vy: vy, ty: ty, type: type || pick(TYPES), big: !!big, cb: onBurst });
    }
    function shell(side, type, big) {
      var x = side === 'L' ? rnd(W * 0.08, W * 0.4) : side === 'R' ? rnd(W * 0.6, W * 0.92) : side === 'C' ? W / 2 : rnd(W * 0.1, W * 0.9);
      var ty = rnd(H * 0.1, H * 0.42);
      if (side !== 'C' && Math.abs(x - W / 2) < W * 0.2 && ty > textY - fontPx * 0.6 && ty < textY + fontPx) ty = rnd(H * 0.08, H * 0.18); // keep the middle readable
      launch(x, ty, type, big);
    }

    // ---------- "2027" from a gold shell ----------
    var textParts = [], textBurstAt = 0, released = false;
    function textTargets() {
      var c = document.createElement('canvas'), fs = Math.round(fontPx);
      var g = c.getContext('2d'); g.font = '800 ' + fs + 'px ' + SANS;
      var tw = Math.ceil(g.measureText('2027').width) + 20; c.width = tw; c.height = Math.ceil(fs * 1.2);
      g.font = '800 ' + fs + 'px ' + SANS; g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText('2027', 10, c.height / 2);
      var d = g.getImageData(0, 0, c.width, c.height).data, pts = [];
      var step = Math.max(3, Math.round(fs / (small ? 20 : 26)));
      for (var y = 0; y < c.height; y += step) for (var x = 0; x < c.width; x += step) if (d[(y * c.width + x) * 4 + 3] > 140) pts.push([x - c.width / 2 + W / 2 + rnd(-0.6, 0.6), y - c.height / 2 + textY]);
      while (pts.length > (small ? 420 : 760)) pts.splice((Math.random() * pts.length) | 0, 1);
      return pts;
    }
    function textBurst(x, y) {
      burst(x, y, 'peony', true); flash = 0.7; flashMax = 0.7;
      textBurstAt = T;
      textTargets().forEach(function (t) {
        var a = Math.random() * 6.283, s = rnd(180, 420);
        textParts.push(P({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, c: Math.random() < 0.18 ? '#fff4cf' : GOLD, life: 99, max: 99, size: small ? 2.3 : 2.7, drag: 0.94, grav: 0, trail: 0, glitter: false, split: 0, tx: t[0], ty: t[1], sx: 0, sy: 0, text: true }));
      });
    }
    function releaseText() {
      if (released) return; released = true;
      textParts.forEach(function (p) { p.tx = null; p.text = false; p.vx = rnd(-30, 30); p.vy = rnd(-40, 10); p.grav = G * 0.9; p.drag = 0.985; p.life = p.max = rnd(1.3, 2); p.glitter = Math.random() < 0.4; });
    }

    // ---------- timeline (seconds) ----------
    var T = 0, events = [], endAt = 11.6, tapExtend = 0;
    function at(t, fn) { events.push({ t: t, fn: fn }); events.sort(function (a, b) { return a.t - b.t; }); }
    at(0.35, function () { shell('L', 'peony'); });
    at(0.95, function () { shell('R', 'chrysanthemum'); });
    at(1.0, function () { launch(W / 2, Math.max(40, H * 0.14), 'peony', true, function (x, y) {
      textBurst(x, y); // "2027" settles ~1.3 s later, then the message, then the logo
      var t0 = T; at(t0 + 1.45, function () { letters.forEach(function (s, i) { setTimeout(function () { s.classList.add('go'); }, i * 70); }); });
      at(t0 + 2.9, function () { logo.classList.add('go'); });
    }); });
    var alt = ['glitter', 'ring', 'palm', 'heart', 'crossette', 'willow', 'chrysanthemum'];
    [3.4, 4.1, 4.8, 5.5, 6.2, 6.9, 7.5].forEach(function (t, i) { at(t, function () { shell(i % 2 ? 'R' : 'L', alt[i % alt.length]); }); });
    at(8.0, releaseText);
    for (var f = 0; f < 14; f++) (function (f) { at(8.0 + f * 0.14 + rnd(0, 0.06), function () { shell(f % 2 ? 'R' : 'L', pick(TYPES)); }); })(f);
    at(10.1, function () { launch(W / 2, Math.max(40, H * 0.12), 'willow', true); });
    events.sort(function (a, b) { return a.t - b.t; });

    // Tap anywhere: launch a firework there and keep the show going.
    ov.addEventListener('pointerdown', function (e) {
      if (closing || e.target.closest('button')) return;
      var y = Math.min(e.clientY, H * 0.85);
      launch(e.clientX, y, pick(TYPES), Math.random() < 0.25);
      endAt = Math.max(endAt, T + 3.2);
    });

    // ---------- loop ----------
    var last = performance.now();
    function frame(now) {
      if (stopAnim) return;
      var dt = Math.min(0.1, (now - last) / 1000); last = now; T += dt; // slow devices still finish on time
      while (events.length && events[0].t <= T) events.shift().fn();
      if (!closing && T >= endAt && !rockets.length) close(false);

      // fade trails softly to transparent
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,' + (1 - Math.pow(0.8, dt * 60)).toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';

      if (flash > 0.005) { ctx.fillStyle = 'rgba(255,214,160,' + (flash * 0.22).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); flash *= Math.pow(0.86, dt * 60); }

      var i, p;
      for (i = rockets.length - 1; i >= 0; i--) {
        var r = rockets[i];
        r.vy += RG * dt; r.x += r.vx * dt; r.y += r.vy * dt;
        for (var k = 0; k < 2; k++) spark(r.x + rnd(-1, 1), r.y + 4, rnd(-18, 18), rnd(20, 60), '#ffd9a0', rnd(0.25, 0.45), 1.5, { drag: 0.95, grav: 60 });
        ctx.drawImage(sprite('#fff1cc'), r.x - 6, r.y - 6, 12, 12);
        if (r.vy >= -20 || r.y <= r.ty) { rockets.splice(i, 1); if (r.cb) r.cb(r.x, r.y); else burst(r.x, r.y, r.type, r.big); }
      }

      var settle = textBurstAt ? T - textBurstAt : 0;
      for (i = parts.length - 1; i >= 0; i--) {
        p = parts[i];
        if (p.tx != null) {
          if (settle > 0.32) { // fly into place, then shimmer
            var e = Math.min(1, (settle - 0.32) / 1.0), k2 = 0.06 + e * 0.22;
            p.x += (p.tx - p.x) * k2 * dt * 60 * 0.5; p.y += (p.ty - p.y) * k2 * dt * 60 * 0.5;
            p.vx *= 0.8; p.vy *= 0.8;
            if (e >= 1) { p.x += rnd(-0.4, 0.4); p.y += rnd(-0.4, 0.4); }
          }
          var dk = Math.pow(p.drag, dt * 60); p.vx *= dk; p.vy *= dk; p.x += p.vx * dt; p.y += p.vy * dt;
          var tw = e >= 1 ? (Math.random() < 0.12 ? 1.6 : 0.85 + 0.15 * Math.sin(T * 9 + i)) : 1;
          var sz = p.size * 4.2 * tw;
          ctx.globalAlpha = 1; ctx.drawImage(sprite(p.c), p.x - sz / 2, p.y - sz / 2, sz, sz);
          continue;
        }
        p.life -= dt;
        if (p.life <= 0) { parts.splice(i, 1); continue; }
        var dg = Math.pow(p.drag, dt * 60); p.vx *= dg; p.vy *= dg; p.vy += p.grav * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        var lf = p.life / p.max;
        if (p.split && lf < p.split) {
          var base = Math.atan2(p.vy, p.vx);
          for (var q = 0; q < 4; q++) { var aa = base + q * 1.5708 + 0.785; spark(p.x, p.y, Math.cos(aa) * 120, Math.sin(aa) * 120, p.c, rnd(0.6, 0.85), 1.9, { drag: 0.95, grav: 90 }); }
          parts.splice(i, 1); continue;
        }
        if (p.trail && Math.random() < p.trail * dt) spark(p.x, p.y, rnd(-6, 6), rnd(0, 12), p.c, p.palm ? rnd(0.5, 0.9) : rnd(0.35, 0.7), p.palm ? 2.4 : 1.4, { drag: 0.94, grav: 50 });
        var al = lf < 0.35 ? lf / 0.35 : 1;
        if (p.glitter) al *= Math.random() < 0.45 ? 1 : 0.15;
        if (al <= 0.01) continue;
        ctx.globalAlpha = al;
        var s2 = p.size * 4 * (0.6 + 0.4 * lf);
        ctx.drawImage(sprite(p.c), p.x - s2 / 2, p.y - s2 / 2, s2, s2);
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(function (n) { last = n; requestAnimationFrame(frame); });
  }

  function go() { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start(); }
  // Staff can switch it off in Admin → Site settings → Holiday effects. ?fireworks always plays (preview).
  if (force) go();
  else fetch('/api/site-settings', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) { if (!(j && j.effects && j.effects.fireworks === false)) go(); }).catch(go);
})();
