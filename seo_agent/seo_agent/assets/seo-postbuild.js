// Runs after "npm run build". Gives each public page its own HTML head. Managed by the DiaAstro SEO agent.
const fs = require('fs');
const path = require('path');

const SITE = 'https://diaastro.in';
const build = path.join(__dirname, '..', 'build');
const template = fs.readFileSync(path.join(build, 'index.html'), 'utf8');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const business = {
  '@type': 'Organization', '@id': `${SITE}/#organization`, name: 'DiaAstro', alternateName: ['Dia Astro', 'diaastro.in'], url: `${SITE}/`,
  logo: `${SITE}/logo512.png`, email: 'ruchi.bhardwaj@diaastro.in', telephone: '+91-8625815099',
  sameAs: ['https://www.instagram.com/dia.astrologer/', 'https://www.facebook.com/people/DiaAstro-Vedic-Astrology/61588314933055/'], founder: { '@type': 'Person', name: 'Ruchi Bhardwaj', knowsLanguage: ['en', 'hi', 'pa'] },
  areaServed: ['Pune', 'Delhi', 'India', 'Worldwide'], knowsLanguage: ['en', 'hi', 'pa'],
};

const pages = [
  { file: 'index.html', url: `${SITE}/`, title: 'DiaAstro - Vedic Astrology by Ruchi Bhardwaj',
    description: 'DiaAstro - Vedic Astrology Guidance by Ruchi Bhardwaj. Consultations on career, love, marriage, business and more.' },
  { file: 'kundli.html', url: `${SITE}/kundli`, title: 'Free Janam Kundli Online with PDF, No Sign-up | DiaAstro',
    description: 'Make your free Janam Kundli online: Vedic birth chart, planetary positions, Nakshatra and houses from your birth date, time and place.' },
  { file: 'panchang.html', url: `${SITE}/panchang`, title: 'Aaj Ka Panchang: Rahu Kaal & Shubh Muhurat Today | DiaAstro',
    description: 'Today Panchang with Tithi, Nakshatra, Yoga, Rahu Kaal, Abhijit Muhurat and Choghadiya timings for your city.' },
];

// Render the React pages to plain HTML, so their text is there before any JavaScript runs.
const Module = require('module');
const babel = require('@babel/core');
process.env.NODE_ENV = 'production';
process.env.BABEL_ENV = 'production';
const src = path.join(__dirname, '..', 'src');
const loadJs = Module._extensions['.js'];
Module._extensions['.js'] = (mod, filename) => {
  if (!filename.startsWith(src)) return loadJs(mod, filename);
  const { code } = babel.transformSync(fs.readFileSync(filename, 'utf8'), {
    filename, babelrc: false, configFile: false,
    presets: [require.resolve('babel-preset-react-app')],
    plugins: [require.resolve('@babel/plugin-transform-modules-commonjs')],
  });
  return mod._compile(code, filename);
};
Module._extensions['.css'] = () => {};

function render(component) {
  const React = require('react');
  const { renderToString } = require('react-dom/server');
  const markup = renderToString(React.createElement(require(path.join(src, component)).default));
  // React escapes quotes inside <style>, which would break the CSS.
  return markup.replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/g, (all, open, css, close) => open
    + css.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&') + close);
}

const cssDir = path.join(build, 'static', 'css');
const cssFor = (marker) => (fs.existsSync(cssDir) ? fs.readdirSync(cssDir) : [])
  .filter((f) => f.endsWith('.css') && fs.readFileSync(path.join(cssDir, f), 'utf8').includes(marker))
  .map((f) => `<link rel="stylesheet" href="/static/css/${f}"/>`).join('');
pages[0].component = 'App';
pages[1].component = 'kundli/KundliPage';
pages[1].extraHead = cssFor('.k-page');
pages[2].component = 'panchang/PanchangPage';
pages[2].extraHead = cssFor('.p-page');

for (const p of pages) {
  const graph = [business,
    { '@type': 'WebSite', '@id': `${SITE}/#website`, url: `${SITE}/`, name: 'DiaAstro', alternateName: 'Dia Astro', publisher: { '@id': business['@id'] } },
    { '@type': 'WebPage', url: p.url, name: p.title, description: p.description, isPartOf: { '@id': `${SITE}/#website` } }];
  const head = `<link rel="canonical" href="${p.url}"/>`
    + `<meta property="og:type" content="website"/><meta property="og:url" content="${p.url}"/>`
    + `<meta property="og:title" content="${esc(p.title)}"/><meta property="og:description" content="${esc(p.description)}"/>`
    + `<meta property="og:image" content="${SITE}/Ruchi_Bhardwaj.jpg"/>`
    + `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>`;
  const markup = render(p.component);
  const html = template
    .replace('<div id="root"></div>', () => `<div id="root">${markup}</div>`)
    .replace(/<noscript>[\s\S]*?<\/noscript>/, '')
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${esc(p.title)}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/, () => `<meta name="description" content="${esc(p.description)}"/>`)
    .replace('</head>', () => `${head}${p.extraHead || ''}</head>`);
  fs.writeFileSync(path.join(build, p.file), html);
}

// Unknown addresses get this page with a real 404 status.
fs.writeFileSync(path.join(build, '404.html'),
  '<!doctype html><html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>'
  + '<meta name="robots" content="noindex"/><title>Page not found | DiaAstro</title></head>'
  + '<body style="background:#0B0F2F;color:#F6F1E4;font:20px/1.6 system-ui;text-align:center;padding:60px 20px">'
  + '<h1>Page not found</h1><p><a style="color:#FFD700" href="/">Go to DiaAstro home</a></p></body></html>');

// Lets the agent see which commit is live.
fs.writeFileSync(path.join(build, 'seo-version.txt'), process.env.COMMIT_REF || 'local');
