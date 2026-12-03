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
    '.tj-back{align-self:flex-start;border:0;background:none;color:#257b5a;font:700 14px "DM Sans",Arial,sans-serif;cursor:pointer;padding:0;margin:-6px 0 8px}.tj-back:hover{text-decoration:underline}' +
    '.tj-hy{display:flex;flex-direction:column}.tj-box{transition:transform .2s ease,background-color .45s ease}.tj-box.step2{background:radial-gradient(circle at 100% 0,#d7ece0 0,rgba(215,236,224,0) 50%),linear-gradient(180deg,#f1f8f4,#e6f2eb)}.tj-box.step2 .tj-x{background:#fff}' +
    '.hy-panel{flex:1;display:flex;flex-direction:column;gap:14px;padding:6px 0 0;font-family:"Poppins","DM Sans",Arial,sans-serif}' +
    '.hy-top{display:flex;align-items:center;gap:16px;flex-wrap:wrap}.hy-lockup{display:flex;align-items:center;gap:12px}.hy-logo{display:block;width:104px;height:auto}.hy-plus{color:#8fa39a;font:300 26px/1 "Poppins",Arial,sans-serif}.hy-twa{display:block;width:48px;height:48px;object-fit:contain;padding:4px;border-radius:12px;background:#fff;box-shadow:0 0 0 1px #d9e6df,0 4px 10px rgba(9,34,90,.1)}' +
    '.hy-kicker{padding:7px 14px;border-radius:999px;background:#2e2e2e;color:#fff;font-size:11px;font-weight:800;letter-spacing:.18em;text-transform:uppercase}' +
    '.hy-main{flex:1;display:grid;grid-template-columns:minmax(0,1fr) minmax(300px,1fr);gap:clamp(20px,3vw,36px);align-items:center}' +
    '.tj-hy h2{margin:0 0 6px;color:#2e2e2e;font:800 clamp(28px,3.2vw,40px)/1.04 "Poppins","DM Sans",Arial,sans-serif;letter-spacing:-.03em}.tj-hy h2 em{font-style:normal;color:#257b5a}' +
    '.hy-lead{margin:0 0 14px;color:#40505a;font-size:15px;line-height:1.5}' +
    '.hy-deal{display:flex;align-items:center;gap:14px;padding:18px 20px;border-radius:16px;background:linear-gradient(135deg,#257b5a,#1c6248);color:#fff;box-shadow:0 14px 30px rgba(37,123,90,.3)}' +
    '.hy-deal-copy{flex:1;min-width:0}.hy-free-big{font:800 clamp(26px,2.8vw,34px)/1 "Poppins",Arial,sans-serif;letter-spacing:-.01em;text-transform:uppercase}' +
    '.hy-then{margin-top:6px;font-size:15px;color:#fff}.hy-then s{color:rgba(255,255,255,.88);font-weight:600;text-decoration-color:#ffc9bd;text-decoration-thickness:2.5px}.hy-then b{color:#fff;font-size:22px;font-weight:800}' +
    '.hy-save{display:inline-block;margin-top:10px;padding:5px 11px;border-radius:999px;background:#fff;color:#1c6248;font-size:11px;font-weight:800;letter-spacing:.1em;text-transform:uppercase}' +
    '.hy-seal-wrap{flex:none;text-align:center}.hy-seal-wrap small{display:block;margin-top:5px;color:rgba(255,255,255,.75);font-size:10px}' +
    '.hy-seal{display:grid;place-items:center;width:88px;height:88px;border-radius:50%;background:#fff;color:#2e2e2e;text-align:center;box-shadow:inset 0 0 0 4px #fff,inset 0 0 0 6px #257b5a}.hy-seal b{display:block;color:#257b5a;font-size:21px;font-weight:900;line-height:1}.hy-seal span{display:block;margin-top:2px;font-size:8px;font-weight:800;letter-spacing:.06em;line-height:1.25;text-transform:uppercase}' +
    '.hy-yes{display:flex;align-items:center;justify-content:center;gap:10px;min-height:54px;margin-top:14px;border-radius:999px;background:#2e2e2e;color:#fff!important;font-size:16px;font-weight:800;text-decoration:none;box-shadow:0 12px 26px rgba(0,0,0,.22);transition:background .18s ease,transform .18s ease}.hy-yes:hover{background:#111;transform:translateY(-2px)}.hy-yes:focus-visible{outline:3px solid #257b5a;outline-offset:3px}' +
    '.hy-no{display:block;width:max-content;margin:10px auto 0;color:#5b6a72!important;font-size:13px;text-decoration:underline}.hy-no:hover{color:#2e2e2e!important}' +
    '.hy-tree{position:relative;display:flex;flex-direction:column;align-items:center;padding-top:6px}' +
    '.hy-node{position:relative;border-radius:14px;background:#fff;box-shadow:0 12px 28px rgba(28,98,72,.14)}.hy-chip{position:absolute;top:-11px;left:12px;padding:4px 10px;border-radius:999px;background:#257b5a;color:#fff;font-size:9.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;white-space:nowrap}' +
    '.hy-root{width:78%;padding:16px 12px 12px;border:2px solid #257b5a}.hy-lcard{display:flex;gap:12px;align-items:center}.hy-lcard>img{width:86px;height:64px;object-fit:cover;border-radius:10px;flex:none}.hy-lsrc{display:flex;align-items:center;gap:5px;color:#257b5a;font-size:9.5px;font-weight:800;letter-spacing:.1em;text-transform:uppercase}.hy-lsrc img{width:10px;height:auto}.hy-lcard b{display:block;margin-top:2px;color:#2e2e2e;font-size:14px;line-height:1.2}.hy-lcard i{color:#257b5a;font-style:normal;font-weight:800;font-size:14px}' +
    '.hy-lines{display:block;width:100%;height:56px;overflow:visible}.hy-lines .hy-path{fill:none;stroke:#257b5a;stroke-width:2.5;stroke-linecap:round;stroke-dasharray:6 6;vector-effect:non-scaling-stroke;animation:hyflow 1.2s linear infinite}.hy-lines circle{fill:#257b5a}' +
    '@keyframes hyflow{to{stroke-dashoffset:-24}}@media(prefers-reduced-motion:reduce){.hy-lines .hy-path{animation:none}}' +
    '.hy-kids{display:grid;grid-template-columns:1fr 1fr;gap:14px;width:100%}.hy-kid{padding:16px 10px 10px}.hy-kid.twa{border:2px solid #09225a}.hy-kid.twa .hy-chip{background:#09225a}.hy-kid.site{border:2px solid #2e2e2e}.hy-kid.site .hy-chip{background:#2e2e2e}' +
    '.hy-kidhead{display:flex;align-items:center;gap:6px;margin-bottom:8px;color:#2e2e2e;font-size:11px;font-weight:800}.hy-kidhead img{width:20px;height:20px;object-fit:contain}.hy-kid.twa .hy-kidhead{color:#09225a}' +
    '.hy-globe{width:18px;height:18px;border-radius:50%;border:2px solid #2e2e2e;background:radial-gradient(circle,transparent 45%,transparent 46%),linear-gradient(#2e2e2e,#2e2e2e) center/2px 100% no-repeat,linear-gradient(#2e2e2e,#2e2e2e) center/100% 2px no-repeat;box-sizing:border-box}' +
    '.hy-mini{display:flex;gap:8px;align-items:center;padding:6px;border-radius:9px;background:#f4f6f5}.hy-mini img{width:44px;height:36px;object-fit:cover;border-radius:6px;flex:none}.hy-mini b{display:block;color:#2e2e2e;font-size:10.5px;line-height:1.2}.hy-mini i{color:#257b5a;font-style:normal;font-weight:800;font-size:11px}.hy-kid.twa .hy-mini i{color:#09225a}' +
    '.hy-flow-tag{position:absolute;right:0;bottom:-30px;padding:5px 11px;border-radius:999px;background:#fff;color:#2e2e2e;font-size:9.5px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;box-shadow:0 4px 10px rgba(0,0,0,.1)}' +
    '.hy-web{display:grid;grid-template-columns:130px minmax(0,1fr);gap:18px;align-items:center;padding:12px 18px;border-radius:14px;background:#fff;border:1px solid #d9e6df}' +
    '.hy-devices{position:relative;padding-right:22px}.hy-screen{padding:4px 4px 5px;border-radius:6px 6px 0 0;background:#1d1f21}.hy-screen img{display:block;width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:2px}.hy-base{height:6px;margin:0 -6%;border-radius:0 0 6px 6px;background:linear-gradient(#d7dade,#a9aeb4)}' +
    '.hy-phone{position:absolute;right:0;bottom:-6px;width:30%;padding:2px;border-radius:7px;background:#1d1f21;box-shadow:0 6px 12px rgba(0,0,0,.25)}.hy-phone img{display:block;width:100%;aspect-ratio:390/800;object-fit:cover;object-position:top;border-radius:5px}' +
    '.hy-web h3{margin:0 0 2px;color:#2e2e2e;font:800 15px/1.25 "Poppins",Arial,sans-serif}.hy-web p{margin:0;color:#5b6a72;font-size:12.5px;line-height:1.45}' +
    '.hy-check{display:inline-flex;align-items:center;gap:8px;margin-top:8px;cursor:pointer;color:#2e2e2e;font-size:13px;font-weight:700}.hy-check:hover span{color:#257b5a}.hy-check input{width:18px;height:18px;accent-color:#257b5a;flex:none}' +
    '@media(max-width:820px){.tj-track{align-items:flex-start}.tj-box.step2 #tj-p1,.tj-box:not(.step2) #tj-p2{height:0;overflow:hidden}.hy-panel{flex:none;padding:4px 0 0;gap:14px}.hy-main{grid-template-columns:1fr}.hy-flow{height:290px}.hy-free-big{font-size:24px}.hy-then b{font-size:19px}.hy-save{font-size:10px;letter-spacing:.06em}.hy-web{grid-template-columns:96px minmax(0,1fr)}.hy-seal{width:74px;height:74px}.hy-seal b{font-size:17px}.hy-seal span{font-size:7px}.hy-deal{padding:16px}.hy-logo{width:90px}.hy-twa{width:42px;height:42px}.hy-root{width:92%}.hy-kids{gap:10px}.hy-chip{font-size:8.5px;left:8px}.hy-mini img{width:36px;height:30px}.hy-flow-tag{display:none}}' +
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
        '<div class="hy-panel"><div class="hy-top"><div class="hy-lockup"><img class="hy-logo" src="assets/herdyard-logo.png" alt="Herd Yard"><span class="hy-plus" aria-hidden="true">+</span><img class="hy-twa" src="assets/twa-texas-logo.png" alt="Texas Wagyu Association"></div><div class="hy-kicker">Exclusive TWA offer</div></div>' +
          '<div class="hy-main"><div class="hy-left">' +
            '<h2 id="hy-title">Your ranch deserves a <em>bigger market.</em></h2>' +
            '<p class="hy-lead">Sell on Herd Yard and reach TWA members too. Your registered Herd Yard listings post here automatically.</p>' +
            '<div class="hy-deal"><div class="hy-deal-copy"><div class="hy-free-big">3 months free</div><div class="hy-then"><s>$99/mo</s> <b>$79/mo</b> thereafter.</div><div class="hy-save">Save $477 in your first year.</div></div>' +
              '<div class="hy-seal-wrap"><div class="hy-seal" role="img" aria-label="100% first-year money-back guarantee"><div><b>100%</b><span>First-year<br>money-back<br>guarantee</span></div></div><small>Terms apply.</small></div></div>' +
            '<a class="hy-yes" id="hy-yes" href="#">Activate My Membership <span aria-hidden="true">→</span></a>' +
            '<a class="hy-no" id="hy-no" href="#">No thanks, continue to checkout</a>' +
          '</div>' +
          '<div class="hy-tree" role="img" aria-label="Post a listing on Herd Yard once and it posts on the TWA site and on your own website">' +
            '<div class="hy-node hy-root"><span class="hy-chip">Post on Herd Yard</span><div class="hy-lcard"><img src="assets/classifieds/cattle-02.webp" alt=""><div><div class="hy-lsrc"><img src="assets/herdyard-pin.png" alt="">Herd Yard listing</div><b>Registered fullblood heifer pair</b><i>$9,500</i></div></div></div>' +
            '<svg class="hy-lines" viewBox="0 0 400 70" preserveAspectRatio="none" aria-hidden="true"><path class="hy-path" d="M200 0 V24 Q200 34 190 34 H110 Q100 34 100 44 V70"/><path class="hy-path" d="M200 24 Q200 34 210 34 H290 Q300 34 300 44 V70"/><circle cx="200" cy="2" r="4"/></svg>' +
            '<div class="hy-kids">' +
              '<div class="hy-node hy-kid twa"><span class="hy-chip">Posts on TWA</span><div class="hy-kidhead"><img src="assets/twa-texas-logo.png" alt=""><span>TWA Classifieds</span></div><div class="hy-mini"><img src="assets/classifieds/cattle-02.webp" alt=""><span><b>Fullblood heifer pair</b><i>$9,500</i></span></div></div>' +
              '<div class="hy-node hy-kid site"><span class="hy-chip">Posts on your website</span><div class="hy-kidhead"><span class="hy-globe" aria-hidden="true"></span><span>yourranch.com</span></div><div class="hy-mini"><img src="assets/classifieds/cattle-02.webp" alt=""><span><b>Fullblood heifer pair</b><i>$9,500</i></span></div></div>' +
            '</div><span class="hy-flow-tag">List once · seen everywhere</span>' +
          '</div></div>' +
          '<div class="hy-web"><div class="hy-devices" aria-hidden="true"><div class="hy-screen"><img src="assets/herdyard-site-example.webp" alt="" loading="lazy"></div><div class="hy-base"></div><div class="hy-phone"><img src="assets/herdyard-site-example-phone.webp" alt="" loading="lazy"></div></div>' +
            '<div><h3>Get a Herd Yard Site with your store built in.</h3><p>Unlock exclusive member pricing on a custom website with your Herd Yard store built in.</p>' +
            '<label class="hy-check"><input type="checkbox" id="hy-web"> <span>I\'m interested in learning more.</span></label></div></div>' +
        '</div>' +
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
