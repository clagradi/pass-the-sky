import {makeEncoder} from '../workshop/qr.mjs';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname} from 'node:path';
import {createHash} from 'node:crypto';

const files = ['index.html', 'public/mark.svg', 'public/fonts/Barlow-OFL.txt', 'public/fonts/Jakarta-OFL.txt', 'public/fonts/deck.woff2', 'public/fonts/flight.woff2', 'src/art.js', 'src/course.js', 'src/flight.js', 'src/scene.js', 'src/clip.js', 'src/qr.js', 'src/boarding.js', 'src/ticket.js', 'src/main.css', 'src/main.js', 'LICENSE'];
const hash = createHash('sha256');
let bytes = 0;
for (const file of files) {
  let data = file === 'src/qr.js' ? Buffer.from(await makeEncoder()) : await readFile(file);
  if (file === 'index.html') data = Buffer.from(data.toString().replace('<body ', '<body data-offline '));
  hash.update(file);
  hash.update(data);
  bytes += data.length;
  await mkdir('dist/' + dirname(file), {recursive: true});
  await writeFile('dist/' + file, data);
}
const template = await readFile('workshop/worker.js', 'utf8');
const id = hash.update(template).digest('hex').slice(0, 14);
const sw = template.replace("'BUILD_VERSION'", JSON.stringify(id)).replace("['BUILD_PATHS']", JSON.stringify(files.map(f => './' + f)));
await writeFile('dist/sw.js', sw);
await writeFile('dist/.nojekyll', '');
console.log('Airfield ' + id + ' · ' + (bytes + Buffer.byteLength(sw)) + ' bytes including both font licenses.');
