import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('.', import.meta.url)));
const port = Number(process.env.PORT) || 5173;
const host = process.env.HOST || (process.argv.includes('--lan') ? '0.0.0.0' : '127.0.0.1');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8'
};

function send(response, status, body, headers = {}) {
  response.writeHead(status, {
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    ...headers
  });
  response.end(body);
}

const server = createServer(async (request, response) => {
  try {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      send(response, 405, 'Method not allowed', { 'Content-Type': 'text/plain; charset=utf-8', Allow: 'GET, HEAD' });
      return;
    }

    const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
    let pathname;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch (error) {
      send(response, 400, 'Bad request', { 'Content-Type': 'text/plain; charset=utf-8' });
      return;
    }

    if (pathname.endsWith('/')) pathname += 'index.html';
    const relative = normalize(pathname).replace(/^([/\\])+/, '');
    const filePath = resolve(join(root, relative));

    if (filePath !== root && !filePath.startsWith(root + sep)) {
      send(response, 403, 'Forbidden', { 'Content-Type': 'text/plain; charset=utf-8' });
      return;
    }

    let info;
    try {
      info = await stat(filePath);
    } catch (error) {
      send(response, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' });
      return;
    }

    if (!info.isFile()) {
      send(response, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' });
      return;
    }

    const type = MIME[extname(filePath).toLowerCase()] || 'application/octet-stream';
    const headers = {
      'Content-Type': type,
      'Content-Length': info.size,
      'Cache-Control': type.startsWith('audio/') || type.startsWith('font/') || type.startsWith('image/') ? 'public, max-age=3600' : 'no-cache'
    };

    if (request.method === 'HEAD') {
      response.writeHead(200, headers);
      response.end();
      return;
    }

    const data = await readFile(filePath);
    response.writeHead(200, headers);
    response.end(data);
  } catch (error) {
    send(response, 500, 'Internal server error', { 'Content-Type': 'text/plain; charset=utf-8' });
  }
});

server.on('error', error => {
  if (error.code === 'EADDRINUSE') {
    process.stderr.write(`Port ${port} is already in use. Start the server on another port, for example: PORT=5174 npm start\n`);
  } else {
    process.stderr.write(`Could not start the server: ${error.message}\n`);
  }
  process.exit(1);
});

server.listen(port, host, () => {
  process.stdout.write(`Engine Simulator is ready at http://localhost:${port}\n`);
});
