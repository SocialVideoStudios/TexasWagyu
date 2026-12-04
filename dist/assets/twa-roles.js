/* Admin | Member switch at the top of the dashboard sidebar, for staff who are also members (same email). */
(function () {
  var page = /admin-dashboard/.test(location.pathname) ? 'admin' : 'member';
  var css = '.rs{display:flex;gap:3px;margin:0 0 16px;padding:3px;border-radius:999px;background:#eef1f6;border:1px solid #dfe4ec}' +
    '.rs a{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;height:34px;border-radius:999px;color:#4a5866;font:700 12.5px "DM Sans",Arial,sans-serif;letter-spacing:.02em;text-decoration:none;transition:background .15s,color .15s}' +
    '.rs a:hover{color:#09225a}.rs a.on{background:#09225a;color:#fff;box-shadow:0 3px 10px rgba(9,34,90,.25)}.rs a.busy{opacity:.6;pointer-events:none}.rs-msg{margin:-8px 0 12px;color:#af102c;font-size:12px}';
  function add(r) {
    var side = document.querySelector('aside.sidebar'); if (!side || side.querySelector('.rs')) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var box = document.createElement('div'); box.className = 'rs'; box.setAttribute('role', 'tablist'); box.setAttribute('aria-label', 'Switch dashboard');
    box.innerHTML = '<a href="/admin-dashboard.html" data-r="admin" role="tab"><span aria-hidden="true">⚙</span>Admin</a><a href="/member-dashboard.html" data-r="member" role="tab"><span aria-hidden="true">★</span>Member</a>';
    box.querySelector('[data-r="' + page + '"]').classList.add('on');
    box.querySelector('[data-r="' + page + '"]').setAttribute('aria-selected', 'true');
    side.insertBefore(box, side.firstChild);
    var msg = document.createElement('p'); msg.className = 'rs-msg'; msg.hidden = true; box.after(msg);
    box.querySelector('[data-r="member"]').addEventListener('click', function (e) {
      if (page === 'member') { e.preventDefault(); return; }
      if (r.member) return; // already signed in as a member: just go
      e.preventDefault(); var a = this; a.classList.add('busy');
      fetch('/api/admin/member-view', { method: 'POST' }).then(function (x) { return x.json().catch(function () { return {}; }).then(function (j) { if (!x.ok) throw new Error(j.error || 'Couldn’t switch.'); location.href = '/member-dashboard.html'; }); })
        .catch(function (err) { a.classList.remove('busy'); msg.textContent = err.message; msg.hidden = false; });
    });
    box.querySelector('[data-r="admin"]').addEventListener('click', function (e) {
      if (page === 'admin') { e.preventDefault(); return; }
      if (r.admin) return;
      e.preventDefault(); // staff sign-in is always required for admin
      if (window.TWALogin) TWALogin.open('admin'); else location.href = '/admin-dashboard.html';
    });
  }
  function go() {
    fetch('/api/me/roles', { cache: 'no-store' }).then(function (x) { return x.ok ? x.json() : null; }).then(function (r) {
      if (!r) return;
      var both = page === 'admin' ? (r.admin && r.memberAccount) : (r.member && r.adminAccount);
      if (both) add(r);
    }).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
