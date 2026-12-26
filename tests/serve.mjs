import {makeEncoder} from '../workshop/qr.mjs';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';
import {pathToFileURL} from 'node:url';

const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain'
};

export async function serve(port = 0, production = false) {
  const encoder = production ? null : await makeEncoder();
  const app = createServer(async (req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    const p = u.pathname === '/' ? '/index.html' : u.pathname;
    if (!/^\/(LICENSE|index\.html|sw\.js|(public|src)\/[a-zA-Z0-9._/-]+)$/.test(p) || p.includes('..')) {
      res.writeHead(404).end();
      return;
    }
    try {
      const file = encoder && p === '/src/qr.js' ? encoder : await readFile(new URL((production ? '../dist' : '..') + p, import.meta.url));
      res.writeHead(200, {
        'Content-Type': types[extname(p)] || 'application/octet-stream',
        'Cache-Control': 'no-store'
      });
      res.end(file);
    } catch {
      res.writeHead(404).end();
    }
  });
  return new Promise((resolve, reject) => {
    app.on('error', reject);
    app.listen(port, '127.0.0.1', () => resolve({
      url: 'http://127.0.0.1:' + app.address().port,
      stop: () => app.close()
    }));
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  console.log((await serve(Number(process.env.PORT) || 4439)).url);
}
