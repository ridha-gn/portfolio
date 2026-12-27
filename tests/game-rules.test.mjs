// The rules of "Guard the pipeline", checked without a browser: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRules, LENGTH, TOOLS } from '../src/scripts/game-rules.js';
import en from '../content/en/game.mjs';
import fr from '../content/fr/game.mjs';

const KINDS = [...TOOLS.filter((t) => t !== 'ship'), 'clean'];
const right = (commit) => (commit.kind === 'clean' ? 'ship' : commit.kind);

test('both languages have the same commits, in the same order', () => {
  assert.deepEqual(en.commits.map((c) => c[0]), fr.commits.map((c) => c[0]));
  for (const kind of KINDS) assert.ok(en.commits.filter((c) => c[0] === kind).length >= 4, kind);
});

test('no key in the game can be mistaken for a real one', () => {
  for (const [, , clue] of [...en.commits, ...fr.commits]) assert.doesNotMatch(clue, /AKIA[0-9A-Z]{4}|xox[a-z]-[0-9A-Za-z]{4}/);
});

test('a perfect player loses nothing and scores more in a row', () => {
  const rules = createRules(en.commits);
  let last = 0;
  for (let i = 0; i < 30; i += 1) {
    const commit = rules.next();
    assert.ok(['caught', 'shipped'].includes(rules.judge(commit, right(commit))));
    assert.ok(rules.state.score > last);
    last = rules.state.score;
  }
  assert.equal(rules.state.leaks, 0);
  assert.equal(rules.state.streak, 30);
});

test('a parcel never needs a scanner that has not arrived', () => {
  for (let game = 0; game < 200; game += 1) {
    const rules = createRules(en.commits);
    while (!rules.over) {
      rules.tick(1.4);
      assert.ok(rules.isOpen(right(rules.next())));
    }
  }
});

test('every scanner arrives during the game, and its first parcel comes at once', () => {
  const rules = createRules(en.commits);
  rules.next(); rules.next();
  const arrived = [];
  for (let s = 0; s < LENGTH; s += 1) for (const tool of rules.tick(1)) { arrived.push(tool); assert.equal(rules.next().kind, tool); }
  assert.deepEqual(arrived, ['package', 'code', 'live']);
});

test('mistakes: a wrong scanner can be tried once, a false alarm and a leak cost points', () => {
  const rules = createRules(en.commits);
  const key = rules.next(), clean = rules.next();
  assert.equal(rules.judge(key, 'cloud'), 'wrong');
  assert.ok(key.tried.has('cloud'));
  assert.equal(rules.judge(key, 'secret'), 'caught');
  assert.equal(rules.judge(clean, 'secret'), 'alarm');
  assert.equal(rules.state.score, 50);
  assert.equal(rules.judge({ kind: 'code', tried: new Set() }, 'ship'), 'leak');
  assert.equal(rules.state.score, 0);
  assert.equal(rules.state.leaks, 1);
});
