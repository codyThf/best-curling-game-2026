import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const GAME_ROOT = resolve(fileURLToPath(new URL('./game', import.meta.url)));

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.txt': 'text/plain; charset=utf-8',
};

function parsePort(argv: string[]): number {
  const flagIdx = argv.indexOf('--port');
  if (flagIdx === -1) return 8080;
  const candidate = Number(argv[flagIdx + 1]);
  return Number.isInteger(candidate) && candidate > 0 && candidate < 65536 ? candidate : 8080;
}

const port = parsePort(process.argv.slice(2));

createServer((req, res) => {
  const parsedUrl = new URL(req.url ?? '/', 'http://127.0.0.1');
  let cleanPath: string;
  try {
    cleanPath = decodeURIComponent(parsedUrl.pathname);
  } catch {
    res.writeHead(400).end('Bad request');
    return;
  }
  if (cleanPath.endsWith('/')) cleanPath += 'index.html';
  const resolvedPath = resolve(join(GAME_ROOT, normalize(cleanPath)));
  if (resolvedPath !== GAME_ROOT && !resolvedPath.startsWith(GAME_ROOT + sep)) {
    res.writeHead(403).end('Forbidden');
    return;
  }
  let size: number;
  try {
    const info = statSync(resolvedPath);
    if (!info.isFile()) {
      res.writeHead(404).end('Not found');
      return;
    }
    size = info.size;
  } catch {
    res.writeHead(404).end('Not found');
    return;
  }
  const mime = MIME_TYPES[extname(resolvedPath).toLowerCase()] ?? 'application/octet-stream';
  res.writeHead(200, {
    'content-type': mime,
    'content-length': size,
    'cache-control': 'no-store',
  });
  createReadStream(resolvedPath).pipe(res);
}).listen(port, '127.0.0.1', () => {
  console.log(`Granite & Ice served at http://127.0.0.1:${port}`);
});
