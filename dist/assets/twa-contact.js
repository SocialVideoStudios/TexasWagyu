/* "Contact TWA" links (footer and elsewhere) open a small contact pop-up instead of jumping to the homepage. */
(function () {
  var EMAIL = 'info@texaswagyuassociation.org', PHONE = '(817) 200-8555', TEL = '+18172008555';
  var css = '' +
    '#twa-ct{position:fixed;inset:0;z-index:6000;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(9,20,30,.55);opacity:0;transition:opacity .18s ease}' +
    '#twa-ct.on{opacity:1}#twa-ct[hidden]{display:none!important}' +
    '#twa-ct .ct-box{position:relative;width:100%;max-width:400px;background:var(--paper,#fffdf8);color:var(--ink,#17243c);border-radius:14px;box-shadow:0 24px 60px rgba(0,0,0,.3);padding:26px 24px 20px;font-family:var(--sans,Arial,sans-serif);transform:translateY(8px) scale(.98);transition:transform .2s cubic-bezier(.2,.8,.2,1)}' +
    '#twa-ct.on .ct-box{transform:none}' +
    '#twa-ct h2{margin:0 0 4px;font-family:var(--serif,Georgia,serif);font-size:1.5rem;font-weight:400;color:var(--navy,#102b60)}' +
    '#twa-ct .ct-sub{margin:0 0 18px;color:var(--muted,#687386);font-size:.92rem;line-height:1.45}' +
    '#twa-ct .ct-row{display:flex;align-items:center;gap:12px;padding:12px 14px;border:1px solid var(--line,#ded9cd);border-radius:10px;margin-bottom:10px;text-decoration:none;color:inherit;background:#fff;transition:border-color .15s,background .15s}' +
    '#twa-ct .ct-row:hover,#twa-ct .ct-row:focus-within{border-color:var(--navy,#102b60);background:var(--cream,#f5f1e8);outline:none}' +
    '#twa-ct .ct-ic{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:var(--navy,#102b60);color:#fff}' +
    '#twa-ct .ct-txt{min-width:0;flex:1}#twa-ct .ct-txt small{display:block;font-size:.74rem;text-transform:uppercase;letter-spacing:.06em;color:var(--muted,#687386)}' +
    '#twa-ct .ct-txt b{display:block;font-weight:600;font-size:.98rem;overflow-wrap:anywhere}' +
    '#twa-ct .ct-copy{flex:none;border:0;background:none;color:var(--navy,#102b60);font:inherit;font-size:.8rem;font-weight:600;cursor:pointer;padding:6px 4px}' +
    '#twa-ct .ct-note{margin:14px 0 0;font-size:.84rem;color:var(--muted,#687386);line-height:1.45}#twa-ct .ct-note a{color:var(--navy,#102b60)}' +
    '#twa-ct .ct-x{position:absolute;top:10px;right:10px;width:34px;height:34px;border:0;border-radius:50%;background:none;font-size:20px;line-height:1;color:var(--muted,#687386);cursor:pointer}' +
    '#twa-ct .ct-x:hover{background:var(--cream,#f5f1e8);color:var(--ink,#17243c)}' +
    '@media (prefers-reduced-motion:reduce){#twa-ct,#twa-ct .ct-box{transition:none}}';
  var ic = {
    phone: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>',
    mail: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/></svg>'
  };
  var box, lastFocus;
  function build() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    box = document.createElement('div'); box.id = 'twa-ct'; box.hidden = true;
    box.innerHTML = '<div class="ct-box" role="dialog" aria-modal="true" aria-labelledby="twa-ct-h">' +
      '<button type="button" class="ct-x" aria-label="Close">&times;</button>' +
      '<h2 id="twa-ct-h">Contact TWA</h2><p class="ct-sub">Call or email the TWA office. We usually reply within one to two business days.</p>' +
      '<div class="ct-row"><a style="all:unset;display:flex;align-items:center;gap:12px;flex:1;cursor:pointer" href="tel:' + TEL + '"><span class="ct-ic">' + ic.phone + '</span><span class="ct-txt"><small>Phone</small><b>' + PHONE + '</b></span></a><button type="button" class="ct-copy" data-copy="' + PHONE + '">Copy</button></div>' +
      '<div class="ct-row"><a style="all:unset;display:flex;align-items:center;gap:12px;flex:1;min-width:0;cursor:pointer" href="mailto:' + EMAIL + '"><span class="ct-ic">' + ic.mail + '</span><span class="ct-txt"><small>Email</small><b>' + EMAIL + '</b></span></a><button type="button" class="ct-copy" data-copy="' + EMAIL + '">Copy</button></div>' +
      '<p class="ct-note">Members who are signed in can also use <b>Messages</b> in the member dashboard. For common questions, see <a href="/support.html">Customer support</a>.</p></div>';
    document.body.appendChild(box);
    box.addEventListener('click', function (e) {
      if (e.target === box || e.target.closest('.ct-x')) return close();
      var c = e.target.closest('[data-copy]');
      if (c) {
        var v = c.getAttribute('data-copy'), done = function () { c.textContent = 'Copied'; setTimeout(function () { c.textContent = 'Copy'; }, 1500); };
        if (navigator.clipboard) navigator.clipboard.writeText(v).then(done, function () {}); else done();
      }
    });
    document.addEventListener('keydown', function (e) {
      if (box.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') { // keep focus inside the pop-up
        var f = box.querySelectorAll('a,button'), a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    });
  }
  function open() {
    if (!box) build();
    lastFocus = document.activeElement; box.hidden = false;
    requestAnimationFrame(function () { box.classList.add('on'); box.querySelector('.ct-x').focus(); });
  }
  function close() {
    box.classList.remove('on');
    setTimeout(function () { box.hidden = true; }, 180);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  window.TWAContact = { open: open, close: close };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var h = a.getAttribute('href') || '';
    if (/(^|index\.html)#contact$/.test(h) && /contact/i.test(a.textContent) || a.hasAttribute('data-contact')) { e.preventDefault(); open(); }
  });
  if (location.hash === '#contact-popup') open();
})();
