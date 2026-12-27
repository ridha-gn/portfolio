// A project case study. The text comes from content/<lang>/projects/<slug>.mjs.
import { e, a, fmt, img } from '../html.mjs';
import { replay } from '../parts/replay.mjs';

function block(ctx, b) {
  if (b.p) return `<p>${fmt(ctx, b.p)}</p>`;
  if (b.h) return `<h3>${e(b.h)}</h3>`;
  if (b.ul) return `<ul>${b.ul.map((x) => `<li>${fmt(ctx, x)}</li>`).join('')}</ul>`;
  if (b.code) return `<pre tabindex="0"><code>${e(b.code)}</code></pre>`;
  if (b.links) return `<ul class="evidence">${b.links.map(([label, url]) => `<li>${a(ctx, url, e(label))}</li>`).join('')}</ul>`;
  if (b.table) {
    // On a phone the rows stack (see 40-article.css). The roles keep it a table for screen readers,
    // and with three columns or more each cell carries the name of its column.
    const { head, rows } = b.table;
    const label = (i) => (head.length > 2 ? ` data-label="${e(head[i] + ctx.colon)}"` : '');
    return `<div class="table-wrap"><table role="table">
      <thead role="rowgroup"><tr role="row">${head.map((x) => `<th scope="col" role="columnheader">${e(x)}</th>`).join('')}</tr></thead>
      <tbody role="rowgroup">${rows.map((r) => `<tr role="row">${r.map((x, i) => (i === 0 ? `<th scope="row" role="rowheader">${fmt(ctx, x)}</th>` : `<td role="cell"${label(i)}>${fmt(ctx, x)}</td>`)).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
  }
  if (b.fig) {
    const [w, h] = ctx.shared.images[b.fig];
    const widths = [800, w];
    return `<figure class="figure">
      <a href="${ctx.to(`img/${b.fig}-${w}.webp`)}">${img(ctx, { name: b.fig, widths, width: w, height: h, alt: b.alt, sizes: '(min-width: 62rem) 46rem, 94vw' })}</a>
      <figcaption>${fmt(ctx, b.cap)}</figcaption>
    </figure>`;
  }
  if (b.replay) {
    return `<figure class="figure figure-pipe">
      ${replay(ctx)}
      <figcaption>${fmt(ctx, b.cap)}</figcaption>
    </figure>`;
  }
  throw new Error(`Unknown block in a project file: ${JSON.stringify(b).slice(0, 80)}`);
}

export function project(ctx, p) {
  const t = ctx.t;
  const home = ctx.local('');
  return {
    title: `${p.title} | ${ctx.config.name}`,
    description: p.description,
    ogType: 'article',
    bodyClass: 'article-page',
    scripts: p.sections.some((s) => s.blocks.some((b) => b.replay)) ? ['gate'] : [],
    body: `<article class="article">
  <header class="article-head">
    <div class="wrap">
    <p class="crumb"><a href="${home}#work">${e(t.projects.back)}</a></p>
    <h1>${e(p.title)}</h1>
    <p class="article-tagline">${e(p.tagline)}</p>
    <dl class="facts" aria-label="${e(t.project.facts)}">
      ${p.facts.map(([k, v]) => `<div><dt>${e(k)}</dt><dd>${fmt(ctx, v)}</dd></div>`).join('\n      ')}
    </dl>
    <ul class="article-links" aria-label="${e(t.project.links)}">
      ${p.links.map(([label, url], i) => `<li>${a(ctx, url, e(label), ` class="btn${i ? ' btn-quiet' : ''}"`)}</li>`).join('\n      ')}
    </ul>
    ${p.liveNote ? `<p class="article-note">${e(p.liveNote)}</p>` : ''}
    </div>
  </header>
  <div class="article-grid wrap">
    <nav class="toc" aria-label="${e(t.project.contents)}">
      <p class="toc-title">${e(t.project.contents)}</p>
      <ol>${p.sections.map((s) => `<li><a href="#${s.id}">${e(s.title)}</a></li>`).join('')}</ol>
    </nav>
    <div class="article-body">
      ${p.sections.map((s) => `<section id="${s.id}" aria-labelledby="${s.id}-title">
        <h2 id="${s.id}-title">${e(s.title)}</h2>
        ${s.blocks.map((b) => block(ctx, b)).join('\n        ')}
      </section>`).join('\n      ')}
    </div>
  </div>
  <aside class="article-end" aria-labelledby="talk-title">
    <div class="wrap article-end-in">
      <div>
        <h2 id="talk-title">${e(t.project.next)}</h2>
        <p>${e(t.project.nextText)}</p>
        <p class="actions"><a class="btn btn-quiet" href="${home}#contact">${e(t.project.contact)}</a> <a class="btn btn-quiet" href="${home}#work">${e(t.projects.back)}</a></p>
      </div>
      ${img(ctx, { name: 'avatar-wave', widths: [600, 1100], width: 1100, height: 1000, alt: '', sizes: '20rem' })}
    </div>
  </aside>
</article>`,
  };
}
