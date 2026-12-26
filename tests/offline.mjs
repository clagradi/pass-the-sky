import {chromium,devices} from 'playwright';
import {serve} from './serve.mjs';
import {paperPilot} from '../workshop/paper.mjs';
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
  // A brand new tab, with no network, following a previously unseen ticket.
  const ticket = await context.newPage();
  ticket.on('pageerror', e => exceptions.push(e.stack));
  const {url} = await paperPilot();
  const response = await ticket.goto(origin.url + '/' + new URL(url).hash);
  assert.ok(response.fromServiceWorker());
  assert.equal(await ticket.locator('#brandName').textContent(), 'Guest relay');
  assert.match(await ticket.locator('#invitation').textContent(), /6 striped wings/);
  assert.equal(await page.locator('#brandName').textContent(), 'Relay arcade');
  await ticket.close();
  assert.deepEqual(exceptions,[]);
  console.log('Offline mobile reload, example clip, touch takeoff, pause and new practice ticket verified.');
} finally {
  await browser.close();
  origin.stop();
}
