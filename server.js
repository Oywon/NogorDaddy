import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { appendFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { WebSocketServer } from 'ws';
import { createRooms } from './rooms.js';
const mime = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.html': 'text/html',
  '.mp3': 'audio/mpeg',
  '.txt': 'text/plain',
};
const server = http.createServer(async (req, res) => {
  try {
    const path = req.url.split('?')[0].replace(/^\//, '') || 'index.html';
    if (!/^(assets\/)?[\w.-]+$/.test(path) || !Object.hasOwn(mime, extname(path))) throw Error();
    const data = await readFile(join('dist', path));
    res.writeHead(200, {
      'Content-Type': mime[extname(path)],
      'Cache-Control': path.startsWith('assets/') ? 'public, max-age=86400' : 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy':
        "default-src 'self'; style-src 'self' 'unsafe-inline'; media-src 'self' blob:; connect-src 'self' ws: wss:; frame-ancestors 'none'; base-uri 'none'",
    });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('Missing file');
  }
});
const wss = new WebSocketServer({
  server,
  path: '/room',
  maxPayload: 16384,
  verifyClient: ({ origin, req }) => {
    try {
      return new URL(origin).host === req.headers.host;
    } catch {
      return false;
    }
  },
});
const rooms = createRooms({
  report: (entry) => appendFileSync('reports.ndjson', JSON.stringify(entry) + '\n'),
});
wss.on('connection', (ws) => {
  const client = rooms.connect({
    send(data) {
      if (ws.readyState === 1 && ws.bufferedAmount < 1024 * 1024) ws.send(data);
    },
    close: (code) => ws.close(code),
  });
  ws.alive = true;
  ws.on('pong', () => (ws.alive = true));
  ws.on('error', () => ws.terminate());
  ws.on('message', client.message);
  ws.on('close', client.disconnect);
});
setInterval(rooms.tick, 300).unref();
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) ws.terminate();
    else {
      ws.alive = false;
      ws.ping();
    }
  }
}, 20000).unref();
export default server.listen(Number(process.env.PORT || 4173), process.env.HOST || '127.0.0.1', () => {
  const { address, port } = server.address();
  console.log(`Nogor Daddy!  http://${address.includes(':') ? '[' + address + ']' : address}:${port}/`);
});
