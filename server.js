import { roomStore } from './storage.js';
import { createHmac, randomUUID } from 'node:crypto';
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
const store = roomStore(process.env.ROOM_DB || 'rooms.sqlite');
server.once('close', () => store.close());
const rooms = createRooms({
  store,
  ice() {
    const servers = process.env.STUN_URL ? [{ urls: process.env.STUN_URL }] : [];
    if (process.env.TURN_URL && process.env.TURN_SECRET) {
      const username = Math.floor(Date.now() / 1000) + 3600 + ':' + randomUUID();
      const credential = createHmac('sha1', process.env.TURN_SECRET).update(username).digest('base64');
      servers.push({ urls: process.env.TURN_URL, username, credential });
    }
    return servers;
  },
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
  console.log(`Nogorpoti  http://${address.includes(':') ? '[' + address + ']' : address}:${port}/`);
});
