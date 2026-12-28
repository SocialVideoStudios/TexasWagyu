/* "Join the TWA" pop-up: pick a membership, then continue to checkout.
   Any link or button with data-join opens it. Plan prices must match PLANS in twa-benefits.js. */
(function () {
  if (window.__twaJoin) return; window.__twaJoin = true;
  var PRICE_CHANGE = new Date('2000-01-01T00:00:00-06:00'); // no price change scheduled
  var before = new Date() < PRICE_CHANGE;
  var BASE = ['Voting privileges', 'Member-only resources', 'Member benefits from TWA Industry Partners'];
  var PLANS = [ // fallback until /api/pricing answers
    { key: 'preferred', name: 'Preferred', price: 200, per: '/ year', note: '', perks: BASE },
    { key: 'lifetime', name: 'Lifetime', price: 1500, per: 'one time',
      note: 'Pay once, member for life', perks: BASE }
  ];
  // Memberships run on TWA's fiscal year: through June 30, renewing July 1.
  function fyEnd(){var p=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',year:'numeric',month:'numeric'}).formatToParts(new Date()),y=+p.find(function(x){return x.type==='year'}).value,m=+p.find(function(x){return x.type==='month'}).value;return new Date((m>=7?y+1:y)+'-06-30T12:00:00-06:00').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'America/Chicago'})}
  function money(n) { return '$' + Number(n).toLocaleString('en-US'); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var css = '.aw-sec{margin:4px 0 14px;padding:16px;border:1px solid #d9d4c8;border-radius:12px;background:#fbfaf6}.aw-sec h4{margin:0 0 2px;color:#09225a;font:700 17px "DM Sans",Arial,sans-serif;display:flex;align-items:center;gap:10px}.aw-sec h4 img{height:30px;width:auto}.aw-sub{margin:0 0 12px;color:#5b6a72;font-size:13px;line-height:1.45}.aw-h{margin:14px 0 6px;color:#09225a;font:800 11px "DM Sans",Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase}.aw-sec .co-f{margin-bottom:9px}.aw-help{margin:-2px 0 8px;color:#5b6a72;font-size:12px;line-height:1.45}.aw-help b{color:#af102c}.aw-ck{display:flex;gap:9px;align-items:flex-start;margin:7px 0;color:#1d2a35;font-size:13px;line-height:1.45;cursor:pointer}.aw-ck input{margin-top:3px;width:16px;height:16px;flex:none;accent-color:#09225a}.aw-ck.bad{color:#af102c}.aw-fine{margin:12px 0 0;padding:10px 12px;border-radius:8px;background:#eef1f6;color:#3d4d58;font-size:12px;line-height:1.5}.aw-sec .co-in.aw-up{text-transform:uppercase;letter-spacing:.12em;font-weight:700}' +
    '.tj-ov{position:fixed;inset:0;z-index:10050;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(5,16,40,.74);backdrop-filter:blur(4px);opacity:0;transition:opacity .18s ease}.tj-ov.on{opacity:1}.tj-ov[hidden]{display:none}' +
    '.tj-box{position:relative;width:min(1040px,100%);max-height:calc(100vh - 40px);overflow:auto;padding:40px clamp(20px,4vw,44px) 30px;border-radius:20px;background:#fffdf8;box-shadow:0 30px 80px rgba(0,0,0,.45);font-family:"DM Sans",Arial,sans-serif;color:#263746;transform:translateY(12px);transition:transform .2s ease}.tj-ov.on .tj-box{transform:none}' +
    '.tj-box:before{content:"";position:absolute;left:0;right:0;top:0;height:6px;border-radius:20px 20px 0 0;background:linear-gradient(90deg,#af102c 0 50%,#c4a66d 50%)}' +
    '.tj-x{position:absolute;top:16px;right:16px;width:40px;height:40px;border:0;border-radius:50%;background:#f1eee6;color:#09225a;font-size:24px;line-height:1;cursor:pointer}.tj-x:hover{background:#e6e1d5}' +
    '.tj-head{text-align:center;margin:0 auto 28px;max-width:620px}.tj-eyebrow{color:#af102c;font-size:11px;font-weight:800;letter-spacing:.22em;text-transform:uppercase}.tj-head h2{margin:10px 0 8px;color:#09225a;font:normal clamp(32px,4vw,46px)/1.05 "DM Serif Display",Georgia,serif;letter-spacing:-.02em}.tj-head h2 em{color:#af102c}.tj-head p{margin:0;color:#68747a;font-size:15px}' +
    '.tj-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;align-items:stretch}' +
    '.tj-plan{position:relative;display:flex;flex-direction:column;padding:28px 24px 24px;border:1px solid #e4ddcf;border-radius:16px;background:#fff;transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease}.tj-plan:hover{transform:translateY(-4px);box-shadow:0 18px 40px rgba(16,43,96,.12);border-color:#c4a66d}' +
    '.tj-plan.feat{border:2px solid #09225a;background:linear-gradient(180deg,#f7f3ea,#fff 40%)}' +
    '.tj-badge{position:absolute;top:-13px;left:50%;transform:translateX(-50%);padding:6px 14px;border-radius:999px;background:#af102c;color:#fff;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;white-space:nowrap;box-shadow:0 6px 16px rgba(175,16,44,.35)}' +
    '.tj-name{color:#09225a;font:normal 26px/1.1 "DM Serif Display",Georgia,serif}.tj-price{margin:12px 0 4px;color:#09225a}.tj-price b{font:normal 44px/1 "DM Serif Display",Georgia,serif}.tj-price small{margin-left:6px;color:#68747a;font-size:14px}' +
    '.tj-note{min-height:20px;color:#a8884e;font-size:13px;font-weight:700}' +
    '.tj-perks{list-style:none;margin:18px 0 22px;padding:16px 0 0;border-top:1px solid #eee8dc;display:grid;gap:10px;flex:1}.tj-perks li{position:relative;padding-left:28px;color:#3d4d58;font-size:14px;line-height:1.4}.tj-perks li:before{content:"✓";position:absolute;left:0;top:-1px;width:19px;height:19px;border-radius:50%;background:#e9f1e8;color:#2f6b3a;font-size:12px;font-weight:900;display:grid;place-items:center}' +
    '.tj-go{display:flex;align-items:center;justify-content:center;gap:10px;min-height:52px;border-radius:999px;background:#09225a;color:#fff!important;font-size:13px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;text-decoration:none;transition:background .18s ease}.tj-go:hover{background:#12347f}.tj-plan.feat .tj-go{background:#af102c;box-shadow:0 10px 24px rgba(175,16,44,.35)}.tj-plan.feat .tj-go:hover{background:#c41434}' +
    '.tj-grid .tj-go{padding:10px 18px;text-align:center;line-height:1.35}.tj-grid .tj-perks{align-content:start}' +
    '.tj-foot{margin-top:22px;text-align:center;color:#68747a;font-size:14px}.tj-foot a{color:#09225a;font-weight:700}.tj-alert{margin:0 auto 22px;max-width:640px;padding:10px 16px;border-radius:10px;background:#fff6df;border:1px solid #ead6a1;color:#554a34;font-size:14px;text-align:center}' +
    '.tj-hy{display:flex;flex-direction:column}.tj-hy .hy-wrap{flex:1}'+'.tj-clip{overflow:hidden;margin:0 0 -24px;padding:16px 0 24px}.tj-track{display:flex;align-items:stretch;width:300%;transition:transform .45s cubic-bezier(.65,0,.25,1)}.tj-pane{width:33.3333%;flex:none;padding:0 2px}.tj-box.step2 .tj-track{transform:translateX(-33.3333%)}.tj-box.step3 .tj-track{transform:translateX(-66.6667%)}.tj-box.step2:before{background:linear-gradient(90deg,#257b5a 0 70%,#2e2e2e 70%)}' +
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
    '.cx-panel{flex:1;display:flex;flex-direction:column;gap:16px;padding:6px 0 0}.cx-top{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.cx-top img{width:54px;height:54px;border-radius:12px;background:#fff;padding:5px;box-shadow:0 4px 12px rgba(9,34,90,.12)}.cx-kick{padding:7px 14px;border-radius:999px;background:#b0167a;color:#fff!important;font:800 11px/1 "DM Sans",Arial,sans-serif;letter-spacing:.18em;text-transform:uppercase}' +
    '.cx-main{flex:1;display:grid;grid-template-columns:minmax(0,1.05fr) minmax(280px,1fr);gap:clamp(20px,3vw,36px);align-items:center}' +
    '.tj-hy .cx-main h2{margin:0 0 10px;color:#09225a;font:400 clamp(30px,3.6vw,46px)/1.05 "DM Serif Display",Georgia,serif}.tj-hy .cx-main h2 em{font-style:normal;color:#b0167a}.cx-lead{margin:0 0 16px;color:#40505a;font-size:15px;line-height:1.55}' +
    '.cx-deal{padding:18px 20px;border-radius:16px;background:linear-gradient(135deg,#2a1426,#5a1747 60%,#b0167a);color:#fff;box-shadow:0 14px 30px rgba(90,23,71,.25)}.cx-deal b{display:block;font:400 28px/1.1 "DM Serif Display",Georgia,serif}.cx-deal .cx-when{margin-top:6px;font-size:14px;color:rgba(255,255,255,.9)}.cx-deal .cx-pill{display:inline-block;margin-top:12px;padding:6px 12px;border-radius:999px;background:#fff;color:#5a1747;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}' +
    '.cx-yes{display:flex;align-items:center;justify-content:center;gap:10px;min-height:54px;margin-top:16px;border-radius:999px;background:#b0167a;color:#fff!important;font-size:16px;font-weight:800;text-decoration:none;box-shadow:0 10px 22px rgba(176,22,122,.28);transition:transform .15s,background .15s}.cx-yes:hover{background:#8f1163;transform:translateY(-1px)}' +
    '.cx-card{border-radius:18px;overflow:hidden;background:#fff;box-shadow:0 16px 36px rgba(9,34,90,.16)}.cx-photo{position:relative;height:190px;background:#2a1426 url(assets/wagyuconx-2027.webp) left center/cover}.cx-photo span{position:absolute;left:14px;bottom:12px;padding:6px 11px;border-radius:8px;background:rgba(9,23,43,.8);color:#fff;font-size:12px;font-weight:700}' +
    '.cx-list{margin:0;padding:16px 18px 18px;list-style:none;display:grid;gap:10px}.cx-list li{display:flex;gap:10px;align-items:flex-start;color:#263746;font-size:13.5px;line-height:1.4}.cx-list li i{flex:none;display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#f7e6f1;color:#b0167a;font-style:normal;font-size:12px;font-weight:800}.cx-list b{color:#09225a}' +
    '.cx-by{margin:0;padding:0 18px 16px;color:#68747a;font-size:12px}@media(max-width:820px){.cx-main{grid-template-columns:1fr}.cx-photo{height:150px}}' +
    '.cx-opts{display:none}.cx-panel.opts .cx-main{display:none}.cx-panel.opts .cx-opts{display:block}.cx-opts h2{margin:0 0 4px;color:#09225a;font:400 clamp(26px,3vw,36px)/1.1 "DM Serif Display",Georgia,serif}.cx-opts>p{margin:0 0 14px;color:#40505a;font-size:14px}' +
    '.cx-grp{margin:14px 0 6px;color:#5a1747;font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase}.cx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}' +
    '.cx-opt{position:relative;display:flex;gap:10px;align-items:flex-start;padding:12px 14px;border:1.5px solid #e6d7e0;border-radius:12px;background:#fff;cursor:pointer;transition:border-color .15s,box-shadow .15s}.cx-opt:hover{border-color:#c98bb3}.cx-opt input{margin-top:3px;accent-color:#b0167a}.cx-opt:has(input:checked){border-color:#b0167a;box-shadow:0 0 0 3px rgba(176,22,122,.12)}' +
    '.cx-opt b{display:block;color:#09225a;font-size:14px}.cx-opt small{display:block;margin-top:2px;color:#68747a;font-size:12px;line-height:1.35}.cx-opt em{margin-left:auto;flex:none;color:#5a1747;font-style:normal;font-weight:800;font-size:14px}' +
    '.cx-bar{position:sticky;bottom:0;display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-top:16px;padding:12px 0 4px;background:linear-gradient(rgba(255,253,248,0),#fbf6f1 30%)}.cx-bar .cx-tot{color:#09225a;font-size:14px}.cx-bar .cx-tot b{font-size:20px}.cx-bar .cx-yes{margin:0 0 0 auto;min-width:260px;padding:0 26px}.cx-bar .hy-no{margin:0}' +
    /* ConX options: tall narrow cards, 5 across, all on one screen */
    '.cx-panel.opts .cx-top{display:none}.cx-panel.opts{padding-top:0}.cx-opts h2{font-size:clamp(24px,2.4vw,30px)!important;margin:0 0 2px!important}.cx-opts>p{margin:0 0 6px!important;font-size:13px!important}' +
    '.cx-opts .cx-grp{margin:12px 0 7px}.cx-opts .cx-grid{grid-template-columns:repeat(5,minmax(0,1fr));gap:9px}' +
    '.cx-opts .cx-opt{flex-direction:column;align-items:stretch;gap:0;min-height:118px;padding:28px 12px 11px;border-radius:12px}.cx-opts .cx-opt input{position:absolute;top:10px;right:10px;margin:0;width:16px;height:16px}' +
    '.cx-o-t b{font-size:13px!important;line-height:1.25}.cx-o-t em{display:block;margin:5px 0 4px!important;font-size:16px!important}.cx-o-t small{font-size:11.5px!important;line-height:1.35!important;display:-webkit-box!important;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}' +
    '.cx-opts .cx-bar{position:static;margin-top:12px;padding:10px 0 0;background:none}.cx-opts .cx-bar .cx-yes{min-height:48px}' +
    '@media(min-width:821px) and (max-height:860px){.tj-box.step2{padding-top:28px;padding-bottom:20px}.cx-opts>p{display:none}.cx-opts .cx-grp{margin:9px 0 6px}.cx-opts .cx-opt{min-height:0;padding:24px 11px 9px}.cx-o-t em{margin:3px 0 2px!important}.cx-o-t small{-webkit-line-clamp:2}.cx-opts .cx-bar{margin-top:8px}}' +
    '@media(max-width:900px){.cx-opts .cx-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:560px){.cx-opts .cx-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}' +
    '.tj-box .co-done{justify-content:flex-start;padding:34px 24px 26px}.co-done .co-check{width:64px;height:64px;font-size:30px}.co-done h3{margin:14px 0 6px}.co-done #co-done-msg{margin:0 0 22px}' +
    '.dn-steps{width:100%;max-width:560px;text-align:left}.dn-h{margin:0 0 10px;color:#7a858b;font-size:11px;font-weight:800;letter-spacing:.16em;text-transform:uppercase}' +
    '.dn-step{display:flex;gap:14px;align-items:flex-start;margin:0 0 10px;padding:14px 16px;border:1px solid #e6e2da;border-radius:14px;background:#fff}.dn-step[hidden]{display:none}' +
    '.dn-step .dn-ic{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:#eef2f8;color:#09225a;font-size:17px}.dn-step .dn-logo{width:56px;border-radius:10px;background:#fff;border:1px solid #eee}.dn-logo img{width:46px;height:auto}' +
    '.dn-step b{display:block;margin:1px 0 3px;color:#09225a;font-size:15px}.dn-step div>span{display:block;color:#5b6670;font-size:13.5px;line-height:1.45}' +
    '.dn-cx{border-color:#ecd3e3;background:#fdf7fb}.dn-cx .dn-ic{background:#b0167a;color:#fff}.dn-cx b{color:#5a1747}.dn-cx a{display:inline-block;margin-top:8px;color:#b0167a;font-size:13px;font-weight:800;text-decoration:none}' +
    '.dn-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.dn-chips i{padding:4px 10px;border-radius:999px;background:#f3dcea;color:#5a1747;font-size:12px;font-style:normal;font-weight:700}' +
    '.dn-pw{border:1.5px dashed #c8d1e0;background:#f8fafd}.dn-pw .dn-ic{background:#09225a;color:#fff;font-size:15px}' +
    '.co-done .co-done-btn{margin-top:10px!important;min-height:52px;padding:0 26px!important;font-size:12px!important}.co-done p.co-prev{margin-top:14px;padding:6px 12px;border-radius:999px;background:#f3efe7;font-size:12px}' +
    '@media(max-width:560px){.dn-step{padding:12px}.co-done .co-done-btn{width:100%;justify-content:center}}' +
    '.hy-check{display:inline-flex;align-items:center;gap:8px;margin-top:8px;cursor:pointer;color:#2e2e2e;font-size:13px;font-weight:700}.hy-check:hover span{color:#257b5a}.hy-check input{width:18px;height:18px;accent-color:#257b5a;flex:none}' +
    '.tj-box.step2{background:radial-gradient(circle at 100% 0,#f6e3ef 0,rgba(246,227,239,0) 50%),linear-gradient(180deg,#fffdf8,#f7f1ea)!important}.tj-box.step2:before{background:linear-gradient(90deg,#b0167a 0 66%,#e8dde3 66%)!important}.tj-hy .tj-back{color:#5a1747!important}' +
    '@media(min-width:821px){.tj-box{height:min(880px,calc(100vh - 40px));max-height:none;display:flex;flex-direction:column;overflow:hidden;padding-bottom:0}.tj-box .tj-clip{flex:1;min-height:0;padding:0;margin-bottom:0}.tj-box .tj-track{height:100%;align-items:stretch}.tj-box .tj-pane{height:100%;overflow-y:auto;padding-top:16px!important;padding-bottom:28px!important}}' +
    '.tj-box .tj-clip{margin-left:calc(-1 * clamp(20px,4vw,44px));margin-right:calc(-1 * clamp(20px,4vw,44px))}.tj-box .tj-pane{box-sizing:border-box;padding:0 clamp(20px,4vw,44px)}' + /* steps (and their shadows) reach the window edge */ /* every step of sign-up is the same size */
    '@media(max-width:820px){.tj-track{align-items:flex-start}.tj-box:not(.step1) #tj-p1,.tj-box:not(.step2) #tj-p2,.tj-box:not(.step3) #tj-p3{height:0;overflow:hidden}.hy-panel{flex:none;padding:4px 0 0;gap:14px}.hy-main{grid-template-columns:1fr}.hy-flow{height:290px}.hy-free-big{font-size:24px}.hy-then b{font-size:19px}.hy-save{font-size:10px;letter-spacing:.06em}.hy-web{grid-template-columns:96px minmax(0,1fr)}.hy-seal{width:74px;height:74px}.hy-seal b{font-size:17px}.hy-seal span{font-size:7px}.hy-deal{padding:16px}.hy-logo{width:90px}.hy-twa{width:42px;height:42px}.hy-root{width:92%}.hy-kids{gap:10px}.hy-chip{font-size:8.5px;left:8px}.hy-mini img{width:36px;height:30px}.hy-flow-tag{display:none}}' +
    '.tj-co{display:flex;flex-direction:column}.co-wrap{flex:1;display:grid;grid-template-columns:minmax(0,.95fr) minmax(0,1.05fr);gap:clamp(18px,3vw,34px);align-items:stretch;font-family:"DM Sans",Arial,sans-serif}' +
    '.co-sum{display:flex;flex-direction:column;padding:22px;border-radius:18px;background:#09225a;color:#fff;box-shadow:0 18px 40px rgba(9,34,90,.25)}' +
    '.co-brand{display:flex;align-items:center;gap:10px;padding-bottom:14px;border-bottom:1px solid rgba(255,255,255,.15)}.co-brand img{width:40px;height:40px;object-fit:contain;padding:3px;border-radius:9px;background:#fff}.co-brand b{display:block;font:400 18px/1.1 "DM Serif Display",Georgia,serif}.co-brand small{color:#e0c27f;font-size:10px;font-weight:800;letter-spacing:.16em;text-transform:uppercase}' +
    '.co-lab{margin:16px 0 8px;color:rgba(255,255,255,.6);font-size:10px;font-weight:800;letter-spacing:.16em;text-transform:uppercase}' +
    '.co-line{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px dashed rgba(255,255,255,.16);font-size:14px}.co-line b{display:block;font-size:15px}.co-line small{display:block;margin-top:2px;color:rgba(255,255,255,.65);font-size:12px;line-height:1.35}.co-line strong{white-space:nowrap;font-size:15px}.co-line .free{color:#8fe0b5}' +
    '.co-offer{position:relative;padding-right:26px}.co-rm{position:absolute;right:-4px;top:8px;width:24px;height:24px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:#fff;font-size:15px;line-height:1;cursor:pointer}.co-rm:hover,.co-rm:focus-visible{background:rgba(255,255,255,.25)}' +
    '.co-hy b{display:flex;align-items:center;gap:6px}.co-hy b img{width:12px;height:auto;filter:brightness(0) invert(1)}' +
    '.co-total{display:flex;justify-content:space-between;align-items:baseline;margin-top:auto;padding-top:16px}.co-total span{color:rgba(255,255,255,.75);font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase}.co-total b{font:400 38px/1 "DM Serif Display",Georgia,serif}' +
    '.co-renew{margin:6px 0 0;color:rgba(255,255,255,.6);font-size:12px;text-align:right}' +
    '.co-pay{display:flex;flex-direction:column;gap:10px;padding:22px;border-radius:18px;background:#fff;border:1px solid #e6dfd1;box-shadow:0 14px 34px rgba(16,43,96,.08)}' +
    '.co-pay h3{margin:0;color:#09225a;font:400 24px/1.1 "DM Serif Display",Georgia,serif}.co-note{margin:0;padding:8px 10px;border-radius:8px;background:#fff6df;border:1px solid #ead6a1;color:#5b4a22;font-size:12px}' +
    '.co-f label{display:block;margin-bottom:4px;color:#3d4d58;font-size:12px;font-weight:700}.co-in{width:100%;box-sizing:border-box;min-height:42px;padding:9px 12px;border:1px solid #d9d4c8;border-radius:8px;background:#fff;color:#1d2a35;font:500 15px "DM Sans",Arial,sans-serif;outline:none;transition:border-color .15s ease,box-shadow .15s ease}.co-in:focus{border-color:#09225a;box-shadow:0 0 0 3px rgba(9,34,90,.14)}.co-in.bad{border-color:#af102c;box-shadow:0 0 0 3px rgba(175,16,44,.12)}' +
    '.co-two{display:grid;grid-template-columns:1fr 1fr;gap:10px}.co-card{border:1px solid #d9d4c8;border-radius:8px;overflow:hidden}.co-card .co-in{border:0;border-radius:0;box-shadow:none}.co-card .co-in:focus{box-shadow:inset 0 0 0 2px #09225a}.co-card-row{display:grid;grid-template-columns:1fr 1fr;border-top:1px solid #d9d4c8}.co-card-row .co-in+.co-in{border-left:1px solid #d9d4c8}.co-num{position:relative}.co-brands{position:absolute;right:10px;top:50%;transform:translateY(-50%);display:flex;gap:4px;pointer-events:none}.co-brands i{display:grid;place-items:center;width:30px;height:19px;border-radius:3px;background:#f1f3f5;color:#5b6a72;font:800 7.5px Arial,sans-serif;font-style:normal;letter-spacing:.02em}' +
    '.co-btn{display:flex;align-items:center;justify-content:center;gap:8px;min-height:52px;margin-top:4px;border:0;border-radius:999px;background:#af102c;color:#fff;font:800 15px "DM Sans",Arial,sans-serif;letter-spacing:.04em;cursor:pointer;box-shadow:0 12px 26px rgba(175,16,44,.32);transition:background .18s ease,transform .18s ease}.co-btn:hover{background:#c41434;transform:translateY(-2px)}.co-btn:focus-visible{outline:3px solid #09225a;outline-offset:3px}' +
    '.co-secure{display:flex;align-items:center;justify-content:center;gap:6px;margin:0;color:#68747a;font-size:12px}.co-secure b{color:#635bff;font-weight:800;letter-spacing:-.01em}.co-err{min-height:16px;margin:0;color:#af102c;font-size:12px;font-weight:700}' +
    '.co-active{display:flex;gap:12px;align-items:flex-start;margin:0 0 6px;padding:14px 16px;border:1px solid #cfe6d7;border-radius:12px;background:#eef7f1;color:#25473a;font-size:13px;line-height:1.45}.co-active[hidden]{display:none}.co-act-ic{flex:none;width:28px;height:28px;display:grid;place-items:center;border-radius:50%;background:#1f7a47;color:#fff;font-weight:900}.co-active b{display:block;color:#123d29;font-size:14px}.co-active p{margin:3px 0 10px}.co-act-btns{display:flex;gap:14px;align-items:center;flex-wrap:wrap}.co-act-login{border:0;border-radius:999px;background:#09225a;color:#fff;font:800 12px/1 inherit;letter-spacing:.06em;text-transform:uppercase;padding:10px 18px;cursor:pointer}.co-act-btns a{color:#09225a;font-weight:700;font-size:12.5px}' +
    '.co-pay[hidden],.co-sum[hidden],.co-hyok[hidden]{display:none}.co-hyok{display:flex;align-items:center;gap:14px;max-width:560px;margin:14px 0 10px;padding:14px 16px;border-radius:14px;background:#e8f3ed;border:1px solid #cfe5d9;text-align:left}.co-hyok>img{width:26px;height:auto;flex:none}.co-hyok b{display:block;color:#1c6248;font-size:15px}.co-hyok span{display:block;color:#40505a;font-size:13px;line-height:1.4}.co-hyok a{flex:none;padding:10px 16px;border-radius:999px;background:#257b5a;color:#fff!important;font-size:13px;font-weight:800;text-decoration:none;white-space:nowrap}.co-hyok a:hover{background:#1e6a4d}.co-done p.co-prev{font-size:13px;color:#7a858b}.co-awa{margin-top:0;background:#fff;border-color:#e2dfd8}.co-awa>img{width:64px}.co-awa b{color:#1d1d1d}.co-awa a{background:#1d1d1d}.co-awa a:hover{background:#000}.co-done .co-done-btn{display:inline-flex;align-items:center;gap:8px;width:auto;min-height:50px;text-decoration:none}@media(max-width:820px){.co-done .co-done-btn{padding:0 18px;font-size:11.5px;letter-spacing:.05em}.co-hyok{flex-wrap:wrap}.co-hyok a{width:100%;text-align:center}}.co-done{grid-column:1/-1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:30px}.co-done[hidden]{display:none}.co-check{display:grid;place-items:center;width:72px;height:72px;border-radius:50%;background:#e8f3ed;color:#257b5a;font-size:36px;font-weight:900}.co-done h3{margin:16px 0 8px;color:#09225a;font:400 34px/1.1 "DM Serif Display",Georgia,serif}.co-done p{max-width:480px;margin:0 0 6px;color:#4b5560;font-size:15px;line-height:1.55}.co-done .tj-go{margin-top:18px;padding:0 28px}' +
    '@media(max-width:820px){.co-wrap{grid-template-columns:1fr}.co-sum,.co-pay{padding:18px}.co-total b{font-size:32px}}' +
    'body.tj-open{overflow:hidden}#tj-p2.promo-on .cx-panel{display:none}.tj-promo{padding-top:6px}.tj-promo[hidden]{display:none}@media(min-width:821px){#tj-p2.promo-on{display:flex;flex-direction:column}#tj-p2.promo-on .tj-promo{flex:1;display:flex}.tj-promo>.tp-panel{flex:1}.tj-promo .tp-main{flex:1}}' +
    '@media(max-width:820px){.tj-ov{padding:0;align-items:stretch}.tj-box{max-height:none;height:100%;border-radius:0;padding-top:56px}.tj-box:before{border-radius:0}.tj-grid{grid-template-columns:1fr;gap:22px}.tj-plan{padding:24px 20px 20px}}';

  var ov, lastFocus, mode = '', chosen = 'preferred';
  // WagyuConX step switched off 2026-12-14 (user asked to take ConX off the main site). Set to false to bring it back.
  var CX_OFF = true;
  var hyOn = false, cxOn = false, cxItems = [], cxTotal = 0, cxEvent = null, cxRef = '';
  function m0(n) { return '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  function cxRender() {
    var box = ov.querySelector('#cx-list'), o = cxEvent && cxEvent.options; if (!o) return;
    var row = function (x, type) { return '<label class="cx-opt"><input type="' + type + '" ' + (type === 'radio' ? 'name="cx-adm"' : 'class="cx-chk"') + ' data-name="' + esc(x.name) + '" data-price="' + (Number(x.price) || 0) + '"' + (cxItems.indexOf(x.name) > -1 ? ' checked' : '') + '><span class="cx-o-t"><b>' + esc(x.name) + '</b><em>' + (x.price ? m0(x.price) : 'TBA') + '</em><small>' + esc(x.details || '') + '</small></span></label>'; };
    var g = function (t, list, type) { return list && list.length ? '<div class="cx-grp">' + t + '</div><div class="cx-grid">' + list.map(function (x) { return row(x, type); }).join('') + '</div>' : ''; };
    var row1 = (o.admissions || []).map(function (x) { return row(x, 'radio'); }).concat((o.addons || []).map(function (x) { return row(x, 'checkbox'); }));
    box.innerHTML = (row1.length ? '<div class="cx-grp">Registration &amp; add-ons</div><div class="cx-grid">' + row1.join('') + '</div>' : '') + g('Conference partnerships', o.sponsors, 'checkbox');
    if (!box.querySelector('[name=cx-adm]:checked')) { var f = box.querySelector('[name=cx-adm]'); if (f) f.checked = true; }
    cxSum();
  }
  function cxSum() {
    var picked = [].slice.call(ov.querySelectorAll('#cx-list input:checked'));
    cxItems = picked.map(function (i) { return i.dataset.name; });
    cxTotal = picked.reduce(function (t, i) { return t + Number(i.dataset.price || 0); }, 0);
    ov.querySelector('#cx-total').textContent = m0(cxTotal);
  }
  function cxOpen() {
    ov.querySelector('.cx-panel').classList.add('opts');
    var pane = ov.querySelector('#tj-p2'); if (pane) pane.scrollTop = 0; var bx = ov.querySelector('.tj-box'); if (bx) bx.scrollTop = 0;
    if (cxEvent) { cxRender(); return; }
    fetch('/api/events/connection', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (e) {
      cxEvent = e || { options: { admissions: [{ name: 'Delegate registration', price: 0, details: 'Pricing and dates to be announced · Notify me when registration opens' }] } }; cxRender();
    }).catch(function () { ov.querySelector('#cx-list').innerHTML = '<p>Options couldn\'t load. You can still continue and we\'ll add you to the delegate list.</p>'; cxEvent = { options: { admissions: [{ name: 'Delegate registration', price: 0, details: '' }] } }; cxRender(); });
  }
  var PAY = null; // { enabled, mode } from /api/pay/config: card payments through Stripe once staff connect it
  function payCfg() { if (PAY) return Promise.resolve(PAY); return fetch('/api/pay/config', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : { enabled: false }; }).catch(function () { return { enabled: false }; }).then(function (j) { PAY = j; return j; }); }
  var TEST_PREFILL = true; // pre-fills the preview payment form with test details
  function money2(n) { return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function slide(n) {
    var box = ov.querySelector('.tj-box'), track = ov.querySelector('.tj-track');
    var prev = box.classList.contains('step3') ? 3 : box.classList.contains('step2') ? 2 : 1;
    // Jumping straight between step 1 and checkout (the WagyuConX step is off): fade instead of sliding, so the
    // middle step never scrolls past.
    var jump = Math.abs(n - prev) === 2 && track;
    if (jump) { track.style.transition = 'none'; track.style.opacity = '0'; }
    box.classList.remove('step1', 'step2', 'step3'); box.classList.add('step' + n);
    if (jump) { void track.offsetWidth; track.style.transition = 'opacity .28s ease'; track.style.opacity = '1'; setTimeout(function () { track.style.transition = ''; track.style.opacity = ''; }, 320); }
    [1, 2, 3].forEach(function (i) { var p = ov.querySelector('#tj-p' + i); if (i === n) p.removeAttribute('inert'); else p.setAttribute('inert', ''); });
    box.scrollTop = 0; [].forEach.call(ov.querySelectorAll('.tj-pane'), function (p) { p.scrollTop = 0; });
    setTimeout(function () {
      var f = n === 1 ? ov.querySelector('.tj-go[data-plan="' + chosen + '"]') : n === 2 ? ov.querySelector('#hy-yes') : ov.querySelector('#co-name');
      if (f) f.focus({ preventScroll: true });
    }, 380);
  }
  /* Industry Partner offers the visitor added to their cart on the Member Benefits page are bought (or claimed, if
     they have no one-time price) in this same checkout; the server re-checks every price. */
  var CART_KEY = 'twa-benefit-cart', OFFERS = null;
  /* Industry Partner promotions TWA put in the sign-up (lib/promos.js): shown one at a time after the WagyuConX step.
     "Yes" adds the partner's offer to the cart, so it's in this checkout. Offers already in the cart are skipped. */
  var PROMOS = [], prIdx = -1, prLoaded = null;
  function loadPromos() {
    if (prLoaded) return prLoaded;
    prLoaded = new Promise(function (res) {
      if (window.TWAPromo) return res();
      var sc = document.createElement('script'); sc.src = '/assets/twa-promo.js?v=2'; sc.onload = res; sc.onerror = res; document.head.appendChild(sc);
    }).then(function () { return fetch('/api/promos?funnel=1', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : { promos: [] }; }, function () { return { promos: [] }; }); })
      .then(function (j) { return (j.promos || []).filter(function (p) { return (p.offer && p.offer.id) || (p.action === 'link' && p.link); }); });
    return prLoaded;
  }
  function hidePromo(quiet) { var pane = ov && ov.querySelector('#tj-p2'); if (!pane) return; pane.classList.remove('promo-on'); ov.querySelector('#tj-promo').hidden = true; if (!quiet) prIdx = -1; }
  function showPromo() {
    var p = PROMOS[prIdx], pane = ov.querySelector('#tj-p2'), box = ov.querySelector('#tj-promo');
    if (!p || !window.TWAPromo) { toCheckout(false); return; }
    box.innerHTML = window.TWAPromo.panel(p, { decline: 'No thanks, continue to checkout' }); box.hidden = false; pane.classList.add('promo-on');
    if (!ov.querySelector('.tj-box').classList.contains('step2')) slide(2);
    pane.scrollTop = 0; ov.querySelector('.tj-box').scrollTop = 0;
    setTimeout(function () { var y = box.querySelector('[data-tp-yes]'); if (y) y.focus({ preventScroll: true }); }, 60);
  }
  function afterCx() {
    loadPromos().then(function (list) {
      var inCart = cartIds(); PROMOS = list.filter(function (p) { return !p.offer || inCart.indexOf(p.offer.id) < 0; });
      if (PROMOS.length) { prIdx = 0; showPromo(); } else toCheckout(false);
    });
  }
  function cartIds() { try { return JSON.parse(localStorage.getItem(CART_KEY) || '[]') || []; } catch (e) { return []; } }
  function setCart(ids) { try { localStorage.setItem(CART_KEY, JSON.stringify(ids)); } catch (e) {} }
  function offersCfg() {
    if (!cartIds().length) { OFFERS = OFFERS || {}; return Promise.resolve(); }
    return fetch('/api/benefits', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : { partners: [] }; }).then(function (j) {
      var map = {}, now = new Date(), today = now.toISOString().slice(0, 10);
      (j.partners || []).forEach(function (p) {
        if (!p.paidUntil || new Date(p.paidUntil) < now) return;
        (p.offerings || []).forEach(function (o) { if (o.status === 'approved' && !(o.expires && o.expires < today)) map[o.id] = { o: o, p: p }; });
      });
      OFFERS = map;
    }).catch(function () { OFFERS = {}; });
  }
  function cartLines() {
    return cartIds().map(function (id) { return OFFERS && OFFERS[id]; }).filter(Boolean).map(function (x) {
      var price = Number(String(x.o.price || '').replace(/[$,]/g, '')) || 0, paid = price > 0 && (x.o.pricePeriod || 'once') === 'once';
      return { id: x.o.id, name: (x.p.company ? x.p.company + ' · ' : '') + x.o.title, company: x.p.company || 'the partner', price: paid ? price : 0, paid: paid };
    });
  }
  // AuWA application, shown on the checkout step for the joint TWA + AuWA membership (Preferred Plus).
  // Wording matches AuWA's own application (lib/awa.js keeps the server copy that's stored with each application).
  var AWA_ID = null, AWA_T = {
    desire: 'I / We desire to be admitted as a member of the Australian Wagyu Association (AWA). In support of this application the particulars provided are certified to be true and correct.',
    board: 'I acknowledge that the Board of Directors may in its absolute discretion admit or reject this application for membership.',
    privacy: 'I acknowledge that the AWA collects my personal information to contact me, send me important information, maintain its herd database and help promote my Wagyu business, and that the AWA may disclose this information to members and the public through its website, public directories and other means.',
    constitution: 'I agree to abide by the AWA Constitution and AWA By-Laws as are in force from time to time.',
    memberId: 'Your Member ID is 3 letters or numbers. It identifies your membership and your animals (for example on freeze brands) and becomes part of your animal identifiers once animals are registered. The digits 0 and 1 can\u2019t be used.',
    herdPrefix: 'The name or code the AWA records to identify your herd: 2 to 20 letters or numbers, spaces allowed between words, and it must be unique.',
    gst: 'All fees are exclusive of GST, and where GST is applicable it will be applied at 10% and stated separately on invoices.',
    year: 'The AWA Membership year is the financial year from 1 July to 30 June. Membership renewal subscriptions are invoiced on 1 July each year (refer AWA Fee Schedule on our website).'
  };
  function awaAddr(p) {
    var c = ['United States', 'Canada', 'Mexico', 'Australia', 'Other'].map(function (x) { return '<option>' + x + '</option>'; }).join('');
    return '<div class="co-f"><label for="aw-' + p + '1">Street address</label><input class="co-in" id="aw-' + p + '1" autocomplete="address-line1"></div>' +
      '<div class="co-f"><input class="co-in" id="aw-' + p + '2" placeholder="Address line 2 (optional)" aria-label="Address line 2" autocomplete="address-line2"></div>' +
      '<div class="co-two"><div class="co-f"><label for="aw-' + p + 'c">City</label><input class="co-in" id="aw-' + p + 'c" autocomplete="address-level2"></div><div class="co-f"><label for="aw-' + p + 's">State / province</label><input class="co-in" id="aw-' + p + 's" autocomplete="address-level1"></div></div>' +
      '<div class="co-two"><div class="co-f"><label for="aw-' + p + 'z">ZIP / postal code</label><input class="co-in" id="aw-' + p + 'z" autocomplete="postal-code"></div><div class="co-f"><label for="aw-' + p + 'n">Country</label><select class="co-in" id="aw-' + p + 'n">' + c + '</select></div></div>';
  }
  function awaHTML(plan) {
    return '<div class="aw-sec" id="aw-sec"><h4><img src="assets/sponsors/logo-02.png" alt="">Australian Wagyu Association application</h4>' +
      '<p class="aw-sub">' + esc(plan.name) + ' includes AuWA membership, so AuWA needs these details. They\u2019re sent to AuWA once your AuWA payment goes through. Membership type isn\u2019t needed: you\u2019re joining through the joint TWA + AuWA membership.</p>' +
      '<div class="aw-h">Primary contact (one person only)</div>' +
      '<div class="co-two"><div class="co-f"><label for="aw-first">First name</label><input class="co-in" id="aw-first" autocomplete="given-name"></div><div class="co-f"><label for="aw-last">Last name</label><input class="co-in" id="aw-last" autocomplete="family-name"></div></div>' +
      '<p class="aw-help">One person, e.g. \u201cJim Doe\u201d, not \u201cJim &amp; Anne Doe\u201d.</p>' +
      '<div class="co-f"><label for="aw-company">Company / membership name</label><input class="co-in" id="aw-company" autocomplete="organization"></div>' +
      '<div class="aw-h">Address</div>' + awaAddr('a') +
      '<label class="aw-ck"><input type="checkbox" id="aw-psame" checked> My postal address is the same</label>' +
      '<div id="aw-pbox" style="display:none"><div class="aw-h">Postal address</div>' + awaAddr('p') + '</div>' +
      '<div class="aw-h">Contact</div>' +
      '<div class="co-two"><div class="co-f"><label for="aw-phone">Contact number</label><input class="co-in" id="aw-phone" type="tel" autocomplete="tel"></div><div class="co-f"><label for="aw-email">Email address</label><input class="co-in" id="aw-email" type="email" autocomplete="email"></div></div>' +
      '<label class="aw-ck"><input type="checkbox" id="aw-asame" checked> Use this email for accounts too</label>' +
      '<div class="co-f" id="aw-abox" style="display:none"><label for="aw-acct">Accounting email address</label><input class="co-in" id="aw-acct" type="email"></div>' +
      '<div class="aw-h">Member ID nomination</div><p class="aw-help">' + esc(AWA_T.memberId) + ' <b>It cannot be changed once your membership has been created.</b></p>' +
      '<div class="co-two"><div class="co-f"><label for="aw-mid1">First choice</label><input class="co-in aw-up" id="aw-mid1" maxlength="3" placeholder="e.g. TX4"></div><div class="co-f"><label for="aw-mid2">Second choice</label><input class="co-in aw-up" id="aw-mid2" maxlength="3" placeholder="e.g. TXW"></div></div>' +
      '<div class="aw-h">Herd prefix nomination</div><p class="aw-help">' + esc(AWA_T.herdPrefix) + ' <b>Your herd prefix cannot be changed once your membership has been created.</b></p>' +
      '<div class="co-two"><div class="co-f"><label for="aw-hp1">First choice</label><input class="co-in" id="aw-hp1" maxlength="20" placeholder="e.g. Lone Star Wagyu"></div><div class="co-f"><label for="aw-hp2">Second choice</label><input class="co-in" id="aw-hp2" maxlength="20"></div></div>' +
      '<div class="aw-h">Agreement</div><p class="aw-help" style="color:#1d2a35">' + esc(AWA_T.desire) + '</p>' +
      '<label class="aw-ck" id="aw-ag1l"><input type="checkbox" id="aw-ag1"> ' + esc(AWA_T.board) + '</label>' +
      '<label class="aw-ck" id="aw-ag2l"><input type="checkbox" id="aw-ag2"> ' + esc(AWA_T.privacy) + '</label>' +
      '<label class="aw-ck" id="aw-ag3l"><input type="checkbox" id="aw-ag3"> ' + esc(AWA_T.constitution) + '</label>' +
      '<div class="co-f" style="margin-top:8px"><label for="aw-sign">Signature: type your full name</label><input class="co-in" id="aw-sign" autocomplete="name" style="font-family:\'Brush Script MT\',\'Segoe Script\',cursive;font-size:20px"></div>' +
      '<p class="aw-fine">' + esc(AWA_T.gst) + '<br>' + esc(AWA_T.year) + '</p>' +
      '<input type="text" id="aw-website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px">' +
      '</div>';
  }
  function awaMount(plan) {
    var form = ov.querySelector('#co-form'), old = ov.querySelector('#aw-sec'), nameRow = ov.querySelector('#co-name').closest('.co-two');
    if (!plan.split) { if (old) old.remove(); nameRow.style.display = ''; return; }
    nameRow.style.display = 'none';
    if (old) return; // keep what they've typed
    var d = document.createElement('div'); d.innerHTML = awaHTML(plan); var sec = d.firstChild;
    form.insertBefore(sec, ov.querySelector('#co-err'));
    var $ = function (id) { return ov.querySelector('#' + id); };
    $('aw-psame').addEventListener('change', function () { $('aw-pbox').style.display = this.checked ? 'none' : ''; });
    $('aw-asame').addEventListener('change', function () { $('aw-abox').style.display = this.checked ? 'none' : ''; });
    ['aw-mid1', 'aw-mid2'].forEach(function (id) { $(id).addEventListener('input', function () { this.value = this.value.toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0, 3); }); });
    ['aw-hp1', 'aw-hp2'].forEach(function (id) { $(id).addEventListener('input', function () { this.value = this.value.replace(/[^A-Za-z0-9 ]/g, '').replace(/ {2,}/g, ' ').slice(0, 20); }); });
    sec.addEventListener('input', function (e) { if (e.target.classList) e.target.classList.remove('bad'); });
    sec.addEventListener('change', function (e) { var l = e.target.closest && e.target.closest('.aw-ck'); if (l) l.classList.remove('bad'); });
    var keepN = $('co-name').value.trim().split(' '); if (keepN[0] && !$('aw-first').value) { $('aw-first').value = keepN[0]; $('aw-last').value = keepN.slice(1).join(' '); }
    if ($('co-email').value && !$('aw-email').value) $('aw-email').value = $('co-email').value;
  }
  function awaData($) {
    var v = function (id) { return ($(id) || {}).value || ''; }, ad = function (p) { return { line1: v('aw-' + p + '1'), line2: v('aw-' + p + '2'), city: v('aw-' + p + 'c'), state: v('aw-' + p + 's'), zip: v('aw-' + p + 'z'), country: v('aw-' + p + 'n') }; };
    return { plan: chosen, firstName: v('aw-first').trim(), lastName: v('aw-last').trim(), company: v('aw-company'), address: ad('a'), postalSame: $('aw-psame').checked, postal: $('aw-psame').checked ? null : ad('p'),
      phone: v('aw-phone'), email: v('aw-email').trim(), accountsSame: $('aw-asame').checked, accountsEmail: v('aw-acct'),
      memberId1: v('aw-mid1'), memberId2: v('aw-mid2'), herdPrefix1: v('aw-hp1').trim(), herdPrefix2: v('aw-hp2').trim(),
      agreeBoard: $('aw-ag1').checked, agreePrivacy: $('aw-ag2').checked, agreeConstitution: $('aw-ag3').checked, signature: v('aw-sign'), website: v('aw-website') };
  }
  function awaSave($) {
    return fetch('/api/awa/apply', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(awaData($)) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.id) { var er = new Error(j.error || 'Your AuWA application couldn\u2019t be saved. Please try again.'); er.field = j.field; throw er; } return j.id; }); });
  }
  function awaBad($, field) {
    var el = $(field); if (!el) return;
    if (el.type === 'checkbox') { var l = el.closest('.aw-ck'); ['aw-ag1', 'aw-ag2', 'aw-ag3'].forEach(function (id) { if (!$(id).checked) $(id).closest('.aw-ck').classList.add('bad'); }); if (l) l.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    if (el.closest('#aw-pbox')) $('aw-pbox').style.display = '';
    if (el.closest('#aw-abox')) $('aw-abox').style.display = '';
    el.classList.add('bad'); el.focus(); el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  function toCheckout(activate) {
    if (!PAY) { payCfg().then(function () { toCheckout(activate); }); return; }
    if (!OFFERS) { offersCfg().then(function () { toCheckout(activate); }); return; }
    lastActivate = activate;
    hyOn = activate;
    var web = !!(ov.querySelector('#hy-web') || {}).checked;
    try { localStorage.setItem('twa-hy-web-interest', web ? '1' : '0'); } catch (e) {}
    var plan = PLANS.filter(function (p) { return p.key === chosen; })[0] || PLANS[0];
    var start = new Date(); start.setMonth(start.getMonth() + 3);
    var startTxt = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    var verb = mode === 'renew' ? 'Renewing' : mode === 'return' ? 'Rejoining' : 'Joining';
    var due = plan.price + (cxOn ? cxTotal : 0); // partner purchases are paid to each partner directly, right after this payment
    ov.querySelector('#co-sum').innerHTML =
      '<div class="co-brand"><img src="assets/twa-texas-logo.png" alt=""><div><b>Texas Wagyu Association</b><small>Secure checkout</small></div></div>' +
      '<div class="co-lab">' + verb + ' the TWA</div>' +
      (plan.split ? '<div class="co-line"><div><b>Step 1 · ' + esc(plan.partnerName) + ' membership</b><small>Paid straight to ' + esc(plan.partnerName) + ' on its own secure checkout · through ' + fyEnd() + '</small></div><strong>' + money2(plan.split.partner) + '</strong></div>' +
        '<div class="co-line"><div><b>Step 2 · TWA ' + esc(plan.name) + ' membership</b><small>Paid to TWA right after step 1 · through ' + fyEnd() + '</small></div><strong>' + money2(plan.split.twa) + '</strong></div>'
      : '<div class="co-line"><div><b>' + esc(plan.name) + ' membership</b><small>' + (plan.key === 'lifetime' ? 'One-time payment · member for life' : 'Membership through ' + fyEnd()) + '</small></div><strong>' + money2(plan.price) + '</strong></div>') +
      (activate ? '<div class="co-line co-hy"><div><b><img src="assets/herdyard-pin.png" alt="">Herd Yard membership</b><small>3 months free, then $79/mo starting ' + esc(startTxt) + '. 100% first-year money-back guarantee. Cancel anytime.</small></div><strong class="free">$0.00</strong></div>' : '') +
      (cxOn ? cxItems.map(function (n) { var x = [].concat(cxEvent && cxEvent.options ? [].concat(cxEvent.options.admissions || [], cxEvent.options.addons || [], cxEvent.options.sponsors || []) : []).filter(function (y) { return y.name === n; })[0] || { price: 0 }; return '<div class="co-line"><div><b>WagyuConX 2027 · ' + esc(n) + '</b><small>' + (x.price ? 'Fort Worth, Texas · conference partnership' : 'Pricing and dates to be announced. We\'ll email you when registration opens.') + '</small></div><strong' + (x.price ? '' : ' class="free"') + '>' + money2(x.price || 0) + '</strong></div>'; }).join('') : '') +
      (function () { var ls = cartLines(); if (!ls.length) return ''; return '<div class="co-lab">Industry Partner offers</div>' + ls.map(function (l) {
        return '<div class="co-line co-offer"><div><b>' + esc(l.name) + '</b><small>' + (l.paid ? 'Member price ' + money2(l.price) + ' · paid to ' + esc(l.company) + ' in a quick second checkout right after this one' : 'Claimed with your membership · ' + esc(l.company) + ' will see you took this offer') + '</small></div><strong class="free">' + (l.paid ? 'Next' : money2(0)) + '</strong><button type="button" class="co-rm" data-co-rm="' + esc(l.id) + '" aria-label="Remove ' + esc(l.name) + '">×</button></div>'; }).join(''); })() +
      (web ? '<div class="co-line"><div><b>Herd Yard Sites</b><small>Interested in member pricing. Herd Yard will follow up after registration.</small></div><strong>No charge</strong></div>' : '') +
      '<div class="co-total"><span>' + (plan.split ? 'Total today, in 2 payments' : 'Due today') + '</span><b>' + money2(due) + '</b></div>' +
      '<p class="co-renew">' + (plan.key === 'lifetime' ? 'No renewals.' : 'TWA memberships run July 1 – June 30. Yours is good through ' + fyEnd() + ' and renews July 1.') + (activate ? ' Herd Yard billed separately after your free months.' : '') + '</p>';
    ov.querySelector('#co-btn').textContent = 'Pay ' + money2(due);
    ov.querySelector('#co-form').hidden = false; ov.querySelector('#co-sum').hidden = false; ov.querySelector('.co-back').hidden = false; ov.querySelector('#co-done').hidden = true; ov.querySelector('#co-err').textContent = '';
    var live = !!(PAY && PAY.enabled);
    [ov.querySelector('#co-num'), ov.querySelector('#co-zip')].forEach(function (x) { var box = x && (x.id === 'co-num' ? x.closest('.co-f') : x.closest('.co-two')); if (box) { box.hidden = live; box.style.display = live ? 'none' : ''; } });
    var note = ov.querySelector('.co-note'); if (note) note.innerHTML = live ? (PAY.mode === 'test' ? '<b>Test mode:</b> on the next page use Stripe\'s test card 4242 4242 4242 4242. No real money moves.' : 'You\'ll enter your card on Stripe\'s secure checkout page.') : '<b>Preview:</b> payments aren\'t connected yet, so no card is charged. A test card is filled in; please don\'t enter real card details.';
    if (live) ov.querySelector('#co-btn').textContent = plan.split ? 'Start step 1 · pay ' + plan.partnerName + ' ' + money2(plan.split.partner) : 'Continue to secure payment · ' + money2(due);
    if (TEST_PREFILL && !live) {
      // Testing only: Stripe's standard test card. Turn off with TEST_PREFILL = false before going live.
      var v = { 'co-num': '4242 4242 4242 4242', 'co-exp': '12 / 30', 'co-cvc': '123', 'co-zip': '75001' };
      Object.keys(v).forEach(function (id) { var el = ov.querySelector('#' + id); if (el) { el.value = v[id]; el.classList.remove('bad'); } });
    }
    awaMount(live ? plan : {});
    slide(3);
  }
  function conxSignup($) { // adds the new member to the WagyuConX 2027 delegate list (no charge; shown in Admin → TWA Events)
    return fetch('/api/events/connection/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: $('co-name').value.trim(), email: $('co-email').value.trim(), ranch: '', items: cxItems.length ? cxItems : ['Delegate registration'] }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { cxSaved = r.ok; cxRef = (r.ok && j.ref) || ''; }); }, function () { cxSaved = false; });
  }
  var cxSaved = false;
  function createAccount($) { // saves the member with their own email + password, signs them in
    return fetch('/api/member/join', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: $('co-name').value.trim(), email: $('co-email').value.trim(), plan: chosen, mode: mode || 'join', herdyard: !!hyOn }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var er = new Error(j.error || 'Your account couldn\'t be created. Please try again.'); er.code = j.code; er.hasPassword = j.hasPassword; throw er; } if (j.setup && window.sessionStorage) { try { sessionStorage.setItem('twa-setpw', JSON.stringify({ t: j.setup, email: $('co-email').value.trim() })); } catch (e) {} } if (cxOn) return conxSignup($).then(function () { return j; }); return j; }); });
  }
  var lastActivate = false;
  // The email belongs to a member who is already Active: don't take a second payment, send them to log in.
  function activeMember($, err) {
    var email = $('co-email').value.trim(), box = $('co-active');
    if (!box) { box = document.createElement('div'); box.id = 'co-active'; box.className = 'co-active'; box.setAttribute('role', 'alert'); $('co-err').parentNode.insertBefore(box, $('co-err')); }
    $('co-err').textContent = '';
    box.innerHTML = '<div class="co-act-ic" aria-hidden="true">✓</div><div><b>You\'re already an active TWA member.</b><p>' + esc(email) + ' is on an active membership, so there\'s nothing to pay. Log in to see your membership, benefits and events.</p>' +
      '<div class="co-act-btns"><button type="button" class="co-act-login">Log in</button>' +
      '<a href="/reset-password.html?email=' + encodeURIComponent(email) + '">' + (err.hasPassword === false ? 'Set up my password' : 'Forgot your password?') + '</a></div></div>';
    box.hidden = false;
    box.querySelector('.co-act-login').addEventListener('click', function () {
      if (window.TWALogin) { close(); TWALogin.open('member', { email: email }); } else location.href = '/member-login.html';
    });
    box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    $('co-email').addEventListener('input', function hide() { box.hidden = true; $('co-email').removeEventListener('input', hide); });
  }
  function wireCheckout() {
    var $ = function (id) { return ov.querySelector('#' + id); };
    $('co-sum').addEventListener('click', function (e) { // remove a partner offer from the order (and the cart)
      var b = e.target.closest && e.target.closest('[data-co-rm]'); if (!b) return;
      var id = b.getAttribute('data-co-rm'); setCart(cartIds().filter(function (x) { return x !== id; }));
      var keepName = $('co-name').value, keepEmail = $('co-email').value; toCheckout(lastActivate); $('co-name').value = keepName; $('co-email').value = keepEmail;
    });
    $('co-num').addEventListener('input', function () { var v = this.value.replace(/\D/g, '').slice(0, 16); this.value = v.replace(/(\d{4})(?=\d)/g, '$1 '); });
    $('co-exp').addEventListener('input', function () { var v = this.value.replace(/\D/g, '').slice(0, 4); this.value = v.length > 2 ? v.slice(0, 2) + ' / ' + v.slice(2) : v; });
    $('co-cvc').addEventListener('input', function () { this.value = this.value.replace(/\D/g, '').slice(0, 4); });
    $('co-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = [], chk = function (id, ok) { $(id).classList.toggle('bad', !ok); if (!ok) bad.push(id); };
      if (PAY && PAY.enabled) {
        var curPlan = PLANS.filter(function (p) { return p.key === chosen; })[0] || {}, joint = !!(curPlan.split && $('aw-sec'));
        if (joint) { $('co-name').value = ($('aw-first').value.trim() + ' ' + $('aw-last').value.trim()).trim(); $('co-email').value = $('aw-email').value.trim(); }
        chk('co-name', $('co-name').value.trim().length > 1);
        chk('co-email', /^\S+@\S+\.\S+$/.test($('co-email').value.trim()));
        if (bad.length) { if (joint) { awaBad($, !$('aw-first').value.trim() ? 'aw-first' : !$('aw-last').value.trim() ? 'aw-last' : 'aw-email'); $('co-err').textContent = 'Please enter the applicant\u2019s name and email.'; return; } $('co-err').textContent = 'Please enter your name and email.'; $(bad[0]).focus(); return; }
        var btn = $('co-btn'), was = btn.textContent; btn.disabled = true; btn.textContent = joint ? 'Saving your AuWA application…' : 'Creating your account…'; $('co-err').textContent = '';
        (joint ? awaSave($) : Promise.resolve(null)).then(function (id) { AWA_ID = id; btn.textContent = 'Creating your account…'; return createAccount($); }).then(function () { btn.textContent = 'Opening secure checkout…'; return fetch('/api/pay/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: 'membership', plan: chosen, name: $('co-name').value.trim(), email: $('co-email').value.trim(), mode: mode || 'join', herdyard: !!hyOn, herdyardSites: !!(ov.querySelector('#hy-web') || {}).checked, conxRef: cxOn && cxTotal > 0 ? cxRef : '', offers: cartLines().map(function (l) { return l.id; }), awaApp: AWA_ID || '' }) })
          .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.url) { var er = new Error(j.error || 'The payment page couldn\'t open. Please try again.'); er.code = j.code; er.hasPassword = j.hasPassword; throw er; } location.href = j.url; }); }); })
          .catch(function (err) { btn.disabled = false; btn.textContent = was; if (err.code === 'active_member') { activeMember($, err); return; } if (err.field) awaBad($, err.field); $('co-err').textContent = err.message; });
        return;
      }
      chk('co-name', $('co-name').value.trim().length > 1);
      chk('co-email', /^\S+@\S+\.\S+$/.test($('co-email').value.trim()));
      chk('co-num', $('co-num').value.replace(/\D/g, '').length >= 15);
      chk('co-exp', /^\d{2} \/ \d{2}$/.test($('co-exp').value));
      chk('co-cvc', $('co-cvc').value.length >= 3);
      chk('co-zip', $('co-zip').value.trim().length >= 3);
      if (bad.length) { $('co-err').textContent = 'Please complete the highlighted fields.'; $(bad[0]).focus(); return; }
      var cbtn = $('co-btn'), cwas = cbtn.textContent; cbtn.disabled = true; cbtn.textContent = 'Creating your account…'; $('co-err').textContent = '';
      createAccount($).then(function () { cbtn.disabled = false; cbtn.textContent = cwas; finishPreview(); }, function (err) { cbtn.disabled = false; cbtn.textContent = cwas; if (err.code === 'active_member') { activeMember($, err); return; } $('co-err').textContent = err.message; });
    });
    function finishPreview() {
      var first = $('co-name').value.trim().split(/\s+/)[0], email = $('co-email').value.trim();
      // Preview only: never keep card details.
      ['co-num', 'co-exp', 'co-cvc'].forEach(function (id) { $(id).value = ''; });
      var planName = (PLANS.filter(function (p) { return p.key === chosen; })[0] || {}).name || 'TWA';
      $('co-done-msg').textContent = 'Thanks, ' + first + '. Your ' + planName + ' membership is saved.';
      $('dn-email').textContent = 'Your receipt and membership details are on their way to ' + email + '.';
      var pk = PLANS.filter(function (p) { return p.key === chosen; })[0] || {}, pn = pk.partnerName || 'Australian Wagyu Association';
      $('dn-awa').textContent = 'Your ' + pn + ' membership is included. The ' + pn + ' will email ' + email + ' with your membership information and how to finish setting up your account.';
      $('dn-awa-h').textContent = 'Watch for your ' + pn + ' email';
      var lg = ov.querySelector('#co-awa img'); if (pk.partnerLogo) { lg.src = pk.partnerLogo; lg.alt = pn; } else if (!/Australian Wagyu/i.test(pn)) lg.parentNode.style.display = 'none';
      $('co-hyok').hidden = !hyOn;
      $('co-cx').hidden = !(cxOn && cxSaved);
      if (cxOn) { $('co-cx-s').textContent = 'We\'ll email you as soon as registration opens.'; $('dn-chips').innerHTML = cxItems.map(function (n) { return '<i>' + esc(n) + '</i>'; }).join(''); }
      $('co-awa').hidden = pk.kind ? pk.kind !== 'package' : chosen !== 'preferred-plus';
      $('co-form').hidden = true; $('co-sum').hidden = true; ov.querySelector('.co-back').hidden = true; $('co-done').hidden = false; $('co-close').focus({ preventScroll: true }); var bx0 = ov.querySelector('.tj-box'); if (bx0) bx0.scrollTop = 0; var p30 = ov.querySelector('#tj-p3'); if (p30) p30.scrollTop = 0;
      (function () { // celebrate in TWA colors
        var C = ['#09225a', '#af102c', '#c4a66d', '#e0c27f', '#ffffff', '#5a7bbf'];
        function go() { if (window.TWAConfetti) window.TWAConfetti(C); }
        if (window.TWAConfetti) go();
        else { var sc = document.createElement('script'); sc.src = 'assets/twa-event-next.js?v=20261203e'; sc.onload = go; document.head.appendChild(sc); }
      })();
    }
    ov.querySelector('.co-back').addEventListener('click', function () { if (PROMOS.length) { prIdx = PROMOS.length - 1; showPromo(); } else slide(CX_OFF ? 1 : 2); });
    $('co-close').addEventListener('click', function (e) {
      var info = null; try { info = JSON.parse(sessionStorage.getItem('twa-setpw') || 'null'); } catch (x) {}
      if (!info) return; // no setup pending: just follow the link
      e.preventDefault();
      if (window.TWASetPassword) { TWASetPassword.open(info); return; }
      var sc = document.createElement('script'); sc.src = '/assets/twa-setpw.js?v=2'; sc.onload = function () { TWASetPassword.open(info); }; document.head.appendChild(sc);
    });
  }
  // Membership cards. Prices and plans come from Admin → Pricing (GET /api/pricing); PLANS above is the fallback.
  var ALERT = null;
  function alertHTML() { return ALERT ? '<p class="tj-alert"><b>Prices go up ' + esc(ALERT.date) + '.</b> ' + esc(ALERT.name) + ' moves from ' + money(ALERT.from) + ' to ' + money(ALERT.to) + ' ' + ALERT.per + '. Join now at ' + money(ALERT.from) + '.</p>' : ''; }
  function gridHTML() {
    return PLANS.map(function (p) {
      var perks = p.perks.length > 5 ? p.perks.slice(0, 4).concat(['And ' + (p.perks.length - 4) + ' more member benefits']) : p.perks;
      return '<div class="tj-plan' + (p.badge || p.featured ? ' feat' : '') + '">' + (p.badge ? '<span class="tj-badge">' + esc(p.badge) + '</span>' : '') +
        '<div class="tj-name">' + esc(p.name) + '</div><div class="tj-price"><b>' + money(p.price) + '</b><small>' + esc(p.per) + '</small></div>' +
        '<div class="tj-note">' + esc(p.note) + '</div><ul class="tj-perks">' + perks.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
        '<a class="tj-go" data-plan="' + esc(p.key) + '" href="membership-checkout.html?plan=' + encodeURIComponent(p.key) + '">Choose ' + esc(p.name) + ' <span aria-hidden="true">→</span></a></div>';
    }).join('');
  }
  function fdate(d) { return new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); }
  function applyPricing(j) {
    if (!j || !j.cards || !j.cards.length) return;
    ALERT = null;
    PLANS = j.cards.map(function (c) {
      var per = c.billing === 'once' ? 'one time' : '/ year', note = c.note;
      if (c.change) { if (!note) note = 'Goes to ' + money(c.change.price) + (c.billing === 'once' ? '' : ' a year') + ' on ' + fdate(c.change.date); if (!ALERT) ALERT = { name: c.name, from: c.price, to: c.change.price, date: fdate(c.change.date), per: c.billing === 'once' ? '' : 'a year' }; }
      if (!note && c.kind === 'package' && c.partnerName) note = 'Includes ' + c.partnerName + ' membership';
      return { key: c.key, name: c.name, price: c.price, per: per, badge: c.badge, featured: c.featured, note: note || '', perks: c.perks || [], kind: c.kind, partnerName: c.partnerName, partnerLogo: c.partnerLogo, split: c.split || null };
    });
    if (!PLANS.some(function (p) { return p.key === chosen; })) chosen = PLANS[0].key;
    if (!ov) return;
    var g = ov.querySelector('#tj-grid'); g.innerHTML = gridHTML(); g.style.gridTemplateColumns = PLANS.length <= 4 ? 'repeat(' + PLANS.length + ',1fr)' : 'repeat(auto-fit,minmax(220px,1fr))';
    ov.querySelector('#tj-alertw').innerHTML = alertHTML();
  }
  var pricingLoaded = false;
  function loadPricing() { if (pricingLoaded) return; pricingLoaded = true; fetch('/api/pricing', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(applyPricing).catch(function () {}); }
  function build() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    ov = document.createElement('div'); ov.className = 'tj-ov'; ov.hidden = true;
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'tj-title');
    ov.innerHTML = '<div class="tj-box"><button class="tj-x" type="button" aria-label="Close">×</button><div class="tj-clip"><div class="tj-track"><section class="tj-pane" id="tj-p1">' +
      '<div class="tj-head"><div class="tj-eyebrow">Join the TWA</div><h2 id="tj-title">Choose your <em>membership.</em></h2><p>Every membership includes voting privileges, member-only resources and Industry Partner member benefits.</p></div>' +
      '<div id="tj-alertw">' + alertHTML() + '</div>' +
      '<div class="tj-grid" id="tj-grid">' + gridHTML() + '</div>' +
      '<p class="tj-foot">Already a member? <a href="member-login.html">Sign in</a></p></section>' +
      '<section class="tj-pane tj-hy" id="tj-p2" aria-labelledby="hy-title" inert>' +
        '<button class="tj-back" type="button">← Change membership</button>' +
        '<div class="cx-panel"><div class="cx-top"><img src="assets/twa-texas-logo.png" alt="Texas Wagyu Association"><div class="cx-kick">Global conference · AWA × TWA</div></div>' +
          '<div class="cx-main"><div class="cx-left">' +
            '<h2 id="hy-title">Meet the world\'s Wagyu industry <em>in Texas.</em></h2>' +
            '<p class="cx-lead">WagyuConX 2027 brings breeders, producers, feedlots, brands, processors, chefs, researchers and international buyers together in Fort Worth. Add yourself to the delegate list and be first to know when registration opens.</p>' +
            '<div class="cx-deal"><b>WagyuConX 2027</b><div class="cx-when">Fort Worth, Texas · Dates to be announced</div><span class="cx-pill">No charge today · Members hear first</span></div>' +
            '<a class="cx-yes" id="hy-yes" href="#">Sign me up for WagyuConX <span aria-hidden="true">→</span></a>' +
            '<a class="hy-no" id="hy-no" href="#">No thanks, continue to checkout</a>' +
          '</div>' +
          '<div class="cx-card"><div class="cx-photo" role="img" aria-label="WagyuConX 2027"><span>Fort Worth, Texas · 2027</span></div>' +
            '<ul class="cx-list"><li><i>◎</i><span><b>Global delegates.</b> The world\'s luxury beef industry under one roof.</span></li><li><i>★</i><span><b>Includes The Big Texas Sale,</b> presented by Stud Wagyu Auction.</span></li><li><i>✓</i><span><b>Delegate registration.</b> Pricing and dates to be announced; we\'ll email you first.</span></li></ul>' +
            '<p class="cx-by">Presented by the Australian Wagyu Association and the Texas Wagyu Association.</p></div>' +
        '</div>' +
          '<div class="cx-opts" id="cx-opts" aria-live="polite"><h2>Choose your WagyuConX options</h2><p>Delegate registration is free to reserve today; we\'ll email you when pricing and dates are announced. Partnerships are charged with your membership.</p><div id="cx-list"><p class="cx-load">Loading options…</p></div>' +
            '<div class="cx-bar"><button class="hy-no" id="cx-back" type="button" style="border:0;background:none;cursor:pointer">← Back</button><span class="cx-tot">Added to today: <b id="cx-total">$0</b></span><a class="cx-yes" id="cx-go" href="#">Continue to checkout <span aria-hidden="true">→</span></a></div></div>' +
        '</div>' +
        '<div class="tj-promo" id="tj-promo" hidden aria-live="polite"></div>' +
      '</section>' +
      '<section class="tj-pane tj-co" id="tj-p3" aria-labelledby="co-title" inert>' +
        '<button class="tj-back co-back" type="button">← Back</button>' +
        '<div class="co-wrap"><div class="co-sum" id="co-sum"></div>' +
          '<form class="co-pay" id="co-form" novalidate autocomplete="off"><h3 id="co-title">Complete your membership</h3>' +
            '<p class="co-note"><b>Preview:</b> payments aren\'t connected yet, so no card is charged. A test card is filled in; please don\'t enter real card details.</p>' +
            '<div class="co-two"><div class="co-f"><label for="co-name">Full name</label><input class="co-in" id="co-name" autocomplete="name"></div><div class="co-f"><label for="co-email">Email</label><input class="co-in" id="co-email" type="email" autocomplete="email"></div></div>' +
            '<div class="co-f"><label for="co-num">Card information</label><div class="co-card"><div class="co-num"><input class="co-in" id="co-num" inputmode="numeric" placeholder="1234 1234 1234 1234" maxlength="19" autocomplete="off"><span class="co-brands" aria-hidden="true"><i>VISA</i><i>MC</i><i>AMEX</i></span></div><div class="co-card-row"><input class="co-in" id="co-exp" inputmode="numeric" placeholder="MM / YY" maxlength="7" autocomplete="off" aria-label="Expiration date"><input class="co-in" id="co-cvc" inputmode="numeric" placeholder="CVC" maxlength="4" autocomplete="off" aria-label="Security code"></div></div></div>' +
            '<div class="co-two"><div class="co-f"><label for="co-country">Country</label><select class="co-in" id="co-country"><option>United States</option><option>Canada</option><option>Mexico</option><option>Australia</option><option>Other</option></select></div><div class="co-f"><label for="co-zip">ZIP / postal code</label><input class="co-in" id="co-zip" autocapitalize="characters" maxlength="10" autocomplete="postal-code"></div></div>' +
            '<p class="co-err" id="co-err" role="alert"></p>' +
            '<button class="co-btn" id="co-btn" type="submit">Pay</button>' +
            '<p class="co-secure"><span aria-hidden="true">🔒</span> Payments processed securely by <b>stripe</b></p>' +
          '</form>' +
          '<div class="co-done" id="co-done" hidden><div class="co-check" aria-hidden="true">✓</div><h3>Welcome to the TWA!</h3><p id="co-done-msg"></p>' +
            '<div class="dn-steps"><div class="dn-h">What\'s next</div>' +
              '<div class="dn-step"><span class="dn-ic" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg></span><div><b>Check your email</b><span id="dn-email"></span></div></div>' +
              '<div class="dn-step dn-awa" id="co-awa" hidden><span class="dn-ic dn-logo"><img src="assets/sponsors/logo-02.png" alt="Australian Wagyu Association"></span><div><b id="dn-awa-h">Watch for your Australian Wagyu Association email</b><span id="dn-awa"></span></div></div>' +
              '<div class="dn-step dn-cx" id="co-cx" hidden><span class="dn-ic" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg></span><div><b id="co-cx-t">You\'re on the WagyuConX 2027 list</b><span id="co-cx-s"></span><div class="dn-chips" id="dn-chips"></div><a href="events.html#connection">Event details →</a></div></div>' +
              '<div class="co-hyok" id="co-hyok" hidden></div>' +
              '<div class="dn-step dn-pw"><span class="dn-ic" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span><div><b>Create your member password</b><span>One last step: set a password so you can sign in to your member dashboard.</span></div></div>' +
            '</div>' +
            '<a class="tj-go co-done-btn" id="co-close" href="member-dashboard.html">Create my password &amp; go to my dashboard <span aria-hidden="true">→</span></a>' +
            '<p class="co-prev">Preview: no card was charged. TWA staff will confirm your membership.</p></div>' +
        '</div>' +
      '</section></div></div></div>';
    document.body.appendChild(ov);
    ov.querySelector('.tj-x').addEventListener('click', close);
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    ov.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('.tj-go[data-plan]'); if (!a) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault(); chosen = a.getAttribute('data-plan'); if (CX_OFF) { cxOn = false; afterCx(); } else slide(2);
    });
    loadPricing();
    ov.querySelector('#tj-p2 .tj-back').addEventListener('click', function () { if (prIdx > 0) { prIdx--; showPromo(); } else if (prIdx === 0) { hidePromo(); if (CX_OFF) slide(1); } else slide(1); });
    ov.querySelector('#hy-yes').addEventListener('click', function (e) { e.preventDefault(); cxOpen(); });
    ov.querySelector('#cx-list').addEventListener('change', cxSum);
    ov.querySelector('#cx-back').addEventListener('click', function () { ov.querySelector('.cx-panel').classList.remove('opts'); });
    ov.querySelector('#cx-go').addEventListener('click', function (e) { e.preventDefault(); cxSum(); cxOn = true; afterCx(); });
    ov.querySelector('#hy-no').addEventListener('click', function (e) { e.preventDefault(); cxOn = false; afterCx(); });
    ov.querySelector('#tj-promo').addEventListener('click', function (e) { // a partner promotion's yes / no
      var y = e.target.closest('[data-tp-yes]'), n = e.target.closest('[data-tp-no]'); if (!y && !n) return;
      var p = PROMOS[prIdx]; if (y && p && p.action === 'link' && p.link) window.open(p.link, '_blank', 'noopener'); // TWA banner with a link: open it alongside and carry on to checkout
      if (y && p && p.offer) { var ids = cartIds(); if (ids.indexOf(p.offer.id) < 0) { ids.push(p.offer.id); setCart(ids); } OFFERS = null; }
      if (prIdx < PROMOS.length - 1) { prIdx++; showPromo(); } else toCheckout(false);
    });
    wireCheckout();
    document.addEventListener('keydown', function (e) {
      if (ov.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') { var f = [].filter.call(ov.querySelectorAll('button,a'), function (el) { return !el.closest('[inert]'); }), first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } }
    });
  }
  function open(m) {
    OFFERS = null; // re-read the Member Benefits cart each time the pop-up opens
    if (!ov) build();
    payCfg();
    mode = /^(join|return|renew)$/.test(m || '') ? m : '';
    var w = ov.querySelector('#hy-web'); if (w) w.checked = false;
    prIdx = -1; hidePromo(true); loadPromos(); cxOn = false; cxItems = []; cxTotal = 0; cxRef = ''; var cxp = ov.querySelector('.cx-panel'); if (cxp) cxp.classList.remove('opts');
    if (ov.querySelector('#co-form')) { ov.querySelector('#co-form').reset(); ov.querySelectorAll('.co-in.bad').forEach(function (x) { x.classList.remove('bad'); }); }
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
  try { if (new URLSearchParams(location.search).get('join') === '1') { var go = function () { open(); }; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go(); } } catch (e) {}
})();
