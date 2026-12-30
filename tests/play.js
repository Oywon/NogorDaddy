import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { colors } from '../data.js';
const b = await chromium.launch({ channel: process.env.CHANNEL || 'chrome', headless: true });
try {
  const p = await b.newPage({ viewport: { width: 1366, height: 768 } }),
    errors = [];
  p.setDefaultTimeout(7500);
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  const click = (key) =>
    p
      .locator('[data-do="' + key + '"]')
      .filter({ visible: true })
      .first()
      .click();
  const state = () => p.evaluate(() => JSON.parse(localStorage.getItem('nd-save')).g);
  const checkOwnerColor = async (tile, id) => {
    const player = (await state()).players[id];
    const channels = colors[player.color]
      .slice(1)
      .match(/../g)
      .map((x) => parseInt(x, 16));
    const expected = 'rgb(' + channels.join(', ') + ')';
    const cell = p.locator('.tile[data-do="tile:' + tile + '"]');
    const paint = await cell.evaluate((el) => {
      const style = getComputedStyle(el);
      return [style.backgroundColor, style.borderTopColor];
    });
    assert.deepEqual(paint, [expected, expected]);
    assert.ok((await cell.getAttribute('title')).includes(player.name));
  };
  await p.goto('http://127.0.0.1:' + (process.env.PORT || 4173) + '/');
  await click('local');
  await click('config');
  await p.fill('#rounds', '2');
  await click('apply');
  await p.evaluate(() => {
    Math.random = () => 0;
  });
  await click('start');
  assert.equal(await p.locator('.dice .cube').count(), 2);
  assert.equal(await p.locator('.dice .cube > span').count(), 12);
  assert.equal(await p.locator('.dice strong').count(), 0);
  await p.evaluate(() => {
    // Force predictable rolls in this offline browser only.
    Math.random = () => 0;
    window.framesMs = [];
    let last = performance.now();
    function frame(now) {
      window.framesMs.push(now - last);
      last = now;
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
  await click('act:roll');
  await p.waitForSelector('[data-do="act:buy"]');
  assert.equal(await p.locator('.dice').textContent(), '১ + ১ = ২');
  const timing = await p.evaluate(() => ({
    samples: framesMs.length,
    mean: framesMs.reduce((a, b) => a + b, 0) / framesMs.length,
    p95: framesMs.toSorted((a, b) => a - b)[Math.floor(framesMs.length * 0.95)],
  }));
  console.log('Roll frame interval (ms)', timing);
  await click('act:buy');
  await checkOwnerColor(2, 0);
  for (const action of ['house', 'upgrade', 'mortgage', 'redeem']) {
    await click('tile:2');
    if (action === 'mortgage') await click('confirm:mortgage:2');
    await click('act:' + action + ':2');
  }
  const lot = (await state()).lots[2];
  assert.equal(lot.level, 1);
  assert.ok(lot.house && !lot.loan);
  await click('act:end');
  const before = (await state()).players;
  await click('act:roll');
  await p.waitForSelector('[data-do="act:end"]');
  const { players, lots } = await state();
  const paid = players[1].paid;
  assert.ok(paid > 0);
  assert.equal(players[1].cash, before[1].cash - paid);
  assert.equal(players[0].cash, before[0].cash + paid);
  assert.equal(players[0].received, paid);
  assert.equal(lots[2].earned, paid);
  const receipt = p.locator('.subtitle .rent-transfer');
  assert.deepEqual(await receipt.locator('bdi').allTextContents(), [players[1].name, players[0].name]);
  assert.equal(await receipt.locator('strong').textContent(), '৳' + paid.toLocaleString('bn-BD'));
  await click('trade');
  await p.selectOption('#take', '2');
  await p.fill('#moneyOffer', '900');
  await click('offer');
  await p.locator('.decision [data-do=deal]').click();
  await click('act:accept');
  assert.equal((await state()).lots[2].owner, 1);
  await checkOwnerColor(2, 1);
  await click('act:end');
  await click('act:roll');
  await click('act:auction');
  await click('act:bid');
  assert.equal((await state()).lots[4].owner, 1);
  await checkOwnerColor(4, 1);
  await click('act:end');
  await click('act:roll');
  await click('act:end');
  await p.waitForSelector('dialog.results');
  await click('lobby');
  await click('leave');
  await click('solo');
  await click('survival');
  assert.match(await p.innerText('.match-length'), /রাউন্ডের সীমা নেই/);
  await click('fast');
  await click('preset:3');
  assert.equal(await p.inputValue('#fastRounds'), '৩');
  for (const invalid of ['0', '২০১', '2.5', '']) {
    await p.fill('#fastRounds', invalid);
    await click('applyFast');
    assert.equal(await p.getAttribute('#fastRounds', 'aria-invalid'), 'true');
  }
  await p.fill('#fastRounds', '২');
  await p.press('#fastRounds', 'Enter');
  assert.match(await p.innerText('.match-length'), /২ রাউন্ড/);
  await click('start');
  assert.equal((await state()).config.rounds, 2);
  await click('act:roll');
  await click('act:buy');
  await click('act:end');
  await p.waitForFunction(() => JSON.parse(localStorage.getItem('nd-save')).g.round === 2);
  assert.match(await p.innerText('.left header'), /শেষ রাউন্ড/);
  await click('act:roll');
  await click('act:buy');
  await click('act:end');
  await p.waitForSelector('dialog.results[open]', { timeout: 18000 });
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('nd-stats')).length), 2);
  console.log('Animated local match, trade, auction, results and solo bot passed');
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
