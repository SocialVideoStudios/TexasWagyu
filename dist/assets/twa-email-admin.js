/* Admin → Settings → Email: connect an email service (for "Forgot your password?" emails),
   send a test, and handle reset requests that came in while email wasn't connected. */
(function () {
  var grid = document.getElementById('st-grid');
  if (!grid) return;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function api(method, url, body) {
    return fetch(url, { method: method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw new Error(d.error || 'Something went wrong.'); return d; }); });
  }
  var css = document.createElement('style');
  css.textContent = '.em-logo{background:#0f6e5a!important;font-size:22px!important}.em-sel{height:40px;padding:0 10px;border:1px solid var(--line);border-radius:8px;font:14px var(--sans,inherit);background:#fff}' +
    '.em-two{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:640px){.em-two{grid-template-columns:1fr}}' +
    '.em-test{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:4px}.em-test input{flex:1;min-width:200px;height:38px;padding:0 12px;border:1px solid var(--line);border-radius:8px;font:14px var(--sans,inherit)}' +
    '.em-ok{color:#1f7a47!important}.em-req{margin-top:18px;padding-top:16px;border-top:1px solid var(--line)}.em-req h3{margin:0 0 4px;font:normal 20px var(--serif,Georgia);color:var(--navy)}.em-req>p{margin:0 0 10px;color:var(--muted);font-size:13px}' +
    '.em-row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 0;border-top:1px solid #efede7;font-size:13px}.em-row b{color:var(--ink)}.em-row small{display:block;color:var(--muted)}.em-row .em-acts{display:flex;gap:6px;flex:none}' +
    '.st-badge.em-on{background:#e6f4ea;color:#1f7a47}.st-badge.em-warn{background:#fdecef;color:#a43448}.em-steps ol{margin:6px 0 0 18px;padding:0}.em-steps li{margin:3px 0}';
  document.head.appendChild(css);

  var tile = document.createElement('button');
  tile.type = 'button'; tile.className = 'st-tile'; tile.id = 'em-tile';
  tile.innerHTML = '<span class="st-logo em-logo" aria-hidden="true">✉</span><span class="st-tbody"><span class="st-thead"><b>Email</b><span class="st-badge" id="em-badge">Checking…</span></span>' +
    '<span class="st-tdesc">Connect an email service so members and staff who forget their password get a reset link by email.</span><span class="st-tgo" id="em-go">Set up email →</span></span>';
  grid.appendChild(tile);

  var modal = document.createElement('div');
  modal.className = 'ev-modal st-modal'; modal.id = 'em-detail'; modal.hidden = true;
  modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-label', 'Email');
  modal.innerHTML = '<div class="st-dialog"><button type="button" class="ev-x st-x" id="em-x" aria-label="Close">×</button><article class="card st-card">' +
    '<div class="card-head"><div class="st-title"><span class="st-logo em-logo" aria-hidden="true">✉</span><div><h2>Email</h2><p>Used for “Forgot your password?” emails to members and staff.</p></div></div></div>' +
    '<div class="st-acct" id="em-acct" hidden></div>' +
    '<form class="st-form" id="em-form" novalidate autocomplete="off">' +
    '<div class="st-hook em-steps"><b>How to set it up</b><ol><li>Create a free account with one of the services below (Resend is the simplest).</li><li>In that service, add and verify the domain you’ll send from (for example <i>wagyunational.com</i>). It gives you a few DNS records to add where the domain is managed.</li><li>Create an API key with permission to send, and paste it here. Then send yourself a test.</li></ol></div>' +
    '<label>Email service<select class="em-sel" name="provider" id="em-prov"></select></label>' +
    '<label>API key<input name="apiKey" type="password" spellcheck="false" autocomplete="new-password" id="em-key"><small id="em-key-hint">Stored encrypted. It’s never shown again after you save.</small></label>' +
    '<div class="em-two"><label>Send from (email)<input name="from" placeholder="noreply@wagyunational.com" spellcheck="false"><small>Must be on the domain you verified.</small></label>' +
    '<label>Sender name<input name="fromName" placeholder="Texas Wagyu Association"></label></div>' +
    '<label>Replies go to (optional)<input name="replyTo" placeholder="info@texaswagyuassociation.org" spellcheck="false"><small>Where a member’s reply lands if they answer the email.</small></label>' +
    '<p class="st-err" id="em-err" role="alert"></p>' +
    '<div class="st-actions"><button class="btn" type="submit" id="em-save">Save email settings</button><button class="btn secondary" type="button" id="em-off" hidden>Disconnect</button></div>' +
    '</form>' +
    '<div class="em-req" id="em-testbox" hidden><h3>Send a test</h3><p>Check that emails arrive (and don’t land in spam) before members rely on it.</p><div class="em-test"><input type="email" id="em-to" placeholder="you@example.com"><button type="button" class="btn secondary small" id="em-send">Send test email</button></div><p class="st-err" id="em-tmsg" role="status"></p></div>' +
    '<div class="em-req" id="em-reqs"><h3>Password reset requests</h3><p>People who asked to reset their password while email wasn’t connected. For a member, send their invitation link (it lets them set a new password). For staff, create a reset link and send it to them. Then mark it done.</p><div id="em-list"><p class="st-err" style="color:var(--muted)">Loading…</p></div></div>' +
    '</article></div>';
  document.body.appendChild(modal);

  var $ = function (id) { return document.getElementById(id); }, f = $('em-form'), state = null, reqs = [], sreqs = [];
  function open() { modal.hidden = false; document.body.style.overflow = 'hidden'; load(); }
  function close() { modal.hidden = true; document.body.style.overflow = ''; }
  tile.addEventListener('click', open); $('em-x').addEventListener('click', close);
  modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !modal.hidden) close(); });

  function badge() {
    var b = $('em-badge'), n = reqs.length + sreqs.length;
    if (!state) return;
    if (n) { b.className = 'st-badge em-warn'; b.textContent = n + ' reset request' + (n === 1 ? '' : 's'); }
    else if (state.connected) { b.className = 'st-badge em-on'; b.textContent = 'Connected'; }
    else if (state.unreadable) { b.className = 'st-badge em-warn'; b.textContent = 'Re-enter key'; }
    else { b.className = 'st-badge'; b.textContent = 'Not connected'; }
    $('em-go').textContent = state.connected ? 'Manage email →' : (n ? 'Handle requests →' : 'Set up email →');
  }
  function fill(s) {
    state = s;
    var sel = $('em-prov'), cur = s.provider || sel.value || 'resend';
    sel.innerHTML = Object.keys(s.providers).map(function (k) { return '<option value="' + k + '">' + esc(s.providers[k].name) + '</option>'; }).join('');
    sel.value = cur; hint();
    f.elements.from.value = s.from || ''; f.elements.fromName.value = s.fromName || 'Texas Wagyu Association'; f.elements.replyTo.value = s.replyTo || '';
    f.elements.apiKey.value = '';
    var a = $('em-acct');
    if (s.connected) {
      a.hidden = false;
      a.innerHTML = '<b class="em-ok">✓ Connected</b> to ' + esc(s.providers[s.provider].name) + ', sending from <b>' + esc(s.from) + '</b>. Key ' + esc(s.keyEnd) + '.' +
        (s.lastTest ? ' Last test sent to ' + esc(s.lastTest.to) + ' on ' + new Date(s.lastTest.at).toLocaleDateString() + '.' : ' <b>Send a test below.</b>');
    } else if (s.unreadable) { a.hidden = false; a.innerHTML = '<b style="color:var(--red)">The saved API key can’t be read.</b> Paste it again and save.'; }
    else a.hidden = true;
    $('em-key-hint').textContent = s.connected ? 'Leave blank to keep the saved key (' + s.keyEnd + ').' : 'Stored encrypted. It’s never shown again after you save.';
    $('em-save').textContent = s.connected ? 'Save changes' : 'Connect email';
    $('em-off').hidden = !s.connected; $('em-off').style.display = s.connected ? '' : 'none'; $('em-testbox').hidden = !s.connected;
    badge();
  }
  function hint() { var p = state && state.providers[$('em-prov').value]; f.elements.apiKey.placeholder = p ? p.keyHint : ''; }
  $('em-prov').addEventListener('change', hint);
  function renderReqs() {
    var l = $('em-list');
    $('em-reqs').hidden = !reqs.length && !sreqs.length && state && state.connected;
    if (!reqs.length && !sreqs.length) { l.innerHTML = '<p class="st-err" style="color:var(--muted)">No requests waiting.</p>'; badge(); return; }
    l.innerHTML = sreqs.map(function (r, i) {
      return '<div class="em-row"><div><b>' + esc(r.name || r.email) + '</b> · <span style="color:var(--red);font-weight:700">Staff</span><small>' + esc(r.email) + ' · asked ' + esc(new Date(r.at).toLocaleString()) + '</small><div class="em-slink" id="em-sl-' + i + '" hidden></div></div>' +
        '<div class="em-acts">' + (r.self ? '<small>That’s you</small>' : '<button type="button" class="btn secondary small" data-slink="' + i + '">Create reset link</button>') + '<button type="button" class="btn small" data-sdone="' + i + '">Done</button></div></div>';
    }).join('') + reqs.map(function (r, i) {
      return '<div class="em-row"><div><b>' + esc(r.company || r.name || 'Member') + '</b>' + (r.company && r.name ? ' · ' + esc(r.name) : '') + '<small>' + esc(r.email) + ' · asked ' + esc(new Date(r.at).toLocaleString()) + '</small></div>' +
        '<div class="em-acts">' + (r.inviteToken ? '<button type="button" class="btn secondary small" data-copy="' + i + '">Copy link</button><a class="btn secondary small" data-mail="' + i + '" href="#">Email it</a>' : '') +
        '<button type="button" class="btn small" data-done="' + i + '">Done</button></div></div>';
    }).join('');
    badge();
  }
  function link(r) { return location.origin + '/welcome.html?t=' + encodeURIComponent(r.inviteToken); }
  $('em-list').addEventListener('click', function (e) {
    var b = e.target.closest('[data-copy],[data-mail],[data-done],[data-slink],[data-sdone],[data-scopy]'); if (!b) return;
    if (b.dataset.scopy != null) { var inp = b.previousElementSibling; navigator.clipboard.writeText(inp.value).then(function () { b.textContent = 'Copied ✓'; }); return; }
    if (b.dataset.slink != null) {
      var sr = sreqs[+b.dataset.slink]; b.disabled = true;
      api('POST', '/api/admin/reset-requests', { staffId: sr.id }).then(function (d) {
        b.disabled = false; var box = $('em-sl-' + b.dataset.slink); box.hidden = false;
        box.innerHTML = '<div class="em-test" style="margin-top:8px"><input readonly value="' + esc(d.link) + '" aria-label="Reset link"><button type="button" class="btn secondary small" data-scopy>Copy</button></div><small>Works once, for 1 hour. Send it to ' + esc(d.email) + ' (text or email), then mark this done.</small>';
      }).catch(function (x) { b.disabled = false; alert(x.message); });
      return;
    }
    if (b.dataset.sdone != null) {
      var s2 = sreqs[+b.dataset.sdone]; b.disabled = true;
      api('DELETE', '/api/admin/reset-requests', { staffId: s2.id }).then(function () { sreqs = sreqs.filter(function (x) { return x !== s2; }); renderReqs(); }).catch(function (x) { b.disabled = false; alert(x.message); });
      return;
    }
    var r = reqs[+(b.dataset.copy || b.dataset.mail || b.dataset.done)];
    if (b.dataset.copy != null) { navigator.clipboard.writeText(link(r)).then(function () { b.textContent = 'Copied ✓'; setTimeout(function () { b.textContent = 'Copy link'; }, 1800); }); }
    else if (b.dataset.mail != null) {
      e.preventDefault();
      var first = (r.name || '').split(' ')[0];
      location.href = 'mailto:' + encodeURIComponent(r.email) + '?subject=' + encodeURIComponent('Your TWA password reset link') + '&body=' + encodeURIComponent('Hi ' + (first || 'there') + ',\n\nHere is your link to set a new password for your Texas Wagyu Association member login:\n\n' + link(r) + '\n\nOpen it, check your details, and choose a new password.\n\nTexas Wagyu Association');
    } else {
      b.disabled = true;
      api('DELETE', '/api/admin/reset-requests', { id: r.id }).then(function () { reqs = reqs.filter(function (x) { return x !== r; }); renderReqs(); }).catch(function (x) { b.disabled = false; alert(x.message); });
    }
  });
  function load() {
    api('GET', '/api/admin/email').then(fill).catch(function () { $('em-badge').textContent = 'Unavailable'; });
    api('GET', '/api/admin/reset-requests').then(function (d) { reqs = d.requests || []; sreqs = d.staff || []; renderReqs(); }).catch(function () {});
  }
  f.addEventListener('submit', function (e) {
    e.preventDefault(); var err = $('em-err'), btn = $('em-save'); err.textContent = ''; btn.disabled = true;
    api('PUT', '/api/admin/email', { provider: $('em-prov').value, apiKey: f.elements.apiKey.value, from: f.elements.from.value, fromName: f.elements.fromName.value, replyTo: f.elements.replyTo.value })
      .then(function (s) { btn.disabled = false; fill(s); renderReqs(); err.className = 'st-err em-ok'; err.textContent = 'Saved. Now send yourself a test.'; })
      .catch(function (x) { btn.disabled = false; err.className = 'st-err'; err.textContent = x.message; });
  });
  $('em-off').addEventListener('click', function () {
    if (!confirm('Disconnect email? Members who forget their password will be sent to the office instead.')) return;
    api('DELETE', '/api/admin/email').then(function (s) { fill(s); renderReqs(); }).catch(function (x) { $('em-err').textContent = x.message; });
  });
  $('em-send').addEventListener('click', function () {
    var m = $('em-tmsg'), b = this; m.className = 'st-err'; m.textContent = ''; b.disabled = true; b.textContent = 'Sending…';
    api('POST', '/api/admin/email/test', { to: $('em-to').value.trim() }).then(function (d) {
      b.disabled = false; b.textContent = 'Send test email'; m.className = 'st-err em-ok'; m.textContent = 'Sent to ' + d.to + '. Check that inbox (and its spam folder).'; load();
    }).catch(function (x) { b.disabled = false; b.textContent = 'Send test email'; m.textContent = x.message; });
  });
  fetch('/api/admin/me', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (me) { if (me && me.email) $('em-to').value = me.email; }).catch(function () {});
  load();
})();
