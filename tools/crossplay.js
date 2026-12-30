import { execFileSync } from 'node:child_process';
const env = { ...process.env, PAGES_OUT: 'test-output/site', ROOM_DB: ':memory:' };
delete env.PEER_CLOUD;
delete env.PAGES_URL;
delete env.NODE_URL;
const run = (args) => execFileSync(process.execPath, args, { stdio: 'inherit', windowsHide: true, env });
run(['build.js', '--static']);
for (const side of ['', 'host', 'guest']) {
  env.NODE_SIDE = side;
  run(['tests/pages.js']);
}
