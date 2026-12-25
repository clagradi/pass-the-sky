// Original cut-paper artwork. World units are relative to the viewport height.
export const navy = '#092f50', cream = '#fff9dc', gold = '#ffcb44', foam = '#80ffea';
const pi = Math.PI;

function roll(seed) {
  return () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
}

export function line(c, points, stroke, weight = 1) {
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.strokeStyle = stroke;
  c.lineWidth = weight;
  c.stroke();
}

export function shape(c, path, color, stroke = null, weight = 1) {
  const d = typeof path === 'string' ? new Path2D(path) : path;
  if (color) {
    c.fillStyle = color;
    c.fill(d);
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = weight;
    c.stroke(d);
  }
}

export function oval(c, x, y, rx, ry, color, angle = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, angle, 0, pi * 2);
  c.fillStyle = color;
  c.fill();
}

function box(c, x, y, w, h, fill) {
  c.fillStyle = fill;
  c.fillRect(x, y, w, h);
}

function gradient(c, y, h, colors) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  colors.forEach(([stop, color]) => g.addColorStop(stop, color));
  return g;
}

export function paintSky(c, w, h, home) {
  const tall = w <= h;
  box(c, 0, 0, w, h, gradient(c, 0, h, [[0, '#14608a'], [.25, '#30a5c4'], [.54, '#95dedc'], [.75, '#ffdea4'], [1, '#ff926b']]));
  const x = w * (tall ? .72 : .717), y = h * (tall ? .43 : .378), r = Math.min(w * .24, h * (home ? .224 : .139));
  const glow = c.createRadialGradient(x, y, r * .2, x, y, r * 1.89);
  glow.addColorStop(.03, '#ffdda5df');
  glow.addColorStop(.68, '#ffe9b354');
  glow.addColorStop(1, '#ffffcd00');
  box(c, 0, 0, w, h, glow);
  oval(c, x, y, r, r, gradient(c, y - r, r * 2, [[0, '#fffada'], [.42, '#ffe796'], [1, '#ffb469']]));
  // Fingers of sea mist over the horizon.
  const rng = roll(103);
  for (let i = 0; i < 46; i++) {
    const u = rng() * w, v = (.16 + rng() * .49) * h;
    oval(c, u, v, (rng() * .23 + .02) * h, (rng() * .0022 + .0004) * h, '#fffddc40', -.04);
  }
  const sea = .788 * h;
  box(c, 0, sea, w, h - sea, gradient(c, sea, h - sea, [[0, '#65c9c3'], [.55, '#1f9caf'], [1, '#15789e']]));
  for (let i = 0; i < 350; i++) {
    const u = rng() * w, f = rng(), sz = .03 + f * .08;
    oval(c, u, sea + f * f * h * .217, h * rng() * sz, h * (.00045 + .0016 * f), Math.abs(u - x) < (.07 + f * .25) * w * rng() ? '#ffe899ae' : rng() > .52 ? '#cffdf651' : '#01628a26');
  }
  for (const [a, b, s] of [[.57, .82, .77], [.76, .86, 1.3], [.34, .9, 1], [.81, .822, .52]]) {
    c.save();
    c.translate(a * w, b * h);
    c.scale(h * s / 950, h * s / 950);
    shape(c, 'M-2 -34L-3 -5L-19 -5Z', cream);
    shape(c, 'M0 -27L0 -6L11 -6Z', '#ffb76b');
    shape(c, 'M-20 -3L13 -3L6 2L-15 2Z', '#226480');
    oval(c, 1, 6, 24, 1.2, '#83ecdc');
    oval(c, -3, 10, 7, 1, '#ffecc5');
    c.restore();
  }
}

function cumulus(c, x, y, s, rev) {
  c.save();
  c.translate(x, y);
  c.scale(s * (rev ? -1 : 1), s);
  shape(c, 'M-156 0 Q-146 -12 -109 -11 Q-94 -43 -69 -38 C-64 -67 -39 -81 -17 -71 C3 -122 72 -130 93 -73 Q126 -79 129 -31 Q158 -44 178 -17 Q215 -17 230 -3Z', '#fff8de');
  shape(c, 'M-156 0L-87 -4Q-78 -30 -42 -30Q-45 -61 -13 -57 C12 -96 54 -106 76 -62 Q120 -71 119 -25 Q148 -41 166 -13 L231 -3 L160 3 L179 9L34 5L-75 9L-34 2Z', '#ffe0b5');
  shape(c, 'M-114 1 Q-70 -12 -30 -9Q8 -49 30 -28Q52 -58 92 -22Q126 -29 148 -6L186 0L79 2L104 7L-101 10L-63 2Z', '#ffc7a6');
  oval(c, -64, 21, 54, 2.4, '#ffe4bf');
  oval(c, 99, 15, 37, 2.1, '#ffeece');
  c.restore();
}

export function clouds(c, w, h) {
  const s = h / 800;
  for (const [x, y, z, rev] of [[.15, .42, .49, 0], [.28, .63, 1.2, 0], [.48, .24, .39, 1], [.54, .56, .63, 0], [.72, .601, .45, 1], [.954, .469, 1.14, 1], [.9, .18, .39, 1], [.03, .22, .38, 1]]) {
    for (const shift of [-1, 0, 1]) cumulus(c, (x + shift) * w, y * h, s * z, rev);
  }
  const rng = roll(84);
  for (let i = 0; i < 36; i++) {
    const x = rng() * w, y = (rng() * .53 + .16) * h;
    oval(c, x, y, (rng() * 43 + 10) * s, rng() * 2 * s, '#fff9de91');
  }
}

function ridge(c, w, h, seed, y, a, hue, light) {
  const rng = roll(seed), n = 34, d = w / n, points = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    const v = y - a * (.38 + .23 * Math.cos(f * 12.566) + .2 * Math.sin(f * 31.416) + rng() * .35);
    points.push((i === n ? points[0] : v * h));
  }
  for (let i = 0; i < n; i++) {
    const x = i * d, u = points[i], v = points[i + 1];
    const p = new Path2D();
    p.moveTo(x - 1, .787 * h);
    p.lineTo(x - 1, u);
    p.lineTo(x + d, v);
    p.lineTo(x + d, .787 * h);
    shape(c, p, hue);
    if (u < v) {
      const f = new Path2D();
      f.moveTo(x, u);
      f.lineTo(x + d, v);
      f.lineTo(x + d * .23, v + h * .026);
      shape(c, f, light);
    }
  }
}

export function coast(c, w, h) {
  ridge(c, w, h, 12, .754, .21, '#73b1b1', '#aecabb');
  ridge(c, w, h, 18, .785, .145, '#3b92a0', '#67abb0');
  ridge(c, w, h, 37, .79, .092, '#227a90', '#418e99');
  box(c, 0, h * .784, w, h * .004, '#7ecaca');
}

function house(c, x, y, s, k) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  const a = ['#ffdda6', '#ffc896', '#fad6ac', '#fff4cc', '#e98966'][k];
  box(c, -10, -20, 22, 22, a);
  box(c, -10, -20, 7, 22, '#bb6f64');
  shape(c, 'M-13 -19L-5 -27L8 -27L14 -19Z', '#b64036');
  shape(c, 'M-13 -20L-5 -27L5 -27L-3 -20Z', '#f36b40');
  for (const h of [-17, -9]) for (const w of [0, 6]) box(c, w, h, 3, 5, '#27536a');
  c.restore();
}

function tower(c, x, y, s) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  shape(c, 'M-22 0L-13 -121L14 -121L23 0Z', '#fff8d8');
  shape(c, 'M-22 0L-13 -121L-4 -121L-6 0Z', '#e7b08a');
  shape(c, 'M-19 -38L-17 -68L17 -68L19 -38Z', '#f45132');
  shape(c, 'M-17 -68L-5 -68L-5 -38L-19 -38Z', '#a73537');
  box(c, -19, -124, 37, 9, '#db3e2e');
  box(c, -11, -145, 22, 21, navy);
  box(c, -6, -141, 15, 13, '#fff295');
  box(c, 0, -141, 2, 13, '#ec8141');
  box(c, -5, -92, 9, 13, navy);
  box(c, -3, -19, 10, 19, navy);
  box(c, -2, -171, 2, 25, navy);
  shape(c, 'M-18 -143L-1 -159L17 -143Z', '#ce3d29');
  shape(c, 'M0 -170L24 -163L0 -159Z', '#e2442e');
  for (let i = -21; i < 23; i += 7) box(c, i, -133, 1, 11, navy);
  box(c, -21, -134, 43, 2, navy);
  box(c, -23, -124, 47, 3, navy);
  c.restore();
}

function cypress(c, x, y, size, color) {
  oval(c, x, y - size * .39, size * .103, size * .48, color);
}

export function island(c, w, h) {
  const size = Math.min(h / 760, w / 890);
  c.save();
  c.translate(w * .89, h * .858);
  c.scale(size, size);
  const rng = roll(114);
  for (let i = 0; i < 34; i++) {
    const x = rng() * 240 - 115, y = -rng() * 32 - 24;
    cypress(c, x, y, 15 + 25 * rng(), '#155f6c');
  }
  shape(c, 'M-136 1L-101 -41L-61 -54L-25 -60L-16 -75L64 -70L77 -48L111 -21L151 1Z', '#184f66');
  tower(c, 18, -65, .84);
  for (let i = 0; i < 20; i++) {
    const x = rng() * 188 - 98;
    house(c, x, -50 + Math.abs(x) * .25, .67 + rng() * .49, Math.floor(rng() * 5));
  }
  shape(c, 'M-152 3L-130 -9L-101 -19L-86 -23L-84 -32L-34 -43L-11 -52L16 -47L77 -26L114 -12L159 3Z', '#15435c');
  shape(c, 'M-84 -32L-34 -43L-54 -34L-80 -25L-93 2L-101 2Z', '#31877c');
  shape(c, 'M-18 -49L12 -49L-11 -26L-25 -10Z', '#276676');
  shape(c, 'M52 -36L79 -35L92 -19L104 -8L82 -11Z', '#436d64');
  for (let i = 0; i < 44; i++) {
    const x = rng() * 220 - 120;
    oval(c, x, -48 + Math.abs(x) * .35, 6 + 8 * rng(), 4 + 6 * rng(), rng() > .52 ? '#1e6e60' : '#398667');
  }
  for (const a of [-67, -60, -46, 50, 73, 80, 89]) cypress(c, a, -47 + Math.abs(a) * .35, 28 + rng() * 30, navy);
  oval(c, 0, 4, 162, 2, '#b7fff5');
  for (let i = 0; i < 48; i++) oval(c, rng() * 296 - 143, 8 + 50 * rng(), 3 + rng() * 29, 1.5, rng() > .4 ? '#085a7d66' : '#74cec385');
  c.restore();

  c.save();
  c.translate(w * .18, h * .94);
  c.scale(size, size);
  shape(c, 'M-171 0L-146 -52L-88 -99L-30 -105L58 -67L128 -44L172 -5L228 0Z', '#145267');
  for (let j = 0; j < 4; j++) for (let i = 0; i < 17; i++) {
    const x = i * 18 - 147 + rng() * 14;
    const y = -87 + j * 22 + Math.abs(x + 54) * .28;
    if (y < 6) {
      if (rng() < .45) cypress(c, x, y, 22 + 47 * rng(), '#114d53');
      house(c, x, y, .69 + rng() * .58, Math.floor(5 * rng()));
    }
  }
  shape(c, 'M-190 0L-120 -44L-96 -46L-73 -55L-19 -41L19 -46L58 -17L89 -30L120 -11L168 -22L211 0Z', navy);
  for (let i = 0; i < 39; i++) oval(c, rng() * 419 - 197, 6 + 40 * rng(), 4 + rng() * 23, 1.4, rng() > .4 ? '#b5ebd090' : '#00446580');
  c.restore();
}

// The collision point is the center of the white nose (local x and y = 0).
export function plane(c, x, y, s, angle, t) {
  const red = '#ff542c', deep = '#b32830', blue = '#116181';
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(s, s);
  c.lineJoin = 'round';
  // Far wing, rudder and horizon stabilizer.
  shape(c, 'M-175 2L-218 -87 Q-221 -99 -196 -98 L-161 -96L-81 -14Z', deep, navy, 3);
  shape(c, 'M-208 -65L-214 -78L-144 -77L-132 -64Z', cream);
  shape(c, 'M-255 4L-310 -6Q-322 -10 -324 -27L-333 -81Q-334 -91 -323 -90 L-306 -88Q-293 -85 -280 -66L-239 -17Z', red, navy, 3);
  shape(c, 'M-328 -69L-293 -65L-280 -47L-326 -51Z', cream);
  shape(c, 'M-305 -12L-327 -48L-316 -37L-262 -17L-255 1Z', deep);
  // Canopy with two panes of tinted glass and a painted reflection.
  shape(c, 'M-197 -16 Q-171 -86 -113 -68Q-91 -64 -72 -39L-65 -15Z', navy, navy, 5);
  shape(c, 'M-181 -31Q-154 -71 -124 -64L-136 -31Z', blue);
  shape(c, 'M-116 -62Q-98 -59 -81 -38L-129 -32Z', '#59c4c6');
  shape(c, 'M-155 -54Q-140 -66 -124 -64L-126 -56L-162 -44Z', '#8dede6');
  shape(c, 'M-108 -58L-98 -52L-115 -42Z', cream);
  // Streamlined fuselage, racing stripes and curved undercarriage.
  shape(c, 'M-32 -33 C-68 -53 -139 -42 -203 -29 Q-274 -16 -327 -23 Q-349 -21 -333 -10 Q-286 11 -252 14 Q-215 18 -152 41 Q-89 66 -32 34Z', red, navy, 4);
  shape(c, 'M-308 -1 Q-192 -3 -59 -24L-39 -12L-48 24Q-104 36 -138 27Q-222 9 -266 9Z', cream);
  shape(c, 'M-325 -9Q-246 2 -107 -20L-45 -30L-48 -20Q-164 10 -239 9L-291 4Z', '#ffba43');
  shape(c, 'M-284 6Q-246 9 -159 13Q-93 18 -38 3L-43 34Q-94 58 -146 41Q-205 19 -284 6Z', deep);
  shape(c, 'M-318 -13L-283 -6L-322 8L-361 4Q-368 2 -359 -2Z', red, navy, 3);
  shape(c, 'M-347 -5L-325 -9L-299 -1L-316 4Z', cream);
  shape(c, 'M-172 -30L-102 -41L-70 -39L-123 -35Z', '#ffedaa');
  line(c, [-134, 27, -113, 61, -85, 28], navy, 6);
  oval(c, -112, 61, 15, 14, navy);
  oval(c, -109, 59, 6, 6, '#759fb3');
  // Near wing.
  shape(c, 'M-103 6L-171 0L-271 91Q-287 112 -255 118L-214 119Q-202 119 -189 108L-93 28Q-79 9 -103 6Z', red, navy, 4);
  shape(c, 'M-269 103L-163 1L-150 2L-241 92Z', '#ffac49');
  shape(c, 'M-249 73L-228 53L-149 70L-174 92Z', cream);
  shape(c, 'M-262 84L-257 79L-182 98L-188 104Z', cream);
  shape(c, 'M-271 103Q-222 118 -202 104L-89 14Q-84 23 -113 44L-187 109Q-211 130 -263 114Z', deep);
  // Nose engine cover and spinning wooden propeller.
  shape(c, 'M-61 -42Q-76 0 -61 44L-37 38Q-23 27 -24 -20Q-26 -34 -33 -36Z', navy, navy, 3);
  shape(c, 'M-54 -39Q-66 1 -53 40L-41 37Q-56 1 -40 -37Z', gold);
  for (let i = 0; i < 4; i++) oval(c, -36, -21 + i * 14, 2, 2, '#96c5c6');
  oval(c, -20, 0, 11, 89, '#fffae95c', -.06);
  const k = Math.cos(t * 42);
  oval(c, -19, 0, 4.7, 85 * Math.abs(k) + 2, navy, -.12 * k);
  for (const sign of [-1, 1]) oval(c, -19 + 9 * sign * k, sign * (79 * Math.abs(k) + 1), 4.3, 8 * Math.abs(k), gold, -.12 * k);
  shape(c, 'M-24 -16Q3 -15 3 0 Q1 13 -24 16Z', cream, navy, 3);
  shape(c, 'M-22 8L1 3Q-6 15 -22 14Z', '#ecaa64');
  c.restore();
}
