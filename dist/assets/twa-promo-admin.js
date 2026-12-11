/* Admin → Partners → Pop-up banners: review, approve, request changes, take down, and choose which show in the
   membership sign-up (lib/promos.js, /api/admin/promos). Previews use the same renderer as the site. */
(function () {
  var box = document.getElementById('pr-list'); if (!box) return;
  var D = null;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function api(u, m, b) { return fetch(u, { method: m || 'GET', credentials: 'same-origin', cache: 'no-store', headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j._ok = r.ok; j._s = r.status; return j; }); }); }
  var st = document.createElement('style');
  st.textContent = '.pr-row{display:grid;grid-template-columns:minmax(0,1.6fr) 1fr auto;gap:14px;align-items:center;padding:14px 0;border-top:1px solid var(--line,#ece8df)}.pr-row:first-child{border-top:0}' +
    '.pr-row b{display:block;color:var(--navy,#102b60);font-size:13px}.pr-row small{display:block;color:#6d777b;font-size:11px;margin-top:2px}.pr-sw{display:flex;align-items:center;gap:8px;font-size:11px;font-weight:700;color:#3c4549}.pr-sw input{width:18px;height:18px}' +
    '.pr-acts{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}.pr-sw input[type=number]{width:54px;height:30px;padding:0 6px;border:1px solid #dfe2df;border-radius:5px}.pr-msg{color:#a43448;font-size:11px;font-weight:700}' +
    '.pr-row .pill{display:inline-flex;width:auto;margin:4px 4px 0 0}@media(max-width:900px){.pr-row{grid-template-columns:1fr}.pr-acts{justify-content:flex-start}}';
  document.head.appendChild(st);
  var LAB = { draft: ['Draft (not sent)', 'gray'], pending: ['Waiting for approval', 'amber'], approved: ['Live', 'green'], rejected: ['Changes requested', 'red'] };
  function load() {
    api('/api/admin/promos').then(function (j) {
      if (!j._ok) { if (j._s !== 401) box.innerHTML = '<p class="cat-empty">Couldn’t load pop-up banners.</p>'; return; }
      D = j; render();
    });
  }
  function render() {
    var L = D.promos;
    if (!L.length) { box.innerHTML = '<p class="cat-empty">No pop-up banners yet. Industry Partners build them under Pop-up Banners in their member dashboard, and you can build TWA’s own with the button above.</p>'; return; }
    var inFunnel = L.filter(function (p) { return p.funnel; }).length, onScroll = L.filter(function (p) { return p.scroll; }).length;
    box.innerHTML = '<p class="cat-empty" style="text-align:left;margin:0 0 6px">In the sign-up now: <b>' + inFunnel + ' of ' + D.maxFunnel + '</b> · Popping up on scroll: <b>' + onScroll + ' of ' + D.maxScroll + '</b> · Every live banner also works from its own button and link.</p>' + L.map(function (p) {
      var l = p.twa ? (p.status === 'approved' ? ['Published', 'green'] : p.hasLive ? ['Published · unpublished edits', 'amber'] : ['Draft (not published)', 'gray']) : LAB[p.status] || [p.status, 'gray'], d = p.draft, editsWaiting = p.hasLive && p.status === 'pending';
      return '<div class="pr-row" data-id="' + p.id + '"><div><b>' + esc(d.headline || 'Untitled') + '</b><small>' + esc(p.company) + (p.twa ? ' (TWA’s own)' : '') + (d.action === 'link' ? ' · button goes to ' + esc(d.link || '(no link yet)') : d.action === 'join' ? ' · button opens the membership sign-up' : d.offer ? ' · adds “' + esc(d.offer.title) + '” (' + esc(d.offer.price) + ')' : ' · no offer chosen') + '</small>' +
        '<small><span class="pill ' + l[1] + '">' + l[0] + '</span>' + (editsWaiting ? ' <span class="pill gold">Live version still running</span>' : '') + (!p.twa && p.hasLive && p.status !== 'approved' && !editsWaiting ? ' <span class="pill gold">Earlier version is live</span>' : '') + (!p.partnerActive ? ' <span class="pill red">Partner not paid up</span>' : '') + (p.status === 'rejected' && p.reviewNote ? ' Note: ' + esc(p.reviewNote) : '') + '</small></div>' +
        '<div><label class="pr-sw"><input type="checkbox" data-funnel' + (p.funnel ? ' checked' : '') + (p.hasLive ? '' : ' disabled') + '> Show in the membership sign-up</label>' + (p.funnel ? '<label class="pr-sw" style="margin-top:6px">Order <input type="number" min="0" max="999" value="' + (p.sort == null ? 999 : p.sort) + '" data-sort></label>' : '') + '<label class="pr-sw" style="margin-top:10px"><input type="checkbox" data-scroll' + (p.scroll ? ' checked' : '') + (p.hasLive ? '' : ' disabled') + '> Pop up as visitors scroll</label>' +
          (p.scroll ? '<label class="pr-sw" style="margin-top:6px">When <select data-pct style="height:30px;border:1px solid #dfe2df;border-radius:5px">' + [25, 50, 75].map(function (n) { return '<option value="' + n + '"' + (p.scrollPct === n ? ' selected' : '') + '>' + n + '% down the page</option>'; }).join('') + '</select></label>' +
            '<label class="pr-sw" style="margin-top:6px;align-items:flex-start;flex-direction:column;gap:4px">On pages <input data-pages value="' + esc(p.scrollPages) + '" placeholder="All public pages, or e.g. /events.html, /member-benefits.html" style="width:100%;height:30px;padding:0 8px;border:1px solid #dfe2df;border-radius:5px;font-weight:500"></label>' : '') +
          '<span class="pr-msg" data-msg></span></div>' +
        '<div class="pr-acts"><button class="btn small secondary" type="button" data-prev="draft">' + (p.status === 'approved' ? 'Preview' : 'Preview ' + (p.status === 'pending' ? 'submitted' : 'draft')) + '</button>' +
          (p.hasLive && p.status !== 'approved' ? '<button class="btn small secondary" type="button" data-prev="live">Preview live</button>' : '') +
          (p.twa ? '<a class="btn small" href="/admin-popups.html?id=' + encodeURIComponent(p.id) + '">Edit</a>' : '') +
          (!p.twa && p.status === 'pending' ? '<button class="btn small" type="button" data-act="approve">Approve</button><button class="btn small secondary" type="button" data-act="reject">Request changes</button>' : '') +
          (!p.twa && (p.status === 'rejected' || p.status === 'draft') ? '<button class="btn small secondary" type="button" data-act="approve" title="Approve it as it is now">Approve anyway</button>' : '') +
          (p.hasLive ? '<a class="btn small secondary" href="/promo.html?p=' + encodeURIComponent(p.id) + '" target="_blank" rel="noopener">Open link ↗</a><button class="btn small secondary" type="button" data-act="takedown">Take down</button>' : '') +
        '</div></div>';
    }).join('');
  }
  box.addEventListener('click', function (e) {
    var row = e.target.closest('.pr-row'); if (!row) return; var p = D.promos.find(function (x) { return x.id === row.dataset.id; }); if (!p) return;
    var pv = e.target.closest('[data-prev]');
    if (pv) { var v = pv.dataset.prev === 'live' ? p.live : p.draft; if (window.TWAPromo) TWAPromo.open(v, { decline: 'Close preview', onYes: function (_, close) { close(); } }); return; }
    var a = e.target.closest('[data-act]'); if (!a) return;
    var body = { action: a.dataset.act };
    if (body.action === 'reject') { var n = prompt('What should ' + p.company + ' change? They’ll see this note in their dashboard.', ''); if (n === null) return; body.note = n; }
    if (body.action === 'approve' && p.missing && p.missing.length && !confirm('This pop-up banner is still missing: ' + p.missing.join(', ') + '. Approve anyway?')) return;
    if (body.action === 'takedown' && !confirm('Take this pop-up banner down? It stops showing in the sign-up and its link stops working. The partner can send it again.')) return;
    a.disabled = true;
    api('/api/admin/promos/' + p.id, 'POST', body).then(function (j) { if (!j._ok) { a.disabled = false; row.querySelector('[data-msg]').textContent = j.error || 'Couldn’t save'; return; } load(); });
  });
  box.addEventListener('change', function (e) {
    var row = e.target.closest('.pr-row'); if (!row) return; var id = row.dataset.id, msg = row.querySelector('[data-msg]');
    if (e.target.matches('[data-funnel]')) api('/api/admin/promos/' + id, 'POST', { action: 'funnel', on: e.target.checked }).then(function (j) { if (!j._ok) { e.target.checked = !e.target.checked; msg.textContent = j.error; return; } load(); });
    if (e.target.matches('[data-scroll]')) api('/api/admin/promos/' + id, 'POST', { action: 'scroll', on: e.target.checked }).then(function (j) { if (!j._ok) { e.target.checked = !e.target.checked; msg.textContent = j.error; return; } load(); });
    if (e.target.matches('[data-pct]')) api('/api/admin/promos/' + id, 'POST', { action: 'scroll', pct: e.target.value }).then(function () { load(); });
    if (e.target.matches('[data-pages]')) api('/api/admin/promos/' + id, 'POST', { action: 'scroll', pages: e.target.value }).then(function () { load(); });
    if (e.target.matches('[data-sort]')) api('/api/admin/promos/' + id, 'POST', { action: 'sort', sort: e.target.value }).then(function () { load(); });
  });
  (function w(n) { fetch('/api/admin/promos', { cache: 'no-store' }).then(function (r) { if (r.ok) load(); else if (r.status === 401 && n < 40) setTimeout(function () { w(n + 1); }, 3000); }).catch(function () {}); })(0);
})();
