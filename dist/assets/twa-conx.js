/* WagyuConX 2027 partnership pop-up: a store of the prospectus packages with a cart and a request form,
   plus "Learn more": the whole store slides left to an animated, page-by-page tour of the prospectus.
   Open it with TWAConx.open(), any element with [data-conx-partners], or a link ending ?conx=partners.
   Requests go to /api/conx/request (no payment here; staff confirm and invoice). Prices: 2027 prospectus. */
(function () {
  'use strict';
  if (window.TWAConx) return;

  // ---------- catalogue (matches lib/conx.js) ----------
  var ANNUAL_ALL = ['Website banner on WagyuConX, AWA & TWA sites', 'eDM newsletter placements (AWA & TWA)', 'Wagyu Update magazine ad', 'Big Texas Sale catalogue ad', 'Delegate registrations', 'Social media mentions', 'Trade site', 'Satchel insert', 'Program ad'];
  var ITEMS = [
    { id: 'cattlemans-dinner', group: 'signature', name: "Cattleman's Dinner", full: "Cattleman's Dinner Partner", price: 15000, line: 'The headline evening of WagyuConX — your name on it.',
      perks: ['Exclusive naming rights', 'Prominent event branding', 'Welcome remarks opportunity', 'Premium activation opportunities', 'VIP table for four', 'Four delegate registrations', 'Extensive marketing & promotion', 'Highest-level partner recognition', 'All Gold Annual Partner benefits'] },
    { id: 'welcome-function', group: 'signature', name: 'Welcome Function', full: 'Welcome Function Partner', price: 12000, line: 'Open WagyuConX and greet every delegate first.',
      perks: ['Exclusive naming rights', 'Welcome address opportunity', 'Four delegate registrations', 'Extensive pre-event promotion', 'Premium recognition throughout the event', 'All Gold Annual Partner benefits'] },
    { id: 'gold', group: 'annual', tier: 'gold', name: 'Gold', full: 'Gold Annual Partner', price: 10000, line: 'The premier annual partnership.',
      stats: { banner: 12, edm: 6, regs: 4, social: 3 }, perks: ['Website banner · 12 months', '6 eDM newsletter placements', 'Full-page Wagyu Update magazine ad', 'Full-page Big Texas Sale catalogue ad', '4 delegate registrations', '3 social media mentions', '10×20 trade site', 'Satchel insert', 'Full-page program ad'] },
    { id: 'silver', group: 'annual', tier: 'silver', name: 'Silver', full: 'Silver Annual Partner', price: 7000, line: 'Exposure across WagyuConX and AWA channels.',
      stats: { banner: 6, edm: 4, regs: 3, social: 2 }, perks: ['Website banner · 6 months', '4 eDM newsletter placements', '½-page Wagyu Update magazine ad', '½-page Big Texas Sale catalogue ad', '3 delegate registrations', '2 social media mentions', '10×10 trade site', 'Satchel insert', '½-page program ad'] },
    { id: 'bronze', group: 'annual', tier: 'bronze', name: 'Bronze', full: 'Bronze Annual Partner', price: 4000, line: 'Year-round visibility to build on.',
      stats: { banner: 3, edm: 2, regs: 2, social: 1 }, perks: ['Website banner · 3 months', '2 eDM newsletter placements', '¼-page Wagyu Update magazine ad', '¼-page Big Texas Sale catalogue ad', '2 delegate registrations', '1 social media mention', 'Logo in the program'] },
    { id: 'lounge', group: 'conference', icon: 'lounge', name: 'Lounge', full: 'Lounge Partner', price: 6000, line: 'A premium destination where meaningful conversations happen.', perks: ['2 delegate registrations', '1 social media mention', '½-page Big Texas Sale catalogue ad', '10×10 trade site', 'Satchel insert', 'Logo in the program'] },
    { id: 'morning-break', group: 'conference', icon: 'coffee', name: 'Morning Break', full: 'Morning Break Partner', price: 5000, line: 'Fuel the conversations that drive the industry forward.', perks: ['5-minute speaking slot', '2 delegate registrations', '1 social media mention', '½-page Big Texas Sale catalogue ad', '10×10 trade site', 'Satchel insert', 'Logo in the program'] },
    { id: 'lunch-break', group: 'conference', icon: 'lunch', name: 'Lunch Break', full: 'Lunch Break Partner', price: 5000, line: 'Own one of the most valuable networking moments.', perks: ['5-minute speaking slot', '2 delegate registrations', '1 social media mention', '½-page Big Texas Sale catalogue ad', '10×10 trade site', 'Satchel insert', 'Logo in the program'] },
    { id: 'charging-station', group: 'conference', icon: 'bolt', name: 'Charging Station', full: 'Charging Station Partner', price: 5000, line: 'Keep delegates connected with your brand in hand.', perks: ['2 delegate registrations', '1 social media mention', '½-page Big Texas Sale catalogue ad', '10×10 trade site', 'Satchel insert', 'Logo in the program'] },
    { id: 'lanyard', group: 'conference', icon: 'badge', name: 'Lanyard', full: 'Lanyard Partner', price: 2000, line: 'Visible on every delegate, all event long.', perks: ['Your brand on every lanyard', '2 delegate registrations', '1 social media mention', '½-page Big Texas Sale catalogue ad', '10×10 trade site', 'Logo in the program'] },
    { id: 'event-meat', group: 'conference', icon: 'steak', name: 'Event Meat', full: 'Event Meat Partner', price: null, line: 'Put your product at the centre of the culinary experience.', perks: ['Supply the event’s Wagyu (in-kind)', '2 delegate registrations', '1 social media mention', '½-page Big Texas Sale catalogue ad', '10×10 trade site', 'Satchel insert', 'Logo in the program'] },
  ];
  var BY = {}; ITEMS.forEach(function (x) { BY[x.id] = x; });
  var GROUPS = [['all', 'All'], ['signature', 'Signature'], ['annual', 'Annual'], ['conference', 'Conference']];
  var CART_KEY = 'twa-conx-cart';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return n == null ? 'In-kind' : '$' + Number(n).toLocaleString('en-US'); }
  var ICON = {
    coffee: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 3c0 1.5 1 1.5 1 3M12 3c0 1.5 1 1.5 1 3"/>',
    lunch: '<path d="M7 3v8M5 3v4a2 2 0 0 0 4 0V3M7 11v10"/><path d="M17 3c-2 2-2.5 5-2.5 8H17v10"/>',
    badge: '<path d="M8 2h8l-1 6H9z"/><rect x="6" y="8" width="12" height="13" rx="2"/><circle cx="12" cy="13" r="2"/><path d="M9 18h6"/>',
    steak: '<path d="M4 13c0-5 4-8 9-8s7 3 7 6-2 4-4 5-3 4-7 4-5-2-5-7z"/><circle cx="14" cy="10" r="2"/>',
    lounge: '<path d="M4 12V9a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3"/><path d="M3 12h18v5H3z"/><path d="M5 17v2M19 17v2"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
  };
  function ico(n, cls) { return '<svg class="' + (cls || 'cx-ic') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[n] + '</svg>'; }
  function mark(big) {
    return '<div class="cx-mark' + (big ? ' big' : '') + '" aria-label="WagyuConX"><span class="w">WAGYU</span><span class="c">CON<i class="x"><b></b><b></b></i></span></div>';
  }

  // ---------- styles ----------
  var css = document.createElement('style');
  css.textContent = [
    '.cx-ov{position:fixed;inset:0;z-index:2147483647;width:100%;height:100%;max-width:none;max-height:none;margin:0;border:0;overflow:visible;display:grid;place-items:center;padding:18px;background:rgba(14,5,14,.7);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);opacity:0;transition:opacity .35s;font-family:"DM Sans",system-ui,-apple-system,Arial,sans-serif;color:#f7eef5}',
    '.cx-ov::backdrop{background:transparent}.cx-ov.in{opacity:1}.cx-ov *{box-sizing:border-box}',
    '.cx-dlg{position:relative;width:min(1200px,100%);height:min(860px,calc(100vh - 36px));border-radius:24px;overflow:hidden;background:#1d0b1c;box-shadow:0 40px 120px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.06) inset;transform:translateY(24px) scale(.98);transition:transform .5s cubic-bezier(.2,.9,.2,1)}',
    '.cx-ov.in .cx-dlg{transform:none}',
    '.cx-x{position:absolute;top:14px;right:14px;z-index:20;width:40px;height:40px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:#fff;font-size:22px;line-height:1;cursor:pointer;transition:background .2s,transform .2s}.cx-x:hover{background:#b0167a;transform:rotate(90deg)}',
    '.cx-track{display:flex;width:200%;height:100%;transition:transform .9s cubic-bezier(.75,0,.2,1)}.cx-track.story{transform:translateX(-50%)}',
    '.cx-pane{flex:0 0 50%;width:50%;min-width:0;height:100%;position:relative;overflow:hidden}',
    // brand
    '.cx-mark{display:inline-flex;flex-direction:column;line-height:.86;font-weight:900;letter-spacing:.02em}.cx-mark .w{color:#fff;font-size:15px;letter-spacing:.08em}.cx-mark .c{display:flex;align-items:center;font-size:34px;background:linear-gradient(100deg,#a8823a,#f4dc94 40%,#c49a48 70%,#f0d58a);-webkit-background-clip:text;background-clip:text;color:transparent}',
    '.cx-mark .x{position:relative;display:inline-block;width:.78em;height:.86em;margin-left:.04em}.cx-mark .x b{position:absolute;left:44%;top:-8%;width:20%;height:116%;border-radius:2px}.cx-mark .x b:first-child{background:linear-gradient(#e0b8f0,#c91d8c);transform:rotate(32deg)}.cx-mark .x b:last-child{background:linear-gradient(#f4dc94,#b98d3f);transform:rotate(-32deg)}',
    '.cx-mark.big .w{font-size:clamp(26px,4vw,48px)}.cx-mark.big .c{font-size:clamp(64px,10vw,128px)}',
    // store
    '.cx-store{display:grid;grid-template-columns:minmax(0,1fr) 330px;grid-template-rows:minmax(0,1fr);height:100%}',
    '.cx-main{display:flex;flex-direction:column;min-width:0;min-height:0;height:100%}',
    '.cx-hero{position:relative;flex:none;padding:26px 30px 18px;background:linear-gradient(115deg,#2a1426 0%,#2a1426 52%,rgba(42,20,38,.55) 75%,rgba(42,20,38,.1)),url(/assets/wagyuconx-2027.webp) right center/cover no-repeat;border-bottom:1px solid rgba(255,255,255,.07)}',
    '.cx-hero:after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:3px;background:linear-gradient(90deg,#b0167a,#f0d58a,#b0167a);background-size:200% 100%;animation:cxShine 6s linear infinite}',
    '@keyframes cxShine{to{background-position:200% 0}}',
    '.cx-hero .meta{margin:10px 0 0;font-size:11px;font-weight:800;letter-spacing:.18em;text-transform:uppercase;color:#e7b6d8}.cx-hero h2{margin:6px 0 0;font:400 clamp(20px,2.4vw,28px)/1.15 "DM Serif Display",Georgia,serif;color:#fff;max-width:520px}',
    '.cx-learn{position:absolute;right:26px;bottom:20px;display:inline-flex;align-items:center;gap:10px;padding:12px 18px 12px 20px;border:1px solid rgba(240,213,138,.7);border-radius:999px;background:rgba(29,11,28,.55);color:#f4dc94;font:800 12px/1 \"DM Sans\",system-ui,Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;cursor:pointer;backdrop-filter:blur(4px);transition:all .25s}',
    '.cx-learn:hover{background:#f0d58a;color:#2a1426}.cx-learn span{display:inline-block;transition:transform .25s}.cx-learn:hover span{transform:translateX(4px)}',
    '.cx-tabs{flex:none;display:flex;gap:6px;padding:14px 30px 4px;overflow-x:auto}.cx-tab{flex:none;padding:8px 14px;border:1px solid rgba(255,255,255,.14);border-radius:999px;background:none;color:#d9c3d4;font:700 12px \"DM Sans\",system-ui,Arial,sans-serif;cursor:pointer;transition:all .2s}.cx-tab:hover{border-color:#e7b6d8;color:#fff}.cx-tab.on{background:#b0167a;border-color:#b0167a;color:#fff}',
    '.cx-grid{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:14px 30px 30px;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:14px;align-content:start;scrollbar-width:thin;scrollbar-color:#5b3a52 transparent}',
    '.cx-sec{grid-column:1/-1;display:flex;align-items:baseline;gap:12px;margin:10px 0 -2px;font:400 22px "DM Serif Display",Georgia,serif;color:#fff}.cx-sec small{font:600 12px "DM Sans",sans-serif;color:#a98aa1}',
    '.cx-card{position:relative;display:flex;flex-direction:column;padding:18px 18px 16px;border-radius:16px;background:linear-gradient(160deg,rgba(255,255,255,.07),rgba(255,255,255,.025));border:1px solid rgba(255,255,255,.09);transition:transform .25s,box-shadow .25s,border-color .25s;animation:cxCardIn .55s both cubic-bezier(.2,.9,.2,1);animation-delay:calc(var(--i,0)*45ms)}',
    '@keyframes cxCardIn{from{opacity:0;transform:translateY(16px) scale(.98)}}',
    '.cx-card:hover{transform:translateY(-3px);box-shadow:0 18px 40px rgba(0,0,0,.35);border-color:rgba(240,213,138,.35)}',
    '.cx-card.in-cart{border-color:#d43b9c;box-shadow:0 0 0 1px #d43b9c inset}',
    '.cx-card .tag{align-self:flex-start;margin-bottom:10px;padding:4px 9px;border-radius:999px;font-size:10px;font-weight:900;letter-spacing:.14em;text-transform:uppercase;background:rgba(176,22,122,.22);color:#f2a7d7}',
    '.cx-card[data-tier=gold] .tag{background:linear-gradient(90deg,#c49a48,#f4dc94);color:#3a2408}.cx-card[data-tier=silver] .tag{background:linear-gradient(90deg,#9aa3ad,#e7ebef);color:#22282e}.cx-card[data-tier=bronze] .tag{background:linear-gradient(90deg,#9a5b2d,#e0a46e);color:#2b1406}',
    '.cx-card{grid-column:span 2}.cx-card.sig{grid-column:span 3;background:linear-gradient(135deg,rgba(176,22,122,.35),rgba(42,20,38,.6) 60%),url(/assets/cx-people.webp) right center/cover;min-height:220px}@media(max-width:1180px){.cx-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.cx-card,.cx-card.sig{grid-column:span 1}}@media(max-width:620px){.cx-grid{grid-template-columns:1fr}}',
    '.cx-card.sig.alt{background:linear-gradient(135deg,rgba(176,22,122,.35),rgba(42,20,38,.65) 60%),url(/assets/cx-steak.webp) right center/cover}',
    '.cx-card h3{margin:0;font:400 23px/1.1 "DM Serif Display",Georgia,serif;color:#fff}.cx-card .ln{margin:6px 0 12px;color:#d9c3d4;font-size:13px;line-height:1.45}',
    '.cx-card .pr{margin-top:auto;display:flex;align-items:baseline;gap:6px;font:800 26px \"DM Sans\",system-ui,Arial,sans-serif;color:#f4dc94}.cx-card .pr small{font-size:11px;font-weight:700;color:#a98aa1;letter-spacing:.06em}',
    '.cx-perks{list-style:none;margin:0 0 12px;padding:0;display:grid;gap:5px;font-size:12.5px;color:#eadbe6}.cx-perks li{display:flex;gap:7px;align-items:flex-start}.cx-perks .cx-ic{flex:none;width:14px;height:14px;margin-top:1px;color:#e46bb8}.cx-perks li.more{display:none}.cx-card.open .cx-perks li.more{display:flex}',
    '.cx-row{display:flex;gap:8px;align-items:center;margin-top:12px}.cx-add{flex:1;padding:11px 12px;border:0;border-radius:999px;background:#b0167a;color:#fff;font:800 11.5px/1 \"DM Sans\",system-ui,Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase;cursor:pointer;transition:background .2s,transform .15s}.cx-add:hover{background:#c91d8c}.cx-add:active{transform:scale(.97)}',
    '.cx-card.in-cart .cx-add{background:#f0d58a;color:#2a1426}',
    '.cx-more{padding:10px 12px;border:1px solid rgba(255,255,255,.18);border-radius:999px;background:none;color:#e7d6e2;font:700 11.5px \"DM Sans\",system-ui,Arial,sans-serif;cursor:pointer}.cx-more:hover{border-color:#fff;color:#fff}',
    // cart
    '.cx-cart{display:flex;flex-direction:column;height:100%;background:#150714;border-left:1px solid rgba(255,255,255,.07);padding:68px 20px 20px}',
    '.cx-cart h4{margin:0 0 4px;font:400 24px "DM Serif Display",Georgia,serif;color:#fff}.cx-cart .sub{margin:0 0 14px;color:#a98aa1;font-size:12px}',
    '.cx-lines{flex:1;overflow-y:auto;margin:0 -6px;padding:0 6px}.cx-line{display:flex;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid rgba(255,255,255,.07);animation:cxLine .35s both}@keyframes cxLine{from{opacity:0;transform:translateX(16px)}}',
    '.cx-line b{display:block;font-size:13px;color:#fff}.cx-line small{color:#a98aa1;font-size:11.5px}.cx-line .amt{margin-left:auto;font-weight:800;color:#f4dc94;font-size:13px;white-space:nowrap}.cx-line button{border:0;background:none;color:#a98aa1;font-size:18px;cursor:pointer;padding:0 2px}.cx-line button:hover{color:#ff7ab8}',
    '.cx-empty{margin:24px 0;padding:20px;border:1px dashed rgba(255,255,255,.15);border-radius:14px;color:#a98aa1;font-size:13px;line-height:1.5;text-align:center}',
    '.cx-tot{display:flex;justify-content:space-between;align-items:baseline;margin:14px 0 4px;font-size:13px;color:#d9c3d4}.cx-tot b{font-size:26px;color:#fff}.cx-tot b.bump{animation:cxBump .4s}@keyframes cxBump{40%{transform:scale(1.12);color:#f4dc94}}',
    '.cx-regs{margin:0 0 12px;font-size:12px;color:#e7b6d8}',
    '.cx-go{width:100%;padding:15px;border:0;border-radius:999px;background:linear-gradient(90deg,#b0167a,#d43b9c);color:#fff;font:900 12px/1 \"DM Sans\",system-ui,Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;cursor:pointer;box-shadow:0 10px 26px rgba(176,22,122,.45);transition:filter .2s,transform .2s}.cx-go:hover{filter:brightness(1.1);transform:translateY(-1px)}.cx-go:disabled{opacity:.45;cursor:default;transform:none;box-shadow:none}',
    '.cx-fine{margin:10px 0 0;font-size:11px;line-height:1.45;color:#8d7086}',
    '.cx-form{display:grid;gap:9px}.cx-form label{display:grid;gap:4px;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#c7a9bf}.cx-form input,.cx-form textarea{width:100%;padding:10px 12px;border:1px solid rgba(255,255,255,.16);border-radius:10px;background:rgba(255,255,255,.05);color:#fff;font:14px \"DM Sans\",system-ui,Arial,sans-serif;text-transform:none;letter-spacing:0}.cx-form textarea{min-height:64px;resize:vertical}.cx-form input:focus,.cx-form textarea:focus{outline:none;border-color:#e46bb8;background:rgba(255,255,255,.08)}',
    '.cx-err{min-height:16px;margin:2px 0 0;color:#ff8cc4;font-size:12px;font-weight:700}.cx-back{margin-top:8px;border:0;background:none;color:#c7a9bf;font:700 12px \"DM Sans\",system-ui,Arial,sans-serif;cursor:pointer;text-decoration:underline}',
    '.cx-done{margin:40px 0 0;text-align:center}.cx-done .ring{width:74px;height:74px;margin:0 auto 14px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle,#d43b9c,#8e1262);animation:cxPop .6s cubic-bezier(.2,1.6,.4,1) both}.cx-done .ring .cx-ic{width:36px;height:36px;color:#fff;stroke-width:3;stroke-dasharray:30;stroke-dashoffset:30;animation:cxDraw .5s .35s forwards}',
    '@keyframes cxPop{from{transform:scale(0)}}@keyframes cxDraw{to{stroke-dashoffset:0}}',
    '.cx-done h4{font-size:26px}.cx-done p{color:#d9c3d4;font-size:13px;line-height:1.55}',
    '.cx-conf{position:absolute;inset:0;pointer-events:none;z-index:30}',
    '@media(max-width:860px){.cx-store{grid-template-columns:minmax(0,1fr)}.cx-cart{position:absolute;left:0;right:0;bottom:0;height:auto;max-height:76%;padding:14px 18px 16px;border-left:0;border-top:1px solid rgba(255,255,255,.1);border-radius:18px 18px 0 0;box-shadow:0 -20px 40px rgba(0,0,0,.4);transform:translateY(calc(100% - 64px));transition:transform .4s;z-index:5}.cx-cart.up{transform:none}.cx-grid{padding-bottom:90px}.cx-learn{position:static;margin-top:14px}.cx-cartbar{display:flex!important}}',
    '.cx-cartbar{display:none;align-items:center;justify-content:space-between;gap:10px;margin:-2px 0 10px;border:0;background:none;color:#fff;font:800 14px \"DM Sans\",system-ui,Arial,sans-serif;cursor:pointer;width:100%;padding:6px 0}.cx-cartbar i{font-style:normal;color:#f4dc94}',
    // story
    '.cx-story{position:relative;height:100%;background:#1d0b1c}',
    '.cx-pages{position:absolute;inset:0}',
    '.cx-pg{position:absolute;inset:0;padding:64px 90px 100px;display:flex;flex-direction:column;justify-content:safe center;visibility:hidden;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#5b3a52 transparent}',
    '.cx-pg.on{visibility:visible}',
    '.cx-pg .bg{position:absolute;inset:-4%;background-size:cover;background-position:center;opacity:0;transform:scale(1.12);transition:opacity 1.2s,transform 9s ease-out}.cx-pg.on .bg{opacity:var(--o,.35);transform:scale(1)}',
    '.cx-pg [data-a]{opacity:0;transform:translateY(28px);transition:none}',
    '.cx-pg.on [data-a]{animation:cxUp .8s cubic-bezier(.2,.9,.2,1) both;animation-delay:calc(var(--d,0)*1ms + 250ms)}',
    '.cx-pg.on [data-a=left]{animation-name:cxLeft}.cx-pg.on [data-a=right]{animation-name:cxRight}.cx-pg.on [data-a=pop]{animation-name:cxPopIn;animation-timing-function:cubic-bezier(.2,1.5,.4,1)}.cx-pg.on [data-a=flip]{animation-name:cxFlip}.cx-pg.on [data-a=fade]{animation-name:cxFade}.cx-pg.on [data-a=grow]{animation-name:cxGrow}',
    '@keyframes cxUp{from{opacity:0;transform:translateY(28px)}to{opacity:1;transform:none}}@keyframes cxLeft{from{opacity:0;transform:translateX(-60px)}to{opacity:1;transform:none}}@keyframes cxRight{from{opacity:0;transform:translateX(60px)}to{opacity:1;transform:none}}',
    '@keyframes cxPopIn{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:none}}@keyframes cxFlip{from{opacity:0;transform:perspective(800px) rotateY(-80deg)}to{opacity:1;transform:none}}@keyframes cxFade{from{opacity:0}to{opacity:1}}@keyframes cxGrow{from{opacity:0;transform:scaleY(0)}to{opacity:1;transform:none}}',
    '.cx-pg.exit-l{visibility:visible;animation:cxOutL .55s cubic-bezier(.6,0,.4,1) forwards}.cx-pg.exit-r{visibility:visible;animation:cxOutR .55s cubic-bezier(.6,0,.4,1) forwards}',
    '@keyframes cxOutL{to{opacity:0;transform:translateX(-12%)}}@keyframes cxOutR{to{opacity:0;transform:translateX(12%)}}',
    '.cx-pg.on.from-r{animation:cxInR .7s cubic-bezier(.2,.9,.2,1) both}.cx-pg.on.from-l{animation:cxInL .7s cubic-bezier(.2,.9,.2,1) both}@keyframes cxInR{from{transform:translateX(8%)}}@keyframes cxInL{from{transform:translateX(-8%)}}',
    '.cx-kick{font-size:12px;font-weight:900;letter-spacing:.22em;text-transform:uppercase;color:#e46bb8}.cx-h{margin:10px 0 0;font:400 clamp(34px,5vw,64px)/1.02 "DM Serif Display",Georgia,serif;color:#fff;max-width:820px}.cx-h em{font-style:italic;background:linear-gradient(100deg,#c49a48,#f4dc94,#c49a48);-webkit-background-clip:text;background-clip:text;color:transparent}',
    '.cx-p{margin:16px 0 0;max-width:640px;color:#e3cfdd;font-size:clamp(15px,1.5vw,18px);line-height:1.6}',
    '.cx-rule{height:3px;width:140px;margin:22px 0 0;background:linear-gradient(90deg,#b0167a,#f0d58a);transform-origin:left}',
    '.cx-chips{display:flex;flex-wrap:wrap;gap:10px;margin-top:26px;max-width:900px}.cx-chip{padding:10px 16px;border-radius:999px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);font-size:14px;font-weight:600;color:#fff}.cx-chip:nth-child(3n){border-color:rgba(228,107,184,.5)}.cx-chip:nth-child(4n){border-color:rgba(240,213,138,.5)}',
    '.cx-pillars{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-top:30px}.cx-pil{position:relative;padding:22px 18px 20px;border-radius:16px;background:linear-gradient(180deg,rgba(176,22,122,.28),rgba(255,255,255,.03));border:1px solid rgba(255,255,255,.08);transform-origin:bottom}.cx-pil .n{font:900 44px/1 \"DM Sans\",system-ui,Arial,sans-serif;color:rgba(240,213,138,.25)}.cx-pil h3{margin:10px 0 6px;font:400 26px "DM Serif Display",Georgia,serif;color:#fff}.cx-pil p{margin:0;color:#dcc6d7;font-size:13.5px;line-height:1.5}',
    '.cx-two{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:26px}',
    '.cx-big{position:relative;padding:24px;border-radius:18px;overflow:hidden;background:linear-gradient(150deg,rgba(176,22,122,.55),rgba(29,11,28,.85) 65%);border:1px solid rgba(240,213,138,.25)}.cx-big .ph{position:absolute;inset:0;background-size:cover;background-position:center;opacity:.22}.cx-big>*{position:relative}',
    '.cx-big h3{margin:0;font:400 28px "DM Serif Display",Georgia,serif;color:#fff}.cx-big .num{margin:6px 0 12px;font:900 40px/1 \"DM Sans\",system-ui,Arial,sans-serif;color:#f4dc94}',
    '.cx-big ul{list-style:none;margin:0 0 16px;padding:0;display:grid;gap:5px;font-size:13px;color:#eadbe6}.cx-big li{display:flex;gap:8px}.cx-big .cx-ic{width:15px;height:15px;flex:none;color:#f0d58a}',
    '.cx-pg.on .cx-big li{animation:cxLeft .5s both;animation-delay:calc(var(--d,0)*1ms + 700ms)}',
    '.cx-tiers{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:24px}.cx-tier{padding:20px;border-radius:18px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1)}.cx-tier h3{margin:0;font:400 26px "DM Serif Display",Georgia,serif}.cx-tier[data-t=gold] h3{color:#f4dc94}.cx-tier[data-t=silver] h3{color:#e7ebef}.cx-tier[data-t=bronze] h3{color:#e0a46e}',
    '.cx-tier .num{font:900 30px/1.1 \"DM Sans\",system-ui,Arial,sans-serif;color:#fff;margin:4px 0 12px}',
    '.cx-bar{margin:9px 0 0;font-size:11.5px;color:#cdb5c7}.cx-bar div{display:flex;justify-content:space-between}.cx-bar i{display:block;height:7px;margin-top:4px;border-radius:9px;background:rgba(255,255,255,.08);overflow:hidden}.cx-bar i b{display:block;height:100%;width:0;border-radius:9px;background:linear-gradient(90deg,#b0167a,#f0d58a);transition:width 1.2s cubic-bezier(.2,.9,.2,1)}',
    '.cx-tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:24px}.cx-tile{padding:18px;border-radius:16px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);transform-origin:left center}.cx-tile .cx-ic{width:30px;height:30px;color:#f0d58a}.cx-tile h3{margin:8px 0 2px;font:400 21px "DM Serif Display",Georgia,serif;color:#fff}.cx-tile p{margin:0 0 10px;color:#d9c3d4;font-size:12.5px;line-height:1.45;min-height:36px}.cx-tile .num{font:900 20px \"DM Sans\",system-ui,Arial,sans-serif;color:#f4dc94}',
    '.cx-mini{margin-top:10px;padding:9px 14px;border:0;border-radius:999px;background:#b0167a;color:#fff;font:800 10.5px/1 \"DM Sans\",system-ui,Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase;cursor:pointer}.cx-mini.on{background:#f0d58a;color:#2a1426}',
    '.cx-logos{display:flex;gap:14px;flex-wrap:wrap;margin-top:28px}.cx-org{padding:16px 22px;border-radius:14px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);font-weight:800;color:#fff}.cx-org small{display:block;font-weight:600;color:#c7a9bf;font-size:12px;margin-top:2px}',
    '.cx-cta{margin-top:28px;display:flex;gap:12px;flex-wrap:wrap}.cx-cta .cx-go{width:auto;padding:16px 26px}',
    // story chrome
    '.cx-nav{position:absolute;left:0;right:0;bottom:0;z-index:10;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:18px 26px;background:linear-gradient(0deg,rgba(18,6,17,.95),rgba(18,6,17,0))}',
    '.cx-arr{width:52px;height:52px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:#fff;font-size:22px;cursor:pointer;transition:all .2s}.cx-arr:hover:not(:disabled){background:#b0167a;border-color:#b0167a;transform:scale(1.06)}.cx-arr:disabled{opacity:.25;cursor:default}',
    '.cx-dots{display:flex;gap:7px;align-items:center}.cx-dot{width:8px;height:8px;padding:0;border:0;border-radius:9px;background:rgba(255,255,255,.25);cursor:pointer;transition:all .35s}.cx-dot.on{width:30px;background:linear-gradient(90deg,#b0167a,#f0d58a)}',
    '.cx-pricebtn{padding:13px 20px;border:1px solid rgba(240,213,138,.7);border-radius:999px;background:none;color:#f4dc94;font:800 11.5px/1 \"DM Sans\",system-ui,Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;cursor:pointer;transition:all .2s}.cx-pricebtn:hover{background:#f0d58a;color:#2a1426}',
    '.cx-mid{display:flex;align-items:center;gap:16px}.cx-count{font-size:11px;font-weight:800;letter-spacing:.14em;color:#a98aa1}',
    '.cx-story .cx-carttag{position:absolute;top:20px;left:26px;z-index:10;padding:8px 14px;border-radius:999px;background:rgba(255,255,255,.08);font-size:12px;font-weight:800;color:#f4dc94;cursor:pointer;border:0}',
    '@media(max-width:860px){.cx-pg{padding:60px 22px 110px;justify-content:flex-start;overflow-y:auto}.cx-pillars,.cx-tiers,.cx-tiles,.cx-two{grid-template-columns:1fr}.cx-nav{padding:12px 14px}.cx-arr{width:44px;height:44px}.cx-pricebtn{padding:11px 14px;font-size:10px;white-space:nowrap}.cx-count,.cx-dots{display:none}}',
    '@media (prefers-reduced-motion:reduce){.cx-ov *{animation-duration:.01ms!important;transition-duration:.01ms!important}}',
  ].join('');
  document.head.appendChild(css);

  // ---------- cart ----------
  var cart = [];
  try { cart = JSON.parse(localStorage.getItem(CART_KEY) || '[]').filter(function (id) { return BY[id]; }); } catch (e) { cart = []; }
  function saveCart() { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {} }
  function inCart(id) { return cart.indexOf(id) >= 0; }
  function toggle(id) {
    var it = BY[id]; if (!it) return;
    if (inCart(id)) cart = cart.filter(function (x) { return x !== id; });
    else {
      if (it.group === 'annual') cart = cart.filter(function (x) { return BY[x].group !== 'annual'; }); // one annual tier
      cart.push(id);
    }
    saveCart(); refresh(true);
  }
  function total() { return cart.reduce(function (s, id) { return s + (BY[id].price || 0); }, 0); }
  function regs() {
    return cart.reduce(function (s, id) { var p = BY[id].perks.join(' '); var m = p.match(/(\d+|Four) delegate/i); return s + (m ? (m[1] === 'Four' ? 4 : +m[1]) : 0); }, 0);
  }

  // ---------- markup ----------
  var ov, dlg, track, grid, filter = 'all', page = 0, cartStage = 'list';
  function perkList(it, limit) {
    return '<ul class="cx-perks">' + it.perks.map(function (p, i) { return '<li' + (limit && i >= limit ? ' class="more"' : '') + '>' + ico('check') + '<span>' + esc(p) + '</span></li>'; }).join('') + '</ul>';
  }
  function card(it, i) {
    var sig = it.group === 'signature';
    var tag = sig ? 'Signature' : it.group === 'annual' ? it.name + ' · Annual' : 'Conference';
    return '<article class="cx-card' + (sig ? ' sig' + (it.id === 'welcome-function' ? ' alt' : '') : '') + (inCart(it.id) ? ' in-cart' : '') + '" data-id="' + it.id + '"' + (it.tier ? ' data-tier="' + it.tier + '"' : '') + ' style="--i:' + i + '">' +
      '<span class="tag">' + esc(tag) + '</span><h3>' + esc(it.group === 'annual' ? it.full : it.full) + '</h3><p class="ln">' + esc(it.line) + '</p>' +
      perkList(it, 4) +
      '<div class="pr">' + money(it.price) + (it.price != null ? '<small>' + (it.group === 'annual' ? '/ YEAR' : 'PARTNERSHIP') + '</small>' : '<small>SUPPLY THE WAGYU</small>') + '</div>' +
      '<div class="cx-row"><button type="button" class="cx-add" data-add="' + it.id + '">' + (inCart(it.id) ? '✓ In your cart' : it.price == null ? 'Add (in-kind)' : 'Add to cart') + '</button>' +
      (it.perks.length > 4 ? '<button type="button" class="cx-more" data-more>All ' + it.perks.length + ' benefits</button>' : '') + '</div></article>';
  }
  function renderGrid() {
    var html = '', i = 0;
    [['signature', 'Signature partnerships', 'Reserved for the event’s most prestigious experiences'], ['annual', 'Annual partnerships', 'Choose one tier · year-round exposure'], ['conference', 'Conference partnerships', 'Own a key delegate moment']].forEach(function (g) {
      if (filter !== 'all' && filter !== g[0]) return;
      html += '<div class="cx-sec">' + g[1] + '<small>' + g[2] + '</small></div>';
      ITEMS.filter(function (x) { return x.group === g[0]; }).forEach(function (it) { html += card(it, i++); });
    });
    grid.innerHTML = html;
  }
  function renderCart(bump) {
    var c = dlg.querySelector('.cx-cart'), t = total(), n = cart.length;
    dlg.querySelector('.cx-cartbar').innerHTML = '<span>Your partnership · ' + n + ' item' + (n === 1 ? '' : 's') + '</span><i>' + money(t) + ' ▴</i>';
    var tag = dlg.querySelector('.cx-carttag'); tag.textContent = n ? 'Cart · ' + n + ' · ' + money(t) : 'Cart is empty';
    var body = c.querySelector('.cx-cbody');
    if (cartStage === 'done') return;
    if (cartStage === 'form') return;
    body.innerHTML = '<h4>Your partnership</h4><p class="sub">WagyuConX 2027 · Fort Worth, Texas</p>' +
      '<div class="cx-lines">' + (n ? cart.map(function (id) { var it = BY[id]; return '<div class="cx-line"><div><b>' + esc(it.full) + '</b><small>' + esc(it.group === 'annual' ? 'Annual partnership' : it.group === 'signature' ? 'Signature partnership' : 'Conference partnership') + '</small></div><span class="amt">' + money(it.price) + '</span><button type="button" data-rm="' + id + '" aria-label="Remove ' + esc(it.full) + '">×</button></div>'; }).join('')
        : '<div class="cx-empty">Pick the partnerships you want and they’ll appear here.<br><br>Not sure yet? <b style="color:#f4dc94;cursor:pointer" data-learn>Take the tour →</b></div>') + '</div>' +
      '<div class="cx-tot"><span>Partnership total</span><b' + (bump ? ' class="bump"' : '') + '>' + money(t) + '</b></div>' +
      (n ? '<p class="cx-regs">Includes ' + regs() + ' delegate registration' + (regs() === 1 ? '' : 's') + '</p>' : '') +
      '<button type="button" class="cx-go" data-request' + (n ? '' : ' disabled') + '>Request partnership →</button>' +
      '<p class="cx-fine">No payment now. The WagyuConX partnership team confirms availability and sends your invoice. Partnerships are subject to the AWA Partnership Terms & Conditions.</p>';
  }
  function showForm() {
    cartStage = 'form';
    var body = dlg.querySelector('.cx-cbody'), t = total();
    body.innerHTML = '<h4>Almost there</h4><p class="sub">' + cart.length + ' item' + (cart.length === 1 ? '' : 's') + ' · ' + money(t) + '</p>' +
      '<form class="cx-form" novalidate><label>Your name<input name="name" autocomplete="name" required></label><label>Company<input name="company" autocomplete="organization" required></label>' +
      '<label>Email<input name="email" type="email" autocomplete="email" required></label><label>Phone<input name="phone" type="tel" autocomplete="tel"></label>' +
      '<label>Anything we should know?<textarea name="notes" placeholder="Booth preferences, in-kind details, questions…"></textarea></label>' +
      '<input name="website" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true">' +
      '<p class="cx-err" role="alert"></p><button class="cx-go" type="submit">Send request →</button><button type="button" class="cx-back">← Back to cart</button></form>';
    var f = body.querySelector('form');
    f.elements.name.focus();
    body.querySelector('.cx-back').onclick = function () { cartStage = 'list'; renderCart(); };
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var err = f.querySelector('.cx-err'), btn = f.querySelector('.cx-go'), v = {};
      ['name', 'company', 'email', 'phone', 'notes', 'website'].forEach(function (k) { v[k] = f.elements[k].value.trim(); });
      if (!v.name || !v.company) { err.textContent = 'Please add your name and company.'; return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) { err.textContent = 'Please enter a valid email.'; f.elements.email.focus(); return; }
      v.items = cart.slice(); err.textContent = ''; btn.disabled = true; btn.textContent = 'Sending…';
      fetch('/api/conx/request', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(v) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, d: d }; }); })
        .then(function (x) {
          if (!x.ok) { btn.disabled = false; btn.textContent = 'Send request →'; err.textContent = x.d.error || 'Something went wrong. Please try again.'; return; }
          cartStage = 'done'; cart = []; saveCart();
          body.innerHTML = '<div class="cx-done"><div class="ring">' + ico('check') + '</div><h4>Request sent.</h4><p>Thank you, ' + esc(v.name.split(' ')[0]) + '. Your reference is <b style="color:#f4dc94">' + esc(x.d.ref) + '</b>.<br>The WagyuConX partnership team will be in touch at ' + esc(v.email) + ' to confirm and invoice.</p><button type="button" class="cx-back" data-again>Start another request</button></div>';
          body.querySelector('[data-again]').onclick = function () { cartStage = 'list'; refresh(); };
          confetti(); refresh();
        })
        .catch(function () { btn.disabled = false; btn.textContent = 'Send request →'; err.textContent = 'Could not reach the server. Please try again.'; });
    });
  }
  function refresh(bump) {
    if (!dlg) return;
    dlg.querySelectorAll('.cx-card').forEach(function (c) {
      var on = inCart(c.dataset.id), it = BY[c.dataset.id];
      c.classList.toggle('in-cart', on);
      c.querySelector('.cx-add').textContent = on ? '✓ In your cart' : it.price == null ? 'Add (in-kind)' : 'Add to cart';
    });
    dlg.querySelectorAll('[data-mini]').forEach(function (b) { var on = inCart(b.dataset.mini); b.classList.toggle('on', on); b.textContent = on ? '✓ In cart' : 'Add to cart'; });
    if (cartStage === 'list') renderCart(bump); else renderCart();
  }

  // ---------- story pages ----------
  function addBtn(id) { return '<button type="button" class="cx-mini" data-mini="' + id + '">Add to cart</button>'; }
  function bar(label, val, max, d) { return '<div class="cx-bar" data-a style="--d:' + d + '"><div><span>' + label + '</span><b>' + val + '</b></div><i><b data-w="' + Math.round(val / max * 100) + '"></b></i></div>'; }
  var AUD = ['Seedstock producers', 'Commercial producers', 'Feedlot operators', 'Wagyu brands', 'Processors', 'Exporters', 'Retailers', 'Foodservice professionals', 'Chefs', 'Researchers', 'Veterinarians', 'Technology & service providers', 'International buyers', 'Government & trade representatives'];
  var PAGES = [
    function () {
      return '<div class="bg" style="background-image:url(/assets/wagyuconx-2027.webp);--o:.32"></div>' +
        '<div class="cx-kick" data-a style="--d:0">Partnership Prospectus · Fort Worth, Texas · 2027</div>' +
        '<div data-a="pop" style="--d:150;margin-top:14px">' + mark(true) + '</div>' +
        '<p class="cx-h" data-a style="--d:500;font-size:clamp(26px,3.2vw,40px)">Where the world’s luxury beef industry <em>connects.</em></p>' +
        '<div class="cx-rule" data-a="grow" style="--d:800"></div>' +
        '<p class="cx-p" data-a style="--d:950">Presented by the Australian Wagyu Association and the Texas Wagyu Association, with The Big Texas Sale presented by Stud Wagyu Auction.</p>';
    },
    function () {
      return '<div class="bg" style="background-image:url(/assets/cx-people.webp);--o:.22"></div>' +
        '<div class="cx-kick" data-a="left" style="--d:0">A message to partners</div>' +
        '<h2 class="cx-h" data-a="left" style="--d:120">Luxury beef is built by <em>people.</em></h2>' +
        '<p class="cx-p" data-a style="--d:400">Breeders, producers, researchers, brands, chefs and industry leaders — every link in the chain makes the product. WagyuConX brings them into one room.</p>' +
        '<p class="cx-p" data-a style="--d:600">Partnering puts your business in front of the producers, buyers and decision makers shaping the future of Wagyu.</p>' +
        '<div class="cx-rule" data-a="grow" style="--d:850"></div>';
    },
    function () {
      return '<div class="cx-kick" data-a style="--d:0">Who attends?</div>' +
        '<h2 class="cx-h" data-a style="--d:120">The whole Wagyu value chain, <em>in one place.</em></h2>' +
        '<div class="cx-chips">' + AUD.map(function (a, i) { return '<span class="cx-chip" data-a="pop" style="--d:' + (350 + i * 70) + '">' + esc(a) + '</span>'; }).join('') + '</div>';
    },
    function () {
      var P = [['Connect', 'Build relationships with producers, buyers and decision makers.'], ['Exchange', 'Share insights and innovation with the industry.'], ['Experience', 'Showcase your products through hospitality and activations.'], ['Next', 'Position your brand alongside the industry’s innovators.']];
      return '<div class="cx-kick" data-a style="--d:0">Why partner</div>' +
        '<h2 class="cx-h" data-a style="--d:120">A global platform. <em>Four pillars.</em></h2>' +
        '<div class="cx-pillars">' + P.map(function (p, i) { return '<div class="cx-pil" data-a="grow" style="--d:' + (380 + i * 160) + '"><div class="n">0' + (i + 1) + '</div><h3>' + p[0] + '</h3><p>' + p[1] + '</p></div>'; }).join('') + '</div>';
    },
    function () {
      var a = BY['cattlemans-dinner'], b = BY['welcome-function'];
      function big(it, img, side, d) {
        return '<div class="cx-big" data-a="' + side + '" style="--d:' + d + '"><div class="ph" style="background-image:url(' + img + ')"></div><h3>' + esc(it.full) + '</h3><div class="num" data-count="' + it.price + '">$0</div><ul>' +
          it.perks.map(function (p, i) { return '<li style="--d:' + (i * 70) + '">' + ico('check') + esc(p) + '</li>'; }).join('') + '</ul>' + addBtn(it.id) + '</div>';
      }
      return '<div class="cx-kick" data-a style="--d:0">Signature partnerships</div>' +
        '<h2 class="cx-h" data-a style="--d:120">The event’s most <em>prestigious</em> moments.</h2>' +
        '<div class="cx-two">' + big(a, '/assets/cx-steak.webp', 'left', 350) + big(b, '/assets/cx-people.webp', 'right', 500) + '</div>';
    },
    function () {
      function tier(it, d) {
        var s = it.stats;
        return '<div class="cx-tier" data-t="' + it.tier + '" data-a style="--d:' + d + '"><h3>' + esc(it.name) + '</h3><div class="num" data-count="' + it.price + '">$0</div>' +
          bar('Website banner (months)', s.banner, 12, d + 200) + bar('eDM newsletters', s.edm, 6, d + 300) + bar('Delegate registrations', s.regs, 4, d + 400) + bar('Social mentions', s.social, 3, d + 500) +
          '<p class="cx-p" style="font-size:12.5px;margin-top:10px">' + esc(it.perks.slice(2, 4).join(' · ')) + '</p>' + addBtn(it.id) + '</div>';
      }
      return '<div class="cx-kick" data-a style="--d:0">Annual partnerships</div>' +
        '<h2 class="cx-h" data-a style="--d:120">Visibility that lasts <em>all year.</em></h2>' +
        '<div class="cx-tiers">' + tier(BY.gold, 350) + tier(BY.silver, 500) + tier(BY.bronze, 650) + '</div>';
    },
    function () {
      var L = ['morning-break', 'lunch-break', 'lounge', 'charging-station', 'lanyard', 'event-meat'];
      return '<div class="cx-kick" data-a style="--d:0">Conference partnerships</div>' +
        '<h2 class="cx-h" data-a style="--d:120">Own a moment every <em>delegate</em> remembers.</h2>' +
        '<div class="cx-tiles">' + L.map(function (id, i) { var it = BY[id]; return '<div class="cx-tile" data-a="flip" style="--d:' + (350 + i * 120) + '">' + ico(it.icon) + '<h3>' + esc(it.name) + '</h3><p>' + esc(it.line) + '</p><div class="num">' + money(it.price) + '</div>' + addBtn(id) + '</div>'; }).join('') + '</div>';
    },
    function () {
      return '<div class="bg" style="background-image:url(/assets/wagyuconx-2027.webp);--o:.18"></div>' +
        '<div class="cx-kick" data-a style="--d:0">Presented in partnership</div>' +
        '<h2 class="cx-h" data-a style="--d:120">Two associations. One stage. <em>Fort Worth.</em></h2>' +
        '<div class="cx-logos">' +
        '<div class="cx-org" data-a="pop" style="--d:400">Australian Wagyu Association<small>Co-presenter</small></div>' +
        '<div class="cx-org" data-a="pop" style="--d:520">Texas Wagyu Association<small>Co-presenter</small></div>' +
        '<div class="cx-org" data-a="pop" style="--d:640">Stud Wagyu<small>Partner · The Big Texas Sale</small></div></div>' +
        '<p class="cx-p" data-a style="--d:800">Questions about a partnership? Email <a href="mailto:communications@wagyu.org.au" style="color:#f4dc94">communications@wagyu.org.au</a> or visit <a href="https://wagyuconx.com" target="_blank" rel="noopener" style="color:#f4dc94">wagyuconx.com</a>.</p>' +
        '<div class="cx-cta" data-a style="--d:950"><button type="button" class="cx-go" data-topricing>Build your partnership →</button></div>';
    },
  ];
  var TITLES = ['Welcome', 'Message', 'Who attends', 'Why partner', 'Signature', 'Annual', 'Conference', 'Presented by'];

  function countUp(el) {
    var to = +el.dataset.count, t0 = performance.now(), dur = 1200;
    (function step(now) { var u = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - u, 3); el.textContent = '$' + Math.round(to * e).toLocaleString('en-US'); if (u < 1) requestAnimationFrame(step); })(t0);
  }
  function activate(pg) {
    pg.querySelectorAll('[data-count]').forEach(function (el) { el.textContent = '$0'; setTimeout(function () { countUp(el); }, 650); });
    pg.querySelectorAll('[data-w]').forEach(function (b) { b.style.width = '0'; setTimeout(function () { b.style.width = b.dataset.w + '%'; }, 900); });
  }
  function go(n, dir) {
    var pages = dlg.querySelectorAll('.cx-pg');
    if (n < 0 || n >= pages.length) return;
    var old = pages[page], nu = pages[n];
    dir = dir || (n > page ? 1 : -1);
    if (old && old !== nu) {
      old.classList.remove('on', 'from-r', 'from-l');
      old.classList.add(dir > 0 ? 'exit-l' : 'exit-r');
      setTimeout(function () { old.classList.remove('exit-l', 'exit-r'); }, 560);
    }
    page = n;
    nu.classList.remove('on', 'from-r', 'from-l'); void nu.offsetWidth;
    nu.classList.add('on', dir > 0 ? 'from-r' : 'from-l');
    nu.scrollTop = 0;
    activate(nu);
    dlg.querySelector('[data-prev]').disabled = n === 0;
    dlg.querySelector('[data-next]').disabled = n === pages.length - 1;
    dlg.querySelectorAll('.cx-dot').forEach(function (d, i) { d.classList.toggle('on', i === n); });
    dlg.querySelector('.cx-count').textContent = String(n + 1).padStart(2, '0') + ' / ' + String(pages.length).padStart(2, '0') + ' · ' + TITLES[n].toUpperCase();
  }
  function story(on) {
    track.classList.toggle('story', on);
    if (on) { setTimeout(function () { go(0, 1); }, 380); }
    else dlg.querySelectorAll('.cx-pg').forEach(function (p) { p.classList.remove('on', 'from-r', 'from-l'); });
  }

  // ---------- confetti ----------
  function confetti() {
    var cv = document.createElement('canvas'); cv.className = 'cx-conf'; dlg.appendChild(cv);
    var r = dlg.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = r.width * dpr; cv.height = r.height * dpr; cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px';
    var c = cv.getContext('2d'); c.scale(dpr, dpr);
    var cols = ['#b0167a', '#e46bb8', '#f0d58a', '#c49a48', '#ffffff'], P = [];
    for (var i = 0; i < 140; i++) P.push({ x: r.width - 170 + (Math.random() - .5) * 120, y: r.height * .45, vx: (Math.random() - .5) * 9, vy: -Math.random() * 11 - 3, s: 4 + Math.random() * 5, a: Math.random() * 6, va: (Math.random() - .5) * .3, c: cols[i % cols.length] });
    var t0 = performance.now();
    (function f(now) {
      c.clearRect(0, 0, r.width, r.height);
      P.forEach(function (p) { p.vy += .32; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va; c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.fillStyle = p.c; c.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); c.restore(); });
      if (now - t0 < 2600) requestAnimationFrame(f); else cv.remove();
    })(t0);
  }

  // ---------- open / close ----------
  var lastFocus = null;
  function build() {
    ov = document.createElement('div'); ov.className = 'cx-ov';
    if ('popover' in ov) ov.setAttribute('popover', 'manual');
    ov.innerHTML = '<div class="cx-dlg" role="dialog" aria-modal="true" aria-label="WagyuConX 2027 partnerships">' +
      '<button type="button" class="cx-x" aria-label="Close">×</button>' +
      '<div class="cx-track">' +
      '<section class="cx-pane"><div class="cx-store"><div class="cx-main">' +
      '<header class="cx-hero">' + mark(false) + '<p class="meta">2027 Partnerships · Fort Worth, Texas</p><h2>Where the world’s luxury beef industry connects. Choose how your brand shows up.</h2>' +
      '<button type="button" class="cx-learn" data-learn>Learn more <span>→</span></button></header>' +
      '<div class="cx-tabs" role="tablist">' + GROUPS.map(function (g) { return '<button type="button" class="cx-tab' + (g[0] === 'all' ? ' on' : '') + '" data-filter="' + g[0] + '">' + g[1] + '</button>'; }).join('') + '</div>' +
      '<div class="cx-grid"></div></div>' +
      '<aside class="cx-cart"><button type="button" class="cx-cartbar"></button><div class="cx-cbody" style="display:flex;flex-direction:column;flex:1;min-height:0"></div></aside></div></section>' +
      '<section class="cx-pane cx-story" aria-label="About WagyuConX partnerships"><button type="button" class="cx-carttag" data-topricing></button><div class="cx-pages">' +
      PAGES.map(function (f, i) { return '<article class="cx-pg" aria-label="' + TITLES[i] + '">' + f() + '</article>'; }).join('') + '</div>' +
      '<nav class="cx-nav"><button type="button" class="cx-arr" data-prev aria-label="Previous page">←</button>' +
      '<div class="cx-mid"><div class="cx-dots">' + PAGES.map(function (f, i) { return '<button type="button" class="cx-dot" data-dot="' + i + '" aria-label="Page ' + (i + 1) + ': ' + TITLES[i] + '"></button>'; }).join('') + '</div><span class="cx-count"></span><button type="button" class="cx-pricebtn" data-topricing>Back to pricing</button></div>' +
      '<button type="button" class="cx-arr" data-next aria-label="Next page">→</button></nav></section>' +
      '</div></div>';
    document.body.appendChild(ov);
    dlg = ov.querySelector('.cx-dlg'); track = ov.querySelector('.cx-track'); grid = ov.querySelector('.cx-grid');
    renderGrid(); renderCart();
    ov.addEventListener('click', function (e) {
      if (e.target === ov) return close();
      var t = e.target.closest('button,[data-learn],[data-topricing]'); if (!t) return;
      if (t.classList.contains('cx-x')) return close();
      if (t.dataset.add) return toggle(t.dataset.add);
      if (t.dataset.mini) return toggle(t.dataset.mini);
      if (t.dataset.rm) return toggle(t.dataset.rm);
      if (t.hasAttribute('data-more')) { var cd = t.closest('.cx-card'); cd.classList.toggle('open'); t.textContent = cd.classList.contains('open') ? 'Show less' : 'All ' + BY[cd.dataset.id].perks.length + ' benefits'; return; }
      if (t.dataset.filter) { filter = t.dataset.filter; ov.querySelectorAll('.cx-tab').forEach(function (b) { b.classList.toggle('on', b === t); }); renderGrid(); grid.scrollTop = 0; return; }
      if (t.hasAttribute('data-learn')) return story(true);
      if (t.hasAttribute('data-topricing')) return story(false);
      if (t.hasAttribute('data-prev')) return go(page - 1, -1);
      if (t.hasAttribute('data-next')) return go(page + 1, 1);
      if (t.dataset.dot != null) return go(+t.dataset.dot);
      if (t.hasAttribute('data-request')) { if (cart.length) showForm(); return; }
      if (t.classList.contains('cx-cartbar')) return ov.querySelector('.cx-cart').classList.toggle('up');
    });
    document.addEventListener('keydown', onKey);
    // swipe between story pages on touch screens
    var sx = null;
    ov.querySelector('.cx-pages').addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    ov.querySelector('.cx-pages').addEventListener('touchend', function (e) { if (sx == null) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 60) go(page + (dx < 0 ? 1 : -1)); }, { passive: true });
  }
  function onKey(e) {
    if (!ov || !ov.classList.contains('in')) return;
    if (e.key === 'Escape') { if (track.classList.contains('story')) story(false); else close(); }
    if (track.classList.contains('story') && !/INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) {
      if (e.key === 'ArrowRight') go(page + 1, 1);
      if (e.key === 'ArrowLeft') go(page - 1, -1);
    }
  }
  function open(opts) {
    if (!ov) build();
    lastFocus = document.activeElement;
    if (cartStage === 'done') { cartStage = 'list'; }
    refresh();
    document.body.appendChild(ov);
    ov.style.display = 'grid';
    // The host's store/cart bar lives in the browser's top layer (a popover); open ours there too, after it, so we're on top.
    if (ov.showPopover) { try { if (ov.matches(':popover-open')) ov.hidePopover(); ov.showPopover(); } catch (e) {} }
    requestAnimationFrame(function () { ov.classList.add('in'); });
    document.documentElement.style.overflow = 'hidden';
    if (opts && opts.learn) story(true); else story(false);
    setTimeout(function () { var b = ov.querySelector('.cx-x'); if (b) b.focus({ preventScroll: true }); }, 50);
  }
  function close() {
    if (!ov) return;
    ov.classList.remove('in');
    document.documentElement.style.overflow = '';
    setTimeout(function () { ov.style.display = 'none'; if (ov.hidePopover) { try { ov.hidePopover(); } catch (e) {} } story(false); }, 350);
    if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
  }

  window.TWAConx = { open: open, close: close };
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-conx-partners]');
    if (t) { e.preventDefault(); open({ learn: t.getAttribute('data-conx-partners') === 'learn' }); }
  });
  try { var qp = new URLSearchParams(location.search).get('conx'); if (qp === 'partners' || qp === 'learn') setTimeout(function () { open({ learn: qp === 'learn' }); }, 400); } catch (e) {}
})();
