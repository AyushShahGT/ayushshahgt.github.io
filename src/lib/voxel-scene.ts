// A small 3D voxel world at night, drawn with three.js and the original
// textures from ./textures. Used as the home page backdrop.
import * as THREE from 'three';
import * as T from './textures';
import { buildForge } from './forge';

const N = 88;          // world is N x N columns
const WATER = 5;       // water surface height

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth value noise, two octaves.
function makeNoise(seed: number) {
  const r = rng(seed);
  const G = 64;
  const grid = Array.from({ length: G * G }, () => r());
  const at = (x: number, y: number) => grid[((y % G) + G) % G * G + ((x % G) + G) % G];
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const sample = (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = smooth(x - xi), yf = smooth(y - yi);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
  return (x: number, y: number) => 0.7 * sample(x / 11, y / 11) + 0.3 * sample(x / 4.5, y / 4.5);
}

function canvasTex(t: T.Tex) {
  const c = document.createElement('canvas');
  c.width = c.height = t.size;
  const g = c.getContext('2d')!;
  t.px.forEach((col, i) => {
    if (!col) return;
    g.fillStyle = col;
    g.fillRect(i % t.size, Math.floor(i / t.size), 1, 1);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,200,120,0.9)');
  grad.addColorStop(0.3, 'rgba(255,150,60,0.35)');
  grad.addColorStop(1, 'rgba(255,120,40,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function startVoxelNight(canvas: HTMLCanvasElement, opts: { reducedMotion: boolean }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

  const scene = new THREE.Scene();
  const FOG = 0x141a33;
  scene.fog = new THREE.Fog(FOG, 14, 44);

  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 400);

  // ---------- Terrain ----------
  const noise = makeNoise(7);
  const H: number[] = [];
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    // lower the middle a little so a pond forms near the centre
    const dx = (x - N / 2) / N, dz = (z - N / 2 - 6) / N;
    const bowl = Math.exp(-(dx * dx + dz * dz) * 90) * 4;
    // the land rises into hills towards the edges, so the world's edge stays hidden
    const d = Math.hypot(x - N / 2, z - N / 2);
    const rim = Math.max(0, d - 18) * 0.45;
    H.push(Math.max(1, Math.round(4 + noise(x, z) * 9 - bowl + rim)));
  }
  const h = (x: number, z: number) => (x < 0 || z < 0 || x >= N || z >= N ? -99 : H[z * N + x]);

  // ---------- Forge site: a flat brick yard 9 blocks out from the camera ----------
  const FX = N / 2 + 14, FZ = N / 2;
  let sum = 0;
  for (let dz = -5; dz <= 5; dz++) for (let dx = -6; dx <= 6; dx++) sum += h(FX + dx, FZ + dz);
  const HF = Math.max(WATER + 1, Math.round(sum / 143) + 1);
  for (let dz = -5; dz <= 5; dz++) for (let dx = -6; dx <= 6; dx++) H[(FZ + dz) * N + FX + dx] = HF;
  const X0 = FX - 1; // the smithy's open front faces the camera
  const inFoot = (x: number, z: number) => x >= X0 && x <= X0 + 5 && Math.abs(z - FZ) <= 3;
  const nearForge = (x: number, z: number) => Math.abs(x - FX) <= 8 && Math.abs(z - FZ) <= 8;

  type P = [number, number, number];
  const blocks: Record<string, P[]> = { grass: [], dirt: [], stone: [], sand: [], water: [], log: [], leaves: [], cobble: [], planks: [], roof: [], lava: [] };
  const solid = new Set<string>();
  const key = (x: number, y: number, z: number) => `${x},${y},${z}`;

  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const top = h(x, z);
    const minN = Math.min(h(x - 1, z), h(x + 1, z), h(x, z - 1), h(x, z + 1));
    const bottom = Math.max(0, Math.min(top - 1, minN < -50 ? top - 3 : minN + 1));
    for (let y = bottom; y <= top; y++) {
      const nearWater = top <= WATER;
      let type = y === top ? (nearWater ? 'sand' : 'grass') : y >= top - 2 ? (nearWater ? 'sand' : 'dirt') : 'stone';
      if (y === top && inFoot(x, z)) type = 'cobble';
      blocks[type].push([x, y, z]);
      solid.add(key(x, y, z));
    }
    for (let y = top + 1; y <= WATER; y++) blocks.water.push([x, y, z]);
  }

  // ---------- Village smithy ----------
  // Cobblestone footing, log corner posts, plank walls on two sides, an open
  // front and side, a stepped plank roof, and a stone forge with lava inside.
  const put = (type: string, x: number, y: number, z: number) => {
    if (solid.has(key(x, y, z))) return;
    blocks[type].push([x, y, z]); solid.add(key(x, y, z));
  };
  // forge first so walls and roof don't overwrite it
  put('lava', X0 + 3, HF + 1, FZ - 2); put('lava', X0 + 3, HF + 1, FZ - 1);
  put('cobble', X0 + 3, HF + 1, FZ); put('cobble', X0 + 2, HF + 1, FZ - 2);
  for (let y = HF + 1; y <= HF + 2; y++) for (const dz of [-2, -1, 0]) put('cobble', X0 + 4, y, FZ + dz);
  for (let y = HF + 3; y <= HF + 8; y++) put('cobble', X0 + 4, y, FZ - 2); // chimney through the roof
  for (const dx of [0, 5]) for (const dz of [-3, 3]) for (let y = HF + 1; y <= HF + 3; y++) put('log', X0 + dx, y, FZ + dz);
  for (let dz = -2; dz <= 2; dz++) { put('cobble', X0 + 5, HF + 1, FZ + dz); put('planks', X0 + 5, HF + 2, FZ + dz); put('planks', X0 + 5, HF + 3, FZ + dz); }
  for (let dx = 1; dx <= 4; dx++) { put('cobble', X0 + dx, HF + 1, FZ - 3); put('planks', X0 + dx, HF + 2, FZ - 3); put('planks', X0 + dx, HF + 3, FZ - 3); }
  for (let dx = 1; dx <= 4; dx++) if (dx !== 4) put('cobble', X0 + dx, HF + 1, FZ + 3); // low side wall
  for (let k = 0; k < 4; k++) for (let dx = -1; dx <= 6; dx++) for (let dz = -(4 - k); dz <= 4 - k; dz++) put('roof', X0 + dx, HF + 4 + k, FZ + dz);

  // ---------- Trees ----------
  const r = rng(99);
  const trees: [number, number][] = [];
  for (let tries = 0; tries < 2000 && trees.length < 70; tries++) {
    const x = 3 + Math.floor(r() * (N - 6)), z = 3 + Math.floor(r() * (N - 6));
    if (h(x, z) <= WATER + 1) continue;
    if (Math.abs(x - N / 2) + Math.abs(z - N / 2) < 7 || nearForge(x, z)) continue;
    if (trees.some(([tx, tz]) => Math.abs(tx - x) + Math.abs(tz - z) < 5)) continue;
    trees.push([x, z]);
    const base = h(x, z) + 1, tall = 4 + Math.floor(r() * 2);
    for (let y = base; y < base + tall; y++) { blocks.log.push([x, y, z]); solid.add(key(x, y, z)); }
    const top = base + tall;
    for (let y = top - 2; y <= top + 1; y++) {
      const rad = y >= top ? 1 : 2;
      for (let dz = -rad; dz <= rad; dz++) for (let dx = -rad; dx <= rad; dx++) {
        if (Math.abs(dx) === rad && Math.abs(dz) === rad && (y === top + 1 || r() < 0.5)) continue;
        if (!solid.has(key(x + dx, y, z + dz))) { blocks.leaves.push([x + dx, y, z + dz]); solid.add(key(x + dx, y, z + dz)); }
      }
    }
  }

  // ---------- Meshes ----------
  // Classic voxel face shading: tops brightest, then the two side axes, bottoms darkest.
  const FACE = [0.62, 0.62, 1.0, 0.45, 0.8, 0.8]; // +x, -x, +y, -y, +z, -z
  const shaded = (geo: THREE.BoxGeometry) => {
    const n = geo.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const f = FACE[Math.floor(i / 4)]; col.set([f, f, f], i * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return geo;
  };
  const box = shaded(new THREE.BoxGeometry(1, 1, 1));
  const lam = (t: T.Tex, extra: Partial<THREE.MeshLambertMaterialParameters> = {}) =>
    new THREE.MeshLambertMaterial({ map: canvasTex(t), vertexColors: true, ...extra });
  const lavaTex = canvasTex(T.lava());
  lavaTex.wrapS = lavaTex.wrapT = THREE.RepeatWrapping;
  const gSide = lam(T.grassSide()), gTop = lam(T.grassTop()), dirtM = lam(T.dirt());
  const logS = lam(T.logSide()), logT = lam(T.logTop());
  const mats: Record<string, THREE.Material | THREE.Material[]> = {
    grass: [gSide, gSide, gTop, dirtM, gSide, gSide],
    dirt: dirtM,
    stone: lam(T.stone()),
    sand: lam(T.sand()),
    log: [logS, logS, logT, logT, logS, logS],
    leaves: lam(T.leaves(), { alphaTest: 0.5, side: THREE.DoubleSide }),
    water: new THREE.MeshLambertMaterial({ vertexColors: true, color: 0x2a4fa8, transparent: true, opacity: 0.72, emissive: 0x0a1a40 }),
    cobble: lam(T.cobble()),
    planks: lam(T.planks()),
    roof: lam(T.planks(true)),
    lava: new THREE.MeshBasicMaterial({ map: lavaTex, vertexColors: true }),
  };
  const off = new THREE.Vector3(-N / 2, 0, -N / 2);
  const m4 = new THREE.Matrix4();
  for (const [type, list] of Object.entries(blocks)) {
    if (!list.length) continue;
    const geo = type === 'water' ? shaded(new THREE.BoxGeometry(1, 0.9, 1).translate(0, -0.05, 0))
      : type === 'lava' ? shaded(new THREE.BoxGeometry(1, 0.8, 1).translate(0, -0.1, 0)) : box;
    const mesh = new THREE.InstancedMesh(geo, mats[type], list.length);
    list.forEach(([x, y, z], i) => mesh.setMatrixAt(i, m4.makeTranslation(x + off.x, y, z + off.z)));
    scene.add(mesh);
  }

  // ---------- Torches ----------
  const stickM = new THREE.MeshLambertMaterial({ color: 0x6b4a2c });
  const flameM = new THREE.MeshBasicMaterial({ color: 0xffd36a });
  const glowM = new THREE.SpriteMaterial({ map: glowTexture(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const torches: { light: THREE.PointLight; glow: THREE.Sprite; phase: number }[] = [];
  const spots: [number, number][] = [];
  for (let tries = 0; tries < 2000 && spots.length < 16; tries++) {
    const x = N / 2 - 18 + Math.floor(r() * 36), z = N / 2 - 18 + Math.floor(r() * 36);
    if (h(x, z) <= WATER || nearForge(x, z) || solid.has(key(x, h(x, z) + 1, z))) continue;
    if (spots.some(([sx, sz]) => Math.abs(sx - x) + Math.abs(sz - z) < 6)) continue;
    spots.push([x, z]);
  }
  for (const [x, z] of spots) {
    const g = new THREE.Group();
    g.position.set(x + off.x, h(x, z) + 0.5, z + off.z);
    const stick = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 0.14), stickM);
    stick.position.y = 0.31;
    const flame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), flameM);
    flame.position.y = 0.68;
    const glow = new THREE.Sprite(glowM);
    glow.position.y = 0.7; glow.scale.set(1.6, 1.6, 1);
    const light = new THREE.PointLight(0xff9a4a, 7, 11, 1.6);
    light.position.y = 0.9;
    g.add(stick, flame, glow, light);
    scene.add(g);
    torches.push({ light, glow, phase: r() * 100 });
  }

  // ---------- Forge: furnace mouth, blacksmith, anvil, sparks, smoke ----------
  const W = (x: number, y: number, z: number) => new THREE.Vector3(x + off.x, y, z + off.z);
  const forge = buildForge(scene, {
    station: W(X0 + 2.5, HF + 0.5, FZ + 0.6),
    lavaCenter: W(X0 + 3, HF + 1.5, FZ - 1.5),
    chimneyTop: W(X0 + 4, HF + 8.6, FZ - 2),
    chest: W(X0 + 4, HF + 0.5, FZ + 2),
    torches: [W(X0 - 0.62, HF + 2.4, FZ - 3), W(X0 - 0.62, HF + 2.4, FZ + 3), W(X0 + 4.38, HF + 2.6, FZ + 1)],
  });

  // ---------- Sky ----------
  scene.add(new THREE.HemisphereLight(0x5a6cb0, 0x14141f, 1.25));
  const moonLight = new THREE.DirectionalLight(0x9fb2ff, 0.55);
  moonLight.position.set(-30, 50, -40);
  scene.add(moonLight);

  const moon = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.MeshBasicMaterial({ map: canvasTex(T.moon()), transparent: true, fog: false }),
  );
  moon.position.set(-60, 55, -110);
  scene.add(moon);

  const starPos: number[] = [];
  for (let i = 0; i < 700; i++) {
    const th = r() * Math.PI * 2, ph = Math.acos(r() * 0.9 + 0.1 - 0.0);
    const R = 180;
    starPos.push(R * Math.sin(ph) * Math.cos(th), R * Math.cos(ph) * 0.9 + 10, R * Math.sin(ph) * Math.sin(th));
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, fog: false })));

  // ---------- Blocky clouds ----------
  const cloudNoise = makeNoise(4242);
  const CW = 4, CG = 60;
  const cloudCells: [number, number][] = [];
  for (let j = 0; j < CG; j++) for (let i = 0; i < CG; i++) if (cloudNoise(i * 1.6, j * 1.6) > 0.62) cloudCells.push([i, j]);
  const clouds = new THREE.InstancedMesh(
    shaded(new THREE.BoxGeometry(CW, 1.2, CW)),
    new THREE.MeshBasicMaterial({ color: 0x8d93ad, vertexColors: true, transparent: true, opacity: 0.55, fog: false, depthWrite: false }),
    cloudCells.length,
  );
  cloudCells.forEach(([i, j], k) => clouds.setMatrixAt(k, m4.makeTranslation((i - CG / 2) * CW, 0, (j - CG / 2) * CW)));
  scene.add(clouds);

  // ---------- Loop ----------
  const resize = () => {
    const w = canvas.clientWidth, hgt = canvas.clientHeight;
    renderer.setSize(w, hgt, false);
    camera.aspect = w / hgt;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  const moonDir = new THREE.Vector3(-0.6, 0.32, -0.75).normalize();
  const look = new THREE.Vector3();
  // camera floats a few blocks above the highest ground near the centre
  let around = 0;
  for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) around = Math.max(around, h(N / 2 + dx, N / 2 + dz));
  const camY = Math.max(around, WATER, HF + 1) + 2.5;
  let running = true;
  const t0 = performance.now();
  let lastT = 0;
  const frame = (now: number) => {
    const t = opts.reducedMotion ? 8 : (now - t0) / 1000;
    const a = -0.35 + t * 0.045;
    const dt = Math.min(0.05, t - lastT); lastT = t;
    lavaTex.offset.set(t * 0.01, t * 0.035);
    forge.update(t, dt);
    clouds.position.set(((t * 0.3) % 120) - 60, camY + 26, 0);
    camera.position.set(0, camY, 0);
    look.set(Math.cos(a) * 10, camY - 1.1, Math.sin(a) * 10);
    camera.lookAt(look);
    moon.position.copy(camera.position).addScaledVector(moonDir, 150);
    moon.quaternion.copy(camera.quaternion);
    for (const tr of torches) {
      const f = 0.82 + 0.18 * Math.sin(t * 9 + tr.phase) * Math.sin(t * 5.3 + tr.phase * 2);
      tr.light.intensity = 11 * f;
      tr.glow.scale.setScalar(2.4 + 0.25 * f);
    }
    renderer.render(scene, camera);
    if (running && !opts.reducedMotion) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  // Pause when the tab is hidden or the canvas is off screen.
  const setRunning = (on: boolean) => {
    if (on && !running) { running = true; requestAnimationFrame(frame); }
    running = on;
  };
  document.addEventListener('visibilitychange', () => setRunning(!document.hidden));
  new IntersectionObserver(([e]) => setRunning(e.isIntersecting)).observe(canvas);
}
