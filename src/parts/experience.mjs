// Experience and wins: the job, the team lead role, the prize with its photos, and two smaller awards.
import { e, a, img } from '../html.mjs';

export function experience(ctx) {
  const t = ctx.t.experience, facts = ctx.shared.experience;
  const links = (list) => {
    const items = list.filter(([, url]) => url).map(([label, url]) => `<li>${a(ctx, url, e(label))}</li>`).join('');
    return items ? `<ul class="links">${items}</ul>` : '';
  };
  const size = (name) => ctx.shared.images[name];
  // Pictures side by side, each with its caption. The size hint is the widest place each one gets.
  const photos = (list, cls = '') => `<div class="xp-photos${cls}">${list.map(([name, alt, caption]) => `<figure>${img(ctx, { name, widths: [480, size(name)[0]], width: size(name)[0], height: size(name)[1], alt, sizes: '(min-width: 48rem) 34rem, 90vw' })}<figcaption>${e(caption)}</figcaption></figure>`).join('')}</div>`;
  const { ramsha, lead, win } = t;
  return `<section class="band experience" id="experience" aria-labelledby="experience-title">
  <div class="wrap">
    <h2 id="experience-title">${e(t.title)}</h2>
    <div class="xp">
      <article class="tile">
        <div class="tile-text">
          <h3>${e(ramsha.title)}</h3>
          <p class="tile-kind">${e(ramsha.kind)}</p>
          <ul class="xp-points">${ramsha.points.map((x) => `<li>${e(x)}</li>`).join('')}</ul>
          ${links([[ramsha.site, facts.ramsha.site]])}
        </div>
        ${photos(ramsha.photos, ' xp-pair')}
      </article>
      <article class="tile">
        <div class="tile-text">
          <h3>${e(lead.title)}</h3>
          <p class="tile-kind">${e(lead.kind)}</p>
          <ul class="xp-numbers">${lead.numbers.map(([n, what]) => `<li><b>${e(n)}</b> ${e(what)}</li>`).join('')}</ul>
          <p>${e(lead.text)}</p>
          ${links([[lead.site, facts.lead.site], [lead.film, facts.lead.film]])}
        </div>
      </article>
      <article class="tile">
        <div class="tile-text">
          <h3>${e(win.title)}</h3>
          <p class="tile-kind">${e(win.kind)}</p>
          <p>${e(win.text)}</p>
          ${links([[win.results, facts.win.results], [win.site, facts.win.site]])}
        </div>
        ${photos(win.photos)}
      </article>
    </div>
    <ul class="xp-more">${t.more.map(([what, where]) => `<li><b>${e(what)}</b> ${e(where)}</li>`).join('')}</ul>
  </div>
</section>`;
}
