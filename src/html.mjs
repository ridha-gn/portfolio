// Small helpers shared by every template.

/** Escape text for use in HTML content and attribute values. An apostrophe between two letters becomes a typographic one. */
export const e = (value) => String(value ?? '')
  .replace(/(?<=\p{L})'(?=\p{L})/gu, '\u2019')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const isExternal = (url) => /^https?:\/\//.test(url);

/** A link. External links open in a new tab and say so to screen readers. */
export function a(ctx, url, label, attrs = '') {
  if (isExternal(url)) {
    return `<a href="${e(url)}" target="_blank" rel="noopener"${attrs}>${label}<span class="sr-only"> ${e(ctx.t.a11y.newTab)}</span></a>`;
  }
  const href = /^(mailto:|#)/.test(url) ? url : ctx.to(url);
  return `<a href="${e(href)}"${attrs}>${label}</a>`;
}

/**
 * Inline formatting for content strings:
 *   `code`   [label](https://example.com)   [label](/projects/secureship/)   *emphasis*
 * A link that starts with "/" points inside the site, in the language of the page.
 */
export function fmt(ctx, text) {
  return e(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => a(ctx, url.startsWith('/') ? ctx.localPath(url.slice(1)) : url, label));
}

/** Responsive image from public/img, with explicit size so the page never jumps. */
export function img(ctx, { name, widths, width, height, alt, sizes = '100vw', lazy = true, cls = '' }) {
  // Decoration says so with alt: ''. A picture whose description was forgotten stops the build.
  if (typeof alt !== 'string') throw new Error(`The picture "${name}" has no description (alt).`);
  const srcset = widths.map((w) => `${ctx.to(`img/${name}-${w}.webp`)} ${w}w`).join(', ');
  return `<img${cls ? ` class="${cls}"` : ''} src="${ctx.to(`img/${name}-${widths[widths.length - 1]}.webp`)}" srcset="${srcset}" sizes="${sizes}" width="${width}" height="${height}" alt="${e(alt)}"${lazy ? ' loading="lazy" decoding="async"' : ' fetchpriority="high"'}>`;
}

/** The logo of a tool from public/img/tools. The name is always written next to it, so the picture itself stays silent. */
export const logo = (ctx, name, size = 40) => `<img src="${ctx.to(`img/tools/${name}.svg`)}" alt="" width="${size}" height="${size}" loading="lazy" decoding="async">`;

/** A day written out in the language of the page: 28 August 2025, 28 août 2025. */
export const day = (ctx, iso) => new Intl.DateTimeFormat(ctx.lang === 'en' ? 'en-GB' : ctx.lang, { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' })
  .format(new Date(`${iso}T00:00:00Z`)).replace(/^1 /, ctx.lang === 'fr' ? '1er ' : '1 ');

/** The site mark: the diamond of a pipeline "gate" with a check inside. */
export const mark = (cls = 'mark') => `<svg class="${cls}" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M16 3.500 28.500 16 16 28.500 3.500 16Z" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round"/><path d="m11 16.300 3.600 3.700L21.200 12.500" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export const icons = {
  github: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 1.800a10.200 10.200 0 0 0-3.220 19.880c.510.090.700-.220.700-.490v-1.900c-2.840.620-3.440-1.210-3.440-1.210-.460-1.180-1.130-1.500-1.130-1.500-.930-.630.070-.620.070-.620 1.020.070 1.560 1.050 1.560 1.050.910 1.560 2.390 1.110 2.970.850.090-.660.360-1.110.650-1.370-2.270-.260-4.650-1.130-4.650-5.040 0-1.110.400-2.020 1.050-2.740-.110-.260-.460-1.300.100-2.700 0 0 .860-.270 2.800 1.050a9.700 9.700 0 0 1 5.100 0c1.950-1.320 2.800-1.050 2.800-1.050.560 1.400.210 2.440.100 2.700.650.720 1.050 1.630 1.050 2.740 0 3.920-2.390 4.780-4.660 5.030.370.320.690.940.690 1.900v2.810c0 .270.180.590.700.490A10.200 10.200 0 0 0 12 1.800Z"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M4.980 3.500a2.250 2.250 0 1 1 0 4.500 2.250 2.250 0 0 1 0-4.500ZM3 9.500h4V21H3V9.500Zm6.500 0h3.800v1.600h.060c.530-.950 1.820-1.950 3.750-1.950 4.010 0 4.890 2.500 4.890 5.750V21h-4v-5.400c0-1.290-.020-2.950-1.800-2.950-1.800 0-2.080 1.400-2.080 2.850V21h-4V9.500Z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round" d="M3 6.500h18v11.500H3zM3.500 7l8.500 6.500L20.500 7"/></svg>',
  file: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round" stroke-linecap="round" d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/></svg>',
};
