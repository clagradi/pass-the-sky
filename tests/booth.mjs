import {chromium, webkit} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {serve} from './serve.mjs';
import {preciseClock, advancePage, pilot} from './timing.mjs';
import {preview} from '../src/course.js';

const file = new URL('../test-results/booth/Pass-the-Sky.html', import.meta.url);
const body = await readFile(file, 'utf8');
for (const tag of ['Barlow Project Authors', 'Plus Jakarta Sans Project Authors', 'MIT License', 'data-booth']) {
  assert.ok(body.includes(tag), tag);
}
const web = await serve();
const tests = [[320, 540], [390, 844], [768, 1024], [667, 375], [1280, 720]];

async function check(browser, mode) {
  const packed = mode === 'file';
  const booth = mode !== 'normal';
  const context = await browser.newContext({offline: packed, reducedMotion: 'reduce'});
  const faults = [], page = await context.newPage();
  page.setDefaultTimeout(4000);
  page.on('pageerror', e => faults.push(e.message));
  page.on('console', e => { if (e.type() === 'error') faults.push(e.text().slice(0, 200)); });
  page.on('request', r => {
    if (r.method() !== 'GET' || (packed ? r.url() !== file.href : !r.url().startsWith(web.url))) faults.push(r.url().slice(0, 180));
  });
  const click = id => page.locator('#' + id).click({force: true});
  const text = id => page.locator('#' + id).textContent();
  const view = () => page.locator('body').getAttribute('data-view');
  const idle = seconds => page.clock.fastForward(seconds * 1000);
  async function ready() {
    assert.equal(await view(), 'deck');
    assert.equal(await page.locator('.sheet:visible, [inert]').count(), 0);
    assert.equal(await page.evaluate(() => document.activeElement.tagName), 'BODY');
  }
  try {
    await page.clock.install({time: new Date('2026-01-01T10:00:00Z')});
    await page.clock.pauseAt(new Date('2026-01-01T10:00:30Z'));
    await preciseClock(page);
    if (booth) {
      // A booth must never depend on or overwrite an earlier player's normal station.
      await page.addInitScript(() => {
        window.storageAttempts = 0;
        Object.defineProperty(window, 'localStorage', {get() {
          window.storageAttempts++;
          throw new Error('Station storage disabled');
        }});
      });
    }
    await page.goto(packed ? file.href : web.url + (booth ? '?booth=1' : ''));
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await text('brandName'), booth ? 'Booth relay' : 'Relay arcade');
    assert.equal(await page.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').length), 2);
    assert.deepEqual(faults, []);
    await click('message');
    for (const [width, height] of tests) {
      await page.setViewportSize({width, height});
      await advancePage(page, 18);
      const measured = await page.locator('#replay').evaluate(e => {
        const panel = e.firstElementChild.getBoundingClientRect();
        const actions = e.querySelector('.startrow').getBoundingClientRect();
        const copy = e.querySelector('p').getBoundingClientRect();
        return [e.scrollWidth <= e.clientWidth, panel.bottom >= actions.bottom,
          panel.left <= actions.left && actions.right <= panel.right + .5, actions.top >= copy.bottom - .5];
      });
      assert.deepEqual(measured, [true, true, true, true], 'Layout ' + width + ' ' + JSON.stringify(measured));
    }
    if (booth) {
      await idle(32);
      await page.keyboard.press('Shift');
      await idle(14);
      assert.ok(await page.locator('#replay').isVisible());
      await idle(32);
      await ready();
    } else {
      await idle(80);
      assert.ok(await page.locator('#replay').isVisible());
      await click('done');
    }

    await click('start');
    await pilot(page, preview[0], 0, 2882);
    assert.equal(await text('points'), '600 points');
    await click('help');
    await idle(47);
    if (!booth) {
      assert.ok(await page.locator('#brief').isVisible());
      await click('back');
      assert.equal(await view(), 'landed');
      await idle(46);
    }
    await ready();
    assert.match(await text('badge'), /Pilot 2/);

    // Timeouts while paused cannot consume the previous pilot's gift.
    await page.keyboard.press('Space');
    await advancePage(page, 500);
    await page.keyboard.press('Escape');
    await idle(47);
    if (booth) {
      await ready();
      assert.match(await text('badge'), /Pilot 2/);
    } else {
      assert.ok(await page.locator('#brief').isVisible());
      await page.reload();
    }
    await click('start');
    await pilot(page, preview[1], 0, 2882);
    assert.equal(await text('points'), '620 points');
    assert.match(await text('impact'), /500 solo \+ 120/);
    await click('review');
    await idle(12);
    await click('showB');
    await idle(38);
    assert.ok(await page.locator('#replay').isVisible());
    assert.match(await text('replayTitle'), /No points/);
    if (!booth) {
      await click('done');
      await idle(44);
      assert.equal(await view(), 'landed');
    }
    await idle(8);
    await ready();
    assert.match(await text('badge'), /Pilot 3 · 2 assists/);
    assert.match(await text('message'), /5 wings/);
    if (booth) assert.equal(await page.evaluate(() => window.storageAttempts), 0);
    await page.reload();
    assert.match(await text('badge'), booth ? /First flight/ : /Pilot 3/);
    assert.deepEqual(faults, []);
    console.log(browser.browserType().name(), mode, '5 sizes, idle recovery, 600 → 620, reset and storage verified');
  } finally {
    await context.close();
  }
}

try {
  for (const type of [chromium, webkit]) {
    const browser = await type.launch();
    try {
      for (const mode of ['normal', 'booth', 'file']) await check(browser, mode);
    } finally {
      await browser.close();
    }
  }
} finally {
  web.stop();
}
