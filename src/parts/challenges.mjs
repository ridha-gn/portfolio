// The learning challenges: one square per day, filled for the days that are done.
// The numbers are in content/shared.mjs, so updating a challenge is changing one number.
import { e, a, logo, day } from '../html.mjs';

const STEP = 14, SIZE = 11, PER_ROW = 25;

export function challenges(ctx) {
  const t = ctx.t.challenges, data = ctx.shared.challenges;
  const put = (text, key, value) => text.replace(`{${key}}`, value);
  const squares = ({ days, of }) => {
    const total = of || days, rows = Math.ceil(total / PER_ROW);
    return `<svg class="days" viewBox="0 0 ${PER_ROW * STEP - (STEP - SIZE)} ${rows * STEP - (STEP - SIZE)}" aria-hidden="true" focusable="false">${Array.from({ length: total }, (_, i) => {
      const x = (i % PER_ROW) * STEP, y = Math.floor(i / PER_ROW) * STEP;
      return `<rect${i === days - 1 ? ' class="now"' : i < days ? ' class="done"' : ''}${x ? ` x="${x}"` : ''}${y ? ` y="${y}"` : ''}/>`;
    }).join('')}</svg>`;
  };
  return `<section class="band challenges" id="challenges" aria-labelledby="challenges-title">
  <div class="wrap">
    <h2 id="challenges-title">${e(t.title)}</h2>
    <p class="lede">${e(t.lede)}</p>
    <ul class="streaks">
      ${data.items.map((x) => {
    const [name, text] = t.items[x.id];
    return `<li class="streak">
        <h3>${logo(ctx, x.icon, 34)}<span>${e(name)}</span></h3>
        <p class="streak-days"><b>${x.days}</b> ${e(t.days)}${x.of ? ` <span>${e(put(t.of, 'n', x.of))}</span>` : ''}</p>
        ${squares(x)}
        <p>${e(text)}</p>
        ${x.url ? `<p class="streak-foot">${x.started ? `<span>${e(put(t.since, 'd', day(ctx, x.started)))}</span> ` : ''}${a(ctx, x.url, `${e(t.first)}<span class="sr-only">${ctx.colon}${e(name)}</span>`)}</p>` : ''}
      </li>`;
  }).join('\n      ')}
    </ul>
    <p class="small">${e(put(t.read, 'd', day(ctx, data.read)))}</p>
  </div>
</section>`;
}
