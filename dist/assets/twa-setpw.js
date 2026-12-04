/* After joining: "Create your member password" pop-up. Email is filled in from checkout; the one-time setup
   code from /api/member/join is kept in sessionStorage (this tab only) until the password is saved. */
(function () {
  var KEY = 'twa-setpw';
  function get() { try { return JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function put(v) { try { if (v) sessionStorage.setItem(KEY, JSON.stringify(v)); else sessionStorage.removeItem(KEY); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var css = '.sp-ov{position:fixed;inset:0;z-index:10050;display:grid;place-items:center;padding:20px;background:rgba(6,16,40,.62);backdrop-filter:blur(3px);font-family:"DM Sans",Arial,sans-serif}' +
    '.sp-box{position:relative;box-sizing:border-box;display:grid;place-items:center;width:min(1040px,100%);height:min(880px,calc(100vh - 40px));overflow:auto;padding:40px 24px 30px;border-radius:20px;background:#fffdf8;box-shadow:0 30px 80px rgba(0,0,0,.45);animation:spIn .25s ease}.sp-form{width:min(440px,100%)}' +
    '@media(max-width:820px){.sp-ov{padding:0}.sp-box{width:100%;height:100%;border-radius:0;padding-top:56px}.sp-box:before{border-radius:0!important}}@keyframes spIn{from{opacity:0;transform:translateY(10px) scale(.98)}}' +
    '.sp-box:before{content:"";position:absolute;left:0;right:0;top:0;height:6px;border-radius:20px 20px 0 0;background:linear-gradient(90deg,#af102c 0 50%,#c4a66d 50%)}' +
    '.sp-logo{display:block;width:54px;height:54px;margin:0 0 12px;border-radius:12px;background:#fff;padding:5px;box-shadow:0 4px 12px rgba(9,34,90,.12)}' +
    '.sp-box h2{font-size:34px!important;margin:0 0 6px;color:#09225a;font:400 28px/1.1 "DM Serif Display",Georgia,serif}.sp-box p{margin:0 0 18px;color:#5b6670;font-size:14px;line-height:1.5}' +
    '.sp-f{margin:0 0 14px}.sp-f label{display:block;margin:0 0 6px;color:#263746;font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase}' +
    '.sp-in{box-sizing:border-box;width:100%;height:46px;padding:0 14px;border:1.5px solid #d9dee6;border-radius:10px;background:#fff;color:#14213d;font:500 15px "DM Sans",Arial,sans-serif}.sp-in:focus{outline:none;border-color:#09225a;box-shadow:0 0 0 3px rgba(9,34,90,.12)}.sp-in[readonly]{background:#f3f5f8;color:#4a5866}' +
    '.sp-pw{position:relative}.sp-pw .sp-in{padding-right:66px}.sp-show{position:absolute;right:8px;top:50%;transform:translateY(-50%);border:0;background:none;color:#09225a;font:700 12px "DM Sans",Arial,sans-serif;cursor:pointer}' +
    '.sp-hint{display:block;margin-top:6px;color:#7a8590;font-size:12px}.sp-err{min-height:18px;margin:0 0 8px;color:#af102c;font-size:13px;font-weight:600}' +
    '.sp-btn{width:100%;height:50px;border:0;border-radius:999px;background:#af102c;color:#fff;font:800 15px "DM Sans",Arial,sans-serif;cursor:pointer;box-shadow:0 10px 22px rgba(175,16,44,.25)}.sp-btn:hover{background:#930d25}.sp-btn:disabled{opacity:.7;cursor:wait}' +
    '.sp-x{position:absolute;right:18px;top:18px;width:40px;height:40px;border:0;border-radius:50%;background:#f1ede6;color:#09225a;font-size:18px;cursor:pointer}';
  function open(info) {
    info = info || get();
    if (!info || !info.t) { location.href = '/member-dashboard.html'; return; }
    put(info);
    if (!document.getElementById('sp-css')) { var st = document.createElement('style'); st.id = 'sp-css'; st.textContent = css; document.head.appendChild(st); }
    var ov = document.createElement('div'); ov.className = 'sp-ov';
    ov.innerHTML = '<div class="sp-box" role="dialog" aria-modal="true" aria-labelledby="sp-t"><button class="sp-x" type="button" aria-label="Close">×</button><form class="sp-form" novalidate>' +
      '<img class="sp-logo" src="/assets/twa-texas-logo.png" alt="Texas Wagyu Association"><h2 id="sp-t">Create your member password</h2>' +
      '<p>You’ll use this email and password to sign in to your TWA member dashboard.</p>' +
      '<div class="sp-f"><label for="sp-email">Email</label><input class="sp-in" id="sp-email" type="email" autocomplete="username" readonly value="' + esc(info.email || '') + '"></div>' +
      '<div class="sp-f"><label for="sp-pw">Password</label><div class="sp-pw"><input class="sp-in" id="sp-pw" type="password" autocomplete="new-password" minlength="8" required><button class="sp-show" type="button">Show</button></div><small class="sp-hint">At least 8 characters.</small></div>' +
      '<p class="sp-err" role="alert"></p><button class="sp-btn" type="submit">Save password &amp; go to my dashboard</button></form></div>';
    document.body.appendChild(ov);
    var f = ov.querySelector('form'), pw = ov.querySelector('#sp-pw'), err = ov.querySelector('.sp-err'), btn = ov.querySelector('.sp-btn');
    function close() { ov.remove(); document.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    ov.querySelector('.sp-x').onclick = close;
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    ov.querySelector('.sp-show').onclick = function () { var s = pw.type === 'password'; pw.type = s ? 'text' : 'password'; this.textContent = s ? 'Hide' : 'Show'; };
    setTimeout(function () { pw.focus(); }, 50);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (pw.value.length < 8) { err.textContent = 'Use at least 8 characters.'; pw.focus(); return; }
      btn.disabled = true; btn.textContent = 'Saving…'; err.textContent = '';
      fetch('/api/member/join/password', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ t: info.t, password: pw.value }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Your password couldn’t be saved. Please try again.'); }); })
        .then(function () { pw.value = ''; put(null); location.href = '/member-dashboard.html'; })
        .catch(function (x) { err.textContent = x.message; btn.disabled = false; btn.textContent = 'Save password & go to my dashboard'; });
    });
  }
  window.TWASetPassword = { open: open, pending: get, remember: put };
})();
