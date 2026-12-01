import Phaser from 'phaser';
import { css } from './wizard';

export interface Potion { id: 'speed' | 'heal' | 'shield' | 'magnet'; name: string; desc: string; cost: number; color: number; glyph: [number, number][] }
export const MAX_CARRY = 5;

// Drink them in a race with keys 1-4.
export const POTIONS: Potion[] = [
  { id: 'speed', name: 'Swiftness Potion', desc: '+40% speed for 6 seconds.', cost: 25, color: 0x4aa8ff, glyph: [[6, 8], [5, 9], [6, 9], [5, 10], [4, 11]] },
  { id: 'heal', name: 'Healing Potion', desc: 'Restores 50 HP. Works even when exhausted.', cost: 20, color: 0xff5a6a, glyph: [[5, 8], [5, 9], [5, 10], [4, 9], [6, 9]] },
  { id: 'shield', name: 'Warding Potion', desc: 'Immune to all damage for 8 seconds.', cost: 30, color: 0x5af0d8, glyph: [[4, 8], [5, 8], [6, 8], [4, 9], [6, 9], [4, 10], [6, 10], [5, 11]] },
  { id: 'magnet', name: 'Magnet Potion', desc: 'Pulls in rings within a wide reach for 10 seconds.', cost: 25, color: 0xb070ff, glyph: [[4, 8], [4, 9], [4, 10], [5, 11], [6, 10], [6, 9], [6, 8]] },
];

const mul = (n: number, f: number) => {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * f)));
  return (c((n >> 16) & 255) << 16) | (c((n >> 8) & 255) << 8) | c(n & 255);
};

/** 12x15 pixel-art bottle per potion: cork, glass neck, round body, colored liquid, glyph, dark outline. Texture key 'potion_<id>'. */
export function makePotionTextures(scene: Phaser.Scene) {
  for (const p of POTIONS) {
    const key = `potion_${p.id}`;
    if (scene.textures.exists(key)) continue;
    const W = 12, H = 15, g: (number | null)[][] = Array.from({ length: H }, () => Array(W).fill(null));
    const set = (x: number, y: number, c: number) => { if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = c; };
    const glass = 0xdff0ff;
    for (const x of [5, 6]) { set(x, 1, 0x8a5a2b); set(x, 2, 0xa87240); }          // cork
    for (const x of [4, 5, 6, 7]) for (const y of [3, 4]) set(x, y, glass);           // neck
    const body = [[3, 8], [2, 9], [2, 9], [2, 9], [2, 9], [2, 9], [2, 9], [3, 8]];     // y5..12: x range
    body.forEach(([a, b], i) => { for (let x = a; x <= b; x++) set(x, 5 + i, i < 2 ? glass : p.color); });
    for (let i = 2; i < 8; i++) { set(2 + 7, 5 + i, mul(p.color, 0.65)); }            // shaded right edge
    set(3, 7, 0xffffff); set(3, 8, mul(p.color, 1.5));                                // highlight
    set(6, 7, mul(p.color, 1.4)); set(7, 7, mul(p.color, 1.4));                       // liquid surface
    for (const [x, y] of p.glyph) set(x, y, 0xffffff);
    const t = scene.textures.createCanvas(key, W + 2, H + 2)!, ctx = t.getContext();
    const ink = 0x2a1a2e;
    for (let y = -1; y <= H; y++) for (let x = -1; x <= W; x++) {
      const c = y >= 0 && x >= 0 && y < H && x < W ? g[y][x] : null;
      const near = (dx: number, dy: number) => { const yy = y + dy, xx = x + dx; return yy >= 0 && xx >= 0 && yy < H && xx < W && g[yy][xx] !== null; };
      if (c !== null) { ctx.fillStyle = css(c); ctx.fillRect(x + 1, y + 1, 1, 1); }
      else if (near(1, 0) || near(-1, 0) || near(0, 1) || near(0, -1)) { ctx.fillStyle = css(ink); ctx.fillRect(x + 1, y + 1, 1, 1); }
    }
    t.refresh();
  }
}
