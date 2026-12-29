import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { appendFileSync } from 'node:fs';
import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import { extname, join } from 'node:path';
import { WebSocketServer } from 'ws';
import { act, actor, game, settings, timeout, validInt } from './engine.js';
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
const rooms = new Map();
const check = (test, error = 'invalid') => {
  if (!test) throw Error(error);
};
const send = (ws, msg) => {
  if (ws?.readyState === 1 && ws.bufferedAmount < 1024 * 1024) ws.send(JSON.stringify(msg));
};
const broadcast = (r, msg) => r.people.forEach((m) => send(m.ws, msg));
const seated = (r) => r.people.filter((m) => !m.watch);
const profile = (m) => ({
  uid: m.uid,
  name: m.name,
  token: m.token,
  color: m.color,
  avatar: m.avatar,
  ready: m.ready,
  watch: m.watch,
  online: !!m.ws,
  voice: !!m.voice,
});
const clean = (v, n) =>
  typeof v === 'string'
    ? v
        .replace(/[<>|\u0000-\u001f\u202a-\u202e]/g, '')
        .trim()
        .slice(0, n)
    : '';
function update(r) {
  const state = {
    code: r.code,
    host: r.host,
    people: r.people.map(profile),
    config: r.config,
    game: r.game ? { ...r.game, bags: undefined } : null,
    deadline: r.deadline,
    now: Date.now(),
  };
  broadcast(r, { state });
}
function log(r, m, event, message) {
  const entry = { event, from: m.uid, name: m.name, message, id: randomUUID() };
  r.chat.push(entry);
  if (r.chat.length > 80) r.chat.shift();
  broadcast(r, { entry });
}
function migrate(r) {
  const live = seated(r).filter((m) => m.ws);
  if (!live.some((m) => m.uid === r.host)) r.host = live[0]?.uid;
}
function choose(r, m, x) {
  for (const [key, max] of [
    ['token', 11],
    ['color', 5],
    ['avatar', 5],
  ]) {
    check(validInt(x[key], 0, max));
    check(m.watch || key === 'avatar' || !seated(r).some((a) => a !== m && a[key] === x[key]), 'taken');
  }
  const name = clean(x.name, 20);
  check(name, 'name');
  Object.assign(m, { name, color: x.color, avatar: x.avatar, token: x.token, ready: false });
}
function action(r, x) {
  const g = r.game,
    who = actor(g),
    phase = g.phase;
  act(g, who, x, () => randomInt(2 ** 24) / 2 ** 24);
  if (who !== actor(g) || phase !== g.phase || x.op === 'end')
    r.deadline = Date.now() + g.config.timer * 1000;
  update(r);
}
function leave(r, m, permanent) {
  m.ws = null;
  m.voice = false;
  m.offline = Date.now();
  if (permanent) {
    m.secret = null;
    if (!r.game || m.watch) r.people = r.people.filter((a) => a !== m);
  }
  log(r, m, 'left');
  migrate(r);
  update(r);
}
wss.on('connection', (ws) => {
  let r,
    m,
    last = 0,
    count = 0,
    chat = [],
    lastType = 0;
  ws.alive = true;
  ws.on('pong', () => (ws.alive = true));
  ws.on('error', () => ws.terminate());
  ws.on('message', (data) => {
    try {
      const now = Date.now();
      if (now - last > 1000) {
        last = now;
        count = 0;
      }
      check(++count < 50, 'slow');
      const x = JSON.parse(data),
        type = x.type;
      if (!m) {
        check(['create', 'join', 'resume'].includes(type));
        if (type === 'create') {
          check(rooms.size < 500, 'full');
          let code;
          do {
            code = randomBytes(4).toString('hex').toUpperCase();
          } while (rooms.has(code));
          r = { code, people: [], chat: [], config: settings(x.config), created: now };
          rooms.set(code, r);
        } else r = rooms.get(x.code);
        check(r, 'missing');
        if (type === 'resume') {
          const found = r.people.find((p) => p.secret && p.secret === x.secret);
          check(found, 'missing');
          found.ws?.close();
          m = found;
        } else {
          check(r.people.length < 18, 'full');
          const member = { uid: randomUUID(), secret: randomUUID(), watch: !!x.watch && type !== 'create' };
          check(member.watch || (!r.game && seated(r).length < 6), 'full');
          const pick = (key, n) =>
            Array.from({ length: n }, (_, i) => i).find((i) => !seated(r).some((a) => a[key] === i));
          choose(r, member, {
            ...x,
            token: pick('token', 12) ?? 0,
            color: pick('color', 6) ?? 0,
            avatar: x.avatar ?? 0,
          });
          m = member;
          r.people.push(m);
        }
        m.ws = ws;
        m.offline = null;
        m.voice = false;
        migrate(r);
        send(ws, { welcome: { uid: m.uid, secret: m.secret, code: r.code, chat: r.chat } });
        log(r, m, 'joined');
        update(r);
        return;
      }
      check(m.ws === ws);
      if (type === 'leave') {
        leave(r, m, true);
        ws.close();
        return;
      }
      if (type === 'chat') {
        const msg = clean(x.message, 240);
        check(msg);
        chat = chat.filter((t) => now - t < 5000);
        check(chat.length < 5, 'slow');
        chat.push(now);
        log(r, m, 'chat', msg);
        return;
      }
      if (type === 'typing') {
        if (now - lastType > 750) {
          broadcast(r, { typing: m.uid });
          lastType = now;
        }
        return;
      }
      if (type === 'report') {
        const entry = r.chat.find((a) => a.id === x.id && a.event === 'chat');
        check(entry && !m.reported?.includes(x.id));
        appendFileSync(
          'reports.ndjson',
          JSON.stringify({ code: r.code, entry, reporter: m.uid, now }) + '\n',
        );
        m.reported = [...(m.reported || []).slice(-79), x.id];
        send(ws, { notice: 'reported' });
        return;
      }
      check(!m.watch);
      if (type === 'voice') {
        m.voice = x.on === true;
        update(r);
        return;
      }
      if (type === 'signal') {
        const to = r.people.find((p) => p.uid === x.to);
        if (!m.voice || !to?.voice) return;
        send(to.ws, { signal: x.signal, from: m.uid });
        return;
      }
      if (type === 'action') {
        check(
          r.game && now < r.deadline && r.game.version === x.version && seated(r)[actor(r.game)] === m,
          'stale',
        );
        action(r, x.action);
        return;
      }
      if (type === 'again') {
        check(r.host === m.uid && r.game?.phase === 'over');
        r.game = null;
        r.people = r.people.filter((a) => a.ws);
        seated(r).forEach((p) => (p.ready = false));
      } else {
        check(!r.game);
        if (type === 'profile') choose(r, m, x);
        else if (type === 'ready') m.ready = !m.ready;
        else {
          check(r.host === m.uid);
          if (type === 'settings') {
            r.config = settings(x.config);
            seated(r).forEach((a) => (a.ready = false));
          } else if (type === 'kick') {
            const target = r.people.find((a) => a.uid === x.uid && a !== m);
            check(target);
            const peer = target.ws;
            leave(r, target, true);
            peer?.close(4001);
            return;
          } else {
            check(
              type === 'start' && seated(r).length >= 2 && seated(r).every((a) => a.ws && a.ready),
              'ready',
            );
            r.game = game(seated(r).map(profile), r.config);
            r.deadline = now + r.config.timer * 1000;
          }
        }
      }
      update(r);
    } catch (err) {
      send(ws, {
        error: ['taken', 'slow', 'missing', 'full', 'stale', 'ready', 'name'].includes(err.message)
          ? err.message
          : 'invalid',
      });
    }
  });
  ws.on('close', () => {
    if (m?.ws === ws) leave(r, m, false);
  });
});
setInterval(() => {
  const now = Date.now();
  for (const [code, r] of rooms) {
    if (
      !r.people.some((m) => m.ws) &&
      now - Math.max(r.created, ...r.people.map((m) => m.offline || 0)) > 1800000
    ) {
      rooms.delete(code);
      continue;
    }
    const expired = r.people.filter((m) => !m.ws && (!r.game || m.watch) && now - m.offline > 90000);
    if (expired.length) {
      r.people = r.people.filter((m) => !expired.includes(m));
      update(r);
    }
    if (r.game && r.game.phase !== 'over' && now >= r.deadline) action(r, timeout(r.game));
  }
}, 300).unref();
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
