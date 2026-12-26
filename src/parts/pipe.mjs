// The SecureShip pipeline drawn as checks -> gate -> publish, verify, deploy.
// `states` says what each job reported in one recorded run (see content/shared.mjs).
import { e } from '../html.mjs';

export function pipe(ctx, states) {
  const g = ctx.t.gate;
  const { checks, after } = ctx.shared.secureship;
  const job = ({ id, tool }) => `<li class="job" data-job="${id}" data-status="${states[id]}">
        <span class="job-mark" aria-hidden="true"></span>
        <span class="job-name">${e(g.jobs[id])}</span>
        <span class="job-tool">${e(tool)}</span>
        <span class="job-status">${e(g.status[states[id]])}</span>
      </li>`;
  return `<div class="pipe" data-pipe data-state="${states.gate}">
    <ol class="pipe-checks" aria-label="${e(g.checksLabel)}">
      ${checks.map(job).join('\n      ')}
    </ol>
    <span class="wire wire-in" aria-hidden="true"></span>
    <p class="gate-node" data-job="gate" data-status="${states.gate}">
      <span class="gate-shape" aria-hidden="true"></span>
      <span class="job-name">${e(g.jobs.gate)}</span>
      <span class="job-status">${e(g.gateStatus[states.gate])}</span>
    </p>
    <span class="wire wire-out" aria-hidden="true"></span>
    <ol class="pipe-after" aria-label="${e(g.afterLabel)}">
      ${after.map(job).join('\n      ')}
    </ol>
  </div>`;
}
