/* WagyuConX 2027 pop-up: appears once per visit, after the reader scrolls past the "Members save more" banner. */
(function () {
  // Off by default (2026-12-04). The "WagyuConX pop-up" switch in the homepage footer turns it on for that browser;
  // ?conx=on in the address previews it once.
  var KEY = 'twa-conx-offer-seen', PREF = 'twa-conx';
  function enabled() {
    if (/[?&]conx=on\b/.test(location.search)) return true;
    try { return localStorage.getItem(PREF) === 'on'; } catch (e) { return false; }
  }
  var seen = false;
  try { seen = !!sessionStorage.getItem(KEY); } catch (e) {}
  var anchor = document.querySelector('.benefits-deals') || document.getElementById('about');
  if (!anchor) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var css = document.createElement('style');
  css.textContent =
    '.cx-ov{position:fixed;inset:0;z-index:2147481000;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(20,8,18,.55);backdrop-filter:blur(5px);opacity:0;pointer-events:none;transition:opacity .9s cubic-bezier(.25,.6,.3,1)}' +
    '.cx-ov.open{opacity:1;pointer-events:auto}' +
    '.cx{position:relative;width:min(560px,100%);max-height:92vh;overflow:auto;border-radius:22px;background:#fff;border:2px solid #b0167a;box-shadow:0 40px 90px rgba(20,8,18,.45);transform:translateY(26px) scale(.97);opacity:0;transition:transform 1.2s cubic-bezier(.25,.6,.3,1) .1s,opacity 1s cubic-bezier(.25,.6,.3,1) .1s;font-family:"DM Sans",Arial,sans-serif}' +
    '.cx-ov.open .cx{transform:none;opacity:1}' +
    '.cx-img{position:relative;height:230px;background:#2a1426 url(assets/wagyuconx-2027.webp) left center/cover}' +
    '.cx-date{position:absolute;top:16px;left:16px;padding:9px 12px;border-radius:12px;background:#fff;text-align:center;box-shadow:0 8px 20px rgba(0,0,0,.2)}.cx-date b{display:block;color:#102b60;font:400 26px/1 "DM Serif Display",Georgia,serif}.cx-date span{color:#102b60;font-size:9px;font-weight:800;letter-spacing:.14em;text-transform:uppercase}' +
    '.cx-loc{position:absolute;right:16px;bottom:14px;color:#fff;font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;text-shadow:0 1px 6px rgba(0,0,0,.6)}' +
    '.cx-x{position:absolute;top:14px;right:14px;z-index:2;width:38px;height:38px;border:0;border-radius:50%;background:rgba(255,255,255,.92);color:#2a1426;font-size:20px;line-height:1;cursor:pointer;box-shadow:0 6px 16px rgba(0,0,0,.2)}.cx-x:hover{background:#fff}' +
    '.cx-b{padding:22px 26px 24px}.cx-tag{display:inline-block;padding:5px 11px;border-radius:999px;background:#f6e2ef;color:#8e1262;font-size:10.5px;font-weight:800;letter-spacing:.14em;text-transform:uppercase}' +
    '.cx-kick{display:block;margin-top:14px;color:#b0167a;font-size:11px;font-weight:800;letter-spacing:.2em;text-transform:uppercase}' +
    '.cx h2{margin:4px 0 8px;color:#2a1426;font:400 34px/1.08 "DM Serif Display",Georgia,serif}.cx p{margin:0 0 12px;color:#4b5560;font-size:14.5px;line-height:1.6}' +
    '.cx-meta{display:flex;flex-wrap:wrap;gap:8px 16px;margin:0 0 16px;color:#3d4d58;font-size:13px;font-weight:700}' +
    '.cx-pres{margin:0 0 18px;padding:11px 14px;border-radius:12px;background:#faf3f8;color:#5b3a52;font-size:12.5px;line-height:1.5}.cx-pres b{color:#2a1426}' +
    '.cx-act{display:flex;gap:10px;flex-wrap:wrap}.cx-act a{display:inline-flex;align-items:center;justify-content:center;flex:1;min-width:180px;min-height:48px;padding:0 18px;border-radius:999px;font-size:12px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;text-decoration:none}' +
    '.cx-act a{white-space:nowrap;letter-spacing:.08em}.cx-act a:focus{outline:none}.cx-act a:focus-visible{outline:none;box-shadow:0 0 0 3px #f6c2e3}.cx-go{background:#b0167a;color:#fff}.cx-go:hover{background:#8e1262}.cx-site{border:1.5px solid #2a1426;color:#2a1426}.cx-site:hover{background:#2a1426;color:#fff}' +
    '.cx-later{display:block;margin:14px auto 0;border:0;background:none;color:#7b858a;font:600 13px "DM Sans",Arial,sans-serif;cursor:pointer;text-decoration:underline;text-underline-offset:3px}' +
    '@media(max-width:560px){.cx-img{height:170px}.cx-b{padding:18px 18px 20px}.cx h2{font-size:28px}}' +
    (reduce ? '.cx-ov,.cx{transition:none}' : '');
  document.head.appendChild(css);

  var ov = document.createElement('div');
  ov.className = 'cx-ov'; ov.setAttribute('aria-hidden', 'true');
  ov.innerHTML =
    '<div class="cx" role="dialog" aria-modal="true" aria-labelledby="cx-t">' +
    '<button class="cx-x" type="button" aria-label="Close">×</button>' +
    '<div class="cx-img" role="img" aria-label="WagyuConX 2027"><div class="cx-date"><b>2027</b><span>Dates TBA</span></div><div class="cx-loc">Fort Worth, Texas</div></div>' +
    '<div class="cx-b"><span class="cx-tag">Global conference · AWA × TWA</span><span class="cx-kick">Coming to Texas</span>' +
    '<h2 id="cx-t">WagyuConX 2027</h2>' +
    '<p>The global meeting place for the world’s luxury beef industry. Breeders, producers, feedlots, brands, processors, chefs, researchers and international buyers come together to connect, exchange ideas, experience the best of Wagyu and shape what’s next.</p>' +
    '<div class="cx-meta"><span>◷ Dates to be announced</span><span>◎ Global delegates</span><span>★ Includes The Big Texas Sale</span></div>' +
    '<div class="cx-pres">Presented in partnership by the <b>Australian Wagyu Association</b> and the <b>Texas Wagyu Association</b>. The Big Texas Sale is presented by Stud Wagyu Auction.</div>' +
    '<div class="cx-act"><a class="cx-go" href="events.html?register=connection">Register interest / Partner →</a><a class="cx-site" href="https://wagyuconx.com" target="_blank" rel="noopener">Visit WagyuConX.com ↗</a></div>' +
    '<button class="cx-later" type="button">Maybe later</button></div></div>';
  document.body.appendChild(ov);

  var shown = false, last = null;
  function open() {
    if (shown) return; shown = true;
    try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
    if (document.querySelector('.tl-ov.open, .modal-backdrop.open, [class*="tj-"].open')) { shown = false; return; } // another pop-up is open
    last = document.activeElement;
    ov.classList.add('open'); ov.setAttribute('aria-hidden', 'false');
    setTimeout(function () { var b = ov.querySelector('.cx-go'); if (b) b.focus({ preventScroll: true }); }, 400);
  }
  function close() { ov.classList.remove('open'); ov.setAttribute('aria-hidden', 'true'); if (last && last.focus) last.focus({ preventScroll: true }); }
  // Register opens the full WagyuConX sign-up on top of this page (homepage stays behind it).
  function openSignup() {
    close();
    var t = new URLSearchParams(location.search).get('test');
    var f = document.createElement('iframe');
    f.src = 'events.html?register=connection&embed=1' + (t ? '&test=' + encodeURIComponent(t) : '');
    f.title = 'WagyuConX 2027 registration';
    f.setAttribute('allowtransparency', 'true');
    f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147482500;background:transparent;opacity:0;transition:opacity .6s cubic-bezier(.25,.6,.3,1)';
    document.body.appendChild(f); document.documentElement.style.overflow = 'hidden';
    function done() { window.removeEventListener('message', onMsg); f.style.opacity = '0'; setTimeout(function () { f.remove(); }, 500); document.documentElement.style.overflow = ''; }
    function onMsg(e) { if (e.source !== f.contentWindow) return; if (e.data === 'twa-embed-ready') { f.style.opacity = '1'; try { f.contentWindow.focus(); } catch (x) {} } if (e.data === 'twa-embed-close') done(); }
    window.addEventListener('message', onMsg);
    setTimeout(function () { f.style.opacity = '1'; }, 1500);
  }
  window.TWAConxSignup = openSignup;
  ov.querySelector('.cx-go').addEventListener('click', function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); openSignup(); });
  ov.querySelector('.cx-x').onclick = close;
  ov.querySelector('.cx-later').onclick = close;
  ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ov.classList.contains('open')) close(); });

  // Trigger once the banner has scrolled up past the top of the screen, after a short pause.
  var timer = null;
  function check() {
    if (shown || seen || !enabled()) return;
    var r = anchor.getBoundingClientRect();
    if (r.bottom < window.innerHeight * 0.15) { if (!timer) timer = setTimeout(open, 700); }
  }
  window.addEventListener('scroll', check, { passive: true });

  // Footer switch
  var slot = document.getElementById('site-toggles');
  if (slot) {
    var tog = document.createElement('button');
    tog.type = 'button'; tog.className = 'ft-tog'; tog.setAttribute('role', 'switch');
    tog.innerHTML = '<span>WagyuConX pop-up</span><i aria-hidden="true"></i>';
    var syncTog = function () { var on = enabled(); tog.setAttribute('aria-checked', String(on)); tog.title = on ? 'Turn off the WagyuConX pop-up' : 'Turn on the WagyuConX pop-up'; };
    tog.addEventListener('click', function () {
      var on = !enabled();
      try { localStorage.setItem(PREF, on ? 'on' : 'off'); } catch (e) {}
      syncTog();
      if (on) { seen = false; shown = false; open(); }
    });
    syncTog();
    slot.appendChild(tog);
  }
})();
