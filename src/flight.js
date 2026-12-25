// Fixed 120 Hz clock. Only the player's button can change the flight path.
// Gifts affect scoring, never movement. This makes the no-gift replay exact.
import {HZ, ROUND, COURSE, SPACING, FIRST, RADIUS, EXTRA, EDGE} from './course.js';

export {HZ, ROUND, COURSE, RADIUS, EXTRA};
export const GATES = COURSE.map((y, i) => ({i, y, at: FIRST + SPACING * i}));
export const zero = () => COURSE.map(() => 0);
export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

function relayOK(a) {
  return Array.isArray(a) && a.length === COURSE.length && a.every(s => [0, -1, 1].includes(s));
}

export function readCrew(data) {
  const clean = {rounds: 0, saves: 0, best: 0, gifts: zero()};
  try {
    const v = JSON.parse(data);
    if (!v || !relayOK(v.gifts) || !['rounds', 'saves', 'best'].every(k => Number.isSafeInteger(v[k]) && v[k] >= 0 && v[k] < 1e9) || v.best > 1200 || v.saves > v.rounds * COURSE.length) return clean;
    return {rounds: v.rounds, saves: v.saves, best: v.best, gifts: [...v.gifts]};
  } catch {
    return clean;
  }
}

export function flight(gifts = zero()) {
  if (!relayOK(gifts)) throw new Error('Bad handoff');
  return {
    tick: 0,
    y: 0.5,
    v: 0,
    held: false,
    incoming: [...gifts],
    outgoing: zero(),
    marks: [],
    inputs: [],
    score: 0,
    solo: 0,
    saves: 0
  };
}

export function grade(delta, gift) {
  const distance = Math.abs(delta);
  if (distance <= RADIUS) return 'ring';
  if (distance <= RADIUS + EXTRA && Math.sign(delta) === gift) return 'lift';
  return 'miss';
}

export function advance(f, held) {
  if (f.tick >= ROUND) return;
  if (f.held !== held) {
    f.held = held;
    f.inputs.push(f.tick);
  }
  f.tick++;
  f.v += (held ? -1.35 : 1.35) / HZ;
  f.v = clamp(f.v * 0.987, -0.51, 0.51);
  f.y += f.v / HZ;
  if (f.y < EDGE || f.y > 1 - EDGE) {
    f.y = clamp(f.y, EDGE, 1 - EDGE);
    f.v = 0;
  }
  const gate = GATES[f.marks.length];
  if (!gate || f.tick !== gate.at) return;
  const delta = f.y - gate.y;
  const kind = grade(delta, f.incoming[gate.i]);
  if (kind === 'ring') {
    f.score += 100;
    f.solo += 100;
  }
  if (kind === 'lift') {
    f.score += 60;
    f.saves++;
  }
  if (kind === 'miss') f.outgoing[gate.i] = Math.sign(delta);
  const mark = {...gate, kind, pilot: f.y};
  f.marks.push(mark);
  return mark;
}

export function replay(inputs, gifts = zero()) {
  const f = flight(gifts);
  let pressing = false, i = 0;
  while (f.tick < ROUND) {
    if (f.tick === inputs[i]) {
      pressing = !pressing;
      i++;
    }
    advance(f, pressing);
  }
  return f;
}

export function finish(f, crew) {
  if (f.tick !== ROUND) throw new Error('Incomplete flights cannot affect the line');
  const alone = replay(f.inputs);
  if (alone.score !== f.solo || f.score - alone.score !== 60 * f.saves) throw new Error('Flight score mismatch');
  return {
    rounds: crew.rounds + 1,
    best: Math.max(f.score, crew.best),
    saves: crew.saves + f.saves,
    gifts: [...f.outgoing]
  };
}
