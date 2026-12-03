/* Gentle "immersive" scroll for the homepage. To turn it off, remove the twa-motion.js script tag from index.html. */
(function () {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var css = document.createElement('style');
  css.textContent =
    '.mo{opacity:0;transform:translateY(28px);transition:opacity .9s cubic-bezier(.2,.7,.2,1),transform .9s cubic-bezier(.2,.7,.2,1)}' +
    '.mo.in{opacity:1;transform:none}' +
    '.hero .hero-inner{will-change:transform,opacity}' +
    '.mo-img{overflow:hidden}.mo-img>img,.mo-img .ct-pic{transform:scale(1.08);transition:transform 1.6s cubic-bezier(.2,.7,.2,1)}.mo-img.in>img,.mo-img.in .ct-pic{transform:scale(1)}';
  document.head.appendChild(css);

  // What fades up: section headings, cards and blocks below the hero (not the hero itself).
  var sel = ['#benefits .section-head', '#benefits .benefit',
    '#benefits .benefits-deals', '#about .section-head', '#about .storefront-intro', '#about .storefront-side', '#about .store-tools', '#learn .section-head', '#learn .lib-rail',
    '#membership .join-inner > *', '#contact .ct-head', '#contact .ct-tile', '#contact .ct-social', 'footer .footer-main > div'];
  var els = [];
  sel.forEach(function (s) { document.querySelectorAll(s).forEach(function (el) { if (els.indexOf(el) < 0 && !el.closest('.hero')) els.push(el); }); });
  els.forEach(function (el) { el.classList.add('mo'); });
  document.querySelectorAll('#contact .ct-tile').forEach(function (el) { el.classList.add('mo-img'); });

  var io = new IntersectionObserver(function (es) {
    // stagger siblings that arrive together
    var batch = es.filter(function (e) { return e.isIntersecting; });
    batch.forEach(function (e, i) { setTimeout(function () { e.target.classList.add('in'); }, i * 90); io.unobserve(e.target); });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  els.forEach(function (el) { io.observe(el); });

  // Hero: the photo drifts a little slower than the page, and the text eases up and softens.
  var hero = document.querySelector('.hero'), inner = hero && hero.querySelector('.hero-inner');
  if (!hero) return;
  var ticking = false;
  function frame() {
    ticking = false;
    var y = window.scrollY, h = hero.offsetHeight || 1;
    if (y > h * 1.2) return;
    var p = Math.min(1, y / h);
    hero.style.backgroundPosition = '0 0, center calc(55% + ' + Math.round(y * 0.25) + 'px)';
    if (inner) { inner.style.transform = 'translateY(' + Math.round(y * 0.18) + 'px)'; inner.style.opacity = String(1 - p * 0.55); }
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
  frame();
})();
