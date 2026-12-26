import {HZ, ROUND, GATES, flight, finish, readCrew, advance} from './flight.js';
import {clipViewer} from './clip.js';
import {scene} from './scene.js';
import {readTicket} from './boarding.js';
import {boardingPass} from './ticket.js';

const element = id => document.getElementById(id);
const draw = scene(element('sky'));
const storeKey = 'pass-the-sky.v1';
// A shared booth has no accounts. Reloading starts a new group without touching personal scores.
const booth = document.body.hasAttribute('data-booth') || new URLSearchParams(location.search).get('booth') === '1';
const pass = boardingPass();
const normalIntro = element('invitation').innerHTML;
let crew, persistent, loadedHash, received;

// A link always starts its own branch. Never read or replace the recipient's
// personal station. Ignore incoming tickets entirely on a shared cabinet.
function loadStation() {
  loadedHash = location.hash;
  received = booth ? undefined : readTicket(loadedHash);
  crew = readCrew();
  persistent = !booth && received === undefined;
  if (received) crew.gifts = [...received];
  if (persistent) try {
    crew = readCrew(localStorage.getItem(storeKey));
  } catch {
    persistent = false;
  }
  element('brandName').textContent = booth ? 'Booth relay' : received === undefined ? 'Relay arcade' : 'Guest relay';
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
  if (view !== 'landed') element('boardingStub').hidden = true;
  document.body.dataset.view = view;
  element('deck').hidden = element('handoff').hidden = view !== 'deck';
  element('hud').hidden = element('pause').hidden = view !== 'play';
  element('landed').hidden = view !== 'landed';
  element('tip').hidden = view !== 'play';
}

const wings = () => crew.gifts.filter(Boolean).length;
const countText = (n, noun) => n + ' ' + noun + (n === 1 ? '' : 's');

function checkDeck() {
  if (loadedHash !== location.hash && (!crew || !booth && (received !== undefined || readTicket(location.hash) !== undefined))) loadStation();
  element('invitation').innerHTML = normalIntro;
  if (received !== undefined && !crew.rounds) {
    element('invitation').replaceChildren(
      received ? 'You got ' + countText(wings(), 'striped wing') + '!' : 'This pass is incomplete.',
      document.createElement('br'),
      received ? 'Catch one for 60 extra points.' : 'Try a fresh flight instead.'
    );
  }
  element('badge').textContent = crew.rounds ? 'Pilot ' + (crew.rounds + 1) + ' · ' + countText(crew.saves, 'assist') + ' so far' : 'First flight';
  element('message').textContent = wings() ? countText(wings(), 'wing') + '  ·  See a pass ↗' : 'See a pass ↗';
  if (!persistent && !booth) element('badge').textContent += ' · this tab only';
}

function marks(id, marks, incoming) {
  element(id).replaceChildren(...GATES.map((g, i) => {
    const segment = document.createElement('i');
    segment.className = marks[i]?.kind || (incoming[i] ? 'incoming' : '');
    return segment;
  }));
}

function takeOff() {
  if (run || !element('brief').hidden || !element('replay').hidden || !element('ticket').hidden) return;
  lastFlight = null;
  cancelReturn();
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
  const source = received && crew.rounds === 1 ? 'the shared pass' : 'pilot ' + (crew.rounds - 1);
  element('impact').textContent = run.saves ? run.solo + ' solo + ' + (run.score - run.solo) + ' from ' + source + '. Replay to see the difference.' : run.score === 1200 ? 'A perfect solo flight. Every ring, dead on.' : run.score === 0 ? 'Try aiming the white nose through the gold ring.' : run.incoming.some(Boolean) ? 'All your points came from direct hits.' : 'You set the course for the next pilot.';
  marks('receipts', run.marks, []);
  element('handover').textContent = wings() ? 'You left ' + countText(wings(), 'striped wing') + ' where you missed. Hand over the controls or send a pass.' : 'Clean sweep. The next pilot flies without extra wings.';
  element('record').textContent = 'Station best ' + crew.best + '   /   ' + countText(crew.rounds, 'flight') + '   /   ' + countText(crew.saves, 'assist') + (persistent || booth ? '' : '  ·  this tab only');
  element('announcer').textContent = element('points').textContent + '. ' + element('impact').textContent + ' ' + element('handover').textContent;
  lastFlight = run.saves ? run : null;
  element('review').hidden = !lastFlight;
  run = null;
  space = false;
  ptr = null;
  setView('landed');
  pass.prepare(crew.gifts);
  scheduleReturn();
}

function cancelReturn() {
  clearTimeout(reminder);
  reminder = 0;
}

function returnToRunway() {
  cancelReturn();
  // A paused pilot never landed. Drop the unfinished flight without spending anyone's wings.
  if (!element('replay').hidden) clips.stop();
  pass.hide();
  element('brief').hidden = element('replay').hidden = true;
  for (const item of element('stage').children) item.inert = false;
  document.activeElement?.blur();
  focusFrom = lastFlight = run = ptr = null;
  space = startHeld = paused = false;
  checkDeck();
  setView('deck');
  element('announcer').textContent = 'Back on the runway. Press Space to fly.';
}

function scheduleReturn() {
  cancelReturn();
  const sheet = element('stage').querySelector('.sheet:not([hidden])');
  if (!sheet) {
    if (view === 'landed') reminder = setTimeout(returnToRunway, 45000);
    return;
  }
  // Ordinary visitors can leave a guide or replay open indefinitely.
  if (!booth) return;
  const notice = sheet.querySelector('.station-idle');
  const end = Date.now() + 45000;
  notice.hidden = false;
  function countdown() {
    const seconds = Math.ceil((end - Date.now()) / 1000);
    if (seconds <= 0) return returnToRunway();
    notice.querySelector('span').textContent = seconds + 's';
    reminder = setTimeout(countdown, 1000);
  }
  countdown();
}

// Deliberate input renews reading time. Pointer drift and held-key repeats do not.
for (const type of ['pointerdown', 'keydown', 'wheel']) {
  window.addEventListener(type, e => {
    if (reminder && !e.repeat) scheduleReturn();
  }, {capture: true, passive: true});
}

function showClip(source) {
  focusFrom = document.activeElement;
  element('replay').hidden = false;
  for (const item of element('stage').children) if (item !== element('replay')) item.inert = true;
  clips.start(source);
  scheduleReturn();
  element('showB').focus();
}

function closeClip() {
  clips.stop();
  element('replay').hidden = true;
  for (const item of element('stage').children) item.inert = false;
  focusFrom?.focus();
  scheduleReturn();
}

element('message').onclick = () => showClip(null);
element('review').onclick = () => showClip(lastFlight);
element('done').onclick = closeClip;

element('sendWings').onclick = element('boardingStub').onclick = () => {
  if (view !== 'landed' || !wings()) return;
  for (const item of element('stage').children) if (item !== element('ticket')) item.inert = true;
  pass.open();
  scheduleReturn();
};

function closeTicket() {
  pass.hide();
  for (const item of element('stage').children) item.inert = false;
  pass.focus();
  scheduleReturn();
}

element('closePass').onclick = closeTicket;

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
  scheduleReturn();
  element('back').focus();
}

function resume() {
  for (const item of element('stage').children) item.inert = false;
  element('brief').hidden = true;
  paused = false;
  now = performance.now();
  if (run) engine(true);
  else focusFrom?.focus();
  scheduleReturn();
}

element('start').onclick = element('next').onclick = takeOff;
element('pause').onclick = element('help').onclick = openGuide;
element('back').onclick = resume;

window.addEventListener('keydown', e => {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  if (!element('ticket').hidden) {
    if (e.code === 'Escape' || e.code === 'Tab') {
      e.preventDefault();
      if (e.code === 'Escape') closeTicket();
      else pass.trap(e);
    }
    return;
  }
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
  if (run && !catchUp()) return;
  if (!run) {
    takeOff();
    startHeld = true;
  }
  space = true;
});
window.addEventListener('keyup', e => {
  if (e.code === 'Space') {
    if (space) catchUp();
    space = false;
    startHeld = false;
  }
});
element('stage').addEventListener('pointerdown', e => {
  if (e.target.closest('button') || e.button !== 0 || !run || paused || ptr !== null) return;
  e.preventDefault();
  if (!catchUp()) return;
  ptr = e.pointerId;
  element('stage').setPointerCapture(ptr);
});
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  element('stage').addEventListener(event, e => {
    if (ptr === e.pointerId) {
      catchUp();
      ptr = null;
    }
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

// Settle the previous button state *before* a press or release. Otherwise
// the most recent event changes every tick since the last drawing frame.
// A RAF timestamp can also predate the handler that just ran in this frame.
function catchUp(ms = performance.now()) {
  if (!run || paused) return false;
  const dt = ms - now;
  if (dt <= 0) return true;
  if (dt > 500) {
    openGuide();
    return false;
  }
  now = ms;
  ticks += dt * HZ / 1000;
  const held = space || ptr !== null;
  // Tolerate 1/100,000 of one tick (~83 ns) at exact tick boundaries.
  // Carry the signed remainder so rounding cannot accumulate extra time.
  while (ticks + 1e-5 >= 1 && run) {
    ticks -= 1;
    const mark = advance(run, held);
    if (mark) {
      tickSound(mark.kind);
      marks('progress', run.marks, run.incoming);
      element('score').textContent = String(run.score);
    }
    if (run.tick >= ROUND) land();
  }
  return !!run;
}

function loop(ms) {
  if (catchUp(ms)) {
    if (enabled) fan.frequency.setTargetAtTime(space || ptr !== null ? 480 : 210, context.currentTime, .18);
    const sec = Math.ceil((ROUND - run.tick) / HZ) + 's';
    if (element('clock').textContent !== sec) element('clock').textContent = sec;
    if (run.tick > HZ * 3) element('tip').hidden = true;
  }
  if (!paused && (run || ms - lastDisplay >= 1000 / 30 - .5)) {
    idleTime = ms / 1000;
    draw(idleTime, run);
    lastDisplay = ms;
  }
  requestAnimationFrame(loop);
}

// Pasting a link into an already open tab cannot interrupt an active flight.
window.addEventListener('hashchange', () => {
  if (view === 'deck') checkDeck();
});
checkDeck();
requestAnimationFrame(loop);
if ('serviceWorker' in navigator && document.body.hasAttribute('data-offline')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {/* local play still works */
  });
}
