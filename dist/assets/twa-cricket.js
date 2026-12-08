/* TWA homepage, Boxing Day: a kangaroo bounds in and bowls, the batsman steps out and hits it for six
   (slow motion and a hit-stop on contact), the kangaroo turns to watch it sail away, ears drooping, and hops off.
   Motion follows the classic animation principles: anticipation, squash and stretch, arcs, ease in/out,
   follow-through and overlapping action (springs on the tail, ears, head and bat) and secondary action. Silhouette style: solid cream figures, no outlines. Built to stay smooth: small layers, sprites redrawn
   only where the characters are, time-based motion and springs, no sudden changes of speed.
   Plays every 30 seconds when staff switch it on (Admin → Site settings), unless the visitor turns holiday
   effects off or prefers reduced motion. ?fx=cricket on the homepage previews it once. */
(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  var timer = 0, playing = false;
  var INK = '#fff4dc', CREAM = '255,244,220', BALL = '#d0142f'; // solid cream silhouettes, like Santa's sleigh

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
  function cut() {} // figures are fully solid: no separation lines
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
    c.save(); c.translate(47, -105); c.rotate(P.ear || 0); c.translate(-47, 105);  // ears pivot at their base
    c.beginPath(); c.moveTo(42, -106); c.quadraticCurveTo(38, -116, 39, -124); c.quadraticCurveTo(46, -116, 48, -106); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(47, -106); c.quadraticCurveTo(50, -118, 55, -125); c.quadraticCurveTo(57, -114, 53, -104); c.closePath(); c.fill();
    cut(c, 1.2, function () { c.moveTo(43.5, -110); c.quadraticCurveTo(41.5, -116, 41, -120); });
    c.restore();
    c.beginPath(); c.moveTo(35, -99);
    c.bezierCurveTo(36, -105, 40, -108, 44, -108);
    c.quadraticCurveTo(48, -108, 53, -105);
    c.bezierCurveTo(60, -103, 67, -98, 71, -94);
    c.quadraticCurveTo(75, -91, 70, -88.5);
    c.bezierCurveTo(64, -87, 57, -86, 51, -85);
    c.lineTo(43, -91); c.closePath(); c.fill();
    c.restore();
    // arms: two short ones held in front of the chest, or the long bowling arm
    if (P.arm == null) { limb(c, 30, -72, 36, -62, 5, 4); limb(c, 36, -62, 32, -53, 4, 3); }
    else { var e = kArmEnd(P.arm, P.armLen); limb(c, 30, -76, e.x, e.y, 5.5, 3.8); ell(c, e.x, e.y, 3, 3); }
    limb(c, 27, -70, 31, -60, 4.4, 3.6); limb(c, 31, -60, 27, -52, 3.6, 2.8);
    cut(c, 1.3, function () { c.moveTo(25, -73); c.quadraticCurveTo(27, -64, 29, -58); });
    c.restore();
    kLeg(c, P, false);
    cut(c, 1.5, function () { c.save(); c.translate(HIP.x, HIP.y); c.rotate(P.leg); c.translate(-HIP.x, -HIP.y); c.ellipse(-3, -69, 13.5, 22.5, -0.55, -0.4, 1.9); c.restore(); });
    c.restore();
  }
  function kArmEnd(a, len) { len = len || 34; return { x: 30 + Math.sin(a) * len, y: -76 + Math.cos(a) * len }; }
  function kHand(P) { // bowling hand in the kangaroo's own frame (after lean, lift and squash)
    var e = rotAbout(kArmEnd(P.arm, P.armLen), HIP, P.lean);
    return { x: e.x / Math.sqrt(P.squash), y: (e.y - kLift(P)) * P.squash };
  }

  /* ---------- Batsman: side-on, faces right (mirrored on screen to face the bowler), feet at (0,0).
     Helmet, pads, gloves and a proper bat. Q = { a: bat angle from straight down (+ forward), stride, crouch 0..1 } */
  function bShoulder(Q) { return { x: 6 + Q.crouch * 3, y: -80 + Q.crouch * 6 }; }
  function bHands(Q) { var sh = bShoulder(Q), fwd = 9 * Math.max(0, Math.cos(Q.a)); return { x: sh.x + 3 + fwd + Math.sin(Q.a) * 29, y: sh.y + 5 + Math.cos(Q.a) * 27 }; } // arms reach out in front of the body
  function batsman(c, Q) {
    c.save(); if (Q.jump) c.translate(0, -Q.jump);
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
    limb(c, hip.x, hip.y + 2, sh.x - 1, sh.y + 6, 15, 18);
    // helmet with peak and a cut grille
    var hx = sh.x + 5, hy = sh.y - 11;
    ell(c, hx, hy, 10.5, 10.5);
    c.beginPath(); c.moveTo(hx + 3, hy - 6); c.lineTo(hx + 14, hy - 2.5); c.lineTo(hx + 5, hy - 1); c.closePath(); c.fill();
    c.fillRect(hx + 4, hy - 1, 6, 9);
    cut(c, 0.9, function () { c.moveTo(hx + 6, hy + 1); c.lineTo(hx + 6, hy + 7); c.moveTo(hx + 8.5, hy + 1); c.lineTo(hx + 8.5, hy + 7); });
    // two arms, each bent at the elbow, reaching from the shoulders to the gloves on the handle
    var h = bHands(Q);
    function arm(sx, sy, bend) {
      var mx = (sx + h.x) / 2, my = (sy + h.y) / 2, dx = h.x - sx, dy = h.y - sy, l = Math.hypot(dx, dy) || 1;
      var el = { x: mx - dy / l * bend, y: my + dx / l * bend };
      limb(c, sx, sy, el.x, el.y, 7.5, 6.5); limb(c, el.x, el.y, h.x, h.y, 6.5, 5.5);
    }
    arm(sh.x - 4, sh.y + 1, -6);   // back arm
    arm(sh.x + 2, sh.y + 3, 10);   // front arm
    ell(c, h.x, h.y, 5.2, 4.4, Q.a);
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
    var dpr = Math.min(window.devicePixelRatio || 1, 2), bdpr = Math.min(dpr, 1.5);
    // desktop: the right side of the screen, clear of the homepage headline and button; phones: centred, low down
    var s = small ? 0.29 : clamp(W / 2600, 0.46, 0.6); // small, so the scene stays a light touch on the page
    // Stand on the bottom edge of the homepage photo (where it meets the logo strip), in page coordinates,
    // so the scene scrolls with the page. Without a hero section, fall back to the bottom of the screen.
    var hero = document.querySelector('.hero'), pos = 'absolute', ground;
    W = document.documentElement.clientWidth || W;
    if (hero) ground = Math.round(hero.getBoundingClientRect().bottom + window.scrollY) - 1;
    else { pos = 'fixed'; ground = Math.round(H * (small ? 0.93 : 0.92)); }
    // The scene spans the page's content: the kangaroo stops where the content starts on the left,
    // the batsman (and his stumps) stand where it ends on the right.
    var edge = (function () {
      var e = document.querySelector('.hero-inner') || document.querySelector('main .wrap, .wrap');
      if (e) { var r = e.getBoundingClientRect(), cs = getComputedStyle(e), l = r.left + (parseFloat(cs.paddingLeft) || 0), rt = r.right - (parseFloat(cs.paddingRight) || 0); if (rt - l > 200) return [l, rt]; }
      return [W * 0.08, W * 0.92];
    })();
    var bowlX = edge[0] + 22 * s, batStumps = edge[1] - 4 * s, batX = batStumps - 30 * s, span = batX - bowlX;
    var bowlStumps = bowlX + 64 * s;
    // Three light layers: ground and figures only cover a band along the bottom; the figures' light outline and
    // glow are done by the GPU (CSS drop-shadow); the ball layer only clears where something was drawn.
    var top = Math.floor(ground - 215 * s), bandH = Math.ceil(ground - top + 14 * s);
    function mk(z, w, h, y, r, filter) {
      var el = document.createElement('canvas'); el.setAttribute('aria-hidden', 'true');
      el.width = Math.round(w * r); el.height = Math.round(h * r);
      el.style.cssText = 'position:' + pos + ';left:0;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px;pointer-events:none;z-index:' + z + ';will-change:transform,opacity' + (filter ? ';filter:' + filter : '');
      document.body.appendChild(el); return el;
    }
    var gcv = mk(30, W, bandH, top, dpr), fcv = mk(31, W, bandH, top, dpr);
    var bTop = pos === 'fixed' ? 0 : Math.max(0, ground - Math.max(H, 700)), bH = ground + 20 - bTop;  // ball layer: from well above the line down to it
    var bcv = mk(32, W, bH, bTop, bdpr);
    var gc = gcv.getContext('2d'), F = fcv.getContext('2d'), c = bcv.getContext('2d'), cvs = [gcv, fcv, bcv], dirty = null;
    // Each character is drawn into its own small sprite; only those small areas are redrawn each frame. The stumps are drawn once and reused.
    function sprite(w) { var a = document.createElement('canvas'); a.width = Math.ceil(w * dpr); a.height = Math.ceil(bandH * dpr); return { w: w, a: a, ac: a.getContext('2d') }; }
    function render(sp, left, draw) { // draw() paints in screen coordinates; left = screen x of the sprite's left edge
      var ac = sp.ac; ac.setTransform(1, 0, 0, 1, 0, 0); ac.clearRect(0, 0, sp.a.width, sp.a.height);
      ac.setTransform(dpr, 0, 0, dpr, -left * dpr, -top * dpr); ac.fillStyle = INK; ac.strokeStyle = INK; draw(ac);
      F.drawImage(sp.a, Math.round(left * dpr), 0);
    }
    var kSp = sprite(270 * s), bSp = sprite(150 * s), stSp = sprite(W);
    render(stSp, 0, function (x) { stumps(x, bowlStumps, ground, s); stumps(x, batStumps, ground, s); });
    var stumpsImg = document.createElement('canvas'); stumpsImg.width = fcv.width; stumpsImg.height = fcv.height;
    stumpsImg.getContext('2d').drawImage(fcv, 0, 0); F.clearRect(0, 0, fcv.width, fcv.height);

    /* Timing (seconds of animation time). Four hops in, a gather leap, the delivery, the shot, the reaction. */
    var HOP = 0.64, T = { gather: 2.56, land: 3.2, release: 3.44, bounce: 3.86, hit: 4.2, turn: 4.72, cheer: 5.05, droop: 5.45, leave: 6.15, fade: 8.1, end: 9.0 };
    var hopDist = 118 * s, startX = bowlX - 4.7 * hopDist; // early hops happen off screen; it bounds into view
    var hitA = 0.22, hitQ = { a: hitA, stride: 12, crouch: 1.05, jump: 0 }, hh = bHands(hitQ);
    var C = { x: batX - (hh.x + Math.sin(hitA) * 27) * s, y: ground + (hh.y + Math.cos(hitA) * 27) * s };
    var B = { x: lerp(bowlX, batX, 0.7), y: ground - 3 * s }, G = 1500 * s;
    var release = null, trail = [], dust = [], t = 0, last = 0, raf = 0, done = false, flags = {}, shake = 0;
    var easeIn = function (u) { u = clamp(u, 0, 1); return u * u * u; };
    var back = function (u) { u = clamp(u, 0, 1); var c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); }; // ease out with overshoot

    // Damped springs give the overlapping action: tail, ears, head and body lean lag and settle with a little overshoot.
    function spring(k, d, v0) { return { x: v0, v: 0, k: k, d: d }; }
    var SP = { lean: spring(240, 20, -0.3), tail: spring(70, 7, 0.3), ear: spring(85, 6, 0), head: spring(160, 16, 0), bat: spring(420, 30, 0.45),
      leg: spring(900, 52, -0.6), foot: spring(900, 52, 0.6), squash: spring(700, 34, 1), batA: spring(1600, 75, 0.45) };
    function stepSprings(targets, dt) {
      for (var n = 0; n < 4; n++) { var h = dt / 4; for (var key in targets) { var p = SP[key]; p.v += (p.k * (targets[key] - p.x) - p.d * p.v) * h; p.x += p.v * h; } }
    }
    function puff(x, y, n, spread, up) {
      for (var i = 0; i < n; i++) dust.push({ x: x + (Math.random() - 0.5) * spread * s, y: y, vx: (Math.random() - 0.5) * 70 * s, vy: -(12 + Math.random() * up) * s, life: 0, max: 0.45 + Math.random() * 0.5, r: (2 + Math.random() * 3.5) * s });
    }

    /* One hop, q in [0,1): stance (0–0.2) compress then push off on the toes; flight (0.2–1) on an arc,
       legs trailing back, then swinging forward to reach for the landing. */
    function hop(q, big) {
      var H = big ? 1.55 : 1;
      if (q < 0.2) {
        var u = q / 0.2, comp = Math.sin(Math.PI * Math.min(u * 1.25, 1));
        return { h: 0, travel: 0, squash: 1 - 0.15 * comp + (u > 0.8 ? 0.08 * (u - 0.8) / 0.2 : 0),
          lean: lerp(-0.38, -0.12, ease(u)), leg: lerp(-0.62, 0.5, easeIn(u)), foot: lerp(0.62, 1.25, easeIn(u)), vy: 0, land: u < 0.05 };
      }
      var f = (q - 0.2) / 0.8, swing = ease(seg(f, 0.45, 0.95));
      return { h: 4 * f * (1 - f) * H, travel: 0, squash: 1 + 0.07 * (1 - f) * (f < 0.5 ? 1 : 0.4),
        lean: lerp(-0.12, 0.12, f) - 0.25 * swing * f, leg: lerp(0.5, 0.62, Math.min(f * 3, 1)) - 1.24 * swing, foot: lerp(1.25, 0.62, swing),
        vy: (1 - 2 * f) * H };
    }

    function kTarget(t) {
      var P = { lean: -0.45, leg: -0.75, foot: 0.75, squash: 1, tail: 0.45, ear: 0, head: 0, arm: null }, x, h = 0, vy = 0, face = 1;
      if (t < T.gather) {
        var n = Math.floor(t / HOP), q = (t % HOP) / HOP, hp = hop(q, false);
        x = startX + (t / HOP - 0.05 * Math.sin(2 * Math.PI * q)) * hopDist; h = hp.h; vy = hp.vy;
        P.lean = hp.lean; P.leg = hp.leg; P.foot = hp.foot; P.squash = hp.squash; P.tail = 0.25 - hp.h * 0.18;
        P.ear = -0.18 - 0.25 * vy; // ears swept back by the run, pushed by the bounce
        if (q > 0.75 && n === 3) { var ab = ease(seg(q, 0.75, 1)); P.arm = lerp(0.09, -0.9, ab); P.armLen = lerp(23, 34, ab); } // anticipation: arm starts cocking back
      } else if (t < T.land) {                                         // gather leap: bigger, arm cocked back
        var q2 = (t - T.gather) / (T.land - T.gather), hp2 = hop(q2, true);
        x = startX + (4 + 0.7 * (q2 - 0.05 * Math.sin(2 * Math.PI * q2)) + 0.3 * q2 * 0) * hopDist; h = hp2.h; vy = hp2.vy;
        P.lean = hp2.lean - 0.1; P.leg = hp2.leg; P.foot = hp2.foot; P.squash = hp2.squash; P.tail = 0.2 - h * 0.15; P.ear = -0.25 - 0.25 * vy;
        P.arm = lerp(-0.9, -1.1, ease(q2)); P.armLen = 34;
      } else if (t < T.leave) {
        x = startX + 4.7 * hopDist;
        var imp = seg(t, T.land, T.land + 0.2);
        P.squash = 1 - 0.2 * Math.sin(Math.PI * Math.min(imp * 1.4, 1)) * (1 - imp * 0.3);  // landing impact
        P.leg = lerp(-0.62, -0.75, imp); P.foot = lerp(0.62, 0.75, imp);
        // delivery: rise and stretch up (anticipation), whip the arm over the top accelerating, follow through
        var whip = seg(t, T.land + 0.04, T.release + 0.2);
        if (t < T.release + 0.2) { P.arm = lerp(-1.1, -2 * Math.PI - 0.1, easeIn(whip) * 0.6 + ease(whip) * 0.4); P.armLen = 34; }
        else if (t < 3.82) { P.arm = lerp(-2 * Math.PI - 0.1, -2 * Math.PI - 0.55, ease(seg(t, T.release + 0.2, 3.82))); P.armLen = 34; }   // follow-through
        else if (t < 4.12) { var bk = ease(seg(t, 3.82, 4.12)); P.arm = lerp(-2 * Math.PI - 0.55, -2 * Math.PI + 0.09, bk); P.armLen = lerp(34, 23, bk); } // settles back to the tucked arm
        else P.arm = null;
        P.lean = t < T.release ? lerp(-0.42, -0.72, ease(seg(t, T.land, T.release - 0.04))) : lerp(-0.72, -0.05, back(seg(t, T.release - 0.04, T.release + 0.22)));
        if (t > 3.68) P.lean = lerp(-0.05, -0.45, ease(seg(t, 3.68, 3.98)));
        P.tail = 0.45 - 0.25 * Math.sin(Math.PI * seg(t, T.release - 0.1, 3.8));                    // tail lifts as a counterweight
        P.ear = -0.3 * Math.sin(Math.PI * seg(t, T.release - 0.15, 3.8));
        // reaction: looks up as the ball flies over, turns round to watch it go, ears droop, then sets off
        if (t > T.hit) {
          var up = ease(seg(t, T.hit + 0.05, T.turn));
          P.head = -0.9 * up; P.lean -= 0.15 * up; P.ear += 0.25 * up;
          if (t > T.turn) { face = -1; P.head = lerp(-0.9, -0.55, ease(seg(t, T.turn, T.turn + 0.3))); }
          var droop = ease(seg(t, T.droop, T.droop + 0.35));
          if (t > T.droop) { P.head = lerp(-0.55, 0.3, droop); P.ear = lerp(P.ear, -0.75, droop); P.lean = lerp(P.lean, -0.35, droop); P.tail = lerp(P.tail, 0.55, droop); }
          if (t > T.leave - 0.22) { var crouch = Math.sin(Math.PI * seg(t, T.leave - 0.22, T.leave)); P.squash = 1 - 0.14 * crouch; P.lean -= 0.1 * crouch; } // anticipation before hopping off
        }
      } else {
        face = -1;
        var tq = t - T.leave, n3 = Math.floor(tq / HOP), hp3 = hop((tq % HOP) / HOP, false);
        x = startX + 4.7 * hopDist - (tq / HOP - 0.05 * Math.sin(2 * Math.PI * ((tq % HOP) / HOP))) * hopDist * 1.05; h = hp3.h; vy = hp3.vy;
        P.lean = hp3.lean; P.leg = hp3.leg; P.foot = hp3.foot; P.squash = hp3.squash; P.tail = 0.25 - h * 0.18; P.ear = -0.18 - 0.25 * vy; P.head = 0.1;
      }
      return { x: x, h: h, vy: vy, P: P, face: face };
    }
    // turning round reads as a quick squash through side-on (scale x passes through zero)
    function faceScale(t) { if (t < T.turn) return 1; var u = seg(t, T.turn, T.turn + 0.2); return u >= 1 ? -1 : Math.cos(Math.PI * ease(u)); }

    function bTarget(t) {
      var Q = { a: 0.45, stride: 0, crouch: 1, jump: 0 };
      if (t < 3.0) { // waiting: breathing and tapping the bat
        Q.crouch = 1 + 0.04 * Math.sin(t * 2.4);
        var tap = (t % 0.95) / 0.95; Q.a = 0.45 - 0.22 * Math.sin(Math.PI * Math.min(tap * 2.2, 1)) * (tap < 0.46 ? 1 : 0);
      } else if (t < 3.3) { Q.a = lerp(0.45, 0.25, ease(seg(t, 3.0, 3.25))); Q.stride = -3 * Math.sin(Math.PI * seg(t, 3.15, 3.4)); } // ready, trigger step
      else if (t < 3.9) { Q.a = lerp(0.25, -2.75, ease(seg(t, 3.3, 3.86))); Q.crouch = lerp(1, 1.1, ease(seg(t, 3.3, 3.8))); }  // backlift
      else if (t < T.hit) { Q.a = lerp(-2.75, hitA, easeIn(seg(t, 3.9, T.hit))); Q.crouch = 1.1 - 0.05 * seg(t, 3.9, T.hit); } // downswing, accelerating
      else if (t < T.cheer) { Q.a = lerp(hitA, 2.8, back(seg(t, T.hit, T.hit + 0.3))); Q.crouch = lerp(1.05, 0.6, ease(seg(t, T.hit, T.hit + 0.4))); } // follow-through, overshoot
      else { // celebration: a little jump, bat raised and pumped
        var u = seg(t, T.cheer, T.cheer + 0.3);
        Q.a = lerp(2.8, 3.12, ease(u)) + (t > 5.5 ? Math.sin((t - 5.5) * 9) * 0.12 * (1 - seg(t, 6.4, 7)) : 0);
        Q.crouch = lerp(0.6, 0, ease(u)) - 0.15 * Math.sin(Math.PI * seg(t, T.cheer + 0.05, T.cheer + 0.4));
        Q.jump = 10 * Math.max(0, Math.sin(Math.PI * seg(t, T.cheer + 0.12, T.cheer + 0.47)));
      }
      Q.stride += t < T.cheer ? 12 * ease(seg(t, 3.62, 3.98)) : 12 * (1 - ease(seg(t, T.cheer, T.cheer + 0.35)));
      return Q;
    }

    // Ball: real gravity arcs between release, bounce and the bat, then hit for six
    function arc(p0, p1, dur, u) { var tt = u * dur, vy0 = (p1.y - p0.y - 0.5 * G * dur * dur) / dur; return { x: lerp(p0.x, p1.x, u), y: p0.y + vy0 * tt + 0.5 * G * tt * tt, vx: (p1.x - p0.x) / dur, vy: vy0 + G * tt }; }
    function ball(t) {
      if (!release || t < T.release) return null;
      if (t < T.bounce) { var a1 = arc(release, B, T.bounce - T.release, seg(t, T.release, T.bounce)); a1.air = 1 - seg(t, T.release, T.bounce); return a1; }
      if (t < T.hit) { var a2 = arc(B, C, T.hit - T.bounce, seg(t, T.bounce, T.hit)); a2.air = 0.3; a2.squash = t - T.bounce < 0.035; return a2; }
      var k = t - T.hit, vx = -span * 0.9, vy = -H * 1.15, g = H * 0.8, drag = Math.exp(-0.25 * k);
      return { x: C.x + vx * k * drag, y: C.y + vy * k + 0.5 * g * k * k, vx: vx, vy: vy + g * k, air: 1, hit: true, grow: 1 + Math.min(k * 0.35, 0.5) };
    }
    var lastStance = -1;
    function frame(now) {
      if (!last) last = now;
      var real = Math.min((now - last) / 1000, 0.1); last = now;
      // smooth slow motion around the shot (a bell curve, no sudden changes of speed)
      var slow = 1 - 0.68 * Math.exp(-Math.pow((t - T.hit) / 0.14, 2)), dt = real * slow;
      t += dt;
      if (!flags.hit && t >= T.hit) { flags.hit = 1; shake = 1; }
      shake = Math.max(0, shake - real * 3.2);
      var alpha = Math.min(seg(t, 0, 0.5), 1 - seg(t, T.fade, T.end));
      for (var ci = 0; ci < 3; ci++) cvs[ci].style.opacity = alpha.toFixed(3);
      var sx = shake > 0 ? Math.sin(t * 90) * 2.2 * s * shake * shake : 0, sy = shake > 0 ? Math.cos(t * 75) * 1.4 * s * shake * shake : 0;

      var K = kTarget(t), Q = bTarget(t);
      stepSprings({ lean: K.P.lean, tail: K.P.tail + 0.06 * K.vy, ear: K.P.ear, head: K.P.head, leg: K.P.leg, foot: K.P.foot, squash: K.P.squash, batA: Q.a }, Math.max(dt, 0.0001));
      var P = K.P; P.lean = SP.lean.x; P.tail = SP.tail.x; P.ear = SP.ear.x; P.head = SP.head.x; P.leg = SP.leg.x; P.foot = SP.foot.x; P.squash = SP.squash.x;
      Q.a = SP.batA.x; // the bat rides a stiff spring: smooth, with a little whip on the follow-through
      var kx = K.x, ky = ground - K.h * 36 * s, fs = faceScale(t);

      // --- ground band: pitch, creases, contact shadows, dust ---
      gc.setTransform(dpr, 0, 0, dpr, sx * dpr, (sy - top) * dpr);
      gc.clearRect(-20, top - 20, W + 40, bandH + 40);
      gc.fillStyle = 'rgba(' + CREAM + ',.10)';
      gc.fillRect(bowlStumps - 8 * s, ground - 1, batStumps - bowlStumps + 16 * s, 3);
      gc.strokeStyle = 'rgba(' + CREAM + ',.35)'; gc.lineWidth = 1.2;
      gc.beginPath(); gc.moveTo(bowlX - 170 * s, ground + 1); gc.lineTo(batX + 80 * s, ground + 1);
      gc.moveTo(bowlStumps + 16 * s, ground - 4 * s); gc.lineTo(bowlStumps + 16 * s, ground + 5 * s);
      gc.moveTo(batX - 18 * s, ground - 4 * s); gc.lineTo(batX - 18 * s, ground + 5 * s); gc.stroke();
      gc.fillStyle = 'rgba(5,12,28,' + (0.38 / (1 + K.h * 1.6)).toFixed(3) + ')';
      gc.beginPath(); gc.ellipse(kx - 4 * s * fs, ground + 1.5, 34 * s / (1 + K.h * 0.5), 3.2 * s, 0, 0, Math.PI * 2); gc.fill();
      gc.fillStyle = 'rgba(5,12,28,' + (0.32 / (1 + Q.jump * 0.08)).toFixed(3) + ')';
      gc.beginPath(); gc.ellipse(batX - 2 * s, ground + 1.5, 22 * s, 2.8 * s, 0, 0, Math.PI * 2); gc.fill();
      var stance = t < T.gather ? Math.floor(t / HOP) * 10 + ((t % HOP) / HOP < 0.2 ? 1 : 0) : t < T.land ? 99 : t < T.leave ? 100 : 200 + Math.floor((t - T.leave) / HOP) * 10 + (((t - T.leave) % HOP) / HOP < 0.2 ? 1 : 0);
      if (stance !== lastStance) { if (stance % 10 === 1 || stance === 100) puff(kx + 10 * s * fs, ground, stance === 100 ? 12 : 6, 34, stance === 100 ? 34 : 24); lastStance = stance; }
      if (!flags.bounce && t >= T.bounce) { flags.bounce = 1; puff(B.x, ground, 10, 12, 38); }
      if (!flags.stride && t >= 3.96) { flags.stride = 1; puff(batX - 24 * s, ground, 5, 16, 14); }
      if (!flags.jump && t >= T.cheer + 0.47) { flags.jump = 1; puff(batX, ground, 6, 26, 16); }
      for (var i = dust.length - 1; i >= 0; i--) {
        var d = dust[i]; d.life += dt;
        if (d.life >= d.max) { dust.splice(i, 1); continue; }
        d.vy += 40 * s * dt; d.vx *= 1 - 1.5 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
        var f = 1 - d.life / d.max;
        gc.fillStyle = 'rgba(' + CREAM + ',' + (0.42 * f).toFixed(3) + ')';
        gc.beginPath(); gc.arc(d.x, Math.min(d.y, ground), d.r * (1.5 - 0.5 * f), 0, Math.PI * 2); gc.fill();
      }

      // --- figures: stumps (drawn once), then the batsman and kangaroo sprites with their outline and glow ---
      fcv.style.transform = shake > 0 ? 'translate(' + sx.toFixed(2) + 'px,' + sy.toFixed(2) + 'px)' : '';
      F.setTransform(1, 0, 0, 1, 0, 0); F.clearRect(0, 0, fcv.width, fcv.height);
      F.drawImage(stumpsImg, 0, 0);
      render(bSp, batX - 75 * s, function (x) { x.translate(batX, ground); x.scale(-s, s); batsman(x, Q); });
      if (!release && t >= T.release && P.arm != null) { var hd = kHand(P); release = { x: kx + hd.x * s, y: ky + hd.y * s }; }
      render(kSp, kx - 135 * s, function (x) { x.translate(kx, ky); x.scale(s * fs, s); kangaroo(x, P); });

      // --- ball layer: clear only last frame's area ---
      c.setTransform(bdpr, 0, 0, bdpr, 0, -bTop * bdpr);
      if (dirty) c.clearRect(dirty[0] - 4, dirty[1] - 4, dirty[2] - dirty[0] + 8, dirty[3] - dirty[1] + 8);
      var box = [1e9, 1e9, -1e9, -1e9]; function grow(x, y, r) { box[0] = Math.min(box[0], x - r); box[1] = Math.min(box[1], y - r); box[2] = Math.max(box[2], x + r); box[3] = Math.max(box[3], y + r); }
      c.setTransform(bdpr, 0, 0, bdpr, sx * bdpr, (sy - bTop) * bdpr);
      var b = ball(t);
      if (b && b.y > bTop - 80) {
        if (!b.hit) {
          var hgt = Math.max(0, ground - b.y) / (60 * s);
          c.fillStyle = 'rgba(5,12,28,' + (0.3 / (1 + hgt * 2)).toFixed(3) + ')';
          c.beginPath(); c.ellipse(b.x, ground + 1, 5 * s / (1 + hgt * 0.6), 1.6 * s, 0, 0, Math.PI * 2); c.fill(); grow(b.x, ground, 8 * s);
        }
        // streak covers a fixed slice of time, so it looks the same at any frame rate
        trail.push({ x: b.x, y: b.y, t: t }); while (trail.length && t - trail[0].t > (b.hit ? 0.22 : 0.05)) trail.shift();
        for (var j = 1; j < trail.length; j++) {
          c.strokeStyle = 'rgba(' + CREAM + ',' + ((b.hit ? 0.5 : 0.25) * j / trail.length).toFixed(3) + ')';
          c.lineWidth = 3 * s * j / trail.length; c.lineCap = 'round';
          c.beginPath(); c.moveTo(trail[j - 1].x, trail[j - 1].y); c.lineTo(trail[j].x, trail[j].y); c.stroke(); grow(trail[j - 1].x, trail[j - 1].y, 4 * s);
        }
        var spd = Math.hypot(b.vx, b.vy), ang = Math.atan2(b.vy, b.vx), r0 = 4.4 * s * (b.grow || 1);
        var st = b.squash ? 0.6 : 1 + Math.min(spd / (2400 * s), 0.45);
        c.save(); c.translate(b.x, b.y); c.rotate(b.squash ? 0 : ang);
        c.shadowColor = 'rgba(255,90,90,.8)'; c.shadowBlur = 7;
        c.fillStyle = BALL; c.beginPath(); c.ellipse(0, 0, r0 * (b.squash ? 1.4 : st), r0 * (b.squash ? 0.6 : 1 / Math.sqrt(st)), 0, 0, Math.PI * 2); c.fill();
        c.restore(); grow(b.x, b.y, r0 * 2 + 10);
      }
      var fl = seg(t, T.hit, T.hit + 0.06) * (1 - seg(t, T.hit + 0.06, T.hit + 0.3));
      if (fl > 0) { // the crack of the bat
        c.strokeStyle = 'rgba(' + CREAM + ',' + fl.toFixed(3) + ')'; c.lineWidth = 2.2; c.lineCap = 'round';
        for (var r = 0; r < 9; r++) { var an = r * Math.PI * 2 / 9 + 0.2, q0 = 7 * s, q1 = (14 + 12 * (1 - fl)) * s; c.beginPath(); c.moveTo(C.x + Math.cos(an) * q0, C.y + Math.sin(an) * q0); c.lineTo(C.x + Math.cos(an) * q1, C.y + Math.sin(an) * q1); c.stroke(); }
        grow(C.x, C.y, 30 * s);
      }
      dirty = box[2] > box[0] ? [box[0] - 6 * s, box[1] - 6 * s, box[2] + 6 * s, box[3] + 6 * s] : null;

      if (t >= T.end || !allowed()) { finish(); return; }
      raf = requestAnimationFrame(frame);
    }
    function finish() {
      if (done) return; done = true;
      cancelAnimationFrame(raf); cvs.forEach(function (el) { el.remove(); }); playing = false; window.TWAPreviewFx = null;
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
