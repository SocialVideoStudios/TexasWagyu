/* Gentle "immersive" scroll for the homepage. To turn it off, remove the twa-motion.js script tag from index.html. */
(function () {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var css = document.createElement('style');
  css.textContent =
    /* base blocks: a slow, short rise */
    '.mo{opacity:0;transform:translate3d(0,16px,0);transition:opacity 1.4s cubic-bezier(.25,.6,.3,1),transform 1.6s cubic-bezier(.25,.6,.3,1)}' +
    '.mo.in{opacity:1;transform:none}' +
    /* cards: glide up a little, ease from 98% scale and come softly into focus */
    '.mo-card{opacity:0;transform:translate3d(0,20px,0) scale(.98);filter:blur(3px);transform-origin:50% 100%;transition:opacity 1.5s cubic-bezier(.25,.6,.3,1),transform 1.8s cubic-bezier(.25,.6,.3,1),filter 1.4s cubic-bezier(.25,.6,.3,1)}' +
    '.mo-card.in{opacity:1;transform:none;filter:none}' +
    /* headings: the label rule draws in, then the title, then the intro */
    '.mo-head .eyebrow:before{transform:scaleX(0);transform-origin:left;transition:transform 1.4s cubic-bezier(.25,.6,.3,1) .1s}.mo-head.in .eyebrow:before{transform:scaleX(1)}' +
    '.mo-head h2{opacity:0;transform:translate3d(0,12px,0);transition:opacity 1.4s cubic-bezier(.25,.6,.3,1) .3s,transform 1.6s cubic-bezier(.25,.6,.3,1) .3s}.mo-head.in h2{opacity:1;transform:none}' +
    '.mo-head .section-intro,.mo-head>p{opacity:0;transition:opacity 1.6s cubic-bezier(.25,.6,.3,1) .6s}.mo-head.in .section-intro,.mo-head.in>p{opacity:1}' +
    '.hero .hero-inner{will-change:transform,opacity}' +
    '#benefits .mo-card{transition:opacity 1.6s cubic-bezier(.25,.6,.3,1),transform 1.9s cubic-bezier(.25,.6,.3,1),filter 1.5s cubic-bezier(.25,.6,.3,1);transform:translate3d(0,28px,0) scale(.975)}#benefits .mo-card.in{transform:none}' +
    '#benefits .mo-head h2{transition:opacity 1.6s cubic-bezier(.25,.6,.3,1) .25s,transform 1.8s cubic-bezier(.25,.6,.3,1) .25s}#benefits .mo-head .section-intro{transition:opacity 1.7s cubic-bezier(.25,.6,.3,1) .55s}' +
    '.mo-img .ct-pic{transform:scale(1.06);transition:transform 2.4s cubic-bezier(.25,.6,.3,1) .15s}.mo-img.in .ct-pic{transform:scale(1)}';
  document.head.appendChild(css);

  // What fades up: section headings, cards and blocks below the hero (not the hero itself).
  var sel = ['#benefits .section-head', '#benefits .benefit',
    '#benefits .benefits-deals', '#about .section-head', '#about .storefront-intro', '#about .storefront-side', '#about .store-tools', '#learn .section-head', '#learn .lib-rail',
    '#membership .join-inner > *', '#contact .ct-head', '#contact .ct-tile', '#contact .ct-social', 'footer .footer-main > div'];
  var els = [];
  sel.forEach(function (s) { document.querySelectorAll(s).forEach(function (el) { if (els.indexOf(el) < 0 && !el.closest('.hero')) els.push(el); }); });
  var CARD = '.benefit, .ct-tile, .benefits-deals, .storefront-side, .store-tools';
  els.forEach(function (el) {
    if (el.matches('.section-head, .ct-head')) el.classList.add('mo-head');
    else if (el.matches(CARD)) el.classList.add('mo-card');
    else el.classList.add('mo');
  });
  document.querySelectorAll('#contact .ct-tile').forEach(function (el) { el.classList.add('mo-img'); });

  var io = new IntersectionObserver(function (es) {
    // stagger siblings that arrive together
    var batch = es.filter(function (e) { return e.isIntersecting; });
    batch.sort(function (a, b) { return (a.boundingClientRect.top - b.boundingClientRect.top) || (a.boundingClientRect.left - b.boundingClientRect.left); });
    batch.forEach(function (e, i) { var slow = e.target.closest('#benefits'); setTimeout(function () { e.target.classList.add('in'); }, i * (slow ? 260 : 180)); io.unobserve(e.target); });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  var ioSlow = new IntersectionObserver(function (es) { es.filter(function (e) { return e.isIntersecting; }).sort(function (a, b) { return (a.boundingClientRect.top - b.boundingClientRect.top) || (a.boundingClientRect.left - b.boundingClientRect.left); }).forEach(function (e, i) { setTimeout(function () { e.target.classList.add('in'); }, i * 260); ioSlow.unobserve(e.target); }); }, { rootMargin: '0px 0px -12% 0px', threshold: 0.1 });
  els.forEach(function (el) { (el.closest('#benefits') ? ioSlow : io).observe(el); });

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
    var cue = hero.querySelector('.hero-cue'); if (cue) cue.style.opacity = String(Math.max(0, 1 - p * 4));
    if (inner) { inner.style.transform = 'translateY(' + Math.round(y * 0.18) + 'px)'; inner.style.opacity = String(1 - p * 0.55); }
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
  frame();
})();
