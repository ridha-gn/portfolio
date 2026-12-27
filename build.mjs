#!/usr/bin/env node
// Static site generator for the portfolio. No dependencies: Node 18 or newer is all it needs.
//   node build.mjs            build into ./dist
//   SITE_URL=https://example.com node build.mjs   build for another address
import { mkdir, rm, readFile, writeFile, readdir, copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'dist');
const load = async (file) => (await import(pathToFileURL(path.join(ROOT, file)).href)).default;
const hash = (text) => createHash('sha256').update(text).digest('hex').slice(0, 10);

async function copyDir(from, to) {
  await mkdir(to, { recursive: true });
  for (const entry of await readdir(from, { withFileTypes: true })) {
    const a = path.join(from, entry.name), b = path.join(to, entry.name);
    if (entry.isDirectory()) await copyDir(a, b); else await copyFile(a, b);
  }
}

const config = await load('site.config.mjs');
const site = await load('src/site.mjs');

await rm(OUT, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
await mkdir(path.join(OUT, 'assets'), { recursive: true });
await copyDir(path.join(ROOT, 'public'), OUT);

// One stylesheet: the files of src/styles in name order, comments removed.
const styleDir = path.join(ROOT, 'src/styles');
let css = '';
for (const name of (await readdir(styleDir)).filter((n) => n.endsWith('.css')).sort()) {
  css += await readFile(path.join(styleDir, name), 'utf8') + '\n';
}
css = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s+/gm, '').replace(/\n{2,}/g, '\n');
const assets = { css: `assets/site.${hash(css)}.css`, js: {} };
await writeFile(path.join(OUT, assets.css), css);

// Scripts are copied as they are; the hash in the name lets browsers cache them for good.
// A script that mentions './other.js' (or './avatar.bin') gets the hashed name of that file written in,
// so the files a script needs are always handled before the script itself.
const scriptDir = path.join(ROOT, 'src/scripts');
const scriptNames = (await readdir(scriptDir)).filter((n) => /\.(js|bin)$/.test(n));
const hashed = {};
async function addScript(name, from = []) {
  if (hashed[name]) return hashed[name];
  if (from.includes(name)) throw new Error(`Scripts load each other in a circle: ${[...from, name].join(' > ')}`);
  const dot = name.lastIndexOf('.');
  let body = await readFile(path.join(scriptDir, name));
  if (name.endsWith('.js')) {
    body = body.toString('utf8');
    for (const other of scriptNames) {
      if (other !== name && body.includes(`'./${other}'`)) body = body.replaceAll(`'./${other}'`, `'./${await addScript(other, [...from, name])}'`);
    }
  }
  hashed[name] = `${name.slice(0, dot)}.${hash(body)}${name.slice(dot)}`;
  await writeFile(path.join(OUT, 'assets', hashed[name]), body);
  return hashed[name];
}
for (const name of scriptNames) {
  const file = await addScript(name);
  if (name.endsWith('.js')) assets.js[name.slice(0, -3)] = `assets/${file}`;
}
await copyFile(path.join(scriptDir, 'three.LICENSE.txt'), path.join(OUT, 'assets/three.LICENSE.txt'));

const pages = await site.pages({ config, assets, root: ROOT });
for (const page of pages) {
  const file = path.join(OUT, page.file);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, page.html);
}

const indexed = pages.filter((p) => p.url !== undefined && !p.noindex);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${indexed.map((p) => `  <url><loc>${config.url}/${p.url}</loc>${Object.entries(p.alternates || {}).map(([lang, u]) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${config.url}/${u}"/>`).join('')}</url>`).join('\n')}
</urlset>
`;
await writeFile(path.join(OUT, 'sitemap.xml'), sitemap);
await writeFile(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${config.url}/sitemap.xml\n`);
// GitHub Pages: serve the files as they are, without Jekyll.
await writeFile(path.join(OUT, '.nojekyll'), '');

console.log(`Built ${pages.length} pages for ${config.url} -> dist/`);
