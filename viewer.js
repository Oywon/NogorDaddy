// Orthographic miniature meshes. Depth-tested triangles, no GPU requirement.
// Coordinates are x, height, z. A model is built once per open viewer.
function miniature(id) {
  const faces = [];
  function solid(x, y, z, w, h, d, color, top = 1, n = 4) {
    const ring = (scale, height) =>
      Array.from({ length: n }, (_, i) => {
        const angle = ((i + 0.5) * 2 * Math.PI) / n,
          r = n === 4 ? Math.SQRT2 : 1;
        return [
          x + (r * scale * w * Math.cos(angle)) / 2,
          y + height,
          z + (r * scale * d * Math.sin(angle)) / 2,
        ];
      });
    const low = ring(1, 0),
      high = ring(top, h);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      faces.push({ color, points: [low[i], low[j], high[j], high[i]] });
    }
    if (top) faces.push({ color, points: high });
  }
  const lake = '#49bdc3',
    leaf = '#398455',
    brick = '#ae4933',
    gold = '#f4b543',
    cream = '#fce5ba',
    roof = '#346361',
    white = '#fff6da';
  const coast = [6, 7, 11, 12, 13, 14, 15, 16, 17, 21, 23].includes(id);
  const tree = (x, z, palm = false) => {
    solid(x, 0, z, 0.18, 1.1, 0.18, '#815129');
    if (palm)
      for (let i = 0; i < 6; i++)
        solid(
          x + Math.cos(i * 1.047) * 0.42,
          1,
          z + Math.sin(i * 1.047) * 0.42,
          0.65,
          0.35,
          0.64,
          i % 2 ? leaf : '#77aa43',
          0.2,
          6,
        );
    else solid(x, 0.6, z, 1.1, 1.25, 1.1, leaf, 0.32, 8);
  };
  const house = (x, z, c, h = 1) => {
    solid(x, 0, z, 1.35, h, 1, cream);
    solid(x, h, z, 1.65, 0.7, 1.35, c, 0.25);
    solid(x, 0, z + 0.515, 0.33, h * 0.7, 0.05, roof);
  };
  const boat = (x, z, c) => {
    solid(x, 0.04, z, 1.6, 0.35, 0.45, '#784b2e', 1.4, 6);
    solid(x, 0.4, z, 1, 0.54, 0.51, c, 0.75, 8);
  };
  const hill = (x, z, size, c) => solid(x, 0, z, size, size * 0.54, size, c, 0.23, 9);
  function dome(x, y, z, r, c) {
    for (let j = 0; j < 6; j++) {
      const lat = (j * Math.PI) / 12,
        next = lat + Math.PI / 12;
      const diameter = 2 * r * Math.cos(lat);
      solid(
        x,
        y + Math.sin(lat) * r,
        z,
        diameter,
        r * (Math.sin(next) - Math.sin(lat)),
        diameter,
        c,
        Math.cos(next) / Math.cos(lat),
        16,
      );
    }
  }
  solid(0, -0.62, 0, 10, 0.52, 7, '#c7894a');
  solid(0, -0.22, 0, 10.04, 0.1, 7.04, '#f6c271');
  solid(0, -0.1, 0, 10, 0.12, 7, coast ? lake : '#98c764');
  if (coast) {
    for (let i = 0; i < 13; i++) {
      solid(
        -4.5 + ((i * 3.45) % 9),
        0.024,
        2.4 + (i % 4) * 0.3,
        0.53,
        0.015,
        0.045,
        i % 3 ? '#95dfd9' : '#d3fdf5',
      );
    }
  }
  if ([0, 1, 2, 18, 19, 20].includes(id)) {
    const c = id === 0 ? '#eb8c95' : id === 2 ? '#d7a372' : brick;
    if (id === 19 || id === 18) {
      for (let k = 0; k < (id === 19 ? 5 : 2); k++) solid(0, k * 0.55, 0, 7 - k * 1.24, 0.56, 5 - k * 0.9, c);
      for (let k = -3; k < 4; k++) solid(k, 0.6, 2.3, 0.6, 0.5, 0.6, brick);
    } else {
      solid(0, 0, 0, 7, 1.9, 2.4, c);
      for (let i = -4; i <= 4; i++) {
        solid(i * 0.75, 0.14, 1.24, 0.39, 1.35, 0.12, roof);
        solid(i * 0.75 + 0.31, 0, 1.25, 0.12, 1.9, 0.2, cream);
      }
      solid(0, 1.9, 0, 7.25, 0.17, 2.55, cream);
      if (id === 20) {
        for (let i = -3; i <= 3; i++) for (const z of [-0.69, 0.1, 0.9]) dome(i, 2, z, 0.39, '#8d745d');
        for (const x of [-3.5, 3.5])
          for (const z of [-1.2, 1.2]) {
            solid(x, 0, z, 0.6, 2.45, 0.6, brick, 1, 10);
            dome(x, 2.45, z, 0.32, cream);
          }
      } else if (id === 2) {
        for (const i of [-2.5, 0, 2.5]) house(i, -0.1, brick, 2.65);
      } else {
        solid(0, 2, 0, 2, 0.72, 2, c);
        dome(0, 2.72, 0, 0.97, id === 0 ? '#90577a' : cream);
        for (const x of [-2.75, 2.75]) {
          solid(x, 0, 0, 1.6, 2.16, 2.95, c);
          for (const dx of [-0.45, 0, 0.45]) {
            solid(x + dx, 0.31, 1.49, 0.25, 1.38, 0.09, roof);
            solid(x + dx, 0.95, 1.54, 0.34, 0.12, 0.1, cream);
          }
          solid(x, 2.16, 0, 1.76, 0.13, 3.1, cream);
          if (id === 1) dome(x, 2.29, 0, 0.6, brick);
        }
        for (let j = 0; j < 6; j++) solid(0, j * 0.08, 2 - j * 0.11, 1.92, 0.08, 0.24, cream);
        solid(0, 3.72, 0, 0.12, 0.5, 0.12, gold);
        if (id === 0) solid(0, 0.04, 2.81, 10, 0.04, 1.36, lake);
        else solid(0, 0.05, 2.3, 1, 0.07, 2.3, lake);
      }
    }
    tree(-4, 1);
    tree(4, -1);
  } else if (id === 22) {
    for (let i = 0; i < 7; i++) solid(0, 0, i * 0.46 - 1.6, 1.6 + i * 0.71, 5 - i * 0.55, 0.48, '#ede4cd', 0);
    solid(0, 0.03, 2.6, 1.6, 0.03, 1.7, lake);
    tree(4, -1);
    tree(-4, -1);
  } else if (id === 4) {
    solid(0, 0.04, 0, 9, 0.03, 6, lake);
    for (let i = -1; i <= 1; i++) {
      const h = i ? 2.5 : 3.6;
      solid(i * 2.4, 0, 0, 2.3, h, 2.8, '#d1bda4', 1, i ? 8 : 4);
      // Inset circular facade openings
      const opening = Array.from({ length: 20 }, (_, j) => [
        i * 2.4 + 0.73 * Math.cos(j * 0.31416),
        h - 0.97 + 0.73 * Math.sin(j * 0.31416),
        1.42,
      ]);
      faces.push({ color: '#37494c', points: opening });
    }
  } else if ([3, 21, 23].includes(id)) {
    solid(0, 0.03, 0, 10, 0.04, 6.95, lake);
    for (let x = -4; x <= 4; x += 2) {
      solid(x, 0, 0, 0.38, 1.45, 1.1, cream);
      if (id === 21) for (let j = 0; j < 2; j++) solid(x + j - 0.5, 1.36, 0, 1, 0.85, 1.08, '#84939b', 0.16);
      if (id === 3 && x % 4 === 0) solid(x, 0.1, 2, 0.3, 1.5, 0.3, '#e6fbff', 0, 7);
    }
    const y = id === 21 ? 2.2 : 1.44;
    solid(0, y, 0, 10, 0.18, 1.34, roof);
    for (let i = -4; i <= 4; i++) solid(i, y + 0.18, 0, 0.49, 0.03, 0.067, white);
    for (const x of [-2.4, 0.6, 3.1]) {
      solid(x, y + 0.2, 0.32, 0.93, 0.29, 0.48, x > 0 ? gold : brick);
      solid(x, y + 0.49, 0.32, 0.62, 0.21, 0.44, '#bdeaf1', 0.75);
      for (const dx of [-0.29, 0.29]) solid(x + dx, y + 0.15, 0.57, 0.14, 0.16, 0.08, '#253334');
    }
    boat(-2, 2, cream);
  } else if (id === 5) {
    for (let i = -2; i <= 2; i++)
      solid(i * 1.65, 0, -1, 1.44, 2.1 + ((i * i + 2) % 3), 1.5, i % 2 ? cream : '#6a9fa8');
    solid(0, 0.03, 1, 10, 0.05, 1, roof);
    tree(2, 2);
    tree(-3, 2);
  } else if ([12, 13, 14, 15].includes(id)) {
    solid(-1, 0.02, -0.7, id === 14 ? 6 : 8, 0.25, 4.8, '#ffdf93', 0.94, 12);
    tree(-2, -1, true);
    tree(-3, 0.3, true);
    if (id === 13) for (let x = -2; x <= 2; x++) solid(x, 0, 1.6, 0.79, 0.65, 0.74, '#837065', 0.7, 7);
    else if (id === 14) boat(2.8, 1.9, cream);
    else
      for (const x of [-0.6, 1.6]) {
        solid(x, 0, 0.6, 0.08, 1.32, 0.08, brick);
        solid(x, 1.32, 0.6, 1.65, 0.43, 1.65, id === 12 ? '#ed5647' : gold, 0, 10);
      }
  } else if ([7, 16, 17].includes(id)) {
    for (let i = 0; i < 9; i++) tree(-4 + i, -2 + (i % 3) * 0.51);
    if (id === 17) for (let i = -1; i < 2; i++) boat(i * 2.7, 1 + (i % 2), i ? leaf : gold);
    else {
      tree(3, 1);
      tree(-4, 1);
      boat(-1, 2, id === 7 ? cream : gold);
      if (id === 16) {
        const black = '#3e3022';
        solid(2, 0.04, 0.8, 2.5, 0.23, 1.8, leaf, 1, 8);
        for (const x of [1.58, 2.4]) for (const z of [0.85, 1.18]) solid(x, 0.27, z, 0.16, 0.42, 0.15, gold);
        solid(2, 0.62, 1, 1.2, 0.52, 0.48, gold);
        for (let i = 0; i < 4; i++) solid(1.64 + i * 0.25, 0.73, 1, 0.11, 0.42, 0.51, black);
        solid(1.31, 0.84, 1, 0.56, 0.54, 0.55, gold);
        solid(1.25, 0.88, 1.29, 0.29, 0.18, 0.08, white);
        for (const x of [1.15, 1.45]) {
          solid(x, 1.17, 1.3, 0.07, 0.07, 0.05, black);
          solid(x, 1.38, 1, 0.15, 0.14, 0.13, black);
        }
      }
    }
  } else {
    for (let i = -1; i <= 1; i++) hill(i * 3, -1.48, 3.9 + ((id + i) % 3) * 0.72, i ? leaf : '#699845');
    if (id === 6)
      for (let x = -3; x < 4; x++) solid(x, 0.01, 0.7 + (x % 2), 0.8, 0.49, 0.6, '#adb6aa', 0.55, 8);
    if (id === 8) {
      for (let z = 0; z < 4; z++)
        for (let x = -4; x <= 4; x++)
          solid(x, 0.03, z * 0.84 + 0.31 * Math.sin(x), 0.99, 0.55, 0.67, z % 2 ? leaf : '#70aa39', 0.73);
      for (const x of [-2.4, 1.5]) {
        solid(x, 0.37, 2.7, 0.68, 0.84, 0.68, '#cb8749', 1.36, 9);
        solid(x, 1.21, 2.7, 0.93, 0.12, 0.93, gold, 1, 9);
        dome(x, 1.33, 2.7, 0.35, leaf);
      }
    }
    if (id === 9 || id === 10) {
      house(-1, 1, brick, id === 9 ? 1 : 1.8);
      house(1, 1, roof);
      tree(-3, 1);
    }
    if (id === 11) {
      boat(0, 2, gold);
      tree(-3, 1);
    }
  }
  return faces;
}
export function viewer(canvas, id) {
  const ctx = canvas.getContext('2d'),
    faces = miniature(id);
  const w = (canvas.width = 720),
    h = (canvas.height = 480);
  const pixels = ctx.createImageData(w, h),
    depth = new Float32Array(w * h);
  let angle = -0.48,
    zoom = 1;
  // The facade and its trim can intersect in screen space. Compare depth per
  // sample instead of sorting entire walls relative to smaller details.
  function triangle(a, b, c, colour) {
    const [ax, ay, az] = a,
      dx = b[0] - ax,
      dy = b[1] - ay,
      ex = c[0] - ax,
      ey = c[1] - ay;
    const det = dx * ey - dy * ex;
    if (Math.abs(det) < 0.01) return;
    const x0 = Math.max(0, Math.floor(Math.min(ax, b[0], c[0]))),
      x1 = Math.min(w - 1, Math.ceil(Math.max(ax, b[0], c[0])));
    const y0 = Math.max(0, Math.floor(Math.min(ay, b[1], c[1]))),
      y1 = Math.min(h - 1, Math.ceil(Math.max(ay, b[1], c[1])));
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const u = ((x - ax) * ey - (y - ay) * ex) / det,
          v = ((y - ay) * dx - (x - ax) * dy) / det;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const z = az + u * (b[2] - az) + v * (c[2] - az),
          i = y * w + x;
        if (z < depth[i]) continue;
        depth[i] = z;
        pixels.data[i * 4] = colour[0];
        pixels.data[i * 4 + 1] = colour[1];
        pixels.data[i * 4 + 2] = colour[2];
        pixels.data[i * 4 + 3] = 255;
      }
  }
  function draw() {
    const cos = Math.cos(angle),
      sin = Math.sin(angle),
      k = zoom * 51;
    depth.fill(-Infinity);
    pixels.data.fill(0);
    for (const { points, color } of faces) {
      const v = points.map(([x, y, z]) => {
        const d = x * sin + z * cos;
        return [360 + k * (x * cos - z * sin), 290 + k * (d * 0.54 - y * 0.84), d * 0.84 + y * 0.54];
      });
      const light = points.every((p) => p[1] === points[0][1])
        ? 1.06
        : 0.81 + 0.14 * Math.sin(Math.atan2(v[1][1] - v[0][1], v[1][0] - v[0][0]) * 2);
      const rgb = color
        .slice(1)
        .match(/../g)
        .map((c) => parseInt(c, 16) * light);
      for (let i = 1; i < v.length - 1; i++) triangle(v[0], v[i], v[i + 1], rgb);
    }
    ctx.putImageData(pixels, 0, 0);
  }
  canvas.adjust = (op, n) => {
    if (op === 'rotate') angle += n * 0.32;
    else zoom = Math.max(0.6, Math.min(2, zoom + n * 0.15));
    draw();
  };
  canvas.onpointerdown = (e) => canvas.setPointerCapture(e.pointerId);
  let queued = 0;
  canvas.onpointermove = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return;
    angle += e.movementX * 0.013;
    if (!queued)
      queued = requestAnimationFrame(() => {
        queued = 0;
        draw();
      });
  };
  canvas.onkeydown = (e) => {
    if (['ArrowLeft', 'ArrowRight'].includes(e.key)) canvas.adjust('rotate', e.key === 'ArrowLeft' ? -1 : 1);
  };
  draw();
}
