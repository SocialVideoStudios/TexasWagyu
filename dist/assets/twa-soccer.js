/* TWA homepage: a soccer kick-about in silhouette, in the same style as the Boxing Day cricket.
   One player dribbles in from the left, the other walks in from the right. A pass along the ground, a trap,
   a flick-up and a few keepy-ups, then one of three endings (random, never the same twice running):
   volley: a volley into the headline lettering, where the ball bounces around;
   header: a lofted ball is headed into the lettering;
   chest: a lofted ball is chested down and volleyed into the lettering.
   Then the scorer celebrates and walks off, and the other player runs after the ball and dribbles it away.
   Motion follows the animation principles: anticipation (wind-ups, crouches), squash and stretch on the ball,
   arcs, ease in/out, follow-through and overlapping action (a ponytail, head and arms on springs).
   Solid cream figures, no outlines. Plays when staff switch it on (Admin → Site settings), unless the visitor
   turns holiday effects off or prefers reduced motion. ?fx=soccer on the homepage previews it (&end=header etc.). */
(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  var timer = 0, playing = false, lastOutcome = null;
  var EVERY = 5000; // TEMPORARY while reviewing: replay every 5 seconds (normally 30000)
  var previewing = false; try { previewing = new URLSearchParams(location.search).get('fx') === 'soccer'; } catch (e) {}
  var INK = '#fff4dc', CREAM = '255,244,220';

  function allowed() {
    if (window.TWAPreviewFx === 'soccer') return true;
    if (reduce && reduce.matches) return false;
    var f = window.TWAFx;
    return !!(f && f.soccer && f.visitorOn);
  }
  function schedule(ms) {
    clearTimeout(timer);
    timer = setTimeout(function () {
      if (document.hidden || !allowed()) { schedule(15000 + Math.random() * 15000); return; }
      if (window.TWAScene && window.TWAScene !== 'soccer') { schedule(2500); return; } // another scene is on: wait for it
      play();
    }, ms);
  }
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var lerp = function (a, b, u) { return a + (b - a) * u; };
  var ease = function (u) { u = clamp(u, 0, 1); return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; };
  var easeOut = function (u) { u = clamp(u, 0, 1); return 1 - (1 - u) * (1 - u); };
  var easeIn = function (u) { u = clamp(u, 0, 1); return u * u; };
  var seg = function (t, a, b) { return clamp((t - a) / (b - a), 0, 1); };
  function ell(c, x, y, rx, ry, r) { c.beginPath(); c.ellipse(x, y, rx, ry, r || 0, 0, Math.PI * 2); c.fill(); }
  function limb(c, x1, y1, x2, y2, w1, w2) { // tapered limb with round ends
    var dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    c.beginPath(); c.moveTo(x1 + nx * w1 / 2, y1 + ny * w1 / 2); c.lineTo(x2 + nx * w2 / 2, y2 + ny * w2 / 2);
    c.lineTo(x2 - nx * w2 / 2, y2 - ny * w2 / 2); c.lineTo(x1 - nx * w1 / 2, y1 - ny * w1 / 2); c.closePath(); c.fill();
    ell(c, x1, y1, w1 / 2, w1 / 2); ell(c, x2, y2, w2 / 2, w2 / 2);
  }
  function rot(x, y, a) { var co = Math.cos(a), si = Math.sin(a); return { x: x * co - y * si, y: x * si + y * co }; }

  /* ---------- A player, side-on, facing right, feet at (0,0). Units ≈ 1/100 of the player's height.
     Q = { L: [far leg, near leg] each { th: thigh angle from straight down (+ forward), k: knee bend },
           A: [far arm, near arm] each { a: upper-arm angle from down (+ forward), e: elbow bend (+ forward) },
           lean (+ forward, from the hip), head (+ chin down), jump (units), bob, hair (ponytail swing) }
     Player 0 has short hair; player 1 a ponytail. */
  var THIGH = 26, SHIN = 26, HIPY = -53;   // adult proportions: long legs, head about 1/7.5 of the height
  function hipOf(Q) { return { x: 0, y: HIPY + (Q.bob || 0) - (Q.jump || 0) }; }
  function legPts(Q, i) {
    var h = hipOf(Q), L = Q.L[i], kn = { x: h.x + Math.sin(L.th) * THIGH, y: h.y + Math.cos(L.th) * THIGH }, sa = L.th - L.k;
    var ft = { x: kn.x + Math.sin(sa) * SHIN, y: kn.y + Math.cos(sa) * SHIN };
    if (ft.y > -0.5) ft.y = -0.5;                                  // feet never go through the ground
    var pt = L.pt != null ? L.pt : clamp(-ft.y / 14, 0, 1);          // toes point when the foot is off the ground
    return { hip: h, knee: kn, foot: ft, fa: -sa * pt * 0.9 + (L.toe || 0) };
  }
  function shoulderOf(Q) { var h = hipOf(Q), d = rot(1, -33, Q.lean || 0); return { x: h.x + d.x, y: h.y + d.y }; }
  function headOf(Q) { var sh = shoulderOf(Q), d = rot(2.5, -11.5, (Q.lean || 0) + (Q.head || 0) * 0.5); return { x: sh.x + d.x, y: sh.y + d.y }; }
  function chestOf(Q) { var h = hipOf(Q), d = rot(7, -25, Q.lean || 0); return { x: h.x + d.x, y: h.y + d.y }; }
  /* Drawn in 3D and turned about the vertical axis (yaw 0 = side-on facing right, π/2 = facing you, π = facing
     left), so turning round shows the body rotate: the legs and shoulders spread apart as it comes round to the
     front, instead of a flat cut-out flipping over. Joints: x forward, y down, z across the body. */
  function player(c, Q, who, yaw) {
    var C = Math.cos(yaw || 0), S = Math.sin(yaw || 0), aS = Math.abs(S);
    function P(x, y, z) { return { x: x * C + z * S, y: y }; }
    function seg3(a, b, w1, w2) { limb(c, a.x, a.y, b.x, b.y, w1, w2); }
    var i, p, h = hipOf(Q), sh = shoulderOf(Q), hd = headOf(Q);
    for (i = 0; i < 2; i++) {                                     // legs: flared shorts, bare thigh, calf, sock, boot
      p = legPts(Q, i); var z = i ? 5.2 : -5.2;
      var H0 = P(p.hip.x, p.hip.y, z), K = P(p.knee.x, p.knee.y, z), Fo = P(p.foot.x, p.foot.y, z);
      var hem = P(lerp(p.hip.x, p.knee.x, 0.52), lerp(p.hip.y, p.knee.y, 0.52), z * 1.05);
      var mid = { x: lerp(hem.x, K.x, 0.5), y: lerp(hem.y, K.y, 0.5) }, calf = { x: lerp(K.x, Fo.x, 0.33), y: lerp(K.y, Fo.y, 0.33) };
      seg3(hem, K, 8.4, 6.4);                                       // bare thigh, tapering to the knee
      seg3(K, calf, 6.6, 7.6); seg3(calf, Fo, 7.4, 4.4);              // calf muscle, then down to the ankle
      // shorts: a flared leg that ends square at the hem, wider than the bare thigh below
      var dx = hem.x - H0.x, dy = hem.y - H0.y, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, w0 = 6.6, w1 = 7;
      c.beginPath(); c.moveTo(H0.x + nx * w0, H0.y + ny * w0); c.lineTo(hem.x + nx * w1, hem.y + ny * w1); c.lineTo(hem.x - nx * w1, hem.y - ny * w1); c.lineTo(H0.x - nx * w0, H0.y - ny * w0); c.closePath(); c.fill();
      ell(c, hem.x, hem.y, 0.6, 0.6);
      // boot, foreshortened as the body turns
      var fx = Math.cos(p.fa), fy = Math.sin(p.fa), bl = Math.max(3.4, 7 * Math.abs(C)), ang = Math.atan2(fy, fx * C);
      ell(c, Fo.x + fx * C * 2.6, Fo.y + fy * 2.6 - 0.4, bl, 2.7, Math.abs(C) < 0.25 ? 0 : ang);
      void mid;
    }
    var hc = P(h.x, h.y, 0), shc = P(sh.x, sh.y, 0);
    seg3(P(h.x, h.y - 1, 0), P(h.x, h.y + 4, 0), lerp(13, 19, aS), lerp(13, 19, aS));   // seat of the shorts
    // shirt: chest depth side-on, broad shoulders tapering to the waist from the front; rounded shoulders on top
    var tdx = shc.x - hc.x, tdy = shc.y - hc.y, tl = Math.hypot(tdx, tdy) || 1, ux = tdx / tl, uy = tdy / tl, tnx = -uy, tny = ux;
    var wW = lerp(6.4, 8.2, aS), wC = lerp(8.2, 10.6, aS), bot = { x: hc.x - ux * 1, y: hc.y - uy * 1 }, top = { x: shc.x + ux * 1.5, y: shc.y + uy * 1.5 };
    var ch = { x: lerp(bot.x, top.x, 0.72), y: lerp(bot.y, top.y, 0.72) }, fwd = lerp(1.4, 0, aS) * Math.sign(C || 1);   // chest a little forward side-on
    c.beginPath(); c.moveTo(bot.x + tnx * wW, bot.y + tny * wW);
    c.quadraticCurveTo(ch.x + tnx * wC + ux * -2 + fwd * tnx * 0, ch.y + tny * wC, top.x + tnx * wC * 0.92, top.y + tny * wC * 0.92);
    c.lineTo(top.x - tnx * wC * 0.92, top.y - tny * wC * 0.92);
    c.quadraticCurveTo(ch.x - tnx * wC, ch.y - tny * wC, bot.x - tnx * wW, bot.y - tny * wW); c.closePath(); c.fill();
    c.save(); c.translate(top.x, top.y); c.rotate(Math.atan2(uy, ux) + Math.PI / 2); ell(c, 0, 0, wC * 0.95, 4.2); c.restore();   // shoulders
    void fwd;
    var hp = P(hd.x, hd.y, 0);
    seg3(P(sh.x + 0.5, sh.y + 1, 0), P(hd.x - 0.5, hd.y + 5, 0), 5.2, 4.6);   // neck
    ell(c, hp.x, hp.y, lerp(6.4, 6.0, aS), 7.4, (Q.lean || 0) * 0.5 * C);   // head
    var hr = (Q.lean || 0) * 0.5 + (Q.head || 0) * 0.3;
    if (who === 0) { var hcap = P(hd.x - 1.3, hd.y - 3.4, 0); ell(c, hcap.x, hcap.y, lerp(6.7, 6.4, aS), 4.6, hr * C); } // short hair
    else {                                                            // hair pulled back into a ponytail that swings
      var hcap2 = P(hd.x - 0.8, hd.y - 3.2, 0); ell(c, hcap2.x, hcap2.y, lerp(6.6, 6.3, aS), 4.8, hr * C);
      var tie = P(hd.x - 5.8, hd.y - 3.6, 0);
      c.save(); c.translate(tie.x, tie.y); c.scale(Math.abs(C) < 0.2 ? (C < 0 ? -0.2 : 0.2) : C, 1); c.rotate(0.55 + (Q.hair || 0));
      c.beginPath(); c.moveTo(-2, 0); c.quadraticCurveTo(-3.8, 7, -1.6, 13); c.quadraticCurveTo(0.9, 8, 2, 0); c.closePath(); c.fill(); ell(c, 0, 0, 2.4, 2.4);
      c.restore();
    }
    for (i = 0; i < 2; i++) {                                     // arms: short sleeve, forearm, hand
      var A = Q.A[i], az = i ? 10.5 : -10.5, sx = sh.x + (i ? 1 : -1) * 0.8, sy = sh.y + 2.5;
      var el = { x: sx + Math.sin(A.a) * 15.5, y: sy + Math.cos(A.a) * 15.5 }, fa2 = A.a + A.e, hn = { x: el.x + Math.sin(fa2) * 14, y: el.y + Math.cos(fa2) * 14 };
      var S0 = P(sx, sy, az), E = P(el.x, el.y, az * 1.05), Hn = P(hn.x, hn.y, az * 1.05);
      seg3(S0, { x: lerp(S0.x, E.x, 0.5), y: lerp(S0.y, E.y, 0.5) }, 8, 7.4);   // sleeve
      seg3(S0, E, 5.6, 4.8); seg3(E, Hn, 4.6, 3.8); ell(c, Hn.x, Hn.y, 2.7, 2.9);
    }
  }
  // which way they face during a turn: from yaw0, a half turn round towards the viewer
  function yawOf(face, turnU, f0) { if (turnU == null) return face > 0 ? 0 : Math.PI; var u = turnU; return (f0 > 0 ? 0 : Math.PI) + Math.PI * (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2); }

  /* ---------- Poses ---------- */
  function leg(th, k, pt) { return { th: th, k: k, pt: pt }; }
  function arm(a, e) { return { a: a, e: e }; }
  function mixLeg(p, q, u) { return { th: lerp(p.th, q.th, u), k: lerp(p.k, q.k, u), pt: p.pt == null && q.pt == null ? null : lerp(p.pt == null ? 0 : p.pt, q.pt == null ? 0 : q.pt, u) }; }
  function mixArm(p, q, u) { return { a: lerp(p.a, q.a, u), e: lerp(p.e, q.e, u) }; }
  function mixQ(P, R, u) {
    return { L: [mixLeg(P.L[0], R.L[0], u), mixLeg(P.L[1], R.L[1], u)], A: [mixArm(P.A[0], R.A[0], u), mixArm(P.A[1], R.A[1], u)],
      lean: lerp(P.lean || 0, R.lean || 0, u), head: lerp(P.head || 0, R.head || 0, u), jump: lerp(P.jump || 0, R.jump || 0, u), bob: lerp(P.bob || 0, R.bob || 0, u) };
  }
  function stand(t, ready) {                       // idle: breathing; "ready" is up on the toes, knees soft
    var br = Math.sin(t * 2.6);
    if (ready) return { L: [leg(-0.12, 0.32), leg(0.16, 0.3)], A: [arm(0.25, 0.9), arm(0.3, 0.9)], lean: 0.12, head: 0.1, bob: 2.2 + 0.9 * Math.abs(Math.sin(t * 5)) };
    return { L: [leg(-0.06, 0.06), leg(0.08, 0.08)], A: [arm(-0.05 + 0.02 * br, 0.2), arm(0.06 + 0.02 * br, 0.25)], lean: 0.02 + 0.01 * br, head: 0, bob: 0.3 * br };
  }
  /* Walking and running. Walk: hip highest as the legs pass, heel strike. Run: knee drive, a back-kick, a little
     flight, arms pumping. amp scales down as they slow. */
  function gait(ph, run, amp) {
    var L = [], sn = Math.sin(ph);
    for (var li = 0; li < 2; li++) {
      var p = ph + (li ? 0 : Math.PI), sw = Math.cos(p), th = Math.sin(p) * amp + (run && sw > 0 ? 0.25 * sw : 0);
      var bend = sw > 0 ? Math.pow(sw, 1.4) * (run ? 1.6 : 0.7) : (run ? 0.12 : 0.05);
      if (run && sw < 0 && Math.sin(p) < 0) bend += 0.9 * Math.pow(-sw, 2) * -Math.sin(p);
      L.push(leg(th, bend));
    }
    var aa = (run ? 0.9 : 0.42) * amp / (run ? 0.8 : 0.36), ae = run ? 1.45 : 0.35;
    return { L: L, A: [arm(Math.sin(ph) * aa * 0.8 + (run ? 0.15 : 0), ae), arm(-Math.sin(ph) * aa * 0.8 + (run ? 0.15 : 0), ae)],
      lean: run ? 0.2 : 0.05, head: 0.05, bob: run ? -3 * Math.abs(sn) + 1.2 : -2 * (1 - Math.abs(sn)) };
  }
  /* A kick with the near leg over window [t0, t1], contact at 55%. kind: 'pass' (along the ground), 'lift'
     (a short dig under the ball), 'lob' (scooped high), 'volley' (foot at hip height, leaning back). */
  var KICK = {
    pass: { back: leg(-0.6, 1.5), hit: leg(0.42, 0.12, 0.2), thru: leg(0.95, 0.3, 0.6), lean: [0.15, 0.0, 0.08] },
    lift: { back: leg(-0.25, 0.9), hit: leg(0.38, 0.35, 0.5), thru: leg(0.75, 0.5, 0.8), lean: [0.1, 0.02, 0.0] },
    lob: { back: leg(-0.55, 1.4), hit: leg(0.75, 0.15, 0.9), thru: leg(1.35, 0.25, 1), lean: [0.12, -0.15, -0.2] },
    volley: { back: leg(-0.3, 1.6), hit: leg(1.15, 0.12, 1), thru: leg(1.65, 0.2, 1), lean: [0.05, -0.38, -0.25] }
  };
  function kickQ(t, t0, t1, kind, base) {
    var K = KICK[kind], u = seg(t, t0, t1), Q = mixQ(base, base, 0), L1, ln;
    if (u < 0.3) { var a = ease(u / 0.3); L1 = mixLeg(base.L[1], K.back, a); ln = lerp(base.lean || 0, K.lean[0], a); }
    else if (u < 0.55) { var b = easeIn((u - 0.3) / 0.25); L1 = mixLeg(K.back, K.hit, b); ln = lerp(K.lean[0], K.lean[1], b); }  // accelerates into the ball
    else if (u < 0.72) { var c2 = easeOut((u - 0.55) / 0.17); L1 = mixLeg(K.hit, K.thru, c2); ln = lerp(K.lean[1], K.lean[2], c2); } // follow-through
    else { var d = ease((u - 0.72) / 0.28); L1 = mixLeg(K.thru, base.L[1], d); ln = lerp(K.lean[2], base.lean || 0, d); }
    Q.L[1] = L1; Q.lean = ln;
    var sup = Math.sin(Math.PI * u);                                  // the standing leg bends to support; arms out for balance
    Q.L[0] = mixLeg(base.L[0], leg(-0.14, 0.35), sup);
    Q.A[0] = mixArm(base.A[0], arm(kind === 'volley' ? 1.5 : 0.9, 0.5), sup); Q.A[1] = mixArm(base.A[1], arm(-0.7, 0.4), sup);
    Q.head = lerp(base.head || 0, kind === 'volley' || kind === 'lob' ? -0.1 : 0.35, sup);
    Q.bob = (base.bob || 0) + 1.5 * sup;
    return Q;
  }
  var TRAP = leg(1.05, 1.45, 0);

  function play() {
    if (playing || !allowed()) return;
    if (window.TWAScene && window.TWAScene !== 'soccer') { schedule(2500); return; }
    playing = true; window.TWAScene = 'soccer';
    var W = window.innerWidth, H = window.innerHeight, small = W < 820;
    var dpr = Math.min(window.devicePixelRatio || 1, 2), bdpr = Math.min(dpr, 1.5);
    var s = small ? 0.29 : clamp(W / 2600, 0.46, 0.6);
    var hero = document.querySelector('.hero'), pos = 'absolute', ground;
    W = document.documentElement.clientWidth || W;
    // stand on the photo's bottom edge when it's in view, otherwise just above the bottom of the window
    var viewBottom = window.scrollY + H - 8;
    if (hero) { var hb = Math.round(hero.getBoundingClientRect().bottom + window.scrollY) - 1; ground = hb <= viewBottom && hb >= window.scrollY + 140 ? hb : Math.round(viewBottom); }
    else { pos = 'fixed'; ground = Math.round(H * (small ? 0.93 : 0.92)); }
    var edge = (function () {
      var e = document.querySelector('.hero-inner') || document.querySelector('main .wrap, .wrap');
      if (e) { var r = e.getBoundingClientRect(), cs = getComputedStyle(e), l = r.left + (parseFloat(cs.paddingLeft) || 0), rt = r.right - (parseFloat(cs.paddingRight) || 0); if (rt - l > 200) return [l, rt]; }
      return [W * 0.08, W * 0.92];
    })();
    (function () {                                   // keep clear of floating buttons (e.g. the Cart button)
      var gy = ground - window.scrollY;
      function check(el, inOverlay) {
        var cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return;
        if (!inOverlay && cs.position !== 'fixed') return;
        var r = el.getBoundingClientRect(); if (r.width < 20 || r.height < 20 || r.width > W * 0.5) return;
        if (r.top < gy + 4 && r.bottom > gy - 90) {
          if (r.left > W * 0.55) edge[1] = Math.min(edge[1], r.left - 14);
          else if (r.right < W * 0.45) edge[0] = Math.max(edge[0], r.right + 14);
        }
      }
      Array.prototype.forEach.call(document.querySelectorAll('body *'), function (el) {
        check(el, false);
        if (el.shadowRoot) Array.prototype.forEach.call(el.shadowRoot.querySelectorAll('button, a, [role=button]'), function (x) { check(x, true); });
      });
    })();
    var xa = edge[0] + 24 * s, xb = edge[1] - 24 * s;

    // layers: ground band, figures band, ball layer (clears only where it drew)
    var top = Math.floor(ground - 215 * s), bandH = Math.ceil(ground - top + 14 * s);
    function mk(z, w, h, y, r) {
      var el = document.createElement('canvas'); el.setAttribute('aria-hidden', 'true');
      el.width = Math.round(w * r); el.height = Math.round(h * r);
      el.style.cssText = 'position:' + pos + ';left:0;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px;pointer-events:none;z-index:' + z + ';will-change:transform,opacity';
      document.body.appendChild(el); return el;
    }
    var gcv = mk(30, W, bandH, top, dpr), fcv = mk(31, W, bandH, top, dpr);
    var bTop = pos === 'fixed' ? 0 : Math.max(0, ground - Math.max(H, 700)), bH = ground + 20 - bTop;
    var bcv = mk(32, W, bH, bTop, bdpr);
    var gc = gcv.getContext('2d'), F = fcv.getContext('2d'), c = bcv.getContext('2d'), cvs = [gcv, fcv, bcv], dirty = null;
    function sprite(w) { var a = document.createElement('canvas'); a.width = Math.ceil(w * dpr); a.height = Math.ceil(bandH * dpr); return { w: w, a: a, ac: a.getContext('2d') }; }
    function render(sp, left, draw) {
      var ac = sp.ac; ac.setTransform(1, 0, 0, 1, 0, 0); ac.clearRect(0, 0, sp.a.width, sp.a.height);
      ac.setTransform(dpr, 0, 0, dpr, -left * dpr, -top * dpr); ac.fillStyle = INK; ac.strokeStyle = INK; draw(ac);
      F.drawImage(sp.a, Math.round(left * dpr), 0);
    }
    var spA = sprite(160 * s), spB = sprite(160 * s);

    /* ---------- How it ends (random, never the same twice running). ?fx=soccer&end=chest previews one. ---------- */
    var forced = null; try { forced = new URLSearchParams(location.search).get('end'); } catch (e) {}
    var OUT = forced && /^(volley|header|chest)$/.test(forced) ? forced : (function () {
      var pool = ['volley', 'header', 'chest'].filter(function (o) { return o !== lastOutcome; });
      return pool[Math.floor(Math.random() * pool.length)];
    })();
    lastOutcome = OUT;
    var T = { inA: 2.0, inB: 2.3, pass0: 2.3, pass1: 2.88, arr: 3.45, flick0: 3.62, flick1: 3.98, j1: 4.42, j2: 4.98, j3: 5.52, shot: 6.08 };
    T.passHit = lerp(T.pass0, T.pass1, 0.55); T.flickHit = T.flick0 + (T.flick1 + 0.2 - T.flick0) * 0.62;
    var shooter = OUT === 'volley' ? 1 : 0;
    if (OUT === 'header') { T.hd = 7.05; T.goal = T.hd; }
    if (OUT === 'chest') { T.ch = 7.0; T.vol0 = 7.3; T.vol1 = 7.88; T.volHit = lerp(T.vol0, T.vol1, 0.55); T.goal = T.volHit; }
    if (OUT === 'volley') { T.vol0 = T.shot - 0.32; T.vol1 = T.shot + 0.26; T.volHit = T.shot; T.goal = T.shot; }
    T.cheer = T.goal + 0.5; T.leave = T.goal + 1.75; T.fetch = T.cheer + 1.15;

    var RS = clamp((xb - xa) / 2.6, 150, 300), RSTEP = RS / 4.2, WS = Math.max(50, 110 * s), WSTEP = WS / 2.0;
    var bR = Math.max(7 * s, 3.6), bRu = bR / s, GJ = 1500 * s, GB = H * 0.85;

    // where the ball sits for each touch (in the player's own units, facing right)
    function tipOf(Q, i, kind) {
      var p = legPts(Q, i), f = rot(1, 0, p.fa), up = rot(0, -1, p.fa);
      if (kind === 'ground') return { x: p.foot.x + 8 + bRu * 0.7, y: -bRu };
      if (kind === 'knee') return { x: p.knee.x + 2, y: p.knee.y - 4.5 - bRu };
      if (kind === 'volley') return { x: p.foot.x + f.x * (5 + bRu) + up.x * 2, y: p.foot.y + f.y * (5 + bRu) + up.y * 2 };
      return { x: p.foot.x + f.x * 4 + up.x * (3 + bRu), y: p.foot.y + f.y * 4 + up.y * (3 + bRu) }; // on the laces
    }
    function world(px, face, pt) { return { x: px + face * pt.x * s, y: ground + pt.y * s }; }

    /* ---------- Scripted part: everyone's pose as a function of time ---------- */
    var aStart = xa - RS * 0.25 - RS * (T.inA - 0.5), bStart = xb + WS * 0.2 + WS * (T.inB - 0.4);
    function approach(t, x1, v, Tin, dd, dir) {      // constant speed, then a smooth stop at x1 by Tin
      if (t < Tin - dd) return { x: x1 - dir * (v * dd / 2 + v * (Tin - dd - t)), v: v };
      var r = Math.max(0, Tin - t); return { x: x1 - dir * v * r * r / (2 * dd), v: v * r / dd };
    }
    function aScript(t) {                            // player A (left, faces right)
      var r = { x: xa, face: 1, Q: stand(t, false) };
      if (t < T.inA) {
        var m = approach(t, xa, RS, T.inA, 0.5, 1), ph = (m.x - aStart) / RSTEP * Math.PI, sp = m.v / RS;
        r.x = m.x; r.Q = mixQ(stand(t, false), gait(ph, sp > 0.45, 0.25 + 0.55 * sp), clamp(sp * 3, 0, 1)); r.v = m.v; return r;
      }
      if (t < T.pass1 + 0.1) { r.Q = kickQ(t, T.pass0, T.pass1, 'pass', stand(t, false)); return r; }
      var base = stand(t, true);
      if (OUT === 'header') {
        r.Q = mixQ(stand(t, false), base, ease(seg(t, T.pass1, T.pass1 + 0.4)));
        r.Q.head = t > T.shot ? -0.45 : 0.1;                         // watches it come
        var cr = Math.sin(Math.PI * seg(t, T.hd - 0.5, T.hd - 0.28));       // crouch (anticipation)
        if (cr > 0) { r.Q.L[0].k += 0.6 * cr; r.Q.L[1].k += 0.6 * cr; r.Q.L[0].th -= 0.25 * cr; r.Q.L[1].th += 0.2 * cr; r.Q.bob += 7 * cr; r.Q.A[0].a = lerp(0.25, -0.6, cr); r.Q.A[1].a = lerp(0.3, -0.6, cr); }
        if (t > T.hd - 0.28 && t < T.hd + 0.32) {                     // jump: apex at the header
          var jf = seg(t, T.hd - 0.28, T.hd + 0.32), apex = 0.28 / 0.6;
          r.Q.jump = 18 * (jf < apex ? 1 - Math.pow(1 - jf / apex, 2) : 1 - Math.pow((jf - apex) / (1 - apex), 2));
          var tuck = Math.sin(Math.PI * jf); r.Q.L[0] = leg(-0.35 * tuck, 0.2 + 0.9 * tuck); r.Q.L[1] = leg(0.45 * tuck, 0.2 + 0.9 * tuck);
          r.Q.A[0] = arm(1.3 * tuck, 0.4); r.Q.A[1] = arm(1.1 * tuck, 0.5);
          r.Q.lean = jf < apex ? lerp(0.1, -0.32, ease(jf / apex)) : lerp(-0.32, 0.42, easeOut((jf - apex) / 0.25)) ; // arches back, snaps the head through
          if (jf > apex + 0.25) r.Q.lean = lerp(0.42, 0.1, ease((jf - apex - 0.25) / (1 - apex - 0.25)));
          r.Q.head = jf < apex ? -0.3 : lerp(-0.3, 0.5, easeOut((jf - apex) / 0.2));
        }
        if (t > T.hd + 0.32) { var ld = Math.sin(Math.PI * seg(t, T.hd + 0.32, T.hd + 0.55)); r.Q.bob += 6 * ld; r.Q.L[0].k += 0.5 * ld; r.Q.L[1].k += 0.5 * ld; }
      } else if (OUT === 'chest') {
        r.Q = mixQ(stand(t, false), base, ease(seg(t, T.pass1, T.pass1 + 0.4)));
        r.Q.head = t > T.shot ? -0.35 : 0.1;
        var ch = Math.sin(Math.PI * seg(t, T.ch - 0.35, T.ch + 0.3));    // leans back, arms out, cushions it
        if (ch > 0) { r.Q.lean = lerp(0.12, -0.42, ch); r.Q.A[0] = arm(lerp(0.25, 1.4, ch), 0.3); r.Q.A[1] = arm(lerp(0.3, -0.9, ch), 0.3); r.Q.head = lerp(-0.35, 0.3, ch); r.Q.L[0].k += 0.35 * ch; r.Q.L[1].k += 0.25 * ch; r.Q.bob += 3 * ch; }
        if (t > T.vol0 - 0.05) r.Q = kickQ(t, T.vol0, T.vol1, 'volley', base);
      } else {
        r.Q = mixQ(stand(t, false), base, ease(seg(t, T.pass1, T.pass1 + 0.4)));
        r.Q.head = t > T.flickHit ? -0.25 : 0.1;
      }
      return r;
    }
    function bScript(t) {                            // player B (right, faces left)
      var r = { x: xb, face: -1, Q: stand(t, true) };
      if (t < T.inB) {
        var m = approach(t, xb, WS, T.inB, 0.4, -1), ph = (bStart - m.x) / WSTEP * Math.PI, sp = m.v / WS;
        r.x = m.x; r.Q = mixQ(stand(t, true), gait(ph, false, 0.36 * sp + 0.04), clamp(sp * 3, 0, 1)); r.v = m.v; return r;
      }
      var base = stand(t, true);
      r.Q.head = t < T.passHit ? 0.1 : 0.3;
      if (t > T.arr - 0.25 && t < T.flick1 + 0.2) {                 // trap: sole on top of the ball, then a toe-flick up
        var tr = ease(seg(t, T.arr - 0.25, T.arr)), dn = Math.sin(Math.PI * seg(t, T.arr, T.arr + 0.2));
        r.Q.L[1] = mixLeg(base.L[1], TRAP, tr); r.Q.L[1].k += 0.08 * dn; r.Q.L[0] = mixLeg(base.L[0], leg(-0.1, 0.3), tr); r.Q.head = 0.45; r.Q.lean = 0.16;
        r.Q.A[0] = arm(0.6, 0.5); r.Q.A[1] = arm(-0.4, 0.4); r.Q.bob = (base.bob || 0) + 2 * dn;
        if (t > T.flick0) {                                          // rolls it back with the sole, toe under it, lifts
          var fu = seg(t, T.flick0, T.flick1 + 0.2), lift = leg(0.55, 0.55, 0.7);
          r.Q.L[1] = fu < 0.45 ? mixLeg(TRAP, leg(0.3, 0.45, 0.1), ease(fu / 0.45)) : fu < 0.65 ? mixLeg(leg(0.3, 0.45, 0.1), lift, easeIn((fu - 0.45) / 0.2)) : mixLeg(lift, base.L[1], ease((fu - 0.65) / 0.35));
          r.Q.L[0] = mixLeg(leg(-0.1, 0.3), base.L[0], ease(seg(fu, 0.6, 1)));
        }
      }
      // keepy-ups: foot, knee, foot
      function touch(tc, kind) {
        var u = seg(t, tc - 0.22, tc + 0.22), up = Math.sin(Math.PI * u); if (up <= 0) return;
        if (kind === 'knee') r.Q.L[1] = mixLeg(base.L[1], leg(1.32, 1.85, 0.6), up);
        else r.Q.L[1] = mixLeg(base.L[1], leg(0.95, 0.95, 0.15), up);
        r.Q.L[0] = mixLeg(base.L[0], leg(-0.05, 0.3), up); r.Q.A[0] = arm(lerp(0.25, 0.9, up), 0.6); r.Q.A[1] = arm(lerp(0.3, -0.5, up), 0.5);
      }
      if (t > T.flick1 && t < T.shot - 0.35) { touch(T.j1, 'foot'); touch(T.j2, 'knee'); touch(T.j3, 'foot'); r.Q.head = 0.55; r.Q.lean = 0.14; }
      if (OUT === 'volley' && t > T.vol0 - 0.05) r.Q = kickQ(t, T.vol0, T.vol1, 'volley', base);
      if (OUT !== 'volley' && t > T.shot - 0.35) r.Q = kickQ(t, T.shot - 0.32, T.shot + 0.26, 'lob', base);
      return r;
    }
    // touch points (world) at each contact time, worked out from the poses
    function at(fn, t, i, kind) { var r = fn(t); return world(r.x, r.face, tipOf(r.Q, i, kind)); }
    var P = {};
    P.dribble = at(aScript, T.passHit, 1, 'ground');
    (function () { var r = bScript(T.arr + 0.3), p = legPts(r.Q, 1); P.trap = { x: r.x - (p.foot.x + 2) * s, y: ground - bR }; })();
    P.j1 = at(bScript, T.j1, 1, 'foot'); P.j2 = at(bScript, T.j2, 1, 'knee'); P.j3 = at(bScript, T.j3, 1, 'foot');
    if (OUT === 'volley') P.shot = at(bScript, T.volHit, 1, 'volley');
    else P.shot = at(bScript, T.shot, 1, 'foot');
    if (OUT === 'header') { var ra = aScript(T.hd), hp = headOf(ra.Q); P.head = world(ra.x, 1, { x: hp.x + 8 + bRu * 0.6, y: hp.y - 2 }); }
    if (OUT === 'chest') { var rc = aScript(T.ch), cp = chestOf(rc.Q); P.chest = world(rc.x, 1, { x: cp.x + 7 + bRu, y: cp.y }); P.vol = at(aScript, T.volHit, 1, 'volley'); }

    /* ---------- The ball: scripted until the final shot, then free physics (bounces off the lettering) ---------- */
    function arc(p0, p1, dur, u, g) { var tt = u * dur, vy0 = (p1.y - p0.y - 0.5 * g * dur * dur) / dur; return { x: lerp(p0.x, p1.x, u), y: p0.y + vy0 * tt + 0.5 * g * tt * tt, vx: (p1.x - p0.x) / dur, vy: vy0 + g * tt }; }
    function ballScript(t, A) {
      if (t < T.passHit) {                              // dribbling: touched ahead each stride, then it settles at the foot
        var restLead = (P.dribble.x - xa) / s, lead;
        if (t < T.inA) { var ph = (A.x - aStart) / RSTEP * Math.PI, f = ((ph / (2 * Math.PI)) % 1 + 1) % 1, sp = (A.v || 0) / RS; lead = lerp(restLead, 15 + 26 * Math.pow(Math.sin(Math.PI * f), 0.8) + 10, sp); lead = lerp(restLead, lead, clamp(sp * 1.6, 0, 1)); }
        else lead = restLead;
        return { x: A.x + lead * s, y: ground - bR, vx: 0, vy: 0 };
      }
      if (t < T.arr) {                                  // the pass rolls along the ground, slowing a little
        var u = seg(t, T.passHit, T.arr), e = (1.5 * u - 0.5 * u * u);
        return { x: lerp(P.dribble.x, P.trap.x, e), y: ground - bR, vx: (P.trap.x - P.dribble.x) / (T.arr - T.passHit) * (1.5 - u), vy: 0 };
      }
      if (t < T.flickHit) return { x: P.trap.x + 5 * s * Math.sin(Math.PI * 0.5 * seg(t, T.flick0, T.flickHit)), y: ground - bR, vx: 0, vy: 0 };
      var from = { x: P.trap.x + 5 * s, y: ground - bR };
      if (t < T.j1) return arc(from, P.j1, T.j1 - T.flickHit, seg(t, T.flickHit, T.j1), GJ);
      if (t < T.j2) return arc(P.j1, P.j2, T.j2 - T.j1, seg(t, T.j1, T.j2), GJ);
      if (t < T.j3) return arc(P.j2, P.j3, T.j3 - T.j2, seg(t, T.j2, T.j3), GJ);
      var tShot = OUT === 'volley' ? T.volHit : T.shot;
      if (t < tShot) return arc(P.j3, P.shot, tShot - T.j3, seg(t, T.j3, tShot), GJ);
      if (OUT === 'header' && t < T.hd) return arc(P.shot, P.head, T.hd - T.shot, seg(t, T.shot, T.hd), GJ);
      if (OUT === 'chest') {
        if (t < T.ch) return arc(P.shot, P.chest, T.ch - T.shot, seg(t, T.shot, T.ch), GJ);
        if (t < T.volHit) return arc(P.chest, P.vol, T.volHit - T.ch, seg(t, T.ch, T.volHit), GJ);
      }
      return null;                                      // free flight from here
    }
    var heroTop = hero ? hero.getBoundingClientRect().top + window.scrollY : 0, solids = [];
    (function () {
      if (!hero) return; var sy0 = window.scrollY;
      hero.querySelectorAll('h1, h2, p').forEach(function (el) {
        var rg = document.createRange(); rg.selectNodeContents(el);
        Array.prototype.forEach.call(rg.getClientRects(), function (r) { if (r.width > 6 && r.height > 6) solids.push({ l: r.left, t: r.top + sy0 + r.height * 0.18, r: r.right, b: r.bottom + sy0 - r.height * 0.12, el: el }); });
      });
      hero.querySelectorAll('a, button').forEach(function (el) { var r = el.getBoundingClientRect(); if (r.width > 20 && r.height > 14 && r.width < W * 0.6) solids.push({ l: r.left, t: r.top + sy0, r: r.right, b: r.bottom + sy0, el: el }); });
    })();
    var BS = null, spin = 0, lastBX = null, dust = [], trail = [];
    function launch(from) {                           // a random spot on the lettering each time
      var h1s = solids.filter(function (r) { return r.el.tagName === 'H1'; }), ps = solids.filter(function (r) { return r.el.tagName === 'P' || r.el.tagName === 'H2'; }), btns = solids.filter(function (r) { return r.el.tagName === 'A' || r.el.tagName === 'BUTTON'; });
      var roll = Math.random(), pool = roll < 0.7 && h1s.length ? h1s : roll < 0.85 && ps.length ? ps : btns.length ? btns : h1s.length ? h1s : solids;
      var tg = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
      var to = tg ? { x: lerp(tg.l, tg.r, 0.08 + Math.random() * 0.84), y: tg.b + bR } : { x: lerp(xa, xb, 0.5), y: ground - H * 0.5 };
      var dur = 0.55 + Math.random() * 0.3;
      BS = { x: from.x, y: from.y, vx: (to.x - from.x) / dur, vy: (to.y - from.y - 0.5 * GB * dur * dur) / dur, held: false };
    }
    function stepBall(dt) {
      if (!BS || BS.held) return;
      var n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
      for (var i = 0; i < n; i++) {
        BS.vy += GB * h; BS.x += BS.vx * h; BS.y += BS.vy * h;
        solids.forEach(function (r) {
          var cx = clamp(BS.x, r.l, r.r), cy = clamp(BS.y, r.t, r.b), dx = BS.x - cx, dy = BS.y - cy, d = Math.hypot(dx, dy);
          if (d < bR) {
            var nx, ny; if (d > 0.001) { nx = dx / d; ny = dy / d; } else { nx = 0; ny = BS.vy > 0 ? -1 : 1; }
            var vn = BS.vx * nx + BS.vy * ny;
            if (vn < 0) { BS.vx -= 1.66 * vn * nx; BS.vy -= 1.66 * vn * ny; BS.vx *= 0.93; if (-vn > 120 * s) { bump(r.el, nx, ny, -vn); BS.sq = 0.09; BS.sqA = Math.atan2(ny, nx); } }
            BS.x = cx + nx * bR; BS.y = cy + ny * bR;
          }
        });
        if (BS.y > ground - bR) {                     // bouncy ball: a few good bounces, then it rolls
          BS.y = ground - bR;
          if (BS.vy > 50 * s) { BS.sq = 0.08; BS.sqA = -Math.PI / 2; BS.vy *= -0.62; BS.vx *= 0.86; puff(BS.x, ground, 3, 6, 12); } else { BS.vy = 0; BS.vx *= 1 - 2.6 * h; }
        }
        if (BS.y < heroTop + bR && BS.vy < 0) { BS.y = heroTop + bR; BS.vy *= -0.6; }
        var wl = Math.max(bR, edge[0] - 30 * s), wr = Math.min(W - bR, edge[1] + 30 * s);   // stays on screen: bounces back off the sides
        if (BS.x < wl && BS.vx < 0) { BS.x = wl; BS.vx *= -0.55; } else if (BS.x > wr && BS.vx > 0) { BS.x = wr; BS.vx *= -0.55; }
      }
      if (BS.sq) BS.sq = Math.max(0, BS.sq - dt);
      if (Math.hypot(BS.vx, BS.vy) < 40 * s && BS.y < ground - bR - 3) { BS.stuck = (BS.stuck || 0) + dt; if (BS.stuck > 0.4) { BS.vx += (BS.x > W / 2 ? 1 : -1) * 160 * s; BS.stuck = 0; } } else BS.stuck = 0;
    }
    var bumped = new Map();
    function bump(el, nx, ny, sp) {
      var now = performance.now(); if (now - (bumped.get(el) || 0) < 220) return; bumped.set(el, now);
      if (!el.animate) return; var m = Math.min(sp / (300 * s), 1) * 4;
      try { el.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(' + (-nx * m).toFixed(1) + 'px,' + (-ny * m).toFixed(1) + 'px) rotate(' + (nx * 0.4).toFixed(2) + 'deg)' }, { transform: 'translate(' + (nx * m * 0.35).toFixed(1) + 'px,' + (ny * m * 0.35).toFixed(1) + 'px)' }, { transform: 'translate(0,0)' }], { duration: 360, easing: 'ease-out', composite: 'add' }); } catch (e) {}
    }
    function puff(x, y, n, spread, up) {
      for (var i = 0; i < n; i++) dust.push({ x: x + (Math.random() - 0.5) * spread * s, y: y, vx: (Math.random() - 0.5) * 60 * s, vy: -(10 + Math.random() * up) * s, life: 0, max: 0.4 + Math.random() * 0.45, r: (1.6 + Math.random() * 2.8) * s });
    }

    /* ---------- After the goal: the scorer celebrates and walks off their own side; the other player runs to the
       ball (turning round if it's behind them) and dribbles it off the nearer side. ---------- */
    var TURN = 0.5, scorerX = null, fetcher = null, walker = null;
    function mkActor(r, who) { return { who: who, x: r.x, face: r.face, v: 0, ph: 0, mode: 'idle', t0: 0 }; }
    function actorPose(a, t) {
      var sp = a.v, run = sp > WS * 1.3, amp = run ? 0.25 + 0.55 * clamp(sp / RS, 0, 1) : 0.36 * clamp(sp / WS, 0, 1) + 0.04;
      var g = gait(a.ph, run, amp), Q = sp > 1 ? mixQ(stand(t, false), g, clamp(sp / (WS * 0.5), 0, 1)) : stand(t, false);
      var res = { x: a.x, face: a.face, Q: Q };
      if (a.mode === 'turn') { var u = seg(t, a.t0, a.t0 + TURN); res.turnU = u < 1 ? u : null; res.turnF0 = a.face; res.Q.dip = 2.4 * Math.sin(Math.PI * u); }
      return res;
    }
    function startTurn(a, t, next) { a.mode = 'turn'; a.t0 = t; a.next = next; a.v = 0; }
    function stepTurn(a, t) { if (t - a.t0 >= TURN) { a.face = -a.face; a.mode = a.next; if (a.onTurned) { a.onTurned(); a.onTurned = null; } } }
    function stepWalker(a, t, dt) {
      if (a.mode === 'idle') { var dir = a.who === 0 ? -1 : 1; a.exit = dir; if (a.face !== dir) startTurn(a, t, 'walk'); else a.mode = 'walk'; }
      if (a.mode === 'turn') stepTurn(a, t);
      if (a.mode === 'walk') { a.v = Math.min(WS, a.v + WS * 3 * dt); a.x += a.exit * a.v * dt; a.ph += a.v * dt / WSTEP * Math.PI; }
      if (a.x < -120 * s || a.x > W + 120 * s) a.gone = true;
    }
    var LEAD = 15;                                     // how far in front of the body the ball sits when dribbling (units)
    function stepFetcher(a, t, dt) {
      if (a.mode === 'idle') a.mode = 'chase';
      if (a.mode === 'turn') { stepTurn(a, t); if (a.mode === 'turn' && a.slide != null) a.x = lerp(a.slideFrom, a.slide, ease(seg(t, a.t0, a.t0 + TURN))); return; }
      if (a.mode === 'chase') {
        var bx = BS.x, want = bx - a.face * LEAD * s, dx = want - a.x, dir = dx > 0 ? 1 : -1;
        if (bx * a.face < a.x * a.face - 4 * s && Math.abs(bx - a.x) > 10 * s) { startTurn(a, t, 'chase'); return; } // the ball's behind: turn round
        var airborne = BS.y < ground - bR - 14 * s, target = airborne ? RS * 0.45 : RS * clamp(Math.abs(dx) / (70 * s), 0.25, 1);
        a.v = lerp(a.v, target, 1 - Math.exp(-dt * 6)); a.x += dir * Math.min(a.v * dt, Math.abs(dx)); a.ph += a.v * dt / (a.v > WS * 1.3 ? RSTEP : WSTEP) * Math.PI;
        if (Math.abs(dx) < 6 * s && !airborne && Math.abs(BS.vx) < 240 * s) {        // gets a foot on it
          BS.held = true; a.mode = 'dribble'; a.exit = BS.x > W / 2 ? 1 : -1;
          if (a.exit !== a.face) { a.slideFrom = a.x; a.slide = BS.x + a.face * LEAD * s; startTurn(a, t, 'dribble'); } // steps round the ball
        }
      }
      if (a.mode === 'dribble') {
        a.v = Math.min(RS * 0.85, a.v + RS * 1.6 * dt); a.x += a.face * a.v * dt; a.ph += a.v * dt / RSTEP * Math.PI;
        var f = ((a.ph / (2 * Math.PI)) % 1 + 1) % 1, lead = LEAD + 22 * Math.pow(Math.sin(Math.PI * f), 0.8) * clamp(a.v / RS, 0, 1);
        BS.vx = (a.x + a.face * lead * s - BS.x) / Math.max(dt, 0.001); BS.x = a.x + a.face * lead * s; BS.y = ground - bR; BS.vy = 0;
        if (a.x < -140 * s || a.x > W + 140 * s) a.gone = true;
      }
    }

    // springs for overlapping action: ponytail, heads and arms lag and settle
    function spring(k, d) { return { x: 0, v: 0, k: k, d: d }; }
    var SP = [{ head: spring(160, 16), a0: spring(220, 20), a1: spring(220, 20) }, { head: spring(160, 16), a0: spring(220, 20), a1: spring(220, 20), hair: spring(60, 5) }];
    function springs(i, Q, dt, ax) {
      var S = SP[i], tg = { head: Q.head || 0, a0: Q.A[0].a, a1: Q.A[1].a, hair: 0 };
      if (!S.init) { S.init = 1; S.head.x = tg.head; S.a0.x = tg.a0; S.a1.x = tg.a1; }
      for (var n = 0; n < 4; n++) { var h = dt / 4; for (var k in S) { if (k === 'init') continue; var p = S[k], target = tg[k]; if (k === 'hair') target = clamp(-ax * 0.0012 / s, -0.8, 0.8) - (Q.lean || 0) * 0.6; p.v += (p.k * (target - p.x) - p.d * p.v) * h; p.x += p.v * h; } }
      Q.head = S.head.x; Q.A[0].a = S.a0.x; Q.A[1].a = S.a1.x; if (S.hair) Q.hair = S.hair.x;
    }

    var t = 0, last = 0, raf = 0, done = false, flags = {}, lastX = [null, null], lastV = [0, 0], dirtyF = null;
    function frame(now) {
      if (!last) last = now;
      var real = Math.min((now - last) / 1000, 0.1); last = now;
      var dt = real * (1 - 0.55 * Math.exp(-Math.pow((t - T.goal) / 0.12, 2)));   // a beat of slow motion on the strike
      t += dt;
      // --- who's where ---
      var R = [aScript(t), bScript(t)];
      if (t > T.goal) {
        if (!flags.cheer) { flags.cheer = 1; }
        var sc = R[shooter], ot = R[1 - shooter];
        // celebration: two little jumps with both arms up; the other player claps
        var cu = seg(t, T.cheer, T.cheer + 1.1);
        if (cu > 0 && cu < 1) {
          sc.Q = mixQ(sc.Q, stand(t, false), ease(seg(t, T.cheer, T.cheer + 0.15)));
          var j = Math.abs(Math.sin(Math.PI * cu * 2)); sc.Q.jump = 9 * j; sc.Q.L[0].k = 0.2 + 0.5 * j; sc.Q.L[1].k = 0.2 + 0.5 * j; sc.Q.A[0] = arm(Math.PI - 0.35, 0.1); sc.Q.A[1] = arm(Math.PI - 0.2, 0.1); sc.Q.head = -0.25; sc.Q.lean = -0.08;
          var cl = Math.abs(Math.sin(t * 14)); ot.Q = stand(t, false); ot.Q.A[0] = arm(1.05, 0.9 + 0.35 * cl); ot.Q.A[1] = arm(0.95, 0.85 + 0.35 * cl); ot.Q.head = -0.2;
        }
        if (cu >= 1) { sc.Q = stand(t, false); }
        if (t > T.fetch && !fetcher) { fetcher = mkActor(ot, 1 - shooter); }
        if (t > T.leave && !walker) { walker = mkActor(sc, shooter); }
        if (fetcher && BS) { stepFetcher(fetcher, t, dt); R[fetcher.who] = actorPose(fetcher, t); }
        if (walker) { stepWalker(walker, t, dt); R[walker.who] = actorPose(walker, t); }
        else if (t > T.cheer + 1.1) R[shooter].Q.head = -0.3;
      }
      // --- the ball ---
      var A = R[0], b = BS ? null : ballScript(t, A);
      if (!b && !BS) { launch(lastBall || { x: xa, y: ground - bR }); flags.strike = t; }
      if (b) { lastBall = b; } else { stepBall(dt); b = BS; }
      if (lastBX != null) spin += (b.x - lastBX) / bR; lastBX = b.x;
      // contact moments: a puff of dust on the ground pass and the trap; a flash on the strike
      if (!flags.pass && t >= T.passHit) { flags.pass = 1; puff(P.dribble.x, ground, 5, 10, 14); }
      if (!flags.trap && t >= T.arr) { flags.trap = 1; puff(P.trap.x, ground, 4, 10, 10); }

      // --- fade in, and out once everyone has gone ---
      var alpha = Math.min(seg(t, 0, 0.5), 1 - seg(t, T.fade || 1e9, T.end || 1e9));
      for (var ci = 0; ci < 3; ci++) cvs[ci].style.opacity = alpha.toFixed(3);

      // --- ground band: soft shadows and dust ---
      gc.setTransform(dpr, 0, 0, dpr, 0, -top * dpr);
      gc.clearRect(-20, top - 20, W + 40, bandH + 40);
      for (var pi = 0; pi < 2; pi++) {
        var jx = R[pi].Q.jump || 0;
        gc.fillStyle = 'rgba(5,12,28,' + (0.32 / (1 + jx * 0.06)).toFixed(3) + ')';
        gc.beginPath(); gc.ellipse(R[pi].x, ground + 1.5, 20 * s / (1 + jx * 0.02), 2.8 * s, 0, 0, Math.PI * 2); gc.fill();
      }
      for (var i = dust.length - 1; i >= 0; i--) {
        var d = dust[i]; d.life += dt;
        if (d.life >= d.max) { dust.splice(i, 1); continue; }
        d.vy += 40 * s * dt; d.vx *= 1 - 1.5 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
        var f = 1 - d.life / d.max; gc.fillStyle = 'rgba(' + CREAM + ',' + (0.4 * f).toFixed(3) + ')';
        gc.beginPath(); gc.arc(d.x, Math.min(d.y, ground), d.r * (1.5 - 0.5 * f), 0, Math.PI * 2); gc.fill();
      }

      // --- figures ---
      F.setTransform(1, 0, 0, 1, 0, 0); F.clearRect(0, 0, fcv.width, fcv.height);
      [spA, spB].forEach(function (sp, k) {
        var r = R[k], Q = r.Q, ax = 0;
        if (lastX[k] != null && dt > 0) { var v = (r.x - lastX[k]) / dt; ax = (v - lastV[k]) / dt; lastV[k] = v; } lastX[k] = r.x;
        springs(k, Q, Math.max(dt, 0.0001), clamp(ax, -4000, 4000));
        if (r.x < -100 * s || r.x > W + 100 * s) return;
        render(sp, r.x - 80 * s, function (x) {
          x.translate(r.x, ground);
          x.scale(s, s); x.translate(0, Q.dip || 0); player(x, Q, k, yawOf(r.face, r.turnU, r.turnF0));
        });
      });

      // --- ball layer: clear only last frame's area ---
      c.setTransform(bdpr, 0, 0, bdpr, 0, -bTop * bdpr);
      if (dirty) c.clearRect(dirty[0] - 4, dirty[1] - 4, dirty[2] - dirty[0] + 8, dirty[3] - dirty[1] + 8);
      var box = [1e9, 1e9, -1e9, -1e9]; function grow(x, y, r) { box[0] = Math.min(box[0], x - r); box[1] = Math.min(box[1], y - r); box[2] = Math.max(box[2], x + r); box[3] = Math.max(box[3], y + r); }
      if (b && b.y > bTop - 80 && b.x > -40 && b.x < W + 40) {
        var hgt = Math.max(0, ground - bR - b.y) / (50 * s);
        if (hgt < 6) { c.fillStyle = 'rgba(5,12,28,' + (0.3 / (1 + hgt * 2)).toFixed(3) + ')'; c.beginPath(); c.ellipse(b.x, ground + 1, bR * 1.1 / (1 + hgt * 0.5), 1.6 * s, 0, 0, Math.PI * 2); c.fill(); grow(b.x, ground, bR * 2); }
        var shot = flags.strike != null && t - flags.strike < 1.6 && !(BS && BS.held);
        trail.push({ x: b.x, y: b.y, t: t }); while (trail.length && t - trail[0].t > (shot ? 0.14 : 0.06)) trail.shift();
        for (var tj = 1; tj < trail.length; tj++) {
          c.strokeStyle = 'rgba(' + CREAM + ',' + ((shot ? 0.4 : 0.18) * tj / trail.length).toFixed(3) + ')'; c.lineWidth = bR * 1.1 * tj / trail.length + 0.4; c.lineCap = 'round';
          c.beginPath(); c.moveTo(trail[tj - 1].x, trail[tj - 1].y); c.lineTo(trail[tj].x, trail[tj].y); c.stroke(); grow(trail[tj - 1].x, trail[tj - 1].y, bR + 3);
        }
        // squash on impact (along the hit direction), a little stretch at speed
        var sq = (BS && BS.sq) ? BS.sq / 0.09 : 0, spd = Math.hypot(b.vx || 0, b.vy || 0), st = 1 + Math.min(spd / (3200 * s), 0.22);
        c.save(); c.translate(b.x, b.y);
        if (sq > 0) { c.rotate(BS.sqA); c.scale(1 - 0.32 * sq, 1 + 0.18 * sq); } else { c.rotate(Math.atan2(b.vy || 0, b.vx || 0)); c.scale(st, 1 / Math.sqrt(st)); }
        c.shadowColor = 'rgba(255,255,255,.65)'; c.shadowBlur = 5;
        c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(0, 0, bR, 0, Math.PI * 2); c.fill();
        c.restore();
        c.save(); c.translate(b.x, b.y); c.rotate(spin); c.fillStyle = 'rgba(16,30,52,.78)';  // panels, turning as it spins
        c.beginPath(); c.arc(0, 0, bR * 0.36, 0, Math.PI * 2); c.fill();
        for (var pn = 0; pn < 5; pn++) { var an = pn * Math.PI * 2 / 5; c.beginPath(); c.arc(Math.cos(an) * bR * 0.86, Math.sin(an) * bR * 0.86, bR * 0.22, 0, Math.PI * 2); c.fill(); }
        c.restore(); grow(b.x, b.y, bR * 2 + 8);
      }
      var fl = flags.strike != null ? seg(t, flags.strike, flags.strike + 0.05) * (1 - seg(t, flags.strike + 0.05, flags.strike + 0.28)) : 0;
      if (fl > 0 && lastBall) {                         // the thump of the strike
        c.strokeStyle = 'rgba(' + CREAM + ',' + fl.toFixed(3) + ')'; c.lineWidth = 1.8; c.lineCap = 'round';
        for (var rr = 0; rr < 8; rr++) { var a2 = rr * Math.PI / 4 + 0.3, q0 = bR + 3 * s, q1 = bR + (10 + 10 * (1 - fl)) * s; c.beginPath(); c.moveTo(lastBall.x + Math.cos(a2) * q0, lastBall.y + Math.sin(a2) * q0); c.lineTo(lastBall.x + Math.cos(a2) * q1, lastBall.y + Math.sin(a2) * q1); c.stroke(); }
        grow(lastBall.x, lastBall.y, 30 * s);
      }
      dirty = box[2] > box[0] ? [box[0] - 6, box[1] - 6, box[2] + 6, box[3] + 6] : null;

      window.TWASoccer.state = { t: t, end: OUT, ax: R[0].x, bx: R[1].x, ball: b ? [Math.round(b.x), Math.round(b.y)] : null, fetch: fetcher && fetcher.mode, walk: walker && walker.mode };
      if (!T.fade && fetcher && fetcher.gone && walker && walker.gone) { T.fade = t; T.end = t + 0.6; }
      if (!T.fade && t > 26) { T.fade = t; T.end = t + 0.8; }        // safety net
      if ((T.end && t >= T.end) || !allowed()) { finish(); return; }
      raf = requestAnimationFrame(frame);
    }
    var lastBall = null;
    function finish() {
      if (done) return; done = true;
      cancelAnimationFrame(raf); cvs.forEach(function (el) { el.remove(); }); playing = false;
      if (window.TWAScene === 'soccer') window.TWAScene = null;
      window.TWAPreviewFx = previewing ? 'soccer' : null;
      schedule(EVERY);
    }
    raf = requestAnimationFrame(frame);
  }

  window.TWASoccer = { play: play, _fig: { player: player, stand: stand, gait: gait, kickQ: kickQ } }; // _fig: for checking the drawings
  window.addEventListener('twa-fx', function () { if (window.TWAFx && window.TWAFx.soccer) schedule(EVERY); });
  schedule(EVERY + 2500);   // starts a little after the cricket, so the two take turns when both are on
  try { if (new URLSearchParams(location.search).get('fx') === 'soccer') setTimeout(function () { window.TWAPreviewFx = 'soccer'; play(); }, 1500); } catch (e) {}
})();
