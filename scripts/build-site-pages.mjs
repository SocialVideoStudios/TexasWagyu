// Builds dist/support.html, privacy-policy.html and terms-of-service.html from the default text
// in lib/site-pages.js, using the Membership Rules page as the layout. Run: node scripts/build-site-pages.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { render } = require('../dist/assets/twa-pages.js');
const { SITE_PAGES } = await import('../lib/site-pages-defaults.js');
const tpl = readFileSync(new URL('../dist/membership-rules.html', import.meta.url), 'utf8');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
for (const [slug, p] of Object.entries(SITE_PAGES)) {
  let s = tpl;
  s = s.replace(/<title>[^<]*<\/title>/, '<title>' + esc(p.title) + ' | Texas Wagyu Association</title>');
  s = s.replace(/(<meta name="description" content=")[^"]*"/, '$1' + esc(p.intro) + '"');
  s = s.replace(/(<meta property="og:title" content=")[^"]*"/, '$1' + esc(p.title) + ' | Texas Wagyu Association"');
  s = s.replace(/(<meta property="og:description" content=")[^"]*"/, '$1' + esc(p.intro) + '"');
  s = s.replace(/<link rel="canonical" href="[^"]*"/, '<link rel="canonical" href="https://wagyunational.com/' + p.file + '"');
  s = s.replace(/<div class="chips" id="chips">[\s\S]*?<\/div>\n?/, '');
  s = s.replace(/<header class="hero"[\s\S]*?<\/header>/, '<header class="hero" style="background-image:linear-gradient(180deg,rgba(9,23,43,.6),rgba(9,23,43,.88)),url(\'assets/texas-wagyu-ranch.webp\')"><small>' + (slug === 'support' ? 'Help' : 'Legal') + '</small><h1>' + esc(p.title) + '</h1><p>' + esc(p.intro) + '</p></header>');
  s = s.replace(/<main>[\s\S]*?<\/main>/, '<main><section class="wrap narrow"><article class="card legal-doc" data-site-page="' + slug + '">\n' + render(p.body) + '\n</article></section></main>');
  s = s.replace('</head>', '<style>.legal-doc{padding:34px 40px;margin:0}.legal-doc h2{font:400 26px/1.2 var(--serif);color:var(--navy);margin:30px 0 10px}.legal-doc h2:first-child{margin-top:0}.legal-doc h3{font-size:16px;color:var(--navy);margin:20px 0 6px}.legal-doc p,.legal-doc li{font-size:15px;line-height:1.65;color:#3b4650}.legal-doc ul{padding-left:20px;margin:8px 0 14px}.legal-doc li{margin:4px 0}.legal-doc a{color:#af102c}@media(max-width:700px){.legal-doc{padding:24px 20px}}</style></head>');
  s = s.replace('</body>', '<script src="/assets/twa-pages.js?v=1" defer></script></body>');
  writeFileSync(new URL('../dist/' + p.file, import.meta.url), s);
  console.log('wrote', p.file);
}
