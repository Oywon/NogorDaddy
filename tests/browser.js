import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const b = await chromium.launch({
  channel: process.env.CHANNEL || 'chrome',
  headless: true,
  args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
});
const url = 'http://127.0.0.1:' + (process.env.PORT || 4173) + '/';
const errors = [],
  states = new Map(),
  notices = [];
const sel = (key) => '[data-do="' + key + '"]';
const click = async (p, key) =>
  p.locator(sel(key)).filter({ visible: true }).first().click({ timeout: 9000 });
const wait = async (predicate, ms = 6000) => {
  const start = Date.now();
  while (!predicate()) {
    if (Date.now() - start > ms) throw Error('Timeout ' + predicate.toString());
    await new Promise((resolve) => setTimeout(resolve, 40));
  }
};
async function page() {
  const context = await b.newContext({
    viewport: { width: 1440, height: 900 },
    permissions: ['microphone', 'clipboard-read', 'clipboard-write'],
  });
  const p = await context.newPage();
  p.setDefaultTimeout(9000);
  await p.addInitScript(() => {
    const Native = window.RTCPeerConnection;
    window.pcs = [];
    window.RTCPeerConnection = class extends Native {
      constructor(...args) {
        super(...args);
        window.pcs.push(this);
      }
    };
  });
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  p.on('websocket', (socket) =>
    socket.on('framereceived', ({ payload }) => {
      const msg = JSON.parse(payload);
      if (msg.state) states.set(p, msg.state);
      if (msg.error) notices.push(msg.error);
    }),
  );
  await p.goto(url);
  await click(p, 'language');
  await click(p, 'settings');
  await p.check('#skip');
  await p.locator('#effects').fill('19');
  await p.locator('#music').fill('0');
  await click(p, 'close');
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('nd-settings')).effects), 19);
  return p;
}
try {
  const a = await page(),
    c = await page(),
    watch = await page();
  await click(a, 'create');
  // This suite exercises private WebSocket rooms without public signalling.
  await a.uncheck('#crossPlay');
  await a.fill('#nick', 'A');
  await click(a, 'connect:create');
  await a.waitForSelector('.person');
  await click(a, 'config');
  await a.fill('#timer', '10');
  await click(a, 'apply');
  await wait(() => states.get(a)?.config.timer === 10);
  const code = states.get(a).code;
  await click(a, 'copy');
  assert.ok((await a.evaluate(() => navigator.clipboard.readText())).endsWith(code));
  for (const [p, name] of [
    [c, 'B'],
    [watch, 'Viewer'],
  ]) {
    await p.goto(url + '?room=' + code);
    await p.fill('#nick', name);
    if (p === watch) await p.check('#watch');
    await click(p, 'connect:join');
    await p.waitForSelector('.person');
  }
  await click(c, 'pick:token:8');
  await wait(() => states.get(a).people[1]?.token === 8);
  assert.equal(await a.locator(sel('pick:token:8')).isDisabled(), true);
  for (const guest of [c, watch]) assert.equal(await guest.locator(sel('fast')).count(), 0);
  await click(c, 'ready');
  await wait(() => states.get(a).people[1].ready);
  await click(a, 'fast');
  assert.match(await a.innerText('label[for="fastRounds"]'), /1–200/);
  await a.fill('#fastRounds', '2');
  await click(a, 'applyFast');
  await wait(() => [a, c, watch].every((p) => states.get(p).config.rounds === 2));
  assert.equal(states.get(a).config.timer, 10);
  assert.equal(states.get(a).people[1].ready, false);
  await c.waitForFunction(() => document.querySelector('.match-length').innerText.includes('2 rounds'));
  await click(a, 'ready');
  await click(c, 'ready');
  await click(a, 'start');
  await wait(() => states.get(watch)?.game);
  await a.waitForSelector('.board');
  await c.waitForSelector('.board');
  assert.equal(await watch.locator(sel('act:roll')).count(), 0);
  const perf = await a.evaluate(async () => {
    const samples = [];
    let prev = performance.now();
    for (let i = 0; i < 61; i++) {
      await new Promise((r) => requestAnimationFrame(r));
      const t = performance.now();
      samples.push(t - prev);
      prev = t;
    }
    const res = performance.getEntriesByType('resource');
    return {
      fps: Math.round(60000 / samples.slice(1).reduce((a, b) => a + b)),
      transfer: res.reduce((a, b) => a + b.transferSize, 0),
      timing: performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd,
    };
  });
  console.log('Chrome headless, reduced motion', perf);
  await a.fill('#message', 'Hello!');
  await c.waitForFunction(() => document.querySelector('#typing').textContent.includes('A'));
  await click(a, 'send');
  await c.waitForFunction(() => document.querySelector('#feed').textContent.includes('Hello!'));
  await click(a, 'voice');
  await click(c, 'voice');
  await wait(() => states.get(a).people.filter((p) => p.voice).length === 2);
  await a.waitForFunction(() => window.pcs.some((pc) => pc.connectionState === 'connected'));
  await c.waitForFunction(() => window.pcs.some((pc) => pc.connectionState === 'connected'));
  await click(a, 'mic');
  assert.ok(
    await a.evaluate(() => window.pcs.some((pc) => pc.getSenders().some((s) => s.track?.enabled === false))),
  );
  await click(a, 'mic');
  assert.ok(await a.evaluate(() => window.pcs.some((pc) => pc.getSenders().some((s) => s.track?.enabled))));
  await click(a, 'voice');
  await click(c, 'voice');
  await wait(() => states.get(a).people.every((p) => !p.voice));
  await a.waitForFunction(() => window.pcs.every((pc) => pc.connectionState === 'closed'));
  console.log('Chat, typing, voice opt-in and spectator passed');
  await wait(() => states.get(a).game.version === 1, 13000);
  assert.equal(states.get(a).game.rolls, 1);
  console.log('Server timeout rolled once');
  await a.reload();
  await wait(() => !states.get(c).people[0].online);
  assert.equal(states.get(c).host, states.get(c).people[1].uid);
  await click(a, 'continue');
  await a.waitForSelector('.board');
  await wait(() => states.get(c).people[0].online);
  console.log('Reconnection and host migration passed');
  const pages = [a, c];
  let raced = false;
  for (let k = 0; k < 60; k++) {
    const state = states.get(a).game;
    if (state.phase === 'over') break;
    const idx = state.auction?.next ?? state.trade?.to ?? state.turn;
    const p = pages[idx],
      op = state.trade
        ? 'reject'
        : {
            roll: 'roll',
            buy: state.players[idx].cash >= 2000 ? 'buy' : 'auction',
            auction: 'pass',
            end: 'end',
            travel: 'stay',
            jam: 'wait',
            card: 'draw',
          }[state.phase];
    if (op === 'roll' && !raced) {
      await p.locator(sel('act:roll')).evaluate((el) => {
        el.click();
        el.click();
      });
      raced = true;
    } else await click(p, 'act:' + op);
    await wait(() => [a, c, watch].every((x) => states.get(x).game.version > state.version));
    assert.deepEqual(states.get(a).game, states.get(c).game);
    assert.deepEqual(states.get(a).game, states.get(watch).game);
  }
  assert.ok(raced && notices.includes('stale'));
  assert.equal(states.get(a).game.phase, 'over');
  assert.equal(states.get(a).game.round, 2);
  await a.waitForSelector('dialog.results[open]');
  await c.waitForSelector('dialog.results[open]');
  assert.match(await c.innerText('dialog.results'), /2 rounds/);
  console.log('Simultaneous action rejected, online results match, turns', states.get(a).game.rolls);
  await click(c, 'lobby');
  await a.waitForSelector('.person');
  await Promise.all([a, c, watch].map((p) => p.context().close()));
  const d = await page();
  await click(d, 'local');
  await click(d, 'add');
  await click(d, 'pick:token:10');
  await click(d, 'start');
  await click(d, 'act:roll');
  const saved = await d.evaluate(() => localStorage.getItem('nd-save'));
  await d.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await d.waitForFunction(() => !!navigator.serviceWorker.controller);
  await d.context().setOffline(true);
  await d.reload();
  await click(d, 'continue');
  assert.equal(await d.evaluate(() => localStorage.getItem('nd-save')), saved);
  await d.waitForFunction(() => Array.from(document.images).every((i) => i.complete && i.naturalWidth));
  await d.waitForFunction(() => document.fonts.status === 'loaded');
  for (const [width, height] of [
    [320, 568],
    [375, 812],
    [412, 915],
    [1024, 768],
    [1366, 768],
    [1920, 1080],
    [1440, 900],
    [1280, 720],
    [768, 1024],
    [390, 844],
    [360, 740],
    [844, 390],
  ]) {
    await d.setViewportSize({ width, height });
    await d.waitForTimeout(140);
    const rect = await d.locator('.board').boundingBox();
    assert.ok(Math.abs(rect.width - rect.height) < 2 && rect.y >= 0 && rect.x >= 0, JSON.stringify(rect));
    assert.equal(await d.locator('.tile').count(), 40);
    assert.ok(await d.evaluate(() => document.body.scrollWidth <= innerWidth));
  }
  console.log('Save and resume, mobile layouts passed');
  assert.deepEqual(errors, []);
} finally {
  console.log('errors', errors, 'notices', notices);
  await b.close();
}
