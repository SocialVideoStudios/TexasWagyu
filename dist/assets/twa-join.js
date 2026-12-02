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
    'body.tj-open{overflow:hidden}' +
    '@media(max-width:820px){.tj-ov{padding:0;align-items:stretch}.tj-box{max-height:none;height:100%;border-radius:0;padding-top:56px}.tj-box:before{border-radius:0}.tj-grid{grid-template-columns:1fr;gap:22px}.tj-plan{padding:24px 20px 20px}}';

  var ov, lastFocus, mode = '';
  function build() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    ov = document.createElement('div'); ov.className = 'tj-ov'; ov.hidden = true;
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'tj-title');
    ov.innerHTML = '<div class="tj-box"><button class="tj-x" type="button" aria-label="Close">×</button>' +
      '<div class="tj-head"><div class="tj-eyebrow">Join the TWA</div><h2 id="tj-title">Choose your <em>membership.</em></h2><p>Every membership includes voting privileges, member-only resources and Industry Partner member benefits.</p></div>' +
      (before ? '<p class="tj-alert"><b>Prices go up March 1, 2027.</b> Preferred moves from $150 to $200 a year. Join now at $150.</p>' : '') +
      '<div class="tj-grid">' + PLANS.map(function (p) {
        return '<div class="tj-plan' + (p.badge ? ' feat' : '') + '">' + (p.badge ? '<span class="tj-badge">' + esc(p.badge) + '</span>' : '') +
          '<div class="tj-name">' + esc(p.name) + '</div><div class="tj-price"><b>' + money(p.price) + '</b><small>' + esc(p.per) + '</small></div>' +
          '<div class="tj-note">' + esc(p.note) + '</div><ul class="tj-perks">' + p.perks.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
          '<a class="tj-go" data-plan="' + p.key + '" href="membership-checkout.html?plan=' + p.key + '">Choose ' + esc(p.name) + ' <span aria-hidden="true">→</span></a></div>';
      }).join('') + '</div>' +
      '<p class="tj-foot">Already a member? <a href="member-login.html">Sign in</a></p></div>';
    document.body.appendChild(ov);
    ov.querySelector('.tj-x').addEventListener('click', close);
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    ov.querySelectorAll('.tj-go').forEach(function (a) {
      a.addEventListener('click', function () { a.href = 'membership-checkout.html?plan=' + a.getAttribute('data-plan') + (mode ? '&mode=' + mode : ''); });
    });
    document.addEventListener('keydown', function (e) {
      if (ov.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') { var f = ov.querySelectorAll('button,a'), first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } }
    });
  }
  function open(m) {
    if (!ov) build();
    mode = /^(join|return|renew)$/.test(m || '') ? m : '';
    lastFocus = document.activeElement; ov.hidden = false; document.body.classList.add('tj-open');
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
