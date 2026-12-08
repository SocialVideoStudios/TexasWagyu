/* TWA homepage, Boxing Day: a kangaroo bounds in and bowls, the batsman steps out and hits it for six
   (with a moment of slow motion), and the kangaroo watches it sail over before hopping away. Silhouette style: figures are drawn solid on their own layer, then given one soft light edge.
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

  /* ---------- Kangaroo: faces right. One chunky body with a long sweeping tail, a big haunch at the back,
     long thin legs and feet, tall pointed ears; thin cut lines (they show up light) separate the legs and arms.
     Drawn so its lowest foot point always sits on the ground line.
     P = { lean (- = more upright), tail, leg (- = legs swing forward), foot (toe angle, + = down), squash, head, arm } */
  var HIP = { x: -4, y: -70 }, NECK = { x: 42, y: -97 }, HEEL = { x: -20, y: -20 }, FOOT = 33;
  function cut(c, w, fn) { c.save(); c.globalCompositeOperation = 'destination-out'; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); fn(); c.stroke(); c.restore(); }
  function limb(c, x1, y1, x2, y2, w1, w2) { // tapered limb with round ends
    var dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    c.beginPath(); c.moveTo(x1 + nx * w1 / 2, y1 + ny * w1 / 2); c.lineTo(x2 + nx * w2 / 2, y2 + ny * w2 / 2);
    c.lineTo(x2 - nx * w2 / 2, y2 - ny * w2 / 2); c.lineTo(x1 - nx * w1 / 2, y1 - ny * w1 / 2); c.closePath(); c.fill();
    ell(c, x1, y1, w1 / 2, w1 / 2); ell(c, x2, y2, w2 / 2, w2 / 2);
  }
  function rotAbout(p, o, a) { var dx = p.x - o.x, dy = p.y - o.y, co = Math.cos(a), si = Math.sin(a); return { x: o.x + dx * co - dy * si, y: o.y + dx * si + dy * co }; }
  function kLift(P) { // how far to raise the figure so its lowest foot point touches the ground
    var heel = rotAbout(HEEL, HIP, P.leg), toe = rotAbout({ x: HEEL.x + Math.cos(P.foot) * FOOT, y: HEEL.y + Math.sin(P.foot) * FOOT }, HIP, P.leg);
    return Math.max(heel.y + 2.5, toe.y + 1.5);
  }
  function kLeg(c, P, far) {
    c.save(); c.translate(HIP.x, HIP.y); c.rotate(P.leg + (far ? 0.12 : 0)); c.translate(-HIP.x, -HIP.y);
    if (far) c.translate(4, -1);
    limb(c, -9, -54, HEEL.x, HEEL.y, 9, 4.5);                                    // shin
    c.save(); c.translate(HEEL.x, HEEL.y); c.rotate(P.foot);
    c.beginPath(); c.moveTo(-1, -2.8); c.lineTo(FOOT - 3, -1.5); c.quadraticCurveTo(FOOT + 1, 0, FOOT - 3, 1.6); c.lineTo(-2, 2.6); c.closePath(); c.fill();
    c.restore();
    if (!far) ell(c, -3, -69, 15, 24, -0.55);                                       // haunch
    c.restore();
  }
  function kangaroo(c, P) {
    c.save();
    c.scale(1 / Math.sqrt(P.squash), P.squash);
    c.translate(0, -kLift(P));
    kLeg(c, P, true);
    cut(c, 1.4, function () { c.save(); c.translate(HIP.x, HIP.y); c.rotate(P.leg); c.translate(-HIP.x, -HIP.y); c.moveTo(-6, -50); c.lineTo(-15, -27); c.restore(); });
    // tail: pivots at the rump and sweeps back to the ground
    c.save(); c.translate(-24, -66); c.rotate(P.tail); c.translate(24, 66);
    c.beginPath(); c.moveTo(-21, -82);
    c.bezierCurveTo(-34, -62, -54, -40, -90, -35);
    c.quadraticCurveTo(-95, -33, -90, -31);
    c.bezierCurveTo(-56, -29, -36, -42, -16, -60);
    c.closePath(); c.fill(); c.restore();
    c.save(); c.translate(HIP.x, HIP.y); c.rotate(P.lean); c.translate(-HIP.x, -HIP.y);
    // body: rump, back, chest and belly
    c.beginPath(); c.moveTo(-24, -74);
    c.bezierCurveTo(-19, -91, -5, -99, 8, -99);
    c.bezierCurveTo(21, -99, 30, -96, 38, -101);
    c.lineTo(50, -90);
    c.bezierCurveTo(47, -80, 42, -71, 35, -66);
    c.bezierCurveTo(28, -61, 20, -59, 11, -58);
    c.bezierCurveTo(2, -57, -9, -57, -17, -60);
    c.closePath(); c.fill();
    // head
    c.save(); c.translate(NECK.x, NECK.y); c.rotate(P.head - P.lean * 0.75); c.translate(-NECK.x, -NECK.y);
    c.beginPath(); c.moveTo(35, -99);
    c.bezierCurveTo(36, -105, 40, -108, 44, -108);
    c.quadraticCurveTo(38, -116, 39, -124); c.quadraticCurveTo(46, -116, 48, -107);
    c.quadraticCurveTo(50, -118, 55, -125); c.quadraticCurveTo(57, -114, 53, -105);
    c.bezierCurveTo(60, -103, 67, -98, 71, -94);
    c.quadraticCurveTo(75, -91, 70, -88.5);
    c.bezierCurveTo(64, -87, 57, -86, 51, -85);
    c.lineTo(43, -91); c.closePath(); c.fill();
    c.save(); c.globalCompositeOperation = 'destination-out'; ell(c, 59, -99.5, 1.9, 1.2, -0.25); c.restore();
    cut(c, 1.2, function () { c.moveTo(44, -110); c.quadraticCurveTo(42, -116, 41.5, -120); });
    c.restore();
    // arms: two short ones held in front of the chest, or the long bowling arm
    if (P.arm == null) { limb(c, 30, -72, 36, -62, 5, 4); limb(c, 36, -62, 32, -53, 4, 3); }
    else { var e = kArmEnd(P.arm); limb(c, 30, -76, e.x, e.y, 5.5, 3.8); ell(c, e.x, e.y, 3, 3); }
    limb(c, 27, -70, 31, -60, 4.4, 3.6); limb(c, 31, -60, 27, -52, 3.6, 2.8);
    cut(c, 1.3, function () { c.moveTo(25, -73); c.quadraticCurveTo(27, -64, 29, -58); });
    c.restore();
    kLeg(c, P, false);
    cut(c, 1.5, function () { c.save(); c.translate(HIP.x, HIP.y); c.rotate(P.leg); c.translate(-HIP.x, -HIP.y); c.ellipse(-3, -69, 13.5, 22.5, -0.55, -0.4, 1.9); c.restore(); });
    c.restore();
  }
  function kArmEnd(a) { return { x: 30 + Math.sin(a) * 34, y: -76 + Math.cos(a) * 34 }; }
  function kHand(P) { // bowling hand in the kangaroo's own frame (after lean, lift and squash)
    var e = rotAbout(kArmEnd(P.arm), HIP, P.lean);
    return { x: e.x / Math.sqrt(P.squash), y: (e.y - kLift(P)) * P.squash };
  }

  /* ---------- Batsman: side-on, faces right (mirrored on screen to face the bowler), feet at (0,0).
     Helmet, pads, gloves and a proper bat. Q = { a: bat angle from straight down (+ forward), stride, crouch 0..1 } */
  function bShoulder(Q) { return { x: 6 + Q.crouch * 3, y: -80 + Q.crouch * 6 }; }
  function bHands(Q) { var sh = bShoulder(Q); return { x: sh.x + 2 + Math.sin(Q.a) * 20, y: sh.y + 4 + Math.cos(Q.a) * 20 }; }
  function batsman(c, Q) {
    c.save();
    var k = Q.crouch, hip = { x: 0, y: -50 + k * 5 }, fx = 15 + Q.stride;
    var bk = { x: -7, y: -26 + k * 2 }, fk = { x: 10 + Q.stride * 0.6, y: -27 + k * 3 };
    // legs: thighs, then pads (wider) down to the boots
    limb(c, hip.x - 3, hip.y, bk.x, bk.y, 14, 11); limb(c, bk.x, bk.y - 3, -12, -4, 12, 9.5);
    limb(c, hip.x + 3, hip.y, fk.x, fk.y, 14, 11); limb(c, fk.x, fk.y - 3, fx, -4, 12, 9.5);
    cut(c, 1.1, function () { c.moveTo(fk.x - 2, fk.y + 4); c.lineTo(fx - 2, -8); });
    c.beginPath(); c.moveTo(-18, 0); c.lineTo(-17, -5); c.lineTo(-7, -6); c.lineTo(-5, 0); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(fx - 4, 0); c.lineTo(fx - 4, -6); c.lineTo(fx + 6, -5); c.quadraticCurveTo(fx + 9, -2, fx + 8, 0); c.closePath(); c.fill();
    // body
    var sh = bShoulder(Q);
    limb(c, hip.x, hip.y + 2, sh.x, sh.y + 6, 19, 22);
    // helmet with peak and a cut grille
    var hx = sh.x + 5, hy = sh.y - 11;
    ell(c, hx, hy, 10.5, 10.5);
    c.beginPath(); c.moveTo(hx + 3, hy - 6); c.lineTo(hx + 14, hy - 2.5); c.lineTo(hx + 5, hy - 1); c.closePath(); c.fill();
    c.fillRect(hx + 4, hy - 1, 6, 9);
    cut(c, 0.9, function () { c.moveTo(hx + 6, hy + 1); c.lineTo(hx + 6, hy + 7); c.moveTo(hx + 8.5, hy + 1); c.lineTo(hx + 8.5, hy + 7); });
    // arms (bent at the elbow) and gloves
    var h = bHands(Q), mx = (sh.x + h.x) / 2, my = (sh.y + 2 + h.y) / 2, dx = h.x - sh.x, dy = h.y - sh.y, l = Math.hypot(dx, dy) || 1;
    var el = { x: mx - dy / l * 5, y: my + dx / l * 5 };
    limb(c, sh.x, sh.y + 2, el.x, el.y, 8, 7); limb(c, el.x, el.y, h.x, h.y, 7, 6);
    ell(c, h.x, h.y, 5, 4.2, Q.a);
    // bat: handle, shoulders, blade, rounded toe
    c.save(); c.translate(h.x, h.y); c.rotate(-Q.a);
    c.fillRect(-1.4, 0, 2.8, 11);
    c.beginPath(); c.moveTo(-3.6, 11); c.lineTo(3.6, 11); c.lineTo(4, 37); c.quadraticCurveTo(0, 40, -4, 37); c.closePath(); c.fill();
    c.restore();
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
    var bowlStumps = bowlX + 64 * s, batStumps = batX + 30 * s;
    // figures are drawn solid on a band-shaped layer, then copied over with one soft glow
    var top = ground - 210 * s, bandH = 240 * s;
    var layer = document.createElement('canvas');
    layer.width = Math.round(W * dpr); layer.height = Math.round(bandH * dpr);
    var L = layer.getContext('2d');
    var outline = document.createElement('canvas'); outline.width = layer.width; outline.height = layer.height;
    var O = outline.getContext('2d'), ring = [];
    for (var a8 = 0; a8 < 8; a8++) ring.push([Math.cos(a8 * Math.PI / 4) * 1.7 * dpr, Math.sin(a8 * Math.PI / 4) * 1.7 * dpr]);

    var T = { gather: 2.48, land: 3.1, release: 3.28, bounce: 3.74, hit: 4.12, cheer: 5.0, leave: 5.9, fade: 7.9, end: 8.8 };
    var HOP = 0.62, startX = -150 * s;
    var hitQ = { a: 0.25, stride: 10, crouch: 1 }, hh = bHands(hitQ);
    var C = { x: batX - (hh.x + Math.sin(hitQ.a) * 27) * s, y: ground + (hh.y + Math.cos(hitQ.a) * 27) * s };
    var B = { x: lerp(bowlX, batX, 0.72), y: ground - 3 * s };
    var release = null, trail = [], dust = [], t = 0, last = 0, raf = 0, done = false, lastHop = 0, flags = {};

    function puff(x, y, n, spread, up) {
      for (var i = 0; i < n; i++) dust.push({ x: x + (Math.random() - 0.5) * spread * s, y: y, vx: (Math.random() - 0.5) * 60 * s, vy: -(10 + Math.random() * up) * s, life: 0, max: 0.5 + Math.random() * 0.5, r: (2 + Math.random() * 3.5) * s });
    }
    // a hop: q in [0,1). Feet down for the first 22% (body tipped up, legs under), then a long, flat leap
    // with the legs and feet trailing back, like the reference.
    var STAND = { lean: -0.45, leg: -0.75, foot: 0.75, tail: 0.45 };
    function hopPose(q, big) {
      if (q < 0.22) { var g = Math.sin(Math.PI * q / 0.22); return { h: 0, squash: 1 - 0.1 * g, lean: -0.3 - 0.06 * g, leg: -0.5, foot: 0.5, tail: 0.3 }; }
      var a = (q - 0.22) / 0.78, sn = Math.sin(Math.PI * a), up = Math.min(a * 2.2, 1), down = Math.max(0, (a - 0.7) / 0.3);
      return { h: sn * (big ? 1.5 : 1), squash: 1 + 0.04 * sn, lean: lerp(-0.3, 0.02, sn), leg: lerp(-0.5, 0.6, up) - 1.1 * down, foot: lerp(0.5, 1.15, up) - 0.65 * down, tail: lerp(0.3, 0.02, sn) };
    }
    function kState(t) {
      var x, y = ground, P = { lean: STAND.lean, leg: STAND.leg, foot: STAND.foot, squash: 1, tail: STAND.tail, head: 0, arm: null }, flip = false;
      if (t < T.land) {
        var big = t >= T.gather, q = big ? (t - T.gather) / (T.land - T.gather) : (t % HOP) / HOP, hp = hopPose(q, big);
        x = lerp(startX, bowlX, easeOut(t / T.land) * 0.3 + (t / T.land) * 0.7);
        y = ground - hp.h * 34 * s;
        P.lean = hp.lean; P.leg = hp.leg; P.foot = hp.foot; P.squash = hp.squash; P.tail = hp.tail;
        if (t > 2.75) P.arm = lerp(-0.3, -Math.PI * 1.1, seg(t, 2.75, T.land));
      } else if (t < T.leave) {
        x = bowlX;
        var land = seg(t, T.land, T.land + 0.16);
        P.squash = 1 - 0.1 * Math.sin(Math.PI * land);
        P.arm = t < 3.6 ? lerp(-Math.PI * 1.1, -2 * Math.PI + 0.35, ease(seg(t, T.land, 3.42))) : null;
        P.lean = STAND.lean + 0.25 * Math.sin(Math.PI * seg(t, 3.15, 3.75)); // stands tall, leans into the follow-through
        // watch the ball sail over
        var look = ease(seg(t, T.hit + 0.05, T.hit + 0.6)) * (1 - ease(seg(t, 5.2, 5.6)));
        P.head = -0.5 * look; P.lean -= 0.12 * look;
      } else {
        flip = true;
        var tq = t - T.leave, hp2 = hopPose((tq % HOP) / HOP, false);
        x = bowlX - tq * 185 * s; y = ground - hp2.h * 34 * s;
        P.lean = hp2.lean; P.leg = hp2.leg; P.foot = hp2.foot; P.squash = hp2.squash; P.tail = hp2.tail;
      }
      return { x: x, y: y, P: P, flip: flip };
    }
    function bState(t) {
      var Q = { a: 0.45, stride: 0, crouch: 1 };
      Q.crouch = 1 - 0.15 * Math.sin(t * 2.2) * (t < 3.3 ? 1 : 0); // settles into the crease
      if (t >= 3.45 && t < 3.92) Q.a = lerp(0.45, -2.7, ease(seg(t, 3.45, 3.92)));
      else if (t >= 3.92 && t < T.hit) Q.a = lerp(-2.7, hitQ.a, ease(seg(t, 3.92, T.hit)));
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
