/* Admin → TWA Events: "ConX partnership requests" from the WagyuConX 2027 pop-up (/api/admin/conx-requests). */
(function () {
  var head = document.querySelector('#page-events .page-header > div:last-child');
  if (!head) return;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var money = function (n) { return n == null ? 'In-kind' : '$' + Number(n).toLocaleString('en-US'); };
  var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btn secondary'; btn.textContent = 'ConX partnership requests';
  head.insertBefore(btn, head.firstChild);
  var css = document.createElement('style');
  css.textContent = '.cxa-row{padding:14px 0;border-top:1px solid var(--line)}.cxa-top{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap}.cxa-top b{color:var(--navy);font-size:15px}.cxa-top small{display:block;color:var(--muted)}.cxa-items{margin:8px 0 0;padding:0;list-style:none;font-size:13px}.cxa-items li{display:flex;justify-content:space-between;max-width:420px}.cxa-st{height:34px;border:1px solid var(--line);border-radius:8px;padding:0 8px;font:13px inherit}.cxa-note{margin:6px 0 0;padding:8px 10px;background:#f6f2e9;border-radius:8px;font-size:12.5px;color:#4e5b62;white-space:pre-wrap}.cxa-new{display:inline-block;margin-left:6px;padding:2px 7px;border-radius:999px;background:#af102c;color:#fff;font-size:10px;font-weight:800}';
  document.head.appendChild(css);
  var modal = document.createElement('div');
  modal.className = 'ev-modal st-modal'; modal.hidden = true; modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true');
  modal.innerHTML = '<div class="st-dialog"><button type="button" class="ev-x st-x" aria-label="Close">×</button><article class="card st-card"><div class="card-head"><div><h2>WagyuConX partnership requests</h2><p>Sent from the WagyuConX 2027 pop-up. No payment is taken there: confirm availability with the AWA, then invoice. Preview the pop-up at <a href="/?conx=partners" target="_blank" rel="noopener">/?conx=partners</a>.</p></div></div><div id="cxa-list"><p>Loading…</p></div></article></div>';
  document.body.appendChild(modal);
  var list = modal.querySelector('#cxa-list'), rows = [];
  function render() {
    var n = rows.filter(function (r) { return r.status === 'new'; }).length;
    btn.textContent = 'ConX partnership requests' + (n ? ' (' + n + ' new)' : '');
    if (!rows.length) { list.innerHTML = '<p style="color:var(--muted)">No requests yet.</p>'; return; }
    list.innerHTML = rows.map(function (r, i) {
      return '<div class="cxa-row"><div class="cxa-top"><div><b>' + esc(r.company) + '</b>' + (r.status === 'new' ? '<span class="cxa-new">NEW</span>' : '') + '<small>' + esc(r.name) + ' · <a href="mailto:' + esc(r.email) + '">' + esc(r.email) + '</a>' + (r.phone ? ' · ' + esc(r.phone) : '') + '</small><small>' + esc(r.ref) + ' · ' + new Date(r.at).toLocaleString() + '</small></div>' +
        '<div style="display:flex;gap:8px;align-items:center"><select class="cxa-st" data-i="' + i + '">' + ['new', 'contacted', 'confirmed', 'declined'].map(function (s) { return '<option' + (s === r.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select><button type="button" class="btn secondary small" data-del="' + i + '">Delete</button></div></div>' +
        '<ul class="cxa-items">' + (r.items || []).map(function (x) { return '<li><span>' + esc(x.name) + '</span><b>' + money(x.price) + '</b></li>'; }).join('') + '<li style="border-top:1px solid var(--line);margin-top:4px;padding-top:4px"><span>Total</span><b>' + money(r.total) + '</b></li></ul>' +
        (r.notes ? '<div class="cxa-note">' + esc(r.notes) + '</div>' : '') + '</div>';
    }).join('');
  }
  function load() { fetch('/api/admin/conx-requests', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : { requests: [] }; }).then(function (d) { rows = d.requests || []; render(); }).catch(function () {}); }
  function patch(body) { return fetch('/api/admin/conx-requests', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { if (!r.ok) throw new Error('Could not save'); }); }
  list.addEventListener('change', function (e) { var s = e.target.closest('.cxa-st'); if (!s) return; var r = rows[+s.dataset.i]; patch({ key: r.key, status: s.value }).then(function () { r.status = s.value; render(); }).catch(function (x) { alert(x.message); }); });
  list.addEventListener('click', function (e) { var b = e.target.closest('[data-del]'); if (!b) return; var r = rows[+b.dataset.del]; if (!confirm('Delete the request from ' + r.company + '?')) return; patch({ key: r.key, remove: true }).then(function () { rows.splice(+b.dataset.del, 1); render(); }); });
  btn.addEventListener('click', function () { modal.hidden = false; document.body.style.overflow = 'hidden'; load(); });
  function close() { modal.hidden = true; document.body.style.overflow = ''; }
  modal.querySelector('.st-x').addEventListener('click', close);
  modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
  load();
})();
