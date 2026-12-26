import {COURSE} from './course.js';
import {boardingLink} from './boarding.js';
import {drawCodes} from './qr.js';

const byId = id => document.getElementById(id);
const note = 'Only wing positions travel. The score stays here.';

// Side marks follow the actual gate heights. The extra bar is always on
// the side that was missed. No pilot trajectory is recorded in the pass.
function strip(sides) {
  const panel = byId('flightPath');
  const c = panel.getContext('2d');
  c.clearRect(0, 0, panel.width, panel.height);
  const names = [];
  sides.forEach((value, i) => {
    const x = 26 + i * 60, y = 81 + (COURSE[i] - .5) * 114;
    c.lineWidth = 6;
    c.strokeStyle = '#164561';
    c.beginPath();
    c.ellipse(x, y, 10, 17, 0, 0, Math.PI * 2);
    c.stroke();
    if (!value) return;
    names.push('ring ' + (i + 1) + (value < 0 ? ' above' : ' below'));
    c.lineWidth = 8;
    c.strokeStyle = '#007963';
    c.beginPath();
    c.moveTo(x - 15, y + value * 40);
    c.lineTo(x, y + value * 30);
    c.lineTo(x + 15, y + value * 40);
    c.stroke();
  });
  panel.setAttribute('aria-label', 'Striped openings on ' + names.join(', '));
}

export function boardingPass() {
  const dialog = byId('ticket'), compact = byId('sendWings'), stub = byId('boardingStub');
  const copy = byId('copyPass'), close = byId('closePass'), link = byId('passLink');
  const status = byId('copyNote');
  let url, generation = 0;
  copy.onclick = async () => {
    const when = ++generation;
    try {
      await navigator.clipboard.writeText(url);
      if (when !== generation) return;
      link.hidden = true;
      status.textContent = 'Copied. Send the link to your next pilot.';
    } catch {
      if (when !== generation) return;
      status.textContent = 'Select and copy the link below.';
      link.hidden = false;
      link.focus();
      link.select();
    }
  };
  return {
    prepare(sides) {
      url = boardingLink(sides);
      compact.hidden = stub.hidden = !url;
      if (!url) return;
      const n = sides.filter(Boolean).length;
      byId('ticketTitle').textContent = n + (n === 1 ? ' wing' : ' wings') + ' to go';
      byId('ticketCode').textContent = 'Flight ' + url.slice(-5);
      drawCodes(url, [[byId('shortQR'), 12], [byId('bigQR'), 12]]);
      strip(sides);
    },
    open() {
      if (!url) return;
      link.value = url;
      link.hidden = true;
      status.textContent = note;
      dialog.hidden = false;
      dialog.scrollTop = 0;
      copy.focus({preventScroll: true});
    },
    hide() {
      generation++;
      dialog.hidden = true;
      link.value = '';
      link.hidden = true;
      status.textContent = '';
    },
    focus() {
      (stub.getClientRects().length ? stub : compact).focus();
    },
    trap(e) {
      const sequence = link.hidden ? [copy, close] : [copy, close, link];
      const index = sequence.indexOf(document.activeElement);
      const next = index < 0 ? 0 : (index + (e.shiftKey ? -1 : 1) + sequence.length) % sequence.length;
      sequence[next].focus();
    }
  };
}
