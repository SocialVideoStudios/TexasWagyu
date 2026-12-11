/* Pop-up banners on scroll: TWA picks which approved Industry Partner pop-up banners show as a visitor scrolls,
   on which pages and how far down (Admin → Partners → Pop-up banners). One per page view, at most one per visit,
   and the same banner isn't shown to a visitor again for a week. Never on dashboards, checkout or registration. */
(function () {
  var path = location.pathname === '/index.html' ? '/' : location.pathname;
  if (/^\/(admin|member-dashboard|member-login|membership-checkout|payment-complete|promo|registration|ticket)/.test(path)) return;
  var SEEN = 'twa-popup-seen', WEEK = 7 * 864e5;
  function seen() { try { return JSON.parse(localStorage.getItem(SEEN) || '{}') || {}; } catch (e) { return {}; } }
  try { if (sessionStorage.getItem('twa-popup-shown')) return; } catch (e) {}
  fetch('/api/promos?scroll=1').then(function (r) { return r.ok ? r.json() : { promos: [] }; }).then(function (j) {
    var s = seen(), now = Date.now();
    var list = (j.promos || []).filter(function (p) { return (!p.pages || !p.pages.length || p.pages.indexOf(path) >= 0) && !(s[p.id] && now - s[p.id] < WEEK); });
    if (!list.length) return;
    var p = list[Math.floor(Math.random() * list.length)], done = false;
    function shown(e) { // really on screen: something in it is the top element at its centre (rules out faded-out pop-ups)
      if (!e.getClientRects().length) return false; var r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight) return false;
      for (var a = e; a && a !== document.documentElement; a = a.parentElement) { var c = getComputedStyle(a); if (c.visibility === 'hidden' || +c.opacity < 0.05 || c.display === 'none') return false; }
      var t = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, r.top + Math.min(r.height / 2, 40))));
      return !!t && e.contains(t);
    }
    function busy() { // don't cover the sign-up or another open pop-up
      if (document.body.classList.contains('tj-open') || document.querySelector('.tp-ov')) return true;
      return [].some.call(document.querySelectorAll('[role="dialog"][aria-modal="true"],[aria-modal="true"]'), shown);
    }
    function check() {
      if (done) return;
      var max = document.documentElement.scrollHeight - innerHeight; if (max < 200) return; // too short to scroll
      if (scrollY / max * 100 < (p.pct || 50) || busy()) return;
      done = true; removeEventListener('scroll', onScroll);
      var go = function () {
        window.TWAPromo.open(p, { decline: 'Not now' });
        var x = seen(); x[p.id] = Date.now(); try { localStorage.setItem(SEEN, JSON.stringify(x)); sessionStorage.setItem('twa-popup-shown', '1'); } catch (e) {}
      };
      if (window.TWAPromo) go(); else { var sc = document.createElement('script'); sc.src = '/assets/twa-promo.js?v=2'; sc.onload = go; document.head.appendChild(sc); }
    }
    var t = 0; function onScroll() { if (!t) t = setTimeout(function () { t = 0; check(); }, 200); }
    addEventListener('scroll', onScroll, { passive: true });
  }).catch(function () {});
})();
