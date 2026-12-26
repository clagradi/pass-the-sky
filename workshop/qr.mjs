import {build} from 'esbuild';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

// Resolve the browser's one bare dependency at build time. The page never
// reaches out to a QR service, even on the first flight.
export async function makeEncoder() {
  const license = await readFile(new URL('../node_modules/uqr/LICENSE', import.meta.url), 'utf8');
  const {outputFiles} = await build({
    absWorkingDir: fileURLToPath(new URL('../', import.meta.url)),
    entryPoints: ['src/qr.js'], bundle: true, write: false, format: 'esm',
    charset: 'utf8', minify: true, target: 'es2020', platform: 'browser',
    banner: {js: '/*! uqr · ' + license + ' */'}
  });
  return outputFiles[0].contents;
}
