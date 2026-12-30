import { board, plots, economy as e, decks } from './data.js';
export const validInt = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max;
const check = (v) => {
  if (!v) throw Error('Invalid action');
};
export function settings(input = {}) {
  const cfg = {};
  for (const [key, min, max] of [
    ['money', 500, 50000],
    ['salary', 0, 5000],
    ['rounds', 0, e.maxRounds],
    ['timer', 10, 180],
  ]) {
    const value = input[key] ?? e[key];
    check(validInt(value, min, max));
    cfg[key] = value;
  }
  for (const key of ['auctions', 'trading', 'events']) {
    cfg[key] = input[key] ?? true;
    check(typeof cfg[key] === 'boolean');
  }
  return cfg;
}
export function game(players, cfg = {}, rng = Math.random) {
  check(validInt(players.length, 2, 6));
  for (const key of ['color', 'token']) check(new Set(players.map((p) => p[key])).size === players.length);
  const config = settings(cfg),
    first = Math.floor(rng() * players.length);
  check(validInt(first, 0, players.length - 1));

  return {
    config,
    start: Date.now(),
    first,
    turn: first,
    history: [players.map(() => config.money)],
    phase: 'roll',
    round: 1,
    version: 0,
    dice: [1, 1],
    rolls: 0,
    log: [],
    bags: { luck: [], gift: [] },
    lots: Object.fromEntries(
      plots.map((t) => [t.id, { owner: null, level: 0, house: false, loan: false, earned: 0 }]),
    ),
    players: players.map((p, id) => ({
      ...p,
      id,
      cash: config.money,
      profits: {},
      trips: 0,
      pos: 0,
      received: 0,
      paid: 0,
      big: 0,
      turns: 0,
      lucky: 0,
      laps: 0,
    })),
  };
}
export const actor = (g) => g.trade?.to ?? g.auction?.next ?? g.turn;
export const owned = (g, id) => plots.filter((t) => g.lots[t.id].owner === id);
export const value = (g, t) => {
  const a = g.lots[t.id];
  return t.price + Number(a.house) * t.house + t.costs.slice(0, a.level).reduce((s, n) => s + n, 0);
};
export const worth = (g, id) =>
  g.players[id].cash +
  owned(g, id).reduce((s, t) => s + value(g, t) - (g.lots[t.id].loan ? t.mortgage : 0), 0);
export const rank = (g) =>
  g.players
    .slice()
    .sort(
      (a, b) =>
        Number(!!a.out) - Number(!!b.out) ||
        worth(g, b.id) - worth(g, a.id) ||
        b.cash - a.cash ||
        a.id - b.id,
    );
export const full = (g, t, id) =>
  plots.every((k) => k.group !== t.group || (g.lots[k.id].owner === id && !g.lots[k.id].loan));
export function rent(g, t) {
  const a = g.lots[t.id];
  if (a.loan) return 0;
  return Math.round(
    (t.rents[a.level] + (a.house ? t.base * e.houseRent : 0)) *
      (a.owner !== null && full(g, t, a.owner) ? e.group : 1) *
      (a.level && g.players[a.owner]?.boost >= g.round ? e.promotion : 1),
  );
}
export const redeem = (t) => Math.ceil(t.mortgage * e.repay - 1e-8);
export const sale = (g, t) => Math.floor(value(g, t) * e.sale) - (g.lots[t.id].loan ? t.mortgage : 0);
export const cost = (g, t, op) =>
  ({
    house: t.house,
    upgrade: t.costs[g.lots[t.id].level],
    redeem: redeem(t),
    sell: -sale(g, t),
    downgrade: -Math.floor(t.costs[g.lots[t.id].level - 1] * e.resale),
    demolish: -Math.floor(t.house * e.resale),
    mortgage: -t.mortgage,
  })[op];
export const bidMin = (g) => g.auction.bid + e.bid;
export const runningTax = (g) =>
  g.config.rounds ? e.tax : e.tax + Math.round(Math.max(0, g.round - 10) * e.inflation * g.config.money);
function record(g, p, label, amount = 0, tile = null, target = null) {
  g.log.unshift({ id: p.id, label, amount, tile, target, round: g.round });
  g.log.length = Math.min(80, g.log.length);
  p.big = Math.max(p.big, Math.abs(amount));
}
function adjust(g, p, amount, label, tile, target) {
  p.cash += amount;
  record(g, p, label, amount, tile, target);
}
function manage(g, p, t, op) {
  const a = g.lots[t.id],
    price = cost(g, t, op);
  check(a.owner === p.id && Number.isFinite(price) && price <= p.cash);
  check(op === 'sell' || (op === 'redeem' ? a.loan : !a.loan));
  if (op === 'downgrade') {
    check(a.level > 0);
    a.level--;
  } else if (op === 'demolish') {
    check(a.house);
    a.house = false;
  } else if (op === 'upgrade') a.level++;
  else if (op === 'house') {
    check(!a.house);
    a.house = true;
  } else if (op === 'sell') {
    delete a.basis;
    delete a.acquired;
    Object.assign(a, { owner: null, house: false, level: 0, loan: false, earned: 0 });
  } else a.loan = op === 'mortgage';
  adjust(g, p, -price, op, t.id);
}
function pay(g, p, amount, label, recipient = null) {
  if (p.cash < amount) {
    g.debt = { amount, label, recipient, tile: p.pos };
    g.phase = 'debt';
    return;
  }
  settle(g, p, { amount, label, recipient });
}
function settle(g, p, { amount, label, recipient }) {
  g.debt = null;
  g.phase = 'end';
  const actual = Math.min(amount, p.cash);
  adjust(g, p, -actual, label, p.pos, recipient);
  if (recipient !== null) {
    const other = g.players[recipient];
    adjust(g, other, actual, 'income', p.pos, p.id);
    p.paid += actual;
    other.received += actual;
    g.lots[p.pos].earned += actual;
    other.profits ??= {};
    other.profits[p.pos] = (other.profits[p.pos] || 0) + actual;
  }
  if (actual < amount) {
    p.outRound = g.round;
    p.out = true;
    record(g, p, 'out');
    end(g);
  }
}
function end(g) {
  g.auction = null;
  g.trade = null;
  g.card = null;
  g.offered = false;
  g.managed = 0;
  const living = g.players.filter((p) => !p.out);
  while (living.length > 1) {
    // Reverse each round at larger tables, preserving player and socket IDs.
    const n = g.players.length,
      reverse = n > 2 && g.round % 2 === 0;
    const next = (g.turn + (reverse ? n - 1 : 1)) % n;
    if (next === (reverse ? (g.first + n - 1) % n : g.first)) {
      snapshot(g);
      if (g.config.rounds && g.round >= g.config.rounds) break;
      g.round++;
      if (n === 2) g.turn = next;
    } else g.turn = next;
    const p = g.players[g.turn];
    if (p.out) continue;
    if (p.skip) {
      p.skip = false;
      record(g, p, 'skip');
      continue;
    }
    g.phase = 'roll';
    return;
  }
  if (living.length <= 1) snapshot(g);
  g.phase = 'over';
  g.finish = Date.now();
  const leader = rank(g)[0];
  g.winner = leader.id;
  g.winners = living
    .filter((q) => worth(g, q.id) === worth(g, leader.id) && q.cash === leader.cash)
    .map((q) => q.id);
}
function snapshot(g) {
  g.history.push(g.players.map((q) => worth(g, q.id)));
  if (g.history.length > 201) g.history.splice(1, 1);
}
export function maintenance(g, id) {
  return Math.min(
    g.config.salary,
    owned(g, id).reduce((sum, t) => sum + g.lots[t.id].level * e.upkeep, 0),
  );
}
function move(g, p, steps, rng) {
  p.pos += steps;
  if (p.pos >= 40) {
    p.pos -= 40;
    p.laps++;
    adjust(g, p, g.config.salary, 'salary', 0);
    const upkeep = maintenance(g, p.id);
    if (upkeep) adjust(g, p, -upkeep, 'upkeep', 0);
  }
  const t = board[p.pos],
    a = g.lots[p.pos];
  g.phase = 'end';
  record(g, p, 'land', 0, t.id);
  switch (t.kind) {
    case 'plot':
      if (a.owner === null) g.phase = 'buy';
      else if (a.owner !== p.id && !a.loan) pay(g, p, rent(g, t), 'rent', a.owner);
      break;
    case 'tax':
      pay(g, p, runningTax(g), 'tax');
      break;
    case 'police':
      pay(g, p, e.police, 'police');
      break;
    case 'rest':
      adjust(g, p, e.rest, 'rest');
      break;
    case 'fair':
      adjust(
        g,
        p,
        e.fair + owned(g, p.id).filter((x) => g.lots[x.id].level && !g.lots[x.id].loan).length * e.fairBonus,
        'fair',
      );
      break;
    case 'jam':
      g.phase = 'jam';
      break;
    case 'travel':
      g.phase = 'travel';
      break;
    case 'luck':
    case 'gift': {
      if (!g.config.events) break;
      const bag = g.bags[t.kind];
      if (!bag.length) bag.push(...decks[t.kind].keys());
      const index = bag.splice(Math.floor(rng() * bag.length), 1)[0];
      g.card = { deck: t.kind, index };
      g.phase = 'card';
      break;
    }
  }
}
function purchase(g, p, t, price) {
  check(g.lots[t.id].owner === null && price <= p.cash);
  g.lots[t.id].owner = p.id;
  g.lots[t.id].basis = price;
  g.lots[t.id].acquired = price;
  adjust(g, p, -price, 'buy', t.id);
  g.phase = 'end';
}
function auctionStep(g, op) {
  const a = g.auction,
    p = g.players[a.next];
  if (op === 'bid') {
    check(p.cash >= bidMin(g));
    a.bid = bidMin(g);
    a.high = p.id;
  } else a.passed.push(p.id);
  for (let i = 1; i <= g.players.length; i++) {
    const k = (p.id + i) % g.players.length;
    if (!g.players[k].out && a.high !== k && !a.passed.includes(k) && g.players[k].cash >= bidMin(g)) {
      a.next = k;
      return;
    }
  }
  if (a.high !== null) purchase(g, g.players[a.high], board[a.tile], a.bid);
  g.auction = null;
  g.phase = 'end';
}
function validateOffer(g, p, x) {
  const other = g.players[x.to];
  check(validInt(x.to, 0, g.players.length - 1) && other !== p && !other.out);
  check(validInt(x.money, -other.cash, p.cash));
  for (const [tile, owner] of [
    [x.give, p],
    [x.take, other],
  ])
    if (tile === 'ticket') check(owner.tickets > 0);
    else if (tile !== null)
      check(
        validInt(tile, 0, 39) &&
          g.lots[tile]?.owner === owner.id &&
          !g.lots[tile].loan &&
          !(g.debt?.recipient != null && g.debt.tile === tile),
      );
  check((x.give !== null || x.money > 0) && (x.take !== null || x.money < 0));
}
export function act(g, id, x, rng = Math.random) {
  const cancel = x.op === 'cancel' && g.trade?.from === id;
  check(g.phase !== 'over' && (actor(g) === id || cancel));
  const p = g.players[id],
    op = x.op,
    t = board[p.pos];
  if (g.trade) {
    check(cancel || ['accept', 'reject', 'counter'].includes(op));
    const deal = g.trade,
      sender = g.players[deal.from];
    if (op === 'counter') {
      check(x.to === sender.id && deal.revisions < 3);
      validateOffer(g, p, x);
      g.trade = {
        from: id,
        to: x.to,
        give: x.give,
        take: x.take,
        money: x.money,
        revisions: deal.revisions + 1,
      };
      g.version++;
      return g;
    }
    if (op === 'accept') {
      validateOffer(g, sender, deal);
      // Record the surrendered site's book value and signed cash paid.
      const book = (tile) => (Number.isInteger(tile) ? value(g, board[tile]) : 0);
      for (const [tile, buyer, amount] of [
        [deal.give, p, book(deal.take) - deal.money],
        [deal.take, sender, book(deal.give) + deal.money],
      ])
        if (tile === 'ticket') {
          const seller = buyer === p ? sender : p;
          seller.tickets--;
          buyer.tickets = (buyer.tickets || 0) + 1;
        } else if (tile !== null) {
          g.lots[tile].basis = amount - (book(tile) - board[tile].price);
          g.lots[tile].acquired = amount;
          g.lots[tile].owner = buyer.id;
          g.lots[tile].earned = 0;
        }
      adjust(g, sender, -deal.money, 'trade', deal.take === 'ticket' ? null : deal.take, p.id);
      adjust(g, p, deal.money, 'trade', deal.give === 'ticket' ? null : deal.give, sender.id);
    } else record(g, p, cancel ? 'cancel' : 'reject');
    g.trade = null;
  } else if (g.auction) {
    check(['bid', 'pass'].includes(op));
    auctionStep(g, op);
  } else if (['house', 'upgrade', 'mortgage', 'redeem', 'sell', 'downgrade', 'demolish'].includes(op)) {
    check(['roll', 'end', 'buy', 'debt'].includes(g.phase) && validInt(x.tile, 0, 39) && g.lots[x.tile]);
    if (g.debt) check(['mortgage', 'sell', 'downgrade', 'demolish'].includes(op));
    manage(g, p, board[x.tile], op);
    g.managed = (g.managed || 0) + 1;
  } else if (op === 'offer') {
    check(['roll', 'end', 'buy', 'debt'].includes(g.phase) && g.config.trading && !g.offered);
    validateOffer(g, p, x);
    g.trade = { from: id, revisions: 0, to: x.to, give: x.give, take: x.take, money: x.money };
    g.offered = true;
  } else
    switch (g.phase) {
      case 'debt':
        if (op === 'bankrupt') {
          check(canBankrupt(g));
          for (const k of owned(g, id)) manage(g, p, k, 'sell');
        } else check(op === 'settle' && p.cash >= g.debt.amount);
        settle(g, p, g.debt);
        break;
      case 'roll': {
        check(op === 'roll');
        g.dice = [1 + Math.floor(rng() * 6), 1 + Math.floor(rng() * 6)];
        p.turns++;
        g.rolls++;
        move(g, p, g.dice[0] + g.dice[1], rng);
        break;
      }
      case 'buy':
        if (op === 'buy') purchase(g, p, t, t.price);
        else {
          check(op === 'auction');
          if (!g.config.auctions) {
            g.phase = 'end';
            break;
          }
          g.auction = { tile: p.pos, next: p.id, passed: [], high: null, bid: 0 };
          g.phase = 'auction';
          auctionStep(g, 'pass');
        }
        break;
      case 'card': {
        const [sum, , , steps] = decks[g.card.deck][g.card.index];
        check(
          op === 'draw' || (op === 'invest' && ['risk', 'promotion'].includes(steps) && p.cash >= e.risk),
        );
        g.phase = 'end';
        g.card = null;
        if (steps === 'ticket') p.tickets = (p.tickets || 0) + 1;
        if (op === 'invest') {
          adjust(g, p, -e.risk, 'invest', p.pos);
          if (steps === 'promotion') p.boost = g.round + e.promotionRounds;
          else if (rng() < e.riskChance) adjust(g, p, e.reward + sum, 'gift', p.pos);
        } else if (steps === 3) move(g, p, 3, rng);
        else if (steps === -1) p.skip = true;
        else if (sum > 0) {
          p.lucky++;
          adjust(g, p, sum, 'gift', p.pos);
        } else pay(g, p, -sum, 'expense');
        break;
      }
      case 'travel':
        if (op === 'travel') {
          check(
            validInt(x.tile, 0, 39) &&
              board[x.tile].kind === 'travel' &&
              p.pos !== x.tile &&
              (p.tickets > 0 || p.cash >= t.fare),
          );
          const fare = p.tickets > 0 ? 0 : t.fare;
          if (!fare) p.tickets--;
          adjust(g, p, -fare, 'travel', x.tile);
          p.pos = x.tile;
          p.trips = (p.trips || 0) + 1;
        } else check(op === 'stay');
        g.phase = 'end';
        break;
      case 'jam':
        if (op === 'pay') {
          check(p.cash >= e.traffic);
          adjust(g, p, -e.traffic, 'jam');
        } else {
          check(op === 'wait');
          p.skip = true;
        }
        g.phase = 'end';
        break;
      case 'end':
        check(op === 'end');
        end(g);
        break;
      default:
        check(false);
    }
  g.version++;
  return g;
}
// Use public positions and the triangular distribution of two fair dice.
export function landingChance(from, to) {
  const distance = (to - from + board.length) % board.length;
  return Math.max(0, 6 - Math.abs(7 - distance)) / 36;
}
export function bot(g, difficulty = g.players[actor(g)].bot || 1, rng = Math.random) {
  const p = g.players[actor(g)],
    id = p.id,
    smart = difficulty > 1,
    hard = difficulty === 3;
  const style = p.strategy || 'balanced';
  if (g.debt && !g.trade) return debtFallback(g);
  const mine = owned(g, id),
    near = (t) => mine.filter((k) => k.group === t.group).length;
  const rivals = g.players.filter((q) => !q.out && q.id !== id);
  const risk = hard
    ? plots.reduce((total, t) => {
        const owner = g.lots[t.id].owner;
        const chance = landingChance(p.pos, t.id);
        return total + (chance && owner !== null && owner !== id ? chance * rent(g, t) : 0);
      }, 0)
    : 0;
  const block = (t) =>
    hard &&
    rivals.some(
      (q) =>
        plots.filter((k) => k.group === t.group && g.lots[k.id].owner === q.id).length === 2 &&
        worth(g, q.id) >= worth(g, id) * 0.85,
    );
  const late = g.config.rounds && g.config.rounds - g.round <= 2;
  const reserve = late
    ? 60
    : ({
        conservative: 1200,
        aggressive: 0,
        random: style === 'random' ? Math.floor(rng() * 950) : 0,
        upgrade: 250,
        group: 350,
        income: 400,
      }[style] ?? (hard ? Math.min(750, 240 + 1.4 * risk) : smart ? 420 : 650));
  const score = (t) => value(g, t) + Math.round(t.price * 0.18 * near(t));
  if (g.trade) {
    const { take, give, money } = g.trade;
    const estimate = (tile) => (tile === 'ticket' ? 100 : tile ? score(board[tile]) : 0);
    const benefit = money + estimate(give) - estimate(take);
    return { op: benefit >= 0 && p.cash + money >= reserve ? 'accept' : 'reject' };
  }
  if (g.auction) {
    const t = board[g.auction.tile];
    return {
      op:
        bidMin(g) <=
        Math.min(
          p.cash - reserve,
          smart ? Math.min(score(t), t.price * (near(t) === 2 ? 1.25 : block(t) ? 1 : 0.95)) : t.price * 0.45,
        )
          ? 'bid'
          : 'pass',
    };
  }
  const t = board[p.pos];
  if (g.phase === 'card') {
    const choice = decks[g.card.deck][g.card.index][3];
    return {
      op:
        choice === 'risk' && p.cash >= reserve + e.risk && ['aggressive', 'random'].includes(style)
          ? 'invest'
          : 'draw',
    };
  }
  if (g.phase === 'travel') {
    const dest = board.find((k) => k.kind === 'travel' && k.id > p.pos && k.id >= 25);
    return hard && dest && p.cash > reserve + t.fare ? { op: 'travel', tile: dest.id } : { op: 'stay' };
  }
  if (g.phase === 'jam') return { op: p.cash >= reserve + e.traffic ? 'pay' : 'wait' };
  if (g.phase === 'roll') return { op: 'roll' };
  if (g.phase === 'buy') {
    const want =
      style === 'random'
        ? rng() < 0.65
        : style === 'upgrade'
          ? mine.length < 4 || near(t) > 0
          : style === 'group'
            ? mine.length < 3 || near(t) > 0
            : smart || t.price <= 950;
    return { op: want && p.cash >= t.price + (near(t) === 2 || block(t) ? 0 : reserve) ? 'buy' : 'auction' };
  }
  if (g.config.trading && smart && !g.offered && !late) {
    const wanted = plots.find(
      (k) =>
        near(k) === 2 &&
        g.lots[k.id].owner !== null &&
        g.lots[k.id].owner !== id &&
        !g.lots[k.id].loan &&
        p.cash > score(k) + reserve,
    );
    if (wanted)
      return { op: 'offer', to: g.lots[wanted.id].owner, take: wanted.id, give: null, money: score(wanted) };
  }
  if (!g.managed) {
    const options = mine
      .flatMap((k) => {
        const a = g.lots[k.id];
        return (
          a.loan ? ['redeem'] : [...(!a.house ? ['house'] : []), ...(a.level < 5 ? ['upgrade'] : [])]
        ).map((op) => {
          const price = cost(g, k, op);
          const gain =
            op === 'upgrade'
              ? k.rents[a.level + 1] - k.rents[a.level]
              : op === 'house'
                ? k.base * e.houseRent
                : k.rents[a.level];
          const demand = hard ? rivals.reduce((s, q) => s + landingChance(q.pos, k.id), 0) : 0;
          return {
            op,
            price,
            tile: k.id,
            roi: (gain / price) * (full(g, k, id) ? e.group : 1) * (1 + demand * (late ? 6 : 2)),
          };
        });
      })
      .filter((o) => o.price + reserve <= p.cash && (!late || o.op !== 'redeem'));
    // Preserve room for new purchases instead of exhausting cash on every build.
    const buildNow = hard
      ? late || p.cash > (rivals.length === 1 ? 2000 : 1350) || options.some((o) => o.roi > 0.7)
      : smart
        ? late || p.cash > 1850 || style === 'upgrade' || style === 'income'
        : p.cash > 2800;
    if (options.length && buildNow)
      return hard || ['upgrade', 'income'].includes(style)
        ? options.sort((a, b) => (style === 'income' ? b.roi * b.price - a.roi * a.price : b.roi - a.roi))[0]
        : options[0];
  }
  return { op: 'end' };
}
export function canBankrupt(g) {
  const p = g.players[g.turn];
  return !!g.debt && p.cash + owned(g, p.id).reduce((s, t) => s + sale(g, t), 0) < g.debt.amount;
}
function debtFallback(g) {
  const p = g.players[g.turn];
  if (p.cash >= g.debt.amount) return { op: 'settle' };
  if (canBankrupt(g)) return { op: 'bankrupt' };
  const list = owned(g, p.id).sort((a, b) => rent(g, a) - rent(g, b));
  const active = list.find((t) => !g.lots[t.id].loan);
  return active ? { op: 'mortgage', tile: active.id } : { op: 'sell', tile: list[0].id };
}
export function timeout(g) {
  if (g.debt && !g.trade) return debtFallback(g);
  return {
    op: g.trade
      ? 'reject'
      : {
          auction: 'pass',
          roll: 'roll',
          buy: 'auction',
          end: 'end',
          travel: 'stay',
          jam: 'wait',
          card: 'draw',
        }[g.phase],
  };
}
