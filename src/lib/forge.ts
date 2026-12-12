// The village smithy's moving parts in the home page scene: an original robed
// smith who hammers a glowing ingot on an anvil, sparks, a chest, wall torches,
// lava light and chimney smoke. Everything is built from boxes and tiny painted textures.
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

// Palette for the village smith (an original character design).
const SKIN = '#b07a55', SKIN_D = '#946345';
const BEARD = '#6b6158', BEARD_D = '#575049';            // greying beard
const CAP = '#5b3a22', CAP_D = '#472c19';                 // leather cap
const ROBE = '#46546a', ROBE_D = '#3a4659', ROBE_L = '#55657d';
const APRON = '#7a4a2a', APRON_D = '#643b20', BELT = '#2e2118', BUCKLE = '#c9a640';
const BOOT = '#2a1f17', GLOVE = '#4a3424';

// Box face order in three.js: +x, -x, +y, -y, +z (front), -z (back).
function headMats() {
  const front = px(8, 8, (x, y) => {
    if (y < 2) return y === 1 && x % 3 === 0 ? CAP_D : CAP;           // cap brim
    if (y === 2) return x === 0 || x === 7 ? CAP : SKIN;
    if (y === 3 && (x === 2 || x === 5)) return '#22252b';            // eyes
    if (y === 3 && (x === 1 || x === 6)) return '#f0ece4';
    if (y === 2 && (x >= 1 && x <= 2 || x >= 5 && x <= 6)) return '#5a4538'; // brows
    if (y === 4 && x >= 3 && x <= 4) return SKIN_D;                   // nose
    if (y === 5 && x >= 2 && x <= 5) return BEARD_D;                  // moustache
    if (y >= 5) return (x + y) % 3 === 0 ? BEARD_D : BEARD;          // beard
    return SKIN;
  });
  const side = px(8, 8, (x, y) => (y < 2 ? CAP : y >= 5 && x < 3 ? BEARD : y < 4 && x > 5 ? '#4a3a2e' : SKIN));
  const back = px(8, 8, (_x, y) => (y < 2 ? CAP : y < 6 ? '#4a3a2e' : SKIN_D));
  const top = px(8, 8, (x, y) => (x === 0 || y === 0 || x === 7 || y === 7 ? CAP_D : CAP));
  const bottom = px(8, 8, () => BEARD_D);
  return [side, side, top, bottom, front, back];
}

// Robe from shoulders to just above the boots, with a leather apron and belt.
function robeMats() {
  const front = px(8, 18, (x, y) => {
    if (y === 6) return x === 3 || x === 4 ? BUCKLE : BELT;
    if (y < 1) return ROBE_L;
    if (x >= 1 && x <= 6 && y >= 2) return (x + y) % 6 === 0 ? APRON_D : y === 17 ? APRON_D : APRON;
    if (y < 2 && (x === 1 || x === 6)) return BELT;                   // apron neck strap
    return x === 0 || x === 7 ? ROBE_D : ROBE;
  });
  const side = px(4, 18, (x, y) => (y === 6 ? BELT : x === 0 ? ROBE_D : y > 14 ? ROBE_D : ROBE));
  const back = px(8, 18, (x, y) => (y === 6 ? BELT : x === 3 || x === 4 ? ROBE_D : ROBE));
  const top = px(8, 4, () => ROBE_L), bot = px(8, 4, () => ROBE_D);
  return [side, side, top, bot, front, back];
}

function armMats() {
  const m = px(4, 12, (x, y) => (y < 8 ? (y === 7 ? ROBE_L : x === 0 ? ROBE_D : ROBE) : GLOVE)); // wide sleeve, work glove
  const top = px(4, 4, () => ROBE), bot = px(4, 4, () => GLOVE);
  return [m, m, top, bot, m, m];
}

function bootMats() {
  const m = px(4, 4, (_x, y) => (y === 0 ? ROBE_D : BOOT));
  return [m, m, m, m, m, m];
}

function chestMats() {
  const W1 = '#7d5631', W2 = '#6b4828', EDGE = '#3c2714', IRONC = '#9b9ba3';
  const side = px(14, 14, (x, y) => (x === 0 || y === 0 || x === 13 || y === 13 ? EDGE : y === 4 ? EDGE : (x + y * 3) % 7 === 0 ? W2 : W1));
  const front = px(14, 14, (x, y) => {
    if (x === 0 || y === 0 || x === 13 || y === 13 || y === 4) return EDGE;
    if (x >= 6 && x <= 7 && y >= 3 && y <= 6) return IRONC;            // latch
    return (x + y * 3) % 7 === 0 ? W2 : W1;
  });
  const top = px(14, 14, (x, y) => (x === 0 || y === 0 || x === 13 || y === 13 ? EDGE : (x * 2 + y) % 9 === 0 ? W2 : W1));
  return [side, side, top, top, front, side];
}

const IRON = new THREE.MeshLambertMaterial({ color: 0x3c3d44 });
const IRON_HI = new THREE.MeshLambertMaterial({ color: 0x55565f });
const WOOD = new THREE.MeshLambertMaterial({ color: 0x6b4a2c });

const boxMesh = (w: number, h: number, d: number, mat: THREE.Material | THREE.Material[]) =>
  new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);

export function buildForge(
  scene: THREE.Scene,
  o: { station: THREE.Vector3; lavaCenter: THREE.Vector3; chimneyTop: THREE.Vector3; chest: THREE.Vector3; torches: THREE.Vector3[] },
) {
  // Station: smith at local origin facing +z, anvil 1 block in front.
  const station = new THREE.Group();
  station.position.copy(o.station);
  station.rotation.y = -Math.PI / 2 + 0.3; // face out of the smithy, turned a little toward the forge
  scene.add(station);

  // ----- Blacksmith (feet at y = 0, about 2 blocks tall) -----
  const smith = new THREE.Group();
  station.add(smith);
  const boots = bootMats();
  const bootL = boxMesh(0.25, 0.22, 0.28, boots); bootL.position.set(0.125, 0.11, 0.02);
  const bootR = boxMesh(0.25, 0.22, 0.28, boots); bootR.position.set(-0.125, 0.11, 0.02);
  const body = boxMesh(0.5, 1.1, 0.3, robeMats()); body.position.y = 0.22 + 0.55;
  const head = boxMesh(0.5, 0.5, 0.5, headMats()); head.position.y = 1.32 + 0.25;
  smith.add(bootL, bootR, body, head);

  const arms = armMats();
  const shoulderL = new THREE.Group(); shoulderL.position.set(0.375, 1.26, 0);
  const armL = boxMesh(0.26, 0.72, 0.28, arms); armL.position.y = -0.3;
  shoulderL.add(armL);
  shoulderL.rotation.set(-0.5, 0, -0.08); // holding the work steady
  const shoulderR = new THREE.Group(); shoulderR.position.set(-0.375, 1.26, 0);
  const armR = boxMesh(0.26, 0.72, 0.28, arms); armR.position.y = -0.3;
  // Hammer in the right hand: handle runs from the fist, head at the end.
  const hammer = new THREE.Group(); hammer.position.set(0, -0.62, 0);
  const handle = boxMesh(0.07, 0.07, 0.45, WOOD); handle.position.z = -0.2;
  const hHead = boxMesh(0.16, 0.3, 0.16, IRON_HI); hHead.position.z = -0.42;
  hammer.add(handle, hHead);
  shoulderR.add(armR, hammer);
  smith.add(shoulderL, shoulderR);

  // ----- Anvil with a glowing ingot -----
  const anvil = new THREE.Group(); anvil.position.set(-0.32, 0, 0.62);
  const aBase = boxMesh(0.55, 0.2, 0.4, IRON); aBase.position.y = 0.1;
  const aNeck = boxMesh(0.25, 0.2, 0.22, IRON); aNeck.position.y = 0.3;
  const aTop = boxMesh(0.8, 0.2, 0.38, IRON_HI); aTop.position.y = 0.5;
  const ingotMat = new THREE.MeshBasicMaterial({ color: 0xffa040 });
  const ingot = boxMesh(0.3, 0.07, 0.14, ingotMat); ingot.position.set(-0.05, 0.635, -0.03);
  anvil.add(aBase, aNeck, aTop, ingot);
  station.add(anvil);

  // ----- Lights -----
  const lavaLight = new THREE.PointLight(0xff5a1a, 18, 12, 1.4);
  lavaLight.position.copy(o.lavaCenter).add(new THREE.Vector3(-0.8, 0.6, 0));
  const anvilLight = new THREE.PointLight(0xffb050, 0, 6, 1.8);
  const ingotWorld = new THREE.Vector3();
  scene.add(lavaLight, anvilLight);

  // ----- Chest -----
  const chest = boxMesh(0.875, 0.875, 0.875, chestMats());
  chest.position.copy(o.chest).add(new THREE.Vector3(0, 0.4375, 0));
  chest.rotation.y = -Math.PI / 2;
  scene.add(chest);

  // ----- Wall torches -----
  const stickM = new THREE.MeshLambertMaterial({ color: 0x6b4a2c });
  const flameM = new THREE.MeshBasicMaterial({ color: 0xffd36a });
  const torchLights: THREE.PointLight[] = [];
  for (const p of o.torches) {
    const stick = boxMesh(0.12, 0.5, 0.12, stickM);
    stick.position.copy(p); stick.rotation.z = p.x > o.station.x ? -0.35 : 0.35;
    const flame = boxMesh(0.15, 0.15, 0.15, flameM);
    flame.position.copy(p).add(new THREE.Vector3(p.x > o.station.x ? -0.1 : 0.1, 0.3, 0));
    const l = new THREE.PointLight(0xff9a4a, 6, 9, 1.6);
    l.position.copy(flame.position);
    scene.add(stick, flame, l);
    torchLights.push(l);
  }

  // ----- Sparks -----
  const MAX = 80;
  const sPos = new Float32Array(MAX * 3).fill(-999);
  const sVel = new Float32Array(MAX * 3);
  const sLife = new Float32Array(MAX);
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  const sparks = new THREE.Points(sGeo, new THREE.PointsMaterial({
    color: 0xffc860, size: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true,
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
    lavaLight.intensity = 18 * (0.85 + 0.15 * Math.sin(t * 2.3) * Math.sin(t * 3.7 + 1));
    torchLights.forEach((l, i) => { l.intensity = 6 * (0.85 + 0.15 * Math.sin(t * 8 + i * 3) * Math.sin(t * 5.1 + i)); });

    for (const pf of puffs) {
      const k = (t * 0.18 + pf.phase) % 1;
      pf.s.position.copy(o.chimneyTop).add(new THREE.Vector3(Math.sin(k * 6 + pf.phase * 9) * 0.3 + k * 0.8, k * 4, 0));
      pf.s.scale.setScalar(0.5 + k * 1.3);
      (pf.s.material as THREE.SpriteMaterial).opacity = 0.55 * (1 - k);
    }
  };

  return { update };
}
