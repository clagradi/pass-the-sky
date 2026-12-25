import {HZ, GATES, RADIUS, EXTRA} from './flight.js';
import {paintSky, coast, clouds, island, plane, line, oval, navy, foam, cream, gold} from './art.js';

function layer(draw, w, h, pixel, start, end, home) {
  const b = document.createElement('canvas');
  const top = Math.floor(start * h), height = Math.ceil(end * h) - top;
  b.width = Math.round(w * pixel);
  b.height = Math.round(height * pixel);
  const c = b.getContext('2d');
  c.scale(pixel, pixel);
  c.translate(0, -top);
  draw(c, w, h, home);
  return (ctx, delta = 0) => {
    const x = (delta % w) * -1;
    ctx.drawImage(b, x, top, w, height);
    if (x < 0) ctx.drawImage(b, x + w - .25, top, w, height);
  };
}

function arc(c, x, y, u, v, a, b, hue, width) {
  c.beginPath();
  c.ellipse(x, y, u, v, 0, a, b);
  c.strokeStyle = hue;
  c.lineWidth = width;
  c.stroke();
}

export function ring(c, x, y, h, dir, near, success) {
  const ry = h * RADIUS, rx = .355 * ry, pi = Math.PI;
  const a = near ? -pi / 2 : pi / 2, b = a + pi, sw = Math.max(ry * .14, 5);
  const glow = success === true ? '#fffef2' : near ? '#ffcd32' : '#ed7e2c';
  c.save();
  if (dir && !near) {
    // A one-sided loop and angled stitches distinguish assists without color.
    const tip = y + dir * ry, other = tip + h * EXTRA * dir;
    const d = new Path2D();
    d.ellipse(x, (tip + other) / 2, rx * .83, h * EXTRA / 2, 0, 0, 2 * pi);
    c.fillStyle = '#23e6df66';
    c.fill(d);
    c.strokeStyle = '#074562';
    c.lineWidth = sw * .84;
    c.stroke(d);
    c.setLineDash([sw * .6, sw * .36]);
    c.strokeStyle = foam;
    c.lineWidth = sw * .7;
    c.stroke(d);
    c.setLineDash([]);
    const p = (tip + other) * .5;
    for (const dy of [-1, 1]) line(c, [x - rx * .32, p + dy * sw * .48 + sw * .24, x, p + dy * sw * .48 - sw * .25, x + rx * .32, p + dy * sw * .48 + sw * .24], navy, sw * .34);
  }
  c.lineCap = 'round';
  arc(c, x, y, rx, ry, a, b, navy, sw * 1.52);
  arc(c, x, y, rx, ry, a, b, glow, sw);
  arc(c, x, y, rx, ry, a + .19, a + .72, cream, sw * .49);
  if (near) {
    for (const s of [-1, 1]) {
      const z = y + s * ry;
      oval(c, x, z, sw, sw * .63, navy);
      oval(c, x, z, sw * .74, sw * .35, cream);
    }
  }
  c.restore();
}

function banner(c, w, h, x, y, angle, time) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  for (const [i, tint] of [[0, '#ff5532'], [1, cream], [2, '#ffcf60']]) {
    const p = new Path2D();
    const dy = (i - 1) * h * .02;
    p.moveTo(0, 0);
    p.bezierCurveTo(-w * .26, h * .08 + dy, -w * .45, -h * .24 + dy * 3 + Math.sin(time + i * .1) * h * .035, -w * .95, h * .07 + dy * 6);
    p.lineTo(-w * .95, h * .16 + dy * 6);
    p.bezierCurveTo(-w * .44, -h * .16 + dy * 3 + Math.sin(time + i * .1) * h * .035, -w * .33, h * .1 + dy, 0, 0);
    c.fillStyle = tint;
    c.fill(p);
  }
  c.restore();
}

function gulls(c, w, h, t) {
  c.save();
  c.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const u = h * (.005 + i * .0012);
    const x = w * (.83 + (i % 3) * .035) - t * 4 % (w * 1.43);
    const y = h * (.27 - (i % 3) * .034 + Math.floor(i / 3) * .062);
    const flap = Math.sin(i * 1.42 + t * 3) * u * .5;
    line(c, [x - u * 1.2, y - flap, x - u * .5, y - u * .26, x, y + u * .36, x + u * .65, y - u * .36, x + u * 1.2, y - flap - u * .11], navy, u * .24);
  }
  c.restore();
}

export function scene(el) {
  const c = el.getContext('2d', {alpha: false});
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let w, h, pixel, background = [];
  let wasPlaying;
  let path = [], last = -1;

  function fit(playing) {
    w = el.clientWidth || 1;
    h = el.clientHeight || 1;
    pixel = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / (w * h)));
    el.width = Math.round(w * pixel);
    el.height = Math.round(h * pixel);
    c.setTransform(pixel, 0, 0, pixel, 0, 0);
    const span = Math.max(w, h * 1.15);
    background = [
      layer(paintSky, w, h, pixel, 0, 1, !playing),
      layer(clouds, span, h, pixel, 0, .7),
      layer(coast, span, h, pixel, .44, .8),
      layer(island, span, h, pixel, .52, 1)
    ];
    wasPlaying = playing;
  }

  const ro = new ResizeObserver(() => {
    w = undefined;
  });
  ro.observe(el);

  function paint(time, run) {
    const playing = Boolean(run);
    if (!w || playing !== wasPlaying) fit(playing);
    const calm = reduced.matches;
    const t = playing ? run.tick / HZ : calm ? 0 : time;
    const drift = calm ? 0 : playing ? t * w / 155 : t * 2;
    background[0](c);
    background[1](c, drift * .49);
    background[2](c, drift * 1.3);
    background[3](c, drift * 4.1);
    if (!playing) {
      path = [];
      last = -1;
      gulls(c, w, h, t);
      const tall = w <= h;
      const s = tall ? Math.min(w / 560, h / 810) : Math.min(w / 1050, h / 670);
      const x = w * (tall ? .84 : .88), y = h * (tall ? .516 : .382) + Math.sin(t * 1.86) * h * .008;
      const rot = -.255 + Math.cos(t * 1.86) * .025;
      banner(c, w, h, x - 308 * s * Math.cos(rot), y - 308 * s * Math.sin(rot), rot, t);
      plane(c, x, y, s, rot, t);
      return;
    }
    const px = w * (w <= h ? .254 : .203);
    const py = h * run.y;
    const speed = (w - px) / 3.18;
    const gates = GATES.map(g => ({
      ...g,
      x: px + (g.at - run.tick) * speed / HZ,
      py: g.y * h
    })).filter(g => g.x >= -h * .09 && g.x < w + h * .09);
    for (const g of gates) {
      const gift = run.outgoing[g.i] || run.incoming[g.i];
      ring(c, g.x, g.py, h, gift, false, false);
    }
    if (run.tick !== last) {
      path.push({t: run.tick, y: run.y});
      while (path.length && run.tick - path[0].t > HZ * 1.1) path.shift();
      last = run.tick;
    }
    const scale = Math.min(h / 2140, w / 1700);
    if (!calm) for (const p of path) {
      const age = (run.tick - p.t) / HZ;
      oval(c, px - .78 * scale * 330 - age * speed, h * p.y, scale * (9 + age * 27), scale * (7 + age * 19), 'rgba(255,255,238,' + Math.max(0, .35 - age * .45) + ')');
    }
    plane(c, px, py, scale, Math.atan2(run.v * h, speed) * .51, t);
    for (const g of gates) ring(c, g.x, g.py, h, run.incoming[g.i], true, run.marks[g.i]?.kind === 'ring');
    const result = run.marks.at(-1);
    if (result) {
      const a = (run.tick - result.at) / HZ;
      if (a < 1.32) {
        const lift = result.kind === 'lift', small = w <= h, miss = result.kind === 'miss';
        const label = miss ? 'Wing passed' : lift ? '+60  assist' : '+100';
        const tint = miss ? cream : lift ? foam : gold;
        const size = Math.max(15, Math.min(w * .041, h * .036));
        const y = result.pilot * h + (result.pilot > .52 ? -1 : 1) * (.069 * h + (calm ? 0 : a * .032 * h));
        c.save();
        c.globalAlpha = Math.min(1, (1.32 - a) * 3.2);
        if (!miss && !calm && a < .7) {
          for (let i = 0; i < 19; i++) {
            const angle = i * Math.PI * 2 / 19;
            const r = h * (.04 + (.135 + (i % 4) * .06) * a);
            const x = px + Math.cos(angle) * r - speed * a * .32;
            const v = h * result.pilot + Math.sin(angle) * r + h * .08 * a * a;
            line(c, [x, v, x + Math.cos(angle) * 10, v + Math.sin(angle) * 10], i % 2 ? tint : cream, 3.8 * (1 - a));
          }
        }
        c.font = '800 ' + size + 'px Deck, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        const lw = c.measureText(label).width + size * 1.1;
        const centerX = Math.max(lw / 2 + 6, px + (small ? 0 : size));
        c.fillStyle = navy;
        c.beginPath();
        c.roundRect(centerX - lw / 2, y - size * .77, lw, size * 1.6, size * .42);
        c.fill();
        c.fillStyle = tint;
        c.fillText(label, centerX, y);
        c.restore();
      }
    }
  }

  return paint;
}
