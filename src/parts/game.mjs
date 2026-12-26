// The game "Guard the pipeline": a full-screen dialog. src/scripts/play.js opens it, game.js runs it.
import { e, a } from '../html.mjs';

const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</g></svg>`;
const ICONS = {
  secret: icon('<circle cx="7.500" cy="14.500" r="4"/><path d="m10.500 11.500 8.500-8.500M15.500 6.500l3 3"/>'),
  cloud: icon('<path d="M7 18.500a4.200 4.200 0 0 1-.4-8.400 5.600 5.600 0 0 1 10.800 1A3.750 3.750 0 0 1 17 18.500Z"/>'),
  package: icon('<path d="M3.500 7.500 12 3l8.500 4.500v9L12 21l-8.500-4.500ZM3.500 7.500 12 12l8.500-4.500M12 12v9"/>'),
  code: icon('<path d="m8 6-6 6 6 6M16 6l6 6-6 6"/>'),
  live: icon('<path d="M13 2.500 5 13.500h6l-1 8 8-11h-6Z"/>'),
  ship: icon('<path d="m4 12.500 5.500 5.500L20 6.500"/>'),
};
const ORDER = ['secret', 'cloud', 'package', 'code', 'live', 'ship'];

export function game(ctx) {
  const g = ctx.t.game, s = ctx.shared.secureship.scenarios;
  const attacks = ctx.t.projects.secureship.attacks;
  const text = { notes: g.notes, end: { none: g.end.none, one: g.end.one, many: g.end.many }, commits: g.commits, blocked: g.blocked, production: g.production, tools: Object.fromEntries(ORDER.map((k) => [k, g.tools[k][1]])) };
  return `<dialog class="game" data-game data-text="${e(JSON.stringify(text))}" aria-labelledby="game-title">
  <canvas class="game-view" aria-hidden="true"></canvas>
  <div class="game-top" data-top>
    <p class="hud"><span>${e(g.time)}</span> <b data-time>60</b></p>
    <p class="hud"><span>${e(g.score)}</span> <b data-score>0</b></p>
    <p class="hud hud-streak"><span>${e(g.streak)}</span> <b data-streak>0</b></p>
    <span class="game-space"></span>
    <button type="button" class="game-key" data-sound aria-pressed="false">${e(g.sound)}</button>
    <button type="button" class="game-key" data-quit>${e(g.quit)}</button>
  </div>
  <div class="ticket" data-ticket hidden aria-live="polite">
    <p class="ticket-title" data-commit></p>
    <p class="ticket-clue"><code data-clue></code></p>
  </div>
  <p class="game-note" data-note role="status"></p>
  <div class="game-tools" data-tools role="group" aria-label="${e(g.tools.label)}" tabindex="-1">
    ${ORDER.map((k, i) => `<button type="button" class="tool" data-tool="${k}" disabled>${ICONS[k]}<span class="tool-name">${e(g.tools[k][0])}</span><span class="tool-by">${e(g.tools[k][1])}</span><span class="tool-lock">${e(g.locked)}</span><kbd aria-hidden="true">${i + 1}</kbd></button>`).join('\n    ')}
  </div>
  <section class="game-card" data-intro>
    <h2 id="game-title">${e(g.title)}</h2>
    <ol>${g.how.map((x) => `<li>${e(x)}</li>`).join('')}</ol>
    <p>${e(g.more)}</p>
    <p class="game-go"><button type="button" class="btn btn-big" data-start disabled>${e(g.start)}</button> <span role="status" data-loading data-failed="${e(g.failed)}">${e(g.loading)}</span></p>
  </section>
  <section class="game-card game-end" data-end hidden aria-labelledby="game-end-title">
    <h2 id="game-end-title" data-verdict tabindex="-1">${e(g.title)}</h2>
    <dl class="tally">
      <div class="tally-big"><dt>${e(g.score)}</dt><dd data-final></dd></div>
      <div><dt>${e(g.end.blocked)}</dt><dd data-blocked></dd></div>
      <div><dt>${e(g.end.shipped)}</dt><dd data-shipped></dd></div>
      <div><dt>${e(g.end.alarms)}</dt><dd data-alarms></dd></div>
      <div><dt>${e(g.end.best)}</dt><dd data-best></dd></div>
    </dl>
    <p>${e(g.end.real)}</p>
    <ul class="real">${attacks.map((x) => `<li>${a(ctx, s[x.id].prUrl, e(x.name))}</li>`).join('')}</ul>
    <p class="game-go"><button type="button" class="btn" data-again>${e(g.again)}</button> <a class="btn btn-quiet" href="#work" data-leave>${e(g.end.see)}</a></p>
  </section>
</dialog>`;
}
