/* Light seasonal snowfall for the homepage, with an on/off toggle in the top strip.
   Canvas: fixed, full screen, pointer-events none, z-index 30, aria-hidden. Off for reduced motion. */
(function () {
  'use strict';
  var KEY = 'twa-snow';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  function wanted() { try { return localStorage.getItem(KEY) === 'on'; } catch (e) { return false; } } // off unless the visitor turns it on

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

  // Toggle in the top right of the thin top strip.
  var css = document.createElement('style');
  css.textContent =
    '.topline{position:relative}' +
    '.snow-tog{position:absolute;right:14px;top:50%;transform:translateY(-50%);display:inline-flex;align-items:center;gap:7px;height:22px;padding:0;border:0;border-radius:999px;background:none;color:rgba(255,253,248,.85);font:700 9px "DM Sans",Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase;cursor:pointer;line-height:1}' +
    '.snow-tog:hover{opacity:.85}.topline .snow-tog span{color:rgba(255,253,248,.88)!important}' +
    '.snow-tog i{position:relative;display:block;width:26px;height:14px;border-radius:999px;background:rgba(255,255,255,.25);transition:background .25s}' +
    '.snow-tog i:after{content:"";position:absolute;top:2px;left:2px;width:10px;height:10px;border-radius:50%;background:#fff;transition:transform .25s}' +
    '.snow-tog[aria-checked="true"] i{background:#c4a66d}.snow-tog[aria-checked="true"] i:after{transform:translateX(12px)}' +
    '.snow-tog:focus-visible{outline:2px solid #e4c16f;outline-offset:2px}' +
    '@media(max-width:640px){.snow-tog .snow-lbl{display:none}.snow-tog{right:10px}.topline{padding-right:52px!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}}';
  document.head.appendChild(css);

  var strip = document.querySelector('.topline');
  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'snow-tog'; btn.setAttribute('role', 'switch');
  btn.innerHTML = '<i aria-hidden="true"></i>';
  function sync() {
    var isOn = !!snow;
    document.documentElement.classList.toggle('twa-xmas-off', !wanted());
    btn.setAttribute('aria-checked', String(isOn));
    btn.setAttribute('aria-label', isOn ? 'Turn holiday effects off' : 'Turn holiday effects on');
    btn.title = (reduce && reduce.matches) ? 'Snowfall is off because your device is set to reduce motion' : (isOn ? 'Turn off snow, sleigh and Santa hat' : 'Turn on snow, sleigh and Santa hat');
  }
  btn.addEventListener('click', function () {
    if (snow) { off(); try { localStorage.setItem(KEY, 'off'); } catch (e) {} }
    else { try { localStorage.setItem(KEY, 'on'); } catch (e) {} var de = document.documentElement; de.classList.remove('twa-hat-intro'); void de.offsetWidth; de.classList.add('twa-hat-intro'); on(); }
    sync();
  });
  if (strip && !(reduce && reduce.matches)) strip.appendChild(btn);

  if (reduce && reduce.addEventListener) reduce.addEventListener('change', function () { if (reduce.matches) off(); else if (wanted()) on(); sync(); btn.hidden = reduce.matches; });
  if (wanted()) on();
  sync();
})();
