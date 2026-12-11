// The lava forge in the home page scene: an original blocky blacksmith who
// hammers a glowing ingot on an anvil, with sparks, a furnace glow, lava light
// and chimney smoke. Everything is built from boxes and tiny painted textures.
import * as THREE from 'three';

type Paint = (x: number, y: number) => string;

/** Paint a tiny pixel texture from a function of (x, y). */
function px(w: number, h: number, fn: Paint) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { g.fillStyle = fn(x, y); g.fillRect(x, y, 1, 1); }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshLambertMaterial({ map: t });
}

// Palette for the blacksmith (original character design).
const SKIN = '#9a6646', SKIN_D = '#835538';
const HAIR = '#2a1c14', BEARD = '#5a3520', BEARD_D = '#47291a';
const SHIRT = '#56606e', SHIRT_D = '#48505c';
const APRON = '#7b4a2a', APRON_D = '#663c21', STRAP = '#3b2416';
const PANTS = '#3a2f27', BOOT = '#1e1814';
const GOGGLE = '#2d2d33', LENS = '#79d0e8';

// Box face order in three.js: +x, -x, +y, -y, +z (front), -z (back).
function headMats() {
  const front = px(8, 8, (x, y) => {
    if (y === 0) return HAIR;
    if (y === 1) return x === 2 || x === 5 ? LENS : GOGGLE;           // goggles pushed up on the brow
    if (y === 3 && (x === 2 || x === 5)) return '#1b1b1f';             // eyes
    if (y === 3 && (x === 1 || x === 6)) return '#e9e4da';
    if (y === 4 && (x === 3 || x === 4)) return SKIN_D;                // nose
    if (y >= 5) return (x + y) % 3 === 0 ? BEARD_D : BEARD;            // thick beard
    if (y === 4 && (x === 0 || x === 7)) return BEARD;
    return SKIN;
  });
  const side = px(8, 8, (x, y) => (y === 1 ? GOGGLE : y < 3 ? HAIR : y >= 5 && x > 4 ? BEARD : x > 5 && y > 2 ? HAIR : SKIN));
  const back = px(8, 8, (_x, y) => (y === 1 ? GOGGLE : y < 6 ? HAIR : SKIN_D));
  const top = px(8, 8, (x, y) => ((x + y) % 4 === 0 ? '#21160f' : HAIR));
  const bottom = px(8, 8, () => BEARD_D);
  return [side, side, top, bottom, front, back];
}

function bodyMats() {
  const front = px(8, 12, (x, y) => {
    if (y < 2) return x === 2 || x === 5 ? STRAP : SHIRT;             // apron straps
    if (x >= 1 && x <= 6) return y === 7 ? STRAP : (x + y) % 5 === 0 ? APRON_D : APRON;
    return SHIRT_D;
  });
  const side = px(4, 12, (_x, y) => (y === 7 ? STRAP : SHIRT));
  const back = px(8, 12, (x, y) => (y === 7 ? STRAP : (x === 2 || x === 5) && y < 7 ? STRAP : SHIRT));
  const top = px(8, 4, () => SHIRT);
  return [side, side, top, top, front, back];
}

function armMats() {
  const m = px(4, 12, (_x, y) => (y < 3 ? SHIRT : y < 10 ? SKIN : '#3a2a1e'));  // rolled sleeve, glove
  const top = px(4, 4, () => SHIRT), bot = px(4, 4, () => '#3a2a1e');
  return [m, m, top, bot, m, m];
}

function legMats() {
  const m = px(4, 12, (_x, y) => (y < 9 ? PANTS : BOOT));
  const top = px(4, 4, () => PANTS), bot = px(4, 4, () => BOOT);
  return [m, m, top, bot, m, m];
}

const IRON = new THREE.MeshLambertMaterial({ color: 0x3c3d44 });
const IRON_HI = new THREE.MeshLambertMaterial({ color: 0x55565f });
const WOOD = new THREE.MeshLambertMaterial({ color: 0x6b4a2c });

const boxMesh = (w: number, h: number, d: number, mat: THREE.Material | THREE.Material[]) =>
  new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);

export function buildForge(
  scene: THREE.Scene,
  o: { origin: THREE.Vector3; furnaceMouth: THREE.Vector3; chimneyTop: THREE.Vector3; lavaCenter: THREE.Vector3 },
) {
  // Station: smith at local origin facing +z, anvil 1 block in front.
  const station = new THREE.Group();
  station.position.copy(o.origin).add(new THREE.Vector3(1.2, 0, -0.2));
  station.rotation.y = -Math.PI / 2 + 0.25; // face back toward the camera, turned a little
  scene.add(station);

  // ----- Blacksmith (feet at y = 0, about 2 blocks tall) -----
  const smith = new THREE.Group();
  station.add(smith);
  const legs = legMats();
  const legL = boxMesh(0.25, 0.75, 0.25, legs); legL.position.set(0.125, 0.375, 0);
  const legR = boxMesh(0.25, 0.75, 0.25, legs); legR.position.set(-0.125, 0.375, 0);
  const body = boxMesh(0.5, 0.75, 0.25, bodyMats()); body.position.y = 1.125;
  const head = boxMesh(0.5, 0.5, 0.5, headMats()); head.position.y = 1.75;
  smith.add(legL, legR, body, head);

  const arms = armMats();
  const shoulderL = new THREE.Group(); shoulderL.position.set(0.375, 1.45, 0);
  const armL = boxMesh(0.25, 0.75, 0.25, arms); armL.position.y = -0.325;
  shoulderL.add(armL);
  shoulderL.rotation.set(-0.5, 0, -0.08); // holding the work steady
  const shoulderR = new THREE.Group(); shoulderR.position.set(-0.375, 1.45, 0);
  const armR = boxMesh(0.25, 0.75, 0.25, arms); armR.position.y = -0.325;
  // Hammer in the right hand: handle runs from the fist, head at the end.
  const hammer = new THREE.Group(); hammer.position.set(0, -0.68, 0);
  const handle = boxMesh(0.07, 0.07, 0.45, WOOD); handle.position.z = -0.2;
  const hHead = boxMesh(0.16, 0.3, 0.16, IRON_HI); hHead.position.z = -0.42;
  hammer.add(handle, hHead);
  shoulderR.add(armR, hammer);
  smith.add(shoulderL, shoulderR);

  // ----- Anvil with a glowing ingot -----
  const anvil = new THREE.Group(); anvil.position.set(-0.32, 0, 0.7);
  const aBase = boxMesh(0.55, 0.2, 0.4, IRON); aBase.position.y = 0.1;
  const aNeck = boxMesh(0.25, 0.3, 0.22, IRON); aNeck.position.y = 0.35;
  const aTop = boxMesh(0.8, 0.22, 0.38, IRON_HI); aTop.position.y = 0.61;
  const ingotMat = new THREE.MeshBasicMaterial({ color: 0xffa040 });
  const ingot = boxMesh(0.3, 0.07, 0.14, ingotMat); ingot.position.set(-0.05, 0.755, -0.03);
  anvil.add(aBase, aNeck, aTop, ingot);
  station.add(anvil);

  // ----- Lights -----
  const lavaLight = new THREE.PointLight(0xff5a1a, 28, 16, 1.4);
  lavaLight.position.copy(o.lavaCenter).add(new THREE.Vector3(0, 1.2, 0));
  const furnaceLight = new THREE.PointLight(0xff7a2a, 10, 8, 1.6);
  furnaceLight.position.copy(o.furnaceMouth).add(new THREE.Vector3(-0.6, 0, 0));
  const anvilLight = new THREE.PointLight(0xffb050, 0, 6, 1.8);
  const ingotWorld = new THREE.Vector3();
  scene.add(lavaLight, furnaceLight, anvilLight);

  // Furnace mouth: a glowing panel on the furnace's front face.
  const mouth = boxMesh(0.04, 0.55, 1.1, new THREE.MeshBasicMaterial({ color: 0xff8a2a }));
  mouth.position.copy(o.furnaceMouth);
  const coals = boxMesh(0.03, 0.18, 0.9, new THREE.MeshBasicMaterial({ color: 0xffd27a }));
  coals.position.copy(o.furnaceMouth).add(new THREE.Vector3(-0.02, -0.16, 0));
  scene.add(mouth, coals);

  // ----- Sparks -----
  const MAX = 80;
  const sPos = new Float32Array(MAX * 3).fill(-999);
  const sVel = new Float32Array(MAX * 3);
  const sLife = new Float32Array(MAX);
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  const sparks = new THREE.Points(sGeo, new THREE.PointsMaterial({
    color: 0xffc860, size: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true,
  }));
  sparks.frustumCulled = false;
  scene.add(sparks);
  let next = 0;
  const burst = (at: THREE.Vector3) => {
    for (let k = 0; k < 18; k++) {
      const i = next++ % MAX;
      sPos.set([at.x, at.y + 0.05, at.z], i * 3);
      const ang = Math.random() * Math.PI * 2, sp = 1.5 + Math.random() * 2.5;
      sVel.set([Math.cos(ang) * sp, 2 + Math.random() * 3, Math.sin(ang) * sp], i * 3);
      sLife[i] = 0.4 + Math.random() * 0.5;
    }
  };

  // ----- Chimney smoke -----
  const smokeTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 8;
    const g = c.getContext('2d')!; g.fillStyle = '#9a9aa4'; g.fillRect(1, 1, 6, 6); g.fillStyle = '#7a7a84'; g.fillRect(2, 2, 3, 3);
    const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; return t;
  })();
  const puffs = Array.from({ length: 7 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false }));
    scene.add(s);
    return { s, phase: i / 7 };
  });

  // ----- Animation -----
  const CYCLE = 1.3;
  let lastPhase = 0;
  const update = (t: number, dt: number) => {
    // Hammer swing: slow wind-up, fast strike, short rest on the anvil.
    const p = (t % CYCLE) / CYCLE;
    const UP = -2.9, HIT = -1.35;
    let ang: number;
    if (p < 0.55) ang = HIT + (UP - HIT) * Math.sin((p / 0.55) * Math.PI / 2);
    else if (p < 0.68) ang = UP + (HIT - UP) * ((p - 0.55) / 0.13) ** 2;
    else ang = HIT;
    shoulderR.rotation.x = ang;
    body.rotation.x = p < 0.68 && p > 0.5 ? 0.06 : 0;
    head.rotation.x = p > 0.68 ? 0.12 : 0;

    ingot.getWorldPosition(ingotWorld);
    if (lastPhase < 0.68 && p >= 0.68) {
      burst(ingotWorld);
      anvilLight.intensity = 9;
    }
    lastPhase = p;
    anvilLight.position.copy(ingotWorld).add(new THREE.Vector3(0, 0.4, 0));
    anvilLight.intensity *= Math.pow(0.02, dt);
    ingotMat.color.setHSL(0.08, 1, 0.55 + 0.08 * Math.sin(t * 3));

    // sparks: gravity + fade
    for (let i = 0; i < MAX; i++) {
      if (sLife[i] <= 0) continue;
      sLife[i] -= dt;
      sVel[i * 3 + 1] -= 9.8 * dt;
      sPos[i * 3] += sVel[i * 3] * dt; sPos[i * 3 + 1] += sVel[i * 3 + 1] * dt; sPos[i * 3 + 2] += sVel[i * 3 + 2] * dt;
      if (sLife[i] <= 0) sPos[i * 3 + 1] = -999;
    }
    sGeo.attributes.position.needsUpdate = true;

    // flickering lava and furnace light
    lavaLight.intensity = 28 * (0.85 + 0.15 * Math.sin(t * 2.3) * Math.sin(t * 3.7 + 1));
    furnaceLight.intensity = 10 * (0.8 + 0.2 * Math.sin(t * 7.1) * Math.sin(t * 4.3));

    for (const pf of puffs) {
      const k = (t * 0.18 + pf.phase) % 1;
      pf.s.position.copy(o.chimneyTop).add(new THREE.Vector3(Math.sin(k * 6 + pf.phase * 9) * 0.3 + k * 0.8, k * 4, 0));
      pf.s.scale.setScalar(0.5 + k * 1.3);
      (pf.s.material as THREE.SpriteMaterial).opacity = 0.55 * (1 - k);
    }
  };

  return { update };
}
