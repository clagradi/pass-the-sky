import assert from 'node:assert/strict';
import test from 'node:test';
import {paperPilot} from '../workshop/paper.mjs';
import {readTicket} from '../src/boarding.js';
import {ROUND, replay} from '../src/flight.js';
import {preview} from '../src/course.js';

test('A Kotlin flight supplies the printed ticket and leaves both walls scoreless', async () => {
  const {item, url} = await paperPilot();
  const ticket = readTicket(new URL(url).hash);
  assert.deepEqual(ticket, item.wings);
  assert.notEqual(ticket[0], 0);
  assert.equal(ticket.filter(x => x < 0).length, 3);
  assert.equal(ticket.filter(x => x > 0).length, 3);
  assert.ok(item.toggles.every((n,i,a) => Number.isInteger(n) && n >= 0 && n < ROUND && (!i || a[i-1] < n)));
  assert.deepEqual(replay(item.toggles).inputs, item.toggles);
  for (const tape of [[], [0]]) assert.equal(replay(tape, ticket).score, 0);
  for (const tape of preview) {
    const {score, saves} = replay(tape, ticket);
    assert.equal(score, replay(tape).score + 60 * saves);
  }
  assert.ok(preview.some(tape => replay(tape, ticket).saves > 0));
});
