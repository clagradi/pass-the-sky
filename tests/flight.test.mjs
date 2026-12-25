import test from 'node:test';
import assert from 'node:assert/strict';
import {flight, readCrew, advance, replay, finish, ROUND, GATES, grade, zero, RADIUS, EXTRA} from '../src/flight.js';
import {preview} from '../src/course.js';

test('the 24-second schedule has 12 distinct encounter ticks', () => {
  assert.equal(ROUND, 2880);
  assert.equal(new Set(GATES.map(g => g.at)).size, 12);
  assert.ok(GATES.at(-1).at < ROUND);
});
test('both boundary cases favor the pilot, side still matters', () => {
  for (const s of [-1, 1]) {
    assert.equal(grade(RADIUS * s, s), 'ring');
    assert.equal(grade((RADIUS + EXTRA) * s, s), 'lift');
    assert.equal(grade((RADIUS + EXTRA + .00001) * s, s), 'miss');
    assert.equal(grade((RADIUS + .001) * s, -s), 'miss');
    assert.equal(grade((RADIUS + .001) * s, 0), 'miss');
  }
});
test('no-input flights and holding one direction forever never score solo', () => {
  assert.equal(replay([]).score, 0);
  assert.equal(replay([0]).score, 0);
});
test('IntelliJ Kotlin sample exports two reproducible assists, including ring 1', () => {
  const a = replay(preview[0]), b = replay(preview[1], a.outgoing);
  assert.equal(a.score, 600);
  assert.equal(b.solo, 500);
  assert.equal(b.score, 620);
  assert.deepEqual(b.marks.filter(m => m.kind === 'lift').map(m => m.i), [0, 8]);
  assert.equal(a.outgoing[0], -1);
  assert.equal(b.outgoing[0], 0);
  assert.equal(b.saves, 2);
});
test('a miss expires after one handoff, even if a different side misses', () => {
  const last = replay([]), now = replay([0], last.outgoing);
  assert.deepEqual(last.outgoing, zero().fill(1));
  assert.deepEqual(now.outgoing, zero().fill(-1));
  assert.equal(now.saves, 0);
});
test('completing a flight never mutates the previous record', () => {
  const a = readCrew(), f = replay(preview[0]);
  const b = finish(f, a);
  assert.deepEqual(a, readCrew());
  assert.equal(b.rounds, 1);
  assert.equal(b.best, 600);
  f.outgoing.fill(-1);
  assert.notDeepEqual(f.outgoing, b.gifts);
  const c = finish(replay(preview[1], b.gifts), b);
  assert.equal(c.rounds, 2);
  assert.equal(c.best, 620);
  assert.equal(c.saves, 2);
  assert.deepEqual(readCrew(JSON.stringify(c)), c);
});
test('partial rounds and impossible receipts never become new scores', () => {
  assert.throws(() => finish(flight(), readCrew()), /Incomplete/);
  const completed = replay([]);
  completed.score = 10;
  assert.throws(() => finish(completed, readCrew()), /mismatch/);
  assert.throws(() => flight([1, 0]), /handoff/);
});
test('old, corrupt and oversized storage get a safe blank state', () => {
  for (const data of ['null', '{', '42', undefined, ...[{best: 300000}, {gifts: [0]}, {rounds: -1}, {saves: 300}, {rounds: 2.4}].map(s => JSON.stringify({...readCrew(), ...s}))])
    assert.deepEqual(readCrew(data), readCrew());
});
test('determinism for 200 seeded flights with arbitrary gifts', () => {
  let state = 0x491345;
  const rand = () => (state = (Math.imul(48271, state) + 12554) >>> 0) / 4294967296;
  for (let i = 0; i < 200; i++) {
    const f = flight(zero().map(() => Math.floor(rand() * 3) - 1));
    let held = false;
    while (f.tick < ROUND) {
      if (rand() < .027) held = !held;
      advance(f, held);
    }
    const solo = replay(f.inputs);
    assert.deepEqual(f, replay(f.inputs, f.incoming));
    const heights = t => t.marks.map(m => m.pilot);
    assert.deepEqual(heights(f), heights(solo));
    assert.equal(f.score - solo.score, f.saves * 60);
    assert.ok(f.score <= 1200);
    assert.equal(f.marks.length, 12);
    const copy = structuredClone(f);
    advance(f, false);
    assert.deepEqual(f, copy);
  }
});
