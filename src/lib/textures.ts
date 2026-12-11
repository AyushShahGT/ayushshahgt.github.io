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

const pick = (r: () => number, pal: string[], weights?: number[]) => {
  if (!weights) return pal[Math.floor(r() * pal.length)];
  let v = r() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pal.length; i++) { v -= weights[i]; if (v <= 0) return pal[i]; }
  return pal[pal.length - 1];
};

const GRASS = ['#3d7a2b', '#468a32', '#509638', '#36702a', '#5aa340'];
const DIRT = ['#5e3f26', '#6c4a2e', '#7a5636', '#523621', '#866040'];
const STONE = ['#6c6d72', '#77787d', '#626368', '#808186', '#5a5b60'];

export const grassTop = () => make(11, (_x, _y, r) => pick(r, GRASS, [3, 4, 2, 2, 1]));

export const dirt = () => make(12, (_x, _y, r) =>
  r() < 0.04 ? '#8b8780' : pick(r, DIRT, [3, 4, 2, 2, 1]));

export const grassSide = () => {
  const r = rng(13);
  const depth = Array.from({ length: 16 }, () => 2 + Math.floor(r() * 3));
  const d = dirt();
  return make(14, (x, y, r2) => (y < depth[x] ? pick(r2, GRASS, [3, 4, 2, 2, 1]) : d.px[y * 16 + x]));
};

export const stone = () => make(15, (x, y, r) => {
  // a few darker cracks along diagonals
  if ((x * 7 + y * 3) % 17 === 0 && r() < 0.6) return '#4c4d52';
  return pick(r, STONE, [3, 3, 3, 1, 1]);
});

export const sand = () => make(16, (_x, _y, r) => pick(r, ['#c9b27a', '#d4be86', '#bfa66e', '#dac690'], [3, 3, 2, 1]));

export const logSide = () => {
  const r = rng(17);
  const col = Array.from({ length: 16 }, () => pick(r, ['#4b3420', '#5a4029', '#3f2b1a', '#634630']));
  return make(18, (x, _y, r2) => (r2() < 0.18 ? '#33231a' : col[x]));
};

export const logTop = () => make(19, (x, y, r) => {
  const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
  if (d > 6.5) return pick(r, ['#4b3420', '#3f2b1a']);
  const ring = Math.floor(d) % 2 === 0;
  return ring ? (r() < 0.2 ? '#a07e4e' : '#b08d5a') : (r() < 0.2 ? '#8a6a40' : '#977548');
});

export const leaves = () => make(20, (_x, _y, r) =>
  r() < 0.16 ? null : pick(r, ['#24501d', '#2d5e24', '#1e4518', '#356b2a'], [3, 3, 2, 1]));

export const moon = () => make(21, (x, y, r) => {
  if (x < 2 || y < 2 || x > 13 || y > 13) return null;
  const crater = (x - 5) ** 2 + (y - 6) ** 2 < 3 || (x - 10) ** 2 + (y - 10) ** 2 < 2 || (x === 10 && y === 5);
  return crater ? '#b9bdc9' : r() < 0.2 ? '#d9dce5' : '#eef0f5';
});

/** Dark stone bricks for backgrounds: 8x4 bricks with an offset every other row. */
export const darkBricks = () => make(22, (x, y, r) => {
  const row = Math.floor(y / 4);
  const bx = (x + (row % 2) * 4) % 8;
  if (y % 4 === 3 || bx === 7) return '#121217';
  if (y % 4 === 0 || bx === 0) return r() < 0.5 ? '#3a3a46' : '#363642';
  return pick(r, ['#2c2c36', '#292932', '#30303b', '#25252e'], [3, 3, 2, 2]);
});

/** Rough dark stone for header/footer bars. */
export const darkStone = () => make(23, (_x, _y, r) =>
  pick(r, ['#1d1d24', '#212129', '#19191f', '#25252e'], [3, 3, 2, 1]));

/** Render a texture as an SVG data URI for CSS backgrounds. */
export function toDataUri(t: Tex): string {
  let rects = '';
  t.px.forEach((c, i) => {
    if (c) rects += `<rect x="${i % t.size}" y="${Math.floor(i / t.size)}" width="1" height="1" fill="${c}"/>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${t.size} ${t.size}" shape-rendering="crispEdges">${rects}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
