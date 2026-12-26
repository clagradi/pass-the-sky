import assert from 'node:assert/strict';
import test from 'node:test';
import {boardingLink, readTicket} from '../src/boarding.js';
import {replay, zero} from '../src/flight.js';
import {preview} from '../src/course.js';

test('a guest receives exactly the previous misses, without the previous score', () => {
  const local = replay(preview[0]);
  const link = boardingLink(local.outgoing);
  assert.equal(link, 'https://clagradi.github.io/pass-the-sky/#w1=7HWC8');
  const wings = readTicket(new URL(link).hash);
  assert.deepEqual(wings, local.outgoing);
  const friend = replay(preview[1], wings);
  assert.equal(friend.score, 620);
  assert.equal(friend.solo, 500);
  assert.equal(friend.outgoing[0], 0);
  assert.equal(friend.outgoing[8], 0);
  assert.equal(boardingLink(zero()), null);
});

test('each of the 531,440 nonempty placements survives a return trip', () => {
  for (let n = 0; n < 3 ** 12; n++) {
    let v = n;
    const input = Array(12);
    for (let i = 0; i < 12; i++) {
      input[i] = v % 3 - 1;
      v = Math.floor(v / 3);
    }
    const link = boardingLink(input);
    if (!input.some(Boolean)) {assert.equal(link, null); continue}
    const output = readTicket(link.slice(link.indexOf('#')));
    if (!output || input.some((side, i) => side !== output[i])) assert.fail('Ticket ' + n);
  }
});

test('wrong versions, empty payloads and substitutions cannot create a pass', () => {
  for (const hash of ['', '#how-to', '#share']) assert.equal(readTicket(hash), undefined);
  for (const hash of ['#w', '#w1=7HWC', '#w1=7HWC8x', '#w2=7HWC8', '#w1=7HWC7', '#w1=7HWC!', '#w1=7H🛩8', '#w1=7hWc8', '#w1=7HWC8?x=3']) {
    assert.equal(readTicket(hash), null);
  }
  for (const code of ['7HWC8', 'GCM68']) {
    for (let i = 0; i < 5; i++) {
      for (const character of '23456789BCDFGHJKMNPQRTVWXYZ') {
        if (character === code[i]) continue;
        assert.equal(readTicket('#w1=' + code.slice(0, i) + character + code.slice(i + 1)), null);
      }
    }
  }
  for (const bad of [false, null, [], {}, zero().map(String), Array(12), zero().concat(1), zero().fill(2)]) {
    assert.throws(() => boardingLink(bad));
  }
});
