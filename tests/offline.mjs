import {chromium,devices} from 'playwright';
import {serve} from './serve.mjs';
import assert from 'node:assert/strict';
const origin = await serve(0,true);
const browser = await chromium.launch();
const context = await browser.newContext({...devices['Pixel 7']});
const page = await context.newPage();
const exceptions = [];
page.on('pageerror', e => exceptions.push(e.stack));
try {
  await page.goto(origin.url);
  await page.waitForFunction(()=>navigator.serviceWorker.controller!==null, null, {timeout:8000});
  await context.setOffline(true);
  await page.reload();
  await page.evaluate(()=>document.fonts.ready);
  await page.locator('#message').tap();
  await page.locator('#showB').tap();
  await page.locator('#done').tap();
  await page.locator('#start').tap();
  await page.touchscreen.tap(155,350);
  await page.waitForFunction(()=>document.querySelector('#clock').textContent==='23s',null,{timeout:3500});
  assert.equal(await page.locator('body').getAttribute('data-view'),'play');
  await page.locator('#pause').tap();
  assert.ok(await page.locator('#brief').isVisible());
  assert.deepEqual(exceptions,[]);
  console.log('Offline mobile reload, example clip, touch takeoff, pause verified.');
} finally {
  await browser.close();
  origin.stop();
}
