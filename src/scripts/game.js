// Runs the game: clock, ticket, buttons, points and the end card. The 3D world is in game3d.js, the rules in game-rules.js.
import { createRules, speedAt, LENGTH, TOOLS } from './game-rules.js';
import { createWorld } from './game3d.js';

const GAP = 2.55;             // room between two containers on the belt
const KEEP = 'guard-the-pipeline-best';

function makeSound() {
  let audio = null, on = false;
  const note = (freq, at, length, type = 'triangle', power = 0.12, to = freq) => {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(to, t + length);
    g.gain.setValueAtTime(power, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + length);
    o.connect(g).connect(audio.destination);
    o.start(t);
    o.stop(t + length);
  };
  const tunes = {
    caught: () => { note(330, 0, 0.09, 'square', 0.05); note(660, 0.07, 0.16); },
    shipped: () => { note(523, 0, 0.1); note(784, 0.09, 0.2); },
    wrong: () => note(190, 0, 0.18, 'square', 0.05, 150),
    alarm: () => { note(440, 0, 0.12, 'square', 0.05); note(440, 0.18, 0.12, 'square', 0.05); },
    leak: () => { note(220, 0, 0.5, 'sawtooth', 0.09, 60); },
    unlocked: () => [523, 659, 784].forEach((f, i) => note(f, i * 0.08, 0.16)),
    over: () => [784, 659, 523, 1046].forEach((f, i) => note(f, i * 0.13, 0.22)),
  };
  return {
    toggle() { on = !on; if (on) { audio ??= new AudioContext(); audio.resume(); tunes.shipped(); } return on; },
    play(name) { if (!on || !audio) return; if (audio.state === 'suspended') audio.resume(); tunes[name]?.(); },
    rest() { audio?.suspend(); },
  };
}

export async function createGame(box) {
  const $ = (name) => box.querySelector(`[data-${name}]`);
  const text = JSON.parse(box.dataset.text);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const sound = makeSound();
  const tools = Object.fromEntries(TOOLS.map((k) => [k, box.querySelector(`[data-tool="${k}"]`)]));
  const any = (list) => list[Math.floor(Math.random() * list.length)];

  let rules = null, phase = 'intro', belt = [], active = null, noteTimer = 0, endAt = 0;

  const world = await createWorld({
    canvas: box.querySelector('canvas'),
    text,
    still: () => still.matches,
    // The part of the screen that nothing covers.
    free() {
      const all = box.getBoundingClientRect(), top = $('top').getBoundingClientRect(), low = $('tools').getBoundingClientRect(), ticket = $('ticket');
      const wide = all.width > all.height * 1.15;
      const under = !wide && !ticket.hidden ? ticket.getBoundingClientRect().bottom : top.bottom;
      return { width: all.width, height: all.height, top: Math.max(under, wide ? 0 : all.height * 0.26) - all.top, bottom: low.top - all.top, wide };
    },
    onFrame: (dt) => frame(dt),
  });

  const say = (words, tone) => {
    clearTimeout(noteTimer);
    const n = $('note');
    n.textContent = words;
    n.dataset.tone = tone;
    n.classList.remove('is-on');
    void n.offsetWidth;            // start the pop again
    n.classList.add('is-on');
    noteTimer = setTimeout(() => n.classList.remove('is-on'), tone === 'bad' ? 3400 : 1900);
  };
  const showNumbers = () => {
    $('time').textContent = Math.ceil(LENGTH - rules.state.time);
    $('score').textContent = rules.state.score;
    $('streak').textContent = rules.state.streak;
  };
  // A button that is switched off loses the keyboard focus. Keep it inside the game, and give it back afterwards.
  let held = null;
  const showTools = () => {
    const used = document.activeElement?.closest('.tool');
    if (used) held = used;
    for (const k of TOOLS) {
      const open = rules?.isOpen(k);
      tools[k].classList.toggle('is-locked', !open);
      tools[k].disabled = phase !== 'play' || !open || !active || active.commit.tried.has(k);
    }
    if (used?.disabled) $('tools').focus({ preventScroll: true });
    else if (held && !held.disabled && document.activeElement === $('tools')) held.focus({ preventScroll: true });
  };
  const showTicket = () => {
    const t = $('ticket');
    t.hidden = !active;
    if (active) {
      $('commit').textContent = active.commit.title;
      $('clue').textContent = active.commit.clue;
    }
    showTools();
  };

  const settle = (crate, result) => {
    crate.done = true;
    if (result === 'caught') { world.block(crate.body, crate.commit.kind); say(any(text.notes.caught), 'good'); world.person.mood('happy', 1.3); if (rules.state.streak % 4 === 0) world.person.wink(); }
    if (result === 'shipped') { world.ship(crate.body); say(any(text.notes.shipped), 'good'); world.person.mood('proud', 1.2); world.person.nod(); }
    if (result === 'alarm') { world.ship(crate.body); say(text.notes.alarm, 'bad'); world.person.mood('worried', 1.6); world.person.shake(); }
    if (result === 'leak') { world.smuggle(crate.body); say(text.notes.missed[crate.commit.kind], 'bad'); world.person.mood('shocked', 1.8); world.person.hop(); }
    sound.play(result);
    active = null;
  };

  const press = (tool) => {
    if (phase !== 'play' || !active || tools[tool].disabled) return;
    const crate = active, result = rules.judge(crate.commit, tool);
    if (tool !== 'ship') world.scan(crate.body, tool);
    if (result === 'wrong') {
      world.shake(crate.body);
      say(text.notes.wrong.replace('%s', text.tools[tool]), 'bad');
      world.person.shake();
      sound.play('wrong');
    } else settle(crate, result);
    showNumbers();
    showTicket();
  };

  const finish = () => {
    phase = 'over';
    active = null;
    showTicket();
    sound.play('over');
    const s = rules.state;
    let best = 0;
    try { best = Number(localStorage.getItem(KEEP)) || 0; if (s.score > best) { best = s.score; localStorage.setItem(KEEP, best); } } catch { best = s.score; }
    $('verdict').textContent = s.leaks === 0 ? text.end.none : s.leaks === 1 ? text.end.one : text.end.many.replace('%s', s.leaks);
    $('final').textContent = s.score;
    $('blocked').textContent = s.blocked;
    $('shipped').textContent = s.shipped;
    $('alarms').textContent = s.alarms;
    $('best').textContent = best;
    $('note').classList.remove('is-on');
    $('end').hidden = false;
    $('verdict').focus({ preventScroll: true });
    world.person.mood(s.leaks ? 'proud' : 'happy', 4);
    world.person.wave();
    world.server(s.leaks > 2 ? 'sick' : 'happy');
  };

  function frame(dt) {
    if (phase === 'play') {
      const before = Math.ceil(LENGTH - rules.state.time);
      for (const k of rules.tick(dt)) {
        say(text.notes.unlocked.replace('%s', text.tools[k]), 'new');
        tools[k].classList.add('is-new');
        setTimeout(() => tools[k].classList.remove('is-new'), 2600);
        sound.play('unlocked');
        showTools();
      }
      if (before !== Math.ceil(LENGTH - rules.state.time)) showNumbers();
      if (rules.over) { phase = 'closing'; endAt = 1.1; active = null; showTicket(); }
    } else if (phase === 'closing') {
      endAt -= dt;
      if (endAt <= 0) finish();
    }
    // The belt runs faster when no box is waiting for an answer.
    const first = belt.find((p) => !p.done);
    if (!rules) { world.run(0.5, dt); return; }
    const ready = first && first.body.x > world.entry;
    const slow = speedAt(rules.state.time) * world.pace;
    const pace = phase === 'play' ? (ready ? slow : 4.6) : 0.5;
    world.run(pace, dt);
    for (const p of belt) if (!p.done) p.body.x += pace * dt;

    if (phase === 'play') {
      const tail = belt.at(-1);
      if (!tail || tail.body.x > world.start + GAP) {
        const crate = { commit: rules.next(), body: world.add(), done: false };
        belt.push(crate);
      }
      const now = belt.find((p) => !p.done && p.body.x > world.entry);
      if (now && now !== active) { active = now; showTicket(); }
      if (first && first.body.x > world.exit) {
        if (first.commit.kind === 'clean') { first.done = true; world.ship(first.body); active = null; } else settle(first, rules.leak());
        showNumbers();
        showTicket();
      }
    }
    belt = belt.filter((p) => !p.body.gone);
    world.point(active?.body);
    if (active) world.person.look((active.body.x) * 0.24, -0.62); else if (phase === 'play') world.person.look(-0.6, -0.5); else world.person.look(0, 0);
  }

  const begin = () => {
    rules = createRules(text.commits);
    world.clear();
    belt = []; active = null; held = null; phase = 'play';
    world.server('calm');
    $('intro').hidden = true;
    $('end').hidden = true;
    showNumbers();
    showTicket();
    $('tools').focus({ preventScroll: true });
  };

  for (const k of TOOLS) tools[k].addEventListener('click', () => press(k));
  $('start').addEventListener('click', begin);
  $('again').addEventListener('click', begin);
  $('sound').addEventListener('click', () => $('sound').setAttribute('aria-pressed', String(sound.toggle())));
  document.addEventListener('keydown', (event) => {
    if (!box.open || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    // The place of the key, not its sign: on a French keyboard the key marked 1 types "&".
    const tool = TOOLS[(/^Digit([1-6])$/.exec(event.code)?.[1] ?? event.key) - 1];
    if (tool) { event.preventDefault(); press(tool); }
  });
  document.addEventListener('visibilitychange', () => { if (!box.open) return; if (document.hidden) world.rest(); else world.play(); });
  new ResizeObserver(() => { if (box.open) world.fit(); }).observe(box);

  return {
    /** Shows the first card again. */
    welcome() {
      phase = 'intro';
      belt = []; active = null;
      world.clear();
      $('ticket').hidden = true;
      $('end').hidden = true;
      $('intro').hidden = false;
      $('note').classList.remove('is-on');
      for (const k of TOOLS) { tools[k].classList.toggle('is-locked', ['package', 'code', 'live'].includes(k)); tools[k].disabled = true; }
      $('time').textContent = LENGTH; $('score').textContent = 0; $('streak').textContent = 0;
      $('loading').textContent = '';
      $('start').disabled = false;
      $('start').focus({ preventScroll: true });
      world.server('happy');
      world.fit();
      world.play();
      world.person.wave();
    },
    stop() { phase = 'intro'; world.rest(); sound.rest(); },
    // For the automatic tests.
    get peek() { return { phase, active: active?.commit, state: rules?.state, belt: belt.length }; },
  };
}
