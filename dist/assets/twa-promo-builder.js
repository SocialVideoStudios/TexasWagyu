/* Member dashboard → Pop-up Banners (Industry Partners only). Enter the details once; every version (sign-up pop-up on a
   computer and a phone, the stand-alone button, the banner) previews live with the same renderer the site uses
   (twa-promo.js). Saving keeps a draft; "Send for approval" goes to TWA. See lib/promos.js. */
(function () {
  var sec = document.getElementById('popup-banners'), app = document.getElementById('pb-app'), navA = document.getElementById('nav-promos');
  if (!sec || !app) return;
  // Staff use the same builder for TWA's own banners (admin-popups.html): no approval step, and the button can add any
  // partner's offer, go to a link or open the membership sign-up.
  var ADMIN = sec.getAttribute('data-admin') === '1', BASE = ADMIN ? '/api/admin/promos' : '/api/partner/promos';
  var D = null, cur = null, form = null, dirty = false, frames = {}, timer = 0, OPEN = {}, PTAB = 'pop';
  var PCAP = { pop: 'Opens over the page from your button or link, or as visitors scroll.', desk: 'What people see in the membership sign-up, after choosing a membership.', phone: 'The sign-up on a phone.', page: 'Your share button on a web page or in an email. It opens the pop-up.' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function api(u, m, b) { return fetch(u, { method: m || 'GET', credentials: 'same-origin', cache: 'no-store', headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j._ok = r.ok; return j; }); }); }
  function toast(m) { var t = document.querySelector('.toast'); if (t) { t.textContent = m; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('show'); }, 2800); } }
  var st = document.createElement('style');
  st.textContent =
    '.pb-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 16px}.pb-tab{display:flex;align-items:center;gap:8px;padding:8px 12px;border:1px solid var(--line);border-radius:999px;background:#fff;color:var(--navy);font-size:11px;font-weight:800;cursor:pointer}.pb-tab.on{background:var(--navy);color:#fff;border-color:var(--navy)}' +
    '.pb-st{display:inline-block;padding:2px 8px;border-radius:999px;font-size:8px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;background:#eef0ef;color:#59656b}.pb-st.approved{background:#e3f2e8;color:#1f6b44}.pb-st.pending{background:#fff3d6;color:#8a6200}.pb-st.rejected{background:#f8e4e8;color:#a3122f}' +
    '.pb-grid{display:grid;grid-template-columns:minmax(300px,380px) minmax(0,1fr);gap:22px;align-items:start}' +
    '.pb-form{display:grid;gap:14px}.pb-grp{padding:14px;border:1px solid #efede7;border-radius:10px;background:#fbfaf6}.pb-grp h4{margin:0 0 10px;color:var(--navy);font-size:10px;font-weight:800;letter-spacing:.12em;text-transform:uppercase}' +
    '.pb-grp .field{margin-bottom:10px}.pb-grp .field:last-child{margin-bottom:0}.pb-grp small.hint{display:block;margin-top:4px;color:#869195;font-size:9.5px;line-height:1.4}' +
    '.pb-two{display:grid;grid-template-columns:1fr 1fr;gap:8px}.pb-seg{display:flex;border:1px solid #dfe2df;border-radius:6px;overflow:hidden}.pb-seg button{flex:1;padding:8px;border:0;background:#fff;color:#59656b;font-size:10px;font-weight:800;cursor:pointer}.pb-seg button.on{background:var(--navy);color:#fff}' +
    '.pb-up{display:flex;align-items:center;gap:10px}.pb-up .thumb{position:relative;width:120px;height:62px;flex:none;border-radius:6px;background:#e9e6de center/cover;cursor:crosshair;overflow:hidden}.pb-up .thumb i{position:absolute;width:14px;height:14px;margin:-7px 0 0 -7px;border:2px solid #fff;border-radius:50%;background:rgba(175,16,44,.85);box-shadow:0 0 0 2px rgba(0,0,0,.3)}' +
    '.pb-up label.button{cursor:pointer}.pb-up input[type=file]{display:none}.pb-color{display:flex;gap:8px;align-items:center}.pb-color input[type=color]{width:44px;height:36px;padding:2px;border:1px solid #dfe2df;border-radius:6px;background:#fff}' +
    '.pb-prev{display:grid;gap:18px}.pb-pv h4{margin:0 0 6px;color:var(--navy);font-size:10px;font-weight:800;letter-spacing:.12em;text-transform:uppercase}.pb-pv h4 span{color:#869195;font-weight:600;letter-spacing:0;text-transform:none;margin-left:6px}' +
    '.pb-fr{position:relative;overflow:hidden;border-radius:10px;border:1px solid #e6e2da;background:#f0ede6}.pb-fr iframe{position:absolute;left:0;top:0;border:0;transform-origin:0 0;pointer-events:none}' +
    '.pb-row{display:flex;gap:18px;align-items:flex-start;flex-wrap:wrap}.pb-ban{border-radius:12px;overflow:hidden;box-shadow:0 6px 18px rgba(9,34,90,.12)}' +
    '.pb-bar{position:sticky;bottom:0;z-index:5;display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:18px;padding:12px 14px;border:1px solid var(--line);border-radius:10px;background:rgba(255,255,255,.96);box-shadow:0 -6px 20px rgba(21,39,58,.06)}' +
    '.pb-bar .grow{flex:1;min-width:200px;font-size:10.5px;color:#596870}.pb-bar .grow b{color:var(--navy)}' +
    '.pb-note{margin:0 0 14px;padding:11px 13px;border-radius:8px;font-size:10.5px;line-height:1.45}.pb-note.warn{background:#fff6df;border:1px solid #ead6a1;color:#5b4a22}.pb-note.bad{background:#fbe9ec;border:1px solid #eab4c0;color:#8a1730}.pb-note.ok{background:#e8f3ed;border:1px solid #cfe5d9;color:#1c6248}' +
    '.pb-share{display:flex;gap:8px;align-items:center;margin-top:8px}.pb-share input{flex:1;min-width:0}.pb-empty{padding:26px;text-align:center;border:1px dashed #d5d9d7;border-radius:10px;background:#fbfaf6}.pb-empty strong{display:block;color:var(--navy);font:normal 19px var(--serif)}.pb-empty p{color:var(--muted);font-size:11px;max-width:460px;margin:6px auto 14px}' +
    '@media(max-width:1100px){.pb-grid{grid-template-columns:1fr}}' +
    /* 2026-12-14 easier layout: numbered fold-out steps, one large preview that stays in view, readable labels */
    '.pb-grid{grid-template-columns:minmax(320px,420px) minmax(0,1fr)}.pb-form{gap:10px;padding-bottom:10px}' +
    'details.pb-grp{padding:0;background:#fff;border:1px solid #e8e4da}details.pb-grp[open]{background:#fbfaf6}' +
    '.pb-grp summary{display:flex;gap:12px;align-items:center;padding:14px 16px;cursor:pointer;list-style:none;user-select:none}.pb-grp summary::-webkit-details-marker{display:none}' +
    '.pb-grp summary:after{content:"\\25BE";color:#9aa3a7;font-size:14px;transition:transform .2s}.pb-grp[open] summary:after{transform:rotate(180deg)}' +
    '.pb-n{flex:none;display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:var(--navy);color:#fff;font-size:12px;font-weight:800}' +
    '.pb-st2{flex:1;min-width:0}.pb-st2 b{display:block;color:var(--navy);font-size:14px}.pb-st2 small{display:block;color:#7a858b;font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.pb-body{padding:2px 16px 16px}.pb-body .field{margin-bottom:12px}' +
    '#pb-form .field label{margin:0 0 6px;color:#2f3d45;font-size:12px;font-weight:700;letter-spacing:0;text-transform:none}#pb-form .control{font-size:13px}#pb-form textarea.control{min-height:84px}' +
    '#pb-form .hint{margin:5px 0 0;color:#7a858b;font-size:11.5px;line-height:1.45}.pb-seg button{font-size:12px}' +
    '.pb-prev{position:sticky;top:100px;align-self:start;display:block}' +
    '.pb-ptabs{display:flex;flex-wrap:wrap;gap:4px;width:max-content;max-width:100%;margin:0 auto 12px;padding:4px;border-radius:999px;background:#efece4}' +
    '.pb-ptabs button{border:0;background:none;padding:8px 15px;border-radius:999px;color:#596870;font-size:12px;font-weight:700;cursor:pointer}.pb-ptabs button.on{background:#fff;color:var(--navy);box-shadow:0 2px 6px rgba(0,0,0,.08)}' +
    '.pb-stage{display:flex;justify-content:center}.pb-cap{margin:10px 0 0;color:#6d777b;font-size:12px;text-align:center}' +
    '.pb-bar .grow{font-size:12px}.pb-note{font-size:12px}.pb-tab{font-size:12px}' +
    '@media(max-width:1100px){.pb-prev{position:static;margin-top:8px}}';
  document.head.appendChild(st);

  function load(selectId) {
    return api(ADMIN ? BASE + '?own=1' : BASE).then(function (j) {
      if (!j._ok) return;
      D = j; var has = (D.companies || []).length > 0;
      sec.hidden = !has; if (navA) navA.hidden = !has;
      if (!has) return;
      if (!selectId && cur == null) selectId = new URLSearchParams(location.search).get('id');
      if (selectId) cur = selectId; if (!D.promos.some(function (p) { return p.id === cur; })) cur = D.promos[0] ? D.promos[0].id : null;
      render();
    });
  }
  document.getElementById('pb-new').addEventListener('click', function () {
    if (!D) return; if (dirty && !confirm('You have unsaved changes. Start a new pop-up banner anyway?')) return;
    var cs = D.companies, pick = cs[0];
    if (cs.length > 1) {
      var names = cs.map(function (c, i) { return (i + 1) + '. ' + c.company; }).join('\n'), n = prompt('Which company is this pop-up banner for?\n\n' + names + '\n\nType its number:', '1');
      if (n === null) return; pick = cs[(parseInt(n, 10) || 1) - 1] || cs[0];
    }
    api(BASE, 'POST', { partnerId: pick.id }).then(function (j) { if (!j._ok) { alert(j.error); return; } D = j; dirty = false; cur = j.created; render(); toast('New pop-up banner started. We filled it in from your offer.'); });
  });

  function promo() { return D.promos.find(function (p) { return p.id === cur; }); }
  function company(p) { return D.companies.find(function (c) { return c.id === p.partnerId; }) || {}; }
  var STATUS = ADMIN ? { draft: 'Draft (not published)', pending: 'Draft', approved: 'Published', rejected: 'Draft' } : { draft: 'Draft', pending: 'Waiting for approval', approved: 'Live', rejected: 'Changes requested' };
  function render() {
    var list = D.promos;
    if (!list.length) {
      app.innerHTML = '<div class="pb-empty"><strong>Make your first pop-up banner</strong><p>' + (ADMIN ? 'A TWA pop-up for anything you want to promote: membership, an event, a page or a partner’s offer. It opens from a button or link, and you choose where else it shows.' : 'A pop-up for one of your offers, shown to people as they join TWA, with a button you can share. We’ll fill it in from your offer so you can start editing straight away.') + '</p><button class="button" type="button" id="pb-first">Start a pop-up banner</button></div>';
      document.getElementById('pb-first').onclick = function () { document.getElementById('pb-new').click(); }; return;
    }
    var p = promo(), c = company(p); form = JSON.parse(JSON.stringify(p.draft)); dirty = false;
    var offers = c.offers || [];
    var note = '';
    if (p.status === 'rejected') note = '<div class="pb-note bad"><b>TWA asked for changes:</b> ' + esc(p.reviewNote || 'See the note from TWA.') + '</div>';
    else if (p.status === 'pending') note = '<div class="pb-note warn"><b>Waiting for TWA to approve.</b> ' + (p.hasLive ? 'Your approved version keeps running until then.' : 'It goes live once approved.') + '</div>';
    if (p.hasLive) { var where = ['from your <b>button and link</b> (below)']; if (p.scroll) where.push('as a <b>pop-up when visitors scroll</b> ' + (p.scrollPages ? 'these pages: ' + esc(p.scrollPages.split(/,\s*/).map(function (x) { return x === '/' ? 'home page' : x.replace(/^\//, '').replace(/\.html$/, ''); }).join(', ')) : 'the TWA website')); if (p.funnel) where.push('in the <b>membership sign-up</b>');
      note += '<div class="pb-note ok"><b>' + (p.status === 'approved' ? 'Live' : ADMIN ? 'Your published version is live' : 'Your approved version is live') + '</b> ' + where.join(', ') + '.' + (p.scroll || p.funnel ? '' : ADMIN ? ' Choose where else it shows under Admin → Partners → Pop-up banners.' : ' TWA chooses which banners also pop up on scroll or in the sign-up.') + '</div>'; }
    if (!ADMIN && !c.active) note += '<div class="pb-note warn">' + esc(c.company) + '’s Industry Partner membership isn’t active, so this can’t go live until it is.</div>';
    if (!ADMIN && !offers.some(function (o) { return o.live; })) note += '<div class="pb-note warn">You need an <b>approved offer</b> for the button to add. Add one under <a href="#industry-partner">Industry Partner</a>.</div>';
    app.innerHTML =
      '<div class="pb-tabs">' + list.map(function (x) { return '<button type="button" class="pb-tab' + (x.id === cur ? ' on' : '') + '" data-pick="' + x.id + '">' + esc(x.draft.headline || 'Untitled') + ' <span class="pb-st ' + x.status + '">' + STATUS[x.status] + '</span></button>'; }).join('') + '</div>' + note +
      '<div class="pb-grid"><form class="pb-form" id="pb-form" autocomplete="off">' +
        grp('offer', 1, ADMIN ? 'What the button does' : 'Your offer', ADMIN ? 'Where people go when they click yes' : 'What people get when they click yes',
          (ADMIN ? sel('action', 'When someone clicks yes', [['join', 'Open the membership sign-up'], ['link', 'Go to a page or link'], ['offer', 'Add a partner’s offer to their cart']], '', true) : '') +
          (!ADMIN || form.action === 'offer' ? sel('offerId', ADMIN ? 'Which offer' : 'The offer the button adds to their cart', offers.map(function (o) { return [o.id, o.title + ' · ' + o.price + (o.live ? '' : ' (not approved yet)')]; }), 'They pay for it in the same checkout as their membership.') : '') +
          (ADMIN && form.action === 'link' ? inp('link', 'Link', 'e.g. /events.html or https://…', 'A page on this site opens in place; another website opens in a new tab.') : '') +
          '<div class="field"><label>Colour</label><div class="pb-color"><input type="color" name="color" value="' + esc(form.color) + '" aria-label="Colour"><span class="hint">Used for the button, highlights and the deal box.</span></div></div>') +
        grp('words', 2, 'Headline & description', 'The big words people read first',
          inp('headline', 'Headline', 'e.g. Protect your herd this season') +
          inp('highlight', 'Words to show in colour (optional)', 'e.g. this season', 'Copy a few words from the headline.') +
          area('lead', 'Description', 'Two or three sentences about the offer') +
          inp('kicker', 'Small label above the headline (optional)', 'e.g. TWA Industry Partner')) +
        grp('pic', 3, 'Picture', 'The image on the right of the pop-up',
          '<div class="field"><div class="pb-seg" role="group" aria-label="Picture type"><button type="button" data-mode="build" class="' + (form.bannerMode === 'build' ? 'on' : '') + '">Make one for me</button><button type="button" data-mode="upload" class="' + (form.bannerMode === 'upload' ? 'on' : '') + '">Use my own image</button></div></div>' +
          (form.bannerMode === 'build'
            ? up('photo', 'Background photo (optional)', 'A wide photo works best. Click the small picture to choose the part that must stay in view.') + inp('bannerTitle', 'Big text on the picture', 'e.g. your company name') + inp('bannerSub', 'Small text under it (optional)', 'e.g. 15% off for TWA members') + (ADMIN ? '' : '<p class="hint">Your logo is added automatically.</p>')
            : up('banner', 'Your image', 'Best at 2400 × 1000 px, with your logo and words in the left two-thirds. Click the small picture to choose the part that must stay in view.'))) +
        grp('btn', 4, 'Button text', '“' + esc(form.cta || 'Yes please') + '”',
          inp('cta', 'Yes button', 'e.g. Add to my membership') +
          inp('decline', '“No thanks” link', 'e.g. Not now', 'In the membership sign-up this always reads “No thanks, continue to checkout”.')) +
        grp('deal', 5, 'Deal box', 'Optional · the coloured box under the description',
          inp('dealTitle', 'Title', 'e.g. 15% off feed') + inp('dealSub', 'Second line', 'e.g. All orders through June') + inp('dealPill', 'Small tag', 'e.g. Members only') + (ADMIN ? '' : '<p class="hint">The offer’s price is shown in the corner automatically.</p>')) +
        grp('points', 6, 'Key points', 'Optional · up to three ticks under the picture',
          [0, 1, 2].map(function (i) { return '<div class="pb-two"><div class="field"><label>Point ' + (i + 1) + '</label><input class="control" data-b="' + i + '" data-bk="title" value="' + esc(form.bullets[i].title) + '" maxlength="60" placeholder="' + ['e.g. Proven sires', 'e.g. Fast delivery', 'e.g. Support'][i] + '"></div><div class="field"><label>Detail</label><input class="control" data-b="' + i + '" data-bk="text" value="' + esc(form.bullets[i].text) + '" maxlength="160" placeholder="' + ['e.g. Top 1% carcass EBVs', 'e.g. Ships in 2 weeks', 'e.g. Free advice'][i] + '"></div></div>'; }).join('') +
          inp('footnote', 'Small print (optional)', 'e.g. Offered by Acme Feeds, a TWA Industry Partner.') + inp('bannerLabel', 'Corner label on the picture (optional)', 'e.g. Fort Worth, Texas · 2027')) +
      '</form><div class="pb-prev" id="pb-prev"><div class="pb-ptabs" role="tablist" aria-label="Preview">' +
        [['pop', 'Pop-up'], ['desk', 'In the sign-up'], ['phone', 'On a phone'], ['page', 'Share button']].map(function (t) { return '<button type="button" role="tab" aria-selected="' + (PTAB === t[0]) + '" class="' + (PTAB === t[0] ? 'on' : '') + '" data-ptab="' + t[0] + '">' + t[1] + '</button>'; }).join('') +
        '</div><div class="pb-stage"><div class="pb-fr" data-fr="cur"></div></div><p class="pb-cap" id="pb-cap">' + PCAP[PTAB] + '</p></div></div>' +
      '<div class="pb-bar"><span class="grow" id="pb-msg"><b>' + STATUS[p.status] + '</b>' + (p.missing.length ? (ADMIN ? ' · Before you can publish: ' : ' · Before you can send it: ') + esc(p.missing.join('; ')) : '') + '</span>' +
        '<button class="button secondary small" type="button" id="pb-del">Delete</button><button class="button secondary small" type="button" id="pb-save">Save draft</button><button class="button small" type="button" id="pb-send">' + (ADMIN ? (p.status === 'approved' ? 'Published ✓' : 'Publish') : p.status === 'approved' ? 'Approved ✓' : p.status === 'pending' ? 'Sent for approval' : 'Send for approval') + '</button></div>' +
      (p.hasLive ? '<div class="pb-grp" style="margin-top:14px"><h4>Share your live pop-up banner</h4><div class="pb-share"><input class="control" readonly id="pb-share-link" value="' + esc(location.origin + '/promo.html?p=' + p.id) + '"><button class="button secondary small" type="button" data-copy="pb-share-link">Copy link</button></div>' +
        '<div class="pb-share"><input class="control" readonly id="pb-share-code" value="' + esc('<a href="' + location.origin + '/promo.html?p=' + p.id + '" style="display:inline-block;padding:12px 22px;border-radius:999px;background:' + p.live.color + ';color:#fff;font:700 15px Arial,sans-serif;text-decoration:none">' + (p.live.cta || 'See the offer') + ' →</a>') + '"><button class="button secondary small" type="button" data-copy="pb-share-code">Copy button code</button></div>' +
        '<small class="hint" style="display:block;margin-top:6px;color:#869195;font-size:9.5px">The link and button always show your approved version.</small></div>' : '');
    bind(p); paint();
    function grp(k, n, t, sub, h) { var o = OPEN[k] !== undefined ? OPEN[k] : n <= 3; return '<details class="pb-grp" data-g="' + k + '"' + (o ? ' open' : '') + '><summary><span class="pb-n">' + n + '</span><span class="pb-st2"><b>' + t + '</b><small>' + sub + '</small></span></summary><div class="pb-body">' + h + '</div></details>'; }
    function inp(k, l, ph, hint) { return '<div class="field"><label for="pb-' + k + '">' + l + '</label><input class="control" id="pb-' + k + '" name="' + k + '" value="' + esc(form[k]) + '" placeholder="' + esc(ph || '') + '">' + (hint ? '<p class="hint">' + hint + '</p>' : '') + '</div>'; }
    function area(k, l, ph) { return '<div class="field"><label for="pb-' + k + '">' + l + '</label><textarea class="control" id="pb-' + k + '" name="' + k + '" placeholder="' + esc(ph || '') + '" maxlength="320">' + esc(form[k]) + '</textarea></div>'; }
    function sel(k, l, opts, hint, noBlank) { return '<div class="field"><label for="pb-' + k + '">' + l + '</label><select class="control" id="pb-' + k + '" name="' + k + '">' + (noBlank ? '' : '<option value="">Choose an offer…</option>') + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === form[k] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>' + (hint ? '<p class="hint">' + hint + '</p>' : '') + '</div>'; }
    function up(k, l, hint) { var u = k === 'banner' ? p.draft.bannerUrl : p.draft.photoUrl; return '<div class="field"><label>' + l + '</label><div class="pb-up"><span class="thumb" data-focus title="Click to set the focus point" style="' + (u ? 'background-image:url(\'' + esc(u) + '\')' : '') + '"><i style="left:' + form.focusX + '%;top:' + form.focusY + '%"></i></span><label class="button secondary small">' + (u ? 'Replace' : 'Upload') + '<input type="file" accept="image/jpeg,image/png,image/webp" data-up="' + k + '"></label>' + (u ? '<button class="button secondary small" type="button" data-clear="' + k + '">Remove</button>' : '') + '</div><p class="hint">' + hint + '</p></div>'; }
  }
  // The data the renderer needs, from the form plus what only the server knows (logo, offer price, image URLs).
  function view() {
    var p = promo(), c = company(p), o = form.action === 'offer' ? (c.offers || []).find(function (x) { return x.id === form.offerId; }) : null;
    return Object.assign({}, form, { id: p.id, company: c.company, logo: p.draft.logo, bannerUrl: imgUrl(form.banner), photoUrl: imgUrl(form.photo), offer: o ? { id: o.id, title: o.title, price: o.price } : null });
  }
  var urls = {};
  function imgUrl(id) { return id ? (urls[id] || '/api/promo-image/' + id) : ''; }
  function bind(p) {
    app.querySelectorAll('[data-pick]').forEach(function (b) { b.onclick = function () { if (dirty && !confirm('You have unsaved changes. Switch anyway?')) return; cur = b.dataset.pick; render(); }; });
    var f = document.getElementById('pb-form');
    f.addEventListener('input', function (e) { var t = e.target; if (t.dataset.b != null) form.bullets[+t.dataset.b][t.dataset.bk] = t.value; else if (t.name) form[t.name] = t.value; dirty = true; schedule(); });
    f.addEventListener('input', changed); f.addEventListener('change', changed);
    f.addEventListener('change', function (e) { var t = e.target; if (t.name === 'offerId' || t.name === 'color') { form[t.name] = t.value; dirty = true; schedule(); } if (t.name === 'action') { form.action = t.value; dirty = true; rerenderForm(JSON.parse(JSON.stringify(form))); } });
    f.querySelectorAll('[data-mode]').forEach(function (b) { b.onclick = function () { form.bannerMode = b.dataset.mode; dirty = true; var keep = JSON.parse(JSON.stringify(form)); rerenderForm(keep); }; });
    f.querySelectorAll('[data-up]').forEach(function (inp) { inp.onchange = function () { if (inp.files[0]) upload(inp.dataset.up, inp.files[0], inp); }; });
    f.querySelectorAll('[data-clear]').forEach(function (b) { b.onclick = function () { form[b.dataset.clear] = ''; dirty = true; rerenderForm(JSON.parse(JSON.stringify(form))); }; });
    f.querySelectorAll('[data-focus]').forEach(function (t) { t.onclick = function (e) { var r = t.getBoundingClientRect(); form.focusX = Math.round((e.clientX - r.left) / r.width * 100); form.focusY = Math.round((e.clientY - r.top) / r.height * 100); t.querySelector('i').style.left = form.focusX + '%'; t.querySelector('i').style.top = form.focusY + '%'; dirty = true; schedule(); }; });
    app.querySelectorAll('details.pb-grp').forEach(function (d) { d.addEventListener('toggle', function () { OPEN[d.dataset.g] = d.open; }); });
    app.querySelectorAll('[data-ptab]').forEach(function (b) { b.onclick = function () {
      PTAB = b.dataset.ptab; app.querySelectorAll('[data-ptab]').forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); });
      var box = app.querySelector('[data-fr="cur"]'); box.innerHTML = ''; box.style.height = ''; document.getElementById('pb-cap').textContent = PCAP[PTAB]; paint();
    }; });
    document.getElementById('pb-save').onclick = function () { save(false); };
    document.getElementById('pb-send').onclick = function () { if ((p.status === 'approved' || p.status === 'pending') && !dirty) return; save(true); };
    document.getElementById('pb-del').onclick = function () { if (!confirm('Delete this pop-up banner?' + (p.hasLive ? ' It stops showing everywhere, and its link stops working.' : ''))) return; api(BASE + '/' + p.id, 'DELETE').then(function (j) { if (!j._ok) { alert(j.error); return; } D = j; dirty = false; cur = null; render(); toast('Pop-up banner deleted'); }); };
    app.querySelectorAll('[data-copy]').forEach(function (b) { b.onclick = function () { var i = document.getElementById(b.dataset.copy); i.select(); try { navigator.clipboard.writeText(i.value); } catch (e) { document.execCommand('copy'); } toast('Copied'); }; });
  }
  // Once something changes, the bar offers to save or send it (an approved version keeps running until TWA approves the edit).
  function changed() {
    var p = promo(), m = document.getElementById('pb-msg'), send = document.getElementById('pb-send'); if (!p || !m) return;
    m.innerHTML = '<b>Unsaved changes</b>' + (p.hasLive ? (ADMIN ? ' · the published version keeps running until you publish these' : ' · your approved version keeps running until TWA approves the new one') : '');
    send.textContent = ADMIN ? 'Publish changes' : 'Send for approval'; send.disabled = false;
  }
  // Re-draw the form (e.g. after switching banner type) without losing what's typed.
  function rerenderForm(keep) { var p = promo(); var saved = p.draft; p.draft = Object.assign({}, saved, keep, { bannerUrl: imgUrl(keep.banner), photoUrl: imgUrl(keep.photo) }); render(); form = keep; p.draft = saved; dirty = true; paint(); }
  function upload(kind, file, inp) {
    var p = promo(), max = kind === 'banner' ? 2400 : 1800;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { alert('Use a JPG, PNG or WebP image.'); return; }
    var lab = inp.closest('label'), was = lab.firstChild.textContent; lab.firstChild.textContent = 'Uploading…';
    shrink(file, max).then(function (dataUrl) { return api(BASE + '/' + p.id + '/image', 'POST', { dataUrl: dataUrl }).then(function (j) { if (!j._ok) throw new Error(j.error || 'Upload failed'); urls[j.id] = dataUrl; form[kind] = j.id; form.focusX = 50; form.focusY = 50; dirty = true; rerenderForm(JSON.parse(JSON.stringify(form))); toast('Image added. Save to keep it.'); }); })
      .catch(function (e) { alert(e.message || 'That image couldn’t be uploaded.'); lab.firstChild.textContent = was; });
  }
  function shrink(file, max) {
    return new Promise(function (res, rej) {
      var img = new Image(), u = URL.createObjectURL(file);
      img.onload = function () { var k = Math.min(1, max / img.naturalWidth), c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        var x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        var q = .86, d = c.toDataURL('image/jpeg', q); while (d.length > 3.2e6 && q > .5) { q -= .1; d = c.toDataURL('image/jpeg', q); } res(d); };
      img.onerror = function () { rej(new Error('That file couldn’t be read as an image.')); }; img.src = u;
    });
  }
  function save(submit) {
    var p = promo(), btn = document.getElementById(submit ? 'pb-send' : 'pb-save'), was = btn.textContent; btn.disabled = true; btn.textContent = 'Saving…';
    api(BASE + '/' + p.id, 'PUT', ADMIN ? { draft: form, publish: submit } : { draft: form, submit: submit }).then(function (j) {
      btn.disabled = false; btn.textContent = was;
      if (!j._ok) { document.getElementById('pb-msg').innerHTML = '<b style="color:#a3122f">' + esc(j.error) + '</b>'; return; }
      D = j; dirty = false; render(); toast(submit ? (ADMIN ? 'Published' : 'Sent to TWA for approval') : 'Draft saved');
    });
  }
  // ----- previews -----
  function schedule() { clearTimeout(timer); timer = setTimeout(paint, 150); }
  function frame(key, w, h0) {
    var box = app.querySelector('[data-fr="' + key + '"]'); if (!box) return null;
    var f = box.querySelector('iframe');
    if (!f) { f = document.createElement('iframe'); f.title = 'Preview'; f.setAttribute('tabindex', '-1'); f.setAttribute('aria-hidden', 'true'); f.src = '/promo-frame.html'; f.style.width = w + 'px'; f.style.height = h0 + 'px'; box.appendChild(f); f._ready = false; f.onload = function () { f._ready = true; paint(); }; }
    return { box: box, f: f, w: w };
  }
  function fit(fr, mode, outW) {
    if (!fr || !fr.f._ready || !fr.f.contentWindow.render) return;
    var h = fr.f.contentWindow.render(view(), mode), k = outW / fr.w;
    fr.f.style.height = h + 'px'; fr.f.style.transform = 'scale(' + k + ')'; fr.box.style.width = outW + 'px'; fr.box.style.height = Math.ceil(h * k) + 'px';
  }
  var PT = { pop: [1280, 'popup'], desk: [1180, 'funnel'], phone: [390, 'funnel'], page: [760, 'page'] };
  function paint() {
    if (!form || !window.TWAPromo) return;
    var prev = document.getElementById('pb-prev'); if (!prev) return;
    var W = (prev.querySelector('.pb-stage') || prev).clientWidth || 640, t = PT[PTAB];
    fit(frame('cur', t[0], 800), t[1], PTAB === 'phone' ? Math.min(300, W) : W);
  }
  window.addEventListener('resize', function () { clearTimeout(timer); timer = setTimeout(paint, 200); });
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  var sc = document.createElement('script'); sc.src = '/assets/twa-promo.js?v=2'; sc.onload = function () { TWAPromo.css(); paint(); }; document.head.appendChild(sc);
  // Wait until the member is signed in, then load (the section stays hidden for members who aren't partners).
  (function w(n) { fetch(ADMIN ? '/api/admin/me' : '/api/member/me', { cache: 'no-store' }).then(function (r) { if (r.ok) load(); else if (n < 60) setTimeout(function () { w(n + 1); }, 2500); }).catch(function () {}); })(0);
  window.addEventListener('twa-partners-changed', function () { load(cur); });
})();
