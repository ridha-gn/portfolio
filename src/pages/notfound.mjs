// The page shown for an address that does not exist.
// The same file answers for every wrong address, in either language, so it speaks both.
import { e, img } from '../html.mjs';

export function notFound(ctx) {
  const n = ctx.t.notFound;
  const others = Object.entries(ctx.texts).filter(([lang]) => lang !== ctx.lang);
  return {
    title: `${n.title} | ${ctx.config.name}`,
    description: n.text,
    noindex: true,
    bodyClass: 'notfound-page',
    body: `<section class="wrap notfound">
  <div class="notfound-text">
  <h1>${e(n.heading)}</h1>
  <p class="lede">${e(n.text)}</p>
  <p class="actions"><a class="btn" href="${ctx.to('')}">${e(n.home)}</a></p>
${others.map(([lang, t]) => `  <div class="notfound-other" lang="${lang}">
    <p>${e(t.notFound.heading)} ${e(t.notFound.text)}</p>
    <p class="actions"><a class="btn btn-quiet" href="${ctx.to(lang + '/')}" hreflang="${lang}">${e(t.notFound.home)}</a></p>
  </div>`).join('\n')}
  </div>
  <div class="notfound-shot">${img(ctx, { name: 'avatar-oops', widths: [600, 1100], width: 1100, height: 1000, alt: '', sizes: '(min-width: 60rem) 32rem, 92vw', lazy: false })}</div>
</section>`,
  };
}
