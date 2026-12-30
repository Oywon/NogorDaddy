import { actor, settings, validInt, worth, bidMin } from './engine.js';
import { board, plots, decks } from './data.js';
export const schema = 2;
function ensure(ok) {
  if (!ok) throw Error('Invalid snapshot');
}
export function validateGame(g) {
  const players = g.players;
  ensure(Array.isArray(players) && validInt(players.length, 2, 6));
  const seat = (i) => validInt(i, 0, players.length - 1);
  const count = (n) => validInt(n, 0, Number.MAX_SAFE_INTEGER);
  const tile = (id) => validInt(id, 0, 39);
  g.config = settings(g.config);
  ensure(
    seat(g.first) &&
      seat(g.turn) &&
      count(g.version) &&
      count(g.rolls) &&
      count(g.start) &&
      count(g.round) &&
      g.round > 0,
  );
  ensure(Array.isArray(g.dice) && g.dice.length === 2 && g.dice.every((v) => validInt(v, 1, 6)));
  ensure(['roll', 'buy', 'debt', 'auction', 'card', 'jam', 'travel', 'end', 'over'].includes(g.phase));
  ensure(
    Array.isArray(g.history) &&
      g.history.length <= 201 &&
      g.history.every((row) => Array.isArray(row) && row.length === players.length && row.every(count)),
  );
  for (const key of ['color', 'token']) ensure(new Set(players.map((p) => p[key])).size === players.length);
  players.forEach((p, i) => {
    ensure(count(p.tickets ?? 0));
    ensure(count(p.boost ?? 0) && count(p.trips ?? 0) && count(p.outRound ?? 0));
    ensure([p.out, p.skip].every((v) => v === undefined || typeof v === 'boolean'));
    ensure(p.id === i && typeof p.name === 'string' && p.name.trim() && p.name.length <= 20 && tile(p.pos));
    ensure(
      validInt(p.color, 0, 5) &&
        validInt(p.token, 0, 11) &&
        validInt(p.avatar, 0, 5) &&
        validInt(p.bot ?? 0, 0, 3),
    );
    ensure([p.cash, p.received, p.paid, p.big, p.turns, p.laps, p.lucky].every(count));
    ensure(Object.entries(p.profits ?? {}).every(([k, v]) => board[k]?.price && count(v)));
  });
  ensure(Object.keys(g.lots).length === plots.length);
  for (const t of plots) {
    const a = g.lots[t.id];
    ensure(Number.isSafeInteger(a?.basis ?? 0) && Number.isSafeInteger(a?.acquired ?? 0));
    ensure(
      a &&
        (a.owner === null || (seat(a.owner) && !players[a.owner].out)) &&
        validInt(a.level, 0, 5) &&
        count(a.earned),
    );
    ensure(
      typeof a.loan === 'boolean' &&
        typeof a.house === 'boolean' &&
        (a.owner !== null || !(a.level || a.loan || a.house)),
    );
  }
  ensure(
    Array.isArray(g.log) &&
      g.log.length <= 80 &&
      g.log.every(
        (x) =>
          seat(x.id) &&
          (x.target == null || seat(x.target)) &&
          (x.tile === null || tile(x.tile)) &&
          Number.isSafeInteger(x.amount) &&
          typeof x.label === 'string',
      ),
  );
  for (const key of ['luck', 'gift']) {
    const bag = g.bags[key];
    ensure(
      Array.isArray(bag) &&
        new Set(bag).size === bag.length &&
        bag.every((i) => validInt(i, 0, decks[key].length - 1)),
    );
  }
  const pos = players[g.turn].pos;
  ensure(
    (g.phase === 'auction') === !!g.auction &&
      (g.phase === 'debt') === !!g.debt &&
      (g.phase === 'card') === !!g.card,
  );
  if (g.phase === 'buy' || g.auction) ensure(g.lots[pos]?.owner === null);
  if (['jam', 'travel'].includes(g.phase)) ensure(board[pos].kind === g.phase);
  if (g.phase !== 'over')
    ensure(
      players.filter((p) => !p.out).length >= 2 &&
        seat(actor(g)) &&
        !players[actor(g)].out &&
        !players[g.turn].out,
    );
  if (g.card)
    ensure(
      board[pos].kind === g.card.deck &&
        ['luck', 'gift'].includes(g.card.deck) &&
        validInt(g.card.index, 0, decks[g.card.deck].length - 1),
    );
  if (g.debt) {
    const d = g.debt;
    ensure(
      count(d.amount) &&
        d.amount > 0 &&
        d.tile === pos &&
        ['rent', 'expense', 'tax', 'police'].includes(d.label),
    );
    ensure(
      d.label === 'rent'
        ? seat(d.recipient) && d.recipient !== g.turn && g.lots[pos]?.owner === d.recipient
        : d.recipient === null,
    );
  }
  if (g.auction) {
    const a = g.auction;
    ensure(g.config.auctions && a.passed?.includes(g.turn) && players[a.next]?.cash >= bidMin(g));
    ensure(
      a.tile === pos &&
        seat(a.next) &&
        count(a.bid) &&
        Array.isArray(a.passed) &&
        a.passed.every(seat) &&
        !a.passed.includes(a.next),
    );
    ensure(
      a.high === null
        ? a.bid === 0
        : seat(a.high) &&
            a.high !== a.next &&
            !players[a.high].out &&
            !a.passed.includes(a.high) &&
            a.bid > 0 &&
            players[a.high].cash >= a.bid,
    );
  }
  if (g.trade) {
    const t = g.trade;
    ensure(
      ['roll', 'end', 'buy', 'debt'].includes(g.phase) &&
        seat(t.from) &&
        seat(t.to) &&
        t.from !== t.to &&
        [t.from, t.to].includes(g.turn),
    );
    ensure(validInt(t.revisions, 0, 3) && validInt(t.money, -players[t.to].cash, players[t.from].cash));
    ensure(
      g.config.trading &&
        !players[t.from].out &&
        !players[t.to].out &&
        (t.give !== null || t.money > 0) &&
        (t.take !== null || t.money < 0),
    );
    if (g.debt?.recipient != null) ensure(![t.give, t.take].includes(g.debt.tile));
    for (const [id, owner] of [
      [t.give, t.from],
      [t.take, t.to],
    ])
      ensure(
        id === null ||
          (id === 'ticket' && players[owner].tickets > 0) ||
          (tile(id) && g.lots[id]?.owner === owner && !g.lots[id].loan),
      );
  }
  if (g.phase === 'over')
    ensure(
      seat(g.winner) &&
        count(g.finish) &&
        Array.isArray(g.winners) &&
        g.winners.every(seat) &&
        g.winners.includes(g.winner),
    );
  return g;
}
export function restoreLocal(save) {
  ensure(['solo', 'local'].includes(save.mode) && [undefined, 1, schema].includes(save.schema));
  const g = save.g;
  if (save.schema !== schema) {
    g.first = 0;
    if (g.trade) Object.assign(g.trade, { from: g.turn, revisions: 0 });
    g.history = [g.players.map((p) => worth(g, p.id))];
  }
  validateGame(g);
  ensure(g.phase !== 'over' && !g.players[0].bot);
  const players = g.players.map(({ token, color, avatar, name, bot }) => ({
    name,
    bot,
    token,
    color,
    avatar,
  }));
  return { mode: save.mode, g, players, config: g.config };
}
