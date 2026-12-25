import {chromium} from 'playwright';
import {serve} from './serve.mjs';
import {mkdir} from 'node:fs/promises';

const local = await serve();
const b = await chromium.launch();
const out = process.env.SKY_OUT || 'test-results';
await mkdir(out, {recursive: true});
try {
  for (const [width, height] of [[1440, 860], [390, 844], [844, 390], [1280, 720]]) {
    const p = await b.newPage({viewport: {width, height}});
    p.on('pageerror', e => console.error(e));
    p.on('console', e => e.type() === 'error' && console.error(e.text()));
    await p.goto(local.url);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(280);
    const snap = state => p.screenshot({path: out + '/' + width + '-' + state + '.png'});
    await snap('deck');
    await p.locator('#start').click();
    await p.mouse.down();
    await p.waitForTimeout(730);
    await p.mouse.up();
    await snap('sky');
    await p.close();
  }
} finally {
  await b.close();
  local.stop();
}
