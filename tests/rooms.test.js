import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, unlinkSync } from 'node:fs';
import { createRooms } from '../rooms.js';
import { roomStore } from '../storage.js';
import { game } from '../engine.js';

function client(rooms) {
  const messages = [];
  const ws = rooms.connect({ send: (data) => messages.push(JSON.parse(data)), close: () => ws.disconnect() });
  return {
    post(type, data = {}) {
      ws.message(JSON.stringify({ type, ...data }));
      return messages.at(-1);
    },
    get state() {
      return messages.findLast((m) => m.state)?.state;
    },
    get welcome() {
      return messages.find((m) => m.welcome)?.welcome;
    },
    action(action, state = this.state) {
      const version = state.game.version;
      return this.post('action', {
        action,
        version,
        actionId: [state.matchId, version, this.welcome.uid].join('-'),
      });
    },
    disconnect: ws.disconnect,
  };
}
test('a failed write never advances the turn or publishes the next version', () => {
  let fail = false,
    snapshot;
  const store = {
    load: () => new Map(),
    save: (r) => {
      if (fail) throw Error('storage unavailable');
      snapshot = structuredClone(r.game);
    },
  };
  const r = createRooms({ store }),
    a = client(r),
    b = client(r);
  a.post('create', { name: 'A' });
  b.post('join', { name: 'B', code: a.welcome.code });
  a.post('ready');
  b.post('ready');
  fail = true;
  assert.equal(a.post('start').error, 'storage');
  assert.equal(b.state.game, null);
  fail = false;
  a.post('start');
  const current = [a, b][a.state.game.turn];
  fail = true;
  assert.equal(current.action({ op: 'roll' }).error, 'storage');
  assert.equal(a.state.game.rolls, 0);
  assert.equal(snapshot.version, 0);
  fail = false;
  current.action({ op: 'roll' });
  assert.equal(b.state.game.rolls, 1);
  assert.equal(snapshot.version, 1);
});
test('reports identify the exact message and bursts are limited', () => {
  const reports = [];
  const r = createRooms({ report: (m) => reports.push(m) }),
    a = client(r),
    b = client(r);
  a.post('create', { name: 'A' });
  b.post('join', { name: 'B', code: a.welcome.code });
  const { entry } = a.post('chat', { message: 'Hello বন্ধুরা' });
  assert.equal(b.post('report', { id: entry.id }).notice, 'reported');
  assert.equal(b.post('report', { id: entry.id }).error, 'invalid');
  assert.equal(reports.length, 1);
  assert.deepEqual(reports[0].entry, entry);
  for (let i = 0; i < 4; i++) a.post('chat', { message: 'ok' });
  assert.equal(a.post('chat', { message: 'wait' }).error, 'slow');
});
test('capacity, duplicate names, host permissions, mixed lobby, spectator restrictions', () => {
  const r = createRooms(),
    a = client(r);
  a.post('create', { name: 'রবি' });
  const { code } = a.welcome;
  assert.equal(client(r).post('join', { name: ' রবি ', code }).error, 'duplicate');
  const b = client(r);
  b.post('join', { name: 'Megh', code });
  assert.equal(b.post('settings', { config: { rounds: 1 } }).error, 'invalid');
  for (let i = 0; i < 4; i++) a.post('bot', { level: 1 + (i % 3) });
  assert.equal(client(r).post('join', { code, name: 'Extra' }).error, 'full');
  const watch = client(r);
  watch.post('join', { code, watch: true, name: 'Spectator' });
  assert.equal(watch.post('ready').error, 'invalid');
  assert.equal(a.post('start').error, 'ready');
  a.post('ready');
  b.post('ready');
  a.post('start');
  assert.equal(b.state.game.players.filter((p) => p.bot).length, 4);
  assert.ok(!('bags' in b.state.game));
  assert.ok(!JSON.stringify(b.state).includes(a.welcome.secret));
  a.disconnect();
  assert.equal(b.state.host, b.welcome.uid);
});
test('SQLite reopen, race rejection, auction, counteroffer, end and rematch isolation', (t) => {
  mkdirSync('test-output', { recursive: true });
  const file = 'test-output/' + crypto.randomUUID() + '.sqlite';
  let store = roomStore(file);
  t.after(() => {
    store.close();
    unlinkSync(file);
  });
  let r = createRooms({ store });
  const a = client(r),
    b = client(r);
  a.post('create', { name: 'A', config: { rounds: 1 } });
  const { code } = a.welcome;
  b.post('join', { name: 'B', code });
  a.post('ready');
  b.post('ready');
  a.post('start');
  const before = a.state;
  const players = [a, b],
    first = before.game.turn;
  const wrong = players[1 - first];
  assert.equal(wrong.action({ op: 'roll' }).error, 'stale');
  players[first].action({ op: 'roll', dice: [400, 400] });
  assert.equal(a.state.game.rolls, 1);
  assert.equal(players[first].action({ op: 'roll' }, before).error, 'stale');
  const previous = a.state.game;
  store.close();
  store = roomStore(file);
  r = createRooms({ store });
  const resume = (p) => {
    const next = client(r);
    next.post('resume', { code, secret: p.welcome.secret });
    return next;
  };
  const restored = players.map(resume);
  assert.deepEqual(restored[0].state.game, previous);
  assert.deepEqual(restored[1].state.game, previous);
  // Seed a legal purchase decision at a known site, then use only the room protocol.
  const snapshot = store.load().get(code);
  const g = game(
    snapshot.people.map(({ uid, name, avatar, token, color }) => ({ uid, name, avatar, token, color })),
    { rounds: 1 },
    () => 0,
  );
  g.players[0].pos = 2;
  g.phase = 'buy';
  g.rolls = 1;
  g.players[0].turns = 1;
  snapshot.game = g;
  store.save(snapshot);
  r = createRooms({ store });
  const [x, y] = players.map(resume);
  x.action({ op: 'auction' });
  assert.equal(x.action({ op: 'bid' }).error, 'stale');
  y.action({ op: 'bid' });
  assert.equal(x.state.game.lots[2].owner, 1);
  x.action({ op: 'offer', to: 1, take: 2, give: null, money: 600 });
  y.action({ op: 'counter', to: 0, give: 2, take: null, money: -650 });
  const offer = y.state;
  x.action({ op: 'accept' });
  assert.equal(y.state.game.lots[2].owner, 0);
  assert.equal(x.state.game.players[1].cash, 5600);
  assert.equal(x.action({ op: 'accept' }, offer).error, 'stale');
  x.action({ op: 'end' });
  y.action({ op: 'roll' });
  for (let i = 0; i < 10 && y.state.game.phase !== 'over'; i++) {
    const op = { buy: 'buy', card: 'draw', travel: 'stay', jam: 'wait', end: 'end' }[y.state.game.phase];
    y.action({ op });
  }
  assert.equal(y.state.game.phase, 'over');
  assert.deepEqual(y.state.game, x.state.game);
  x.post('again');
  x.post('ready');
  y.post('ready');
  x.post('start');
  assert.notEqual(x.state.matchId, before.matchId);
  const next = [x, y][x.state.game.turn];
  assert.equal(next.action({ op: 'roll' }, before).error, 'stale');
  assert.equal(next.state.game.rolls, 0);
});
