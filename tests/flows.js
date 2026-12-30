import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { game } from '../engine.js';
import { plots } from '../data.js';
import { schema } from '../saves.js';
import { mkdir } from 'node:fs/promises';
await mkdir('test-output', { recursive: true });
const b = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await b.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (res) => {
    if (!res.ok()) errors.push(res.url());
  });
  const click = (key) =>
    page
      .locator('[data-do="' + key + '"]:visible')
      .first()
      .click();
  const shot = async (name) => {
    await page.waitForTimeout(180);
    await page.screenshot({ path: 'test-output/' + name + '.jpg', quality: 88 });
  };
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('nd-save'))?.g);
  const profiles = [0, 1].map((id) => ({
    name: id ? 'নীল' : 'রবি',
    bot: 0,
    color: id,
    avatar: id,
    token: id,
  }));
  async function prepare(setup) {
    const g = game(profiles, { timer: 180 }, () => 0);
    setup(g);
    await page.evaluate(
      (save) => {
        localStorage.setItem('nd-save', JSON.stringify(save));
        localStorage.setItem('nd-settings', JSON.stringify({ skip: true }));
      },
      { schema, mode: 'local', g },
    );
    await page.reload();
    await page.evaluate(() => {
      Math.random = () => 0;
    });
    await click('continue');
    await page.waitForSelector('.board');
  }
  await page.goto('http://127.0.0.1:' + process.env.PORT + '/');
  await page.evaluate(() => {
    localStorage.setItem('nd-save', '{"g":{}}');
    sessionStorage.setItem('nd-session', 'broken');
  });
  await page.reload();
  await click('continue');
  await page.waitForSelector('#toast.show');
  await click('local');
  await click('edit:1');
  await page.selectOption('#bot', '3');
  await click('start');
  assert.equal((await saved()).players[1].bot, 3);
  await page.reload();
  await click('help');
  await click('practice');
  for (let i = 0; i < 9; i++) await click('answer:' + i + ':' + (i % 2));
  await click('close');
  for (let face = 1; face <= 6; face++) {
    await prepare((g) => {
      g.dice = [face, 7 - face];
      g.rolls = 1;
      g.players[0].turns = 1;
      g.players[0].pos = 7;
      g.phase = 'end';
    });
    const front = await page.locator('.cube').evaluateAll((cubes) =>
      cubes.map((cube) => {
        const model = new DOMMatrix(getComputedStyle(cube).transform);
        const faces = Array.from(cube.children, (el) => ({
          z: model.multiply(new DOMMatrix(getComputedStyle(el).transform)).m33,
          pips: el.children.length,
        }));
        return faces.sort((a, b) => b.z - a.z)[0].pips;
      }),
    );
    assert.deepEqual(front, [face, 7 - face]);
  }
  await prepare((g) => {
    const six = Array.from({ length: 6 }, (_, id) => ({
      name: 'Player ' + id,
      bot: 0,
      color: id,
      avatar: id,
      token: id,
    }));
    Object.assign(
      g,
      game(six, { timer: 180 }, () => 0),
    );
  });
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [1366, 768],
  ]) {
    await page.setViewportSize({ width, height });
    const pieces = await page
      .locator('.tile.start .piece')
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
    assert.equal(pieces.length, 6);
    for (const [i, a] of pieces.entries())
      for (const b of pieces.slice(i + 1))
        assert.ok(
          a.right <= b.left + 0.1 ||
            b.right <= a.left + 0.1 ||
            a.bottom <= b.top + 0.1 ||
            b.bottom <= a.top + 0.1,
        );
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await prepare((g) => {
    g.players[0].cash = 15;
    g.lots[2].owner = 1;
    g.lots[4].owner = 0;
  });
  await click('act:roll');
  await click('debt');
  await shot('debt');
  await page.locator('dialog [data-do="tile:4"]').click();
  await click('confirm:mortgage:4');
  await click('act:mortgage:4');
  await click('debt');
  await click('act:settle');
  assert.equal((await saved()).phase, 'end');
  assert.equal((await saved()).players[1].received, (await saved()).players[0].paid);
  await click('magnify');
  await page.locator('dialog [data-do="tile:1"]').click();
  await click('close');
  for (const t of plots) {
    await click('tile:' + t.id);
    await click('model:' + t.id);
    const canvas = page.locator('#model');
    const before = await canvas.evaluate((el) => el.toDataURL());
    await click('rotate:1');
    const rotated = await canvas.evaluate((el) => el.toDataURL());
    assert.notEqual(rotated, before);
    await click('scale:1');
    assert.notEqual(await canvas.evaluate((el) => el.toDataURL()), rotated);
    if (t.art === 'l0' || t.art === 'l21') await shot('model-' + t.art);
    await click('close');
  }
  await prepare((g) => {
    g.players[0].cash = 4;
    g.lots[2].owner = 1;
  });
  await click('act:roll');
  await click('debt');
  await click('confirm:bankrupt');
  await click('act:bankrupt');
  await page.waitForSelector('dialog.results');
  await shot('results');
  assert.equal(await saved(), undefined);
  await prepare((g) => {
    g.players[0].pos = 6;
    g.bags.gift = [4];
  });
  await click('act:roll');
  await shot('event');
  await click('betInfo');
  await click('act:invest');
  assert.equal((await saved()).players[0].boost, 4);
  await prepare(() => {});
  await click('act:roll');
  await click('act:auction');
  await shot('auction');
  await click('act:bid');
  await click('panel:right');
  await click('trade');
  await page.selectOption('#take', '2');
  await page.fill('#moneyOffer', '700');
  await shot('trade');
  await click('offer');
  await click('deal');
  await click('counter');
  await page.fill('#moneyOffer', '-800');
  await click('offer');
  await click('deal');
  await click('act:accept');
  assert.equal((await saved()).lots[2].owner, 0);
  assert.equal((await saved()).players[0].cash, 4200);
  await prepare((g) => {
    g.config.rounds = 1;
  });
  await page.setViewportSize({ width: 320, height: 568 });
  await shot('small');
  await click('act:roll');
  await shot('purchase');
  await click('act:buy');
  await click('act:end');
  await click('act:roll');
  await click('act:end');
  await page.waitForSelector('dialog.results');
  assert.deepEqual(errors, []);
  console.log('Practice, debt, bankruptcy, 24 models, mobile zoom, cards, auction and counteroffer passed');
} finally {
  await b.close();
}
