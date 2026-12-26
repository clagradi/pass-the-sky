// Bundled locally for both builds. Every module is an integer square. Keep
// four white modules outside the data, including on the paper-coloured ticket.
import {encode} from 'uqr';

export function drawCodes(url, targets) {
  const {size, data} = encode(url, {ecc: 'Q', border: 4});
  for (const [canvas, pitch] of targets) {
    canvas.width = canvas.height = size * pitch;
    const c = canvas.getContext('2d', {alpha: false});
    c.fillStyle = '#fff';
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.fillStyle = '#062b48';
    data.forEach((row, y) => row.forEach((ink, x) => {
      if (ink) c.fillRect(x * pitch, y * pitch, pitch, pitch);
    }));
  }
}
