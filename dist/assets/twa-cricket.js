/* TWA homepage, Boxing Day: a kangaroo bounds in and bowls, the batsman steps out and hits it for six
   (with a moment of slow motion), the umpire signals six and the kangaroo watches it sail over before
   hopping away. Silhouette style: figures are drawn solid on their own layer, then given one soft light edge.
   Plays every 30 seconds when staff switch it on (Admin → Site settings), unless the visitor turns holiday
   effects off or prefers reduced motion. ?fx=cricket on the homepage previews it once. */
(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  var timer = 0, playing = false;
  var INK = '#0c1b3a', EDGE = 'rgba(255,244,220,.95)', CREAM = '255,244,220', BALL = '#d0142f';

  function allowed() {
    if (window.TWAPreviewFx === 'cricket') return true;
    if (reduce && reduce.matches) return false;
    var f = window.TWAFx;
    return !!(f && f.cricket && f.visitorOn);
  }
  function schedule(ms) {
    clearTimeout(timer);
    timer = setTimeout(function () {
      if (document.hidden || !allowed()) { schedule(15000 + Math.random() * 15000); return; }
      play();
    }, ms);
  }
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var lerp = function (a, b, u) { return a + (b - a) * u; };
  var ease = function (u) { u = clamp(u, 0, 1); return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; };
  var easeOut = function (u) { u = clamp(u, 0, 1); return 1 - (1 - u) * (1 - u); };
  var seg = function (t, a, b) { return clamp((t - a) / (b - a), 0, 1); };
  function ell(c, x, y, rx, ry, r) { c.beginPath(); c.ellipse(x, y, rx, ry, r || 0, 0, Math.PI * 2); c.fill(); }
  function line(c, w, pts) { c.lineWidth = w; c.beginPath(); c.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.stroke(); }

  /* ---------- Kangaroo: faces right, feet at (0,0), about 115 tall ----------
     P = { lean, leg, squash, tail, head, arm (null = tucked) } */
  var HIP = { x: -6, y: -28 };
  function kangaroo(c, P) {
    c.save();
    c.scale(1 / Math.sqrt(P.squash), P.squash);
    // tail: long, tapered, a counterweight
    c.beginPath();
    c.moveTo(-14, -38);
    c.quadraticCurveTo(-48, -28 + P.tail * 0.5, -86, -4 + P.tail);
    c.quadraticCurveTo(-88, -1 + P.tail, -85, 1 + P.tail);
    c.quadraticCurveTo(-46, -12 + P.tail * 0.5, -6, -20);
    c.closePath(); c.fill();
    // hind leg: big haunch, shin and the long foot; swings from the hip
    c.save(); c.translate(HIP.x, HIP.y); c.rotate(P.leg); c.translate(-HIP.x, -HIP.y);
    ell(c, -7, -25, 20, 15, -0.35);
    c.beginPath(); c.moveTo(-6, -16); c.lineTo(8, -13); c.lineTo(2, -3); c.lineTo(-10, -4); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-12, -6); c.lineTo(28, -3); c.quadraticCurveTo(34, -1, 30, 2); c.lineTo(-11, 2); c.quadraticCurveTo(-15, -1, -12, -6); c.fill();
    c.restore();
    // upper body leans from the hip
    c.save(); c.translate(HIP.x, HIP.y); c.rotate(P.lean); c.translate(-HIP.x, -HIP.y);
    ell(c, 1, -52, 16, 29, 0.26);
    ell(c, 9, -60, 9, 13, 0.45);
    c.beginPath(); c.moveTo(3, -74); c.quadraticCurveTo(9, -91, 18, -95); c.lineTo(25, -87); c.quadraticCurveTo(16, -81, 15, -66); c.closePath(); c.fill();
    c.save(); c.translate(20, -93); c.rotate(P.head);
    ell(c, 0, 0, 10.5, 7.5, 0.12);
    c.beginPath(); c.moveTo(4, -5); c.quadraticCurveTo(15, -3, 17, 1); c.quadraticCurveTo(13, 5, 3, 4); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-5, -4); c.quadraticCurveTo(-11, -15, -9, -23); c.quadraticCurveTo(-3, -15, 0, -6); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-1, -6); c.quadraticCurveTo(-1, -18, 3, -24); c.quadraticCurveTo(6, -14, 4, -5); c.closePath(); c.fill();
    c.restore();
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = INK;
    c.lineWidth = 3.6; c.beginPath(); c.moveTo(13, -63); c.quadraticCurveTo(24, -59, 25, -51); c.stroke();
    if (P.arm != null) { var e = kArmEnd(P.arm); line(c, 5.5, [6, -70, e.x, e.y]); ell(c, e.x, e.y, 3.2, 3.2); }
    c.restore();
    c.restore();
  }
  function kArmEnd(a) { return { x: 6 + Math.sin(a) * 33, y: -70 + Math.cos(a) * 33 }; }
  function kHand(P) { // bowling hand in the kangaroo's own frame (after lean and squash)
    var e = kArmEnd(P.arm), dx = e.x - HIP.x, dy = e.y - HIP.y, co = Math.cos(P.lean), si = Math.sin(P.lean);
    return { x: (HIP.x + dx * co - dy * si) / Math.sqrt(P.squash), y: (HIP.y + dx * si + dy * co) * P.squash };
  }

  /* ---------- Batsman: faces right (mirrored on screen), feet at (0,0) ----------
     Q = { a: bat angle from straight down (+ forward), stride, crouch 0..1 } */
  function bHands(Q) { var sy = -58 + Q.crouch * 4; return { x: 5 + Math.sin(Q.a) * 15, y: sy + Math.cos(Q.a) * 15 }; }
  function batsman(c, Q) {
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = INK;
    var k = Q.crouch, hip = { x: 0, y: -44 + k * 4 }, fx = 12 + Q.stride;
    line(c, 9, [hip.x - 2, hip.y, -6, -22 + k * 2, -11, -2]);           // back leg + pad
    line(c, 9, [hip.x + 2, hip.y, 9 + Q.stride * 0.6, -23 + k * 2, fx, -2]); // front leg + pad
    ell(c, -9, -2, 7, 3.2); ell(c, fx + 3, -2, 7, 3.2);                  // boots
    var sh = { x: 5 + k * 2, y: -70 + k * 4 };
    line(c, 15, [hip.x, hip.y, sh.x, sh.y]);                             // body
    var hy = sh.y - 13;
    ell(c, sh.x + 4, hy, 8.5, 8.5);                                      // helmet
    c.beginPath(); c.moveTo(sh.x + 6, hy - 6); c.lineTo(sh.x + 16, hy - 3); c.lineTo(sh.x + 8, hy - 2); c.closePath(); c.fill();
    var h = bHands(Q);
    line(c, 5, [sh.x, sh.y + 2, h.x, h.y]);                              // arms
    ell(c, h.x, h.y, 4, 4);                                              // gloves
    var dx = Math.sin(Q.a), dy = Math.cos(Q.a);
    line(c, 2.6, [h.x, h.y, h.x + dx * 11, h.y + dy * 11]);              // handle
    c.lineCap = 'butt'; line(c, 7.5, [h.x + dx * 11, h.y + dy * 11, h.x + dx * 37, h.y + dy * 37]); // blade
    c.restore();
  }

  /* ---------- Umpire: faces the camera, feet at (0,0). U = { up 0..1, wave } ---------- */
  function umpire(c, U) {
    c.save(); c.lineCap = 'round'; c.strokeStyle = INK;
    line(c, 6, [-4, -36, -6, -1]); line(c, 6, [4, -36, 6, -1]);
    ell(c, -7, -1, 5, 2.5); ell(c, 7, -1, 5, 2.5);
    c.beginPath(); c.moveTo(-12, -34); c.lineTo(12, -34); c.lineTo(9, -72); c.lineTo(-9, -72); c.closePath(); c.fill(); // long coat
    ell(c, 0, -80, 7, 7.5);
    ell(c, 0, -86, 14, 2.6);                                                    // hat brim
    c.beginPath(); c.moveTo(-6.5, -86); c.lineTo(-5.5, -95); c.quadraticCurveTo(0, -97, 5.5, -95); c.lineTo(6.5, -86); c.closePath(); c.fill();
    [-1, 1].forEach(function (sd) {
      var ang = lerp(0.12, Math.PI - 0.18, U.up) + (U.up > 0.95 ? Math.sin(U.wave + sd) * 0.08 : 0);
      var sx = sd * 9, sy = -69;
      line(c, 5, [sx, sy, sx + sd * Math.sin(ang) * 29, sy + Math.cos(ang) * 29]);
    });
    c.restore();
  }
  function stumps(c, x, y, s) {
    c.save(); c.strokeStyle = INK; c.lineCap = 'butt';
    c.lineWidth = 2.4 * s; c.beginPath();
    for (var i = -1; i <= 1; i++) { c.moveTo(x + i * 4.2 * s, y); c.lineTo(x + i * 4.2 * s, y - 31 * s); }
    c.stroke();
    c.lineWidth = 2 * s; c.beginPath(); c.moveTo(x - 6.5 * s, y - 32.5 * s); c.lineTo(x - 0.5 * s, y - 32.5 * s); c.moveTo(x + 0.5 * s, y - 32.5 * s); c.lineTo(x + 6.5 * s, y - 32.5 * s); c.stroke();
    c.restore();
  }

  function play() {
    if (playing || !allowed()) return;
    playing = true;
    var W = window.innerWidth, H = window.innerHeight, small = W < 820;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:31';
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    document.body.appendChild(cv);
    var c = cv.getContext('2d');

    // desktop: the right side of the screen, clear of the homepage headline and button; phones: centred, low down
    var s = small ? 0.66 : clamp(W / 1100, 1.1, 1.45);
    var ground = Math.round(H * (small ? 0.93 : 0.92));
    var span = small ? Math.min(W * 0.6, 300) : Math.min(W * 0.36, 620);
    var batX = small ? W / 2 + span / 2 + 10 : W * 0.92, bowlX = batX - span;
    var umpX = bowlX - 118 * s, bowlStumps = bowlX + 38 * s, batStumps = batX + 28 * s;
    // figures are drawn solid on a band-shaped layer, then copied over with one soft glow
    var top = ground - 200 * s, bandH = 230 * s;
    var layer = document.createElement('canvas');
    layer.width = Math.round(W * dpr); layer.height = Math.round(bandH * dpr);
    var L = layer.getContext('2d');
    var outline = document.createElement('canvas'); outline.width = layer.width; outline.height = layer.height;
    var O = outline.getContext('2d'), ring = [];
    for (var a8 = 0; a8 < 8; a8++) ring.push([Math.cos(a8 * Math.PI / 4) * 1.7 * dpr, Math.sin(a8 * Math.PI / 4) * 1.7 * dpr]);

    var T = { gather: 2.48, land: 3.1, release: 3.28, bounce: 3.74, hit: 4.12, umpire: 4.7, cheer: 5.0, leave: 5.9, fade: 7.9, end: 8.8 };
    var HOP = 0.62, startX = -110 * s;
    var hitQ = { a: 0.25, stride: 10, crouch: 1 }, hh = bHands(hitQ);
    var C = { x: batX - (hh.x + Math.sin(hitQ.a) * 25) * s, y: ground + (hh.y + Math.cos(hitQ.a) * 25) * s };
    var B = { x: lerp(bowlX, batX, 0.72), y: ground - 3 * s };
    var release = null, trail = [], dust = [], t = 0, last = 0, raf = 0, done = false, lastHop = 0, flags = {};

    function puff(x, y, n, spread, up) {
      for (var i = 0; i < n; i++) dust.push({ x: x + (Math.random() - 0.5) * spread * s, y: y, vx: (Math.random() - 0.5) * 60 * s, vy: -(10 + Math.random() * up) * s, life: 0, max: 0.5 + Math.random() * 0.5, r: (2 + Math.random() * 3.5) * s });
    }
    // a hop: q in [0,1). Feet down for the first 18%, then in the air.
    function hopPose(q, big) {
      if (q < 0.18) { var g = Math.sin(Math.PI * q / 0.18); return { h: 0, squash: 1 - 0.16 * g, leg: -0.15 * g, lean: 0.32 + 0.1 * g, tail: 4 * g }; }
      var a = (q - 0.18) / 0.82, h = Math.sin(Math.PI * a) * (big ? 1.45 : 1);
      return { h: h, squash: 1 + 0.06 * Math.sin(Math.PI * a), leg: 0.85 * Math.sin(Math.PI * Math.min(a * 1.3, 1)) - 0.25 * a, lean: 0.36 + 0.12 * h, tail: -10 * h };
    }
    function kState(t) {
      var x, y = ground, P = { lean: 0.06, leg: 0, squash: 1, tail: 0, head: 0, arm: null }, flip = false;
      if (t < T.land) {
        var big = t >= T.gather, q = big ? (t - T.gather) / (T.land - T.gather) : (t % HOP) / HOP, hp = hopPose(q, big);
        x = lerp(startX, bowlX, easeOut(t / T.land) * 0.3 + (t / T.land) * 0.7);
        y = ground - hp.h * 30 * s;
        P.lean = hp.lean; P.leg = hp.leg; P.squash = hp.squash; P.tail = hp.tail;
        if (t > 2.75) P.arm = lerp(-0.3, -Math.PI * 1.1, seg(t, 2.75, T.land));
      } else if (t < T.leave) {
        x = bowlX;
        var land = seg(t, T.land, T.land + 0.14);
        P.squash = 1 - 0.14 * Math.sin(Math.PI * land);
        P.arm = t < 3.6 ? lerp(-Math.PI * 1.1, -2 * Math.PI + 0.35, ease(seg(t, T.land, 3.42))) : null;
        P.lean = 0.05 + 0.28 * Math.sin(Math.PI * seg(t, 3.15, 3.75));
        // watch the ball sail over
        var look = ease(seg(t, T.hit + 0.05, T.hit + 0.6)) * (1 - ease(seg(t, 5.2, 5.6)));
        P.head = -0.75 * look; P.lean -= 0.12 * look; P.tail = 3 * look;
      } else {
        flip = true;
        var tq = t - T.leave, hp2 = hopPose((tq % HOP) / HOP, false);
        x = bowlX - tq * 175 * s; y = ground - hp2.h * 30 * s;
        P.lean = hp2.lean; P.leg = hp2.leg; P.squash = hp2.squash; P.tail = hp2.tail;
      }
      return { x: x, y: y, P: P, flip: flip };
    }
    function bState(t) {
      var Q = { a: 0.45, stride: 0, crouch: 1 };
      Q.crouch = 1 - 0.15 * Math.sin(t * 2.2) * (t < 3.3 ? 1 : 0); // settles into the crease
      if (t >= 3.45 && t < 3.92) Q.a = lerp(0.45, -2.35, ease(seg(t, 3.45, 3.92)));
      else if (t >= 3.92 && t < T.hit) Q.a = lerp(-2.35, hitQ.a, ease(seg(t, 3.92, T.hit)));
      else if (t >= T.hit && t < T.cheer) Q.a = lerp(hitQ.a, 2.65, easeOut(seg(t, T.hit, T.hit + 0.35)));
      else if (t >= T.cheer) Q.a = lerp(2.65, 3.08, ease(seg(t, T.cheer, T.cheer + 0.35))) + (t > 5.4 ? Math.sin((t - 5.4) * 7) * 0.1 : 0);
      Q.stride = 10 * ease(seg(t, 3.6, 3.92)) * (1 - ease(seg(t, T.cheer, T.cheer + 0.4)));
      if (t >= T.cheer) Q.crouch = 1 - ease(seg(t, T.cheer, T.cheer + 0.4));
      return Q;
    }
    function ball(t) {
      if (!release || t < T.release) return null;
      if (t < T.bounce) { var u = seg(t, T.release, T.bounce); return { x: lerp(release.x, B.x, u), y: lerp(release.y, B.y, Math.pow(u, 1.35)), air: 1 - u }; }
      if (t < T.hit) { var v = seg(t, T.bounce, T.hit); return { x: lerp(B.x, C.x, v), y: lerp(B.y, C.y, v) - Math.sin(Math.PI * v) * 5 * s, air: v * 0.4 }; }
      var k = t - T.hit, vx = -span * 0.82, vy = -H * 1.12, g = H * 0.78;
      return { x: C.x + vx * k, y: C.y + vy * k + 0.5 * g * k * k, air: 1, hit: true };
    }

    function frame(now) {
      if (!last) last = now;
      var dt = Math.min((now - last) / 1000, 0.05); last = now;
      t += dt * (t > 4.0 && t < 4.3 ? 0.3 : 1); // slow motion around the shot
      var alpha = Math.min(seg(t, 0, 0.5), 1 - seg(t, T.fade, T.end));

      // --- solid figures on the layer ---
      L.setTransform(dpr, 0, 0, dpr, 0, -top * dpr);
      L.clearRect(0, top, W, bandH);
      L.fillStyle = INK; L.strokeStyle = INK;
      stumps(L, bowlStumps, ground, s); stumps(L, batStumps, ground, s);
      L.save(); L.translate(umpX, ground); L.scale(s, s);
      umpire(L, { up: ease(seg(t, T.umpire, T.umpire + 0.35)) * (1 - seg(t, T.fade - 0.3, T.fade)), wave: t * 5 }); L.restore();
      var bq = bState(t);
      L.save(); L.translate(batX, ground); L.scale(-s, s); batsman(L, bq); L.restore();
      var k = kState(t);
      if (!release && t >= T.release && k.P.arm != null) { var hd = kHand(k.P); release = { x: k.x + hd.x * s, y: k.y + hd.y * s }; }
      L.save(); L.translate(k.x, k.y); L.scale(k.flip ? -s : s, s); kangaroo(L, k.P); L.restore();

      // --- compose: faint pitch, glowing figures, then the ball and dust ---
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, cv.width, cv.height);
      c.globalAlpha = alpha;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.fillStyle = 'rgba(' + CREAM + ',.10)';
      c.fillRect(bowlStumps - 8 * s, ground - 1, batStumps - bowlStumps + 16 * s, 3);
      c.strokeStyle = 'rgba(' + CREAM + ',.35)'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(bowlX - 150 * s, ground + 1); c.lineTo(batX + 80 * s, ground + 1);
      c.moveTo(bowlStumps + 16 * s, ground - 4 * s); c.lineTo(bowlStumps + 16 * s, ground + 5 * s);
      c.moveTo(batX - 18 * s, ground - 4 * s); c.lineTo(batX - 18 * s, ground + 5 * s); c.stroke();
      // crisp light outline (the figures, tinted cream and nudged in 8 directions), then the figures with a soft glow
      O.globalCompositeOperation = 'copy'; O.drawImage(layer, 0, 0);
      O.globalCompositeOperation = 'source-in'; O.fillStyle = EDGE; O.fillRect(0, 0, outline.width, outline.height);
      c.setTransform(1, 0, 0, 1, 0, 0);
      var ty = Math.round(top * dpr);
      c.globalAlpha = alpha * 0.9;
      for (var o8 = 0; o8 < 8; o8++) c.drawImage(outline, ring[o8][0], ty + ring[o8][1]);
      c.globalAlpha = alpha;
      c.shadowColor = 'rgba(255,236,190,.55)'; c.shadowBlur = 12 * dpr;
      c.drawImage(layer, 0, ty);
      c.shadowBlur = 0;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);

      // landing dust: each time a hop lands
      var hopIdx = t < T.gather ? Math.floor(t / HOP) : t < T.land ? 99 : t < T.leave ? 100 : 200 + Math.floor((t - T.leave) / HOP);
      if (hopIdx !== lastHop && t > 0.2) { puff(k.x + 8 * s, ground, hopIdx === 100 ? 10 : 5, 30, 26); lastHop = hopIdx; }
      if (!flags.bounce && t >= T.bounce) { flags.bounce = 1; puff(B.x, ground, 9, 14, 34); }
      if (!flags.stride && t >= 3.92) { flags.stride = 1; puff(batX - 22 * s, ground, 4, 16, 14); }

      for (var i = dust.length - 1; i >= 0; i--) {
        var d = dust[i]; d.life += dt;
        if (d.life >= d.max) { dust.splice(i, 1); continue; }
        d.vy += 40 * s * dt; d.x += d.vx * dt; d.y += d.vy * dt;
        var f = 1 - d.life / d.max;
        c.fillStyle = 'rgba(' + CREAM + ',' + (0.42 * f).toFixed(3) + ')';
        c.beginPath(); c.arc(d.x, Math.min(d.y, ground), d.r * (1.4 - 0.4 * f), 0, Math.PI * 2); c.fill();
      }

      var b = ball(t);
      if (b && b.y > -60) {
        if (!b.hit) { // shadow on the pitch
          c.fillStyle = 'rgba(12,27,58,' + (0.28 * (1 - b.air * 0.6)).toFixed(3) + ')';
          c.beginPath(); c.ellipse(b.x, ground + 1, 5 * s * (1 - b.air * 0.4), 1.6 * s, 0, 0, Math.PI * 2); c.fill();
        }
        if (b.hit) { trail.push({ x: b.x, y: b.y }); if (trail.length > 14) trail.shift(); }
        for (var j = 1; j < trail.length; j++) {
          c.strokeStyle = 'rgba(' + CREAM + ',' + (0.5 * j / trail.length).toFixed(3) + ')';
          c.lineWidth = 3 * s * j / trail.length; c.lineCap = 'round';
          c.beginPath(); c.moveTo(trail[j - 1].x, trail[j - 1].y); c.lineTo(trail[j].x, trail[j].y); c.stroke();
        }
        c.save(); c.shadowColor = 'rgba(255,90,90,.8)'; c.shadowBlur = 6 * dpr / 2 + 4;
        c.fillStyle = BALL; c.beginPath(); c.arc(b.x, b.y, 4.4 * s, 0, Math.PI * 2); c.fill(); c.restore();
      }
      // the crack of the bat
      var fl = seg(t, T.hit, T.hit + 0.12) * (1 - seg(t, T.hit + 0.12, T.hit + 0.3));
      if (fl > 0) {
        c.strokeStyle = 'rgba(' + CREAM + ',' + fl.toFixed(3) + ')'; c.lineWidth = 2; c.lineCap = 'round';
        for (var r = 0; r < 8; r++) { var an = r * Math.PI / 4 + 0.3, r0 = 8 * s, r1 = (14 + 10 * fl) * s; c.beginPath(); c.moveTo(C.x + Math.cos(an) * r0, C.y + Math.sin(an) * r0); c.lineTo(C.x + Math.cos(an) * r1, C.y + Math.sin(an) * r1); c.stroke(); }
      }
      c.globalAlpha = 1;

      if (t >= T.end || !allowed()) { finish(); return; }
      raf = requestAnimationFrame(frame);
    }
    function finish() {
      if (done) return; done = true;
      cancelAnimationFrame(raf); cv.remove(); playing = false; window.TWAPreviewFx = null;
      schedule(30000); // every 30 seconds
    }
    raf = requestAnimationFrame(frame);
  }

  window.TWACricket = { play: play };
  window.addEventListener('twa-fx', function () { if (window.TWAFx && window.TWAFx.cricket) schedule(window.TWAFx.sleigh ? 30000 : 8000); });
  schedule(30000);
  // Admin preview: ?fx=cricket plays it once right away, even if it's switched off.
  try { if (new URLSearchParams(location.search).get('fx') === 'cricket') setTimeout(function () { window.TWAPreviewFx = 'cricket'; play(); }, 1500); } catch (e) {}
})();
