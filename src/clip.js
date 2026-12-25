import {HZ, flight, advance, replay, zero} from './flight.js';
import {preview} from './course.js';
import {ring} from './scene.js';
import {paintSky, plane, oval} from './art.js';

function framesOf(controls, at) {
  const model = flight(), frames = [];
  let i = 0;
  while (model.tick < at) {
    if (controls[i] === model.tick) i++;
    advance(model, (i % 2) === 1);
    if (model.tick > at - HZ) frames.push([model.y, model.v]);
  }
  return frames;
}

export function clipViewer() {
  const byId = id => document.getElementById(id);
  const el = byId('film'), ctx = el.getContext('2d');
  const first = replay(preview[0]), second = replay(preview[1], first.outgoing);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let last = 0, items = [], index = 0, request;

  function paint(now) {
    // The first RAF timestamp can predate the click that scheduled it.
    const t = still.matches ? 1 : Math.max(0, Math.min(1, (now - last) / 1460));
    const {frames, mark, gift} = items[index];
    const [y, v] = frames[Math.min(frames.length - 1, Math.floor(t * frames.length))];
    paintSky(ctx, 1000, 420, false);
    const h = 690, x = 620, cy = 210;
    const ry = cy + (mark.y - mark.pilot) * h * .9;
    const px = x - 450 * (1 - t), py = cy + (y - mark.pilot) * h * .9;
    ring(ctx, x, ry, h * .9, gift, false, false);
    for (let i = 0; i < frames.length * t; i += 3) oval(ctx, 170 + i * 450 / frames.length - 115, cy + (frames[i][0] - mark.pilot) * h * .9, 10, 5, '#fff9de55');
    plane(ctx, px, py, .55, Math.atan2(v * 620, 450) * .53, t * .89);
    ring(ctx, x, ry, h * .9, gift, true, false);
    if (t < 1) request = requestAnimationFrame(paint);
  }

  function show(n) {
    cancelAnimationFrame(request);
    index = n;
    last = performance.now();
    const item = items[index];
    byId('clipKicker').textContent = item.label + '   ·   Ring ' + (item.mark.i + 1) + '   ·   ' + (index + 1) + ' / ' + items.length;
    byId('replayTitle').textContent = item.head;
    byId('clipCaption').textContent = item.copy;
    byId('showB').textContent = item.button;
    paint(last);
  }

  const make = (trace, mark, gift, label, head, copy, button) => ({
    frames: framesOf(trace.inputs, mark.at),
    mark,
    gift,
    label,
    head,
    copy,
    button
  });
  byId('showB').onclick = () => show((index + 1) % items.length);
  return {
    stop: () => cancelAnimationFrame(request),
    start: run => {
      if (!run) {
        items = [
          make(first, first.marks[0], 0, 'Example · Pilot A', 'A little too high', 'The white nose misses above the ring. That miss leaves a striped opening on top for the next person.', 'Next pilot →'),
          make(second, second.marks[0], first.outgoing[0], 'Example · Pilot B', 'The miss is worth 60', 'Pilot B flies too high as well. This time the striped opening catches the nose and adds 60 points.', 'Remove wing'),
          make(second, second.marks[0], 0, 'Example · Pilot B', 'Same flight. Zero.', 'We replayed the exact same controls with the wing switched off. Even the propeller follows the same path.', 'Play again')
        ];
      } else {
        const saved = run.marks.find(m => m.kind === 'lift');
        if (!saved) return;
        const solo = replay(run.inputs, zero());
        items = [
          make(run, saved, run.incoming[saved.i], 'Your flight · With wing', 'The handoff worked', 'Your nose went through the extra opening. That earned you 60 points. Try taking the wing away.', 'Remove wing'),
          make(solo, solo.marks[saved.i], 0, 'Your flight · Without wing', 'Same path. No points.', 'Your controls were identical in both replays. The previous pilot made the difference.', 'Show wing')
        ];
      }
      show(0);
    }
  };
}
