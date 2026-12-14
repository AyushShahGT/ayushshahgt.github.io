// Slowly spinning cube panorama (title-screen style) using three.js.
// A small shader adds life to the still screenshots: grass and wheat sway in
// the wind, stars twinkle, and torch-lit areas flicker. A day/night grade
// follows the visitor's local clock: the night sky turns blue by day and
// orange at dawn and dusk, and the scene brightens.
import * as THREE from 'three';

const vertexShader = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform samplerCube map;
  uniform samplerCube skyMap; // white where the sky is (public/panorama/sky-*.png)
  uniform float time;
  uniform float motion;
  uniform float daylight; // 0 = night, 1 = full day
  uniform float dusk;     // 0..1, strongest at sunrise and sunset
  varying vec3 vDir;

  // three.js mirrors x when sampling cube maps as backgrounds; do the same.
  vec3 samp(vec3 d) { return textureCube(map, vec3(-d.x, d.y, d.z)).rgb; }
  float lum(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
  float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }

  // Green or yellow plants below the horizon.
  float plantMask(vec3 c, vec3 d) {
    float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b));
    float sat = (mx - mn) / (mx + 1e-3);
    float hue = step(c.b * 1.2, c.g) * step(c.r * 0.4, c.g);
    return hue * smoothstep(0.22, 0.42, sat) * smoothstep(0.06, 0.16, mx) * smoothstep(0.02, -0.2, d.y);
  }

  void main() {
    vec3 d = normalize(vDir);
    vec3 c = samp(d);

    // --- swaying grass and wheat ---
    float m = plantMask(c, d);
    if (m > 0.0 && motion > 0.0) {
      vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), d));
      float gust = 0.6 + 0.4 * sin(time * 0.35 + d.x * 2.0);
      float wave = sin(time * 1.7 + d.x * 9.0 + d.z * 7.0) + 0.45 * sin(time * 2.9 + d.x * 23.0 - d.z * 17.0);
      float amt = wave * 0.006 * gust * m * (0.35 + clamp(-d.y, 0.0, 1.0));
      vec3 d2 = normalize(d + side * amt + vec3(0.0, abs(amt) * 0.25, 0.0));
      vec3 c2 = samp(d2);
      c = mix(c, c2, max(m, plantMask(c2, d2)));
    }

    // --- twinkling stars: small points brighter than their surroundings ---
    if (d.y > 0.05) {
      float e = 0.006;
      vec3 t1 = normalize(cross(d, vec3(0.0, 1.0, 0.0)));
      vec3 t2 = cross(d, t1);
      float around = 0.25 * (lum(samp(normalize(d + t1 * e))) + lum(samp(normalize(d - t1 * e)))
                           + lum(samp(normalize(d + t2 * e))) + lum(samp(normalize(d - t2 * e))));
      float star = smoothstep(0.12, 0.3, lum(c) - around);
      float h = hash(floor(d * 300.0));
      float tw = 0.55 + 0.45 * sin(time * (1.5 + h * 3.0) + h * 40.0);
      c = mix(c, c * mix(1.0, tw, motion), star * (1.0 - daylight));
    }

    // --- flickering torchlight: warm, orange, bright pixels ---
    float warm = smoothstep(0.35, 0.6, c.r) * step(c.g * 1.2, c.r) * step(c.b * 2.2, c.r);
    float h2 = hash(floor(d * 60.0));
    float fl = 1.0 + motion * 0.09 * (sin(time * 9.0 + h2 * 20.0) * sin(time * 5.3 + h2 * 7.0) + 0.5 * sin(time * 17.0 + h2 * 3.0));
    c *= mix(1.0, fl, warm);

    // --- day / night grade ---
    vec3 base = c;
    float skyM = textureCube(skyMap, vec3(-d.x, d.y, d.z)).r;
    float up = clamp(d.y, 0.0, 1.0);
    vec3 daySky = mix(vec3(0.72, 0.85, 1.0), vec3(0.38, 0.6, 0.98), pow(up, 0.6));
    vec3 duskSky = mix(vec3(1.0, 0.6, 0.35), vec3(0.3, 0.32, 0.62), pow(up, 0.5));
    vec3 sky = mix(daySky, duskSky, clamp(dusk / max(daylight, 0.15), 0.0, 1.0));
    sky *= 0.88 + min(lum(base), 0.14) * 1.6; // keep a hint of the clouds, not the stars
    float lift = daylight * 2.3 + dusk * 0.6;                    // brighten the dark scene
    vec3 lit = base * (1.0 + lift) + vec3(0.04, 0.04, 0.035) * daylight;
    lit *= mix(vec3(1.0), vec3(1.1, 1.02, 0.86), daylight);       // undo the night's blue cast
    lit = mix(lit, lit * vec3(1.12, 0.95, 0.82), dusk);          // warm cast at dawn and dusk
    vec3 graded = mix(lit, sky, skyM * max(daylight, dusk * 0.85));
    c = mix(base, graded, max(daylight, dusk));
    gl_FragColor = vec4(min(c, vec3(1.0)), 1.0);
  }
`;

// How light it is at the visitor's local time. Pass ?time=day|dusk|night to preview.
export function timeOfDay(now = new Date()) {
  const forced = new URLSearchParams(location.search).get('time');
  if (forced === 'day') return { daylight: 1, dusk: 0, phase: 'day' };
  if (forced === 'dusk') return { daylight: 0.45, dusk: 1, phase: 'dusk' };
  if (forced === 'night') return { daylight: 0, dusk: 0, phase: 'night' };
  const h = now.getHours() + now.getMinutes() / 60;
  const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const bump = (c: number, w: number) => Math.max(0, 1 - Math.abs(h - c) / w);
  const daylight = ss(5.5, 8, h) - ss(17, 19.5, h);
  const dusk = Math.max(bump(6.75, 1.25), bump(18.25, 1.25));
  const phase = dusk > 0.5 ? 'dusk' : daylight > 0.5 ? 'day' : 'night';
  return { daylight, dusk, phase };
}

export function startPanorama(canvas: HTMLCanvasElement, base: string, reducedMotion: boolean, lite = false) {
  // lite (phones): half-size faces, no antialiasing, 1x pixels and a coarser sphere.
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, powerPreference: lite ? 'low-power' : 'default' });
  renderer.setPixelRatio(lite ? 1 : Math.min(window.devicePixelRatio, 1.5));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 20);
  camera.rotation.order = 'YXZ';

  const tex = new THREE.CubeTextureLoader()
    .setPath(lite ? `${base}sm/` : base)
    .load(['px.jpg', 'nx.jpg', 'py.jpg', 'ny.jpg', 'pz.jpg', 'nz.jpg'], () => render(performance.now()));
  const skyTex = new THREE.CubeTextureLoader()
    .setPath(base)
    .load(['sky-px.png', 'sky-nx.png', 'sky-py.png', 'sky-ny.png', 'sky-pz.png', 'sky-nz.png']);
  skyTex.colorSpace = THREE.NoColorSpace;
  // Raw sRGB in, raw sRGB out: the shader works on the screenshot colours directly.
  tex.colorSpace = THREE.NoColorSpace;

  const tod = timeOfDay();
  const uniforms = {
    map: { value: tex }, skyMap: { value: skyTex }, time: { value: 0 }, motion: { value: reducedMotion ? 0 : 1 },
    daylight: { value: tod.daylight }, dusk: { value: tod.dusk },
  };
  canvas.closest('.pano-wrap')?.setAttribute('data-phase', tod.phase);
  // Re-check the clock every minute so the light shifts if the page stays open.
  setInterval(() => { const t = timeOfDay(); uniforms.daylight.value = t.daylight; uniforms.dusk.value = t.dusk; canvas.closest('.pano-wrap')?.setAttribute('data-phase', t.phase); }, 60_000);
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(10, lite ? 48 : 96, lite ? 32 : 64),
    new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, side: THREE.BackSide, depthWrite: false }),
  );
  scene.add(sky);

  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(() => { resize(); render(performance.now()); }).observe(canvas);
  resize();

  const t0 = performance.now();
  const START = 0; // start facing north (-z), toward the smithy
  const render = (now: number) => {
    const t = (now - t0) / 1000;
    uniforms.time.value = t;
    const spin = reducedMotion ? 0 : t;
    camera.rotation.y = START - spin * 0.04;                 // slow turn, about 2.6 minutes per circle
    camera.rotation.x = 0.06 + Math.sin(spin * 0.15) * 0.03; // look slightly up, with a gentle sway
    renderer.render(scene, camera);
  };

  let running = true;
  const loop = (now: number) => { render(now); if (running) requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  const setRunning = (on: boolean) => {
    if (on && !running) { running = true; requestAnimationFrame(loop); }
    running = on;
  };
  document.addEventListener('visibilitychange', () => setRunning(!document.hidden));
  new IntersectionObserver(([e]) => setRunning(e.isIntersecting)).observe(canvas);
}
