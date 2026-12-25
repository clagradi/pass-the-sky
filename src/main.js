import {HZ, ROUND, GATES, flight, finish, readCrew, advance} from './flight.js';
import {clipViewer} from './clip.js';
import {scene} from './scene.js';

const element = id => document.getElementById(id);
const draw = scene(element('sky'));
const storeKey = 'pass-the-sky.v1';
let crew = readCrew(), persistent = true;
try {
  crew = readCrew(localStorage.getItem(storeKey));
} catch {
  persistent = false;
}
let run = null, paused = false, startHeld = false, space = false, ptr = null, now = 0, ticks = 0, view = 'deck';
const clips = clipViewer();
let lastFlight = null;
let idleTime = 0, lastDisplay = 0, reminder = 0, focusFrom = null;

// Short noise bursts and a filtered propeller. No samples, music or network calls.
let context, enabled = false, thrust, fan;

function audio() {
  context = new AudioContext();
  const noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const channel = noise.getChannelData(0);
  for (let i = 0; i < channel.length; i++) channel[i] = Math.random() * 2 - 1;
  fan = context.createBiquadFilter();
  fan.type = 'lowpass';
  fan.frequency.value = 180;
  const source = context.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  thrust = context.createGain();
  thrust.gain.value = 0;
  source.connect(fan).connect(thrust).connect(context.destination);
  source.start();
}

function engine(on) {
  if (thrust) thrust.gain.setTargetAtTime(on && enabled ? .17 : 0, context.currentTime, .028);
}

function tickSound(kind) {
  if (!enabled) return;
  const start = context.currentTime, p = context.createOscillator(), envelope = context.createGain();
  p.type = 'sine';
  p.frequency.setValueAtTime(kind === 'ring' ? 940 : kind === 'lift' ? 630 : 270, start);
  p.frequency.exponentialRampToValueAtTime(kind === 'miss' ? 96 : 1600, start + .075);
  envelope.gain.setValueAtTime(.052, start);
  envelope.gain.exponentialRampToValueAtTime(.0001, start + .126);
  p.connect(envelope).connect(context.destination);
  p.start(start);
  p.stop(start + .13);
}

element('sound').onclick = () => {
  try {
    if (!context) audio();
    if (context.state === 'suspended') context.resume();
    enabled = !enabled;
    engine(run && !paused);
    element('sound').setAttribute('aria-pressed', String(enabled));
    element('sound').setAttribute('aria-label', enabled ? 'Turn sound off' : 'Turn sound on');
    element('waves').setAttribute('d', enabled ? 'M16 8Q20 12 16 16M19 5Q26 12 19 19' : 'M16 9l6 6m0-6-6 6');
    tickSound('ring');
  } catch {
    enabled = false;
    element('sound').hidden = true;
  }
  element('sound').blur();
};

function setView(next) {
  view = next;
  document.body.dataset.view = view;
  element('deck').hidden = element('handoff').hidden = view !== 'deck';
  element('hud').hidden = element('pause').hidden = view !== 'play';
  element('landed').hidden = view !== 'landed';
  element('tip').hidden = view !== 'play';
}

const wings = () => crew.gifts.filter(Boolean).length;
const countText = (n, noun) => n + ' ' + noun + (n === 1 ? '' : 's');

function checkDeck() {
  element('badge').textContent = crew.rounds ? 'Pilot ' + (crew.rounds + 1) + ' · ' + countText(crew.saves, 'assist') + ' so far' : 'First flight';
  element('message').textContent = wings() ? countText(wings(), 'wing') + '  ·  See a pass ↗' : 'See a pass ↗';
  if (!persistent) element('badge').textContent += ' · this tab only';
}

function marks(id, marks, incoming) {
  element(id).replaceChildren(...GATES.map((g, i) => {
    const segment = document.createElement('i');
    segment.className = marks[i]?.kind || (incoming[i] ? 'incoming' : '');
    return segment;
  }));
}

function takeOff() {
  if (run || !element('brief').hidden || !element('replay').hidden) return;
  lastFlight = null;
  clearTimeout(reminder);
  space = false;
  ptr = null;
  paused = false;
  now = performance.now();
  ticks = 0;
  run = flight(crew.gifts);
  element('score').textContent = '0';
  element('clock').textContent = '24s';
  element('tip').textContent = wings() ? 'Striped wings give you 60 points' : 'Hold to climb  /  Release to dive';
  marks('progress', [], run.incoming);
  setView('play');
  engine(true);
  element('announcer').textContent = 'Flight started. Hold to climb, release to dive.';
  document.activeElement?.blur();
}

function land() {
  engine(false);
  crew = finish(run, crew);
  if (persistent) try {
    localStorage.setItem(storeKey, JSON.stringify(crew));
  } catch {
    persistent = false;
  }
  element('roundLabel').textContent = 'Pilot ' + crew.rounds + '  /  ' + run.marks.filter(m => m.kind === 'ring').length + ' of 12 direct hits';
  element('points').textContent = run.score + ' points';
  element('impact').textContent = run.saves ? run.solo + ' solo + ' + (run.score - run.solo) + ' from pilot ' + (crew.rounds - 1) + '. Same flight, replayed without their wings.' : run.score === 1200 ? 'A perfect solo flight. Every ring, dead on.' : run.incoming.some(Boolean) ? 'All your points came from direct hits.' : 'You set the course for the next pilot.';
  marks('receipts', run.marks, []);
  element('handover').textContent = wings() ? 'You left ' + countText(wings(), 'striped wing') + ' where you missed. Pass the controls to someone else.' : 'Clean sweep. The next pilot flies without extra wings.';
  element('record').textContent = 'Station best ' + crew.best + '   /   ' + countText(crew.rounds, 'flight') + '   /   ' + countText(crew.saves, 'assist') + (persistent ? '' : '  ·  this tab only');
  element('announcer').textContent = element('points').textContent + '. ' + element('impact').textContent + ' ' + element('handover').textContent;
  lastFlight = run.saves ? run : null;
  element('review').hidden = !lastFlight;
  run = null;
  space = false;
  ptr = null;
  setView('landed');
  // Return an abandoned booth to attract mode without clearing its handoff.
  reminder = setTimeout(() => {
    if (view === 'landed' && element('brief').hidden && element('replay').hidden) {
      lastFlight = null;
      checkDeck();
      setView('deck');
    }
  }, 45000);
}

function showClip(source) {
  focusFrom = document.activeElement;
  element('replay').hidden = false;
  for (const item of element('stage').children) if (item !== element('replay')) item.inert = true;
  clips.start(source);
  element('showB').focus();
}

function closeClip() {
  clips.stop();
  element('replay').hidden = true;
  for (const item of element('stage').children) item.inert = false;
  focusFrom?.focus();
}

element('message').onclick = () => showClip(null);
element('review').onclick = () => showClip(lastFlight);
element('done').onclick = closeClip;

function openGuide() {
  if (!element('brief').hidden) return;
  focusFrom = document.activeElement;
  paused = !!run;
  space = false;
  ptr = null;
  engine(false);
  element('briefTitle').textContent = run ? 'Flight paused' : 'One button. Two pilots.';
  element('back').textContent = run ? 'Resume flight' : view === 'deck' ? 'Back to the runway' : 'Back to the flight log';
  element('brief').hidden = false;
  for (const item of element('stage').children) if (item !== element('brief')) item.inert = true;
  element('back').focus();
}

function resume() {
  for (const item of element('stage').children) item.inert = false;
  element('brief').hidden = true;
  paused = false;
  now = performance.now();
  if (run) engine(true);
  else focusFrom?.focus();
}

element('start').onclick = element('next').onclick = takeOff;
element('pause').onclick = element('help').onclick = openGuide;
element('back').onclick = resume;

window.addEventListener('keydown', e => {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  if (!element('replay').hidden) {
    if (e.code === 'Escape') {
      e.preventDefault();
      closeClip();
    }
    if (e.code === 'Tab') {
      e.preventDefault();
      (document.activeElement === element('done') ? element('showB') : element('done')).focus();
    }
    return;
  }
  if (!element('brief').hidden) {
    if (e.code === 'Escape') {
      e.preventDefault();
      resume();
    }
    if (e.code === 'Tab') e.preventDefault();
    return;
  }
  if (e.code === 'Escape' && run) {
    e.preventDefault();
    openGuide();
    return;
  }
  if (e.code !== 'Space' || (e.target instanceof HTMLButtonElement && !run)) return;
  if (run && e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible')) return;
  e.preventDefault();
  if (e.repeat || startHeld) return;
  if (!run) {
    takeOff();
    startHeld = true;
  }
  space = true;
});
window.addEventListener('keyup', e => {
  if (e.code === 'Space') {
    space = false;
    startHeld = false;
  }
});
element('stage').addEventListener('pointerdown', e => {
  if (e.target.closest('button') || e.button !== 0 || !run || paused || ptr !== null) return;
  e.preventDefault();
  ptr = e.pointerId;
  element('stage').setPointerCapture(ptr);
});
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  element('stage').addEventListener(event, e => {
    if (ptr === e.pointerId) ptr = null;
  });
}

function focusLost() {
  space = false;
  startHeld = false;
  ptr = null;
  if (run && !paused) openGuide();
}

window.addEventListener('blur', focusLost);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) focusLost();
});

function loop(ms) {
  const dt = Math.max(0, ms - now);
  now = ms;
  if (!paused && run) {
    if (dt > 500) {
      openGuide();
    } else {
      ticks += dt * HZ / 1000;
      const held = space || ptr !== null;
      while (ticks >= 1 && run) {
        ticks -= 1;
        const mark = advance(run, held);
        if (mark) {
          tickSound(mark.kind);
          marks('progress', run.marks, run.incoming);
          element('score').textContent = String(run.score);
        }
        if (run.tick >= ROUND) land();
      }
      if (run) {
        if (enabled) fan.frequency.setTargetAtTime(held ? 480 : 210, context.currentTime, .18);
        const sec = Math.ceil((ROUND - run.tick) / HZ) + 's';
        if (element('clock').textContent !== sec) element('clock').textContent = sec;
        if (run.tick > HZ * 3) element('tip').hidden = true;
      }
    }
  }
  if (!paused && (run || ms - lastDisplay >= 1000 / 30 - .5)) {
    idleTime = ms / 1000;
    draw(idleTime, run);
    lastDisplay = ms;
  }
  requestAnimationFrame(loop);
}

checkDeck();
requestAnimationFrame(loop);
if ('serviceWorker' in navigator && document.body.hasAttribute('data-offline')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {/* local play still works */
  });
}
