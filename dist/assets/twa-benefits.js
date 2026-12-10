/* TWA membership pricing + Industry Partner / Member Benefit data, loaded from the TWA database. */
(function () {
  'use strict';

  // ---------- Pricing ----------
  // New rates start March 1, 2027 (midnight US Central).
  var PRICE_CHANGE = new Date('2027-03-01T00:00:00-06:00');
  // Industry Partner pricing, per year: $495 includes the first offering,
  // the second offering adds $295, and each offering after that adds $195.
  var PARTNER_PRICES = { base: 495, second: 99, extra: 99 };
  var PARTNER_FEE = PARTNER_PRICES.base;
  function partnerFee(n) { n = Math.max(1, Number(n) || 0); return PARTNER_PRICES.base + (n >= 2 ? PARTNER_PRICES.second : 0) + Math.max(0, n - 2) * PARTNER_PRICES.extra; }
  function offeringPrice(i) { return i <= 0 ? 0 : i === 1 ? PARTNER_PRICES.second : PARTNER_PRICES.extra; } // i = how many offerings already exist
  // Keep in sync with assets/twa-join.js (the Join pop-up).
  var PLANS = {
    preferred:        { label: 'Preferred',      before: 150,  after: 200,  term: 'annual' },
    'preferred-plus': { label: 'Preferred Plus', before: 433,  after: 433,  term: 'annual', saves: 300 },
    lifetime:         { label: 'Lifetime',       before: 1500, after: 1500, term: 'once' }
  };
  function now() { return new Date(); }
  function beforeIncrease(d) { return (d || now()) < PRICE_CHANGE; }
  function yearlyPrice(planKey, d) { var p = PLANS[planKey]; if (!p) return 0; return beforeIncrease(d) ? p.before : p.after; }
  function planPrice(planKey, years, d) {
    var p = PLANS[planKey]; if (!p) return 0;
    if (p.term === 'once') return yearlyPrice(planKey, d);
    return yearlyPrice(planKey, d);
  }
  function money(n) { return '$' + Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 0 }); }
  // Business categories from Admin (partners can add their own via "Other").
  try { fetch('/api/partner-categories', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (!j || !j.categories) return; var c = window.TWA && TWA.CATEGORIES; if (c) { c.length = 0; j.categories.concat([j.other || 'Other']).forEach(function (x) { c.push(x); }); } try { window.dispatchEvent(new Event('twa-categories')); } catch (e) {} }).catch(function () {}); } catch (e) {}
  // Live prices from Admin → Pricing replace the defaults above once they load.
  try {
    fetch('/api/pricing', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j) return;
      if (j.partnerFees) { Object.assign(PARTNER_PRICES, j.partnerFees); PARTNER_FEE = PARTNER_PRICES.base; if (window.TWA && TWA.pricing) TWA.pricing.PARTNER_FEE = PARTNER_FEE; }
      (j.cards || []).forEach(function (c) {
        if (c.change && c.change.date) PRICE_CHANGE = new Date(c.change.date + 'T00:00:00-06:00');
        PLANS[c.key] = { label: c.name, before: c.price, after: c.change ? c.change.price : c.price, term: c.billing === 'once' ? 'once' : 'annual' };
      });
      if (window.TWA && TWA.pricing) TWA.pricing.PRICE_CHANGE = PRICE_CHANGE;
      changed();
    }).catch(function () {});
  } catch (e) {}

  // ---------- Store: the TWA database, through the site's API ----------
  // Pages pick a scope with data-scope on this script tag:
  //   public (default): approved benefits, no promo codes · mine: the signed-in member's partnership · admin: everything (staff only)
  var SCOPE = (document.currentScript && document.currentScript.dataset.scope) || 'public';
  var cache = { partners: [] }, state = { loaded: false, signedIn: null, member: null, myId: null, error: '' };
  function changed() { try { window.dispatchEvent(new CustomEvent('twa-partners-changed')); } catch (e) {} }
  function api(method, url, body) {
    return fetch(url, { method: method, cache: 'no-store', headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) { var e = new Error(d.error || 'Request failed'); e.status = r.status; throw e; } return d; }); });
  }
  // A member can have several partner companies; the dashboard shows one at a time (remembered in this browser).
  var SEL_KEY = 'twa-ip-sel';
  function selId() { try { var u = new URLSearchParams(location.search).get('partner'); if (u) { localStorage.setItem(SEL_KEY, u); return u; } return localStorage.getItem(SEL_KEY) || ''; } catch (e) { return ''; } }
  function setSel(id) { try { if (id) localStorage.setItem(SEL_KEY, id); else localStorage.removeItem(SEL_KEY); } catch (e) {} }
  function setMine(d) { state.member = d.member || state.member; cache.partners = d.partner ? [d.partner] : []; state.myId = d.partner ? d.partner.id : null; if (d.partners) state.companies = d.partners; if (d.partner) setSel(d.partner.id); }
  function selectCompany(id) { setSel(id); return load(); }
  function load() {
    var url = SCOPE === 'admin' ? '/api/admin/partners' : SCOPE === 'mine' ? '/api/partner/mine' + (selId() ? '?partner=' + encodeURIComponent(selId()) : '') : '/api/benefits';
    return api('GET', url).then(function (d) {
      if (SCOPE === 'mine') { setMine(d); state.signedIn = true; } else cache.partners = d.partners || [];
      state.loaded = true; state.error = ''; changed();
    }).catch(function (e) { state.loaded = true; if (e.status === 401) state.signedIn = false; else state.error = e.message; changed(); });
  }
  function read() { return cache; }
  function uid(prefix) { return prefix + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function notify(msg) { if (typeof window.announce === 'function') window.announce(msg); }

  function allPartners() { return cache.partners; }
  function getPartner(id) { return allPartners().find(function (p) { return p.id === id; }) || null; }
  // Saves are sent to the server; the page updates right away and again when the server answers.
  function savePartner(partner) {
    var i = cache.partners.findIndex(function (p) { return p.id === partner.id; });
    if (i >= 0) cache.partners[i] = partner; else cache.partners.push(partner);
    var req;
    if (SCOPE === 'mine') req = api('PUT', '/api/partner/mine', partner).then(function (d) { setMine(d);
      var c = d.category; if (c && (c.added || c.corrected)) { var L = window.TWA && TWA.CATEGORIES; if (L && L.indexOf(c.category) < 0) { L.splice(Math.max(0, L.length - 1), 0, c.category); L.sort(function (a, b) { return a === 'Other' ? 1 : b === 'Other' ? -1 : a.localeCompare(b); }); } try { window.dispatchEvent(new Event('twa-categories')); } catch (e) {}
        notify(c.added ? 'Added “' + c.category + '” to the business categories.' : 'Saved under “' + c.category + '”, which is already on the list.'); } });
    else if (SCOPE === 'admin') req = api('PATCH', '/api/admin/partners/' + encodeURIComponent(partner.id), { logoStatus: partner.logoStatus }).then(function (d) { var j = cache.partners.findIndex(function (p) { return p.id === partner.id; }); if (j >= 0 && d.partner) cache.partners[j] = d.partner; });
    else req = Promise.resolve();
    req.then(changed).catch(function (e) { notify(e.message || 'Could not save. Please try again.'); load(); });
    return partner;
  }
  function updateOffering(partnerId, offeringId, changes) {
    var p = getPartner(partnerId), o = p && (p.offerings || []).find(function (x) { return x.id === offeringId; });
    if (o) Object.keys(changes).forEach(function (k) { o[k] = changes[k]; });
    if (SCOPE === 'admin') api('PATCH', '/api/admin/offerings/' + encodeURIComponent(offeringId), changes).then(changed).catch(function (e) { notify(e.message || 'Could not save. Please try again.'); load(); });
    changed();
    return o || null;
  }
  function optIn() { return api('POST', '/api/partner/optin').then(function (d) { setMine({ partner: d.partner }); changed(); return d.partner; }); }
  // Partner charges go through Stripe checkout; complimentary ones (set by TWA staff) finish right away.
  function checkout(action, company) { return api('POST', '/api/pay/checkout', { kind: 'partner', action: action, partnerId: action === 'join' ? undefined : state.myId, company: company }).then(function (d) { if (d.partnerId) setSel(d.partnerId); if (d.done) return load().then(function () { return d; }); return d; }); }
  // Add a partner company (free), or activate the selected one (its yearly fee; free if TWA made it complimentary).
  function addCompany(name) { return api('POST', '/api/partner/company', { company: name }).then(function (d) { setSel(d.partnerId); return load().then(function () { return d; }); }); }
  function activate() { return api('POST', '/api/pay/checkout', { kind: 'partner', action: 'join', partnerId: state.myId }).then(function (d) { if (d.partnerId) setSel(d.partnerId); if (d.done) return load().then(function () { return d; }); return d; }); }
  function renew() { return api('POST', '/api/partner/renew').then(function (d) { setMine({ partner: d.partner }); changed(); return d.partner; }); }
  function myPartnerId() { return state.myId; }
  function setMyPartnerId() {}

  // ---------- Partner + offering helpers ----------
  function partnerActive(p, d) { return !!(p && p.paidUntil && new Date(p.paidUntil) > (d || now())); }
  function newPartner() {
    var paid = new Date(), until = new Date(paid); until.setFullYear(until.getFullYear() + 1);
    return { id: uid('partner'), company: '', ein: '', logo: '', website: '', category: '', contactName: '', email: '', phone: '',
      description: '', paidAt: paid.toISOString(), paidUntil: until.toISOString(), createdAt: paid.toISOString(), offerings: [] };
  }
  function newOffering() {
    return { id: uid('offer'), title: '', description: '', link: '', hasDiscount: true, discountType: 'percent', discountValue: '',
      code: '', redeem: '', estSavings: '', expires: '', status: 'draft', inCheckout: false, order: 999, submittedAt: '' };
  }
  function discountLabel(o) {
    if (!o || !o.hasDiscount) return '';
    var v = String(o.discountValue || '').trim();
    if (o.discountType === 'percent') return (v ? v.replace(/%$/, '') + '% off' : 'Member discount');
    if (o.discountType === 'amount') return (v ? money(String(v).replace(/[$,]/g, '')) + ' off' : 'Member discount');
    if (o.discountType === 'trial') { var a = String(o.afterValue || '').replace(/[%$,]/g, ''), then = o.afterType && Number(a) > 0 ? (o.afterType === 'percent' ? ', then ' + a + '% off' : ', then ' + money(a) + ' off') : ''; return (v ? 'First ' + v + ' free' : 'Free trial') + then; }
    return v ? 'Free: ' + v : 'Free with membership';
  }
  function priceLabel(o) { var n = Number(String(o && o.price || '').replace(/[$,]/g, '')); if (!(n > 0)) return ''; var t = '$' + n.toLocaleString('en-US', { maximumFractionDigits: 2 }); return o.pricePeriod === 'month' ? t + '/mo' : o.pricePeriod === 'year' ? t + '/yr' : t; }
  function savingsOf(o) { var n = Number(String(o && o.estSavings || '').replace(/[$,]/g, '')); return isFinite(n) && n > 0 ? n : 0; }
  function offerExpired(o, d) { return !!(o.expires && new Date(o.expires + 'T23:59:59') < (d || now())); }

  // Flatten offerings with their partner attached.
  function flat(filterFn) {
    var out = [];
    allPartners().forEach(function (p) { (p.offerings || []).forEach(function (o) { if (!filterFn || filterFn(o, p)) out.push({ offering: o, partner: p }); }); });
    return out;
  }
  // Public Member Benefits page: approved discounts from paid-up partners.
  function publicBenefits() {
    return flat(function (o, p) { return o.status === 'approved' && o.hasDiscount && partnerActive(p) && !offerExpired(o); })
      .sort(function (a, b) { return (a.offering.order - b.offering.order) || a.partner.company.localeCompare(b.partner.company); });
  }
  // Homepage logo scroll: paid-up partners with an approved logo.
  function homepageLogos() {
    return allPartners().filter(function (p) { return partnerActive(p) && p.logo && p.logoStatus === 'approved'; })
      .sort(function (a, b) { return (a.company || '').localeCompare(b.company || ''); });
  }
  // Checkout funnel: the subset admin switched on.
  function checkoutBenefits() { return publicBenefits().filter(function (x) { return x.offering.inCheckout; }); }

  // Shrink an uploaded logo so it fits comfortably in storage.
  function resizeImage(file, max) {
    max = max || 360;
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) return reject(new Error('Please choose an image file (PNG, JPG, SVG or WebP).'));
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('Could not read that file.')); };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error('Could not open that image.')); };
        img.onload = function () {
          var scale = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.width * scale)); c.height = Math.max(1, Math.round(img.height * scale));
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/png'));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  window.TWA = {
    pricing: { PRICE_CHANGE: PRICE_CHANGE, PLANS: PLANS, PARTNER_FEE: PARTNER_FEE, PARTNER_PRICES: PARTNER_PRICES, partnerFee: partnerFee, offeringPrice: offeringPrice, beforeIncrease: beforeIncrease, yearlyPrice: yearlyPrice, planPrice: planPrice, money: money },
    partners: { all: allPartners, get: getPartner, save: savePartner, updateOffering: updateOffering, myId: myPartnerId, setMyId: setMyPartnerId, optIn: optIn, renew: renew, checkout: checkout, addCompany: addCompany, activate: activate, select: selectCompany, companies: function () { return state.companies || []; }, reload: load, state: state, scope: SCOPE,
      isActive: partnerActive, create: newPartner, newOffering: newOffering, discountLabel: discountLabel, priceLabel: priceLabel, savingsOf: savingsOf,
      offerExpired: offerExpired, flat: flat, homepageLogos: homepageLogos, publicBenefits: publicBenefits, checkoutBenefits: checkoutBenefits, resizeImage: resizeImage },
    esc: esc,
    CATEGORIES: ['Genetics & semen', 'Feed & nutrition', 'Animal health & vet', 'Equipment & handling', 'Processing & butchery', 'Marketing & media', 'Financial & insurance', 'Software & services', 'Other']
  };
  load();
})();
