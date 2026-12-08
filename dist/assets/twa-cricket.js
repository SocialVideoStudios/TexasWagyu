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
    var bk = { x: -7, y: -26 + k * 2 }, fk = { x: 10 + Q.stride * 0.6, y: -27 + k * 3 };
    // legs: thighs, then pads (wider) down to the boots
    limb(c, hip.x - 3, hip.y, bk.x, bk.y, 14, 11); limb(c, bk.x, bk.y - 3, -12, -4, 12, 9.5);
    limb(c, hip.x + 3, hip.y, fk.x, fk.y, 14, 11); limb(c, fk.x, fk.y - 3, fx, -4, 12, 9.5);
    cut(c, 1.1, function () { c.moveTo(fk.x - 2, fk.y + 4); c.lineTo(fx - 2, -8); });
    c.beginPath(); c.moveTo(-18, 0); c.lineTo(-17, -5); c.lineTo(-7, -6); c.lineTo(-5, 0); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(fx - 4, 0); c.lineTo(fx - 4, -6); c.lineTo(fx + 6, -5); c.quadraticCurveTo(fx + 9, -2, fx + 8, 0); c.closePath(); c.fill();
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
    arm(sh.x - 4, sh.y + 1, -6);   // back arm
    arm(sh.x + 2, sh.y + 3, 10);   // front arm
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
    if (OUT === 'six') Object.assign(T, { turn: 4.75, cheer: 5.05, droop: 5.5, thump: 5.9, leave: 6.5, fade: 9.2, end: 10 });
    if (OUT === 'bowled') Object.assign(T, { party: 4.45, slump: 4.55, leave: 6.2, fade: 7.9, end: 8.7 });
    if (OUT === 'miss') Object.assign(T, { crouch: 4.6, leap: 4.78, catchAt: 5.14, land: 3.2, down: 5.52, turn: 5.72, droop: 6.05, thump: 6.45, relief: 5.45, leave: 6.95, fade: 8.8, end: 9.6 });
    if (OUT === 'caught') Object.assign(T, { crouch: 4.6, leap: 4.78, catchAt: 5.14, down: 5.52, party: 5.75, slump: 5.3, leave: 7.1, fade: 8.8, end: 9.6 });
    T.kfade = 1e9; // (set to a time to have the kangaroo fade out where it stands instead of hopping off)

    /* ---------- Kangaroo feet are planted: while a foot is down, the toe stays put and the body pivots over it;
       all the forward travel happens in the air (that's what stops it looking like it slips). ---------- */
    var HOP = 0.512, NH = 5, D = 150 * s;   // five quick hops (≈2 per second), about 2½ body lengths each
    function toeX(P) { return rotAbout({ x: HEEL.x + Math.cos(P.foot) * FOOT, y: HEEL.y + Math.sin(P.foot) * FOOT }, HIP, P.leg).x / Math.sqrt(P.squash); }
    var STAND = { lean: -0.45, leg: -0.75, foot: 0.75, squash: 1 };
    var plantStand = bowlX + toeX(STAND) * s;            // where its toes sit while it bowls
    function plantRun(n) { return n >= NH ? plantStand - 1.3 * D : plantStand - 1.3 * D - (NH - n) * D; } // run-up footfalls (the first few are off screen)
    function plantOff(n) { return plantStand - (n + 1) * D * 1.05; } // hopping away, to the left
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
    /* One hop, q in [0,1), built on the animation principles:
       - squash and stretch: hard squash on impact, spring out into a long stretch at take-off, a slight stretch reaching for the ground
       - anticipation: it sinks and coils (leaning forward over its toes) before it drives off
       - slow in / slow out: hang time at the top of each arc (flatter peak), quick at take-off and landing
       - arcs: the body travels a smooth arc and pitches with it, nose up rising, nose down falling
       - follow-through and overlap: legs trail then swing through; tail, ears and head lag on springs
       Stance (first 30%): toes land first, heels drop, legs fold (impact), hold coiled, then explode back onto the toes. */
    function hop(q, big, hm) {
      var Hh = (big ? 1.4 : 0.8) * (hm || 1);
      if (q < SF) {
        var u = q / SF;
        var impact = u < 0.22 ? easeOut(u / 0.22) : 1, coil = u < 0.22 ? 0 : u < 0.6 ? 1 : 1 - easeIn((u - 0.6) / 0.4);
        var sq = u < 0.22 ? 1.03 - 0.21 * impact : u < 0.6 ? 0.82 + 0.03 * Math.sin(Math.PI * (u - 0.22) / 0.38) : lerp(0.85, 1.12, easeIn((u - 0.6) / 0.4));
        var drive = easeIn(seg(u, 0.5, 1));
        return { h: 0, stance: true, squash: sq,
          lean: u < 0.6 ? lerp(0.12, 0.2, ease(u / 0.6)) : lerp(0.2, -0.3, ease((u - 0.6) / 0.4)),  // coils forward, then pitches up into the take-off
          leg: lerp(-0.55, 0.75, drive), foot: u < 0.22 ? lerp(0.74, 0.55, u / 0.22) : lerp(0.55, 1.45, drive),
          tail: lerp(0.4, -0.05, ease(u)), vy: 0, coil: coil };
      }
      var f = (q - SF) / (1 - SF), m = Math.abs(2 * f - 1), swing = ease(seg(f, 0.4, 0.9));
      var hh = (1 - Math.pow(m, 2.3)) * Hh;                                                    // flatter top = hang time
      return { h: hh, f: f,
        squash: f < 0.35 ? lerp(1.12, 1, easeOut(f / 0.35)) : f > 0.82 ? 1 + 0.05 * ease((f - 0.82) / 0.18) : 1, // stretch relaxes, then reaches for the ground
        lean: -0.3 + 0.48 * ease(f),                                                           // pitches with the arc
        leg: lerp(0.75, -0.6, swing), foot: lerp(1.45, 0.74, swing),
        tail: -0.05 + 0.45 * Math.sin(Math.PI * Math.min(f * 1.1, 1)), vy: (2.3 * Math.pow(m, 1.3) * (f < 0.5 ? 1 : -1)) * Hh * 0.5 };
    }
    // body x for a hop between two footfalls (face: 1 = facing right, -1 = left)
    function hopX(q, big, p0, p1, face) {
      var hp = hop(q, big);
      if (hp.stance) return p0 - toeX(hp) * s * face;
      var xo = p0 - toeX(hop(SF - 0.0001, big)) * s * face, xl = p1 - toeX(hop(0, big)) * s * face;
      return lerp(xo, xl, hp.f);
    }
    function applyHop(P, hp) { P.lean = hp.lean; P.leg = hp.leg; P.foot = hp.foot; P.squash = hp.squash; P.tail = hp.tail; P.ear = -0.2 - 0.35 * hp.vy; } // ears flick back on take-off
    // a hop on the spot (celebrating): q in [0,1)
    function bounceInPlace(P, q, high) { var hp = hop(q, false); P.squash = hp.squash; P.leg = lerp(STAND.leg, hp.leg, 0.35); P.foot = lerp(STAND.foot, hp.foot, 0.35); return hp.h * (high || 0.7); }

    function kTarget(t) {
      var P = { lean: STAND.lean, leg: STAND.leg, foot: STAND.foot, squash: 1, tail: 0.45, ear: 0, head: 0, arm: null, arm2: null }, x = null, h = 0, vy = 0, plant = plantStand;
      if (t < T.gather) {
        var n = Math.floor(t / HOP), q = (t % HOP) / HOP, hp = hop(q, false, HM[n]);
        applyHop(P, hp); h = hp.h; vy = hp.vy; x = hopX(q, false, plantRun(n), plantRun(n + 1), 1);
        if (q > 0.75 && n === NH - 1) { var ab = ease(seg(q, 0.75, 1)); P.arm = lerp(0.09, -0.9, ab); P.armLen = lerp(23, 34, ab); } // cocks the arm (anticipation)
      } else if (t < T.land) {                                                     // gather leap: bigger
        var q2 = (t - T.gather) / (T.land - T.gather), hp2 = hop(q2, true);
        applyHop(P, hp2); P.lean -= 0.1; h = hp2.h; vy = hp2.vy; x = hopX(q2, true, plantRun(NH), plantStand, 1);
        P.arm = lerp(-0.9, -1.1, ease(q2)); P.armLen = 34;
      } else if (t < T.leave) {
        var imp = seg(t, T.land, T.land + 0.2);
        P.squash = 1 - 0.2 * Math.sin(Math.PI * Math.min(imp * 1.4, 1)) * (1 - imp * 0.3);
        P.leg = lerp(-0.62, -0.75, imp); P.foot = lerp(0.62, 0.75, imp);
        var whip = seg(t, T.land + 0.04, T.release + 0.2);
        if (t < T.release + 0.2) { P.arm = lerp(-1.1, -2 * Math.PI - 0.1, easeIn(whip) * 0.6 + ease(whip) * 0.4); P.armLen = 34; }
        else if (t < 3.82) { P.arm = lerp(-2 * Math.PI - 0.1, -2 * Math.PI - 0.55, ease(seg(t, T.release + 0.2, 3.82))); P.armLen = 34; }
        else if (t < 4.12) { var bk = ease(seg(t, 3.82, 4.12)); P.arm = lerp(-2 * Math.PI - 0.55, -2 * Math.PI + 0.09, bk); P.armLen = lerp(34, 23, bk); }
        P.lean = t < T.release ? lerp(-0.42, -0.72, ease(seg(t, T.land, T.release - 0.04))) : lerp(-0.72, -0.05, back(seg(t, T.release - 0.04, T.release + 0.22)));
        if (t > 3.68) P.lean = lerp(-0.05, -0.45, ease(seg(t, 3.68, 3.98)));
        P.tail = 0.45 - 0.25 * Math.sin(Math.PI * seg(t, T.release - 0.1, 3.8));
        P.ear = -0.3 * Math.sin(Math.PI * seg(t, T.release - 0.15, 3.8));
        if (t > T.hit) reaction(t, P);
        h = P._h || 0;
        if (t > T.leave - 0.22) { var cr = Math.sin(Math.PI * seg(t, T.leave - 0.22, T.leave)); P.squash = 1 - 0.14 * cr; P.lean -= 0.1 * cr; }   // anticipation
      } else {                                                                     // hops away to the left
        var tq = t - T.leave, n3 = Math.floor(tq / HOP), q3 = (tq % HOP) / HOP, hp3 = hop(q3, false, HM[(n3 + 3) % HM.length]);
        applyHop(P, hp3); h = hp3.h; vy = hp3.vy; P.head = 0.1;
        x = hopX(q3, false, n3 === 0 ? plantStand : plantOff(n3 - 1), plantOff(n3), -1);
        if (OUT === 'caught') { P.arm = -Math.PI + 0.35; P.armLen = 30; }           // carries the ball off, held high
      }
      var fs = faceScale(t);
      if (x === null) x = plant - toeX(P) * s * fs;                               // standing: toes stay planted
      return { x: x, h: h, vy: vy, P: P, face: fs };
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
    function faceScale(t) {
      var tt = OUT === 'six' || OUT === 'miss' ? T.turn : T.leave - 0.2; if (t < tt) return 1;
      var u = seg(t, tt, tt + 0.2); return u >= 1 ? -1 : Math.cos(Math.PI * ease(u));
    }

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
      if (OUT === 'caught' && t >= T.catchAt - 0.02) {                       // in the paw from here on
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

      window.TWACricket.state = { t: t, end: OUT }; // read-only progress, handy for checking
      var K = kTarget(t), Q = bTarget(t), P = K.P;
      // personality: little ear twitches while it stands; a tail thump when it's annoyed
      if (t > twitchAt && t > T.land && t < T.leave) { SP.ear.v += (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 5); twitchAt = t + 0.9 + Math.random() * 0.9; }
      if (T.thump && !flags.thump && t > T.thump) { flags.thump = 1; SP.tail.v -= 14; setTimeout(function () {}, 0); flags.thumpDust = t + 0.12; }
      if (flags.thumpDust && t > flags.thumpDust) { flags.thumpDust = 0; puff(K.x + 85 * s * (K.face < 0 ? 1 : -1), ground, 7, 14, 24); }
      stepSprings({ lean: P.lean, tail: P.tail + 0.06 * K.vy, ear: P.ear, head: P.head, batA: Q.a, blean: Q.lean }, Math.max(dt, 0.0001));
      P.lean = SP.lean.x; P.tail = SP.tail.x; P.ear = SP.ear.x; P.head = SP.head.x;
      Q.a = SP.batA.x; Q.lean = SP.blean.x;
      var kx = K.x, ky = ground - K.h * 36 * s, fs = K.face;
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
      gc.beginPath(); gc.ellipse(batX - 2 * s, ground + 1.5, 22 * s, 2.8 * s, 0, 0, Math.PI * 2); gc.fill();
      var stance = t < T.gather ? Math.floor(t / HOP) * 10 + ((t % HOP) / HOP < SF ? 1 : 0) : t < T.land ? 99 : t < T.leave ? (K.h > 0.05 ? 150 : 151) : 200 + Math.floor((t - T.leave) / HOP) * 10 + (((t - T.leave) % HOP) / HOP < SF ? 1 : 0);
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
      render(bSp, batX - 75 * s, function (x) { x.translate(batX, ground); x.scale(-s, s); batsman(x, Q); });
      if (!release && t >= T.release && P.arm != null) { var hd = kHand(P); release = { x: kx + hd.x * s, y: ky + hd.y * s }; }
      var kAlpha = 1 - ease(seg(t, T.kfade, T.kfade + 0.7));
      if (kAlpha > 0) { F.globalAlpha = kAlpha; render(kSp, kx - 135 * s, function (x) { x.translate(kx, ky); x.scale(s * fs, s); kangaroo(x, P); }); F.globalAlpha = 1; }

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

      if (t >= T.end || !allowed()) { finish(); return; }
      raf = requestAnimationFrame(frame);
    }
    function finish() {
      if (done) return; done = true;
      cancelAnimationFrame(raf); cvs.forEach(function (el) { el.remove(); }); playing = false;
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
