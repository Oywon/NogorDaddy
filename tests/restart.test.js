import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, unlinkSync, existsSync } from 'node:fs';
import { WebSocket } from 'ws';

test(
  'real WebSocket seats recover the acknowledged roll after server process restart',
  { timeout: 25000 },
  async (t) => {
    mkdirSync('test-output', { recursive: true });
    const file = 'test-output/' + crypto.randomUUID() + '.sqlite';
    let child;
    const sockets = [];
    async function stop() {
      if (child && child.exitCode === null && child.signalCode === null) {
        const closed = once(child, 'exit');
        child.kill();
        await closed;
      }
      for (const ws of sockets.splice(0)) ws.terminate();
    }
    t.after(async () => {
      await stop();
      if (existsSync(file)) unlinkSync(file);
    });
    async function start() {
      child = spawn(process.execPath, ['server.js'], {
        env: { ...process.env, HOST: '127.0.0.1', PORT: '0', ROOM_DB: file },
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'inherit'],
      });
      const [line] = await once(child.stdout, 'data', { signal: AbortSignal.timeout(7000) });
      return new URL(String(line).match(/http:[^\s]+/)[0]);
    }
    async function connect(url, payload) {
      const ws = new WebSocket('ws://' + url.host + '/room', { origin: url.origin });
      sockets.push(ws);
      const inbox = [];
      ws.on('message', (msg) => inbox.push(JSON.parse(msg)));
      await once(ws, 'open');
      const send = (msg) => ws.send(JSON.stringify(msg));
      async function wait(test) {
        const deadline = Date.now() + 3500;
        while (Date.now() < deadline) {
          const result = inbox.find(test);
          if (result) return result;
          await new Promise((resolve) => setTimeout(resolve, 15));
        }
        assert.fail('Expected room update was not received');
      }
      send(payload);
      const { welcome } = await wait((m) => m.welcome);
      return { send, wait, welcome };
    }
    const url = await start();
    const a = await connect(url, { type: 'create', name: 'A' });
    const code = a.welcome.code;
    const b = await connect(url, { type: 'join', name: 'B', code });
    a.send({ type: 'ready' });
    b.send({ type: 'ready' });
    await a.wait((m) => m.state?.people.length === 2 && m.state.people.every((p) => p.ready));
    a.send({ type: 'start' });
    const { state } = await a.wait((m) => m.state?.game);
    const current = [a, b][state.game.turn];
    current.send({
      type: 'action',
      version: 0,
      action: { op: 'roll' },
      actionId: state.matchId + '-0-' + current.welcome.uid,
    });
    const { state: rolled } = await b.wait((m) => m.state?.game?.version === 1);
    await stop();
    const restarted = await start();
    for (const original of [b, a]) {
      const recovered = await connect(restarted, { type: 'resume', code, secret: original.welcome.secret });
      const { state: restored } = await recovered.wait((m) => m.state);
      assert.equal(restored.host, b.welcome.uid);
      assert.equal(restored.matchId, rolled.matchId);
      assert.deepEqual(restored.game, rolled.game);
    }
  },
);
