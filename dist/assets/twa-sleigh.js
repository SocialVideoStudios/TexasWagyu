/* TWA homepage: Santa's sleigh arcs across the screen about every 2 minutes,
   trailing pixie dust. Runs when staff switch it on in Site settings, unless the visitor turns holiday effects off or prefers reduced motion. */
(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  var timer = 0, flying = false;

  function allowed() { // staff switched it on (Site settings) and the visitor hasn't switched effects off
    if (reduce && reduce.matches) return false;
    if (window.TWAPreviewFx === 'sleigh') return true;
    var f = window.TWAFx;
    return !!(f && f.sleigh && f.visitorOn);
  }

  // one shared glow sprite for the dust
  var sprite = document.createElement('canvas');
  sprite.width = sprite.height = 32;
  (function () {
    var g = sprite.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.25, 'rgba(255,236,170,.95)');
    r.addColorStop(0.6, 'rgba(224,194,127,.35)');
    r.addColorStop(1, 'rgba(224,194,127,0)');
    g.fillStyle = r; g.fillRect(0, 0, 32, 32);
  })();

  function schedule(ms) {
    clearTimeout(timer);
    timer = setTimeout(function () {
      if (document.hidden || !allowed()) { schedule(window.TWAFx && !window.TWAFx.loaded ? 1000 : 10000); return; } // settings still loading, tab hidden, or switched off: check again soon
      fly();
    }, ms);
  }

  function drawSleigh(c, t) {
    c.fillStyle = '#fff6e2';
    c.strokeStyle = '#fff6e2';
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // runner
    c.lineWidth = 2;
    c.beginPath(); c.moveTo(-34, 7); c.lineTo(10, 7); c.quadraticCurveTo(18, 7, 17, 0); c.stroke();
    c.beginPath(); c.moveTo(-24, 7); c.lineTo(-24, 2); c.moveTo(2, 7); c.lineTo(2, 2); c.stroke();
    // sleigh body
    c.beginPath();
    c.moveTo(-32, 2); c.quadraticCurveTo(-36, -14, -27, -17); c.lineTo(-22, -12);
    c.lineTo(-4, -10); c.quadraticCurveTo(2, -10, 4, -6); c.lineTo(13, -6);
    c.quadraticCurveTo(16, -6, 14, 2); c.closePath(); c.fill();
    // Santa
    c.beginPath(); c.ellipse(-14, -15, 6, 7, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(-12.5, -24, 3.6, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(-16, -26); c.quadraticCurveTo(-14, -33, -20, -32); c.lineTo(-10, -26); c.fill();
    c.fillStyle = '#c8102e';
    c.beginPath(); c.arc(-20.5, -31.5, 1.6, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff6e2';
    // gift sack
    c.beginPath(); c.arc(-27, -18, 5, 0, Math.PI * 2); c.fill();
    // reins
    c.lineWidth = 0.9;
    c.beginPath(); c.moveTo(-9, -16); c.quadraticCurveTo(20, -6, 34, -9); c.lineTo(102, -9); c.stroke();
    // reindeer
    // two-segment leg: hip -> knee -> hoof. Angles are measured from straight down, + = forward.
    function leg(hx, hy, thigh, shin, l1, l2) {
      var kx = hx + Math.sin(thigh) * l1, ky = hy + Math.cos(thigh) * l1;
      c.moveTo(hx, hy); c.lineTo(kx, ky);
      c.lineTo(kx + Math.sin(shin) * l2, ky + Math.cos(shin) * l2);
    }
    [36, 70, 104].forEach(function (ox, i) {
      var ph = t * 2 * Math.PI * 2.4 - i * 0.9;            // stride cycle, staggered per reindeer
      var lift = Math.sin(ph * 2) * 0.9;                   // body rises at mid-stride
      var pitch = Math.sin(ph) * 0.06;                     // body rocks with the stride
      c.save(); c.translate(ox, -6 - lift); c.rotate(pitch); c.translate(-ox, 6);
      c.lineWidth = 1.5;
      c.beginPath();
      for (var k = 0; k < 2; k++) {                        // far leg (k=0) trails near leg slightly
        var q = ph - k * 0.45;
        // front legs reach forward, then fold back under the chest
        var ft = 0.25 + 0.8 * Math.sin(q);
        var ff = 0.35 + 0.95 * (0.5 - 0.5 * Math.sin(q + 1.1));
        leg(ox + 6 - k * 1.2, -3.5, ft, ft - ff, 4.6, 4.8);
        // hind legs kick back, then swing under the belly
        var ht = -0.15 - 0.8 * Math.sin(q);
        var hf = 0.4 + 0.8 * (0.5 - 0.5 * Math.sin(q + Math.PI + 1.1));
        leg(ox - 6 + k * 1.2, -3.5, ht, ht + hf, 4.6, 5);
      }
      c.stroke();
      c.beginPath(); c.ellipse(ox, -6, 9, 4, -0.08, 0, Math.PI * 2); c.fill();
      // neck and head nod with the stride
      var nod = Math.sin(ph * 2 + 0.6) * 0.8;
      c.beginPath(); c.moveTo(ox + 6, -8); c.lineTo(ox + 11, -15 + nod); c.lineTo(ox + 13, -13 + nod); c.lineTo(ox + 9, -6); c.fill();
      c.beginPath(); c.ellipse(ox + 14, -15.5 + nod, 3.6, 2.2, 0.3, 0, Math.PI * 2); c.fill();
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(ox + 11, -17 + nod); c.lineTo(ox + 9, -22 + nod); c.lineTo(ox + 6, -23 + nod);
      c.moveTo(ox + 9.6, -20.5 + nod); c.lineTo(ox + 12, -23 + nod);
      c.stroke();
      c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(ox - 8, -7); c.lineTo(ox - 11, -10 + Math.sin(ph) * 1.2); c.stroke();
      if (i === 2) { c.fillStyle = '#ff3b4e'; c.beginPath(); c.arc(ox + 17.5, -15 + nod, 1.4, 0, Math.PI * 2); c.fill(); c.fillStyle = '#fff6e2'; }
      c.restore();
    });
  }

  function fly() {
    if (flying || !allowed()) return;
    flying = true;
    var W = window.innerWidth, H = window.innerHeight;
    var small = W < 820;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:31';
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    document.body.appendChild(cv);
    var c = cv.getContext('2d');

    var dir = 1; // always left to right
    var scale = small ? 0.7 : 1.05 + Math.random() * 0.2;
    var pad = 220 * scale;
    var x0 = dir > 0 ? -pad : W + pad, x1 = dir > 0 ? W + pad : -pad;
    var y0 = H * (0.5 + Math.random() * 0.1), y1 = H * (0.44 + Math.random() * 0.12);
    var yPeak = Math.max(H * 0.22, Math.min(y0, y1) - H * (0.2 + Math.random() * 0.06));
    var cx = (x0 + x1) / 2, cy = 2 * yPeak - (y0 + y1) / 2;
    var dur = small ? 6.5 : 8 + Math.random() * 2;
    var dust = [], last = 0, start = 0, raf = 0, done = false;

    function pos(u) {
      var a = 1 - u;
      return {
        x: a * a * x0 + 2 * a * u * cx + u * u * x1,
        y: a * a * y0 + 2 * a * u * cy + u * u * y1,
        dx: 2 * a * (cx - x0) + 2 * u * (x1 - cx),
        dy: 2 * a * (cy - y0) + 2 * u * (y1 - cy)
      };
    }

    function frame(now) {
      if (!start) { start = now; last = now; }
      var dt = Math.min((now - last) / 1000, 0.05); last = now;
      var t = (now - start) / 1000, u = t / dur;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, W, H);

      if (u <= 1) {
        var e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; // ease in-out
        e = 0.15 * u + 0.85 * e;
        var p = pos(e), a = Math.atan2(p.dy, Math.abs(p.dx)) * 0.75, bob = Math.sin(t * 3) * 3, ra = dir * a;
        // dust spawns from the back of the sleigh
        var bx = p.x - 36 * scale * dir * Math.cos(ra), by = p.y + bob - 36 * scale * dir * Math.sin(ra) + 2 * scale;
        var n = small ? 2 : 4;
        for (var k = 0; k < n; k++) {
          dust.push({
            x: bx + (Math.random() - 0.5) * 8, y: by + (Math.random() - 0.5) * 6,
            vx: -dir * (10 + Math.random() * 30), vy: 6 + Math.random() * 22,
            life: 0, max: 1.2 + Math.random() * 1.4, s: 3 + Math.random() * 7, tw: Math.random() * 6
          });
        }
        c.save();
        c.translate(p.x, p.y + bob);
        c.rotate(ra);
        c.scale(scale * dir, scale);
        c.shadowColor = 'rgba(255,230,170,.55)';
        c.shadowBlur = 8;
        drawSleigh(c, t);
        c.restore();
      }

      c.globalCompositeOperation = 'lighter';
      for (var i = dust.length - 1; i >= 0; i--) {
        var d = dust[i];
        d.life += dt;
        if (d.life >= d.max) { dust.splice(i, 1); continue; }
        d.vy += 14 * dt; d.vx *= 0.985;
        d.x += d.vx * dt; d.y += d.vy * dt;
        var f = 1 - d.life / d.max;
        c.globalAlpha = f * (0.55 + 0.45 * Math.sin(d.tw + d.life * 14));
        var s = d.s * (0.5 + 0.5 * f);
        c.drawImage(sprite, d.x - s / 2, d.y - s / 2, s, s);
      }
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';

      if (u > 1 && !dust.length) { finish(); return; }
      raf = requestAnimationFrame(frame);
    }

    function finish() {
      if (done) return; done = true;
      cancelAnimationFrame(raf);
      cv.remove();
      flying = false; window.TWAPreviewFx = null;
      schedule(300000); // then every 5 minutes
    }
    function abort() { setTimeout(function () { if (!allowed()) finish(); }, 0); }
    document.addEventListener('click', abort, true);
    var cleanup = finish;
    finish = function () { document.removeEventListener('click', abort, true); cleanup(); };

    raf = requestAnimationFrame(frame);
  }

  window.TWASleigh = { fly: fly };
  schedule(7000); // first pass within the first 10 seconds
  // Admin preview: ?fx=sleigh plays it once right away, even if it's switched off.
  try { if (new URLSearchParams(location.search).get('fx') === 'sleigh') setTimeout(function () { window.TWAPreviewFx = 'sleigh'; fly(); }, 1500); } catch (e) {}
})();
