// The GitHub calendar: one square per day of the last year, darker to lighter with the number of contributions.
// The numbers are read from GitHub by activity.mjs when the site is built; the visitor's browser asks GitHub nothing.
import { e, a, icons } from '../html.mjs';

const STEP = 14, SIZE = 11, LEFT = 30, TOP = 20;
const fill = (text, values) => text.replace(/\{(\w)\}/g, (_, k) => values[k]);

export function activity(ctx) {
  const t = ctx.t.activity, data = ctx.activity;
  const date = (day, style) => new Intl.DateTimeFormat(ctx.lang, { timeZone: 'UTC', ...style }).format(new Date(`${day}T00:00:00Z`));
  const long = (day) => date(day, { day: 'numeric', month: 'long', year: 'numeric' }).replace(/^1 /, ctx.lang === 'fr' ? '1er ' : '1 ');
  const english = (day) => (ctx.lang === 'en' ? date(day, { day: 'numeric', month: 'long', year: 'numeric' }).replace(/^(\w+) (\d+), (\d+)$/, '$2 $1 $3') : long(day));
  const number = new Intl.NumberFormat(ctx.lang);

  // The first day is always a Sunday, so day i sits in column i / 7 and row i % 7.
  // Only what differs is written down: the size is in the stylesheet, and activity.js counts the date from the first day.
  const weeks = Math.ceil(data.days.length / 7);
  const squares = Array.from({ length: weeks }, (_, w) => `<g transform="translate(${LEFT + w * STEP} ${TOP})">${data.days.slice(w * 7, w * 7 + 7)
    .map(([, n, level], d) => `<rect class="l${level}"${d ? ` y="${d * STEP}"` : ''}${n ? ` data-n="${n}"` : ''}/>`).join('')}</g>`);
  // A month is named above its first column, unless too little of it shows for the name to fit.
  const starts = [];
  for (let w = 0; w < weeks; w += 1) {
    const day = data.days[w * 7][0];
    if (starts.at(-1)?.day.slice(0, 7) !== day.slice(0, 7)) starts.push({ w, day });
  }
  const names = starts.filter((s, i) => (starts[i + 1]?.w ?? weeks) - s.w > 2)
    .map((s) => `<text x="${LEFT + s.w * STEP}" y="11">${e(date(s.day, { month: 'short' }).replace('.', ''))}</text>`);
  const rows = [1, 3, 5].map((r) => `<text x="0" y="${TOP + r * STEP + 9}">${e(date(data.days[r][0], { weekday: 'short' }).replace('.', ''))}</text>`);

  const perMonth = new Map();
  for (const [day, n] of data.days) perMonth.set(day.slice(0, 7), (perMonth.get(day.slice(0, 7)) || 0) + n);
  const best = data.days.reduce((p, q) => (q[1] > p[1] ? q : p));
  const words = JSON.stringify({ lang: ctx.lang, first: data.days[0][0], none: t.none, one: t.one, many: t.many });

  return `<section class="band activity" id="activity" aria-labelledby="activity-title">
  <div class="wrap">
    <div class="activity-top">
      <h2 id="activity-title">${e(t.title)}</h2>
      ${a(ctx, ctx.config.github, `${icons.github}<span>${e(t.open)}</span>`, ' class="btn btn-quiet"')}
    </div>
    <figure class="calendar" data-calendar data-words="${e(words)}">
      <figcaption>
        <p class="calendar-total">${e(fill(t.total, { n: number.format(data.total) }))}</p>
        ${best[1] ? `<p>${e(fill(t.busiest, { d: english(best[0]), n: number.format(best[1]) }))}</p>` : ''}
      </figcaption>
      <div class="calendar-scroll" tabindex="0" role="group" aria-label="${e(t.picture)}">
        <svg viewBox="0 0 ${LEFT + weeks * STEP - (STEP - SIZE)} ${TOP + 7 * STEP}" role="img" aria-label="${e(t.picture)}">
          <g class="calendar-words" aria-hidden="true">${names.join('')}${rows.join('')}</g>
          <g data-days>${squares.join('')}</g>
        </svg>
      </div>
      <p class="calendar-tip" data-tip hidden></p>
      <div class="calendar-foot">
        <p>${e(fill(t.read, { d: english(data.read) }))}</p>
        <p class="calendar-key" aria-hidden="true">${e(t.less)} ${[0, 1, 2, 3, 4].map((l) => `<svg viewBox="0 0 11 11"><rect class="l${l}"/></svg>`).join('')} ${e(t.more)}</p>
      </div>
      <table class="sr-only"><caption>${e(t.months)}</caption><thead><tr><th scope="col">${e(t.month)}</th><th scope="col">${e(t.count)}</th></tr></thead><tbody>${[...perMonth].map(([m, n]) => `<tr><th scope="row">${e(date(`${m}-01`, { month: 'long', year: 'numeric' }))}</th><td>${number.format(n)}</td></tr>`).join('')}</tbody></table>
    </figure>
    <h3 class="latest-title">${e(t.latest)}</h3>
    <ul class="latest">${data.repos.map((r) => `<li>${a(ctx, r.url, `<b>${e(r.name)}</b><span>${e(fill(r.language ? t.repo : t.repoPlain, { l: r.language, d: english(r.pushed) }))}</span>`)}</li>`).join('')}</ul>
  </div>
</section>`;
}
