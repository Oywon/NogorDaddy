import { build } from 'esbuild';
import { mkdir, cp, copyFile, readFile, writeFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const staticSite = process.argv.includes('--static');
const output = staticSite ? 'dist-pages/' : 'dist/';
await mkdir(output, { recursive: true });
if (staticSite) await writeFile(output + '.nojekyll', '');
await build({
  entryPoints: ['./client.js'],
  define: { STATIC_SITE: JSON.stringify(staticSite) },
  external: ['./assets/*'],
  bundle: true,
  format: 'esm',
  minify: true,
  outfile: output + 'app.js',
  loader: { '.woff2': 'file', '.woff': 'empty' },
  assetNames: 'assets/[name]-[hash]',
  target: 'es2021',
});
await cp('assets', output + 'assets', { recursive: true });
await copyFile('index.html', output + 'index.html');
for (const pkg of ['@fontsource/baloo-da-2', '@fontsource/lilita-one', '@fontsource/hind-siliguri', 'lucide'])
  await copyFile('node_modules/' + pkg + '/LICENSE', output + pkg.split('/').at(-1) + '-license.txt');
if (staticSite) {
  const packages = [
    'peerjs',
    'peerjs-js-binarypack',
    'eventemitter3',
    '@msgpack/msgpack',
    'webrtc-adapter',
    'sdp',
  ];
  const notices = await Promise.all(
    packages.map(async (pkg) => {
      const file = pkg === 'webrtc-adapter' ? 'LICENSE.md' : 'LICENSE';
      return pkg + '\n' + (await readFile('node_modules/' + pkg + '/' + file, 'utf8'));
    }),
  );
  await writeFile(output + 'peerjs-license.txt', notices.join('\n\n'));
}
const files = [
  'index.html',
  'app.js',
  'app.css',
  ...(await readdir(output + 'assets')).map((name) => 'assets/' + name),
];
const service = await readFile('offline.js', 'utf8');
const digest = createHash('sha256').update(service);
for (const file of files) digest.update(file).update(await readFile(output + file));
await writeFile(
  output + 'offline.js',
  'const CACHE="nogor-daddy-' +
    digest.digest('hex').slice(0, 16) +
    '", FILES=' +
    JSON.stringify(files) +
    ';\n' +
    service,
);
