// The link carries only the twelve sides, no score or control tape. Three
// ternary marks fit exactly in a letter. The fifth detects copying errors.
const alphabet = '23456789BCDFGHJKMNPQRTVWXYZ';
const weights = [1, 2, 4, 5];
const check = digits => digits.reduce((sum, d, i) => sum + d * weights[i], 0) % 27;
const prefix = '#w1=';
const arcade = 'https://clagradi.github.io/pass-the-sky/';

export function boardingLink(sides) {
  if (!Array.isArray(sides) || sides.length !== 12 || !Array.from(sides).every(x => x === -1 || x === 0 || x === 1)) {
    throw new Error('Expected 12 wing positions');
  }
  if (!sides.some(Boolean)) return null;
  const digits = weights.map((_, i) => {
    const k = 3 * i;
    return (sides[k] + 1) * 9 + (sides[k + 1] + 1) * 3 + sides[k + 2] + 1;
  });
  return arcade + prefix + [...digits, check(digits)].map(n => alphabet[n]).join('');
}

// undefined = ordinary visit; null = broken ticket. Neither should invent wings.
export function readTicket(hash) {
  if (typeof hash !== 'string' || !hash.startsWith('#w')) return undefined;
  if (!hash.startsWith(prefix) || hash.length !== prefix.length + 5) return null;
  const digits = Array.from(hash.slice(prefix.length), c => alphabet.indexOf(c));
  const last = digits.pop();
  if (digits.length !== 4 || digits.includes(-1) || last !== check(digits)) return null;
  const sides = digits.flatMap(n => [Math.floor(n / 9) - 1, Math.floor(n / 3) % 3 - 1, n % 3 - 1]);
  return sides.some(Boolean) ? sides : null;
}
