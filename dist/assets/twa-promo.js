/* Industry Partner promotions: one renderer for every place a promotion appears (the membership sign-up funnel,
   the stand-alone pop-up and button, the partner's builder previews and the admin review). Data comes from
   /api/promos (live) or /api/partner/promos (drafts); see lib/promos.js. */
(function () {
  if (window.TWAPromo) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function hex(c) { c = /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#b0167a'; return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  function mix(c, t, k) { var a = hex(c), b = hex(t); return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * k); }).join(',') + ')'; }
  function vars(p) { var c = /^#[0-9a-f]{6}$/i.test(p.color || '') ? p.color : '#b0167a'; return '--tp:' + c + ';--tp-d:' + mix(c, '#000000', .55) + ';--tp-dd:' + mix(c, '#000000', .75) + ';--tp-l:' + mix(c, '#ffffff', .88) + ';--tp-ll:' + mix(c, '#ffffff', .95); }
  var CSS =
    '.tp{font-family:"DM Sans",Arial,sans-serif;color:#1d2a35;' + 'box-sizing:border-box}.tp *{box-sizing:border-box}' +
    '.tp-panel{display:flex;flex-direction:column;gap:16px}.tp-top{display:flex;align-items:center;gap:12px;flex-wrap:wrap}' +
    '.tp-top .tp-logo{display:grid;place-items:center;width:54px;height:54px;padding:6px;border-radius:14px;background:#fff;box-shadow:0 6px 16px rgba(9,34,90,.12)}.tp-top .tp-logo img{max-width:100%;max-height:100%;object-fit:contain}' +
    '.tp-kick{padding:7px 14px;border-radius:999px;background:var(--tp);color:#fff;font:800 11px/1 "DM Sans",Arial,sans-serif;letter-spacing:.18em;text-transform:uppercase}' +
    '.tp-main{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(280px,1fr);gap:clamp(20px,3vw,36px);align-items:center}' +
    '.tp h2.tp-h{margin:0 0 10px;color:#09225a;font:400 clamp(30px,3.6vw,46px)/1.05 "DM Serif Display",Georgia,serif;letter-spacing:-.01em}.tp h2.tp-h em{font-style:normal;color:var(--tp)}' +
    '.tp-lead{margin:0 0 16px;color:#40505a;font-size:15px;line-height:1.55}' +
    '.tp-deal{padding:18px 20px;border-radius:16px;background:linear-gradient(135deg,var(--tp-dd),var(--tp-d) 60%,var(--tp));color:#fff;box-shadow:0 14px 30px rgba(0,0,0,.18)}' +
    '.tp-deal b{display:block;font:400 26px/1.1 "DM Serif Display",Georgia,serif}.tp-deal .tp-sub{margin-top:6px;font-size:14px;color:rgba(255,255,255,.9)}' +
    '.tp-deal .tp-price{float:right;margin-left:12px;padding:5px 11px;border-radius:10px;background:rgba(255,255,255,.16);font-weight:800;font-size:14px;white-space:nowrap}' +
    '.tp-pill{display:inline-block;margin-top:12px;padding:6px 12px;border-radius:999px;background:#fff;color:var(--tp-d);font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}' +
    '.tp-yes{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:54px;margin-top:16px;border:0;border-radius:999px;background:var(--tp);color:#fff!important;font:800 16px "DM Sans",Arial,sans-serif;text-decoration:none;cursor:pointer;box-shadow:0 10px 22px rgba(0,0,0,.18);transition:transform .15s,filter .15s}.tp-yes:hover{transform:translateY(-2px);filter:brightness(1.07)}' +
    '.tp-no{display:block;margin:12px auto 0;border:0;background:none;color:#52606a;font:600 14px "DM Sans",Arial,sans-serif;text-decoration:underline;cursor:pointer}' +
    '.tp-card{border-radius:18px;overflow:hidden;background:#fff;box-shadow:0 16px 36px rgba(9,34,90,.16)}' +
    '.tp-list{margin:0;padding:16px 18px 18px;list-style:none;display:grid;gap:10px}.tp-list li{display:flex;gap:10px;align-items:flex-start;color:#263746;font-size:13.5px;line-height:1.45}' +
    '.tp-list li:before{content:"\\2713";flex:none;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:var(--tp-l);color:var(--tp);font-weight:800;font-size:13px}.tp-list b{color:#09225a}' +
    '.tp-by{margin:0;padding:0 18px 16px;color:#68747a;font-size:12px}' +
    /* banner: an uploaded image, or one built from a photo, the logo and a title */
    '.tp-ban{position:relative;height:190px;overflow:hidden;background:var(--tp-dd) center/cover no-repeat;color:#fff}' +
    '.tp-ban.built:after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,var(--tp-dd) 0,var(--tp-d) 38%,rgba(0,0,0,0) 72%)}' +
    '.tp-ban.built.nophoto{background-image:linear-gradient(135deg,var(--tp-dd),var(--tp-d) 55%,var(--tp))!important}.tp-ban.built.nophoto:after{display:none}' +
    '.tp-ban .tp-bt{position:absolute;z-index:1;left:22px;top:50%;transform:translateY(-50%);max-width:62%;display:flex;flex-direction:column;gap:8px}' +
    '.tp-ban .tp-bt i{display:grid;place-items:center;width:46px;height:46px;padding:5px;border-radius:12px;background:#fff}.tp-ban .tp-bt i img{max-width:100%;max-height:100%;object-fit:contain}' +
    '.tp-ban .tp-bt b{font:400 clamp(22px,2.4vw,30px)/1.05 "DM Serif Display",Georgia,serif;text-shadow:0 2px 12px rgba(0,0,0,.25)}.tp-ban .tp-bt span{font-size:13px;font-weight:700;color:rgba(255,255,255,.9)}' +
    '.tp-ban .tp-lab{position:absolute;z-index:1;left:12px;bottom:12px;padding:6px 11px;border-radius:9px;background:rgba(10,14,28,.72);font-size:13px;font-weight:800}' +
    '@media(max-width:820px){.tp-main{grid-template-columns:1fr}.tp-ban{height:150px}.tp h2.tp-h{font-size:32px}}' +
    /* stand-alone pop-up and button */
    '.tp-ov{position:fixed;inset:0;z-index:9990;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(9,20,45,.6);opacity:0;transition:opacity .18s}.tp-ov.on{opacity:1}' +
    '.tp-box{position:relative;width:min(1100px,100%);max-height:calc(100vh - 40px);overflow:auto;padding:clamp(22px,4vw,44px);border-radius:24px;background:radial-gradient(circle at 100% 0,var(--tp-l) 0,rgba(255,255,255,0) 50%),linear-gradient(180deg,#fffdf8,#f7f1ea);box-shadow:0 30px 80px rgba(0,0,0,.35)}' +
    '.tp-box:before{content:"";position:absolute;left:0;right:0;top:0;height:8px;background:var(--tp)}' +
    '.tp-x{position:absolute;right:16px;top:16px;width:44px;height:44px;border:0;border-radius:50%;background:#fff;color:#09225a;font-size:22px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.12);z-index:2}' +
    '@media(max-width:820px){.tp-ov{padding:0;align-items:stretch}.tp-box{max-height:none;height:100%;border-radius:0;padding-top:64px}}' +
    '.tp-btn{display:inline-flex;align-items:center;gap:12px;padding:10px 20px 10px 10px;border:0;border-radius:999px;background:var(--tp);color:#fff!important;font:800 15px "DM Sans",Arial,sans-serif;text-decoration:none;cursor:pointer;box-shadow:0 10px 22px rgba(0,0,0,.16)}' +
    '.tp-btn i{display:grid;place-items:center;width:36px;height:36px;padding:4px;border-radius:50%;background:#fff;font-style:normal;color:var(--tp)}.tp-btn i img{max-width:100%;max-height:100%;object-fit:contain;border-radius:50%}';
  function css() { if (document.getElementById('tp-css')) return; var s = document.createElement('style'); s.id = 'tp-css'; s.textContent = CSS; document.head.appendChild(s); }
  function headline(p) {
    var h = esc(p.headline || ''), hl = (p.highlight || '').trim();
    if (hl) { var i = (p.headline || '').toLowerCase().lastIndexOf(hl.toLowerCase()); if (i >= 0) h = esc(p.headline.slice(0, i)) + '<em>' + esc(p.headline.slice(i, i + hl.length)) + '</em>' + esc(p.headline.slice(i + hl.length)); }
    return h;
  }
  function banner(p, style) {
    var pos = (p.focusX == null ? 50 : p.focusX) + '% ' + (p.focusY == null ? 50 : p.focusY) + '%';
    if (p.bannerMode === 'upload') return '<div class="tp-ban" style="' + (p.bannerUrl ? 'background-image:url(\'' + esc(p.bannerUrl) + '\');' : '') + 'background-position:' + pos + ';' + (style || '') + '">' + (p.bannerLabel ? '<span class="tp-lab">' + esc(p.bannerLabel) + '</span>' : '') + '</div>';
    return '<div class="tp-ban built' + (p.photoUrl ? '' : ' nophoto') + '" style="' + (p.photoUrl ? 'background-image:url(\'' + esc(p.photoUrl) + '\');' : '') + 'background-position:' + pos + ';' + (style || '') + '">' +
      '<div class="tp-bt">' + (p.logo ? '<i><img src="' + esc(p.logo) + '" alt=""></i>' : '') + (p.bannerTitle ? '<b>' + esc(p.bannerTitle) + '</b>' : '') + (p.bannerSub ? '<span>' + esc(p.bannerSub) + '</span>' : '') + '</div>' +
      (p.bannerLabel ? '<span class="tp-lab">' + esc(p.bannerLabel) + '</span>' : '') + '</div>';
  }
  // The pop-up's content. opts.decline: text of the "no" link (default from the promotion), opts.hideDecline.
  function panel(p, opts) {
    css(); opts = opts || {};
    var bl = (p.bullets || []).filter(function (b) { return b && (b.title || b.text); });
    var dec = opts.decline || p.decline || 'No thanks';
    return '<div class="tp tp-panel" style="' + vars(p) + '" data-promo="' + esc(p.id || '') + '">' +
      '<div class="tp-top">' + (p.logo ? '<span class="tp-logo"><img src="' + esc(p.logo) + '" alt="' + esc(p.company || '') + '"></span>' : '') + (p.kicker ? '<span class="tp-kick">' + esc(p.kicker) + '</span>' : '') + '</div>' +
      '<div class="tp-main"><div>' +
        '<h2 class="tp-h">' + (headline(p) || '&nbsp;') + '</h2>' + (p.lead ? '<p class="tp-lead">' + esc(p.lead) + '</p>' : '') +
        (p.dealTitle || p.dealSub || p.dealPill ? '<div class="tp-deal">' + (p.offer && p.offer.price ? '<span class="tp-price">' + esc(p.offer.price) + '</span>' : '') + (p.dealTitle ? '<b>' + esc(p.dealTitle) + '</b>' : '') + (p.dealSub ? '<div class="tp-sub">' + esc(p.dealSub) + '</div>' : '') + (p.dealPill ? '<span class="tp-pill">' + esc(p.dealPill) + '</span>' : '') + '</div>' : '') +
        '<button class="tp-yes" type="button" data-tp-yes>' + esc(p.cta || 'Yes please') + ' <span aria-hidden="true">→</span></button>' +
        (opts.hideDecline ? '' : '<button class="tp-no" type="button" data-tp-no>' + esc(dec) + '</button>') +
      '</div><div class="tp-card">' + banner(p) +
        (bl.length ? '<ul class="tp-list">' + bl.map(function (b) { return '<li><span>' + (b.title ? '<b>' + esc(b.title) + '</b> ' : '') + esc(b.text || '') + '</span></li>'; }).join('') + '</ul>' : '') +
        (p.footnote ? '<p class="tp-by">' + esc(p.footnote) + '</p>' : '') +
      '</div></div></div>';
  }
  function button(p, label) {
    css();
    return '<a class="tp tp-btn" style="' + vars(p) + '" href="/promo.html?p=' + encodeURIComponent(p.id || '') + '" data-tp-open="' + esc(p.id || '') + '"><i>' + (p.logo ? '<img src="' + esc(p.logo) + '" alt="">' : '★') + '</i>' + esc(label || p.cta || 'See the offer') + '</a>';
  }
  /* Stand-alone pop-up. "Yes" adds the offer to the Member Benefits cart, then sends a member to check out, or
     opens the membership sign-up for everyone else (the offer is in that checkout). */
  var CART = 'twa-benefit-cart';
  function addToCart(offerId) { try { var ids = JSON.parse(localStorage.getItem(CART) || '[]') || []; if (ids.indexOf(offerId) < 0) ids.push(offerId); localStorage.setItem(CART, JSON.stringify(ids)); } catch (e) {} }
  function claim(p) {
    if (p.action === 'link' && p.link) { // TWA's own banners can send people to a page or another site
      if (/^\//.test(p.link) || p.link.indexOf(location.origin + '/') === 0) location.href = p.link; else window.open(p.link, '_blank', 'noopener');
      return Promise.resolve();
    }
    if (p.action === 'join') { if (window.TWAJoin && window.TWAJoin.open) window.TWAJoin.open(); else location.href = '/?join=1'; return Promise.resolve(); }
    if (p.offer && p.offer.id) addToCart(p.offer.id);
    return fetch('/api/member/me', { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.ok; }, function () { return false; }).then(function (member) {
      if (member) { location.href = '/member-benefits.html#offer-' + encodeURIComponent((p.offer && p.offer.id) || ''); return; }
      if (window.TWAJoin && window.TWAJoin.open) window.TWAJoin.open(); else location.href = '/?join=1';
    });
  }
  function open(p, opts) {
    css(); opts = opts || {};
    var ov = document.createElement('div'); ov.className = 'tp-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = '<div class="tp-box" style="' + vars(p) + '"><button class="tp-x" type="button" aria-label="Close">✕</button>' + panel(p, { decline: opts.decline || 'Not now' }) + '</div>';
    var last = document.activeElement;
    function close() { ov.classList.remove('on'); setTimeout(function () { ov.remove(); }, 180); document.removeEventListener('keydown', key); if (last && last.focus) last.focus(); if (opts.onClose) opts.onClose(); }
    function key(e) { if (e.key === 'Escape') close(); }
    ov.addEventListener('click', function (e) {
      if (e.target === ov || e.target.closest('.tp-x') || e.target.closest('[data-tp-no]')) { close(); return; }
      var y = e.target.closest('[data-tp-yes]'); if (y) { y.disabled = true; if (opts.onYes) opts.onYes(p, close); else { close(); claim(p); } }
    });
    document.addEventListener('keydown', key);
    document.body.appendChild(ov); requestAnimationFrame(function () { ov.classList.add('on'); }); ov.querySelector('[data-tp-yes]').focus();
    return close;
  }
  // Any link with data-tp-open="<id>" (or href="/promo.html?p=<id>" with data-tp-open) opens that promotion in place.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-tp-open]'); if (!a || a.closest('.tp-preview')) return;
    var id = a.getAttribute('data-tp-open'); if (!id) return; e.preventDefault();
    fetch('/api/promos?id=' + encodeURIComponent(id)).then(function (r) { return r.json(); }).then(function (j) { if (j.promos && j.promos[0]) open(j.promos[0]); else location.href = a.href; }, function () { location.href = a.href; });
  });
  window.TWAPromo = { css: css, panel: panel, banner: banner, button: button, open: open, claim: claim, addToCart: addToCart, vars: vars, esc: esc };
})();
