#!/usr/bin/env python3
"""Copy the homepage header and footer onto every other page so they stay identical.

Run from the repo root after changing the homepage header or footer, or after adding pages:
    python3 scripts/apply-chrome.py
The shared styles live in dist/assets/twa-chrome.css. Each page gets marked blocks
(<!--twa-header--> ... <!--/twa-header-->, <!--twa-footer--> ... <!--/twa-footer-->) that this script replaces on re-runs.
"""
import glob, os, re

DIST = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dist')
SKIP = {'index.html', 'test.html', 'wagyu-library.html'}
home = open(os.path.join(DIST, 'index.html'), encoding='utf-8').read()

def absolutize(html):
    def fix(m):
        attr, url = m.group(1), m.group(2)
        if re.match(r'^(https?:|mailto:|tel:|/|javascript:)', url): return m.group(0)
        if url.startswith('#'): url = 'index.html' + url
        return '%s="/%s"' % (attr, url)
    return re.sub(r'\b(href|src)="([^"]*)"', fix, html)

RENAME = [('mobile-panel', 'twh-panel'), ('menu-toggle', 'twh-toggle'), ('nav-actions', 'twh-actions'), ('nav-login', 'twh-login'),
          ('navlinks', 'twh-links'), ('brand-mark', 'twh-mark'), ('brand-name', 'twh-name'), ('footer-brand', 'twf-brand'),
          ('footer-main', 'twf-main'), ('footer-copy', 'twf-copy'), ('footer-links', 'twf-links'), ('foot-social', 'twf-social'),
          ('copyright', 'twf-bottom'), ('topline', 'twh-top')]
def rename(html):
    def cls(m):
        names = m.group(1).split()
        out = []
        for n in names:
            for a, b in RENAME:
                if n == a: n = b; break
            else:
                n = {'nav': 'twh-nav', 'brand': 'twh-brand', 'btn': 'twh-btn', 'soc': 'twf-soc'}.get(n, n)
            out.append(n)
        return 'class="%s"' % ' '.join(out)
    return re.sub(r'class="([^"]*)"', cls, html)

top = re.search(r'<div class="topline">.*?</div>', home, re.S).group(0)
hdr = re.search(r'<header>.*?</header>', home, re.S).group(0).replace('<header>', '<header class="twh">', 1)
ftr = re.search(r'<footer>.*?</footer>', home, re.S).group(0).replace('<footer>', '<footer class="twf">', 1)
hdr = re.sub(r'href="#top"', 'href="index.html"', hdr)
ftr = ftr.replace(' loading="lazy" decoding="async"', '')
TOGGLE = ('<script>(function(){var t=document.querySelector(".twh-toggle"),p=document.getElementById("twh-menu");if(!t||!p)return;'
          't.addEventListener("click",function(){var o=p.classList.toggle("open");t.setAttribute("aria-expanded",String(o));t.textContent=o?"\\u2715":"\\u2630"});'
          'p.addEventListener("click",function(e){if(e.target.closest("a")){p.classList.remove("open");t.setAttribute("aria-expanded","false");t.textContent="\\u2630"}})})();</script>')
HEADER = '<!--twa-header-->' + rename(absolutize(top)) + rename(absolutize(hdr)).replace('id="mobile-menu"', 'id="twh-menu"').replace('aria-controls="mobile-menu"', 'aria-controls="twh-menu"') + TOGGLE + '<!--/twa-header-->'
FOOTER = '<!--twa-footer-->' + rename(absolutize(ftr)) + '<!--/twa-footer-->'
CSS = '<link rel="stylesheet" href="/assets/twa-chrome.css?v=2">'
SCRIPTS = {'twa-login.js': '<script src="/assets/twa-login.js?v=6" defer></script>'}

def strip_old_top(body):
    """Remove the page's own top bar right after <body>: an optional thin strip, then one header/nav bar."""
    rest = body.lstrip()
    for pat in (r'<div class="topline">.*?</div>', r'<div class="top"></div>'):
        m = re.match(pat, rest, re.S)
        if m: rest = rest[m.end():].lstrip()
    m = (re.match(r'<header(?:\s+class="(?:header|top|topbar)")?(?:\s[^>]*)?>(?=\s*<nav|\s*<div class="header-inner"|\s*<a class="brand").*?</header>', rest, re.S)
         or re.match(r'<nav class="nav"[^>]*>.*?</nav>', rest, re.S))
    if m: rest = rest[m.end():]
    return rest

changed = []
pages = [p for p in glob.glob(os.path.join(DIST, '*.html')) + glob.glob(os.path.join(DIST, 'newsletters', '*.html')) if os.path.basename(p) not in SKIP]
for path in sorted(pages):
    s = open(path, encoding='utf-8').read()
    orig = s
    s = re.sub(r'<!--twa-header-->.*?<!--/twa-header-->', '', s, flags=re.S)
    s = re.sub(r'<!--twa-footer-->.*?<!--/twa-footer-->', '', s, flags=re.S)
    m = re.search(r'<body[^>]*>', s)
    head_part, body = s[:m.end()], s[m.end():]
    body = strip_old_top(body)
    fm = re.search(r'<footer\b.*?</footer>', body, re.S)
    if fm:
        body = body[:fm.start()] + FOOTER + re.sub(r'<footer\b.*?</footer>', '', body[fm.end():], flags=re.S)
    else:
        m2 = re.search(r'(?:\s*(?:<script\b.*?</script>|<!--.*?-->))*\s*</body>', body, re.S)
        body = body[:m2.start()] + FOOTER + body[m2.start():]
    body = HEADER + body
    if CSS.split('?')[0] not in head_part:
        head_part = head_part.replace('</head>', CSS + '</head>', 1)
    scripts = dict(SCRIPTS)
    if os.path.dirname(path) == os.path.abspath(DIST) or os.path.dirname(os.path.abspath(path)) == os.path.abspath(DIST):
        scripts['twa-benefits.js'] = '<script src="assets/twa-benefits.js?v=20261203b"></script>'
        scripts['twa-join.js'] = '<script src="assets/twa-join.js?v=20261203c" defer></script>'
    for name, tag in scripts.items():
        if name not in s:
            body = body.replace('</body>', tag + '</body>', 1)
        elif name == 'twa-login.js':
            body = re.sub(r'<script src="[^"]*twa-login\.js[^"]*"[^>]*></script>', tag, body)
    s = head_part + body
    if s != orig:
        open(path, 'w', encoding='utf-8').write(s); changed.append(os.path.relpath(path, DIST))
print('updated', len(changed), 'pages')
