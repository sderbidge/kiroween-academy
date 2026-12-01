import { Theme } from './theme';

/** One in-game day. 0 = midnight, 0.25 = 6am, 0.5 = noon, 0.75 = 6pm. */
export const DAY_MS = 180_000;
let offset = 0.4 * DAY_MS;   // start mid-morning

export const dayT = () => (((performance.now() + offset) / DAY_MS) % 1 + 1) % 1;
export const skipTime = () => { offset += DAY_MS / 8; };   // +3 in-game hours

export const lerpColor = (a: number, b: number, t: number) => {
  const ch = (s: number) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
};

/** Multiply tint and a 0..1 "how dark is it" factor (drives lamps, windows, fireflies). */
export function tintAt(t: number, th: Theme): { color: number; night: number } {
  const { day, dusk, night } = th.tint;
  const k: [number, number, number][] = [
    [0, night, 1], [0.2, night, 1], [0.27, dusk, 0.5], [0.34, day, 0],
    [0.66, day, 0], [0.73, dusk, 0.5], [0.8, night, 1], [1, night, 1],
  ];
  for (let i = 0; i < k.length - 1; i++) {
    const [t0, c0, n0] = k[i], [t1, c1, n1] = k[i + 1];
    if (t >= t0 && t <= t1) { const f = (t - t0) / (t1 - t0); return { color: lerpColor(c0, c1, f), night: n0 + (n1 - n0) * f }; }
  }
  return { color: day, night: 0 };
}

export function clockText(t: number) {
  const mins = Math.floor(t * 24 * 60), h = Math.floor(mins / 60), m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
