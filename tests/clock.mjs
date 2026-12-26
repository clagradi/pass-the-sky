import assert from 'node:assert/strict';
import {chromium, webkit} from 'playwright';
import {serve} from './serve.mjs';
import {preview} from '../src/course.js';
import {replay} from '../src/flight.js';

// Deliver inputs on the game's 120 Hz clock, even when there is no drawing
// frame at that instant. Hold the controls fixed and vary only the display.
// No score or game state is set by this harness.
const first = replay(preview[0]);
const second = replay(preview[1], first.outgoing);
const expected = [first, second].map(f => ({points: f.score + ' points', marks: f.marks.map(m => m.kind)}));
const local = await serve();
try {
  for (const type of [chromium, webkit]) {
    const browser = await type.launch();
    try {
      const page = await browser.newPage({viewport: {width: 620, height: 340}, reducedMotion: 'reduce'});
      const faults = [];
      page.on('pageerror', e => faults.push(e.message));
      await page.addInitScript(() => {
        let t = 0, handle = 0;
        const queue = new Map();
        performance.now = () => t;
        window.requestAnimationFrame = cb => {queue.set(++handle, cb); return handle};
        window.cancelAnimationFrame = id => queue.delete(id);
        window.advanceTo = (time, frame = false) => {
          t = time;
          if (!frame) return;
          const jobs = [...queue.values()];
          queue.clear();
          jobs.forEach(fn => fn(time));
        };
      });
      for (const [fps, offset] of [[30, 0], [60, 1440], [90, 345678.123], [120, 86398111.999], [144, 20.25]]) {
        await page.goto(local.url + '/?booth=1&hz=' + fps);
        const result = await page.evaluate(({fps, offset, tapes}) => {
          const key = pressed => window.dispatchEvent(new KeyboardEvent(pressed ? 'keydown' : 'keyup', {code: 'Space', key: ' ', bubbles: true}));
          return tapes.map((tape, i) => {
            const start = offset + i * 24777.03;
            window.advanceTo(start);
            document.querySelector(i ? '#next' : '#start').click();
            let frame = 1, input = 0;
            while (frame <= fps * 24 + 1) {
              // Compare the rational frame times as integers. Draw first on a tie.
              if (input < tape.length && tape[input] * fps < frame * 120) {
                window.advanceTo(start + tape[input] * 1000 / 120);
                key(input++ % 2 === 0);
              } else {
                window.advanceTo(start + frame++ * 1000 / fps, true);
              }
            }
            key(false);
            return {
              points: document.querySelector('#points').textContent,
              marks: [...document.querySelectorAll('#receipts i')].map(e => e.className)
            };
          });
        }, {fps, offset, tapes: preview});
        console.log(type.name(), fps + ' Hz', result.map(x => x.points).join(' / '), JSON.stringify(result) === JSON.stringify(expected));
        assert.deepEqual(result, expected);
      }
      assert.deepEqual(faults, []);
    } finally {
      await browser.close();
    }
  }
} finally {
  local.stop();
}
