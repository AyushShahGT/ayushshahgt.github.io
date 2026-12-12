// Original 16x16 block textures, generated from a seeded random number
// generator so they look the same on every build. Used both by the 3D scene
// (as canvas textures) and by CSS (as SVG data URIs).
export type Tex = { size: number; px: (string | null)[] };

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function make(seed: number, fn: (x: number, y: number, r: () => number) => string | null, size = 16): Tex {
  const r = rng(seed);
  const px: (string | null)[] = [];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) px.push(fn(x, y, r));
  return { size, px };
}


// Tileable smooth noise on a 16x16 grid, so colour changes come in soft
// patches instead of single-pixel speckle (a cleaner, modern look).
function smoothNoise(seed: number, cell = 4) {
  const r = rng(seed);
  const g = 16 / cell;
  const grid = Array.from({ length: g * g }, () => r());
  const at = (x: number, y: number) => grid[((y + g) % g) * g + ((x + g) % g)];
  const sm = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const fx = x / cell, fy = y / cell, xi = Math.floor(fx), yi = Math.floor(fy);
    const tx = sm(fx - xi), ty = sm(fy - yi);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
  };
}

/** Three-tone texture: mostly `base`, with soft lighter and darker patches. */
function tones(seed: number, [dark, base, light]: [string, string, string], lo = 0.36, hi = 0.64) {
  const n1 = smoothNoise(seed, 4), n2 = smoothNoise(seed + 1, 2);
  return (x: number, y: number) => {
    const v = 0.75 * n1(x, y) + 0.25 * n2(x, y);
    return v < lo ? dark : v > hi ? light : base;
  };
}

/** Pick one of `pal` (dark to light) from a value in 0..1. */
const shade = (pal: string[], v: number) => pal[Math.max(0, Math.min(pal.length - 1, Math.floor(v * pal.length)))];

/** Crisp per-pixel shading: a soft base pattern plus pixel jitter, quantised to a small palette. */
function crisp(seed: number, pal: string[], jitter = 0.45, cell = 2) {
  const n = smoothNoise(seed, cell), n2 = smoothNoise(seed + 7, 8);
  const r = rng(seed + 3);
  return (x: number, y: number) => shade(pal, (1 - jitter) * (0.65 * n(x, y) + 0.35 * n2(x, y)) + jitter * r());
}

const GRASS = ['#3f7428', '#4b8530', '#579638', '#63a540', '#74b84d'];
const DIRT = ['#5c3f2a', '#6d4c33', '#7b583c', '#8a6646', '#9a7552'];
const STONE = ['#5f5f62', '#6e6e71', '#7b7b7e', '#88888b', '#959598'];

export const grassTop = () => make(11, crisp(11, GRASS));

export const dirt = () => {
  const f = crisp(12, DIRT, 0.5);
  return make(12, (x, y, r) => (r() < 0.03 ? '#a89a88' : f(x, y)));
};

export const grassSide = () => {
  const r = rng(13);
  // jagged grass overhang: 2-4 pixels deep, with a darker edge pixel under it
  const depth = Array.from({ length: 16 }, () => 2 + Math.floor(r() * 3));
  const g = crisp(14, GRASS);
  const d = dirt();
  return make(14, (x, y) => {
    if (y < depth[x]) return g(x, y);
    if (y === depth[x] && x % 3 !== 0) return '#3a6e25';
    return d.px[y * 16 + x];
  });
};

export const stone = () => {
  const f = crisp(15, STONE, 0.35, 4);
  const cracks = new Set(['3,4', '4,4', '5,5', '11,9', '12,9', '12,10', '7,13', '8,12', '1,10']);
  return make(15, (x, y) => (cracks.has(`${x},${y}`) ? '#535356' : f(x, y)));
};

/** Cobblestone: three staggered rows of rounded stones with dark gaps, lit from the top-left. */
export const cobble = () => {
  // [x, width] per stone, per row; rows are [y, height]. Widths + 1px gaps add up to 16 so it tiles.
  const rows: [number, number, [number, number][]][] = [
    [0, 6, [[0, 5], [6, 4], [11, 4]]],
    [7, 4, [[2, 4], [7, 6], [14, 3]]],
    [12, 3, [[1, 6], [8, 5], [14, 2]]],
  ];
  const TONES = ['#6c6c6f', '#78787b', '#858588', '#919194'];
  const r = rng(30);
  const grid: (string | null)[] = Array(256).fill('#3d3d40');
  for (const [y0, hh, stones] of rows) for (const [x0, ww] of stones) {
    const tone = Math.floor(r() * 3) + 1;
    for (let dy = 0; dy < hh; dy++) for (let dx = 0; dx < ww; dx++) {
      const corner = (dx === 0 || dx === ww - 1) && (dy === 0 || dy === hh - 1);
      if (corner && ww > 2 && hh > 2) continue;
      const edge = dx === 0 || dy === 0 || dx === ww - 1 || dy === hh - 1;
      if (edge && r() < 0.18) continue; // chipped, uneven edges
      const x = (x0 + dx) % 16, y = y0 + dy;
      let c: string;
      if (dy === 0 || dx === 0) c = '#a3a3a6';
      else if (dy === hh - 1 || dx === ww - 1) c = '#57575a';
      else c = TONES[Math.max(0, Math.min(3, tone + (r() < 0.25 ? -1 : r() < 0.15 ? 1 : 0)))];
      grid[y * 16 + x] = c;
    }
  }
  return { size: 16, px: grid };
};

/** Wooden planks: four boards with seams and grain. */
export const planks = (dark = false) => {
  const r = rng(dark ? 41 : 40);
  const P = dark ? ['#5a3f24', '#654829', '#70512f', '#7b5a35'] : ['#8f6b3c', '#9c7743', '#a8824b', '#b48d53'];
  const seamCol = [3, 11, 7, 14].map((c) => (c + Math.floor(r() * 2)) % 16);
  const grain = Array.from({ length: 16 }, () => Array.from({ length: 16 }, () => r()));
  return make(dark ? 41 : 40, (x, y) => {
    const board = Math.floor(y / 4), row = y % 4;
    if (row === 3) return dark ? '#3d2a18' : '#6b4f2b';
    if (x === seamCol[board]) return dark ? '#46301c' : '#77592f';
    if (row === 0) return P[3];
    const g = grain[y][x];
    return g < 0.15 ? P[0] : g < 0.55 ? P[1] : P[2];
  });
};

export const sand = () => make(16, crisp(16, ['#c9b27b', '#d4bd86', '#dcc690', '#e4cf9b'], 0.4));

export const logSide = () => {
  const r = rng(17);
  const P = ['#3f2d1b', '#4d3822', '#5b432a', '#6a4f32'];
  const col = Array.from({ length: 16 }, () => 1 + Math.floor(r() * 3));
  return make(18, (x, y, r2) => {
    // vertical bark ridges with short dark furrows
    if (x % 5 === 2 && r2() < 0.7) return P[0];
    const v = col[x] + (r2() < 0.15 ? -1 : r2() < 0.1 ? 1 : 0);
    return P[Math.max(0, Math.min(3, v))];
  });
};

export const logTop = () => make(19, (x, y, r) => {
  const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
  if (d > 6.5) return r() < 0.5 ? '#4d3822' : '#5b432a';
  const ring = Math.floor(d);
  return ring % 2 === 0 ? (r() < 0.15 ? '#9c7a4a' : '#a8875a') : (r() < 0.15 ? '#b39366' : '#bc9c6c');
});

export const leaves = () => {
  const f = crisp(20, ['#1f4d16', '#2a5f1e', '#356f26', '#41802f'], 0.55);
  const holes = smoothNoise(25, 2);
  const r = rng(26);
  return make(20, (x, y) => (holes(x, y) < 0.22 || r() < 0.06 ? null : f(x, y)));
};

/** Lava: hot swirls from a pair of interfering waves. */
export const lava = () => {
  const P = ['#b93a0c', '#d4500e', '#e86a12', '#f58b1d', '#fbb03b', '#ffd86a'];
  const r = rng(27);
  return make(27, (x, y) => {
    const a = (x / 16) * Math.PI * 2, b = (y / 16) * Math.PI * 2;
    const v = (Math.sin(a * 2 + Math.sin(b) * 1.5) + Math.cos(b * 2 + Math.sin(a * 2) * 1.2)) / 4 + 0.5;
    return shade(P, v * 0.9 + r() * 0.12);
  });
};

export const moon = () => make(21, (x, y, r) => {
  if (x < 2 || y < 2 || x > 13 || y > 13) return null;
  const crater = (x - 5) ** 2 + (y - 6) ** 2 < 3 || (x - 10) ** 2 + (y - 10) ** 2 < 2 || (x === 10 && y === 5);
  return crater ? '#b9bdc9' : r() < 0.2 ? '#d9dce5' : '#eef0f5';
});

/** Dark stone bricks for backgrounds: 8x4 bricks with an offset every other row. */
export const darkBricks = () => {
  const f = tones(22, ['#272730', '#2c2c36', '#32323d']);
  return make(22, (x, y, r) => {
  const row = Math.floor(y / 4);
  const bx = (x + (row % 2) * 4) % 8;
  if (y % 4 === 3 || bx === 7) return '#121217';
  if (y % 4 === 0 || bx === 0) return r() < 0.8 ? '#383844' : '#34343f';
  return f(x, y);
  });
};

/** Rough dark stone for header/footer bars. */
export const darkStone = () => {
  const f = tones(23, ['#1b1b21', '#1f1f26', '#24242c']);
  return make(23, (x, y) => f(x, y));
};

/** Render a texture as an SVG data URI for CSS backgrounds. */
export function toDataUri(t: Tex): string {
  let rects = '';
  t.px.forEach((c, i) => {
    if (c) rects += `<rect x="${i % t.size}" y="${Math.floor(i / t.size)}" width="1" height="1" fill="${c}"/>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${t.size} ${t.size}" shape-rendering="crispEdges">${rects}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
