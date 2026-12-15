/* Homepage holiday effects. Staff choose which effects run (Admin → Site settings → Holiday effects):
   snow, Santa's sleigh and hat (twa-sleigh.js), the Boxing Day cricket (twa-cricket.js) and the soccer kick-about (twa-soccer.js).
   No visitor switch on the page (removed 2026-12-15): staff turn effects on/off in Admin. Off for reduced motion.
   Shared state for the other effect scripts: window.TWAFx = { snow, sleigh, cricket, visitorOn }.
   Canvas: fixed, full screen, pointer-events none, z-index 30, aria-hidden. */
(function () {
  'use strict';
  var KEY = 'twa-snow';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  function wanted() { return true; } // staff control the effects in Admin; the visitor footer switch was removed 2026-12-15
  var FX = window.TWAFx = { snow: false, sleigh: false, cricket: false, soccer: false, visitorOn: wanted(), loaded: false };

  var snow = null;

  function Snowfall() {
    var canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:30';
    document.body.appendChild(canvas);
    var ctx = canvas.getContext('2d');

    // One pre-drawn 32x32 sprite: glowing centre, feathered edge.
    var sprite = document.createElement('canvas'); sprite.width = sprite.height = 32;
    var s = sprite.getContext('2d'), g = s.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.85)');
    g.addColorStop(0.7, 'rgba(255,255,255,0.25)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    s.fillStyle = g; s.fillRect(0, 0, 32, 32);

    var W = 0, H = 0, dpr = 1, flakes = [], raf = 0, last = 0, t = 0, running = false;

    function makeFlake(atTop) {
      var d = Math.random(); // depth: 0 far, 1 close
      var size = 2 + d * 5;  // 2-7px
      return {
        d: d, size: size,
        x: Math.random() * W,
        y: atTop ? -size - Math.random() * 40 : Math.random() * H,
        vy: 22 + d * 45,                 // 22-67 px/s
        a: 0.22 + d * 0.45,              // 0.22-0.67
        swayAmp: 6 + Math.random() * 14 * (0.5 + d),
        swaySpeed: 0.4 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2
      };
    }
    function count() { return window.innerWidth < 820 ? 34 : 70; }
    function size(force) {
      var w = window.innerWidth, h = window.innerHeight;
      if (!force && w === W) { H = Math.max(H, h); return; } // phones: ignore address-bar height changes
      W = w; H = h; dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = count();
      while (flakes.length < n) flakes.push(makeFlake(false));
      flakes.length = n;
    }
    function breeze(time) { // slow, soft gusts
      return Math.sin(time * 0.13) * 9 + Math.sin(time * 0.047 + 1.7) * 7 + Math.max(0, Math.sin(time * 0.31)) * 6;
    }
    function frame(now) {
      raf = requestAnimationFrame(frame);
      var dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016; last = now; t += dt;
      var wind = breeze(t);
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.vy * dt;
        f.x += (wind * (0.4 + f.d * 0.6) + Math.cos(t * f.swaySpeed + f.phase) * f.swayAmp * 0.6) * dt;
        var drawX = f.x + Math.sin(t * f.swaySpeed + f.phase) * f.swayAmp * 0.35;
        if (f.y - f.size > H || drawX < -30 || drawX > W + 30) {
          var nf = makeFlake(true); nf.x = Math.random() * W; flakes[i] = nf; continue;
        }
        ctx.globalAlpha = f.a;
        ctx.drawImage(sprite, drawX - f.size / 2, f.y - f.size / 2, f.size, f.size);
      }
      ctx.globalAlpha = 1;
    }
    function start() { if (running) return; running = true; last = 0; raf = requestAnimationFrame(frame); }
    function stop() { running = false; cancelAnimationFrame(raf); }
    function onVis() { if (document.hidden) stop(); else start(); }
    function onResize() { size(false); }

    size(true);
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVis);
    if (!document.hidden) start();

    this.destroy = function () {
      stop();
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVis);
      canvas.remove();
    };
  }

  function on() { if (!snow && !(reduce && reduce.matches)) snow = new Snowfall(); }
  function off() { if (snow) { snow.destroy(); snow = null; } }

  // Labeled switches in the homepage footer (shared style with the WagyuConX switch).
  var tcss = document.createElement('style');
  tcss.textContent =
    '.site-toggles{display:flex;flex-wrap:wrap;gap:10px 22px;justify-content:center;padding:14px 20px 4px;border-top:1px solid rgba(255,255,255,.08)}' +
    '.ft-tog{display:inline-flex;align-items:center;gap:9px;padding:4px 2px;border:0;background:none;color:rgba(255,253,248,.78);font:600 12px "DM Sans",Arial,sans-serif;letter-spacing:.02em;cursor:pointer;line-height:1}' +
    '.ft-tog:hover{color:#fff}' +
    '.ft-tog i{position:relative;display:block;width:30px;height:16px;border-radius:999px;background:rgba(255,255,255,.22);transition:background .25s;flex:none}' +
    '.ft-tog i:after{content:"";position:absolute;top:2px;left:2px;width:12px;height:12px;border-radius:50%;background:#fff;transition:transform .25s}' +
    '.ft-tog[aria-checked="true"] i{background:#c4a66d}.ft-tog[aria-checked="true"] i:after{transform:translateX(14px)}' +
    '.ft-tog:focus-visible{outline:2px solid #e4c16f;outline-offset:3px;border-radius:6px}.ft-tog[hidden]{display:none!important}';
  document.head.appendChild(tcss);

  var strip = document.getElementById('site-toggles');
  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'ft-tog snow-tog'; btn.setAttribute('role', 'switch');
  btn.innerHTML = '<span>Holiday effects</span><i aria-hidden="true"></i>';
  function any() { return FX.snow || FX.sleigh || FX.cricket || FX.soccer; }
  function sync() {
    var isOn = wanted() && !(reduce && reduce.matches);
    FX.visitorOn = isOn;
    document.documentElement.classList.toggle('twa-xmas-off', !(isOn && FX.sleigh));
    btn.hidden = !any() || (reduce && reduce.matches);
    btn.setAttribute('aria-checked', String(isOn));
    btn.setAttribute('aria-label', isOn ? 'Turn holiday effects off' : 'Turn holiday effects on');
    btn.title = isOn ? 'Turn off the holiday animations' : 'Turn on the holiday animations';
  }
  function apply() { if (FX.snow && wanted() && !(reduce && reduce.matches)) on(); else off(); sync(); }
  btn.addEventListener('click', function () {
    var next = !wanted();
    try { localStorage.setItem(KEY, next ? 'on' : 'off'); } catch (e) {}
    if (next && FX.sleigh) { var de = document.documentElement; de.classList.remove('twa-hat-intro'); void de.offsetWidth; de.classList.add('twa-hat-intro'); }
    apply();
  });
  if (strip && !strip.children.length) strip.style.display = 'none'; // the visitor switch is no longer shown
  if (reduce && reduce.addEventListener) reduce.addEventListener('change', apply);
  sync();
  // Which effects TWA staff have switched on.
  fetch('/api/site-settings', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    var e = (j && j.effects) || {};
    FX.snow = !!e.snow; FX.sleigh = !!e.sleigh; FX.cricket = !!e.cricket; FX.soccer = !!e.soccer; FX.loaded = true;
    apply();
    try { window.dispatchEvent(new CustomEvent('twa-fx')); } catch (x) {}
  }).catch(function () { FX.loaded = true; apply(); });
})();
