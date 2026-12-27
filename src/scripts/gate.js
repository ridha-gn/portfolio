// Replays a recorded SecureShip run: each check reports, the gate decides, and the verdict is announced.
// The states come from the page itself (data-states on each panel), which the build fills from content/shared.mjs.
const gate = document.querySelector('[data-gate]');

if (gate) {
  const labels = JSON.parse(gate.dataset.labels);
  const pipe = gate.querySelector('[data-pipe]');
  const verdict = gate.querySelector('[data-verdict]');
  const buttons = [...gate.querySelectorAll('[data-scenario]')];
  const panels = [...gate.querySelectorAll('[data-panel]')];
  const jobs = [...pipe.querySelectorAll('[data-job]')];
  const stillPlease = matchMedia('(prefers-reduced-motion: reduce)');
  let timers = [];

  const setJob = (el, status) => {
    el.dataset.status = status;
    const text = el.dataset.job === 'gate' ? labels.gate[status] : labels.status[status];
    el.querySelector('.job-status').textContent = text;
  };
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));

  const show = (name, replay) => {
    timers.forEach(clearTimeout);
    timers = [];
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.scenario === name)));
    panels.forEach((p) => { p.hidden = p.dataset.panel !== name; });
    const panel = panels.find((p) => p.dataset.panel === name);
    const states = Object.fromEntries(panel.dataset.states.split(' ').map((pair) => pair.split(':')));
    const settle = () => {
      pipe.dataset.state = states.gate;
      verdict.dataset.state = states.gate;
      verdict.textContent = labels.verdict[states.gate];
    };

    if (!replay || stillPlease.matches) {
      jobs.forEach((el) => setJob(el, states[el.dataset.job]));
      settle();
      return;
    }

    // Jobs that ran show as running first, then report one after another.
    const ran = (el) => ['pass', 'fail'].includes(states[el.dataset.job]);
    pipe.dataset.state = 'wait';
    verdict.dataset.state = 'wait';
    verdict.textContent = '';
    jobs.forEach((el) => setJob(el, ran(el) || el.dataset.job === 'gate' ? 'wait' : states[el.dataset.job]));
    let at = 260;
    for (const el of jobs) {
      const isGate = el.dataset.job === 'gate';
      if (!ran(el) && !isGate) continue;
      if (isGate) at += 220;
      later(at, () => {
        setJob(el, states[el.dataset.job]);
        if (isGate) pipe.dataset.state = states.gate;
      });
      at += isGate ? 380 : 190;
    }
    later(at, settle);
  };

  buttons.forEach((button) => button.addEventListener('click', () => show(button.dataset.scenario, true)));
}
