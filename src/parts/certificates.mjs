// The course certificates: pictures that open the course page, then the other courses as links.
import { e, a, img, day } from '../html.mjs';

const page = (id) => `https://learn.kodekloud.com/certificate/${id}`;

export function certificates(ctx) {
  const t = ctx.t.certificates;
  return `<section class="certs" id="certificates" aria-labelledby="certificates-title">
      <h3 id="certificates-title">${e(t.title)}</h3>
      <p class="group-note">${e(t.note)}</p>
      <ul class="cert-list">
        ${ctx.shared.certificates.map((c) => `<li>${a(ctx, c.url ?? page(c.id), `${img(ctx, { name: c.img, widths: [480, 828], width: 828, height: 586, alt: '', sizes: '(min-width: 60rem) 23rem, (min-width: 40rem) 45vw, 90vw' })}<b lang="en">${e(c.name)}</b><span>${e(day(ctx, c.date))}</span>`)}</li>`).join('\n        ')}
      </ul>
      <div class="cert-more">
        <p>${e(t.more)}</p>
        <ul class="links">${ctx.shared.moreCertificates.map((c) => `<li lang="en">${a(ctx, page(c.id), e(c.name))}</li>`).join('')}</ul>
      </div>
      <p class="cert-next">${e(t.next)}</p>
    </section>`;
}
