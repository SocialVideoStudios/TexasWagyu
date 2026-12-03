/* "Join the TWA" pop-up: pick a membership, then continue to checkout.
   Any link or button with data-join opens it. Plan prices must match PLANS in twa-benefits.js. */
(function () {
  if (window.__twaJoin) return; window.__twaJoin = true;
  var PRICE_CHANGE = new Date('2027-03-01T00:00:00-06:00');
  var before = new Date() < PRICE_CHANGE;
  var BASE = ['Voting privileges', 'Member-only resources', 'Member benefits from TWA Industry Partners'];
  var PLANS = [
    { key: 'preferred', name: 'Preferred', price: before ? 150 : 200, per: '/ year',
      note: before ? 'Goes to $200 a year on March 1, 2027' : '', perks: BASE },
    { key: 'preferred-plus', name: 'Preferred Plus', price: 433, per: '/ year', badge: 'Save $300',
      note: 'Includes Australian Wagyu Association membership', perks: ['Everything in Preferred', 'Australian Wagyu Association membership', 'Save $300 vs. joining separately'] },
    { key: 'lifetime', name: 'Lifetime', price: 1500, per: 'one time',
      note: 'Pay once, member for life', perks: BASE }
  ];
  function money(n) { return '$' + Number(n).toLocaleString('en-US'); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var css = '.tj-ov{position:fixed;inset:0;z-index:10050;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(5,16,40,.74);backdrop-filter:blur(4px);opacity:0;transition:opacity .18s ease}.tj-ov.on{opacity:1}.tj-ov[hidden]{display:none}' +
    '.tj-box{position:relative;width:min(1040px,100%);max-height:calc(100vh - 40px);overflow:auto;padding:40px clamp(20px,4vw,44px) 30px;border-radius:20px;background:#fffdf8;box-shadow:0 30px 80px rgba(0,0,0,.45);font-family:"DM Sans",Arial,sans-serif;color:#263746;transform:translateY(12px);transition:transform .2s ease}.tj-ov.on .tj-box{transform:none}' +
    '.tj-box:before{content:"";position:absolute;left:0;right:0;top:0;height:6px;border-radius:20px 20px 0 0;background:linear-gradient(90deg,#af102c 0 50%,#c4a66d 50%)}' +
    '.tj-x{position:absolute;top:16px;right:16px;width:40px;height:40px;border:0;border-radius:50%;background:#f1eee6;color:#09225a;font-size:24px;line-height:1;cursor:pointer}.tj-x:hover{background:#e6e1d5}' +
    '.tj-head{text-align:center;margin:0 auto 28px;max-width:620px}.tj-eyebrow{color:#af102c;font-size:11px;font-weight:800;letter-spacing:.22em;text-transform:uppercase}.tj-head h2{margin:10px 0 8px;color:#09225a;font:normal clamp(32px,4vw,46px)/1.05 "DM Serif Display",Georgia,serif;letter-spacing:-.02em}.tj-head h2 em{color:#af102c}.tj-head p{margin:0;color:#68747a;font-size:15px}' +
    '.tj-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;align-items:stretch}' +
    '.tj-plan{position:relative;display:flex;flex-direction:column;padding:28px 24px 24px;border:1px solid #e4ddcf;border-radius:16px;background:#fff;transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease}.tj-plan:hover{transform:translateY(-4px);box-shadow:0 18px 40px rgba(16,43,96,.12);border-color:#c4a66d}' +
    '.tj-plan.feat{border:2px solid #09225a;background:linear-gradient(180deg,#f7f3ea,#fff 40%)}' +
    '.tj-badge{position:absolute;top:-13px;left:50%;transform:translateX(-50%);padding:6px 14px;border-radius:999px;background:#af102c;color:#fff;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;white-space:nowrap;box-shadow:0 6px 16px rgba(175,16,44,.35)}' +
    '.tj-name{color:#09225a;font:normal 26px/1.1 "DM Serif Display",Georgia,serif}.tj-price{margin:12px 0 4px;color:#09225a}.tj-price b{font:normal 44px/1 "DM Serif Display",Georgia,serif}.tj-price small{margin-left:6px;color:#68747a;font-size:14px}' +
    '.tj-note{min-height:20px;color:#a8884e;font-size:13px;font-weight:700}' +
    '.tj-perks{list-style:none;margin:18px 0 22px;padding:16px 0 0;border-top:1px solid #eee8dc;display:grid;gap:10px;flex:1}.tj-perks li{position:relative;padding-left:28px;color:#3d4d58;font-size:14px;line-height:1.4}.tj-perks li:before{content:"✓";position:absolute;left:0;top:-1px;width:19px;height:19px;border-radius:50%;background:#e9f1e8;color:#2f6b3a;font-size:12px;font-weight:900;display:grid;place-items:center}' +
    '.tj-go{display:flex;align-items:center;justify-content:center;gap:10px;min-height:52px;border-radius:999px;background:#09225a;color:#fff!important;font-size:13px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;text-decoration:none;transition:background .18s ease}.tj-go:hover{background:#12347f}.tj-plan.feat .tj-go{background:#af102c;box-shadow:0 10px 24px rgba(175,16,44,.35)}.tj-plan.feat .tj-go:hover{background:#c41434}' +
    '.tj-foot{margin-top:22px;text-align:center;color:#68747a;font-size:14px}.tj-foot a{color:#09225a;font-weight:700}.tj-alert{margin:0 auto 22px;max-width:640px;padding:10px 16px;border-radius:10px;background:#fff6df;border:1px solid #ead6a1;color:#554a34;font-size:14px;text-align:center}' +
    '.tj-hy{display:flex;flex-direction:column}.tj-hy .hy-wrap{flex:1}'+'.tj-clip{overflow:hidden;margin:0 0 -24px;padding:16px 0 24px}.tj-track{display:flex;align-items:stretch;width:200%;transition:transform .45s cubic-bezier(.65,0,.25,1)}.tj-pane{width:50%;flex:none;padding:0 2px}.tj-box.step2 .tj-track{transform:translateX(-50%)}.tj-box.step2:before{background:linear-gradient(90deg,#257b5a 0 70%,#2e2e2e 70%)}' +
    '.tj-back{align-self:flex-start;border:0;background:none;color:#257b5a;font:700 14px "DM Sans",Arial,sans-serif;cursor:pointer;padding:4px 0;margin-bottom:10px}.tj-back:hover{text-decoration:underline}' +
    '.hy-wrap{display:grid;grid-template-columns:minmax(0,1fr) minmax(320px,1fr);gap:clamp(24px,4vw,48px);align-items:center;font-family:"Poppins","DM Sans",Arial,sans-serif}' +
    '.hy-logo{display:block;width:150px;height:auto;margin-bottom:18px}.hy-kicker{color:#257b5a;font-size:12px;font-weight:800;letter-spacing:.18em;text-transform:uppercase}' +
    '.tj-hy h2{margin:10px 0 12px;color:#2e2e2e;font:800 clamp(30px,3.6vw,44px)/1.05 "Poppins","DM Sans",Arial,sans-serif;letter-spacing:-.03em}.tj-hy h2 em{font-style:normal;color:#257b5a}' +
    '.hy-lead{margin:0 0 18px;color:#4b5560;font-size:16px;line-height:1.55}.hy-points{list-style:none;margin:0;padding:0;display:grid;gap:10px}.hy-points li{position:relative;padding-left:30px;color:#2e2e2e;font-size:15px;font-weight:600}.hy-points li:before{content:"✓";position:absolute;left:0;top:0;width:20px;height:20px;border-radius:50%;background:#257b5a;color:#fff;font-size:12px;display:grid;place-items:center}' +
    '.hy-lockup{display:flex;align-items:center;gap:16px;margin-bottom:18px}.hy-lockup .hy-logo{margin:0}.hy-plus{color:#9aa3a8;font:300 34px/1 "Poppins","DM Sans",Arial,sans-serif}.hy-twa{display:block;width:72px;height:72px;object-fit:contain;padding:6px;border-radius:14px;background:#fff;box-shadow:0 0 0 1px #e3e8e5,0 6px 16px rgba(9,34,90,.12)}' +
    '.hy-deal{margin:20px 0 22px;padding:20px 22px;border-radius:16px;background:#eaf4ef;border:1px solid #cfe5d9}.hy-free-big{color:#257b5a;font:800 clamp(30px,3.4vw,40px)/1 "Poppins","DM Sans",Arial,sans-serif;letter-spacing:-.02em;text-transform:uppercase}.hy-then{margin-top:8px;color:#2e2e2e;font-size:17px}.hy-then s{color:#8a949b;text-decoration-color:#c0392b;text-decoration-thickness:2px}.hy-then b{color:#257b5a;font-size:19px}.hy-save{display:inline-block;margin-top:12px;padding:6px 12px;border-radius:999px;background:#2e2e2e;color:#fff;font-size:12px;font-weight:800;letter-spacing:.1em;text-transform:uppercase}' +
    '.hy-yes{display:flex;align-items:center;justify-content:center;gap:10px;min-height:58px;border-radius:999px;background:#257b5a;color:#fff!important;font-size:16px;font-weight:800;text-decoration:none;box-shadow:0 12px 26px rgba(37,123,90,.35);transition:background .18s ease,transform .18s ease}.hy-yes:hover{background:#1e6a4d;transform:translateY(-2px)}.hy-yes:focus-visible{outline:3px solid #2e2e2e;outline-offset:3px}' +
    '.hy-no{display:inline-block;margin-top:10px;color:#68747a!important;font-size:14px;text-decoration:underline}.hy-no:hover{color:#2e2e2e!important}' +
    '.hy-guar{margin:12px 0 0;color:#4b5560;font-size:13px;text-align:center}.hy-guar span{color:#257b5a;font-weight:900}.hy-guar a{color:#4b5560}' +
    '.hy-left .hy-no{display:block;text-align:center}' +
    '.hy-web{padding:24px;border-radius:18px;background:#fff;border:1px solid #e3e8e5;box-shadow:0 18px 40px rgba(37,123,90,.12)}.hy-web h3{margin:6px 0 6px;color:#2e2e2e;font:800 20px/1.2 "Poppins","DM Sans",Arial,sans-serif}.hy-web p{margin:0 0 16px;color:#4b5560;font-size:14px;line-height:1.5}' +
    '.hy-devices{position:relative;margin:4px 0 12px;padding-right:13%}.hy-laptop{max-width:420px}.hy-phone{position:absolute;right:0;bottom:-8px;width:24%;padding:5px;border-radius:18px;background:#1d1f21;box-shadow:inset 0 0 0 2px #3a3d40,0 14px 28px rgba(0,0,0,.28)}.hy-phone:before{content:"";position:absolute;top:9px;left:50%;width:26%;height:5px;transform:translateX(-50%);border-radius:999px;background:#1d1f21;z-index:1}.hy-phone img{display:block;width:100%;aspect-ratio:390/800;object-fit:cover;object-position:top;border-radius:14px}.hy-screen{padding:10px 10px 12px;border-radius:12px 12px 0 0;background:#1d1f21;box-shadow:inset 0 0 0 2px #3a3d40}.hy-screen img{display:block;width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:3px}.hy-base{position:relative;height:14px;margin:0 -5%;border-radius:0 0 14px 14px;background:linear-gradient(#d7dade,#a9aeb4);box-shadow:0 10px 18px rgba(0,0,0,.18)}.hy-base:before{content:"";position:absolute;left:50%;top:0;width:18%;height:5px;transform:translateX(-50%);border-radius:0 0 6px 6px;background:#8f949a}' +
    '.hy-example{display:block;margin-top:14px;text-align:center;color:#9aa3a8;font-size:11px;letter-spacing:.08em;text-transform:uppercase}' +
    '.hy-check{display:flex;align-items:center;gap:10px;padding:12px 14px;border:1px solid #d9e6df;border-radius:12px;cursor:pointer;color:#2e2e2e;font-size:14px;font-weight:600}.hy-check:hover{border-color:#257b5a}.hy-check input{width:20px;height:20px;accent-color:#257b5a;flex:none}' +
    '@media(max-width:820px){.tj-hy .hy-wrap{flex:none;align-content:start;margin-top:8px}.hy-wrap{grid-template-columns:1fr}.hy-web{padding:18px}.hy-logo{width:120px}.hy-twa{width:60px;height:60px}.hy-plus{font-size:28px}.hy-lockup{gap:12px}.hy-logo{width:150px}}' +
    'body.tj-open{overflow:hidden}' +
    '@media(max-width:820px){.tj-ov{padding:0;align-items:stretch}.tj-box{max-height:none;height:100%;border-radius:0;padding-top:56px}.tj-box:before{border-radius:0}.tj-grid{grid-template-columns:1fr;gap:22px}.tj-plan{padding:24px 20px 20px}}';

  var ov, lastFocus, mode = '', chosen = 'preferred';
  function checkoutUrl(activate) { var web = ov.querySelector('#hy-web').checked; try { localStorage.setItem('twa-hy-web-interest', web ? '1' : '0'); } catch (e) {} return 'membership-checkout.html?plan=' + chosen + (mode ? '&mode=' + mode : '') + '&hy=' + (activate ? '1' : '0') + (web ? '&hyweb=1' : ''); }
  function slide(n) {
    var p1 = ov.querySelector('#tj-p1'), p2 = ov.querySelector('#tj-p2'), show = n === 2 ? p2 : p1, hide = n === 2 ? p1 : p2;
    ov.querySelector('.tj-box').classList.toggle('step2', n === 2);
    if (n === 2) { p1.setAttribute('inert', ''); p2.removeAttribute('inert'); } else { p2.setAttribute('inert', ''); p1.removeAttribute('inert'); }
    ov.querySelector('.tj-box').scrollTop = 0;
    setTimeout(function () { (n === 2 ? ov.querySelector('#hy-yes') : ov.querySelector('.tj-go[data-plan="' + chosen + '"]')).focus({ preventScroll: true }); }, 380);
  }
  function build() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    ov = document.createElement('div'); ov.className = 'tj-ov'; ov.hidden = true;
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'tj-title');
    ov.innerHTML = '<div class="tj-box"><button class="tj-x" type="button" aria-label="Close">×</button><div class="tj-clip"><div class="tj-track"><section class="tj-pane" id="tj-p1">' +
      '<div class="tj-head"><div class="tj-eyebrow">Join the TWA</div><h2 id="tj-title">Choose your <em>membership.</em></h2><p>Every membership includes voting privileges, member-only resources and Industry Partner member benefits.</p></div>' +
      (before ? '<p class="tj-alert"><b>Prices go up March 1, 2027.</b> Preferred moves from $150 to $200 a year. Join now at $150.</p>' : '') +
      '<div class="tj-grid">' + PLANS.map(function (p) {
        return '<div class="tj-plan' + (p.badge ? ' feat' : '') + '">' + (p.badge ? '<span class="tj-badge">' + esc(p.badge) + '</span>' : '') +
          '<div class="tj-name">' + esc(p.name) + '</div><div class="tj-price"><b>' + money(p.price) + '</b><small>' + esc(p.per) + '</small></div>' +
          '<div class="tj-note">' + esc(p.note) + '</div><ul class="tj-perks">' + p.perks.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
          '<a class="tj-go" data-plan="' + p.key + '" href="membership-checkout.html?plan=' + p.key + '">Choose ' + esc(p.name) + ' <span aria-hidden="true">→</span></a></div>';
      }).join('') + '</div>' +
      '<p class="tj-foot">Already a member? <a href="member-login.html">Sign in</a></p></section>' +
      '<section class="tj-pane tj-hy" id="tj-p2" aria-labelledby="hy-title" inert>' +
        '<button class="tj-back" type="button">← Change membership</button>' +
        '<div class="hy-wrap"><div class="hy-left"><div class="hy-lockup"><img class="hy-logo" src="assets/herdyard-logo.png" alt="Herd Yard"><span class="hy-plus" aria-hidden="true">+</span><img class="hy-twa" src="assets/twa-texas-logo.png" alt="Texas Wagyu Association"></div>' +
          '<div class="hy-kicker">Exclusive TWA offer</div>' +
          '<h2 id="hy-title">Your ranch deserves a <em>bigger market.</em></h2>' +
          '<p class="hy-lead">Sell your cattle, beef and genetics with Herd Yard. When you list registered cattle, beef or genetics on Herd Yard, they\'re automatically listed here on the TWA site as well.</p>' +
          '<div class="hy-deal"><div class="hy-free-big">3 months free</div><div class="hy-then"><s>$99/mo</s> <b>$79/mo</b> thereafter.</div><div class="hy-save">Save $477 in your first year.</div></div>' +
          '<a class="hy-yes" id="hy-yes" href="#">Activate My Membership <span aria-hidden="true">→</span></a>' +
          '<p class="hy-guar"><span aria-hidden="true">✓</span> 100% first-year money-back guarantee. Terms apply.</p>' +
          '<a class="hy-no" id="hy-no" href="#">No thanks, continue to checkout</a></div>' +
        '<div class="hy-web"><div class="hy-devices" aria-hidden="true"><div class="hy-laptop"><div class="hy-screen"><img src="assets/herdyard-site-example.webp" alt="" loading="lazy"></div><div class="hy-base"></div></div>' +
          '<div class="hy-phone"><img src="assets/herdyard-site-example-phone.webp" alt="" loading="lazy"></div></div>' +
          '<span class="hy-example">Example ranch website</span>' +
          '<h3>Need a website for your ranch?</h3><p>Unlock exclusive member pricing on a custom website with your Herd Yard store built in.</p>' +
          '<label class="hy-check"><input type="checkbox" id="hy-web"> <span>I\'m interested in learning more.</span></label></div></div>' +
      '</section></div></div></div>';
    document.body.appendChild(ov);
    ov.querySelector('.tj-x').addEventListener('click', close);
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    ov.querySelectorAll('.tj-go').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault(); chosen = a.getAttribute('data-plan'); slide(2);
      });
    });
    ov.querySelector('.tj-back').addEventListener('click', function () { slide(1); });
    ov.querySelector('#hy-yes').addEventListener('click', function (e) { e.preventDefault(); location.href = checkoutUrl(true); });
    ov.querySelector('#hy-no').addEventListener('click', function (e) { e.preventDefault(); location.href = checkoutUrl(false); });
    document.addEventListener('keydown', function (e) {
      if (ov.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') { var f = [].filter.call(ov.querySelectorAll('button,a'), function (el) { return !el.closest('[inert]'); }), first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } }
    });
  }
  function open(m) {
    if (!ov) build();
    mode = /^(join|return|renew)$/.test(m || '') ? m : '';
    var w = ov.querySelector('#hy-web'); if (w) w.checked = false;
    slide(1); lastFocus = document.activeElement; ov.hidden = false; document.body.classList.add('tj-open');
    requestAnimationFrame(function () { ov.classList.add('on'); }); ov.querySelector('.tj-x').focus();
  }
  function close() {
    ov.classList.remove('on'); document.body.classList.remove('tj-open');
    setTimeout(function () { ov.hidden = true; }, 180); if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-join]');
    if (!t || e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
    e.preventDefault(); open(t.getAttribute('data-join'));
  });
  window.TWAJoin = { open: open };
})();
