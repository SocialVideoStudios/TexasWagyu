/* Public member map on the member directory (Albers USA). Shows Active members only, at their ZIP area
   (rounded by the server). On by default; the switch hides it and the choice is remembered in this browser.
   Follows the directory's search filters via the 'twa-dir-list' event. */
(function () {
  var mount = document.getElementById('dir-map'); if (!mount) return;
  var KEY = 'twa-dir-map', W = 975, H = 610, NS = 'http://www.w3.org/2000/svg';
  var on = true; try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) {}
  var css = '.dir-map{margin:0 0 26px}.dm-head{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin:0 0 12px}' +
    '.dm-head h2{margin:0;color:#09225a;font:400 clamp(22px,2.4vw,28px)/1.15 "DM Serif Display",Georgia,serif}.dm-head p{margin:2px 0 0;color:#68747a;font-size:13px}' +
    '.dm-sw{display:inline-flex;align-items:center;gap:10px;border:0;background:none;padding:6px 2px;color:#263746;font:700 13px "DM Sans",Arial,sans-serif;cursor:pointer}' +
    '.dm-sw i{position:relative;width:42px;height:24px;border-radius:999px;background:#c9ced6;transition:background .2s}.dm-sw i:after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px #0003;transition:transform .2s}' +
    '.dm-sw[aria-checked=true] i{background:#118c4f}.dm-sw[aria-checked=true] i:after{transform:translateX(18px)}.dm-sw:focus-visible{outline:2px solid #09225a;outline-offset:3px;border-radius:8px}' +
    '.dm-box{position:relative;overflow:hidden;border:1px solid #e3ded3;border-radius:18px;background:linear-gradient(180deg,#fbfaf6,#f4f1ea);aspect-ratio:975/560;max-height:520px;width:100%}' +
    '.dm-box svg{display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab}.dm-box svg.drag{cursor:grabbing}' +
    '.dm-st{fill:#e9e6dc}.dm-st:hover{fill:#e1dccd}.dm-bd{fill:none;stroke:#fff;stroke-linejoin:round}.dm-na{fill:none;stroke:#cfc8b6;stroke-linejoin:round}' +
    '.dm-dot{fill:#118c4f;stroke:#fff;cursor:pointer}.dm-dot:hover,.dm-dot.on{fill:#09225a}' +
    '.dm-tip{position:absolute;z-index:3;transform:translate(-50%,calc(-100% - 12px));min-width:170px;max-width:260px;padding:10px 12px;border:1px solid #e3ded3;border-radius:12px;background:#fff;box-shadow:0 10px 24px #0002;font:13px/1.4 "DM Sans",Arial,sans-serif;pointer-events:none}.dm-tip.pin{pointer-events:auto}' +
    '.dm-tip b{display:block;color:#09225a;font-size:14px}.dm-tip span{display:block;color:#5f6a6e}.dm-tip button{margin-top:6px;padding:0;border:0;background:none;color:#af102c;font:800 12px "DM Sans",Arial,sans-serif;cursor:pointer}' +
    '.dm-zoom{position:absolute;right:12px;bottom:12px;display:flex;flex-direction:column;gap:4px}.dm-zoom button{width:34px;height:34px;border:1px solid #e3ded3;border-radius:9px;background:#fff;color:#09225a;font:700 16px "DM Sans",Arial,sans-serif;cursor:pointer;box-shadow:0 2px 6px #0001}' +
    '.dm-key{position:absolute;left:14px;top:12px;display:flex;align-items:center;gap:7px;padding:6px 11px;border-radius:999px;background:#ffffffd9;color:#263746;font:700 12px "DM Sans",Arial,sans-serif}.dm-key i{width:10px;height:10px;border-radius:50%;background:#118c4f;border:2px solid #fff;box-shadow:0 0 0 1px #118c4f55}' +
    '.dm-note{margin:8px 2px 0;color:#8a8f93;font-size:12px}.dm-load{position:absolute;inset:0;display:grid;place-items:center;color:#8a8f93;font-size:13px}' +
    '@media(max-width:640px){.dm-box{aspect-ratio:975/680}.dm-key{top:8px;left:8px}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  mount.innerHTML = '<div class="dm-head"><div><h2>Member map</h2><p id="dm-count">Active TWA members across the country</p></div>' +
    '<button type="button" class="dm-sw" id="dm-sw" role="switch" aria-checked="' + on + '" aria-controls="dm-wrap"><i aria-hidden="true"></i><span>Show map</span></button></div>' +
    '<div id="dm-wrap"' + (on ? '' : ' hidden') + '><div class="dm-box" id="dm-box"><div class="dm-load">Loading map…</div></div><p class="dm-note">Dots show active members’ general area (ZIP code), not exact addresses.</p></div>';
  var sw = document.getElementById('dm-sw'), wrap = document.getElementById('dm-wrap'), box = document.getElementById('dm-box');
  var ready = null, proj = null, svg = null, gDots = null, tip = null, pinned = null, view = { x: 0, y: 0, w: W, h: H }, list = null, filtered = false, fit = false;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function el(n, a) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); return e; }
  function addS(src) { return new Promise(function (res, rej) { var t = document.createElement('script'); t.src = src; t.onload = res; t.onerror = rej; document.head.appendChild(t); }); }
  function load() {
    if (ready) return ready;
    ready = (window.d3 && d3.geoAlbersUsa ? Promise.resolve() : addS('/assets/vendor/d3-geo/d3-array.min.js').then(function () { return addS('/assets/vendor/d3-geo/d3-geo.min.js'); }))
      .then(function () { return fetch('/assets/vendor/us-albers.json').then(function (r) { return r.json(); }); })
      .then(function (g) { proj = d3.geoAlbersUsa().scale(1300).translate([487.5, 305]); build(g); })
      .catch(function (e) { ready = null; box.innerHTML = '<div class="dm-load">The map couldn’t load. Please try again later.</div>'; throw e; });
    return ready;
  }
  function build(geo) {
    box.innerHTML = '';
    svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'xMidYMid meet', role: 'img', 'aria-label': 'Map of active TWA members in the United States' });
    var g = el('g', {});
    geo.states.forEach(function (s) { var p = el('path', { d: s.d, 'class': 'dm-st' }); var t = el('title', {}); t.textContent = s.n; p.appendChild(t); g.appendChild(p); });
    g.appendChild(el('path', { d: geo.borders, 'class': 'dm-bd', 'stroke-width': '0.8' }));
    g.appendChild(el('path', { d: geo.nation, 'class': 'dm-na', 'stroke-width': '1' }));
    svg.appendChild(g); gDots = el('g', {}); svg.appendChild(gDots); box.appendChild(svg);
    var key = document.createElement('div'); key.className = 'dm-key'; key.innerHTML = '<i></i><span id="dm-key-n">Active members</span>'; box.appendChild(key);
    tip = document.createElement('div'); tip.className = 'dm-tip'; tip.hidden = true; box.appendChild(tip);
    var z = document.createElement('div'); z.className = 'dm-zoom';
    z.innerHTML = '<button type="button" data-z="in" aria-label="Zoom in">+</button><button type="button" data-z="out" aria-label="Zoom out">−</button><button type="button" data-z="reset" aria-label="Show the whole US" title="Whole US">⤢</button>';
    box.appendChild(z);
    z.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; if (b.dataset.z === 'reset') setView({ x: 0, y: 0, w: W }); else zoomAt(view.x + view.w / 2, view.y + view.h / 2, b.dataset.z === 'in' ? 0.6 : 1 / 0.6); });
    var drag = null;
    svg.addEventListener('pointerdown', function (e) { if (e.target.classList.contains('dm-dot') || e.pointerType !== 'mouse') return; drag = { x: e.clientX, y: e.clientY, v: { x: view.x, y: view.y, w: view.w } }; svg.setPointerCapture(e.pointerId); svg.classList.add('drag'); });
    svg.addEventListener('pointermove', function (e) { if (!drag) return; var s = scale(); setView({ x: drag.v.x - (e.clientX - drag.x) * s, y: drag.v.y - (e.clientY - drag.y) * s, w: drag.v.w }); });
    svg.addEventListener('pointerup', function () { drag = null; svg.classList.remove('drag'); });
    svg.addEventListener('click', function (e) { if (!e.target.classList.contains('dm-dot')) unpin(); });
    window.addEventListener('resize', function () { if (pinned) place(pinned); });
  }
  function scale() { var r = svg.getBoundingClientRect(); return Math.max(view.w / r.width, view.h / r.height); }
  function setView(v) { var w = Math.min(W, Math.max(60, v.w)), h = w * H / W; view = { x: Math.min(W - w, Math.max(0, v.x)), y: Math.min(H - h, Math.max(0, v.y)), w: w, h: h }; svg.setAttribute('viewBox', view.x + ' ' + view.y + ' ' + view.w + ' ' + view.h); size(); if (pinned) place(pinned); }
  function zoomAt(x, y, f) { var w = view.w * f; setView({ x: x - w / 2, y: y - (w * H / W) / 2, w: w }); }
  function size() { var k = view.w / W, r = Math.max(1.8, 5.4 * Math.sqrt(k)); gDots.querySelectorAll('.dm-dot').forEach(function (c) { c.setAttribute('r', r); c.setAttribute('stroke-width', r * 0.38); }); }
  function place(c) { var sr = svg.getBoundingClientRect(), br = box.getBoundingClientRect(), s = scale(), ox = (sr.width * s - view.w) / 2, oy = (sr.height * s - view.h) / 2;
    tip.style.left = ((+c.getAttribute('cx') - view.x + ox) / s + sr.left - br.left) + 'px'; tip.style.top = ((+c.getAttribute('cy') - view.y + oy) / s + sr.top - br.top) + 'px'; }
  function show(c, m, pin) {
    var title = m.COMPANY || m.NAME || 'TWA member';
    tip.innerHTML = '<b>' + esc(title) + '</b>' + (m.COMPANY && m.NAME ? '<span>' + esc(m.NAME) + '</span>' : '') + (m.CITY ? '<span>' + esc(m.CITY) + '</span>' : '') + (m.MEMBERSHIP ? '<span>' + esc(m.MEMBERSHIP) + '</span>' : '') + (pin ? '<button type="button">View listing →</button>' : '');
    tip.hidden = false; tip.classList.toggle('pin', !!pin); place(c);
    var b = tip.querySelector('button'); if (b) b.onclick = function () { var s = document.getElementById('search'); if (s) { s.value = title; s.dispatchEvent(new Event('input', { bubbles: true })); } var cards = document.getElementById('cards'); if (cards) cards.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  }
  function unpin() { if (pinned) pinned.classList.remove('on'); pinned = null; if (tip) { tip.hidden = true; tip.classList.remove('pin'); } }
  function jit(m) { var h = 0, k = (m.COMPANY || '') + (m.NAME || ''); for (var i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) | 0; return [(((h & 255) / 255) - 0.5) * 0.03, ((((h >> 8) & 255) / 255) - 0.5) * 0.03]; }
  function draw() {
    if (!svg || !list) return;
    unpin(); gDots.innerHTML = '';
    var pts = [];
    list.forEach(function (m) {
      if (m.LAT == null || m.LNG == null) return;
      var j = jit(m), xy = proj([m.LNG + j[1], m.LAT + j[0]]); if (!xy) return;
      pts.push(xy);
      var c = el('circle', { cx: xy[0].toFixed(1), cy: xy[1].toFixed(1), r: 5, 'class': 'dm-dot', tabindex: '0', 'aria-label': (m.COMPANY || m.NAME || 'Member') + (m.CITY ? ', ' + m.CITY : '') });
      c.addEventListener('mouseenter', function () { if (!pinned) show(c, m); });
      c.addEventListener('mouseleave', function () { if (!pinned) tip.hidden = true; });
      c.addEventListener('click', function (e) { e.stopPropagation(); unpin(); pinned = c; c.classList.add('on'); show(c, m, true); });
      c.addEventListener('keydown', function (e) { if (e.key === 'Enter') { unpin(); pinned = c; c.classList.add('on'); show(c, m, true); } });
      gDots.appendChild(c);
    });
    var n = pts.length;
    document.getElementById('dm-count').textContent = n.toLocaleString() + ' active ' + (n === 1 ? 'member' : 'members') + (filtered ? (n === 1 ? ' matches' : ' match') + ' your search' : ' across the country');
    var kn = document.getElementById('dm-key-n'); if (kn) kn.textContent = n.toLocaleString() + ' active';
    if (filtered && pts.length) { var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; }), x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), y0 = Math.min.apply(0, ys), y1 = Math.max.apply(0, ys);
      var w = Math.max(180, (x1 - x0) * 1.6, (y1 - y0) * 1.6 * W / H); setView({ x: (x0 + x1) / 2 - w / 2, y: (y0 + y1) / 2 - (w * H / W) / 2, w: w }); }
    else if (fit || !filtered) setView({ x: 0, y: 0, w: W });
    fit = false;
  }
  window.addEventListener('twa-dir-list', function (e) { list = (e.detail && e.detail.list) || []; filtered = !!(e.detail && e.detail.filtered); if (on) load().then(draw).catch(function () {}); });
  sw.addEventListener('click', function () {
    on = !on; sw.setAttribute('aria-checked', String(on)); wrap.hidden = !on;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) {}
    if (on) { fit = true; load().then(ensure).then(draw).catch(function () {}); }
  });
  function ensure() { // in case the directory listed its members before this script was ready
    if (list) return Promise.resolve();
    return fetch('/api/directory', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : []; }).then(function (a) { if (!list) list = a || []; }).catch(function () { list = list || []; });
  }
  if (on) load().then(ensure).then(draw).catch(function () {});
})();
