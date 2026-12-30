import { build } from 'esbuild';
import { mkdir, cp, copyFile, readFile, writeFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const staticSite = process.argv.includes('--static');
const output = staticSite ? (process.env.PAGES_OUT || 'test-output/site') + '/' : 'dist/';
await mkdir(output, { recursive: true });
if (staticSite) await writeFile(output + '.nojekyll', '');
const bundle = await build({
  splitting: true,
  metafile: true,
  entryNames: 'app',
  chunkNames: '[name]-[hash]',
  entryPoints: ['./client.js'],
  define: { STATIC_SITE: JSON.stringify(staticSite) },
  external: ['./assets/*'],
  bundle: true,
  format: 'esm',
  minify: true,
  outdir: output,
  loader: { '.woff2': 'file', '.woff': 'empty' },
  assetNames: 'assets/[name]-[hash]',
  target: 'es2021',
});
await cp('assets', output + 'assets', { recursive: true, filter: (file) => !file.endsWith('title.webp') });
await copyFile('index.html', output + 'index.html');
for (const pkg of ['@fontsource/baloo-da-2', '@fontsource/lilita-one', '@fontsource/hind-siliguri', 'lucide'])
  await copyFile('node_modules/' + pkg + '/LICENSE', output + pkg.split('/').at(-1) + '-license.txt');
{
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
  ...Object.keys(bundle.metafile.outputs)
    .filter((f) => /\.(js|css)$/.test(f))
    .map((f) => f.split('/').at(-1)),
  ...(await readdir(output + 'assets'))
    .filter((name) => name !== 'title.webp')
    .map((name) => 'assets/' + name),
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
