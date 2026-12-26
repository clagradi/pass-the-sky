import assert from 'node:assert/strict';
import {chromium, webkit} from 'playwright';
import {AxeBuilder} from '@axe-core/playwright';
import {PNG} from 'pngjs';
import jsQR from 'jsqr';
import {readFile} from 'node:fs/promises';
import {serve} from './serve.mjs';
import {preciseClock, pilot} from './timing.mjs';
import {preview} from '../src/course.js';
import {replay} from '../src/flight.js';
import {boardingLink} from '../src/boarding.js';

const file = new URL('../test-results/booth/Pass-the-Sky.html', import.meta.url);
const body = await readFile(file, 'utf8');
assert.ok(body.includes('Project Nayuki') && body.includes('Anthony Fu'));
const origin = await serve();
const pass = boardingLink(replay(preview[0]).outgoing);
const onward = boardingLink(replay(preview[1], replay(preview[0]).outgoing).outgoing);
const copy = {best: 400, rounds: 3, saves: 1, gifts: Array(12).fill(1)};
const layouts = [[320, 568], [390, 844], [568, 320], [667, 375], [768, 1024], [1024, 768], [1440, 900], [1920, 1080]];

async function decode(page, id, url) {
  // Read the pixels a camera actually gets, including CSS scaling and borders.
  // Never recover codes from the URL field or the encoder's matrix.
  const box = await page.locator('#' + id).boundingBox();
  assert.ok(box && box.width > 100 && box.height > 100);
  const bytes = await page.screenshot({clip: box});
  const image = PNG.sync.read(bytes);
  const actual = jsQR(new Uint8ClampedArray(image.data), image.width, image.height);
  assert.equal(actual?.data, url, 'camera pixels at ' + JSON.stringify(page.viewportSize()));
  return actual.data;
}

async function audit(page) {
  const scan = await new AxeBuilder({page}).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  assert.deepEqual(scan.violations.map(v => [v.id, v.nodes.map(n => n.target)]), []);
}

async function play(browser) {
  const faults = [], context = await browser.newContext({viewport: {width: 1280, height: 720}, reducedMotion: 'reduce'});
  const watch = async (p, offline = false) => {
    p.on('pageerror', e => faults.push(e.message));
    p.on('request', r => {
      if (!(offline ? r.url() === file.href : r.url().startsWith(origin.url + '/'))) faults.push(r.url().slice(0, 150));
      if (r.url().includes('#w1=')) faults.push('Fragment escaped into request');
    });
    await preciseClock(p);
  };
  const writer = await context.newPage();
  const click = (p, id) => p.locator('#' + id).click({force: true});
  const read = (p, id) => p.locator('#' + id).textContent();
  const open = async (p, address) => {
    await p.goto(address);
    await p.evaluate(() => document.fonts.ready);
  };
  try {
    context.setDefaultTimeout(5200);
    await writer.clock.install({time: new Date('2026-02-01T10:00:00Z')});
    await writer.clock.pauseAt(new Date('2026-02-01T10:00:30Z'));
    await watch(writer, true);
    await context.setOffline(true);
    await open(writer, file.href);
    await click(writer, 'start');
    await pilot(writer, preview[0], 0, 2882);
    assert.equal(await read(writer, 'points'), '600 points');
    const decoded = await decode(writer, 'shortQR', pass);
    await click(writer, 'boardingStub');
    for (const [width, height] of layouts) {
      await writer.setViewportSize({width, height});
      assert.ok(await writer.locator('#ticket').evaluate(el => el.scrollWidth <= el.clientWidth));
      await decode(writer, 'bigQR', pass);
    }
    await writer.keyboard.press('Escape');
    await decode(writer, 'shortQR', pass);
    await click(writer, 'boardingStub');
    await writer.clock.fastForward(46000);
    assert.equal(await writer.locator('body').getAttribute('data-view'), 'deck');
    assert.match(await read(writer, 'message'), /6 wings/);
    assert.equal(await writer.locator('[inert], .sheet:visible').count(), 0);
    // The local queue can still take the same handoff.
    await click(writer, 'start');
    await pilot(writer, preview[1], 0, 2882);
    assert.equal(await read(writer, 'points'), '620 points');
    // The test clock belongs to the whole context. Resume it before axe
    // starts its own asynchronous checks on the receiving page.
    await writer.clock.resume();
    await context.setOffline(false);
    const receiver = await context.newPage();
    await watch(receiver);
    await receiver.setViewportSize({width: 390, height: 844});
    await receiver.addInitScript(saved => {
      localStorage.setItem('pass-the-sky.v1', JSON.stringify(saved));
      window.stored = window.localStorage;
      window.attempts = 0;
      Object.defineProperty(window, 'localStorage', {get() {
        window.attempts++;
        throw Error('A guest must leave the home game alone');
      }});
      Object.defineProperty(navigator, 'clipboard', {value: {writeText: async url => {
        if (window.deny) throw Error('Denied');
        window.copiedURL = url;
      }}});
    }, copy);
    await open(receiver, origin.url + '/' + new URL(decoded).hash);
    assert.match(await read(receiver, 'invitation'), /6 striped wings/);
    assert.equal(await read(receiver, 'brandName'), 'Guest relay');
    if (browser.browserType() === chromium) await audit(receiver);
    await click(receiver, 'start');
    await pilot(receiver, preview[1], 0, 2882);
    assert.equal(await read(receiver, 'points'), '620 points');
    assert.match(await read(receiver, 'impact'), /500 solo \+ 120 from the shared pass/);
    await click(receiver, 'review');
    await click(receiver, 'showB');
    assert.match(await read(receiver, 'replayTitle'), /No points/);
    await click(receiver, 'done');
    await click(receiver, 'sendWings');
    await decode(receiver, 'bigQR', onward);
    if (browser.browserType() === chromium) await audit(receiver);
    await click(receiver, 'copyPass');
    assert.equal(await receiver.evaluate(() => window.copiedURL), onward);
    await receiver.evaluate(() => {window.deny = true});
    await click(receiver, 'copyPass');
    assert.equal(await receiver.locator('#passLink').inputValue(), onward);
    assert.ok(await receiver.locator('#passLink').isVisible());
    await receiver.keyboard.press('Tab');
    assert.equal(await receiver.evaluate(() => document.activeElement.id), 'copyPass');
    await receiver.keyboard.press('Escape');
    assert.equal(await receiver.evaluate(() => document.activeElement.id), 'sendWings');
    assert.equal(await receiver.evaluate(() => window.attempts), 0);
    assert.deepEqual(await receiver.evaluate(() => JSON.parse(window.stored.getItem('pass-the-sky.v1'))), copy);
    await receiver.goto(origin.url + '/?invalid=1#w1=7HWC9');
    assert.match(await read(receiver, 'invitation'), /incomplete/);
    assert.equal(await receiver.evaluate(() => window.attempts), 0);
    await receiver.goto(origin.url + '/?booth=1' + new URL(decoded).hash);
    assert.equal(await read(receiver, 'brandName'), 'Booth relay');
    assert.doesNotMatch(await read(receiver, 'message'), /6 wings/);
    assert.deepEqual(faults, []);
    console.log(browser.browserType().name(), '10 rendered QR reads, offline booth, 2 branches of 620, copy and fallback, storage isolation, damaged pass and idle verified');
  } finally {await context.close()}
}

try {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {await play(browser)} finally {await browser.close()}
  }
} finally {origin.stop()}
