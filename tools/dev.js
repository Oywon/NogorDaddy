import { spawn } from 'node:child_process';
import { once } from 'node:events';

// Reuse the local preview so running dev twice keeps active rooms intact.
const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || '127.0.0.1';
const browserHost = host === '0.0.0.0' ? '127.0.0.1' : host === '::' ? '::1' : host;
const url = new URL('http://127.0.0.1/');
url.hostname = browserHost.includes(':') ? `[${browserHost}]` : browserHost;
url.port = String(port);

const existing =
  port &&
  (await fetch(url, {
    redirect: 'manual',
    signal: AbortSignal.timeout(1500),
  }).catch(() => null));

if (existing?.ok && (await existing.text()).includes('<title>Nogorpoti')) {
  console.log(`Nogorpoti already running at ${url.href}`);
} else {
  if (existing) process.env.PORT = '0';
  const { default: server } = await import('../server.js');
  if (!server.listening) await once(server, 'listening');
  url.port = String(server.address().port);
}

if (process.env.BROWSER !== 'none') {
  const [command, ...args] =
    process.platform === 'win32'
      ? ['rundll32.exe', 'url.dll,FileProtocolHandler']
      : [process.platform === 'darwin' ? 'open' : 'xdg-open'];
  const browser = spawn(command, [...args, url.href], { stdio: 'ignore', windowsHide: true });
  const manual = () => console.log(`Open ${url.href} in your browser.`);
  browser.on('error', manual);
  browser.on('exit', (code) => {
    if (code) manual();
  });
}
