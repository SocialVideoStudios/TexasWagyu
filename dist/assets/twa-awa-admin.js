/* Admin → AuWA: joint TWA + AuWA membership applications (/api/admin/awa). */
(function () {
  var root = document.getElementById('awa-root');
  if (!root) return;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fdt = function (d) { return d ? new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''; };
  var addr = function (a) { return a ? [a.line1, a.line2, [a.city, a.state, a.zip].filter(Boolean).join(' '), a.country].filter(Boolean).join(', ') : ''; };
  var ST = { submitted: ['Not paid yet', '#8a6d1a', '#fff4d6'], awa_paid: ['AuWA paid · TWA part due', '#09225a', '#e6ecf7'], complete: ['Complete', '#1d6b3a', '#e3f3e8'] };
  var css = document.createElement('style');
  css.textContent = '.awa-bar{display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap;margin-bottom:14px}.awa-bar label{display:block;font-size:12px;font-weight:700;color:var(--muted);margin-bottom:4px}.awa-bar input,.awa-bar select{min-height:38px;padding:7px 10px;border:1px solid var(--line);border-radius:8px;font:inherit;font-size:14px;background:#fff}.awa-bar input[type=email]{min-width:260px}' +
    '.awa-warn{padding:10px 12px;border-radius:8px;background:#fff4d6;color:#6b5310;font-size:13px;margin-bottom:12px}.awa-row{border-top:1px solid var(--line);padding:14px 0}.awa-top{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-start;cursor:pointer}.awa-top b{color:var(--navy);font-size:15px}.awa-top small{display:block;color:var(--muted);font-size:12px;margin-top:2px}' +
    '.awa-st{display:inline-block;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:800;margin-left:8px;vertical-align:2px}.awa-mail{font-size:12px;margin-top:4px}.awa-mail.ok{color:#1d6b3a}.awa-mail.no{color:#af102c}' +
    '.awa-det{display:none;margin-top:10px}.awa-row.open .awa-det{display:block}.awa-tbl{width:100%;border-collapse:collapse;font-size:13px}.awa-tbl td{padding:6px 8px;border-bottom:1px solid var(--line);vertical-align:top}.awa-tbl td:first-child{color:var(--muted);width:36%}.awa-tbl td:last-child{font-weight:600;color:var(--ink,#1d2a35)}' +
    '.awa-acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.awa-note{width:100%;min-height:54px;margin-top:8px;padding:8px 10px;border:1px solid var(--line);border-radius:8px;font:inherit;font-size:13px;box-sizing:border-box}';
  document.head.appendChild(css);
  var data = { applications: [], config: {} }, filter = 'all', openId = null;
  function load() {
    return fetch('/api/admin/awa', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('Couldn’t load AuWA applications.'); return r.json(); })
      .then(function (d) { data = d; render(); }).catch(function (e) { root.innerHTML = '<p style="color:#af102c">' + esc(e.message) + '</p>'; });
  }
  function post(body) { return fetch('/api/admin/awa', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'That didn’t work.'); return j; }); }); }
  function rows(a) {
    return [['Name (primary contact)', a.firstName + ' ' + a.lastName], ['Company / membership name', a.company], ['Address', addr(a.address)], ['Postal address', a.postalSame ? 'Same as address' : addr(a.postal)],
      ['Contact number', a.phone], ['Email', a.email], ['Accounts email', a.accountsSame ? 'Same as email' : a.accountsEmail],
      ['Member ID choices', (a.memberId || []).join('  ·  ')], ['Herd Prefix choices', (a.herdPrefix || []).join('  ·  ')],
      ['Agreements', a.agree && a.agree.board && a.agree.privacy && a.agree.constitution ? 'All three agreed (Board discretion, use of information, Constitution & By-Laws)' : 'Not all agreed'],
      ['Signature', a.signature], ['Package', a.package || a.plan], ['Submitted', fdt(a.submittedAt)],
      ['AuWA share', a.awaPaidAt ? '$' + Number(a.awaAmount || 0).toFixed(2) + ' paid ' + fdt(a.awaPaidAt) : 'Not paid'],
      ['TWA part', a.twaPaidAt ? '$' + Number(a.twaAmount || 0).toFixed(2) + ' paid ' + fdt(a.twaPaidAt) : 'Not paid']];
  }
  function render() {
    var list = data.applications || [], shown = list.filter(function (a) { return filter === 'all' ? a.status !== 'submitted' : a.status === filter; });
    var paid = list.filter(function (a) { return a.status !== 'submitted'; }).length, unpaid = list.length - paid;
    root.innerHTML = (data.emailConnected ? '' : '<div class="awa-warn"><b>Email isn’t connected yet,</b> so applications can’t be emailed to AuWA. They’re all saved here; once email is connected (Settings → Email), use “Email to AuWA” on each.</div>') +
      '<article class="card"><div class="awa-bar"><div><label for="awa-to">Applications are emailed to</label><input type="email" id="awa-to" value="' + esc(data.config.to || '') + '"></div><button type="button" class="btn secondary" id="awa-save">Save address</button>' +
      '<div style="margin-left:auto"><label for="awa-f">Show</label><select id="awa-f"><option value="all"' + (filter === 'all' ? ' selected' : '') + '>Paid applications (' + paid + ')</option><option value="awa_paid"' + (filter === 'awa_paid' ? ' selected' : '') + '>AuWA paid, TWA part due</option><option value="complete"' + (filter === 'complete' ? ' selected' : '') + '>Complete</option><option value="submitted"' + (filter === 'submitted' ? ' selected' : '') + '>Started, not paid (' + unpaid + ')</option></select></div></div>' +
      (shown.length ? shown.map(function (a) {
        var st = ST[a.status] || [a.status, '#555', '#eee'];
        var mail = a.emailedAt ? '<div class="awa-mail ok">✓ Emailed to ' + esc(a.emailedTo) + ' · ' + fdt(a.emailedAt) + '</div>' : a.emailError ? '<div class="awa-mail no">Not emailed: ' + esc(a.emailError) + '</div>' : a.status === 'submitted' ? '<div class="awa-mail">Emailed to AuWA once the AuWA payment goes through</div>' : '';
        return '<div class="awa-row' + (openId === a.id ? ' open' : '') + '" data-id="' + esc(a.id) + '"><div class="awa-top"><div><b>' + esc(a.firstName + ' ' + a.lastName) + '</b><span class="awa-st" style="color:' + st[1] + ';background:' + st[2] + '">' + esc(st[0]) + '</span><small>' + esc(a.company) + ' · ' + esc(a.email) + ' · Member ID ' + esc((a.memberId || [])[0]) + ' · ' + fdt(a.submittedAt) + '</small>' + mail + '</div><span style="color:var(--muted);font-size:13px">' + (openId === a.id ? 'Hide ▴' : 'Details ▾') + '</span></div>' +
          '<div class="awa-det"><table class="awa-tbl">' + rows(a).map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table>' +
          '<textarea class="awa-note" placeholder="Staff note (only staff see this)">' + esc(a.note || '') + '</textarea>' +
          '<div class="awa-acts"><button type="button" class="btn secondary" data-act="note">Save note</button>' + (a.status !== 'submitted' ? '<button type="button" class="btn secondary" data-act="email">' + (a.emailedAt ? 'Email to AuWA again' : 'Email to AuWA') + '</button>' : '') + '<button type="button" class="btn secondary" data-act="del" style="color:#af102c">Delete</button></div></div></div>';
      }).join('') : '<p style="color:var(--muted);padding:12px 0;border-top:1px solid var(--line)">' + (filter === 'submitted' ? 'No unpaid applications.' : 'No paid applications yet. They’ll appear here after someone pays for the joint TWA + AuWA membership.') + '</p>') + '</article>';
  }
  root.addEventListener('change', function (e) { if (e.target.id === 'awa-f') { filter = e.target.value; render(); } });
  root.addEventListener('click', function (e) {
    var t = e.target;
    if (t.id === 'awa-save') {
      t.disabled = true; fetch('/api/admin/awa', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ to: root.querySelector('#awa-to').value }) })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error); data.config.to = j.to; t.textContent = 'Saved ✓'; setTimeout(function () { t.textContent = 'Save address'; t.disabled = false; }, 1500); }); })
        .catch(function (er) { alert(er.message || 'Couldn’t save.'); t.disabled = false; });
      return;
    }
    var row = t.closest('.awa-row'); if (!row) return;
    var id = row.getAttribute('data-id'), act = t.getAttribute && t.getAttribute('data-act');
    if (!act) { if (t.closest('.awa-top')) { openId = openId === id ? null : id; render(); } return; }
    var a = (data.applications || []).filter(function (x) { return x.id === id; })[0];
    if (act === 'del' && !confirm('Delete the AuWA application from ' + a.firstName + ' ' + a.lastName + '? This can’t be undone.')) return;
    t.disabled = true;
    var body = act === 'email' ? { id: id, action: 'email' } : act === 'note' ? { id: id, note: row.querySelector('.awa-note').value } : { id: id, remove: true };
    post(body).then(function (j) { if (act === 'email') alert('Sent to ' + j.to + '.'); if (act === 'del') openId = null; return load(); }).catch(function (er) { t.disabled = false; alert(er.message); load(); });
  });
  document.querySelectorAll('.side-nav [data-page="awa"]').forEach(function (b) { b.addEventListener('click', load); });
  if (location.hash === '#awa') load();
})();
