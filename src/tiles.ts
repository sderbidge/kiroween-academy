import Phaser from 'phaser';
import { css } from './wizard';
import { getTheme } from './theme';

/** Tile indices. Floor tiles are opaque; prop tiles (pillar, brazier, barrel, crate, cobweb) are transparent. */
export const T = {
  VOID: 0, COBBLE_A: 1, COBBLE_B: 2, COBBLE_C: 3, SHADE: 4, CAP: 5, FACE: 6, BASE: 7, SIDE: 8, TORCH: 9,
  BANNER_A: 10, BANNER_B: 11, SLIT: 12, DOOR: 13, GATE_TL: 14, GATE_TR: 15, GATE_BL: 16, GATE_BR: 17,
  CARPET_L: 18, CARPET_R: 19, PILLAR_BASE: 20, PILLAR_TOP: 21, BASIN: 22, WATER: 23, WATER2: 24,
  STAIRS1: 25, STAIRS2: 26, STAIRS3: 27, DARK_L: 28, DARK_R: 29, RAIL: 30, BRAZIER: 31, BARREL: 32,
  CRATE: 33, GRATE: 34, BONES: 35, COBWEB: 36, MOSS: 37,
  FLAG_A: 38, FLAG_B: 39, WORN: 40, CRACKED: 41, PUDDLE: 42, RUNE_TL: 43, RUNE_TR: 44, RUNE_BL: 45, RUNE_BR: 46,
} as const;
export const TILE = 16;
const COUNT = 47;

function rng(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const mul = (n: number, f: number) => {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * f)));
  return (c((n >> 16) & 255) << 16) | (c((n >> 8) & 255) << 8) | c(n & 255);
};

/** Builds the castle tileset ('tiles') for the current art theme and registers a frame 't<N>' per tile. */
export function makeTileset(scene: Phaser.Scene) {
  const th = getTheme();
  if (scene.textures.exists('tiles')) {
    if ((scene.textures.get('tiles') as unknown as { themeId?: string }).themeId === th.id) return;
    scene.textures.remove('tiles');
  }
  const tex = scene.textures.createCanvas('tiles', TILE * COUNT, TILE)!;
  (tex as unknown as { themeId: string }).themeId = th.id;
  const c = tex.getContext();
  const rand = rng(7);

  // px clips to the tile so nothing bleeds into the neighbour
  const px = (i: number, x: number, y: number, col: number, w = 1, h = 1) => {
    if (x < 0) { w += x; x = 0; } if (y < 0) { h += y; y = 0; }
    if (x + w > TILE) w = TILE - x; if (y + h > TILE) h = TILE - y;
    if (w <= 0 || h <= 0) return;
    c.fillStyle = css(col); c.fillRect(i * TILE + x, y, w, h);
  };
  const fill = (i: number, col: number) => px(i, 0, 0, col, TILE, TILE);
  const shade = (i: number, x: number, y: number, w: number, h: number, a: number, col = 0x000000) => {
    if (x < 0) { w += x; x = 0; } if (y < 0) { h += y; y = 0; }
    if (x + w > TILE) w = TILE - x; if (y + h > TILE) h = TILE - y;
    if (w <= 0 || h <= 0) return;
    c.fillStyle = `rgba(${(col >> 16) & 255},${(col >> 8) & 255},${col & 255},${a})`; c.fillRect(i * TILE + x, y, w, h);
  };
  const pick = <U,>(a: U[], r = rand) => a[Math.floor(r() * a.length)];
  const [mortar, s1, s2, s3] = th.stone;
  const iron = 0x2a2a34, gold = 0xe8c040;
  const voidCol = mul(th.wall[1], 0.3);

  // ---- floor ----
  fill(T.VOID, voidCol);
  for (let k = 0; k < 10; k++) px(T.VOID, Math.floor(rand() * 16), Math.floor(rand() * 16), mul(th.wall[1], 0.45));
  const cobble = (i: number, variant: number) => {
    const r = rng(100 + variant * 17);
    fill(i, mortar);
    let y = 0;
    for (let row = 0; row < 3; row++) {
      const h = [5, 5, 6][(row + variant) % 3];
      let x = -Math.floor(r() * 4);
      while (x < TILE) {
        const w = 5 + Math.floor(r() * 3);
        px(i, x + 1, y + 1, pick([s1, s2], r), w - 1, h - 1);
        px(i, x + 1, y + 1, s3, w - 1, 1);
        if (r() < 0.25) px(i, x + 2 + Math.floor(r() * 2), y + 2 + Math.floor(r() * 2), mortar);
        x += w;
      }
      y += h;
    }
  };
  cobble(T.COBBLE_A, 0); cobble(T.COBBLE_B, 1); cobble(T.COBBLE_C, 2);
  px(T.COBBLE_C, 4, 3, mortar, 5, 1); px(T.COBBLE_C, 8, 4, mortar, 1, 3);          // crack
  cobble(T.SHADE, 0); shade(T.SHADE, 0, 0, 16, 2, 0.5); shade(T.SHADE, 0, 2, 16, 2, 0.32); shade(T.SHADE, 0, 4, 16, 3, 0.16);
  cobble(T.MOSS, 1);
  for (let k = 0; k < 26; k++) px(T.MOSS, Math.floor(rand() * 16), Math.floor(rand() * 16), pick(th.leaf), 1 + Math.floor(rand() * 2), 1);
  cobble(T.GRATE, 0);
  px(T.GRATE, 2, 2, mortar, 12, 12); px(T.GRATE, 3, 3, 0x07060c, 10, 10);
  for (let x = 4; x < 13; x += 3) px(T.GRATE, x, 3, iron, 1, 10);
  px(T.GRATE, 3, 7, iron, 10, 1);
  cobble(T.BONES, 2);
  px(T.BONES, 4, 5, 0xe8e4d0, 5, 4); px(T.BONES, 5, 9, 0xe8e4d0, 3, 1); px(T.BONES, 5, 6, 0x1a1418, 1, 2); px(T.BONES, 7, 6, 0x1a1418, 1, 2);
  px(T.BONES, 9, 11, 0xe8e4d0, 6, 1); px(T.BONES, 14, 10, 0xe8e4d0, 1, 3); px(T.BONES, 9, 12, 0xbfb9a2, 5, 1);

  // ---- walls ----
  const bricks = (i: number) => {
    fill(i, th.mortar);
    for (let r = 0; r < 4; r++) for (let bx = -(r % 2) * 4; bx < TILE; bx += 8) {
      const x0 = Math.max(0, bx), x1 = Math.min(TILE - 1, bx + 6);
      px(i, x0, r * 4, pick([th.wall[0], th.wall[0], th.wall[1]]), x1 - x0 + 1, 3);
      px(i, x0, r * 4, th.wall[2], x1 - x0 + 1, 1);
    }
  };
  // battlement row (merlons on the back edge, walkway, then the top of the face)
  fill(T.CAP, voidCol);
  for (const x0 of [0, 8]) { px(T.CAP, x0, 0, th.wall[0], 6, 5); px(T.CAP, x0, 0, th.wall[2], 6, 1); px(T.CAP, x0 + 5, 0, th.wall[1], 1, 5); px(T.CAP, x0, 4, th.wall[1], 6, 1); }
  px(T.CAP, 0, 5, th.wall[2], TILE, 6); px(T.CAP, 0, 8, th.wall[1], TILE, 1);
  for (const x of [4, 12]) px(T.CAP, x, 5, th.wall[1], 1, 3);
  px(T.CAP, 0, 11, th.wall[0], TILE, 5); px(T.CAP, 0, 11, th.wall[2], TILE, 1); px(T.CAP, 0, 13, th.mortar, TILE, 1);
  for (const x of [3, 11]) px(T.CAP, x, 11, th.mortar, 1, 2);
  bricks(T.FACE); shade(T.FACE, 0, 0, 16, 2, 0.28);
  bricks(T.BASE); px(T.BASE, 0, 13, th.wall[1], TILE, 3); px(T.BASE, 0, 13, th.mortar, TILE, 1); shade(T.BASE, 0, 13, 16, 3, 0.25);
  // top of the side and south walls: big stone blocks seen from above
  fill(T.SIDE, th.wall[1]);
  for (let by = 0; by < 2; by++) for (let bx = 0; bx < 2; bx++) {
    px(T.SIDE, bx * 8 + 1, by * 8 + 1, pick([th.wall[2], th.wall[0]]), 7, 7); px(T.SIDE, bx * 8 + 1, by * 8 + 1, th.wall[2], 7, 1);
  }
  shade(T.SIDE, 0, 0, 16, 16, 0.05);

  bricks(T.TORCH); shade(T.TORCH, 0, 0, 16, 2, 0.28);
  px(T.TORCH, 7, 8, th.trunk[0], 2, 4); px(T.TORCH, 5, 7, 0x3a3a46, 6, 2);
  px(T.TORCH, 6, 3, 0xff8a20, 4, 5); px(T.TORCH, 7, 1, 0xffd060, 2, 5); px(T.TORCH, 5, 5, 0xffb040, 1, 2); px(T.TORCH, 10, 5, 0xffb040, 1, 2);
  shade(T.TORCH, 3, 0, 10, 2, 0.25);

  const cloth = th.roof[0];
  bricks(T.BANNER_A); shade(T.BANNER_A, 0, 0, 16, 2, 0.28);
  px(T.BANNER_A, 2, 1, th.wood[0], 12, 2); px(T.BANNER_A, 3, 3, cloth, 10, 13); px(T.BANNER_A, 3, 3, th.roof[1], 1, 13); px(T.BANNER_A, 12, 3, th.roof[1], 1, 13);
  px(T.BANNER_A, 4, 4, gold, 8, 1); px(T.BANNER_A, 7, 7, gold, 2, 1); px(T.BANNER_A, 6, 8, gold, 4, 1); px(T.BANNER_A, 7, 9, gold, 2, 1);
  bricks(T.BANNER_B); px(T.BANNER_B, 0, 13, th.wall[1], TILE, 3);
  px(T.BANNER_B, 3, 0, cloth, 10, 9); px(T.BANNER_B, 3, 0, th.roof[1], 1, 9); px(T.BANNER_B, 12, 0, th.roof[1], 1, 9);
  px(T.BANNER_B, 3, 9, cloth, 4, 3); px(T.BANNER_B, 9, 9, cloth, 4, 3); px(T.BANNER_B, 4, 12, cloth, 2, 1); px(T.BANNER_B, 10, 12, cloth, 2, 1);
  px(T.BANNER_B, 3, 8, gold, 10, 1); px(T.BANNER_B, 7, 2, gold, 2, 3); px(T.BANNER_B, 6, 3, gold, 4, 1);
  shade(T.BANNER_B, 0, 13, 16, 3, 0.25);

  bricks(T.SLIT); shade(T.SLIT, 0, 0, 16, 2, 0.28);
  px(T.SLIT, 5, 2, th.wall[2], 6, 12); px(T.SLIT, 7, 3, 0x0a0818, 2, 10); px(T.SLIT, 6, 5, 0x0a0818, 4, 7); px(T.SLIT, 7, 5, th.glass, 2, 5);

  bricks(T.DOOR); px(T.DOOR, 1, 1, th.wall[2], 14, 15); px(T.DOOR, 2, 0, th.wall[2], 12, 1);
  px(T.DOOR, 3, 3, th.door[1], 10, 13); px(T.DOOR, 4, 2, th.door[1], 8, 1);
  for (const x of [5, 8, 11]) px(T.DOOR, x, 3, th.door[0], 1, 13);
  px(T.DOOR, 3, 6, iron, 10, 1); px(T.DOOR, 3, 11, iron, 10, 1); px(T.DOOR, 10, 8, gold, 2, 2);
  shade(T.DOOR, 0, 13, 16, 3, 0.2);

  // grand gate: arch opening (circle radius 13 around (16,18)); BL/BR are the double doors
  const arch = (i: number, mirror: boolean) => {
    bricks(i);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const xx = mirror ? 15 - x : x, d = Math.hypot(xx - 16, y - 18);
      if (d <= 12.5) px(i, x, y, 0x0a0612);
      else if (d <= 15) px(i, x, y, th.wall[2]);
    }
  };
  arch(T.GATE_TL, false); arch(T.GATE_TR, true);
  const doorHalf = (i: number, mirror: boolean) => {
    bricks(i);
    const x0 = mirror ? 0 : 3, w = 13;
    px(i, mirror ? 0 : 1, 0, th.wall[2], mirror ? 3 : 2, 16);                  // outer jamb
    if (mirror) px(i, 13, 0, th.wall[2], 3, 16);
    px(i, x0, 0, th.door[1], w, 15);
    for (let x = x0 + 2; x < x0 + w; x += 3) px(i, x, 0, th.door[0], 1, 15);
    px(i, x0, 4, iron, w, 1); px(i, x0, 10, iron, w, 1);
    px(i, mirror ? 1 : 13, 7, gold, 2, 3);
    px(i, 0, 15, th.wall[1], TILE, 1); shade(i, 0, 13, 16, 3, 0.2);
  };
  doorHalf(T.GATE_BL, false); doorHalf(T.GATE_BR, true);
  // fix: the left half's right edge meets the right half (no jamb there)
  px(T.GATE_BL, 13, 0, th.door[1], 3, 15); px(T.GATE_BR, 0, 0, th.door[1], 3, 15);

  // ---- carpet ----
  const carpet = (i: number, left: boolean) => {
    fill(i, th.roof[0]);
    px(i, left ? 0 : 14, 0, gold, 2, 16); px(i, left ? 2 : 13, 0, th.roof[1], 1, 16);
    for (let y = 2; y < 16; y += 6) { const cx = left ? 10 : 5; px(i, cx, y, gold, 1, 1); px(i, cx - 1, y + 1, gold, 3, 1); px(i, cx, y + 2, gold, 1, 1); }
    shade(i, 0, 0, 16, 16, 0.04);
  };
  carpet(T.CARPET_L, true); carpet(T.CARPET_R, false);

  // ---- props (transparent) ----
  const column = (i: number, y0: number, y1: number) => {
    px(i, 5, y0, s1, 6, y1 - y0); px(i, 5, y0, s3, 2, y1 - y0); px(i, 9, y0, mortar, 2, y1 - y0); px(i, 7, y0, s2, 1, y1 - y0);
  };
  column(T.PILLAR_TOP, 6, 16);
  px(T.PILLAR_TOP, 2, 2, s3, 12, 1); px(T.PILLAR_TOP, 2, 3, s2, 12, 2); px(T.PILLAR_TOP, 3, 5, s1, 10, 1); px(T.PILLAR_TOP, 3, 6, mortar, 10, 1);
  column(T.PILLAR_BASE, 0, 10);
  shade(T.PILLAR_BASE, 1, 13, 14, 3, 0.35);
  px(T.PILLAR_BASE, 3, 9, mortar, 10, 1); px(T.PILLAR_BASE, 3, 10, s2, 10, 4); px(T.PILLAR_BASE, 3, 10, s3, 10, 1); px(T.PILLAR_BASE, 3, 13, mortar, 10, 1);

  fill(T.BASIN, s1); px(T.BASIN, 0, 0, s3, TILE, 2); px(T.BASIN, 0, 14, mortar, TILE, 2); px(T.BASIN, 0, 7, s2, TILE, 1);
  for (const x of [5, 12]) px(T.BASIN, x, 2, mortar, 1, 5);
  const water = (i: number, shift: number) => {
    const r2 = rng(11); const sp = () => Math.floor(r2() * TILE);
    fill(i, th.water[0]);
    for (let k = 0; k < 22; k++) px(i, sp(), sp(), th.water[1]);
    for (const y of [2, 7, 12]) { const x = (y * 3 + shift) % 12; px(i, x, y, th.water[2], 4, 1); px(i, x + 1, y + 1, th.water[1], 3, 1); }
  };
  water(T.WATER, 0); water(T.WATER2, 5);

  // stairs going down into the dungeon, each tile darker than the last
  [T.STAIRS1, T.STAIRS2, T.STAIRS3].forEach((t, k) => {
    fill(t, s1);
    for (let r = 0; r < 4; r++) { px(t, 0, r * 4, s3, TILE, 1); px(t, 0, r * 4 + 1, s2, TILE, 2); px(t, 0, r * 4 + 3, mortar, TILE, 1); }
    shade(t, 0, 0, 16, 16, [0.2, 0.45, 0.7][k], 0x05030f);
  });
  const dark = (i: number, left: boolean) => {
    fill(i, 0x0a0812);
    px(i, 0, 0, th.wall[2], TILE, 2); px(i, left ? 0 : 13, 0, th.wall[2], 3, 16);
    for (let x = left ? 4 : 1; x < (left ? 16 : 13); x += 3) px(i, x, 0, 0x5a5a6a, 1, 16);
    px(i, left ? 3 : 0, 6, 0x5a5a6a, 13, 1); px(i, left ? 3 : 0, 12, 0x5a5a6a, 13, 1);
    px(i, 5, 8, 0x3a1a5a, 6, 5); px(i, 7, 9, 0x6a3aa0, 2, 2);
  };
  dark(T.DARK_L, true); dark(T.DARK_R, false);

  fill(T.RAIL, s1); px(T.RAIL, 0, 0, s3, TILE, 5); px(T.RAIL, 0, 0, s3, TILE, 1); px(T.RAIL, 0, 5, mortar, TILE, 1);
  px(T.RAIL, 0, 6, s2, TILE, 8); px(T.RAIL, 7, 6, mortar, 1, 8); px(T.RAIL, 0, 14, mortar, TILE, 2); shade(T.RAIL, 0, 14, 16, 2, 0.2);

  shade(T.BRAZIER, 2, 13, 12, 3, 0.3);
  px(T.BRAZIER, 4, 11, iron, 2, 4); px(T.BRAZIER, 10, 11, iron, 2, 4); px(T.BRAZIER, 3, 8, iron, 10, 3); px(T.BRAZIER, 4, 11, iron, 8, 1);
  px(T.BRAZIER, 3, 8, 0x8a8a9a, 10, 1); px(T.BRAZIER, 5, 8, 0xff5a20, 6, 1);
  px(T.BRAZIER, 6, 3, 0xff8a20, 4, 5); px(T.BRAZIER, 7, 1, 0xffd060, 2, 4); px(T.BRAZIER, 5, 5, 0xffb040, 1, 3); px(T.BRAZIER, 10, 5, 0xffb040, 1, 3);

  shade(T.BARREL, 2, 13, 12, 3, 0.3);
  px(T.BARREL, 4, 2, th.wood[1], 8, 2); px(T.BARREL, 5, 2, th.wood[0], 6, 1);
  px(T.BARREL, 4, 4, th.wood[0], 8, 1); px(T.BARREL, 3, 5, th.wood[0], 10, 8); px(T.BARREL, 4, 13, th.wood[0], 8, 1);
  px(T.BARREL, 4, 4, th.wood[1], 2, 9); px(T.BARREL, 8, 4, th.wood[1], 1, 9);
  px(T.BARREL, 3, 5, iron, 10, 1); px(T.BARREL, 3, 11, iron, 10, 1); px(T.BARREL, 4, 4, iron, 8, 1);

  shade(T.CRATE, 1, 13, 14, 3, 0.3);
  px(T.CRATE, 2, 4, th.wood[0], 12, 10); px(T.CRATE, 3, 5, th.wood[1], 10, 8); px(T.CRATE, 2, 4, th.wood[1], 12, 1);
  for (let k = 0; k < 8; k++) { px(T.CRATE, 3 + k, 5 + k, th.wood[0]); px(T.CRATE, 12 - k, 5 + k, th.wood[0]); }
  px(T.CRATE, 2, 13, th.wood[0], 12, 1);

  // cobweb in a corner
  c.fillStyle = 'rgba(235,235,245,0.7)';
  const line = (x0: number, y0: number, x1: number, y1: number) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let k = 0; k <= n; k++) c.fillRect(T.COBWEB * TILE + Math.round(x0 + ((x1 - x0) * k) / n), Math.round(y0 + ((y1 - y0) * k) / n), 1, 1); };
  line(0, 0, 15, 4); line(0, 0, 13, 10); line(0, 0, 9, 14); line(0, 0, 4, 15);
  line(5, 1, 3, 5); line(9, 2, 6, 9); line(12, 3, 8, 11);

  // ---- extra floor variety ----
  fill(T.FLAG_A, mortar);                                         // big square flagstones
  for (const [fx, fy] of [[0, 0], [8, 0], [0, 8], [8, 8]]) {
    px(T.FLAG_A, fx + 1, fy + 1, ((fx + fy) / 8) % 2 ? s2 : s1, 7, 7); px(T.FLAG_A, fx + 1, fy + 1, s3, 7, 1); px(T.FLAG_A, fx + 1, fy + 1, s3, 1, 7);
    px(T.FLAG_A, fx + 7, fy + 2, mortar, 1, 6);
  }
  fill(T.FLAG_B, mortar);                                         // long slabs in running bond
  for (const [fy, off] of [[0, 0], [8, 8]]) {
    px(T.FLAG_B, 1, fy + 1, s2, 14, 7); px(T.FLAG_B, 1, fy + 1, s3, 14, 1); px(T.FLAG_B, (off + 8) % 16, fy + 1, mortar, 1, 7);
  }
  px(T.FLAG_B, 3, 4, s1, 3, 1); px(T.FLAG_B, 10, 12, s1, 4, 1);
  cobble(T.WORN, 0); shade(T.WORN, 0, 0, 16, 16, 0.14, 0xffffff);   // smoothed by many boots
  for (let k = 0; k < 14; k++) px(T.WORN, Math.floor(rand() * 16), Math.floor(rand() * 16), s3);
  cobble(T.CRACKED, 1);
  for (let k = 0; k < 16; k++) { const x = 2 + Math.round(k * 0.8) + (k % 3 === 0 ? 1 : 0); px(T.CRACKED, x, k, 0x05030f); if (k % 4 === 0) px(T.CRACKED, x + 1, k, mortar); }
  px(T.CRACKED, 9, 5, 0x05030f, 3, 1); px(T.CRACKED, 5, 10, 0x05030f, 3, 1);
  cobble(T.PUDDLE, 2);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const d = ((x - 8) / 6.5) ** 2 + ((y - 8.5) / 4) ** 2;
    if (d <= 1) px(T.PUDDLE, x, y, d > 0.7 ? th.water[1] : th.water[0]);
  }
  px(T.PUDDLE, 5, 7, th.water[2], 4, 1); px(T.PUDDLE, 9, 10, th.water[2], 2, 1);
  const runeCol = 0x7af0ff;
  [[T.RUNE_TL, 16, 16], [T.RUNE_TR, 0, 16], [T.RUNE_BL, 16, 0], [T.RUNE_BR, 0, 0]].forEach(([tile, cx, cy]) => {
    cobble(tile, 1); shade(tile, 0, 0, 16, 16, 0.4, 0x05030f);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy);
      const spoke = Math.abs(dx) < 0.9 || Math.abs(dy) < 0.9 || Math.abs(Math.abs(dx) - Math.abs(dy)) < 0.9;
      if ((d >= 12 && d < 13.5) || (d >= 6 && d < 7.2) || (spoke && d >= 8 && d < 11.5)) px(tile, x, y, runeCol);
      else if (d < 1.6) px(tile, x, y, 0xffffff);
    }
  });

  tex.refresh();
  for (let i = 0; i < COUNT; i++) tex.add(`t${i}`, 0, i * TILE, 0, TILE, TILE);
}

export interface Door { x: number; y: number; name: string; scene: string; ly: number }   // x may be .5 for two-tile gates
export interface Prop { kind: 'pillar' | 'brazier' | 'barrel' | 'crate' | 'cobweb'; x: number; y: number }
export interface Light { x: number; y: number; kind: 'torch' | 'brazier' | 'slit' | 'rune' }
export const MAP_W = 48, MAP_H = 34;

/** Castle courtyard: keep wall with gate to the north, colonnade, fountain, and a dungeon stairwell to the south. */
export function buildHubMap() {
  const rand = rng(42);
  const ground: number[][] = Array.from({ length: MAP_H }, () => Array.from({ length: MAP_W }, () => T.VOID as number));
  const walls: number[][] = Array.from({ length: MAP_H }, () => Array.from({ length: MAP_W }, () => -1));
  const props: Prop[] = [], lights: Light[] = [];
  const set = (g: number[][], x: number, y: number, t: number) => { g[y][x] = t; };

  // floor: a mix of cobbles, with big flagstones around the fountain and a worn track along the north wall
  for (let y = 4; y <= 30; y++) for (let x = 4; x <= 43; x++) {
    const r = rand();
    set(ground, x, y, r < 0.26 ? T.COBBLE_A : r < 0.52 ? T.COBBLE_B : r < 0.70 ? T.COBBLE_C : r < 0.77 ? T.WORN : r < 0.82 ? T.CRACKED : r < 0.86 ? T.MOSS : r < 0.93 ? T.FLAG_A : T.FLAG_B);
  }
  for (let y = 8; y <= 20; y++) for (let x = 17; x <= 30; x++) set(ground, x, y, ((x >> 1) + (y >> 1)) % 2 ? T.FLAG_A : T.FLAG_B);
  for (let x = 10; x <= 37; x++) { set(ground, x, 5, T.WORN); set(ground, x, 6, rand() < 0.6 ? T.WORN : T.COBBLE_A); }
  for (let x = 4; x <= 43; x++) set(ground, x, 4, T.SHADE);
  for (const [rx, ry] of [[15, 22], [31, 22]]) {                       // arcane circles
    set(ground, rx, ry, T.RUNE_TL); set(ground, rx + 1, ry, T.RUNE_TR); set(ground, rx, ry + 1, T.RUNE_BL); set(ground, rx + 1, ry + 1, T.RUNE_BR);
    lights.push({ x: rx, y: ry, kind: 'rune' });
  }
  for (const [x, y] of [[7, 12], [12, 17], [33, 9], [40, 24], [27, 29], [8, 25], [36, 17]]) set(ground, x, y, T.PUDDLE);
  for (const [x, y] of [[12, 24], [35, 11], [15, 29], [34, 26]]) set(ground, x, y, T.GRATE);
  for (const [x, y] of [[5, 27], [41, 7], [20, 28], [30, 27]]) set(ground, x, y, T.BONES);

  // walls: north keep face, side and south wall tops
  for (let x = 2; x <= 45; x++) set(walls, x, 1, T.CAP);
  for (let x = 4; x <= 43; x++) { set(walls, x, 2, T.FACE); set(walls, x, 3, T.BASE); }
  for (let y = 2; y <= 32; y++) for (const x of [2, 3, 44, 45]) set(walls, x, y, T.SIDE);
  for (let x = 2; x <= 45; x++) { set(walls, x, 31, T.SIDE); set(walls, x, 32, T.SIDE); }

  // north wall features
  for (const x of [7, 12, 19, 28, 35, 40]) { set(walls, x, 2, T.TORCH); lights.push({ x, y: 2, kind: 'torch' }); }
  for (const x of [16, 31]) { set(walls, x, 2, T.BANNER_A); set(walls, x, 3, T.BANNER_B); }
  for (const x of [5, 42]) { set(walls, x, 2, T.SLIT); lights.push({ x, y: 2, kind: 'slit' }); }
  set(walls, 10, 3, T.DOOR); set(walls, 37, 3, T.DOOR);
  set(walls, 23, 2, T.GATE_TL); set(walls, 24, 2, T.GATE_TR); set(walls, 23, 3, T.GATE_BL); set(walls, 24, 3, T.GATE_BR);

  // carpet runner from the gate, split by the fountain
  for (let y = 4; y <= 25; y++) { if (y >= 12 && y <= 15) continue; set(ground, 23, y, T.CARPET_L); set(ground, 24, y, T.CARPET_R); }

  // fountain
  for (let y = 12; y <= 15; y++) for (let x = 22; x <= 25; x++) set(walls, x, y, T.BASIN);
  for (const [x, y] of [[23, 13], [24, 13], [23, 14], [24, 14]]) set(walls, x, y, T.WATER);

  // dungeon stairwell
  for (let x = 22; x <= 25; x++) { set(walls, x, 26, -1); set(ground, x, 26, T.STAIRS1); set(ground, x, 27, T.STAIRS2); set(ground, x, 28, T.STAIRS3); }
  for (let y = 26; y <= 29; y++) { set(walls, 21, y, T.RAIL); set(walls, 26, y, T.RAIL); }
  set(walls, 22, 29, T.RAIL); set(walls, 25, 29, T.RAIL); set(walls, 23, 29, T.DARK_L); set(walls, 24, 29, T.DARK_R);
  for (let x = 21; x <= 26; x++) set(walls, x, 30, T.RAIL);

  // props (y-sorted sprites)
  for (const x of [9, 38]) for (const y of [9, 15, 21, 27]) props.push({ kind: 'pillar', x, y });
  for (const [x, y] of [[21, 5], [26, 5], [6, 20], [41, 20], [19, 27], [28, 27]]) { props.push({ kind: 'brazier', x, y }); lights.push({ x, y, kind: 'brazier' }); }
  for (const [x, y] of [[5, 5], [6, 5], [5, 6]]) props.push({ kind: 'crate', x, y });
  for (const [x, y] of [[41, 5], [42, 5], [42, 6]]) props.push({ kind: 'barrel', x, y });
  for (const [x, y] of [[5, 29], [5, 28], [6, 29]]) props.push({ kind: 'barrel', x, y });
  for (const [x, y] of [[42, 29], [41, 29], [42, 28]]) props.push({ kind: 'crate', x, y });
  for (const [x, y] of [[4, 4], [43, 4]]) props.push({ kind: 'cobweb', x, y });

  const doors: Door[] = [
    { x: 23.5, y: 3, name: 'Race Gate', scene: 'Modes', ly: 3 * TILE - 40 },
    { x: 10, y: 3, name: 'Boutique', scene: 'Boutique', ly: 3 * TILE - 40 },
    { x: 37, y: 3, name: 'Broom Shop', scene: 'Shop', ly: 3 * TILE - 40 },
    { x: 23.5, y: 29, name: 'Mirror Chamber', scene: 'Mirror', ly: 25 * TILE },
  ];
  return { ground, walls, props, lights, doors };
}
