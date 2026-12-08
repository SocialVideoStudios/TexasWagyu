/* TWA homepage, Boxing Day: a kangaroo bounds in and bowls to a batsman. Each delivery ends differently (random):
   a six that bounces around the headline lettering, bowled with the stumps flying, a leaping catch just missed,
   or a catch taken. The characters react: victory hops, drooping ears and a tail thump, a slump, a relieved lean on the bat.
   Motion follows the classic animation principles: anticipation, squash and stretch, arcs, ease in/out,
   follow-through and overlapping action (springs on the tail, ears, head and bat) and secondary action. Silhouette style: solid cream figures, no outlines. Built to stay smooth: small layers, sprites redrawn
   only where the characters are, time-based motion and springs, no sudden changes of speed.
   Plays every 30 seconds when staff switch it on (Admin → Site settings), unless the visitor turns holiday
   effects off or prefers reduced motion. ?fx=cricket on the homepage previews it once. */
(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  var timer = 0, playing = false, lastOutcome = null;
  var EVERY = 5000; // TEMPORARY while reviewing: replay every 5 seconds (normally 30000)
  var previewing = false; try { previewing = new URLSearchParams(location.search).get('fx') === 'cricket'; } catch (e) {}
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
      if (window.TWAScene && window.TWAScene !== 'cricket') { schedule(2500); return; } // another scene is on: wait for it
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
    c.save(); c.translate(HIP.x, HIP.y); c.rotate(P.leg + (far ? 0.12 * (P.air || 0) : 0)); c.translate(-HIP.x, -HIP.y); // both feet stay together on the ground; they part slightly in the air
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
    if (P.arm2 == null) { limb(c, 27, -70, 31, -60, 4.4, 3.6); limb(c, 31, -60, 27, -52, 3.6, 2.8); }
    else { var e2 = kArmEnd(P.arm2, 31); limb(c, 26, -73, e2.x - 4, e2.y + 3, 5, 3.6); ell(c, e2.x - 4, e2.y + 3, 2.8, 2.8); }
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
    if (Q.gait) {
      /* walking or running. Walk: hip highest as the legs pass, heel strikes, knee bends only in the swing.
         Run: hip lowest as a foot lands, high knee drive and a back-kick, a little flight. */
      var g = Q.gait, run = g.run, sn = Math.sin(g.ph);
      var bob = run ? -3.2 * Math.abs(sn) + 1.2 : -2.2 * (1 - Math.abs(sn));
      hip = { x: 0, y: -48 + (run ? 3 : 1) + bob };
      Q._bob = bob;
      for (var li = 1; li >= 0; li--) {
        var ph = g.ph + li * Math.PI, sw = Math.cos(ph);                      // sw > 0: this leg is swinging forward
        var th = Math.sin(ph) * g.amp + (run && sw > 0 ? 0.25 * sw : 0);       // knee drive when running
        var bend = sw > 0 ? Math.pow(sw, 1.4) * (run ? 1.7 : 0.75) : (run ? 0.12 : 0.05);
        if (run && sw < 0 && Math.sin(ph) < 0) bend += 0.9 * Math.pow(-sw, 2) * -Math.sin(ph); // back-kick as it leaves the ground
        var kn = { x: hip.x + Math.sin(th) * 23, y: hip.y + Math.cos(th) * 23 }, sa = th - bend;
        var ft = { x: kn.x + Math.sin(sa) * 23, y: Math.min(kn.y + Math.cos(sa) * 23, 0) };
        limb(c, hip.x, hip.y, kn.x, kn.y, 14, 11); limb(c, kn.x, kn.y - 2, ft.x, ft.y - 3, 12, 9.5);
        var heel = !run && sw > 0.3 ? -0.25 : run && sw < 0 ? 0.2 : 0;              // heel strike when walking, toes when running
        c.save(); c.translate(ft.x + 3, ft.y - 2); c.rotate(heel); c.beginPath(); c.ellipse(0, 0, 6.5, 3, 0, 0, Math.PI * 2); c.fill(); c.restore();
      }
    } else {
    var bk = { x: -7, y: -26 + k * 2 }, fk = { x: 10 + Q.stride * 0.6, y: -27 + k * 3 };
    // legs: thighs, then pads (wider) down to the boots
    limb(c, hip.x - 3, hip.y, bk.x, bk.y, 14, 11); limb(c, bk.x, bk.y - 3, -12, -4, 12, 9.5);
    limb(c, hip.x + 3, hip.y, fk.x, fk.y, 14, 11); limb(c, fk.x, fk.y - 3, fx, -4, 12, 9.5);
    cut(c, 1.1, function () { c.moveTo(fk.x - 2, fk.y + 4); c.lineTo(fx - 2, -8); });
    c.beginPath(); c.moveTo(-18, 0); c.lineTo(-17, -5); c.lineTo(-7, -6); c.lineTo(-5, 0); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(fx - 4, 0); c.lineTo(fx - 4, -6); c.lineTo(fx + 6, -5); c.quadraticCurveTo(fx + 9, -2, fx + 8, 0); c.closePath(); c.fill();
    }
    // upper body (torso, head, arms, bat) can lean forward from the hip
    c.save(); if (Q.lean) { c.translate(hip.x, hip.y); c.rotate(Q.lean); c.translate(-hip.x, -hip.y); }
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
    if (Q.gait) {
      // free arm swings opposite the legs (pumps when running); the other hand carries the bat at his side
      var g2 = Q.gait, fa = -Math.sin(g2.ph) * (g2.run ? 1.0 : 0.45), fl = g2.run ? 1.5 : 0.35;
      var se = { x: sh.x - 3 + Math.sin(fa) * 14, y: sh.y + 2 + Math.cos(fa) * 14 }, he = { x: se.x + Math.sin(fa + fl) * 13, y: se.y + Math.cos(fa + fl) * 13 };
      limb(c, sh.x - 3, sh.y + 2, se.x, se.y, 7.5, 6.5); limb(c, se.x, se.y, he.x, he.y, 6.5, 5.5); ell(c, he.x, he.y, 4.2, 3.8);
      var ca = (g2.run ? 0.35 : 0.15) * Math.sin(g2.ph), cbx = sh.x + 2 + Math.sin(ca) * 13, cby = sh.y + 3 + Math.cos(ca) * 13;
      h = { x: cbx + Math.sin(ca + 0.4) * 12, y: cby + Math.cos(ca + 0.4) * 12 };
      limb(c, sh.x + 2, sh.y + 3, cbx, cby, 7.5, 6.5); limb(c, cbx, cby, h.x, h.y, 6.5, 5.5);
    } else {
      arm(sh.x - 4, sh.y + 1, -6);   // back arm
      arm(sh.x + 2, sh.y + 3, 10);   // front arm
    }
    ell(c, h.x, h.y, 5.2, 4.4, Q.a);
    // bat: handle, shoulders, blade, rounded toe
    c.save(); c.translate(h.x, h.y); c.rotate(-Q.a);
    c.fillRect(-1.4, 0, 2.8, 11);
    c.beginPath(); c.moveTo(-3.6, 11); c.lineTo(3.6, 11); c.lineTo(4, 37); c.quadraticCurveTo(0, 40, -4, 37); c.closePath(); c.fill();
    c.restore();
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

  /* Front-on views, used in the middle of a turn (side view narrows → front view → opens into the other side). */
  function kangarooFront(c, P) {
    c.save(); c.scale(1 / Math.sqrt(P.squash), P.squash);
    c.beginPath(); c.moveTo(9, -14); c.quadraticCurveTo(26, -10, 34, -3); c.quadraticCurveTo(26, -4, 8, -8); c.closePath(); c.fill(); // tail peeking out behind
    ell(c, -9, -2.5, 6.5, 3.2); ell(c, 9, -2.5, 6.5, 3.2);                                   // feet pointing at you
    ell(c, 0, -28, 21, 25);                                                                // haunches
    ell(c, 0, -60, 15.5, 25);                                                              // body
    c.save(); c.translate(0, -88); c.rotate((P.head || 0) * 0.25);
    ell(c, 0, -6, 10, 11); ell(c, 0, 1, 6.5, 5.5);                                         // head and snout
    c.beginPath(); c.moveTo(-5, -14); c.quadraticCurveTo(-17, -25, -17, -36); c.quadraticCurveTo(-8, -28, -1, -16); c.closePath(); c.fill(); // ears
    c.beginPath(); c.moveTo(5, -14); c.quadraticCurveTo(17, -25, 17, -36); c.quadraticCurveTo(8, -28, 1, -16); c.closePath(); c.fill();
    c.restore();
    if (P.arm != null && P.arm < -2.5 * Math.PI) { limb(c, 9, -72, 15, -104, 5, 3.6); ell(c, 15, -105, 3, 3); }   // holding the ball up
    else limb(c, 9, -72, 11, -55, 4.5, 3.4);
    limb(c, -9, -72, -11, -55, 4.5, 3.4);
    c.restore();
  }
  function batsmanFront(c, Q) {
    c.save(); if (Q.jump) c.translate(0, -Q.jump);
    var dip = Q._dip || 0; c.translate(0, dip);
    ell(c, -9, -2, 6, 3); ell(c, 9, -2, 6, 3);
    limb(c, -6, -48, -9, -5, 13, 11); limb(c, 6, -48, 9, -5, 13, 11);                     // pads
    limb(c, 0, -50, 0, -77, 23, 27);                                                         // chest
    ell(c, 0, -89, 10.5, 10.5); c.fillRect(-7, -90, 14, 10);                               // helmet and grille
    limb(c, -13, -76, -16, -52, 7.5, 6.5); limb(c, 13, -76, 16, -52, 7.5, 6.5);
    ell(c, 16, -51, 4.6, 4); c.fillRect(14.6, -51, 2.8, 9); c.fillRect(12.4, -42, 7.2, 26);   // bat held at his side
    c.restore();
  }
  // where a turn is at: u 0→1, from facing f0 to -f0. Returns { front, sx }
  function turnView(u, f0) {
    if (u < 0.38) return { front: false, sx: f0 * lerp(1, 0.42, ease(u / 0.38)) };
    if (u < 0.62) return { front: true, sx: 0.82 + 0.18 * Math.sin(Math.PI * (u - 0.38) / 0.24) };
    return { front: false, sx: -f0 * lerp(0.42, 1, ease((u - 0.62) / 0.38)) };
  }

  // st = { ang: [3 stump angles], bails: [{ on, x, y, r }] } — bails in world coordinates once knocked off
  function stumpsDyn(c, x, y, s, st) {
    c.save(); c.strokeStyle = INK; c.lineCap = 'butt'; c.lineWidth = 2.4 * s;
    for (var i = -1; i <= 1; i++) { var a = st.ang[i + 1], bx = x + i * 4.2 * s; c.beginPath(); c.moveTo(bx, y); c.lineTo(bx + Math.sin(a) * 31 * s, y - Math.cos(a) * 31 * s); c.stroke(); }
    c.lineWidth = 2 * s;
    st.bails.forEach(function (b, k) {
      if (b.on) { c.beginPath(); c.moveTo(x + (k ? 0.5 : -6.5) * s, y - 32.5 * s); c.lineTo(x + (k ? 6.5 : -0.5) * s, y - 32.5 * s); c.stroke(); }
      else { c.save(); c.translate(b.x, b.y); c.rotate(b.r); c.beginPath(); c.moveTo(-3 * s, 0); c.lineTo(3 * s, 0); c.stroke(); c.restore(); }
    });
    c.restore();
  }

  function play() {
    if (playing || !allowed()) return;
    if (window.TWAScene && window.TWAScene !== 'cricket') { schedule(2500); return; }
    playing = true; window.TWAScene = 'cricket';
    var W = window.innerWidth, H = window.innerHeight, small = W < 820;
    var dpr = Math.min(window.devicePixelRatio || 1, 2), bdpr = Math.min(dpr, 1.5);
    // desktop: the right side of the screen, clear of the homepage headline and button; phones: centred, low down
    var s = small ? 0.29 : clamp(W / 2600, 0.46, 0.6); // small, so the scene stays a light touch on the page
    // Stand on the bottom edge of the homepage photo (where it meets the logo strip), in page coordinates,
    // so the scene scrolls with the page. Without a hero section, fall back to the bottom of the screen.
    var hero = document.querySelector('.hero'), pos = 'absolute', ground;
    W = document.documentElement.clientWidth || W;
    // Stand on the photo's bottom edge when it's in view; if it's below the window (or scrolled away),
    // stand just above the bottom of the window instead, so it's always visible.
    var viewBottom = window.scrollY + H - 8;
    if (hero) {
      var hb = Math.round(hero.getBoundingClientRect().bottom + window.scrollY) - 1;
      ground = hb <= viewBottom && hb >= window.scrollY + 140 ? hb : Math.round(viewBottom);
    } else { pos = 'fixed'; ground = Math.round(H * (small ? 0.93 : 0.92)); }
    // The scene spans the page's content: the kangaroo stops where the content starts on the left,
    // the batsman (and his stumps) stand where it ends on the right.
    var edge = (function () {
      var e = document.querySelector('.hero-inner') || document.querySelector('main .wrap, .wrap');
      if (e) { var r = e.getBoundingClientRect(), cs = getComputedStyle(e), l = r.left + (parseFloat(cs.paddingLeft) || 0), rt = r.right - (parseFloat(cs.paddingRight) || 0); if (rt - l > 200) return [l, rt]; }
      return [W * 0.08, W * 0.92];
    })();
    // keep clear of anything floating over the bottom corners (e.g. the Cart button)
    (function () {
      var gy = ground - window.scrollY; // ground line in window coordinates
      function check(el, inOverlay) {     // floating buttons, including ones inside full-screen overlays (the site host's Cart button)
        var cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return;
        if (!inOverlay && cs.position !== 'fixed') return;
        var r = el.getBoundingClientRect(); if (r.width < 20 || r.height < 20 || r.width > W * 0.5) return;
        if (r.top < gy + 4 && r.bottom > gy - 90) {                  // overlaps the strip the figures stand in
          if (r.left > W * 0.55) edge[1] = Math.min(edge[1], r.left - 14);
          else if (r.right < W * 0.45) edge[0] = Math.max(edge[0], r.right + 14);
        }
      }
      Array.prototype.forEach.call(document.querySelectorAll('body *'), function (el) {
        check(el, false);
        if (el.shadowRoot) Array.prototype.forEach.call(el.shadowRoot.querySelectorAll('button, a, [role=button]'), function (x) { check(x, true); });
      });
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
    render(stSp, 0, function (x) { stumps(x, bowlStumps, ground, s); });       // bowler's stumps never move: draw once
    var stumpsImg = document.createElement('canvas'); stumpsImg.width = fcv.width; stumpsImg.height = fcv.height;
    stumpsImg.getContext('2d').drawImage(fcv, 0, 0); F.clearRect(0, 0, fcv.width, fcv.height);
    var wicket = { ang: [0, 0, 0], av: [0, 0, 0], bails: [{ on: true }, { on: true }] };

    /* ---------- How this delivery ends (random, never the same twice running) ----------
       six: hit into the headline, bounces around the lettering; bowled: stumps fly; miss: the kangaroo leaps for
       the catch and just misses; caught: it takes it. ?fx=cricket&end=bowled previews a particular ending. */
    var forced = null; try { forced = new URLSearchParams(location.search).get('end'); } catch (e) {}
    var OUT = forced && /^(six|bowled|miss|caught)$/.test(forced) ? forced : (function () {
      var pool = [['six', 35], ['bowled', 25], ['miss', 25], ['caught', 15]].filter(function (o) { return o[0] !== lastOutcome; });
      var tot = pool.reduce(function (a, o) { return a + o[1]; }, 0), r = Math.random() * tot;
      for (var k = 0; k < pool.length; k++) { r -= pool[k][1]; if (r <= 0) return pool[k][0]; } return pool[0][0];
    })();
    lastOutcome = OUT;
    var T = { gather: 2.56, land: 3.2, release: 3.44, bounce: 3.86, hit: 4.2 };
    if (OUT === 'six') Object.assign(T, { turn: 4.75, cheer: 5.05, droop: 5.5, thump: 5.9, leave: 6.35, fade: 9.2, end: 10 });
    if (OUT === 'bowled') Object.assign(T, { party: 4.45, slump: 4.55, leave: 6.2, fade: 7.9, end: 8.7 });
    if (OUT === 'miss') Object.assign(T, { crouch: 4.6, leap: 4.78, catchAt: 5.14, land: 3.2, down: 5.52, turn: 5.72, droop: 6.05, thump: 6.45, relief: 5.45, leave: 6.95, fade: 8.8, end: 9.6 });
    if (OUT === 'caught') Object.assign(T, { crouch: 4.6, leap: 4.78, catchAt: 5.14, down: 5.52, party: 5.75, slump: 5.3, leave: 7.1, fade: 8.8, end: 9.6 });
    T.kfade = 1e9; // (set to a time to have the kangaroo fade out where it stands instead of hopping off)

    /* ---------- Kangaroo feet are planted: while a foot is down, the toe stays put and the body pivots over it;
       all the forward travel happens in the air (that's what stops it looking like it slips). ---------- */
    var HOP = 0.512, NH = 5, D = 150 * s;   // five quick hops (≈2 per second), about 2½ body lengths each
    function toeX(P) { return rotAbout({ x: HEEL.x + Math.cos(P.foot) * FOOT, y: HEEL.y + Math.sin(P.foot) * FOOT }, HIP, P.leg).x / Math.sqrt(P.squash); }
    var STAND = { lean: -0.45, leg: -0.75, foot: 0.75, squash: 1 };
    var hitA = 0.22, hitQ = { a: hitA, stride: 12, crouch: 1.05, jump: 0 }, hh = bHands(hitQ);
    var C = { x: batX - (hh.x + Math.sin(hitA) * 27) * s, y: ground + (hh.y + Math.cos(hitA) * 27) * s };
    var B = { x: lerp(bowlX, batX, 0.7), y: ground - 3 * s }, G = 1500 * s, GB = H * 0.85;
    var WK = { x: batStumps - 1 * s, y: ground - 17 * s };   // where a bowled ball hits the stumps
    var release = null, trail = [], dust = [], t = 0, last = 0, raf = 0, done = false, flags = {}, shake = 0, BS = null, bR = Math.max(4.4 * s, 3.2);
    var easeIn = function (u) { u = clamp(u, 0, 1); return u * u * u; };
    var back = function (u) { u = clamp(u, 0, 1); var c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };

    // Springs for overlapping action: tail, ears, head, body lean and bat lag and settle.
    function spring(k, d, v0) { return { x: v0, v: 0, k: k, d: d }; }
    var SP = { lean: spring(240, 20, -0.3), tail: spring(70, 7, 0.3), ear: spring(85, 6, 0), head: spring(160, 16, 0), batA: spring(1600, 75, 0.45), blean: spring(160, 18, 0) };
    function stepSprings(targets, dt) { for (var n = 0; n < 4; n++) { var h = dt / 4; for (var key in targets) { var p = SP[key]; p.v += (p.k * (targets[key] - p.x) - p.d * p.v) * h; p.x += p.v * h; } } }
    function puff(x, y, n, spread, up) {
      for (var i = 0; i < n; i++) dust.push({ x: x + (Math.random() - 0.5) * spread * s, y: y, vx: (Math.random() - 0.5) * 70 * s, vy: -(12 + Math.random() * up) * s, life: 0, max: 0.45 + Math.random() * 0.5, r: (2 + Math.random() * 3.5) * s });
    }

    /* One hop, q in [0,1), modelled on how kangaroos really hop:
       stance (first 28%): lands toes-first with the feet reaching forward, heels come down and the legs fold to
       absorb the landing, then the body rolls forward over the planted toes and the legs drive back until only the
       toes are touching; flight: a long, low arc with the body nearly level (nose up at take-off, tipping down for
       landing), legs trailing straight back, then swinging forward under the body just before touchdown.
       The tail swings opposite the legs as a counterbalance. */
    var SF = 0.3;
    // each hop is a little different (height varies), so it never looks mechanical
    var HM = [0.92, 1.06, 0.97, 1.08, 0.95, 1.02, 0.94, 1.05].map(function (v) { return v * (0.96 + Math.random() * 0.08); });
    /* Smooth hopping. The body travels along one smooth curve per hop (a little slower while the feet are down,
       faster in the air, never a sudden change of speed). While the feet are down, the leg angle is solved every
       frame so the toes stay exactly where they landed. Every pose blends from where the last one finished.
       Animation principles: squash on impact easing into a long stretch at take-off (anticipation, squash/stretch),
       hang time at the top (slow in/out), pitch along the arc (arcs), legs trail then swing through, tail/ears/head
       lag on springs (follow-through, overlap). */
    var LAND = { leg: -0.6, foot: 0.74, squash: 1.03 }, GB_ = 0.32, GC = SF / 2;
    function gX(q) { return q - GB_ * (Math.sin(2 * Math.PI * (q - GC)) + Math.sin(2 * Math.PI * GC)) / (2 * Math.PI); }   // travel 0→1, speed dips mid-stance
    function gV(q) { return 1 - GB_ * Math.cos(2 * Math.PI * (q - GC)); }
    function toeAt(leg, foot, squash) { return rotAbout({ x: HEEL.x + Math.cos(foot) * FOOT, y: HEEL.y + Math.sin(foot) * FOOT }, HIP, leg).x / Math.sqrt(squash); }
    function solveLeg(tx, foot, squash) { // leg angle that puts the toe at local x = tx (toe x falls as the leg swings back)
      var lo = -1.5, hi = 1.6; for (var it = 0; it < 22; it++) { var mid = (lo + hi) / 2; if (toeAt(mid, foot, squash) > tx) lo = mid; else hi = mid; } return (lo + hi) / 2;
    }
    function stancePose(u) {
      return { squash: u < 0.35 ? lerp(LAND.squash, 0.84, easeOut(u / 0.35)) : lerp(0.84, 1.1, ease((u - 0.35) / 0.65)),
        foot: u < 0.25 ? lerp(LAND.foot, 0.55, ease(u / 0.25)) : lerp(0.55, 1.45, easeIn((u - 0.25) / 0.75)),
        lean: lerp(0.15, -0.28, ease(u)), tail: lerp(0.4, -0.05, ease(u)) };
    }
    function flightPose(f, Hh, legTO, footTO) {
      var trail = easeOut(seg(f, 0, 0.3)), swing = ease(seg(f, 0.4, 0.92));
      return { h: (1 - Math.pow(Math.abs(2 * f - 1), 2.2)) * Hh,
        squash: f < 0.35 ? lerp(1.1, 1, easeOut(f / 0.35)) : f > 0.8 ? lerp(1, LAND.squash, ease((f - 0.8) / 0.2)) : 1,
        leg: lerp(lerp(legTO, 0.8, trail), LAND.leg, swing), foot: lerp(lerp(footTO, 1.45, trail), LAND.foot, swing),
        lean: lerp(-0.28, 0.15, ease(f)), tail: lerp(-0.05, 0.4, ease(f)) + 0.15 * Math.sin(Math.PI * f), vy: (1 - 2 * f) * Hh };
    }
    // one hop from body position x0, length len, face ±1; plant = where the toes are (defaults to a normal landing)
    function hopState(q, x0, len, Hh, face, plant) {
      if (plant == null) plant = x0 + toeAt(LAND.leg, LAND.foot, LAND.squash) * s * face;
      var x = x0 + face * len * gX(q), P = {};
      if (q < SF) {
        var sp = stancePose(q / SF);
        P.squash = sp.squash; P.foot = sp.foot; P.lean = sp.lean; P.tail = sp.tail; P.air = 0; P.leg = solveLeg((plant - x) / (s * face), sp.foot, sp.squash);
        return { x: x, h: 0, vy: 0, P: P, stance: true };
      }
      var xTO = x0 + face * len * gX(SF), legTO = solveLeg((plant - xTO) / (s * face), 1.45, 1.1);
      var fp = flightPose((q - SF) / (1 - SF), Hh, legTO, 1.45);
      var ff = (q - SF) / (1 - SF); P.squash = fp.squash; P.foot = fp.foot; P.leg = fp.leg; P.lean = fp.lean; P.tail = fp.tail; P.air = Math.min(1, ff * 4, (1 - ff) * 4);
      return { x: x, h: fp.h, vy: fp.vy, P: P };
    }
    function applyHop(P, hs) { P.air = hs.P.air || 0; P.lean = hs.P.lean; P.leg = hs.P.leg; P.foot = hs.P.foot; P.squash = hs.P.squash; P.tail = hs.P.tail; P.ear = -0.2 - 0.35 * hs.vy; }

    // Where everything sits: it settles from the gather leap's landing onto its bowling spot (bowlX)
    var HOPG = T.land - T.gather, DG = 1.3 * D, TAU = 0.09;
    var settle = DG * gV(1) / HOPG * TAU, landX = bowlX - settle;
    var plantStand = landX + toeAt(LAND.leg, LAND.foot, LAND.squash) * s;      // its toes, all the time it stands and bowls
    var legStand = solveLeg((plantStand - bowlX) / s, STAND.foot, 1);
    var runBase = landX - DG - NH * D;
    // a hop on the spot (celebrating): returns the height; legs tuck a little
    function bounceInPlace(P, q, high) {
      P.squash = q < SF ? stancePose(q / SF).squash : flightPose((q - SF) / (1 - SF), 0.8, 0.4, 1.45).squash;
      if (q >= SF) { var fp = flightPose((q - SF) / (1 - SF), 0.8, 0.4, 1.45); P.leg = STAND.leg + 0.35 * (fp.leg - LAND.leg); P.foot = STAND.foot + 0.35 * (fp.foot - LAND.foot); return fp.h * (high || 0.7); }
      return 0;
    }

    function kTarget(t) {
      var P = { lean: STAND.lean, leg: STAND.leg, foot: STAND.foot, squash: 1, tail: 0.45, ear: 0, head: 0, arm: null, arm2: null }, x = bowlX, h = 0, vy = 0, standing = false;
      if (t < T.gather) {
        var n = Math.floor(t / HOP), q = (t % HOP) / HOP, hs = hopState(q, runBase + n * D, D, 0.8 * HM[n], 1);
        applyHop(P, hs); x = hs.x; h = hs.h; vy = hs.vy;
        if (q > 0.75 && n === NH - 1) { var ab = ease(seg(q, 0.75, 1)); P.arm = lerp(0.09, -0.9, ab); P.armLen = lerp(23, 34, ab); } // cocks the arm (anticipation)
      } else if (t < T.land) {                                                     // gather leap: bigger and longer
        var hs2 = hopState((t - T.gather) / HOPG, runBase + NH * D, DG, 1.4, 1);
        applyHop(P, hs2); P.lean -= 0.1; x = hs2.x; h = hs2.h; vy = hs2.vy;
        P.arm = lerp(-0.9, -1.1, ease((t - T.gather) / HOPG)); P.armLen = 34;
      } else if (t < T.leave) {
        standing = true;
        x = bowlX - settle * Math.exp(-(t - T.land) / TAU);                         // carries its momentum a little, then settles
        var imp = seg(t, T.land, T.land + 0.22);
        P.squash = lerp(LAND.squash, 1, imp) - 0.17 * Math.sin(Math.PI * Math.min(imp * 1.3, 1)) * (1 - imp * 0.3);
        P.foot = lerp(LAND.foot, STAND.foot, imp);
        var whip = seg(t, T.land + 0.04, T.release + 0.2);
        if (t < T.release + 0.2) { P.arm = lerp(-1.1, -2 * Math.PI - 0.1, easeIn(whip) * 0.6 + ease(whip) * 0.4); P.armLen = 34; }
        else if (t < 3.82) { P.arm = lerp(-2 * Math.PI - 0.1, -2 * Math.PI - 0.55, ease(seg(t, T.release + 0.2, 3.82))); P.armLen = 34; }
        else if (t < 4.12) { var bk = ease(seg(t, 3.82, 4.12)); P.arm = lerp(-2 * Math.PI - 0.55, -2 * Math.PI + 0.09, bk); P.armLen = lerp(34, 23, bk); }
        P.lean = t < T.release ? lerp(0.15, -0.72, ease(seg(t, T.land, T.release - 0.04))) : lerp(-0.72, -0.05, back(seg(t, T.release - 0.04, T.release + 0.22)));
        if (t > 3.68) P.lean = lerp(-0.05, -0.45, ease(seg(t, 3.68, 3.98)));
        P.tail = 0.45 - 0.25 * Math.sin(Math.PI * seg(t, T.release - 0.1, 3.8));
        P.ear = -0.3 * Math.sin(Math.PI * seg(t, T.release - 0.15, 3.8));
        if (t > T.hit) reaction(t, P);
        h = P._h || 0;
        if (t > T.leave - 0.22) { var cr = Math.sin(Math.PI * seg(t, T.leave - 0.22, T.leave)); P.squash = 1 - 0.14 * cr; P.lean -= 0.1 * cr; }   // anticipation
      } else return kChase(t, P);                                                  // goes after the ball, then hops off with it
      var fs = faceScale(t), tu = turnU(t);
      if (tu != null) { h += 0.3 * Math.sin(Math.PI * tu); P.squash *= 1 - 0.08 * Math.sin(2 * Math.PI * tu); }   // turns with a little hop
      if (standing) {                                                               // toes pinned whenever it's on the ground; reactions add on top
        var fsg = fs < 0 ? -1 : 1, pl = fsg > 0 ? plantStand : 2 * bowlX - plantStand;
        var base = h > 0.001 || tu != null ? legStand : solveLeg((pl - x) / (s * fsg), P.foot, P.squash);
        P.leg = base + (P.leg - STAND.leg);
      }
      return { x: x, h: h, vy: vy, P: P, face: fs, turnU: tu, turnF0: 1 };
    }
    /* ---------- The chase: after its reaction the kangaroo always goes after the ball. Each hop is planned when it
       lands: turn round if the ball is behind, hop towards it (shorter, lower hops as it closes in), wait under it if
       it's still bouncing, crouch and pick it up, hold it up, then hop off the screen with it. ---------- */
    var CH = null, REACH = 40 * s;
    function kChase(t, P) {
      if (!CH) { var f0 = faceScale(t) < 0 ? -1 : 1; CH = { mode: 'decide', x: bowlX, face: f0, first: true, leg: legStand, foot: STAND.foot, holding: OUT === 'caught', hops: 0, t0: t, plant: f0 > 0 ? plantStand : 2 * bowlX - plantStand }; }
      var res = { x: CH.x, h: 0, vy: 0, P: P, face: CH.face }, guard = 0;
      if (CH.gone) { res.x = CH.exit > 0 ? W + 400 * s : -400 * s; return res; }    // off the screen: done
      while (CH.mode === 'decide' && guard++ < 3) decide(t);
      P.leg = CH.leg; P.foot = CH.foot; P.lean = -0.4; P.squash = 1; P.tail = 0.4; P.head = 0; P.ear = 0.05;
      if (CH.holding) { P.arm = -3 * Math.PI + 0.35; P.armLen = 30; }
      if (CH.mode === 'hop') {
        var hp = CH.hop, q = (t - hp.t0) / HOP;
        if (q >= 1) { CH.x = hp.x0 + hp.face * hp.len; CH.leg = LAND.leg; CH.foot = LAND.foot; CH.first = false; CH.plant = CH.x + toeAt(LAND.leg, LAND.foot, LAND.squash) * s * CH.face; CH.mode = 'decide'; q = 0.9999; }
        var hs = hopState(q, hp.x0, hp.len, hp.Hh, hp.face, hp.plant);
        applyHop(P, hs); res.x = hs.x; res.h = hs.h; res.vy = hs.vy; CH.q = q;
        if (CH.holding) { P.arm = -3 * Math.PI + 0.35; P.armLen = 30; }
      } else if (CH.mode === 'turn') {                                             // hops round to face the other way
        var u = seg(t, CH.t0, CH.t0 + TURN_K); res.turnU = u < 1 ? u : null; res.turnF0 = CH.face; res.h = 0.3 * Math.sin(Math.PI * u);
        P.squash = 1 - 0.1 * Math.sin(2 * Math.PI * u); P.lean = -0.55;
        if (u >= 1) { CH.face = -CH.face; res.face = CH.face; if (CH.plant != null) CH.plant = 2 * CH.x - CH.plant; CH.mode = 'decide'; }
      } else if (CH.mode === 'wait') {
        P.head = BS && BS.y < ground - 40 * s ? -0.6 : 0.1; P.ear = 0.2;
        if (t - CH.t0 > 0.12) CH.mode = 'decide';
      } else if (CH.mode === 'pick') {                                            // crouch, reach down, grab it
        var pu = seg(t, CH.t0, CH.t0 + 0.55), dip = Math.sin(Math.PI * pu);
        P.squash = 1 - 0.16 * dip; P.lean = -0.4 + 0.75 * dip; P.head = 0.5 * dip; P.arm = -2 * Math.PI + 0.35; P.armLen = lerp(23, 34, dip);
        if (pu > 0.45 && !CH.holding && BS) { CH.holding = true; BS.held = true; }
        if (pu >= 1) { CH.mode = 'hold'; CH.t0 = t; }
      } else if (CH.mode === 'hold') {                                            // holds it up, pleased
        var hu = ease(seg(t, CH.t0, CH.t0 + 0.3)); P.arm = lerp(-2 * Math.PI + 0.35, -3 * Math.PI + 0.35, hu); P.armLen = 32; P.ear = 0.3; P.head = -0.2; P.lean = -0.6;
        if (t - CH.t0 > 0.6) CH.mode = 'decide';
      }
      if ((CH.mode === 'wait' || CH.mode === 'pick' || CH.mode === 'hold') && CH.plant != null) P.leg = solveLeg((CH.plant - CH.x) / (s * CH.face), P.foot, P.squash); // toes stay put
      if (res.x < -170 * s || res.x > W + 170 * s) { CH.gone = true; if (CH.exit == null) CH.exit = res.x > 0 ? 1 : -1; }
      return res;
    }
    function decide(t) {
      if (CH.holding && CH.exit == null) CH.exit = CH.x > W * 0.55 ? 1 : -1;      // with the ball: off the nearer side, and keep going
      var tx = CH.holding ? (CH.exit > 0 ? W + 5000 : -5000) : (BS ? BS.x : bowlX);
      var dir = tx > CH.x ? 1 : -1, dist = Math.abs(tx - CH.x) - (CH.holding ? 0 : REACH);
      if (dir !== CH.face) { CH.mode = 'turn'; CH.t0 = t; return; }
      if (!CH.holding && dist < 0.3 * D) {
        var grounded = BS && BS.y > ground - 22 * s && Math.abs(BS.vx) < 260 * s;
        if (grounded) { CH.mode = 'pick'; CH.t0 = t; if (BS) { BS.vx *= 0.2; } } else { CH.mode = 'wait'; CH.t0 = t; }
        return;
      }
      var len = CH.holding ? D * 1.05 : Math.min(D * 1.05, Math.max(dist, 0.3 * D));
      CH.hop = { t0: t, x0: CH.x, len: len, face: CH.face, Hh: 0.8 * clamp(len / D, 0.45, 1.05) * HM[CH.hops % HM.length],
        plant: CH.plant != null ? CH.plant : null };
      CH.hops++; CH.mode = 'hop';
    }

    // What the kangaroo does after the shot, for each ending
    function reaction(t, P) {
      if (OUT === 'six') {
        var up = ease(seg(t, T.hit + 0.05, T.turn));
        P.head = -0.9 * up; P.lean -= 0.15 * up; P.ear += 0.25 * up;
        if (t > T.turn) P.head = lerp(-0.9, -0.5, ease(seg(t, T.turn, T.turn + 0.3)));
        droopAndThump(t, P);
      } else if (OUT === 'bowled') {                                               // two victory hops, arms up, ears up
        var u = seg(t, T.party, T.party + 0.25);
        P.arm = lerp(-2 * Math.PI + 0.09, -2 * Math.PI - Math.PI + 0.3, ease(u)); P.armLen = lerp(23, 32, ease(u));
        if (u > 0.3) P.arm2 = -Math.PI - 0.25 + Math.sin(t * 14) * 0.12;
        P.ear = 0.3; P.lean = -0.65; P.head = -0.2;
        if (t > T.party + 0.15 && t < T.party + 1.43) P._h = bounceInPlace(P, ((t - T.party - 0.15) % HOP) / HOP);
        if (t > T.party + 1.43) { var dn = ease(seg(t, T.party + 1.43, T.party + 1.75)); P.arm = lerp(P.arm, -2 * Math.PI + 0.09, dn); P.armLen = lerp(32, 23, dn); if (dn > 0.7) P.arm2 = null; }
      } else {                                                                     // the catch: watch it come, crouch, leap with both arms up
        var look = ease(seg(t, T.hit + 0.05, T.hit + 0.4));
        P.head = -0.55 * look; P.ear = 0.25 * look;
        var cr = Math.sin(Math.PI * seg(t, T.crouch, T.leap)); P.squash = 1 - 0.22 * cr; P.lean -= 0.12 * cr;
        if (t > T.leap - 0.08 && t < T.down + 0.15) {
          var reach = ease(seg(t, T.leap - 0.08, T.leap + 0.12));
          P.arm = lerp(-2 * Math.PI + 0.09, -3 * Math.PI, reach); P.armLen = lerp(23, 34, reach); P.arm2 = lerp(0, -Math.PI - 0.15, reach);
          P.lean = lerp(P.lean, -0.85, reach); P.head = -0.9;
          var jf = seg(t, T.leap, T.down); P._h = 4 * jf * (1 - jf) * 2.6;           // straight up, apex at the catch
          P.leg = lerp(STAND.leg, 0.35, Math.sin(Math.PI * jf)); P.foot = lerp(STAND.foot, 1.2, Math.sin(Math.PI * jf));
          if (t > T.down - 0.02) { var li = seg(t, T.down - 0.02, T.down + 0.15); P.squash = 1 - 0.18 * Math.sin(Math.PI * li); }
        }
        if (OUT === 'caught' && t > T.down + 0.15) {                               // holds the ball up and celebrates
          P.arm = -3 * Math.PI + 0.25; P.armLen = 32; P.arm2 = -Math.PI - 0.3 + Math.sin(t * 12) * 0.1; P.ear = 0.3; P.head = -0.25; P.lean = -0.65;
          if (t > T.party && t < T.party + 1.28) P._h = bounceInPlace(P, ((t - T.party) % HOP) / HOP);
        }
        if (OUT === 'miss' && t > T.down + 0.15) { P.head = -0.4; droopAndThump(t, P); }
      }
    }
    function droopAndThump(t, P) {
      var dr = ease(seg(t, T.droop, T.droop + 0.35));
      if (t > T.droop) { P.head = lerp(P.head, 0.3, dr); P.ear = lerp(P.ear, -0.75, dr); P.lean = lerp(P.lean, -0.35, dr); P.tail = lerp(P.tail, 0.55, dr); }
    }
    // turning round (to watch the ball go behind it) reads as a quick squash through side-on
    var TURN_K = 0.36;
    function faceScale(t) {
      if (OUT !== 'six' && OUT !== 'miss') return 1; var tt = T.turn; if (t < tt) return 1;    // (the chase does its own turning)
      return t >= tt + TURN_K ? -1 : 1;
    }
    function turnU(t) { if (OUT !== 'six' && OUT !== 'miss') return null; var u = (t - T.turn) / TURN_K; return u > 0 && u < 1 ? u : null; }

    function bTarget(t) {
      var Q = { a: 0.45, stride: 0, crouch: 1, jump: 0, lean: 0 };
      if (t < 3.0) { // waiting: breathing and tapping the bat
        Q.crouch = 1 + 0.04 * Math.sin(t * 2.4);
        var tap = (t % 0.95) / 0.95; Q.a = 0.45 - 0.22 * Math.sin(Math.PI * Math.min(tap * 2.2, 1)) * (tap < 0.46 ? 1 : 0);
      } else if (t < 3.3) { Q.a = lerp(0.45, 0.25, ease(seg(t, 3.0, 3.25))); Q.stride = -3 * Math.sin(Math.PI * seg(t, 3.15, 3.4)); }
      else if (t < 3.9) { Q.a = lerp(0.25, -2.75, ease(seg(t, 3.3, 3.86))); Q.crouch = lerp(1, 1.1, ease(seg(t, 3.3, 3.8))); }
      else if (OUT === 'bowled') {                                                  // swings too early and misses; then slumps
        if (t < 4.04) Q.a = lerp(-2.75, hitA, easeIn(seg(t, 3.9, 4.04)));
        else Q.a = lerp(hitA, 1.7, back(seg(t, 4.04, 4.3)));
        Q.crouch = 1.05;
        if (t > T.slump) { var sl = ease(seg(t, T.slump, T.slump + 0.5)); Q.a = lerp(1.7, 0.05, sl); Q.lean = 0.42 * sl; Q.crouch = lerp(1.05, 0.5, sl); }
      } else if (t < T.hit) { Q.a = lerp(-2.75, hitA, easeIn(seg(t, 3.9, T.hit))); Q.crouch = 1.1 - 0.05 * seg(t, 3.9, T.hit); }
      else if (OUT === 'six') {
        if (t < T.cheer) { Q.a = lerp(hitA, 2.8, back(seg(t, T.hit, T.hit + 0.3))); Q.crouch = lerp(1.05, 0.6, ease(seg(t, T.hit, T.hit + 0.4))); }
        else { var u = seg(t, T.cheer, T.cheer + 0.3);
          Q.a = lerp(2.8, 3.12, ease(u)) + (t > 5.5 ? Math.sin((t - 5.5) * 9) * 0.12 * (1 - seg(t, 6.4, 7)) : 0);
          Q.crouch = lerp(0.6, 0, ease(u)) - 0.15 * Math.sin(Math.PI * seg(t, T.cheer + 0.05, T.cheer + 0.4));
          Q.jump = 10 * Math.max(0, Math.sin(Math.PI * seg(t, T.cheer + 0.12, T.cheer + 0.47))); }
      } else {                                                                     // a skier towards the kangaroo
        Q.a = lerp(hitA, 2.55, back(seg(t, T.hit, T.hit + 0.3))); Q.crouch = lerp(1.05, 0.7, ease(seg(t, T.hit, T.hit + 0.4)));
        if (OUT === 'miss' && t > T.relief) { var rl = ease(seg(t, T.relief, T.relief + 0.45)); Q.a = lerp(2.55, 0.02, rl); Q.crouch = lerp(0.7, 0.35, rl); Q.lean = 0.22 * rl + 0.04 * Math.sin((t - T.relief) * 3) * rl; } // leans on his bat, relieved
        if (OUT === 'caught' && t > T.slump) { var sl2 = ease(seg(t, T.slump, T.slump + 0.5)); Q.a = lerp(2.55, 0.05, sl2); Q.lean = 0.45 * sl2; Q.crouch = lerp(0.7, 0.5, sl2); }
      }
      var outStride = OUT === 'six' ? T.cheer : OUT === 'miss' ? T.relief : T.slump || T.hit;
      Q.stride += t < outStride ? 12 * ease(seg(t, 3.62, 3.98)) : 12 * (1 - ease(seg(t, outStride, outStride + 0.35)));
      return Q;
    }

    /* ---------- Batsman movement, by the rules: no running for a six; when he skies it towards the kangaroo he
       sets off straight away (batsmen run while the ball's in the air); out (bowled or caught) means he walks off.
       Every ending finishes with him walking off to the right, past his stumps. ---------- */
    var bowlCrease = bowlStumps + 16 * s, batCrease = batX - 18 * s;
    var RS = clamp(span / 3.3, 170, 320), WS = Math.max(55, 115 * s), RSTEP = RS / 4.3, WSTEP = WS / 2.1;   // speeds (px/s) and step lengths: a brisk run at ~4 steps/s, a walk at 2
    var runTo = bowlCrease + 14 * s, dRun = batX - runTo, d1 = dRun / RS, M = {};
    if (OUT === 'miss') { M.r1 = T.hit + 0.18; M.a1 = M.r1 + d1; M.g1 = M.a1 + 0.32; M.a2 = M.g1 + d1; M.walk = M.a2 + 0.95; }
    if (OUT === 'caught') { M.r1 = T.hit + 0.18; M.stop = T.catchAt + 0.05; M.walk = T.catchAt + 1.15; }
    if (OUT === 'bowled') M.walk = 5.75;
    if (OUT === 'six') M.walk = 6.6;
    function runX(t0, x0, x1, t) { var d = Math.abs(x1 - x0), u = clamp((t - t0) * RS / d, 0, 1), e = u < 0.08 ? u * u / 0.16 : u > 0.92 ? 1 - (1 - u) * (1 - u) / 0.16 : u - 0.04; return lerp(x0, x1, e / 0.92 * 0.92 + 0.0); }
    var stopX = null;
    function bMotion(t) {                                   // { x, face (1 = facing the bowler), Q overrides }
      var x = batX, face = 1, Q = bTarget(t), turnAt = null;
      if (OUT === 'miss' && t > M.r1) {
        if (t < M.a1) { x = runX(M.r1, batX, runTo, t); Q = { a: 0.95, crouch: 0.4, stride: 0, jump: 0, lean: 0.3, gait: { ph: (batX - x) / RSTEP * Math.PI, amp: 0.8, run: true } }; }
        else if (t < M.g1) { x = runTo; Q = { a: 0.12, crouch: 0.9, stride: 10, jump: 0, lean: 0.4 }; turnAt = M.a1 + 0.17; }       // stretches the bat over the crease, turns
        else if (t < M.a2) { x = runX(M.g1, runTo, batX, t); face = -1; Q = { a: 0.95, crouch: 0.4, stride: 0, jump: 0, lean: 0.3, gait: { ph: (x - runTo) / RSTEP * Math.PI, amp: 0.8, run: true } }; }
        else { x = batX; face = -1; Q = { a: t < M.a2 + 0.3 ? 0.12 : lerp(0.12, 2.7, ease(seg(t, M.a2 + 0.35, M.a2 + 0.6))), crouch: 0.8, stride: t < M.a2 + 0.3 ? 10 : 0, jump: 0, lean: t < M.a2 + 0.3 ? 0.4 : 0.05 }; } // grounds it, raises the bat: two runs
      }
      if (OUT === 'caught' && t > M.r1) {
        if (t < M.stop + 0.35) { var tt = Math.min(t, M.stop) , xr = runX(M.r1, batX, runTo, tt), dec = seg(t, M.stop, M.stop + 0.35); x = xr - (t > M.stop ? (1 - (1 - dec) * (1 - dec)) * RS * 0.17 : 0); stopX = x;
          Q = { a: 0.95, crouch: 0.4, stride: 0, jump: 0, lean: 0.3 * (1 - dec), gait: { ph: (batX - x) / RSTEP * Math.PI, amp: 0.8 * (1 - dec) + 0.05, run: dec < 0.6 } }; }
        else { x = stopX; var sl = ease(seg(t, M.stop + 0.35, M.stop + 0.8)); Q = { a: lerp(0.75, 0.05, sl), crouch: lerp(0.6, 0.45, sl), stride: 0, jump: 0, lean: 0.45 * sl }; } // the head goes down
      }
      if (t > M.walk) {                                    // walks off to the right, bat trailing, head down if out
        var from = OUT === 'caught' ? stopX : batX, out = OUT === 'caught' || OUT === 'bowled';
        if (OUT !== 'miss') turnAt = M.walk; face = -1; x = from + (t - M.walk - 0.2 > 0 ? (t - M.walk - 0.2) * WS : 0);
        if (t > M.walk + 0.2) Q = { a: out ? -0.35 : 0.3, crouch: 0.2, stride: 0, jump: 0, lean: out ? 0.22 : 0.05, gait: { ph: (x - from) / WSTEP * Math.PI, amp: 0.36, run: false } }; // out: bat trailing, head down
      }
      var fs = face, tu = null;                             // turning round through a front-on view, with a small dip
      if (turnAt != null && t >= turnAt) { var u = seg(t, turnAt, turnAt + 0.32); if (u < 1) { tu = u; Q._dip = 2.5 * Math.sin(Math.PI * u); } fs = u >= 1 ? -1 : 1; }
      return { x: x, face: fs, Q: Q, turnU: tu, turnF0: 1 };
    }
    T.end = 40; T.fade = 39;   // the scene ends once the kangaroo (with the ball) and the batsman have both left

    /* ---------- Ball ---------- */
    function arc(p0, p1, dur, u) { var tt = u * dur, vy0 = (p1.y - p0.y - 0.5 * G * dur * dur) / dur; return { x: lerp(p0.x, p1.x, u), y: p0.y + vy0 * tt + 0.5 * G * tt * tt, vx: (p1.x - p0.x) / dur, vy: vy0 + G * tt }; }
    // Solid things the ball can bounce off: each line of the headline and paragraph, and the buttons (page coordinates)
    var heroTop = hero ? hero.getBoundingClientRect().top + window.scrollY : 0, solids = [];
    (function () {
      if (!hero) return;
      var sy0 = window.scrollY;
      hero.querySelectorAll('h1, h2, p').forEach(function (el) {
        var rg = document.createRange(); rg.selectNodeContents(el);
        Array.prototype.forEach.call(rg.getClientRects(), function (r) { if (r.width > 6 && r.height > 6) solids.push({ l: r.left, t: r.top + sy0 + r.height * 0.18, r: r.right, b: r.bottom + sy0 - r.height * 0.12, el: el }); });
      });
      hero.querySelectorAll('a, button').forEach(function (el) { var r = el.getBoundingClientRect(); if (r.width > 20 && r.height > 14 && r.width < W * 0.6) solids.push({ l: r.left, t: r.top + sy0, r: r.right, b: r.bottom + sy0, el: el }); });
    })();
    function aimAt(from, to, dur, g) { return { vx: (to.x - from.x) / dur, vy: (to.y - from.y - 0.5 * g * dur * dur) / dur }; }
    function launch(t) {                         // what the ball does after the bat (or the stumps)
      var v;
      if (OUT === 'six') {
        // a random target each time: usually a line of the headline, sometimes the paragraph or a button,
        // at a random spot along it, with a random flight time, so it strikes different letters
        var h1s = solids.filter(function (r) { return r.el.tagName === 'H1'; }), ps = solids.filter(function (r) { return r.el.tagName === 'P' || r.el.tagName === 'H2'; }), btns = solids.filter(function (r) { return r.el.tagName === 'A' || r.el.tagName === 'BUTTON'; });
        var roll = Math.random(), pool = roll < 0.7 && h1s.length ? h1s : roll < 0.85 && ps.length ? ps : btns.length ? btns : h1s.length ? h1s : solids;
        var tg = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
        var to = tg ? { x: lerp(tg.l, tg.r, 0.08 + Math.random() * 0.84), y: tg.b + bR } : { x: lerp(bowlX, batX, 0.35), y: ground - H * 0.55 };
        v = aimAt(C, to, 0.62 + Math.random() * 0.34, GB);
      } else if (OUT === 'bowled') v = { vx: -60 * s, vy: -40 * s };
      else {                                     // skier: reaches the kangaroo's paw (or just over it) at the catch moment
        var Pc = kTarget(T.catchAt).P, hd = kHand(Pc), kxC = kTarget(T.catchAt).x, paw = { x: kxC + hd.x * s, y: ground - (Pc._h || 0) * 36 * s + hd.y * s };
        if (OUT === 'miss') paw.y -= 15 * s;
        v = aimAt(C, paw, T.catchAt - T.hit, GB);
      }
      BS = { x: OUT === 'bowled' ? WK.x : C.x, y: OUT === 'bowled' ? WK.y : C.y, vx: v.vx, vy: v.vy, held: false, rest: false };
    }
    function stepBall(dt) {
      if (!BS || BS.held) return;
      var n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
      for (var i = 0; i < n; i++) {
        BS.vy += GB * h; BS.x += BS.vx * h; BS.y += BS.vy * h;
        solids.forEach(function (r) {                                       // circle vs box
          var cx = clamp(BS.x, r.l, r.r), cy = clamp(BS.y, r.t, r.b), dx = BS.x - cx, dy = BS.y - cy, d = Math.hypot(dx, dy);
          if (d < bR) {
            var nx, ny; if (d > 0.001) { nx = dx / d; ny = dy / d; } else { nx = 0; ny = BS.vy > 0 ? -1 : 1; }
            var vn = BS.vx * nx + BS.vy * ny;
            if (vn < 0) {
              BS.vx -= 1.62 * vn * nx; BS.vy -= 1.62 * vn * ny; BS.vx *= 0.92;
              if (-vn > 120 * s) bump(r.el, nx, ny, -vn);
            }
            BS.x = cx + nx * bR; BS.y = cy + ny * bR;
          }
        });
        if (BS.y > ground - bR) {                                          // the line along the bottom of the photo
          BS.y = ground - bR;
          if (BS.vy > 40 * s) { BS.vy *= -0.5; BS.vx *= 0.8; puff(BS.x, ground, 3, 6, 14); } else { BS.vy = 0; BS.vx *= 1 - 2.2 * h; }
        }
        if (BS.y < heroTop + bR && BS.vy < 0) { BS.y = heroTop + bR; BS.vy *= -0.6; }
      }
    }
    var bumped = new Map();
    function bump(el, nx, ny, sp) {                                            // the lettering jolts when it's hit
      var now = performance.now(); if (now - (bumped.get(el) || 0) < 220) return; bumped.set(el, now);
      if (!el.animate) return;
      var m = Math.min(sp / (300 * s), 1) * 4;
      try { el.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(' + (-nx * m).toFixed(1) + 'px,' + (-ny * m).toFixed(1) + 'px) rotate(' + (nx * 0.4).toFixed(2) + 'deg)' }, { transform: 'translate(' + (nx * m * 0.35).toFixed(1) + 'px,' + (ny * m * 0.35).toFixed(1) + 'px)' }, { transform: 'translate(0,0)' }], { duration: 360, easing: 'ease-out', composite: 'add' }); } catch (e) {}
    }
    function ball(t, P, K) {
      if (!release || t < T.release) return null;
      if (t < T.bounce) { var a1 = arc(release, B, T.bounce - T.release, seg(t, T.release, T.bounce)); a1.air = 1 - seg(t, T.release, T.bounce); return a1; }
      if (t < T.hit) { var a2 = arc(B, OUT === 'bowled' ? WK : C, T.hit - T.bounce, seg(t, T.bounce, T.hit)); a2.air = 0.3; a2.squash = t - T.bounce < 0.035; return a2; }
      if (!BS) launch(t);
      if ((OUT === 'caught' && t >= T.catchAt - 0.02) || BS.held) {             // in the paw from here on
        var hd = kHand(P); BS.held = true; BS.x = K.x + hd.x * s * K.face; BS.y = ground - K.h * 36 * s + hd.y * s; BS.vx = BS.vy = 0;
      }
      return { x: BS.x, y: BS.y, vx: BS.vx, vy: BS.vy, air: 1, hit: true, held: BS.held };
    }
    // stumps knocked over: spring-free physics for the stumps leaning back and the bails flying
    function stepWicket(dt) {
      if (!flags.wicket) return;
      for (var i = 0; i < 3; i++) { wicket.av[i] -= wicket.ang[i] * 2 * dt; wicket.ang[i] = Math.min(wicket.ang[i] + wicket.av[i] * dt, 1.25); wicket.av[i] *= 1 - 3 * dt; }
      wicket.bails.forEach(function (b) {
        if (b.on || b.rest) return;
        b.vy += GB * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt;
        if (b.y > ground - 1) { b.y = ground - 1; if (Math.abs(b.vy) > 60 * s) { b.vy *= -0.35; b.vx *= 0.6; b.vr *= 0.5; } else { b.rest = true; b.r = 0; } }
      });
    }

    var lastStance = -1, twitchAt = 3.6 + Math.random();
    function frame(now) {
      if (!last) last = now;
      var real = Math.min((now - last) / 1000, 0.1); last = now;
      var hitMoment = OUT === 'bowled' ? 99 : T.hit;
      var slow = 1 - 0.68 * Math.exp(-Math.pow((t - hitMoment) / 0.14, 2)) - (OUT === 'caught' || OUT === 'miss' ? 0.5 * Math.exp(-Math.pow((t - T.catchAt) / 0.12, 2)) : 0) - (OUT === 'bowled' ? 0.6 * Math.exp(-Math.pow((t - T.hit) / 0.12, 2)) : 0);
      var dt = real * slow;
      t += dt;
      if (!flags.hit && t >= T.hit) {
        flags.hit = 1; shake = OUT === 'bowled' ? 0.8 : 1;
        if (OUT === 'bowled') {                                                // timber!
          flags.wicket = 1; wicket.av = [1.2, 5.5, 3.2];
          wicket.bails.forEach(function (b, k) { b.on = false; b.x = batStumps + (k ? 3.5 : -3.5) * s; b.y = ground - 32.5 * s; b.vx = (k ? 210 : 140) * s; b.vy = -(260 + k * 60) * s; b.r = 0; b.vr = k ? 18 : -14; });
          puff(batStumps, ground, 6, 12, 20);
        }
      }
      shake = Math.max(0, shake - real * 3.2);
      var alpha = Math.min(seg(t, 0, 0.5), 1 - seg(t, T.fade, T.end));
      for (var ci = 0; ci < 3; ci++) cvs[ci].style.opacity = alpha.toFixed(3);
      var sx = shake > 0 ? Math.sin(t * 90) * 2.2 * s * shake * shake : 0, sy = shake > 0 ? Math.cos(t * 75) * 1.4 * s * shake * shake : 0;

      window.TWACricket.state = { t: t, end: OUT, kx: null }; // read-only progress, handy for checking
      var K = kTarget(t), BM = bMotion(t), Q = BM.Q, P = K.P, bx = BM.x;
      // personality: little ear twitches while it stands; a tail thump when it's annoyed
      if (t > twitchAt && t > T.land && t < T.leave) { SP.ear.v += (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 5); twitchAt = t + 0.9 + Math.random() * 0.9; }
      if (T.thump && !flags.thump && t > T.thump) { flags.thump = 1; SP.tail.v -= 14; setTimeout(function () {}, 0); flags.thumpDust = t + 0.12; }
      if (flags.thumpDust && t > flags.thumpDust) { flags.thumpDust = 0; puff(K.x + 85 * s * (K.face < 0 ? 1 : -1), ground, 7, 14, 24); }
      stepSprings({ lean: P.lean, tail: P.tail + 0.06 * K.vy, ear: P.ear, head: P.head, batA: Q.a, blean: Q.lean || 0 }, Math.max(dt, 0.0001));
      P.lean = SP.lean.x; P.tail = SP.tail.x; P.ear = SP.ear.x; P.head = SP.head.x;
      Q.a = SP.batA.x; Q.lean = SP.blean.x;
      var kx = K.x, ky = ground - K.h * 36 * s, fs = K.face; window.TWACricket.state.kx = kx; window.TWACricket.state.ky = ky; window.TWACricket.state.bx = bx; window.TWACricket.state.toe = [kx + toeAt(P.leg, P.foot, P.squash) * s * fs, kx + (toeAt(P.leg + 0.12 * (P.air || 0), P.foot, P.squash) + 4 / Math.sqrt(P.squash)) * s * fs, K.h, P.air || 0];
      stepWicket(dt); stepBall(dt);

      // --- ground band: pitch, creases, contact shadows, dust ---
      gc.setTransform(dpr, 0, 0, dpr, sx * dpr, (sy - top) * dpr);
      gc.clearRect(-20, top - 20, W + 40, bandH + 40);
      gc.fillStyle = 'rgba(' + CREAM + ',.10)';
      gc.fillRect(bowlStumps - 8 * s, ground - 1, batStumps - bowlStumps + 16 * s, 3);
      gc.strokeStyle = 'rgba(' + CREAM + ',.35)'; gc.lineWidth = 1.2;
      gc.beginPath(); gc.moveTo(bowlStumps + 16 * s, ground - 4 * s); gc.lineTo(bowlStumps + 16 * s, ground + 5 * s);
      gc.moveTo(batX - 18 * s, ground - 4 * s); gc.lineTo(batX - 18 * s, ground + 5 * s); gc.stroke();
      gc.fillStyle = 'rgba(5,12,28,' + (0.38 / (1 + K.h * 1.6) * (1 - ease(seg(t, T.kfade, T.kfade + 0.7)))).toFixed(3) + ')';
      gc.beginPath(); gc.ellipse(kx - 4 * s * fs, ground + 1.5, 34 * s / (1 + K.h * 0.5), 3.2 * s, 0, 0, Math.PI * 2); gc.fill();
      gc.fillStyle = 'rgba(5,12,28,' + (0.32 / (1 + Q.jump * 0.08)).toFixed(3) + ')';
      gc.beginPath(); gc.ellipse(bx - 2 * s, ground + 1.5, 22 * s, 2.8 * s, 0, 0, Math.PI * 2); gc.fill();
      var stance = t < T.gather ? Math.floor(t / HOP) * 10 + ((t % HOP) / HOP < SF ? 1 : 0) : t < T.land ? 99 : t < T.leave ? (K.h > 0.05 ? 150 : 151) : CH && CH.mode === 'hop' ? 1000 + CH.hops * 10 + (CH.q < SF ? 1 : 0) : 5000;
      if (stance !== lastStance) {
        if (stance % 10 === 1 || stance === 151) puff(kx + 10 * s * fs, ground, stance === 151 ? 10 : 6, 34, stance === 151 ? 30 : 24);      // landing
        else if (lastStance % 10 === 1 && stance === lastStance - 1 + 10 - 10) { for (var kd = 0; kd < 4; kd++) dust.push({ x: kx + 14 * s * fs, y: ground, vx: -fs * (60 + Math.random() * 70) * s, vy: -(8 + Math.random() * 14) * s, life: 0, max: 0.35 + Math.random() * 0.3, r: (1.5 + Math.random() * 2.5) * s }); } // push-off: dust kicked back
        lastStance = stance;
      }
      if (!flags.bounce && t >= T.bounce) { flags.bounce = 1; puff(B.x, ground, 10, 12, 38); }
      if (!flags.stride && t >= 3.96) { flags.stride = 1; puff(batX - 24 * s, ground, 5, 16, 14); }
      if (OUT === 'six' && !flags.jump && t >= T.cheer + 0.47) { flags.jump = 1; puff(batX, ground, 6, 26, 16); }
      for (var i = dust.length - 1; i >= 0; i--) {
        var d = dust[i]; d.life += dt;
        if (d.life >= d.max) { dust.splice(i, 1); continue; }
        d.vy += 40 * s * dt; d.vx *= 1 - 1.5 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
        var f = 1 - d.life / d.max;
        gc.fillStyle = 'rgba(' + CREAM + ',' + (0.42 * f).toFixed(3) + ')';
        gc.beginPath(); gc.arc(d.x, Math.min(d.y, ground), d.r * (1.5 - 0.5 * f), 0, Math.PI * 2); gc.fill();
      }

      // --- figures ---
      fcv.style.transform = shake > 0 ? 'translate(' + sx.toFixed(2) + 'px,' + sy.toFixed(2) + 'px)' : '';
      F.setTransform(1, 0, 0, 1, 0, 0); F.clearRect(0, 0, fcv.width, fcv.height);
      F.drawImage(stumpsImg, 0, 0);
      F.setTransform(dpr, 0, 0, dpr, 0, -top * dpr); F.fillStyle = INK; stumpsDyn(F, batStumps, ground, s, wicket); F.setTransform(1, 0, 0, 1, 0, 0);
      if (bx < W + 60 * s) render(bSp, bx - 75 * s, function (x) {
        x.translate(bx, ground);
        if (BM.turnU != null) { var tv = turnView(BM.turnU, BM.turnF0); x.scale(-s * tv.sx, s); if (tv.front) batsmanFront(x, Q); else { x.translate(0, Q._dip || 0); batsman(x, Q); } }
        else { x.scale(-s * BM.face, s); batsman(x, Q); }
      });
      if (!release && t >= T.release && P.arm != null) { var hd = kHand(P); release = { x: kx + hd.x * s, y: ky + hd.y * s }; }
      var kAlpha = 1 - ease(seg(t, T.kfade, T.kfade + 0.7));
      if (kAlpha > 0) { F.globalAlpha = kAlpha; render(kSp, kx - 135 * s, function (x) {
        x.translate(kx, ky);
        if (K.turnU != null) { var tv = turnView(K.turnU, K.turnF0); x.scale(s * tv.sx, s); if (tv.front) kangarooFront(x, P); else kangaroo(x, P); }
        else { x.scale(s * fs, s); kangaroo(x, P); }
      }); F.globalAlpha = 1; }

      // --- ball layer: clear only last frame's area ---
      c.setTransform(bdpr, 0, 0, bdpr, 0, -bTop * bdpr);
      if (dirty) c.clearRect(dirty[0] - 4, dirty[1] - 4, dirty[2] - dirty[0] + 8, dirty[3] - dirty[1] + 8);
      var box = [1e9, 1e9, -1e9, -1e9]; function grow(x, y, r) { box[0] = Math.min(box[0], x - r); box[1] = Math.min(box[1], y - r); box[2] = Math.max(box[2], x + r); box[3] = Math.max(box[3], y + r); }
      c.setTransform(bdpr, 0, 0, bdpr, sx * bdpr, (sy - bTop) * bdpr);
      var b = ball(t, P, { x: kx, h: K.h, face: fs });
      if (b && b.y > bTop - 80) {
        var hgt = Math.max(0, ground - b.y) / (60 * s);
        if (hgt < 6) { c.fillStyle = 'rgba(5,12,28,' + (0.3 / (1 + hgt * 2)).toFixed(3) + ')'; c.beginPath(); c.ellipse(b.x, ground + 1, 5 * s / (1 + hgt * 0.6), 1.6 * s, 0, 0, Math.PI * 2); c.fill(); grow(b.x, ground, 8 * s); }
        trail.push({ x: b.x, y: b.y, t: t }); while (trail.length && t - trail[0].t > (b.hit ? 0.16 : 0.05)) trail.shift();
        if (!b.held) for (var j = 1; j < trail.length; j++) {
          c.strokeStyle = 'rgba(' + CREAM + ',' + ((b.hit ? 0.45 : 0.25) * j / trail.length).toFixed(3) + ')';
          c.lineWidth = 2.6 * j / trail.length + 0.4; c.lineCap = 'round';
          c.beginPath(); c.moveTo(trail[j - 1].x, trail[j - 1].y); c.lineTo(trail[j].x, trail[j].y); c.stroke(); grow(trail[j - 1].x, trail[j - 1].y, 4);
        }
        var spd = Math.hypot(b.vx, b.vy), ang = Math.atan2(b.vy, b.vx);
        var st = b.squash ? 0.6 : 1 + Math.min(spd / (2400 * s), 0.45);
        c.save(); c.translate(b.x, b.y); c.rotate(b.squash ? 0 : ang);
        c.shadowColor = 'rgba(255,90,90,.8)'; c.shadowBlur = 6;
        if (b.held) c.globalAlpha = 1 - ease(seg(t, T.kfade, T.kfade + 0.7));
        c.fillStyle = BALL; c.beginPath(); c.ellipse(0, 0, bR * (b.squash ? 1.4 : st), bR * (b.squash ? 0.6 : 1 / Math.sqrt(st)), 0, 0, Math.PI * 2); c.fill();
        c.restore(); grow(b.x, b.y, bR * 2 + 10);
      }
      var fl = OUT === 'bowled' ? 0 : seg(t, T.hit, T.hit + 0.06) * (1 - seg(t, T.hit + 0.06, T.hit + 0.3));
      if (fl > 0) { // the crack of the bat
        c.strokeStyle = 'rgba(' + CREAM + ',' + fl.toFixed(3) + ')'; c.lineWidth = 2; c.lineCap = 'round';
        for (var r = 0; r < 9; r++) { var an = r * Math.PI * 2 / 9 + 0.2, q0 = 7 * s, q1 = (14 + 12 * (1 - fl)) * s; c.beginPath(); c.moveTo(C.x + Math.cos(an) * q0, C.y + Math.sin(an) * q0); c.lineTo(C.x + Math.cos(an) * q1, C.y + Math.sin(an) * q1); c.stroke(); }
        grow(C.x, C.y, 30 * s);
      }
      dirty = box[2] > box[0] ? [box[0] - 6, box[1] - 6, box[2] + 6, box[3] + 6] : null;

      if (!flags.over && CH && CH.gone && bx > W + 50 * s) { flags.over = 1; T.fade = t; T.end = t + 0.6; }
      if (!flags.over && t > 24) { flags.over = 1; T.fade = t; T.end = t + 0.8; }       // safety net
      if (t >= T.end || !allowed()) { finish(); return; }
      raf = requestAnimationFrame(frame);
    }
    function finish() {
      if (done) return; done = true;
      cancelAnimationFrame(raf); cvs.forEach(function (el) { el.remove(); }); playing = false;
      if (window.TWAScene === 'cricket') window.TWAScene = null;
      window.TWAPreviewFx = previewing ? 'cricket' : null; // the preview link keeps replaying
      schedule(EVERY);
    }
    raf = requestAnimationFrame(frame);
  }

  window.TWACricket = { play: play };
  window.addEventListener('twa-fx', function () { if (window.TWAFx && window.TWAFx.cricket) schedule(EVERY); });
  schedule(EVERY);
  // Admin preview: ?fx=cricket plays it once right away, even if it's switched off.
  try { if (new URLSearchParams(location.search).get('fx') === 'cricket') setTimeout(function () { window.TWAPreviewFx = 'cricket'; play(); }, 1500); } catch (e) {}
})();
