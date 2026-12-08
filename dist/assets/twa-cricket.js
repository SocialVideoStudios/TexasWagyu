/* TWA homepage, Boxing Day: a kangaroo hops in and bowls to a batsman, who hits it for six.
   Silhouette style (dark shapes with a soft light edge). Runs about every 2½ minutes when staff
   switch it on (Admin → Site settings), unless the visitor turns holiday effects off or prefers reduced motion. */
(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  var timer = 0, playing = false;
  var INK = '#0d1d3d', EDGE = 'rgba(255,246,226,.95)', BALL = '#c8102e';

  function allowed() {
    if (reduce && reduce.matches) return false;
    if (window.TWAPreviewFx === 'cricket') return true;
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
  var seg = function (t, a, b) { return clamp((t - a) / (b - a), 0, 1); };

  // Kangaroo, facing right, feet at (0,0). pose: { lean, air (0..1), arm (angle from straight down, + forward), armLen }
  function kangaroo(c, pose) {
    c.save();
    // tail: a long tapered prop to the ground
    c.beginPath();
    c.moveTo(-6, -34);
    c.quadraticCurveTo(-34, -18, -64, -1 + pose.air * -10);
    c.lineTo(-62, 3 + pose.air * -10);
    c.quadraticCurveTo(-30, -6, -2, -22);
    c.closePath(); c.fill();
    // big hind leg: thigh + long foot (swings back in the air)
    c.save();
    c.translate(-2, -20);
    c.beginPath(); c.ellipse(0, 0, 14, 11, -0.4, 0, Math.PI * 2); c.fill();
    c.rotate(pose.air * 0.9);
    c.beginPath(); c.moveTo(-6, 8); c.lineTo(-2, 22); c.lineTo(26, 22); c.lineTo(26, 18); c.lineTo(6, 14); c.closePath(); c.fill();
    c.restore();
    // body, leaning
    c.save();
    c.rotate(pose.lean);
    c.beginPath(); c.ellipse(2, -44, 15, 26, 0.18, 0, Math.PI * 2); c.fill();
    // neck + head
    c.beginPath(); c.moveTo(4, -64); c.quadraticCurveTo(10, -76, 16, -78); c.lineTo(20, -70); c.quadraticCurveTo(12, -64, 12, -58); c.closePath(); c.fill();
    c.beginPath(); c.ellipse(18, -78, 9, 6, 0.25, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(22, -80); c.quadraticCurveTo(30, -76, 30, -72); c.quadraticCurveTo(24, -71, 20, -73); c.closePath(); c.fill();
    // ears
    c.beginPath(); c.moveTo(12, -82); c.lineTo(8, -96); c.lineTo(16, -84); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(15, -83); c.lineTo(14, -97); c.lineTo(19, -84); c.closePath(); c.fill();
    // little front arm
    c.lineCap = 'round'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(12, -54); c.quadraticCurveTo(20, -50, 21, -44); c.stroke();
    // bowling arm
    if (pose.arm != null) {
      var L = pose.armLen || 26, sx = 6, sy = -60;
      c.lineWidth = 5;
      c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + Math.sin(pose.arm) * L, sy + Math.cos(pose.arm) * L); c.stroke();
    }
    c.restore();
    c.restore();
  }
  // where the bowling hand is, in the kangaroo's own coordinates
  function kHand(pose) {
    var L = pose.armLen || 26, sx = 6, sy = -60, x = sx + Math.sin(pose.arm) * L, y = sy + Math.cos(pose.arm) * L;
    var co = Math.cos(pose.lean), si = Math.sin(pose.lean);
    return { x: x * co - y * si, y: x * si + y * co };
  }

  // Batsman, facing right (mirrored on screen to face the bowler), feet at (0,0). bat = angle from straight down, + forward.
  function batHands(a) { return { x: 2 + Math.sin(a) * 14, y: -60 + Math.cos(a) * 14 }; }
  function batsman(c, a) {
    c.save();
    c.lineCap = 'round'; c.lineJoin = 'round';
    // legs with pads
    c.lineWidth = 8;
    c.beginPath(); c.moveTo(-2, -38); c.lineTo(-9, 0); c.moveTo(3, -38); c.lineTo(11, 0); c.stroke();
    c.lineWidth = 4;
    c.beginPath(); c.moveTo(-9, 0); c.lineTo(-2, 0); c.moveTo(11, 0); c.lineTo(17, 0); c.stroke();
    // torso
    c.lineWidth = 12;
    c.beginPath(); c.moveTo(0, -38); c.lineTo(2, -62); c.stroke();
    // head + helmet peak
    c.beginPath(); c.arc(4, -74, 7.5, 0, Math.PI * 2); c.fill();
    c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(7, -77); c.lineTo(14, -75); c.moveTo(10, -72); c.lineTo(11, -66); c.stroke();
    // arms to the hands
    var h = batHands(a);
    c.lineWidth = 4.5;
    c.beginPath(); c.moveTo(2, -62); c.lineTo(h.x, h.y); c.stroke();
    // bat: handle, then blade
    var dx = Math.sin(a), dy = Math.cos(a);
    c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(h.x, h.y); c.lineTo(h.x + dx * 11, h.y + dy * 11); c.stroke();
    c.lineWidth = 6.5; c.lineCap = 'butt';
    c.beginPath(); c.moveTo(h.x + dx * 11, h.y + dy * 11); c.lineTo(h.x + dx * 36, h.y + dy * 36); c.stroke();
    c.restore();
  }
  function stumps(c, x, y, s) {
    c.save(); c.lineCap = 'butt'; c.lineWidth = 2.2 * s;
    c.beginPath();
    for (var i = -1; i <= 1; i++) { c.moveTo(x + i * 4 * s, y); c.lineTo(x + i * 4 * s, y - 30 * s); }
    c.moveTo(x - 6 * s, y - 31.5 * s); c.lineTo(x + 6 * s, y - 31.5 * s);
    c.stroke(); c.restore();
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

    var s = small ? 0.7 : 1.2;
    var ground = H * (small ? 0.84 : 0.8);
    var span = Math.min(W * (small ? 0.74 : 0.56), 640);
    var bowlX = W / 2 - span / 2, batX = W / 2 + span / 2;
    var startX = -90 * s;
    // contact point: the middle of the bat at the hitting angle (batsman is mirrored to face left)
    var hitA = 0.3, hh = batHands(hitA), mid = { x: hh.x + Math.sin(hitA) * 24, y: hh.y + Math.cos(hitA) * 24 };
    var C = { x: batX - mid.x * s, y: ground + mid.y * s };
    var B = { x: lerp(bowlX, batX, 0.7), y: ground - 2 * s };
    var T = { run: 3.0, release: 3.55, bounce: 4.0, hit: 4.42, leave: 5.7, fade: 8.2, end: 9.2 };
    var release = null, trail = [], start = 0, raf = 0, done = false;

    function kPose(t) {
      if (t < T.run) { var ph = (t / 0.75) % 1, air = Math.sin(Math.PI * ph); return { lean: 0.12 + air * 0.22, air: air, arm: null }; }
      if (t < T.leave) {
        var u = ease(seg(t, T.run, T.release + 0.2));
        return { lean: -0.08 + 0.18 * Math.sin(Math.PI * seg(t, T.release - 0.35, T.release + 0.35)), air: 0, arm: lerp(-0.3, -2 * Math.PI + 0.5, u) };
      }
      var ph2 = ((t - T.leave) / 0.7) % 1, air2 = Math.sin(Math.PI * ph2); return { lean: 0.12 + air2 * 0.22, air: air2, arm: null };
    }
    function kX(t) {
      if (t < T.run) { var u = t / T.run; return lerp(startX, bowlX, u); }
      if (t < T.leave) return bowlX;
      return bowlX - (t - T.leave) * 150 * s; // hops back off the way it came
    }
    function kY(t, pose) { return ground - pose.air * (t < T.run ? 26 : 22) * s; }
    function batA(t) {
      if (t < 3.9) return 0.5;
      if (t < 4.25) return lerp(0.5, -2.3, ease(seg(t, 3.9, 4.25)));
      if (t < T.hit) return lerp(-2.3, hitA, seg(t, 4.25, T.hit));
      if (t < 4.75) return lerp(hitA, 2.6, ease(seg(t, T.hit, 4.75)));
      if (t < 5.4) return 2.6;
      return lerp(2.6, 3.1, ease(seg(t, 5.4, 5.8))) + Math.sin((t - 5.8) * 6) * (t > 5.8 ? 0.12 : 0); // bat raised, waving
    }
    function ballAt(t) {
      if (!release || t < T.release) return null;
      if (t < T.bounce) { var u = seg(t, T.release, T.bounce); return { x: lerp(release.x, B.x, u), y: lerp(release.y, B.y, u * u * 0.4 + u * 0.6) }; }
      if (t < T.hit) { var v = seg(t, T.bounce, T.hit); return { x: lerp(B.x, C.x, v), y: lerp(B.y, C.y, v) - Math.sin(Math.PI * v) * 6 * s }; }
      // hit for six: up and back over the bowler's head
      var k = t - T.hit, vx = -span * 0.75, vy = -H * 1.05, g = H * 0.7;
      return { x: C.x + vx * k, y: C.y + vy * k + 0.5 * g * k * k };
    }

    function frame(now) {
      if (!start) start = now;
      var t = (now - start) / 1000;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, W, H);
      var alpha = Math.min(seg(t, 0, 0.6), 1 - seg(t, T.fade, T.end));
      c.globalAlpha = alpha;
      c.fillStyle = INK; c.strokeStyle = INK;
      c.shadowColor = EDGE; c.shadowBlur = 5;

      // pitch line between the wickets
      c.save(); c.shadowBlur = 0; c.globalAlpha = alpha * 0.35; c.strokeStyle = EDGE; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(bowlX - 40 * s, ground + 1); c.lineTo(batX + 40 * s, ground + 1); c.stroke(); c.restore();
      stumps(c, bowlX + 44 * s, ground, s);
      stumps(c, batX + 22 * s, ground, s);

      // batsman (mirrored to face the bowler)
      c.save(); c.translate(batX, ground); c.scale(-s, s); batsman(c, batA(t)); c.restore();

      // kangaroo
      var kp = kPose(t), kx = kX(t), ky = kY(t, kp);
      if (!release && t >= T.release && kp.arm != null) { var hd = kHand(kp); release = { x: kx + hd.x * s, y: ky + hd.y * s }; }
      c.save(); c.translate(kx, ky); c.scale(t >= T.leave ? -s : s, s); kangaroo(c, kp); c.restore();

      // ball, with a short streak once it's hit
      var b = ballAt(t);
      if (b && b.y > -40) {
        if (t > T.hit) { trail.push(b); if (trail.length > 9) trail.shift(); }
        c.save(); c.shadowBlur = 0;
        for (var i = 0; i < trail.length; i++) { c.globalAlpha = alpha * (i / trail.length) * 0.4; c.fillStyle = EDGE; c.beginPath(); c.arc(trail[i].x, trail[i].y, 3 * s * (i / trail.length), 0, Math.PI * 2); c.fill(); }
        c.restore();
        c.save(); c.fillStyle = BALL; c.shadowColor = EDGE; c.shadowBlur = 6;
        c.beginPath(); c.arc(b.x, b.y, 4 * s, 0, Math.PI * 2); c.fill(); c.restore();
      }

      if (t >= T.end || !allowed()) { finish(); return; }
      raf = requestAnimationFrame(frame);
    }
    function finish() {
      if (done) return; done = true;
      cancelAnimationFrame(raf); cv.remove(); playing = false; window.TWAPreviewFx = null;
      schedule(130000 + Math.random() * 40000); // about every 2½ minutes
    }
    raf = requestAnimationFrame(frame);
  }

  window.TWACricket = { play: play };
  // first showing soon after the settings load (the sleigh goes first if both are on)
  window.addEventListener('twa-fx', function () { if (window.TWAFx && window.TWAFx.cricket) schedule(window.TWAFx.sleigh ? 70000 : 12000 + Math.random() * 8000); });
  schedule(60000);
  // Admin preview: ?fx=cricket plays it once right away, even if it's switched off.
  try { if (new URLSearchParams(location.search).get('fx') === 'cricket') setTimeout(function () { window.TWAPreviewFx = 'cricket'; play(); }, 1500); } catch (e) {}
})();
