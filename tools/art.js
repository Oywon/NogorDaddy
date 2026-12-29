import sharp from 'sharp';
import fs from 'node:fs';
const source = (name) => sharp('.private/' + name + '.png');
for (const k of ['river', 'menu'])
  await source(k)
    .webp({ quality: 87 })
    .toFile('assets/' + k + '.webp');
for (const [sheet, prefix, cols, ys] of [
  ['events', 'e', 2, [0, 164, 330]],
  ['title', 'title', 1, [0, 360]],
  ['shops', 's', 4, [0, 123, 238, 360]],
  ['land', 'l', 6, [0, 91, 181, 269, 360]],
  ['pieces', 'p', 6, [0, 96, 191, 285, 377, 458, 540]],
]) {
  const { width, height } = await source(sheet).metadata();
  let i = 0;
  for (let r = 1; r < ys.length; r++)
    for (let c = 0; c < cols; c++) {
      const top = Math.round((height * ys[r - 1]) / ys.at(-1)),
        bottom = Math.round((height * ys[r]) / ys.at(-1)),
        w = width / cols,
        h = bottom - top;
      const data = await source(sheet)
        .extract({ top, left: c * w, width: w, height: h })
        .ensureAlpha()
        .raw()
        .toBuffer();
      // Remove only white connected to the sprite boundary
      const q = [];
      for (let y = 0; y < h; y++) q.push(y * w, (y + 1) * w - 1);
      for (let x = 0; x < w; x++) q.push(x, (h - 1) * w + x);
      while (q.length) {
        const n = q.pop(),
          p = n * 4;
        if (!data[p + 3] || Math.min(data[p], data[p + 1], data[p + 2]) < (cols === 1 ? 223 : 211)) continue;
        data[p + 3] = 0;
        q.push(n - 1, n + 1, n - w, n + w);
      }
      let name = prefix + (cols === 1 ? '' : i++);
      let icon = sharp(data, { raw: { width: w, height: h, channels: 4 } }).trim({ threshold: 6 });
      await icon
        .clone()
        .resize({ width: cols === 1 ? 1050 : 260, withoutEnlargement: true })
        .webp({ quality: 91 })
        .toFile('assets/' + name + '.webp');
      if (cols > 1)
        await icon
          .resize(108, 108, { fit: 'inside' })
          .webp({ quality: 82 })
          .toFile('assets/' + name + '-mini.webp');
    }
}
