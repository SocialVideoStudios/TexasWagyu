/* "Log in" pop-up with a Member / Admin switch. Any link with data-login opens it
   (data-login="admin" opens on the Admin side). Without JavaScript the link still goes to member-login.html. */
(function () {
  if (window.__twaLogin) return; window.__twaLogin = true;
  var css = document.createElement('style');
  css.textContent =
    '.tl-ov{position:fixed;inset:0;z-index:2147482000;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(6,16,36,.62);backdrop-filter:blur(4px);opacity:0;pointer-events:none;transition:opacity .35s ease}' +
    '.tl-ov.open{opacity:1;pointer-events:auto}' +
    '.tl-box{position:relative;width:min(420px,100%);max-height:94vh;overflow:auto;padding:30px 30px 26px;border-radius:22px;background:#fffdf8;box-shadow:0 30px 80px rgba(6,16,36,.35);transform:translateY(14px) scale(.98);transition:transform .45s cubic-bezier(.25,.6,.3,1);font-family:"DM Sans",Arial,sans-serif;color:#20272c}' +
    '.tl-ov.open .tl-box{transform:none}' +
    '.tl-x{position:absolute;top:14px;right:14px;width:36px;height:36px;border:1px solid #e4dccd;border-radius:50%;background:#fff;color:#102b60;font-size:18px;line-height:1;cursor:pointer}.tl-x:hover{background:#102b60;color:#fff}' +
    '.tl-brand{display:flex;align-items:center;gap:12px;margin-bottom:18px}.tl-brand img{width:46px;height:46px;object-fit:contain;padding:3px;border-radius:10px;background:#fff;border:1px solid #ece4d4}' +
    '.tl-brand b{display:block;color:#102b60;font:400 22px/1.1 "DM Serif Display",Georgia,serif}.tl-brand small{color:#7b858a;font-size:12px}' +
    '.tl-seg{position:relative;display:grid;grid-template-columns:1fr 1fr;padding:4px;margin-bottom:18px;border-radius:999px;background:#f1ece1}' +
    '.tl-seg button{position:relative;z-index:1;height:40px;border:0;border-radius:999px;background:none;color:#5f686b;font:800 12px "DM Sans",Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase;cursor:pointer;transition:color .3s}' +
    '.tl-seg button.on{color:#fff}.tl-seg i{position:absolute;top:4px;bottom:4px;left:4px;width:calc(50% - 4px);border-radius:999px;background:#102b60;box-shadow:0 6px 14px rgba(16,43,96,.25);transition:transform .4s cubic-bezier(.25,.6,.3,1),background .4s}' +
    '.tl-seg.admin i{transform:translateX(100%);background:#a91635}' +
    '.tl-f{margin-bottom:12px}.tl-f label{display:block;margin-bottom:5px;color:#3d4d58;font-size:12px;font-weight:700}' +
    '.tl-f input{width:100%;height:46px;padding:0 14px;border:1px solid #ddd5c6;border-radius:12px;background:#fff;font:500 15px "DM Sans",Arial,sans-serif;color:#20272c}.tl-f input:focus{outline:0;border-color:#102b60;box-shadow:0 0 0 3px rgba(16,43,96,.12)}' +
    '.tl-pw{position:relative}.tl-pw button{position:absolute;right:8px;top:50%;transform:translateY(-50%);border:0;background:none;color:#102b60;font:700 12px "DM Sans",Arial,sans-serif;cursor:pointer;padding:6px}' +
    '.tl-err{min-height:18px;margin:0 0 8px;color:#a91635;font-size:13px;font-weight:700}' +
    '.tl-go{width:100%;height:50px;border:0;border-radius:999px;background:#102b60;color:#fff;font:800 13px "DM Sans",Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase;cursor:pointer;transition:background .3s}.tl-go:hover{background:#09172b}.tl-go:disabled{opacity:.6;cursor:default}' +
    '.tl-box.admin .tl-go{background:#a91635}.tl-box.admin .tl-go:hover{background:#8b1029}' +
    '.tl-help{margin:16px 0 0;padding-top:14px;border-top:1px solid #ece4d4;color:#5f686b;font-size:13px;line-height:1.55;text-align:center}.tl-help a{color:#a91635;font-weight:700}' +
    '.tl-note{display:none;margin:0 0 14px;padding:9px 12px;border-radius:10px;background:#f7eaec;color:#7a1d2e;font-size:12.5px}.tl-box.admin .tl-note{display:block}';
  document.head.appendChild(css);

  var ov = document.createElement('div');
  ov.className = 'tl-ov'; ov.setAttribute('aria-hidden', 'true');
  ov.innerHTML =
    '<div class="tl-box" role="dialog" aria-modal="true" aria-labelledby="tl-title">' +
    '<button class="tl-x" type="button" aria-label="Close">×</button>' +
    '<div class="tl-brand"><img src="assets/twa-texas-logo.png" alt=""><div><b id="tl-title">Welcome back</b><small>Texas Wagyu Association</small></div></div>' +
    '<div class="tl-seg" role="tablist" aria-label="Sign in as"><i aria-hidden="true"></i><button type="button" role="tab" data-who="member" class="on" aria-selected="true">Member</button><button type="button" role="tab" data-who="admin" aria-selected="false">Admin</button></div>' +
    '<p class="tl-note">Staff sign-in for the TWA admin workspace.</p>' +
    '<form novalidate><div class="tl-f"><label for="tl-email">Email</label><input id="tl-email" type="email" autocomplete="username" placeholder="you@example.com" required></div>' +
    '<div class="tl-f"><label for="tl-pw">Password</label><div class="tl-pw"><input id="tl-pw" type="password" autocomplete="current-password" placeholder="Your password" required><button type="button" aria-label="Show password">Show</button></div></div>' +
    '<p class="tl-err" role="alert"></p><button class="tl-go" type="submit">Log in as member</button></form>' +
    '<p class="tl-help" data-for="member">First time here or forgot your password? <a href="member-login.html">Use your invitation link</a>.<br>Not a member yet? <a href="membership-checkout.html" data-join>Join the TWA</a></p>' +
    '<p class="tl-help" data-for="admin" hidden>Staff accounts are invitation only. <a href="admin-login.html">Staff sign-in page</a></p>' +
    '</div>';
  document.body.appendChild(ov);

  var box = ov.querySelector('.tl-box'), seg = ov.querySelector('.tl-seg'), form = ov.querySelector('form'),
      email = ov.querySelector('#tl-email'), pw = ov.querySelector('#tl-pw'), err = ov.querySelector('.tl-err'), go = ov.querySelector('.tl-go'),
      who = 'member', lastFocus = null;

  function setWho(w) {
    who = w;
    seg.classList.toggle('admin', w === 'admin'); box.classList.toggle('admin', w === 'admin');
    seg.querySelectorAll('button').forEach(function (b) { var on = b.dataset.who === w; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
    ov.querySelectorAll('.tl-help').forEach(function (p) { p.hidden = p.dataset.for !== w; });
    go.textContent = w === 'admin' ? 'Log in as admin' : 'Log in as member';
    err.textContent = '';
  }
  function open(w) {
    lastFocus = document.activeElement; setWho(w || 'member');
    ov.classList.add('open'); ov.setAttribute('aria-hidden', 'false'); document.documentElement.style.overflow = 'hidden';
    setTimeout(function () { email.focus(); }, 60);
  }
  function close() {
    ov.classList.remove('open'); ov.setAttribute('aria-hidden', 'true'); document.documentElement.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  seg.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) setWho(b.dataset.who); });
  ov.querySelector('.tl-x').onclick = close;
  ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ov.classList.contains('open')) close(); });
  ov.querySelector('.tl-pw button').onclick = function () { var show = pw.type === 'password'; pw.type = show ? 'text' : 'password'; this.textContent = show ? 'Hide' : 'Show'; this.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); };
  ov.querySelector('[data-join]').addEventListener('click', function () { close(); });

  form.addEventListener('submit', function (e) {
    e.preventDefault(); err.textContent = '';
    var em = email.value.trim(), p = pw.value;
    if (!/^\S+@\S+\.\S+$/.test(em)) { err.textContent = 'Enter your email address.'; email.focus(); return; }
    if (!p) { err.textContent = 'Enter your password.'; pw.focus(); return; }
    go.disabled = true; go.textContent = 'Signing in…';
    var url = who === 'admin' ? '/api/admin/login' : '/api/member/login';
    fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: em, password: p }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Something went wrong. Please try again.'); }); })
      .then(function () { go.textContent = 'Signed in ✓'; location.href = who === 'admin' ? 'admin-dashboard.html' : 'member-dashboard.html'; })
      .catch(function (x) { err.textContent = x.message; go.disabled = false; go.textContent = who === 'admin' ? 'Log in as admin' : 'Log in as member'; });
  });

  // Signed in? Header "Log in" links become "Log out" (footer links stay as they are).
  var signedIn = { member: false, admin: false };
  function headerLinks() { return [].slice.call(document.querySelectorAll('[data-login]')).filter(function (a) { return !a.closest('footer'); }); }
  function check(kind) { return fetch('/api/' + kind + '/me', { cache: 'no-store', credentials: 'same-origin' }).then(function (r) { signedIn[kind] = r.ok; }).catch(function () {}); }
  Promise.all([check('member'), check('admin')]).then(function () {
    if (!signedIn.member && !signedIn.admin) return;
    headerLinks().forEach(function (a) {
      a.textContent = 'Log out'; a.setAttribute('data-logout', ''); a.setAttribute('href', '#');
      if (a.classList.contains('nav-login') && !document.querySelector('.nav-account')) {
        var acct = document.createElement('a'); acct.className = a.className.replace('nav-login', 'nav-login nav-account');
        acct.href = signedIn.member ? 'member-dashboard.html' : 'admin-dashboard.html'; acct.textContent = 'My account';
        acct.style.marginRight = '18px'; a.parentNode.insertBefore(acct, a);
      }
    });
  });
  function logout(a) {
    a.textContent = 'Logging out…';
    var jobs = [];
    if (signedIn.member) jobs.push(fetch('/api/member/logout', { method: 'POST' }));
    if (signedIn.admin) jobs.push(fetch('/api/admin/logout', { method: 'POST' }));
    Promise.all(jobs).catch(function () {}).then(function () { location.reload(); });
  }

  document.addEventListener('click', function (e) {
    var out = e.target.closest('[data-logout]');
    if (out) { e.preventDefault(); logout(out); return; }
    var a = e.target.closest('[data-login]'); if (!a) return;
    e.preventDefault();
    var panel = document.querySelector('.mobile-panel.open'); if (panel) { var t = document.querySelector('.menu-toggle'); if (t) t.click(); }
    open(a.getAttribute('data-login') === 'admin' ? 'admin' : 'member');
  });
})();
