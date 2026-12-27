// The SecureShip pipeline with a button per recorded run. gate.js replays the run that is chosen.
// Without JavaScript the first run (the clean release) simply stays drawn.
import { e, a } from '../html.mjs';
import { pipe } from './pipe.mjs';

export function replay(ctx) {
  const g = ctx.t.gate, { scenarios } = ctx.shared.secureship;
  const names = ['clean', 'secret', 'injection', 'bucket', 'xss'];
  const first = scenarios[names[0]];
  const labels = { status: g.status, gate: g.gateStatus, verdict: g.verdict };
  const panel = (name) => {
    const s = scenarios[name];
    const states = Object.entries(s.states).map(([k, v]) => `${k}:${v}`).join(' ');
    const links = [
      s.pr ? a(ctx, s.prUrl, `${e(g.pr)} ${s.pr}`) : '',
      a(ctx, s.runUrl, `${e(s.pr ? g.blockedRun : g.releaseRun)} ${s.run}`),
      s.fixedRun ? a(ctx, s.fixedUrl, `${e(g.passingRun)} ${s.fixedRun}`) : '',
    ].filter(Boolean).map((x) => `<li>${x}</li>`).join('');
    return `<div class="replay" data-panel="${name}" data-states="${states}"${name === names[0] ? '' : ' hidden'}>
      <p>${e(g.scenarios[name].happened)}</p>
      <ul class="evidence">${links}</ul>
      ${s.early ? `<p class="replay-note">${e(g.early)}</p>` : ''}
    </div>`;
  };
  return `<div class="gate" data-gate data-labels="${e(JSON.stringify(labels))}">
    <p class="gate-ask" id="gate-ask">${e(g.choose)}</p>
    <div class="gate-choices" role="group" aria-labelledby="gate-ask">
      ${names.map((n) => `<button type="button" class="choice" data-scenario="${n}" aria-pressed="${n === names[0]}">${e(g.scenarios[n].label)}</button>`).join('\n      ')}
    </div>
    ${pipe(ctx, first.states)}
    <p class="verdict" data-verdict data-state="${first.states.gate}" role="status">${e(g.verdict[first.states.gate])}</p>
    ${names.map(panel).join('\n    ')}
  </div>`;
}
