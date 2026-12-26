// Real time for a cold, disconnected machine. Two clicks and no flight input.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';

const file = new URL('../test-results/booth/Pass-the-Sky.html', import.meta.url);
const browser = await chromium.launch();
const result = {
  checkedAt: new Date().toISOString(),
  engine: 'Chromium ' + browser.version(),
  source: createHash('sha256').update(await readFile(file)).digest('hex'),
  flights: [],
  errors: []
};
try {
  const page = await browser.newPage({offline: true, viewport: {width: 1280, height: 720}});
  page.on('pageerror', e => result.errors.push(e.message));
  page.on('console', e => { if (e.type() === 'error') result.errors.push(e.text().slice(0, 150)); });
  page.on('request', r => { if (r.url() !== file.href) result.errors.push('external request'); });
  await page.goto(file.href);
  await page.evaluate(() => document.fonts.ready);
  for (const [id, score] of [['start', 0], ['next', 180]]) {
    const start = performance.now();
    await page.locator('#' + id).click();
    await page.waitForSelector('body[data-view=landed]', {timeout: 30000});
    const seconds = +((performance.now() - start) / 1000).toFixed(2);
    const points = await page.locator('#points').innerText();
    const assists = await page.locator('#receipts i').evaluateAll(nodes =>
      nodes.flatMap((e, i) => e.classList.contains('lift') ? [i+1] : []));
    const total = await page.locator('#record').innerText();
    assert.equal(points.toLowerCase(), score + ' points');
    assert.deepEqual(assists, score ? [4,8,12] : []);
    result.flights.push({points, seconds, assists, total});
    console.log({points, seconds, assists, total});
  }
  await page.locator('#review').click();
  assert.match(await page.locator('#clipKicker').innerText(), /Ring 4/i);
  await page.locator('#showB').click();
  assert.match(await page.locator('#replayTitle').innerText(), /No points/i);
  await page.reload();
  await page.waitForSelector('body[data-view=deck]');
  assert.match(await page.locator('#badge').innerText(), /First flight/i);
  assert.deepEqual(result.errors, []);
  await writeFile(new URL('counter.json', file), JSON.stringify(result, null, 2) + '\n');
} finally {
  await browser.close();
}
