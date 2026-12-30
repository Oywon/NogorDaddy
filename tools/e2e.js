import { spawn } from 'node:child_process';
import { once } from 'node:events';
process.env.HOST = '127.0.0.1';
process.env.PORT = '0';
process.env.ROOM_DB = ':memory:';
const server = (await import('../server.js')).default;
if (!server.listening) await once(server, 'listening');
process.env.PORT = String(server.address().port);
try {
  const files = process.argv.slice(2);
  for (const file of files.length ? files : ['browser', 'play', 'flows', 'screens']) {
    if (!['browser', 'play', 'flows', 'screens'].includes(file)) throw Error('Unknown suite');
    const child = spawn(process.execPath, ['tests/' + file + '.js'], { stdio: 'inherit', windowsHide: true });
    const [status] = await once(child, 'exit');
    if (status !== 0) throw Error(file + ' failed');
  }
} finally {
  server.close();
}
