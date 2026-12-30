import test from 'node:test';
import assert from 'node:assert/strict';
import { board, plots, decks } from '../data.js';
import { act, game, actor, bot, worth, rent, rank, timeout, owned } from '../engine.js';
const roster = (n) =>
  Array.from({ length: n }, (_, i) => ({ name: 'P' + i, token: i, color: i, bot: 1 + (i % 3) }));
const create = () => game(roster(2), {}, () => 0);
const play = (g, op, extra = {}) => act(g, actor(g), { op, ...extra }, () => 0);
test('40 spaces, groups, unique cards', () => {
  assert.equal(board.length, 40);
  assert.equal(plots.length, 24);
  for (let i = 0; i < 8; i++) assert.equal(plots.filter((t) => t.group === i).length, 3);
  assert.equal(
    new Set(
      Object.values(decks)
        .flat()
        .map((x) => x[1]),
    ).size,
    40,
  );
});
test('passing start, authoritative dice, purchase, building, loan and resale', () => {
  let g = create();
  g.players[0].pos = 39;
  play(g, 'roll', { dice: [6, 6] });
  assert.equal(g.players[0].pos, 1);
  play(g, 'buy');
  assert.equal(worth(g, 0), 5800);
  assert.throws(() => play(g, 'buy'));
  for (const op of ['house', 'upgrade', 'mortgage']) {
    play(g, op, { tile: 1 });
    assert.equal(worth(g, 0), 5800);
  }
  assert.equal(rent(g, board[1]), 0);
  assert.throws(() => play(g, 'mortgage', { tile: 1 }));
  play(g, 'redeem', { tile: 1 });
  assert.equal(worth(g, 0), 5780);
  play(g, 'sell', { tile: 1 });
  assert.equal(owned(g, 0).length, 0);
});
test('landing on a purchased plot pays its owner once unless mortgaged or self-owned', () => {
  for (const scenario of ['visitor', 'mortgage', 'owner']) {
    const g = create();
    play(g, 'roll');
    play(g, 'buy');
    if (scenario === 'mortgage') play(g, 'mortgage', { tile: 2 });
    play(g, 'end');
    if (scenario === 'owner') {
      g.players[1].pos = 11;
      play(g, 'roll');
      play(g, 'end');
      g.players[0].pos = 0;
    }
    const [owner, visitor] = g.players;
    const expected = scenario === 'visitor' ? board[2].base : 0;
    const balances = [owner.cash + expected, visitor.cash - expected];
    play(g, 'roll');
    assert.equal(g.players[g.turn].pos, 2);
    play(g, 'end');
    assert.deepEqual([owner.cash, visitor.cash], balances);
    assert.equal(owner.received, expected);
    assert.equal(visitor.paid, expected);
    assert.equal(g.lots[2].earned, expected);
    assert.equal(g.log.filter((e) => e.label === 'rent').length, expected ? 1 : 0);
  }
});
test('set rent once and insolvency', () => {
  for (const cash of [5000, 10]) {
    const g = create();
    g.players[0].cash = cash;
    for (const id of [1, 2, 4]) g.lots[id].owner = 1;
    const amount = rent(g, board[2]);
    assert.equal(amount, board[2].base * 2);
    play(g, 'roll');
    if (cash < amount) {
      assert.equal(g.phase, 'debt');
      assert.equal(g.players[1].received, 0);
      play(g, 'bankrupt');
    }
    assert.equal(g.players[1].received, Math.min(cash, amount));
    assert.throws(() => play(g, 'roll'));
    if (cash === 10) assert.equal(g.winner, 1);
  }
});
test('auctions, atomic deals and invalid offers', () => {
  const g = create();
  play(g, 'roll');
  play(g, 'auction');
  assert.equal(actor(g), 1);
  play(g, 'bid');
  assert.equal(g.lots[2].owner, 1);
  const deal = { give: null, take: 2, to: 1, money: 500 };
  for (const money of [-5, 5001, 0, NaN]) assert.throws(() => play(g, 'offer', { ...deal, money }));
  play(g, 'offer', deal);
  assert.throws(() => act(g, 0, { op: 'accept' }));
  play(g, 'accept');
  assert.equal(g.lots[2].owner, 0);
  assert.equal(g.players[1].cash, 5450);
});
test('all cards, timeout and save/restore', () => {
  for (const [deck, cards] of Object.entries(decks))
    for (const index of cards.keys()) {
      const g = create();
      g.players[0].pos = deck === 'luck' ? 1 : 6;
      g.bags[deck] = [index];
      play(g, 'roll');
      assert.equal(g.phase, 'card');
      const h = JSON.parse(JSON.stringify(g));
      act(h, 0, timeout(h));
      assert.equal(h.players[0].cash, 5000 + cards[index][0]);
      assert.throws(() => play(h, 'draw'));
    }
});
test('station travel pays once and does not collect crossing salary', () => {
  const g = create();
  g.players[0].pos = 33;
  play(g, 'roll');
  assert.equal(g.phase, 'travel');
  assert.throws(() => play(g, 'travel', { tile: 0 }));
  play(g, 'travel', { tile: 5 });
  assert.equal(g.players[0].cash, 5000 - board[35].fare);
  assert.equal(g.players[0].laps, 0);
  assert.throws(() => play(g, 'travel', { tile: 15 }));
});
test('timeout choices, tax, traffic and turn skips', () => {
  const g = create();
  g.players[0].pos = 11;
  play(g, 'roll');
  assert.equal(g.players[0].cash, 4650);
  play(g, 'end');
  g.players[1].pos = 18;
  play(g, 'roll');
  act(g, 1, timeout(g));
  assert.equal(g.players[1].skip, true);
  play(g, 'end');
  play(g, 'roll');
  play(g, 'stay');
  play(g, 'end');
  assert.equal(g.turn, 0);
  assert.equal(g.round, 3);
});
test('six players, escalating auction and invalid actions', () => {
  const g = game(roster(6), {}, () => 0);
  assert.throws(() => act(g, 2, { op: 'roll' }));
  play(g, 'roll');
  play(g, 'auction');
  play(g, 'bid');
  play(g, 'bid');
  for (let i = 0; i < 4; i++) play(g, 'pass');
  assert.equal(g.lots[2].owner, 2);
  assert.equal(g.players[2].cash, 4900);
  assert.throws(() => play(g, 'upgrade', { tile: 2 }));
  assert.throws(() => game(roster(6), { money: -1 }));
  assert.throws(() => game([roster(2)[0], roster(2)[0]]));
});
test('1,000 deterministic matches across all modes', () => {
  let seed = 123456,
    turns = 0,
    peak = 0,
    bankrupt = 0,
    actions = 0;
  const wins = [0, 0, 0],
    plays = [0, 0, 0];
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  for (let i = 0; i < 1000; i++) {
    const players = roster(2 + (i % 5));
    players.forEach((p, j) => {
      p.bot = 1 + ((i + j) % 3);
      plays[p.bot - 1]++;
    });
    const rounds = [10, 20, 40, 0, 14][Math.floor(i / 5) % 5];
    const g = game(players, { rounds }, random);
    while (g.phase !== 'over') {
      const id = actor(g);
      assert.ok(!g.players[id].out);
      act(g, id, bot(g), random);
      actions++;
      assert.ok(g.version < 30000);
      for (const p of g.players) assert.ok(p.cash >= 0 && Number.isSafeInteger(p.cash));
      for (const t of plots) {
        const a = g.lots[t.id];
        assert.ok(
          a.owner === null ? !a.level && !a.house && !a.loan : g.players[a.owner] && !g.players[a.owner].out,
        );
        assert.ok(a.level <= 5);
      }
    }
    const solvent = g.players.filter((p) => !p.out);
    assert.equal(worth(g, g.winner), Math.max(...solvent.map((p) => worth(g, p.id))));
    assert.equal(rank(g)[0].id, g.winner);
    if (!rounds) assert.equal(solvent.length, 1);
    else assert.ok(g.round <= rounds);
    wins[g.players[g.winner].bot - 1]++;
    peak = Math.max(peak, g.round);
    turns += g.rolls;
    bankrupt += players.length - solvent.length;
  }
  console.log({ turns, peak, bankrupt, actions, wins, plays });
});
