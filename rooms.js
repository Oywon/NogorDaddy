import { act, actor, bot, game, settings, timeout, validInt } from './engine.js';

export function roomCode() {
  return crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8, '0').toUpperCase();
}

const check = (test, error = 'invalid') => {
  if (!test) throw Error(error);
};
const random = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
const send = (ws, msg) => ws?.send(JSON.stringify(msg));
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
  bot: m.bot || 0,
  online: !!m.ws || !!m.bot,
  voice: !!m.voice,
});
const clean = (v, n) =>
  typeof v === 'string'
    ? v
        .replace(/[<>|\u0000-\u001f\u202a-\u202e]/g, '')
        .trim()
        .slice(0, n)
    : '';
function persist(r) {
  try {
    r.store?.save(r);
    return true;
  } catch {
    broadcast(r, { error: 'storage' });
    return false;
  }
}
function update(r) {
  if (!persist(r)) return false;
  publish(r);
  return true;
}
function publish(r) {
  const state = {
    code: r.code,
    name: r.name,
    host: r.host,
    matchId: r.matchId,
    people: r.people.map(profile),
    config: r.config,
    game: r.game ? { ...r.game, bags: undefined } : null,
    deadline: r.deadline,
    now: Date.now(),
  };
  broadcast(r, { state });
}
function log(r, m, event, message) {
  const entry = { event, from: m.uid, name: m.name, message, id: crypto.randomUUID() };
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
  check(
    !r.people.some((q) => q !== m && q.name.normalize().toLowerCase() === name.normalize().toLowerCase()),
    'duplicate',
  );
  Object.assign(m, { name, color: x.color, avatar: x.avatar, token: x.token, ready: false });
}
function action(r, x, id = actor(r.game)) {
  // Stage the next version separately. Failed writes must leave the last
  // acknowledged turn intact, even when the timeout worker is the actor.
  const g = r.store ? structuredClone(r.game) : r.game,
    who = actor(g),
    phase = g.phase;
  act(g, id, x, random);
  const next = { ...r, game: g, botTime: Date.now() + 900 };
  if (who !== actor(g) || phase !== g.phase || x.op === 'end' || x.op === 'cancel')
    next.deadline = Date.now() + g.config.timer * 1000;
  if (update(next)) Object.assign(r, next);
  else r.retryAfter = Date.now() + 3000;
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
/** Each Pages host runs one private room. The Node service manages multiple rooms.
 * @param {{peerCode?: string, report?: (entry: object) => void,
 * store?: {load:()=>Map<string,any>,save:(room:object)=>void,remove:(code:string)=>void},
 * ice?: ()=>object[]}} options
 */
export function createRooms({ peerCode, report, store, ice } = {}) {
  const rooms = store?.load() ?? new Map();
  for (const r of rooms.values()) r.store = store;
  function connect(ws, local = false) {
    let r,
      m,
      last = 0,
      count = 0,
      chat = [],
      lastType = 0;
    function message(data) {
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
          if (peerCode) {
            check(local ? type === 'create' : type !== 'create' && x.code === peerCode && !x.watch);
          }
          if (type === 'create') {
            check(peerCode ? !rooms.size : rooms.size < 500, 'full');
            let code;
            do {
              code = peerCode || roomCode();
            } while (rooms.has(code));
            r = {
              store,
              code,
              name: clean(x.roomName, 32) || 'Nogorpoti',
              people: [],
              chat: [],
              config: settings(x.config),
              created: now,
            };
            check(clean(x.name, 20), 'name');
          } else r = rooms.get(x.code);
          check(r, 'missing');
          if (type === 'resume') {
            const found = r.people.find((p) => p.secret && p.secret === x.secret);
            check(found, 'missing');
            found.ws?.close();
            m = found;
          } else {
            check(r.people.length < (peerCode ? 2 : 18), 'full');
            const member = {
              uid: crypto.randomUUID(),
              secret: crypto.randomUUID(),
              watch: !!x.watch && type !== 'create',
            };
            check(member.watch || (!r.game && seated(r).length < 6), 'full');
            const pick = (key, n) =>
              Array.from({ length: n }, (_, i) => i).find((i) => !seated(r).some((a) => a[key] === i));
            choose(r, member, {
              ...x,
              token:
                validInt(x.preferredToken, 0, 11) && !seated(r).some((a) => a.token === x.preferredToken)
                  ? x.preferredToken
                  : (pick('token', 12) ?? 0),
              color: pick('color', 6) ?? 0,
              avatar: x.avatar ?? 0,
            });
            if (type === 'create') rooms.set(r.code, r);
            m = member;
            r.people.push(m);
          }
          if (!m.watch) {
            if (r.paused && r.game) r.deadline = now + r.config.timer * 1000;
            r.paused = false;
          }
          m.ws = ws;
          m.offline = null;
          m.voice = false;
          migrate(r);
          if (!persist(r)) {
            m.ws = null;
            if (type !== 'resume') r.people = r.people.filter((a) => a !== m);
            if (type === 'create') rooms.delete(r.code);
            migrate(r);
            m = null;
            return;
          }
          send(ws, { welcome: { uid: m.uid, secret: m.secret, code: r.code, chat: r.chat } });
          log(r, m, 'joined');
          publish(r);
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
          check(report);
          report({ code: r.code, entry, reporter: m.uid, now });
          m.reported = [...(m.reported || []).slice(-79), x.id];
          send(ws, { notice: 'reported' });
          return;
        }
        check(!m.watch);
        if (type === 'voice') {
          m.voice = x.on === true;
          if (m.voice && ice) send(ws, { ice: ice() });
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
          const id = seated(r).indexOf(m);
          check(
            r.game &&
              now < r.deadline &&
              r.game.version === x.version &&
              x.actionId === r.matchId + '-' + x.version + '-' + m.uid &&
              (actor(r.game) === id || (x.action?.op === 'cancel' && r.game.trade?.from === id)),
            'stale',
          );
          check(typeof x.action?.op === 'string');
          action(r, x.action, id);
          return;
        }
        if (type === 'again') {
          check(r.host === m.uid && r.game?.phase === 'over');
          const people = r.people.filter((a) => a.ws || a.bot);
          const next = {
            ...r,
            game: null,
            matchId: null,
            deadline: null,
            people: people.map((p) => ({ ...p, ready: !!p.bot })),
          };
          if (!persist(next)) return;
          // Keep member objects referenced by connected sockets.
          for (const p of people) p.ready = !!p.bot;
          Object.assign(r, next, { people });
          publish(r);
          return;
        } else {
          check(!r.game);
          if (type === 'profile') choose(r, m, x);
          else if (type === 'ready') m.ready = !m.ready;
          else {
            check(r.host === m.uid);
            if (type === 'bot') {
              check(
                !peerCode && validInt(x.level, 1, 3) && seated(r).length < 6 && r.people.length < 18,
                'full',
              );
              const free = (key, n) =>
                Array.from({ length: n }, (_, i) => i).find((i) => !seated(r).some((a) => a[key] === i));
              const color = free('color', 6);
              let num = 1;
              while (r.people.some((a) => a.name.toLowerCase() === 'bot ' + num)) num++;
              r.people.push({
                uid: crypto.randomUUID(),
                name: 'Bot ' + num,
                bot: x.level,
                color,
                token: free('token', 12),
                avatar: color,
                ready: true,
              });
              seated(r).forEach((a) => (a.ready = !!a.bot));
            } else if (type === 'settings') {
              r.config = settings(x.config);
              seated(r).forEach((a) => (a.ready = !!a.bot));
            } else if (type === 'kick') {
              const target = r.people.find((a) => a.uid === x.uid && a !== m);
              check(target);
              const peer = target.ws;
              leave(r, target, true);
              peer?.close(4001);
              return;
            } else {
              check(
                type === 'start' &&
                  seated(r).length >= 2 &&
                  seated(r).every((a) => (a.ws || a.bot) && a.ready),
                'ready',
              );
              const next = {
                ...r,
                matchId: crypto.randomUUID(),
                game: game(seated(r).map(profile), r.config, random),
                botTime: now + 900,
                deadline: now + r.config.timer * 1000,
              };
              if (update(next)) Object.assign(r, next);
              return;
            }
          }
        }
        update(r);
      } catch (err) {
        send(ws, {
          error: ['duplicate', 'taken', 'slow', 'missing', 'full', 'stale', 'ready', 'name'].includes(
            err.message,
          )
            ? err.message
            : 'invalid',
        });
      }
    }
    function disconnect() {
      if (m?.ws === ws) leave(r, m, false);
    }
    return { message, disconnect };
  }
  function tick() {
    const now = Date.now();
    for (const [code, r] of rooms) {
      if (
        !r.people.some((m) => m.ws) &&
        now - Math.max(r.created, ...r.people.map((m) => m.offline || 0)) > 1800000
      ) {
        try {
          store?.remove(code);
        } catch {
          continue;
        }
        rooms.delete(code);
        continue;
      }
      const expired = r.people.filter(
        (m) => !m.ws && !m.bot && (!r.game || m.watch) && now - m.offline > 90000,
      );
      if (expired.length) {
        r.people = r.people.filter((m) => !expired.includes(m));
        update(r);
      }
      if (!r.game || r.game.phase === 'over' || r.paused || r.retryAfter > now) continue;
      if (r.game.players[actor(r.game)].bot && now >= (r.botTime || 0)) action(r, bot(r.game));
      else if (now >= r.deadline) action(r, timeout(r.game));
    }
  }
  return { connect, tick };
}
