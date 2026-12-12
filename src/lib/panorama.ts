// Slowly spinning cube panorama (title-screen style) using three.js.
import * as THREE from 'three';

export function startPanorama(canvas: HTMLCanvasElement, base: string, reducedMotion: boolean) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 10);

  const tex = new THREE.CubeTextureLoader()
    .setPath(base)
    .load(['px.jpg', 'nx.jpg', 'py.jpg', 'ny.jpg', 'pz.jpg', 'nz.jpg'], () => render(performance.now()));
  tex.colorSpace = THREE.SRGBColorSpace;
  scene.background = tex;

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
    const t = reducedMotion ? 0 : (now - t0) / 1000;
    camera.rotation.order = 'YXZ';
    camera.rotation.y = START - t * 0.04;           // slow turn, about 2.6 minutes per circle
    camera.rotation.x = 0.06 + Math.sin(t * 0.15) * 0.03; // look slightly up, with a gentle sway
    renderer.render(scene, camera);
  };

  let running = !reducedMotion;
  const loop = (now: number) => { render(now); if (running) requestAnimationFrame(loop); };
  if (running) requestAnimationFrame(loop);
  const setRunning = (on: boolean) => {
    if (reducedMotion) return;
    if (on && !running) { running = true; requestAnimationFrame(loop); }
    running = on;
  };
  document.addEventListener('visibilitychange', () => setRunning(!document.hidden));
  new IntersectionObserver(([e]) => setRunning(e.isIntersecting)).observe(canvas);
}
