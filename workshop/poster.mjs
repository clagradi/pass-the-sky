// Render the counter sign with the same paint functions as the actual game.
import {paperPilot} from './paper.mjs';
import {mkdir, writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {serve} from '../tests/serve.mjs';

const out = new URL('../test-results/booth/art/', import.meta.url);
await mkdir(out, {recursive: true});
const {url} = await paperPilot();
await writeFile(new URL('../starter-url.txt', out), url + '\n');
const local = await serve();
const browser = await chromium.launch();
try {
  const page = await browser.newPage({viewport: {width: 1280, height: 660}, deviceScaleFactor: 2, reducedMotion: 'reduce'});
  await page.goto(local.url);
  const pictures = await page.evaluate(async () => {
    const {scene, ring} = await import('./src/scene.js');
    const {plane} = await import('./src/art.js');
    const take = el => el.toDataURL('image/png').split(',')[1];
    const hero = document.createElement('canvas');
    hero.style.width = '1280px';
    hero.style.height = '660px';
    document.body.append(hero);
    scene(hero)(0, null);
    if (hero.width !== 2560 || hero.height !== 1320) throw Error('Print resolution');
    const c = hero.getContext('2d');
    c.resetTransform();
    const shade = c.createLinearGradient(0, 0, hero.width, 0);
    shade.addColorStop(0, 'rgba(1,38,66,.95)');
    shade.addColorStop(.31, 'rgba(3,44,74,.68)');
    shade.addColorStop(.63, 'rgba(3,44,74,0)');
    c.fillStyle = shade;
    c.fillRect(0, 0, hero.width, hero.height);
    const pictures = {hero: take(hero)};
    for (const [label, level, gift] of [['hit',117,0], ['miss',44,0], ['assist',44,-1]]) {
      const strip = document.createElement('canvas');
      strip.width = 1200;
      strip.height = 800;
      const d = strip.getContext('2d');
      d.scale(4,4);
      d.fillStyle = '#dbf4fd';
      d.fillRect(0,0,300,200);
      d.lineWidth = 2.8;
      d.strokeStyle = '#308294';
      d.setLineDash([6,6]);
      d.beginPath();
      d.moveTo(163, level);
      d.lineTo(298, level);
      d.stroke();
      d.setLineDash([]);
      ring(d,231,117,470,gift,false,false);
      plane(d,164,level,.393,0,.013);
      ring(d,231,117,470,gift,true,false);
      pictures[label]=take(strip);
    }
    return pictures;
  });
  for (const [id, data] of Object.entries(pictures)) {
    await writeFile(new URL(id + '.png', out), Buffer.from(data, 'base64'));
  }
} finally {
  await browser.close();
  local.stop();
}
