import assert from 'node:assert/strict';
import { once } from 'node:events';
import express from 'express';
import { chromium } from 'playwright';

const app = express();
app.use('/NogorDaddy', express.static(process.env.PAGES_OUT || 'test-output/site'));
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const url = process.env.PAGES_URL || 'http://127.0.0.1:' + server.address().port + '/NogorDaddy/';
const nodeSide = process.env.NODE_SIDE;
let nodeServer,
  nodeUrl = process.env.NODE_URL;
if (nodeSide && !nodeUrl) {
  process.env.ROOM_DB = ':memory:';
  process.env.PORT = '0';
  process.env.HOST = '127.0.0.1';
  nodeServer = (await import('../server.js')).default;
  if (!nodeServer.listening) await once(nodeServer, 'listening');
  nodeUrl = 'http://127.0.0.1:' + nodeServer.address().port + '/';
}
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--use-fake-device-for-media-stream'],
});
const peers = new Map(),
  errors = [];
const click = (p, key) =>
  p
    .locator('[data-do="' + key + '"]:visible')
    .first()
    .click();
async function player(link = url, mobile = false) {
  const p = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 768 },
    reducedMotion: 'reduce',
    // Local signalling uses host ICE candidates, which Chrome otherwise masks.
    permissions: process.env.PEER_CLOUD ? [] : ['microphone'],
    serviceWorkers: 'block',
  });
  p.on('pageerror', (error) => errors.push(error.message));
  p.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text());
  });
  p.setDefaultTimeout(process.env.PEER_CLOUD ? 26000 : 10000);
  if (!process.env.PEER_CLOUD) {
    // Forward signalling locally. Chrome still establishes real WebRTC data channels.
    await p.routeWebSocket('wss://0.peerjs.com/**', (socket) => {
      const src = new URL(socket.url()).searchParams.get('id');
      peers.set(src, socket);
      socket.onClose(() => peers.delete(src));
      socket.onMessage((raw) => {
        const msg = JSON.parse(raw);
        if (msg.type === 'HEARTBEAT') return;
        const dest = peers.get(msg.dst);
        if (dest) dest.send(JSON.stringify({ ...msg, src }));
        else socket.send(JSON.stringify({ type: 'EXPIRE', src: msg.dst }));
      });
      socket.send(JSON.stringify({ type: 'OPEN' }));
    });
  }
  await p.goto(link);
  return p;
}

try {
  const a = await player(nodeSide === 'host' ? nodeUrl : url);
  await click(a, 'create');
  if (nodeSide === 'host') await a.check('#crossPlay');
  await a.fill('#nick', 'Host');
  await click(a, 'connect:create');
  const code = await a.locator('.invite strong').innerText();
  assert.match(code, /^[0-9A-F]{8}$/);
  if (nodeSide === 'host') await a.waitForSelector('#shareStatus[data-status="ready"]');
  await click(a, 'fast');
  await a.fill('#fastRounds', '১');
  await click(a, 'applyFast');
  await a.waitForFunction(() => document.querySelector('.match-length b').innerText === '১ রাউন্ড');
  await a.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await click(a, 'copyCode');
  assert.equal(await a.inputValue('#link'), code);
  await click(a, 'close');
  await click(a, 'copy');
  const invite = await a.inputValue('#link');
  const inviteBase = nodeSide === 'host' ? 'https://oywon.github.io/NogorDaddy/' : url;
  assert.equal(invite, inviteBase + '?room=' + code);
  await click(a, 'close');
  const b = await player(nodeSide === 'guest' ? nodeUrl : url, true);
  await click(b, 'join');
  if (nodeSide === 'guest') await b.check('#crossPlay');
  await b.fill('#nick', 'Guest');
  await b.press('#nick', 'Enter');
  assert.equal(await b.evaluate(() => document.activeElement.id), 'code');
  await b.fill('#code', '1234');
  await click(b, 'connect:join');
  assert.match(await b.innerText('#connectStatus'), /৮ অক্ষর|8-character/);
  await b.fill('#code', ' ০১ab-২৩cd ');
  assert.equal(await b.inputValue('#code'), '01AB23CD');
  if (!process.env.PEER_CLOUD) {
    // An unavailable host should leave a visible message and allow another attempt.
    await b.fill('#code', code === 'FFFFFFFF' ? '00000000' : 'FFFFFFFF');
    await click(b, 'connect:join');
    await b.waitForSelector('#connectStatus:not(:empty)');
    assert.match(await b.innerText('#connectStatus'), /রুম পাওয়া যায়নি|Room not found/);
    assert.ok(await b.locator('#code').isEnabled());
  }
  await b.fill('#code', invite);
  assert.equal(await b.inputValue('#code'), code);
  await b.fill('#code', '');
  await b.locator('#code').pressSequentially(code.toLowerCase());
  if (process.env.PEER_CLOUD) await click(b, 'connect:join');
  else await b.press('#code', 'Enter');
  await a.locator('.person').nth(1).waitFor();
  await b.waitForSelector('.person');
  assert.equal(await a.locator('.person').count(), 2);
  const extra = await player(url + '?room=' + code);
  assert.equal(await extra.inputValue('#code'), code);
  await extra.fill('#nick', 'Third');
  await click(extra, 'connect:join');
  if (nodeSide === 'host') {
    await b.locator('.person').nth(2).waitFor();
    await extra.locator('.person').nth(2).waitFor();
    await click(extra, 'leave');
    await click(extra, 'exit');
    await a.locator('.person').nth(2).waitFor({ state: 'detached' });
  } else {
    await extra.waitForSelector('#connectStatus:not(:empty)');
    assert.match(await extra.innerText('#connectStatus'), /আসন খালি নেই|Room full/);
  }
  await extra.close();
  await click(a, 'ready');
  await click(b, 'ready');
  await click(a, 'start');
  await b.waitForSelector('.board');
  await a.waitForSelector('.board');
  const [first, second] = (await a.locator('[data-do="act:roll"]').count()) ? [a, b] : [b, a];
  assert.equal(await second.locator('[data-do="act:roll"]').count(), 0);
  await click(first, 'act:roll');
  await b.waitForSelector('.score');
  assert.equal(await a.innerText('.score'), await b.innerText('.score'));
  await a.fill('#message', 'Hello friend');
  await click(a, 'send');
  await b.waitForFunction(() => document.querySelector('#feed').textContent.includes('Hello friend'));
  await b.reload();
  await click(b, 'continue');
  await b.waitForSelector('.board');
  assert.equal(await a.innerText('.score'), await b.innerText('.score'));
  // Resolve the random landing (buy, draw, stay or pay) before ending a turn.
  async function finishTurn(page) {
    for (let i = 0; i < 6; i++) {
      const action = page.locator('.decision [data-do^="act:"]').first();
      const key = await action.getAttribute('data-do');
      await action.click();
      if (key === 'act:end') return;
      await page.waitForFunction(
        (prev) => document.querySelector('.decision [data-do^="act:"]')?.dataset.do !== prev,
        key,
      );
    }
    assert.fail('Turn did not end');
  }
  await finishTurn(first);
  await click(second, 'act:roll');
  const name = second === b ? 'Guest' : 'Host';
  for (const p of [a, b])
    await p.waitForFunction((name) => document.querySelector('.subtitle').innerText.includes(name), name);
  assert.equal(await a.innerText('.score'), await b.innerText('.score'));
  await finishTurn(second);
  const result = 'dialog.results[open] h2';
  assert.equal(await a.innerText(result), await b.innerText(result));
  assert.deepEqual(errors, []);
  console.log(
    nodeSide ? 'Node ' + nodeSide + ' and Pages' : 'Pages only',
    '— manual code, pasted invite, link, capacity, chat, guest resume and both turns passed.',
  );
} finally {
  for (const p of browser.contexts().flatMap((c) => c.pages()))
    console.log(
      'Last notice:',
      await p
        .locator('dialog[open] #connectStatus, body > #toast')
        .first()
        .textContent({ timeout: 1000 })
        .catch(() => ''),
    );
  console.log('Page errors:', errors);
  await browser.close();
  nodeServer?.close();
  server.close();
}
