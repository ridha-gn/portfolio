// The access badge of the hero: it hangs on a lanyard, swings, tilts toward the cursor and flips.
// Everything on it is real text, so it stays readable without the script.
import { e, mark } from '../html.mjs';

const mrz = (text, width = 30) => e(text.toUpperCase().replace(/[^A-Z0-9<]/g, '<').padEnd(width, '<').slice(0, width));

export function badge(ctx) {
  const b = ctx.t.badge;
  const photo = (w) => ctx.to(`img/ridha-${w}.webp`);
  return `<div class="rig" data-badge>
  <div class="swing">
    <span class="strap" aria-hidden="true"></span>
    <span class="clasp" aria-hidden="true"></span>
    <div class="tilt">
      <div class="card">
        <div class="flip">
          <section class="face front" aria-label="${e(b.frontLabel)}">
            <span class="slot" aria-hidden="true"></span>
            <p class="b-head">${mark('b-mark')}<span>${e(b.pass)}</span></p>
            <div class="b-photo">
              <img src="${photo(600)}" srcset="${photo(300)} 300w, ${photo(600)} 600w" sizes="170px" width="600" height="750" alt="${e(b.photoAlt)}" fetchpriority="high" draggable="false">
              <span class="holo" aria-hidden="true"></span>
            </div>
            <p class="b-name">${e(ctx.config.name)}</p>
            <p class="b-role">${e(b.role)}</p>
            <dl class="b-fields">${b.fields.map(([k, v]) => `<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>
            <p class="mrz" aria-hidden="true">${mrz('ID<RGN<<GNOUNOU<<RIDHA')}<br>${mrz('DEVSECOPS<<CLOUD<SECURITY')}</p>
            <span class="glare" aria-hidden="true"></span>
          </section>
          <section class="face back" aria-label="${e(b.backLabel)}">
            <span class="slot" aria-hidden="true"></span>
            <span class="stripe" aria-hidden="true"></span>
            <p class="b-cleared">${e(b.cleared)}</p>
            <dl class="b-skills">${b.skills.map(([k, v]) => `<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>
            <p class="b-qr">${ctx.parts.qr.replace(/aria-label="[^"]*"/, `aria-label="${e(b.qrLabel)}"`)}<span>${e(b.scan)}<br><b>github.com/${e(ctx.config.githubUser)}</b></span></p>
            <span class="glare" aria-hidden="true"></span>
          </section>
        </div>
      </div>
    </div>
  </div>
  <p class="rig-hint"><span data-hint data-hint-drag="${e(b.hintDrag)}">${e(b.hintStatic)}</span> <label class="flip-toggle"><input type="checkbox" role="switch" data-flip><span>${e(b.hintFlip)}</span></label></p>
</div>`;
}
