import {readFile} from 'node:fs/promises';
import {replay} from '../src/flight.js';
import {boardingLink} from '../src/boarding.js';

// Kotlin chooses the donor. The browser's own physics must agree before
// any of the twelve marks reach a print run.
export async function paperPilot() {
  const item = JSON.parse(await readFile(new URL('starter.json', import.meta.url), 'utf8'));
  const pilot = replay(item.toggles);
  if (pilot.score !== 600 || pilot.outgoing.join(',') !== item.wings.join(',')) {
    throw Error('Run workshop/run.sh --starter to regenerate the paper pilot');
  }
  if (replay([], item.wings).score || replay([0], item.wings).score) {
    throw Error('The paper ticket must not pay out for parking');
  }
  return {item, url: boardingLink(pilot.outgoing)};
}
