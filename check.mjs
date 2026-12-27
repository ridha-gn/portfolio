#!/usr/bin/env node
// Quality gate for the built site. Run it after `node build.mjs`.
// It exits with 1 when something is wrong, so the publishing workflow stops before a broken site goes live.
//   node check.mjs
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import config from './site.config.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'dist');
const rel = (file) => path.relative(OUT, file).replaceAll('\\', '/');
const problems = [];
const fail = (file, message) => problems.push(`${rel(file)}: ${message}`);

if (!existsSync(OUT)) {
  console.error('dist/ is missing. Run `node build.mjs` first.');
  process.exit(1);
}

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const file = path.join(dir, name);
    if (statSync(file).isDirectory()) walk(file); else files.push(file);
  }
})(OUT);
const pages = files.filter((file) => file.endsWith('.html'));
const html = new Map(pages.map((page) => [page, readFileSync(page, 'utf8')]));
const ids = new Map(pages.map((page) => [page, new Set([...html.get(page).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));

// Turns a reference found on a page into a file inside dist/. Returns null when it leaves the site.
function locate(page, ref) {
  if (ref === config.url || ref.startsWith(config.url + '/')) ref = config.base + ref.slice(config.url.length + 1);
  if (/^[a-z][a-z0-9+.-]*:/i.test(ref)) return null;
  const [where, hash] = ref.split('#');
  let target;
  if (where === '') target = page;
  else if (where.startsWith('/')) {
    if (!where.startsWith(config.base)) return { error: `"${ref}" points outside ${config.base}` };
    target = path.join(OUT, where.slice(config.base.length));
  } else target = path.resolve(path.dirname(page), where);
  if (target !== OUT && !target.startsWith(OUT + path.sep)) return { error: `"${ref}" leaves the site` };
  if (existsSync(target) && statSync(target).isDirectory()) target = path.join(target, 'index.html');
  return { target, hash };
}

let references = 0;
for (const page of pages) {
  const text = html.get(page);
  const french = rel(page).startsWith('fr/');

  // Structure every page must have.
  if (!/^<!doctype html>/i.test(text)) fail(page, 'no doctype');
  if (!text.includes(`<html lang="${french ? 'fr' : 'en'}"`)) fail(page, 'wrong or missing lang attribute');
  if ((text.match(/<h1[\s>]/g) || []).length !== 1) fail(page, 'needs exactly one h1');
  if (!/<title>[^<]{5,}<\/title>/.test(text)) fail(page, 'no title');
  if (!/<meta name="description" content="[^"]{20,}"/.test(text)) fail(page, 'no description');
  if (!text.includes('http-equiv="Content-Security-Policy"')) fail(page, 'no content security policy');
  if (!text.includes('<main')) fail(page, 'no main landmark');

  // The policy forbids inline styles and scripts, so none may be generated.
  if (/\sstyle="/.test(text)) fail(page, 'inline style attribute');
  if (/<style[\s>]/.test(text)) fail(page, 'inline style element');
  for (const m of text.matchAll(/<script\b([^>]*)>/g)) {
    if (!/\ssrc="/.test(m[1]) && !m[1].includes('application/ld+json')) fail(page, 'inline script');
  }
  if (/\son[a-z]+="/.test(text)) fail(page, 'inline event handler');
  for (const m of text.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); } catch { fail(page, 'structured data is not valid JSON'); }
  }

  // Images: described, and sized so the page does not jump while loading.
  for (const m of text.matchAll(/<img\b([^>]*)>/g)) {
    const name = (m[1].match(/\ssrc="([^"]+)"/) || [])[1] || '?';
    if (!/\salt="/.test(m[1])) fail(page, `image without alt: ${name}`);
    if (!/\swidth="\d+"/.test(m[1]) || !/\sheight="\d+"/.test(m[1])) fail(page, `image without size: ${name}`);
  }

  // Text that should never reach a visitor.
  for (const word of ['undefined', '[object Object]', 'Lorem ipsum', 'TODO', 'FIXME']) {
    if (text.includes(word)) fail(page, `contains "${word}"`);
  }

  // A sentence that is missing from content/ leaves an empty element. Places that a script fills carry a data- attribute.
  for (const m of text.matchAll(/<(p|li|h[1-6]|td|th|dt|dd|figcaption)(?![^>]*\sdata-)[^>]*>\s*<\/\1>/g)) fail(page, `empty <${m[1]}>`);

  // Links that open a new tab must not hand the new page a reference to this one.
  for (const m of text.matchAll(/<a\b([^>]*target="_blank"[^>]*)>/g)) {
    if (!/rel="[^"]*noopener/.test(m[1])) fail(page, 'target="_blank" without rel="noopener"');
  }

  // Everything the browser loads must come from this site, and every internal link must lead somewhere.
  const loaded = [...text.matchAll(/<(?:script|img|source|link)\b[^>]*?\s(?:src|href)="([^"]+)"/g)]
    .filter((m) => !/rel="(?:canonical|alternate)"/.test(m[0])).map((m) => m[1]);
  for (const m of text.matchAll(/\ssrcset="([^"]+)"/g)) for (const part of m[1].split(',')) loaded.push(part.trim().split(/\s+/)[0]);
  for (const ref of loaded) {
    if (/^(?:https?:)?\/\//.test(ref) && !ref.startsWith(config.url + '/')) fail(page, `loads from another site: ${ref}`);
  }
  const refs = [...text.matchAll(/\s(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
  for (const m of text.matchAll(/\ssrcset="([^"]+)"/g)) for (const part of m[1].split(',')) refs.push(part.trim().split(/\s+/)[0]);
  for (const raw of refs) {
    const found = locate(page, raw.replaceAll('&amp;', '&'));
    if (!found) continue;
    references++;
    if (found.error) { fail(page, found.error); continue; }
    if (!existsSync(found.target)) { fail(page, `broken link: ${raw}`); continue; }
    if (found.hash && ids.has(found.target) && !ids.get(found.target).has(found.hash)) fail(page, `no such section: ${raw}`);
  }
}

// Fonts and pictures that only the stylesheet asks for.
for (const file of files.filter((x) => x.endsWith('.css'))) {
  for (const m of readFileSync(file, 'utf8').matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
    if (m[1].startsWith('data:') || m[1].startsWith('#')) continue;
    references++;
    if (/^(?:[a-z]+:)?\/\//i.test(m[1])) fail(file, `loads from another site: ${m[1]}`);
    else if (!existsSync(path.resolve(path.dirname(file), m[1].split(/[?#]/)[0]))) fail(file, `missing file: ${m[1]}`);
  }
}

// Files search engines and GitHub Pages expect.
for (const name of ['sitemap.xml', 'robots.txt', '404.html', 'index.html', 'fr/index.html']) {
  if (!existsSync(path.join(OUT, name))) problems.push(`${name}: missing`);
}

if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`\ncheck failed: ${problems.length} problem${problems.length === 1 ? '' : 's'} in ${pages.length} pages`);
  process.exit(1);
}
console.log(`check passed: ${pages.length} pages, ${references} internal references, 0 problems`);
