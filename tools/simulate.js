// Usage: node tools/simulate.js [matches per size] [baseline|fair|mixed|difficulty]
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
mkdirSync('test-output', { recursive: true });
import assert from 'node:assert/strict';
const [count = '2000', mode = 'fair'] = process.argv.slice(2);
assert(
  ['fair', 'baseline', 'mixed', 'difficulty'].includes(mode) && Number.isSafeInteger(+count) && +count > 0,
);
const root = mode === 'baseline' ? '../test-output/baseline/' : '../';
if (mode === 'baseline') {
  mkdirSync('test-output/baseline', { recursive: true });
  for (const file of ['engine.js', 'data.js'])
    writeFileSync(
      'test-output/baseline/' + file,
      execFileSync('git', ['show', '25bded257c100c1f67cb7c6cd88b80d06e2309a9:' + file]),
    );
}
const { game, act, actor, bot, worth, owned } = await import(root + 'engine.js');

const trials = Number(count);
const profiles = ['conservative', 'aggressive', 'random', 'balanced', 'upgrade', 'group', 'income'];
function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
}
const round = (x) => Math.round(x * 1000) / 1000;
const report = [];
for (let n = 2; n <= 6; n++) {
  let rolls = 0,
    rounds = 0,
    wealth = 0,
    sites = 0,
    failures = 0,
    insolvent = 0,
    decisions = 0,
    liquidations = 0,
    gini = 0;
  const wins = Array(n).fill(0),
    rents = [],
    strategies = {};
  for (let i = 0; i < trials; i++) {
    const seed = 95273 + (i + n * trials) * 2654435761;
    const rng = random(seed),
      choices = random(~seed);
    const players = Array.from({ length: n }, (_, k) => ({
      name: 'P' + k,
      color: k,
      token: k,
      bot: mode === 'difficulty' ? 1 + ((i + k) % 3) : 2,
      strategy: mode === 'mixed' ? profiles[(i + k) % 7] : 'balanced',
    }));
    // Break fixed-neighbour effects in clockwise auctions. Keep opening,
    // seat allocation and game randomness independent.
    if (mode === 'difficulty' || mode === 'mixed') {
      const shuffle = random(seed ^ 0xa5a5a5a5);
      for (let k = n - 1; k > 0; k--) {
        const j = Math.floor(shuffle() * (k + 1));
        [players[j], players[k]] = [players[k], players[j]];
      }
    }
    const g = game(players, {}, choices);
    const first = g.turn;
    let meaningful = false;
    while (g.phase !== 'over') {
      const id = actor(g),
        p = g.players[id];
      const x = bot(g, p.bot, choices);
      if (g.phase === 'roll' && x.op === 'roll') {
        if (meaningful) decisions++;
        meaningful = false;
      }
      if (
        ['buy', 'jam', 'travel', 'auction', 'debt'].includes(g.phase) ||
        g.trade ||
        ['upgrade', 'house', 'offer', 'redeem', 'invest'].includes(x.op)
      )
        meaningful = true;
      const before = g.log[0];
      act(g, id, x, rng);
      for (const e of g.log) {
        if (e === before) break;
        if (e.label === 'rent') rents.push(-e.amount);
        if (['sell', 'mortgage', 'downgrade', 'demolish'].includes(e.label)) liquidations++;
      }
      assert(g.version < 30000 && p.cash >= 0);
    }
    if (meaningful) decisions++;
    rolls += g.rolls;
    rounds += g.round;
    const leaders = g.winners ?? [g.winner];
    const values = g.players.map((p) => worth(g, p.id));
    const total = values.reduce((a, b) => a + b);
    wealth += total;
    gini +=
      values.reduce((s, a) => s + values.reduce((t, b) => t + Math.abs(a - b), 0), 0) / (2 * n * total || 1);
    failures += Number(g.players.some((p) => p.out));
    for (const p of g.players) {
      const credit = leaders.includes(p.id) ? 1 / leaders.length : 0;
      wins[(p.id - first + n) % n] += credit;
      const key = mode === 'difficulty' ? p.bot : p.strategy;
      const stat = (strategies[key] ??= { wins: 0, plays: 0 });
      stat.wins += credit;
      stat.plays++;
      sites += owned(g, p.id).length;
      insolvent += Number(!!p.out);
    }
  }
  rents.sort((a, b) => a - b);
  const row = {
    n,
    trials,
    winPct: wins.map((x) => round((x * 100) / trials)),
    margin95pp: wins.map((x) => round(196 * Math.sqrt(((x / trials) * (1 - x / trials)) / trials))),
    bankruptMatchPct: round((failures * 100) / trials),
    bankruptSeatPct: round((insolvent * 100) / trials / n),
    rolls: round(rolls / trials),
    rounds: round(rounds / trials),
    wealth: round(wealth / trials / n),
    sites: round(sites / trials / n),
    decisionPct: round((decisions * 100) / rolls),
    liquidations: round(liquidations / trials),
    rentP10P50P90: [0.1, 0.5, 0.9].map((q) => rents[Math.floor(q * rents.length)]),
    gini: round(gini / trials),
    strategies,
  };
  report.push(row);
  console.log(n, row.winPct, row.bankruptMatchPct, row.strategies);
}
writeFileSync('test-output/' + mode + '.json', JSON.stringify(report, null, 2) + '\n');
