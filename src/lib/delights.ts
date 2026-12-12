// Small delights: optional click sounds, "advancement made" toasts for a few
// site milestones, and a hidden easter egg. Progress is kept in localStorage.
import { iconRects } from './icons';

const KEY = 'ash:earned', PAGES = 'ash:pages', SEEN = 'ash:seen', SOUND = 'ash:sound';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const read = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) ?? '') as T; } catch { return d; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };

// ---------- sound (synthesised, off until the visitor turns it on) ----------
let ctx: AudioContext | null = null;
const soundOn = () => read<boolean>(SOUND, false);
function tone(freq: number, start: number, dur: number, type: OscillatorType = 'square', vol = 0.05) {
  ctx ??= new AudioContext();
  const t = ctx.currentTime + start, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
}
const click = () => { if (soundOn()) { tone(520, 0, 0.05); tone(260, 0.02, 0.06, 'triangle', 0.04); } };
const chime = () => { if (soundOn()) { [660, 880, 1320].forEach((f, i) => tone(f, i * 0.09, 0.22, 'triangle', 0.05)); } };

function syncToggles() {
  document.querySelectorAll<HTMLButtonElement>('[data-sound-toggle]').forEach((b) => {
    const on = soundOn();
    b.setAttribute('aria-pressed', String(on));
    b.querySelector('.sound-state')!.textContent = on ? 'On' : 'Off';
  });
}
document.querySelectorAll<HTMLButtonElement>('[data-sound-toggle]').forEach((b) =>
  b.addEventListener('click', () => { write(SOUND, !soundOn()); syncToggles(); click(); }),
);
syncToggles();
document.addEventListener('click', (e) => {
  const t = (e.target as HTMLElement).closest('a, button');
  if (t && !t.hasAttribute('data-sound-toggle')) click();
}, true);

// ---------- toasts ----------
const svg = (name: string, size = 32) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true">${iconRects(name)
    .map((r) => `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="1" fill="${r.fill}"/>`).join('')}</svg>`;
const stack = document.createElement('div');
stack.className = 'toasts'; stack.setAttribute('role', 'status'); stack.setAttribute('aria-live', 'polite');
document.body.append(stack);
const queue: (() => void)[] = []; let busy = false;
function toast(title: string, icon: string, label = 'Advancement made!') {
  queue.push(() => {
    busy = true;
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<span class="toast-icon">${svg(icon)}</span><span><b>${label}</b><span>${title}</span></span>`;
    stack.append(el); chime();
    setTimeout(() => el.classList.add('out'), 3800);
    setTimeout(() => { el.remove(); busy = false; queue.shift(); queue[0]?.(); }, reduced ? 4000 : 4300);
  });
  if (!busy && queue.length === 1) queue[0]();
}
export function earn(id: string, title: string, icon: string) {
  const got = read<string[]>(KEY, []);
  if (got.includes(id)) return;
  write(KEY, [...got, id]);
  toast(title, icon);
}

// ---------- milestones ----------
const base = (document.querySelector<HTMLElement>('[data-base]')?.dataset.base ?? '/').replace(/\/$/, '');
const page = location.pathname.slice(base.length).replace(/\/$/, '') || '/';
setTimeout(() => {
  earn('hello', 'Hello, World: visited the site', 'house');
  const pages = Array.from(new Set([...read<string[]>(PAGES, []), page]));
  write(PAGES, pages);
  if (['/', '/advancements', '/about', '/resume'].every((p) => pages.includes(p))) earn('explorer', 'Explorer: visited every page', 'trophy');
}, 1200);
document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href$="resume.pdf"]');
  if (a) earn('paper', 'Paper Trail: opened the resume', 'scroll');
});
// Pages announce things worth counting: dispatchEvent(new CustomEvent('delight:seen', { detail: { group, key, total } }))
addEventListener('delight:seen', (e) => {
  const { group, key, total } = (e as CustomEvent).detail as { group: string; key: string; total: number };
  const seen = read<Record<string, string[]>>(SEEN, {});
  const list = Array.from(new Set([...(seen[group] ?? []), key]));
  write(SEEN, { ...seen, [group]: list });
  if (group === 'travel' && list.length >= total) earn('travel', 'Frequent Flyer: opened every trip', 'flag_jp');
});

// ---------- easter egg: the Konami code, or tap your name on the home page 7 times ----------
function secret() {
  earn('secret', 'Secret Found: you know the code', 'star');
  if (reduced) return;
  const layer = document.createElement('div');
  layer.className = 'starburst'; layer.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 36; i++) {
    const s = document.createElement('span');
    const a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 45;
    s.style.setProperty('--dx', `${Math.cos(a) * d}vmax`);
    s.style.setProperty('--dy', `${Math.sin(a) * d}vmax`);
    s.style.setProperty('--r', `${Math.round(Math.random() * 720 - 360)}deg`);
    s.style.animationDelay = `${Math.random() * 0.25}s`;
    s.innerHTML = svg(['star', 'coin', 'trophy', 'heart'][i % 4], 20 + Math.round(Math.random() * 3) * 8);
    layer.append(s);
  }
  document.body.append(layer);
  if (soundOn()) [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.14, 'square', 0.04));
  setTimeout(() => layer.remove(), 2200);
}
const CODE = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let pos = 0;
addEventListener('keydown', (e) => {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  pos = k === CODE[pos] ? pos + 1 : k === CODE[0] ? 1 : 0;
  if (pos === CODE.length) { pos = 0; secret(); }
});
let taps: number[] = [];
document.querySelectorAll('.logo').forEach((el) => el.addEventListener('click', (e) => {
  const now = Date.now();
  taps = [...taps.filter((t) => now - t < 3000), now];
  if (taps.length >= 7) { taps = []; e.preventDefault(); secret(); }
}));
