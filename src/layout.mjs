// The frame around every page: <head>, navigation, footer.
import { e, a, mark } from './html.mjs';

// No inline scripts or styles anywhere on the site, so the policy can be strict.
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'";

function nav(ctx) {
  const { t, config } = ctx;
  const home = ctx.local('');
  const link = (id) => `<li><a href="${ctx.isHome ? '' : home}#${id}" data-nav="${id}">${e(t.nav[id])}</a></li>`;
  const links = ['play', 'work', 'experience', 'skills', 'about', 'contact'].map(link).join('');
  const other = ctx.otherLang;
  const cv = config.cv ? a(ctx, config.cv, e(t.nav.cv), ' class="nav-cv"') : '';
  return `<header class="top">
  <nav class="nav${config.cv ? ' has-cv' : ''}" aria-label="${e(t.nav.label)}">
    <a class="brand" href="${home}" aria-label="${e(config.name)}">${mark()}<span>${e(config.name)}</span></a>
    <ul class="nav-links">${links}</ul>
    <div class="nav-end">
      <p class="lang"><span class="sr-only">${e(t.nav.language)}${ctx.colon}</span><span aria-current="true">${ctx.lang.toUpperCase()}</span><a href="${ctx.to(ctx.alternates[other])}" hreflang="${other}" lang="${other}" aria-label="${e(t.nav.switchLabel)}">${other.toUpperCase()}</a></p>
      ${cv}
      <details class="nav-menu">
        <summary>${e(t.nav.menu)}</summary>
        <ul>${links}</ul>
      </details>
    </div>
  </nav>
</header>`;
}

function footer(ctx) {
  const { t, config } = ctx;
  const year = new Date().getFullYear();
  return `<footer class="foot">
  <div class="wrap foot-in">
    <p>© ${year} ${e(config.name)}</p>
    <p class="foot-note">${e(t.footer.privacy)}${config.source ? ` ${a(ctx, config.source, e(t.footer.source))}` : ''}</p>
    <ul class="foot-links">
      <li>${a(ctx, config.github, 'GitHub')}</li>
      <li>${a(ctx, config.linkedin, 'LinkedIn')}</li>
      <li><a href="mailto:${e(config.email)}">${e(t.contact.email)}</a></li>
    </ul>
  </div>
</footer>`;
}

export function layout(ctx, page) {
  const { t, config, assets } = ctx;
  const canonical = ctx.abs(ctx.url);
  const ogImage = ctx.abs(`img/og-${ctx.lang}.jpg`);
  const alternates = page.noindex ? '' : Object.entries(ctx.alternates)
    .map(([lang, url]) => `<link rel="alternate" hreflang="${lang}" href="${ctx.abs(url)}">`).join('\n  ')
    + `\n  <link rel="alternate" hreflang="x-default" href="${ctx.abs(ctx.alternates.en)}">`;
  // Nothing on the first screen waits for a script, so they all let the text, the font and the picture go first.
  const scripts = ['nav', 'sky', ...(page.scripts || [])]
    .map((name) => `<script type="module" src="${ctx.to(assets.js[name])}" fetchpriority="low"></script>`).join('\n  ');
  const jsonld = page.jsonld ? `<script type="application/ld+json">${JSON.stringify(page.jsonld).replace(/</g, '\\u003c')}</script>` : '';
  return `<!doctype html>
<html lang="${ctx.lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="${CSP}">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <title>${e(page.title)}</title>
  <meta name="description" content="${e(page.description)}">
  ${page.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${canonical}">`}
  ${alternates}
  <meta property="og:type" content="${page.ogType || 'website'}">
  <meta property="og:site_name" content="${e(config.name)}">
  <meta property="og:title" content="${e(page.title)}">
  <meta property="og:description" content="${e(page.description)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${ogImage}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:locale" content="${t.locale}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="theme-color" content="#0a0718">
  <meta name="color-scheme" content="dark">
  <link rel="icon" href="${ctx.to('favicon.svg')}" type="image/svg+xml">
  <link rel="icon" href="${ctx.to('favicon-32.png')}" sizes="32x32" type="image/png">
  <link rel="apple-touch-icon" href="${ctx.to('apple-touch-icon.png')}">
  <link rel="preload" href="${ctx.to('fonts/red-hat-text-latin-wght-normal.woff2')}" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${ctx.to(assets.css)}">
  <noscript><link rel="stylesheet" href="${ctx.to('noscript.css')}"></noscript>
  ${scripts}
  ${jsonld}
</head>
<body${page.bodyClass ? ` class="${page.bodyClass}"` : ''}>
<a class="skip" href="#main">${e(t.a11y.skip)}</a>
${nav(ctx)}
<main id="main">
${page.body}
</main>
${footer(ctx)}
</body>
</html>
`;
}
