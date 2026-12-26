// A staffer can carry the game to an offline computer on one USB stick.
// Generate from exactly the same HTML, artwork, course and controls as the site.
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const root = new URL('../', import.meta.url);
const read = file => readFile(new URL(file, root));
const source = async file => (await read(file)).toString().replaceAll('\r\n', '\n');
const embed = async (file, type) => 'data:' + type + ';base64,' + (await read(file)).toString('base64');
const hash = text => "'sha256-" + createHash('sha256').update(text).digest('base64') + "'";
const output = new URL('test-results/booth/', root);
const {outputFiles} = await build({
  absWorkingDir: fileURLToPath(root),
  entryPoints: ['src/main.js'], write: false, format: 'iife', bundle: true,
  platform: 'browser', target: 'es2020', charset: 'utf8', minify: true
});
const js = outputFiles[0].text;
let css = await source('src/main.css');
for (const name of ['flight','deck']) {
  const path = 'public/fonts/' + name + '.woff2';
  css = css.replace('url(../' + path + ')', 'url(' + await embed(path, 'font/woff2') + ')');
}
const policy = [
  "default-src 'none'", "base-uri 'none'", "form-action 'none'",
  'img-src data:', 'font-src data:', 'style-src ' + hash(css), 'script-src ' + hash(js)
].join('; ');
const files = ['LICENSE', 'node_modules/uqr/LICENSE', 'public/fonts/Barlow-OFL.txt', 'public/fonts/Jakarta-OFL.txt'];
const legal = (await Promise.all(files.map(source))).join('\n\n');
if (legal.includes('-->') || /<\/style/i.test(css) || /<\/script/i.test(js)) throw Error('Unsafe inline asset');

const page = (await source('index.html'))
  .replace('<meta charset="utf-8">', match => match + '\n  <meta http-equiv="Content-Security-Policy" content="' + policy + '">')
  .replace(/  <link rel="preload"[^>]+>\n/, '')
  .replaceAll('./public/mark.svg', await embed('public/mark.svg', 'image/svg+xml'))
  .replace('<body ', '<body data-booth ')
  .replace('<link rel="stylesheet" href="./src/main.css">', () => '<style>' + css + '</style>')
  .replace('<script type="module" src="./src/main.js"></script>', () => '<script>' + js + '</script>');
if (/(?:src|href)="(?!data:)|url\((?!data:)/i.test(page) || !page.includes('data-booth')) {
  throw Error('Unexpected reference in the standalone file');
}
const result = page + '\n<!--\n' + legal + '\n-->\n';
await mkdir(output, {recursive:true});
await writeFile(new URL('Pass-the-Sky.html',output), result);
console.log('test-results/booth/Pass-the-Sky.html · ' + Buffer.byteLength(result) + ' bytes');
