// Decides which pages exist and gives each one the context it needs to render.
import path from 'node:path';
import { readdir, readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { layout } from './layout.mjs';
import { home } from './pages/home.mjs';
import { project } from './pages/project.mjs';
import { notFound } from './pages/notfound.mjs';

const LANGS = ['en', 'fr'];          // the first one lives at the root of the site
const prefix = (lang) => (lang === LANGS[0] ? '' : `${lang}/`);

async function loadContent(root, lang) {
  const dir = path.join(root, 'content', lang);
  const load = async (file) => (await import(pathToFileURL(path.join(dir, file)).href)).default;
  const t = await load('site.mjs');
  t.game = await load('game.mjs');
  const projects = [];
  for (const name of (await readdir(path.join(dir, 'projects'))).filter((n) => n.endsWith('.mjs')).sort()) {
    projects.push(await load(`projects/${name}`));
  }
  projects.sort((p, q) => p.order - q.order);
  return { t, projects };
}

export default {
  async pages({ config, assets, root }) {
    const shared = (await import(pathToFileURL(path.join(root, 'content/shared.mjs')).href)).default;
    const activity = JSON.parse(await readFile(path.join(root, 'content/activity.json'), 'utf8'));
    const parts = { qr: await readFile(path.join(root, 'src/parts/qr-github.svg'), 'utf8') };
    const content = {};
    for (const lang of LANGS) content[lang] = await loadContent(root, lang);

    const out = [];
    const add = ({ lang, route, render, absolute = false, noindex = false, file }) => {
      const url = prefix(lang) + route;                           // '' | 'fr/' | 'projects/x/' ...
      const depth = url.split('/').filter(Boolean).length;
      const up = '../'.repeat(depth);
      const alternates = Object.fromEntries(LANGS.map((l) => [l, prefix(l) + route]));
      const ctx = {
        lang, config, assets, shared, activity, parts, url, alternates,
        t: content[lang].t,
        projects: content[lang].projects,
        // The 404 page has no sections of its own, so its menu must lead back to the home page.
        isHome: route === '' && !absolute,
        // Link to a path counted from the root of the site ("img/a.webp", "fr/").
        to: (target) => (absolute ? config.base + target : (up + target) || './'),
        // Same, for a page in the language of the current page.
        localPath: (target) => prefix(lang) + target,
        local: (target) => ctx.to(prefix(lang) + target),
        abs: (target) => `${config.url}/${target}`,
        otherLang: LANGS.find((l) => l !== lang),
        // French puts a non-breaking space before a colon.
        colon: lang === 'fr' ? '\u00a0: ' : ': ',
        // The text of every language, for the one page that speaks both (404).
        texts: Object.fromEntries(LANGS.map((l) => [l, content[l].t])),
      };
      const page = render(ctx);
      out.push({ file: file || `${url}index.html`, url: noindex ? undefined : url, alternates, noindex, html: layout(ctx, page) });
    };

    for (const lang of LANGS) {
      add({ lang, route: '', render: home });
      for (const p of content[lang].projects.filter((p) => p.sections)) {
        add({ lang, route: `projects/${p.slug}/`, render: (ctx) => project(ctx, p) });
      }
    }
    // One 404 page. Its links are absolute because it can be shown at any address.
    add({ lang: LANGS[0], route: '', render: notFound, absolute: true, noindex: true, file: '404.html' });
    return out;
  },
};
