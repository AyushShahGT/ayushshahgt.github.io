// Slowly spinning cube panorama (title-screen style) using three.js.
// A small shader adds life to the still screenshots: grass and wheat sway in
// the wind, stars twinkle, torch-lit areas flicker, and a faint aurora drifts
// across the sky.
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
  uniform vec4 meteor;        // start azimuth, start elevation, progress 0..1 (or <0 when idle), heading
  uniform samplerCube skyMap; // white where the sky is (public/panorama/sky-*.png)
  uniform float time;
  uniform float motion;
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
      c = mix(c, c * mix(1.0, tw, motion), star);
    }

    // --- flickering torchlight: warm, orange, bright pixels ---
    float warm = smoothstep(0.35, 0.6, c.r) * step(c.g * 1.2, c.r) * step(c.b * 2.2, c.r);
    float h2 = hash(floor(d * 60.0));
    float fl = 1.0 + motion * 0.09 * (sin(time * 9.0 + h2 * 20.0) * sin(time * 5.3 + h2 * 7.0) + 0.5 * sin(time * 17.0 + h2 * 3.0));
    c *= mix(1.0, fl, warm);

    // --- aurora: slow green curtains with violet tops, only where the sky is ---
    float skyM = textureCube(skyMap, vec3(-d.x, d.y, d.z)).r;
    if (skyM > 0.0) {
      float az = atan(d.z, d.x);
      float t = time * motion;
      float wave = 0.5 * sin(az * 3.0 + t * 0.05) + 0.3 * sin(az * 7.3 - t * 0.08) + 0.2 * sin(az * 13.1 + t * 0.11);
      float center = 0.3 + 0.07 * wave;
      float h = d.y - center;
      float band = exp(-h * h / (h < 0.0 ? 0.0016 : 0.012));   // sharp lower edge, soft top
      float rays = 0.7 + 0.18 * sin(az * 41.0 + 2.0 * sin(az * 5.0 + t * 0.25) + t * 0.3) + 0.12 * sin(az * 97.0 - t * 0.21);
      float fade = 0.6 + 0.4 * sin(t * 0.17 + az * 2.0);
      vec3 col = mix(vec3(0.15, 1.0, 0.55), vec3(0.55, 0.3, 1.0), smoothstep(0.0, 0.16, h));
      float side = smoothstep(-0.2, 0.6, sin(az + 3.14159));    // strongest toward the north, where the view starts
      c += col * band * rays * fade * side * skyM * 0.36;

      // --- shooting star: a short bright streak that crosses now and then ---
      if (meteor.z >= 0.0) {
        float daz = mod(az - meteor.x + 3.14159, 6.28318) - 3.14159;
        vec2 p = vec2(daz * cos(d.y), d.y - meteor.y);
        vec2 dir = vec2(cos(meteor.w), sin(meteor.w));
        float travel = 0.5, len = 0.12;
        vec2 head = dir * travel * meteor.z;
        float along = dot(p - head, -dir);                  // 0 at the head, grows along the tail
        float across = abs(dot(p - head, vec2(-dir.y, dir.x)));
        float tail = (1.0 - smoothstep(0.0, len, along)) * step(0.0, along + 0.002);
        float life = sin(3.14159 * meteor.z);                // fade in and out
        float w = 0.0045 * (1.0 - 0.6 * smoothstep(0.0, len, along)); // thinner toward the end of the tail
        float streak = tail * (1.0 - smoothstep(0.0, w, across)) * life;
        c += vec3(0.85, 0.92, 1.0) * streak * skyM * 2.2;
      }
    }
    gl_FragColor = vec4(min(c, vec3(1.0)), 1.0);
  }
`;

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

  const uniforms = {
    map: { value: tex }, skyMap: { value: skyTex }, meteor: { value: new THREE.Vector4(0, 0, -1, 0) }, time: { value: 0 }, motion: { value: reducedMotion ? 0 : 1 },
  };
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
    // A shooting star every 9-17 s, starting a little ahead of where the camera looks.
    if (!reducedMotion) {
      if (t >= nextMeteor) {
        const viewAz = Math.atan2(-Math.cos(camera.rotation.y), -Math.sin(camera.rotation.y));
        meteorStart = t;
        const tilt = 0.35 + Math.random() * 0.5;                      // falling at a slant, left or right
        uniforms.meteor.value.set(viewAz + (Math.random() - 0.5) * 1.4, 0.38 + Math.random() * 0.16, 0, Math.random() < 0.5 ? -tilt : tilt - Math.PI);
        nextMeteor = t + 9 + Math.random() * 8;
      }
      const prog = (t - meteorStart) / 0.9;
      uniforms.meteor.value.z = prog >= 0 && prog <= 1 ? prog : -1;
    }
    renderer.render(scene, camera);
  };
  let nextMeteor = 4, meteorStart = -10;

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
