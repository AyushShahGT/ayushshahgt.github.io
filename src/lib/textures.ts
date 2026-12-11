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

const GRASS: [string, string, string] = ['#3f7d2e', '#4a8c35', '#56993d'];
const DIRT: [string, string, string] = ['#5f4029', '#6d4b30', '#7a5738'];

export const grassTop = () => {
  const f = tones(11, GRASS);
  return make(11, (x, y) => f(x, y));
};

export const dirt = () => {
  const f = tones(12, DIRT);
  return make(12, (x, y, r) => (r() < 0.025 ? '#857a6e' : f(x, y)));
};

export const grassSide = () => {
  const r = rng(13);
  // a clean grass lip, 3 pixels deep with a few 1-pixel drips
  const depth = Array.from({ length: 16 }, () => 3 + (r() < 0.3 ? 1 : 0));
  const g = tones(14, GRASS);
  const d = dirt();
  return make(14, (x, y) => (y < depth[x] ? g(x, y) : d.px[y * 16 + x]));
};

export const stone = () => {
  const f = tones(15, ['#68696e', '#76777c', '#838489']);
  // a couple of soft darker seams
  return make(15, (x, y) => ((x + 2 * y) % 13 === 0 && y % 5 !== 0 ? '#5f6065' : f(x, y)));
};

export const sand = () => {
  const f = tones(16, ['#c8b07a', '#d3bc87', '#ddc893']);
  return make(16, (x, y) => f(x, y));
};

export const logSide = () => {
  const r = rng(17);
  // vertical bark with long streaks rather than per-pixel noise
  const col = Array.from({ length: 16 }, (_, x) => (x % 4 === 1 ? '#3f2b1a' : r() < 0.5 ? '#5a4029' : '#4f3823'));
  return make(18, (x, y, r2) => (r2() < 0.06 && x % 4 !== 1 ? '#45301e' : col[x]));
};

export const logTop = () => make(19, (x, y) => {
  const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
  if (d > 6.5) return '#4f3823';
  return Math.floor(d) % 3 === 0 ? '#9a7748' : '#ad8a58';
});

export const leaves = () => {
  const f = tones(20, ['#25521e', '#2e6126', '#3a7130']);
  const holes = smoothNoise(25, 2);
  return make(20, (x, y) => (holes(x, y) < 0.18 ? null : f(x, y)));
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

/** Lighter stone bricks used for the forge in the 3D scene. */
export const forgeBricks = () => {
  const f = tones(26, ['#45454f', '#4d4d58', '#565661']);
  return make(26, (x, y) => {
    const row = Math.floor(y / 4);
    const bx = (x + (row % 2) * 4) % 8;
    if (y % 4 === 3 || bx === 7) return '#26262d';
    if (y % 4 === 0 || bx === 0) return '#62626e';
    return f(x, y);
  });
};

/** Glowing lava, scrolled slowly in the 3D scene. */
export const lava = () => {
  const f = tones(27, ['#c2410c', '#ea580c', '#f59e0b'], 0.4, 0.6);
  const hot = smoothNoise(28, 2);
  return make(27, (x, y) => (hot(x, y) > 0.8 ? '#fbbf24' : f(x, y)));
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
