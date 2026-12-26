// The rules of the game, without any drawing, so they can be tested alone.
export const LENGTH = 60;                       // seconds
export const TOOLS = ['secret', 'cloud', 'package', 'code', 'live', 'ship'];
const ARRIVE = { package: 13, code: 26, live: 39 };   // second at which each extra scanner appears
export const speedAt = (t) => 0.62 + 0.55 * Math.min(1, t / LENGTH);   // belt speed

export function createRules(commits, random = Math.random) {
  const piles = {};
  const draw = (kind) => {
    // Every commit of a kind is used once before any comes back.
    if (!piles[kind]?.length) piles[kind] = commits.filter((c) => c[0] === kind).map((c) => [random(), c]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    return piles[kind].pop();
  };
  const s = { time: 0, score: 0, streak: 0, best: 0, blocked: 0, shipped: 0, alarms: 0, wrong: 0, leaks: 0 };
  const open = new Set(['secret', 'cloud', 'ship']);
  const waiting = [];                            // kinds that must come next (a new scanner gets its first box at once)
  let last = '', dealt = 0;
  return {
    state: s,
    isOpen: (tool) => open.has(tool),
    /** Moves the clock. Returns the scanners that arrived. */
    tick(dt) {
      s.time = Math.min(LENGTH, s.time + dt);
      const fresh = Object.keys(ARRIVE).filter((k) => !open.has(k) && s.time >= ARRIVE[k]);
      for (const k of fresh) { open.add(k); waiting.push(k); }
      return fresh;
    },
    get over() { return s.time >= LENGTH; },
    /** The next commit for the belt. The first two teach: one leaked key, one clean change. */
    next() {
      let kind;
      if (dealt === 0) kind = 'secret';
      else if (dealt === 1) kind = 'clean';
      else if (waiting.length) kind = waiting.shift();
      else {
        const bad = TOOLS.filter((k) => k !== 'ship' && open.has(k) && k !== last);
        kind = random() < 0.36 && last !== 'clean' ? 'clean' : bad[Math.floor(random() * bad.length)];
      }
      last = kind;
      dealt += 1;
      const [, title, clue] = draw(kind);
      return { kind, title, clue, tried: new Set() };
    },
    /** The player presses a tool for a commit. Returns caught, shipped, alarm, wrong or leak. */
    judge(commit, tool) {
      const right = () => {
        s.streak += 1;
        s.best = Math.max(s.best, s.streak);
        s.score += 100 + 20 * Math.min(5, s.streak - 1);
      };
      if (tool === 'ship') {
        if (commit.kind === 'clean') { right(); s.shipped += 1; return 'shipped'; }
        return this.leak();
      }
      if (commit.kind === tool) { right(); s.blocked += 1; return 'caught'; }
      s.streak = 0;
      if (commit.kind === 'clean') { s.alarms += 1; s.score = Math.max(0, s.score - 50); return 'alarm'; }
      s.wrong += 1;
      commit.tried.add(tool);
      return 'wrong';
    },
    /** A bad commit got through, by mistake or because nobody looked at it. */
    leak() {
      s.streak = 0;
      s.leaks += 1;
      s.score = Math.max(0, s.score - 100);
      return 'leak';
    },
  };
}
