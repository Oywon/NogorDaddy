import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  game,
  actor,
  act,
  timeout,
  worth,
  settings,
  rent,
  canBankrupt,
  maintenance,
  landingChance,
  value,
} from '../engine.js';
import { board, plots, foodArt } from '../data.js';
import { restoreLocal, validateGame, schema } from '../saves.js';
import { existsSync } from 'node:fs';
const create = (config = {}, n = 2, r = 0) =>
  game(
    Array.from({ length: n }, (_, id) => ({ color: id, token: id, avatar: id, name: 'P' + id, bot: 0 })),
    config,
    () => r,
  );
const doOp = (g, op, more = {}) => act(g, actor(g), { op, ...more }, () => 0);
test('round limit waits for the last turn, then counts property, improvements and mortgage principal', () => {
  const g = create({ rounds: 1, auctions: false });
  doOp(g, 'roll');
  doOp(g, 'buy');
  doOp(g, 'upgrade', { tile: 2 });
  doOp(g, 'mortgage', { tile: 2 });
  doOp(g, 'end');
  assert.equal(g.phase, 'roll');
  assert.equal(g.turn, 1);
  assert.equal(worth(g, 0), g.config.money);
  // The second player pays the bank for traffic after landing at the jam.
  g.players[1].pos = 18;
  doOp(g, 'roll');
  doOp(g, 'pay');
  assert.ok(g.players[1].cash > g.players[0].cash);
  assert.equal(g.phase, 'end');
  doOp(g, 'end');
  assert.equal(g.phase, 'over');
  assert.equal(g.round, 1);
  assert.deepEqual(g.winners, [0]);
  assert.throws(() => doOp(g, 'roll'));
});
test('unlimited play continues after a full round and invalid limits are rejected', () => {
  const g = create({ rounds: 0, auctions: false });
  for (let i = 0; i < 2; i++) {
    doOp(g, 'roll');
    doOp(g, 'auction');
    doOp(g, 'end');
  }
  assert.equal(g.phase, 'roll');
  assert.equal(g.round, 2);
  for (const rounds of [-1, 201, 1.5, '5']) assert.throws(() => settings({ rounds }));
});
test('landing probabilities match all 36 dice pairs at every position', () => {
  for (const t of board) {
    const counts = Array(40).fill(0);
    for (let i = 1; i <= 6; i++) for (let j = 1; j <= 6; j++) counts[(t.id + i + j) % 40]++;
    counts.forEach((v, k) => assert.equal(landingChance(t.id, k), v / 36));
  }
});
test('trade price already includes the building and later upgrades add to basis', () => {
  const g = create();
  g.lots[2].owner = 1;
  g.lots[2].level = 1;
  doOp(g, 'offer', { to: 1, give: null, take: 2, money: 670 });
  doOp(g, 'accept');
  const a = g.lots[2],
    t = board[2];
  assert.equal(a.acquired, 670);
  assert.equal(a.basis + value(g, t) - t.price, 670);
  doOp(g, 'upgrade', { tile: 2 });
  assert.equal(a.basis + value(g, t) - t.price, 670 + t.costs[1]);
  doOp(g, 'sell', { tile: 2 });
  assert.equal(a.basis, undefined);
});
function bill() {
  const g = create();
  g.lots[2].owner = 1;
  g.lots[4].owner = 0;
  g.players[0].cash = 0;
  doOp(g, 'roll');
  assert.equal(g.phase, 'debt');
  return g;
}
test('validated board, prices, groups, referenced local artwork', () => {
  assert.equal(new Set(plots.map((p) => p.art)).size, 24);
  for (let side = 0; side < 4; side++)
    assert.equal(plots.filter((p) => Math.floor(p.id / 10) === side).length, 6);
  for (const t of plots) {
    assert.ok(t.district && t.region && t.source.startsWith('https://'));
    assert.ok(t.mortgage < t.price && t.base > 0 && t.costs.length === 5 && t.rents.length === 6);
    assert.ok(t.rents.every((v, i) => Number.isSafeInteger(v) && (!i || v > t.rents[i - 1])));
  }
  for (const key of [
    ...board.map((t) => t.art),
    ...Array.from({ length: 12 }, (_, i) => 'p' + i),
    ...Array.from({ length: 18 }, (_, i) => foodArt(i)),
  ]) {
    for (const suffix of ['', '-mini']) assert.ok(existsSync('assets/' + key + suffix + '.webp'));
  }
  assert.throws(() => settings({ events: 0 }));
});
test('cash shortfall holds rent in place until the owner chooses a mortgage', () => {
  const g = bill(),
    initial = worth(g, 0),
    due = g.debt.amount;
  for (const op of ['end', 'bankrupt', 'roll', 'settle', 'upgrade'])
    assert.throws(() => doOp(g, op, { tile: 4 }));
  assert.equal(g.players[1].received, 0);
  assert.equal(g.lots[4].loan, false);
  doOp(g, 'mortgage', { tile: 4 });
  assert.equal(worth(g, 0), initial);
  doOp(g, 'settle');
  assert.equal(g.players[1].received, due);
  assert.equal(worth(g, 0), initial - due);
  assert.throws(() => doOp(g, 'settle'));
  validateGame(g);
});
test('partial sales, no overdraft, upkeep capped at salary, timeout settles', () => {
  const g = bill();
  const a = g.lots[4];
  a.house = true;
  a.level = 2;
  assert.equal(maintenance(g, 0), 48);
  g.config.salary = 5;
  assert.equal(maintenance(g, 0), 5);
  doOp(g, 'downgrade', { tile: 4 });
  doOp(g, 'demolish', { tile: 4 });
  assert.equal(a.level, 1);
  assert.ok(!a.house);
  assert.throws(() => doOp(g, 'demolish', { tile: 4 }));
  act(g, 0, timeout(g));
  assert.equal(g.phase, 'end');
  const h = bill();
  while (h.debt) act(h, 0, timeout(h));
  assert.equal(h.players[0].paid, board[2].base);
});
test('bankruptcy liquidates once, credits only available cash and ends the match', () => {
  const g = bill();
  g.debt.amount = 3000;
  assert.ok(canBankrupt(g));
  doOp(g, 'bankrupt');
  assert.equal(g.lots[4].owner, null);
  assert.equal(g.players[1].received, board[4].price * 0.8);
  assert.equal(g.winner, 1);
  assert.equal(g.players[0].cash, 0);
  validateGame(g);
});
test('counteroffer during debt preserves creditor and conserves money', () => {
  const g = bill();
  doOp(g, 'offer', { give: 4, take: null, to: 1, money: -400 });
  assert.throws(() => doOp(g, 'counter', { give: null, take: 4, to: 1, money: 350 }));
  doOp(g, 'counter', { give: null, take: 4, to: 0, money: 350 });
  doOp(g, 'accept');
  assert.equal(g.lots[4].owner, 1);
  assert.equal(g.players[0].cash, 350);
  doOp(g, 'settle');
  assert.equal(g.players[0].cash + g.players[1].cash, 5000);
});
test('tradeable ticket, sender cancellation, no stale acceptance', () => {
  const g = create();
  g.players[0].tickets = 1;
  doOp(g, 'offer', { give: 'ticket', take: null, to: 1, money: -75 });
  act(g, 0, { op: 'cancel' });
  assert.throws(() => act(g, 1, { op: 'accept' }));
  assert.equal(g.players[0].tickets, 1);
  const h = create();
  h.players[0].tickets = 1;
  doOp(h, 'offer', { give: 'ticket', take: null, to: 1, money: -75 });
  doOp(h, 'accept');
  assert.equal(h.players[1].tickets, 1);
  assert.equal(h.players[0].tickets, 0);
  h.turn = 1;
  h.players[1].pos = 3;
  doOp(h, 'roll');
  doOp(h, 'travel', { tile: 25 });
  assert.equal(h.players[1].cash, 4925);
  assert.equal(h.players[1].tickets, 0);
});
test('alternating order from a random opener, exact ties and match options', () => {
  const g = create({ rounds: 2, events: false, auctions: false, trading: false }, 3, 0.51);
  assert.equal(g.first, 1);
  const order = [];
  assert.throws(() => doOp(g, 'offer', { give: null, take: null, money: 0, to: 0 }));
  while (g.phase !== 'over') {
    order.push(g.turn);
    doOp(g, 'roll');
    doOp(g, 'auction');
    assert.equal(g.phase, 'end');
    doOp(g, 'end');
  }
  assert.deepEqual(order, [1, 2, 0, 0, 2, 1]);
  assert.deepEqual(g.winners, [0, 1, 2]);
  const h = create({ events: false });
  h.players[0].pos = 1;
  doOp(h, 'roll');
  assert.equal(h.phase, 'end');
});
test('event choices, expiry and invalid investments', () => {
  for (const index of [0, 4]) {
    const g = create();
    g.players[0].pos = 6;
    g.bags.gift = [index];
    g.lots[1].owner = 0;
    g.lots[1].level = 1;
    doOp(g, 'roll');
    if (!index) {
      assert.throws(() => doOp(g, 'invest'));
      continue;
    }
    const base = rent(g, board[1]);
    doOp(g, 'invest');
    assert.ok(rent(g, board[1]) > base);
    g.round = 5;
    assert.equal(rent(g, board[1]), base);
  }
});
test('migrate older saves and reject incompatible or damaged snapshots', () => {
  const g = create();
  delete g.first;
  delete g.history;
  assert.equal(restoreLocal({ mode: 'local', g }).g.first, 0);
  for (const corrupt of [
    (s) => s.schema++,
    (s) => (s.g.players[0].cash = -1),
    (s) => (s.g.turn = 9),
    (s) => (s.g.lots[1].owner = 999),
    (s) => (s.g.bags.gift = [1, 1]),
    (s) => (s.g.phase = 'debt'),
  ]) {
    const data = { schema, mode: 'local', g: structuredClone(g) };
    corrupt(data);
    assert.throws(() => restoreLocal(data));
  }
});
