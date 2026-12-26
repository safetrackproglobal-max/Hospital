/**
 * Runs after `react-scripts build` (npm "postbuild").
 * Writes a real HTML file per public page (own title, description, canonical, text and FAQ data), so search engines and
 * AI crawlers that do not run JavaScript read the page. Vercel serves these files before the rewrite; React then takes over.
 * Every other address (the signed-in app, speak-up links, unknown pages) gets app.html: the same shell, marked noindex.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const build = process.env.BUILD_PATH ? path.resolve(process.env.BUILD_PATH) : path.join(here, '../build');
const shell = fs.readFileSync(path.join(build, 'index.html'), 'utf8');
const tmp = path.join(os.tmpdir(), `hpr-${process.pid}.mjs`);
fs.writeFileSync(tmp, fs.readFileSync(path.join(here, '../src/lib/publicContent.js'), 'utf8'));
const C = await import(pathToFileURL(tmp).href);
fs.unlinkSync(tmp);
const { SITE_URL, PAGES, MODULES, FAQ, FEATURE_GROUPS, SEC_GROUPS, SOLUTIONS } = C;
const EMAIL = process.env.REACT_APP_HOSPITAL_EMAIL || 'info@hospital.safetrackproglobal.com';

const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const once = (s, rx, to) => { if (!rx.test(s)) throw new Error(`prerender: pattern not found ${rx}`); return s.replace(rx, () => to); };
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const nav = `<p><a href="/">SafeTrack Hospital</a> · <a href="/features">Features</a> · <a href="/security">Security</a> · <a href="/contact">Contact</a> · ${
  Object.entries(SOLUTIONS).map(([k, s]) => `<a href="/${k}">${esc(s.nav)}</a>`).join(' · ')} · <a href="/signup">Start a free trial</a></p>`;
const faqHtml = (f) => `<h2>Questions</h2>${f.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}`;
let n = 0;

function page({ url, title, desc, body, faq, crumbs }) {
  let h = shell;
  h = once(h, /<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
  h = once(h, /<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${esc(desc)}" />`);
  h = once(h, /<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${SITE_URL}${url}" />`);
  h = once(h, /<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${esc(title)}" />`);
  h = once(h, /<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${esc(desc)}" />`);
  h = once(h, /<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${SITE_URL}${url}" />`);
  let head = '';
  if (crumbs) head += ld({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE_URL}${u}` })) });
  if (faq && faq.length) head += ld({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  if (url === '/') head += ld({ '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'SafeTrack Hospital', applicationCategory: 'HealthApplication',
    operatingSystem: 'Web', url: SITE_URL, description: desc, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', description: `Free trial for ${C.TRIAL_DAYS} days` } });
  h = once(h, /<\/head>/, `${head}</head>`);
  h = once(h, /<div id="root"><\/div>/, `<div id="root"><div class="seo-only">${nav}${body}<p>Contact: <a href="mailto:${EMAIL}">${esc(EMAIL)}</a></p></div></div>`);
  if (url === '/') { fs.writeFileSync(path.join(build, 'index.html'), h); n += 1; return; }
  const dir = path.join(build, url.replace(/^\//, ''));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), h);
  n += 1;
}

// app.html: every non-public address. Same shell, not indexed, no canonical.
let app = once(shell, /<link rel="canonical" href="[^"]*"\s*\/?>/, '');
app = once(app, /<meta property="og:url" content="[^"]*"\s*\/?>/, '');
app = once(app, /<\/head>/, '<meta name="robots" content="noindex, nofollow" /></head>');
fs.writeFileSync(path.join(build, 'app.html'), app);

const P = PAGES;
page({ url: '/', title: P.home.title, desc: P.home.desc, faq: FAQ,
  body: `<h1>${esc(P.home.h1)}</h1><p>${esc(P.home.lead)}</p><h2>Everything the hospital runs on</h2><ul>${MODULES.map((m) => `<li><strong>${m.to ? `<a href="${m.to}">${esc(m.t)}</a>` : esc(m.t)}</strong>: ${esc(m.d)}</li>`).join('')}</ul>${faqHtml(FAQ)}` });
page({ url: '/features', title: P.features.title, desc: P.features.desc, crumbs: [['Home', '/'], ['Features', '/features']],
  body: `<h1>${esc(P.features.h1)}</h1><p>${esc(P.features.lead)}</p>${FEATURE_GROUPS.map((g) => `<h2>${esc(g.t)}</h2><p>${esc(g.lead)}</p>${g.items.map(([t, d]) => `<h3>${esc(t)}</h3><p>${esc(d)}</p>`).join('')}`).join('')}` });
page({ url: '/security', title: P.security.title, desc: P.security.desc, crumbs: [['Home', '/'], ['Security', '/security']],
  body: `<h1>${esc(P.security.h1)}</h1><p>${esc(P.security.lead)}</p>${SEC_GROUPS.map((g) => `<h2>${esc(g.t)}</h2>${g.items.map(([t, d]) => `<h3>${esc(t)}</h3><p>${esc(d)}</p>`).join('')}`).join('')}<p>The controls follow the HIPAA Security Rule and ISO/IEC 27001 practices. No certification is claimed.</p>` });
page({ url: '/contact', title: P.contact.title, desc: P.contact.desc, crumbs: [['Home', '/'], ['Contact', '/contact']],
  body: `<h1>${esc(P.contact.h1)}</h1><p>${esc(P.contact.lead)}</p><p>E-mail: <a href="mailto:${EMAIL}">${esc(EMAIL)}</a>. Never send patient details by e-mail.</p>` });
for (const [k, s] of Object.entries(SOLUTIONS)) {
  page({ url: `/${k}`, title: s.seoTitle, desc: s.seoDesc, faq: s.faq, crumbs: [['Home', '/'], [s.nav, `/${k}`]],
    body: `<p>${esc(s.eyebrow)}</p><h1>${esc(s.title)}</h1><p>${esc(s.lead)}</p><h2>What you get</h2>${s.features.map(([t, d]) => `<h3>${esc(t)}</h3><p>${esc(d)}</p>`).join('')}<h2>How it works</h2><ol>${s.steps.map(([t, d]) => `<li><strong>${esc(t)}</strong>: ${esc(d)}</li>`).join('')}</ol>${faqHtml(s.faq)}` });
}
console.log(`prerendered ${n} pages + app.html`);
