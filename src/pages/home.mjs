// The home page.
import { e, a, fmt, img, icons, logo, mark } from '../html.mjs';
import { badge } from '../parts/badge.mjs';
import { game } from '../parts/game.mjs';
import { activity } from '../parts/activity.mjs';
import { experience } from '../parts/experience.mjs';
import { challenges } from '../parts/challenges.mjs';
import { certificates } from '../parts/certificates.mjs';
import { terminal } from '../parts/terminal.mjs';

// The ring of light behind the avatar: six arcs, one for each check of the SecureShip pipeline.
const ring = (cls = '') => `<svg class="ring${cls}" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
        <defs><linearGradient id="ring-light${cls.trim()}" x1="30" y1="20" x2="170" y2="180" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#67e8f9"/><stop offset="0.45" stop-color="#8b7bff"/><stop offset="1" stop-color="#a855f7"/></linearGradient></defs>
        ${['glow', 'line'].map((k) => `<g class="ring-${k}" fill="none" stroke="url(#ring-light${cls.trim()})">${[0, 1, 2, 3, 4, 5].map((i) => `<path d="${arc(i * 60 - 87, i * 60 - 33)}"/>`).join('')}</g>`).join('\n        ')}
      </svg>`;
const spot = (deg) => `${(100 + 84 * Math.cos((deg * Math.PI) / 180)).toFixed(2)} ${(100 + 84 * Math.sin((deg * Math.PI) / 180)).toFixed(2)}`;
const arc = (from, to) => `M${spot(from)}A84 84 0 0 1 ${spot(to)}`;

// The first screen: words on the left, the avatar at the desk, the badge on its lanyard.
function hero(ctx) {
  const h = ctx.t.hero;
  return `<section class="hero" id="top">
  <div class="hero-text">
    <h1><span class="hello">${e(h.hello)}</span> <span class="claim">${e(h.claim)}</span></h1>
    <p class="hero-actions">
      <a class="btn" href="#work">${e(h.primary)}</a>
      <button type="button" class="btn btn-quiet" data-play>${e(h.secondary)}</button>
    </p>
    <p class="hero-status">${e(h.status)}</p>
  </div>
  <div class="room" data-room data-words="${e(JSON.stringify(ctx.t.avatar))}">
    <div class="room-picture" data-picture>
      ${ring()}
      ${img(ctx, { name: 'avatar', widths: [800, 1520], width: 1520, height: 800, alt: h.picture, sizes: '(min-width: 70rem) 95rem, 60rem', lazy: false, cls: 'poster' })}
      <canvas class="live" aria-hidden="true"></canvas>
      <button type="button" class="poke" data-poke aria-label="${e(h.poke)}"></button>
      <p class="bubble" data-bubble role="status"></p>
    </div>
  </div>
  <div class="hero-badge">
    ${badge(ctx)}
  </div>
</section>`;
}

function play(ctx) {
  const p = ctx.t.play;
  return `<section class="play" id="play" aria-labelledby="play-title">
  <div class="wrap play-in">
    <div class="play-text">
      <h2 id="play-title">${e(p.title)}</h2>
      <p class="lede">${e(p.text)}</p>
      <p class="play-go"><button type="button" class="btn btn-big" data-play>${e(p.start)}</button> <span>${e(p.time)}</span></p>
      <p class="play-real">${e(p.real)}</p>
      <noscript><p class="play-real">${e(p.noscript)}</p></noscript>
    </div>
    <div class="play-shot">${img(ctx, { name: `game-${ctx.lang}`, widths: [800, 1400], width: 1400, height: 875, alt: p.picture, sizes: '(min-width: 60rem) 42rem, 92vw' })}</div>
  </div>
</section>`;
}

// One insecure change that the pipeline stopped.
function attack(ctx, x) {
  const p = ctx.t.projects.secureship, g = ctx.t.gate;
  const sc = ctx.shared.secureship.scenarios[x.id];
  return `<li class="attack">
        <h4>${e(x.name)}</h4>
        <span class="stamp">${e(p.blocked)}</span>
        <p>${e(p.by)} ${e(x.by)}</p>
        <p class="attack-proof">${a(ctx, sc.prUrl, `${e(g.pr[0].toUpperCase() + g.pr.slice(1))} ${sc.pr}`)}</p>
      </li>`;
}

// What a project is built with: each name with its logo.
const chips = (ctx, stack) => `<ul class="chips" aria-label="${e(ctx.t.projects.stack)}">${stack.split(', ').map((name) => `<li>${ctx.shared.logos[name] ? logo(ctx, ctx.shared.logos[name], 18) : ''}${e(name)}</li>`).join('')}</ul>`;

function projects(ctx) {
  const p = ctx.t.projects, s = p.secureship, facts = ctx.shared.secureship;
  const rest = ctx.projects.filter((x) => !x.featured);
  const main = ctx.projects.find((x) => x.featured);
  const tile = (x) => {
    const links = [
      x.sections ? `<a href="${ctx.local(`projects/${x.slug}/`)}">${e(p.caseStudy)}<span class="sr-only">${ctx.colon}${e(x.title)}</span></a>` : '',
      x.repo ? a(ctx, x.repo, `${e(p.code)}<span class="sr-only">${ctx.colon}${e(x.title)}</span>`) : '',
      ...(x.extraLinks || []).map(([label, url]) => a(ctx, url, e(label))),
    ].filter(Boolean).map((l) => `<li>${l}</li>`).join('');
    const [w, h] = x.cover ? ctx.shared.images[x.cover] : [];
    return `<li class="tile${x.sections || x.wide ? ' tile-wide' : ''}${x.wide === 'drawing' ? ' tile-drawing' : ''}">
      <div class="tile-text">
        <h4>${e(x.title)}</h4>
        <p class="tile-kind">${e(x.kind)}</p>
        <p>${fmt(ctx, x.short)}</p>
        ${chips(ctx, x.stack)}
        <ul class="links">${links}</ul>
      </div>
      ${x.cover ? `<div class="tile-shot">${img(ctx, { name: x.cover, widths: [800, w], width: w, height: h, alt: x.coverAlt, sizes: '(min-width: 60rem) 38rem, 90vw' })}</div>` : ''}
    </li>`;
  };
  return `<section class="band" id="work" aria-labelledby="work-title">
  <div class="wrap">
    <h2 id="work-title">${e(p.title)}</h2>
    <article class="ship">
      <div class="ship-text">
        <h3>${e(main.title)}</h3>
        <p class="lede">${e(s.text)}</p>
        <p class="actions">
          <a class="btn" href="${ctx.local(`projects/${main.slug}/`)}">${e(p.caseStudy)}</a>
          ${a(ctx, facts.repo, e(p.code), ' class="btn btn-quiet"')}
          ${a(ctx, facts.video, e(s.video), ' class="btn btn-quiet"')}
          ${a(ctx, facts.live, e(s.live), ' class="btn btn-quiet"')}
        </p>
        <p class="small">${e(s.liveNote)}</p>
      </div>
      <div class="ship-proof">
        <p>${e(s.proof)}</p>
        <ul class="attacks">
      ${s.attacks.map((x) => attack(ctx, x)).join('\n      ')}
        </ul>
      </div>
      <p class="ship-limits">${e(s.limits)}</p>
    </article>
    <h3 class="more-title" id="more">${e(p.more)}</h3>
    <ul class="tiles">${rest.map(tile).join('\n')}</ul>
  </div>
</section>`;
}

// The tools of the first group circle the gate; the tiles under them say where each one was used.
// The circle repeats the logos of the tiles, so screen readers skip it.
function orbit(ctx, names) {
  const inner = names.slice(0, 5), outer = names.slice(5);
  const lane = (list, cls) => `<ul class="lane ${cls}">${list.map((n) => `<li><span>${logo(ctx, n, 32)}</span></li>`).join('')}</ul>`;
  return `<div class="orbit" aria-hidden="true">
      <span class="core">${mark('core-mark')}</span>
      ${lane(inner, 'lane-in')}
      ${lane(outer, 'lane-out')}
    </div>`;
}

function skills(ctx) {
  const s = ctx.t.skills;
  return `<section class="band skills" id="skills" aria-labelledby="skills-title">
  <div class="wrap">
    <div class="skills-top">
      <div>
        <h2 id="skills-title">${e(s.title)}</h2>
        <p class="lede">${e(s.lede)}</p>
      </div>
      ${orbit(ctx, s.groups[0].items.map((x) => x[2]))}
    </div>
    <div class="groups">
      ${s.groups.map((group, i) => `<section class="group" data-level="${i + 1}">
        <h3>${e(group.title)}</h3>
        <p class="group-note">${e(group.note)}</p>
        <dl class="tools">${group.items.map(([name, where, icon]) => `<div><dt>${logo(ctx, icon)}<span>${e(name)}</span></dt><dd>${fmt(ctx, where)}</dd></div>`).join('')}</dl>
      </section>`).join('\n      ')}
    </div>
  </div>
</section>`;
}

function about(ctx) {
  const t = ctx.t, p = t.path;
  const list = (group) => (group.items.length ? `<section class="path-col"><h3>${e(group.title)}</h3><ul class="path-list">${group.items.map(entry).join('')}</ul></section>` : '');
  const entry = (x) => `<li>
        <p class="path-when">${e(x.when)}</p>
        <p class="path-what">${x.url ? a(ctx, x.url, e(x.what)) : e(x.what)}</p>
        ${x.where ? `<p class="path-where">${e(x.where)}</p>` : ''}
        ${x.note ? `<p class="path-note">${fmt(ctx, x.note)}</p>` : ''}
      </li>`;
  return `<section class="band about" id="about" aria-labelledby="about-title">
  <div class="wrap">
    <div class="about-top">
      <div>
        <h2 id="about-title">${e(t.about.title)}</h2>
        <div class="prose">
          ${t.about.paragraphs.map((x) => `<p>${fmt(ctx, x)}</p>`).join('\n          ')}
          <p class="looking">${fmt(ctx, t.about.looking)}</p>
        </div>
      </div>
      ${terminal(ctx)}
    </div>
    <div class="path">
      ${list(p.education)}
    </div>
    ${certificates(ctx)}
  </div>
</section>`;
}

function contact(ctx) {
  const c = ctx.t.contact, cfg = ctx.config;
  return `<section class="contact" id="contact" aria-labelledby="contact-title">
  <div class="wrap contact-in">
    <div class="contact-text">
      <h2 id="contact-title">${e(c.title)}</h2>
      <p class="lede">${e(c.text)}</p>
      <p class="contact-mail"><a href="mailto:${e(cfg.email)}">${e(cfg.email).replace('@', '@<wbr>')}</a></p>
      <ul class="contact-links">
        <li>${a(ctx, cfg.linkedin, `${icons.linkedin}<span>${e(c.linkedin)}</span>`, ' class="btn btn-quiet"')}</li>
        <li>${a(ctx, cfg.github, `${icons.github}<span>${e(c.github)}</span>`, ' class="btn btn-quiet"')}</li>
        ${cfg.cv ? `<li>${a(ctx, cfg.cv, `${icons.file}<span>${e(c.cv)}</span>`, ' class="btn btn-quiet"')}</li>` : ''}
      </ul>
    </div>
    <div class="contact-shot">${ring(' ring-small')}${img(ctx, { name: 'avatar-wave', widths: [600, 1100], width: 1100, height: 1000, alt: c.picture, sizes: '(min-width: 60rem) 34rem, 92vw' })}</div>
  </div>
</section>`;
}

export function home(ctx) {
  const { t, config } = ctx;
  return {
    title: t.meta.title,
    description: t.meta.description,
    scripts: ['badge', 'room', 'play', 'activity', 'terminal'],
    bodyClass: 'home',
    jsonld: {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: config.name,
      url: ctx.abs(''),
      image: ctx.abs('img/ridha-600.webp'),
      jobTitle: t.meta.jobTitle,
      description: t.meta.description,
      email: `mailto:${config.email}`,
      sameAs: [config.github, config.linkedin],
      alumniOf: { '@type': 'CollegeOrUniversity', name: 'ISITCOM, Hammam Sousse' },
      knowsAbout: t.meta.knowsAbout,
    },
    body: [hero(ctx), play(ctx), projects(ctx), experience(ctx), skills(ctx), activity(ctx), challenges(ctx), about(ctx), contact(ctx), game(ctx)].join('\n'),
  };
}
