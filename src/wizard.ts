import Phaser from 'phaser';
import { get, HAIR_COLORS, SKIN_TONES } from './save';
import { ROBES } from './items';
import { getTheme } from './theme';

export const css = (n: number) => '#' + n.toString(16).padStart(6, '0');
const mul = (n: number, f: number) => {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * f)));
  return (c((n >> 16) & 255) << 16) | (c((n >> 8) & 255) << 8) | c(n & 255);
};
export const W = 24, H = 32, OY = 6;

export interface Look { skin?: number; body?: 'wizard' | 'witch'; beard?: boolean; hat?: string; robe?: string; hairStyle?: number; hairColor?: number }

/**
 * Draw the character into canvas texture 'wiz' (24x32). Sprites using it update in place.
 * Wizard: broad shoulders, straight robe, heavy brows, optional beard.
 * Witch: narrow shoulders, cinched waist, flared skirt, lashes, lips, bigger eyes.
 */
export function makeWizardTexture(scene: Phaser.Scene, look: Look = {}, key = 'wiz') {
  const s = get();
  const witch = (look.body ?? s.body) === 'witch';
  const own = key === 'wiz';   // NPCs and rivals never inherit the player's beard or skin
  const beard = !witch && (look.beard ?? (own && s.beard));
  const hatId = look.hat ?? s.hat, robeId = look.robe ?? s.robe;
  const style = look.hairStyle ?? s.hairStyle;
  const hair = HAIR_COLORS[look.hairColor ?? s.hairColor], hairD = mul(hair, 0.7), hairL = mul(hair, 1.35);
  const robe = ROBES.find(r => r.id === robeId) ?? ROBES[0];
  const dark = robe.id === 'black';
  const rm = robe.main, rd = dark ? 0x0e0e14 : mul(rm, 0.7), rl = dark ? 0x34343f : mul(rm, 1.3);
  const tone = SKIN_TONES[look.skin ?? (own ? s.skin : 0)] ?? SKIN_TONES[0], skin = tone[0], skinD = tone[1];
  const th = getTheme(), eyeC = th.eye;

  let tex = scene.textures.exists(key) ? (scene.textures.get(key) as Phaser.Textures.CanvasTexture) : null;
  if (!tex) tex = scene.textures.createCanvas(key, W, H)!;
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, W, H);
  const R = (x: number, y: number, w: number, h: number, col: number) => { ctx.fillStyle = css(col); ctx.fillRect(x, y + OY, w, h); };

  // hair that hangs behind the body
  if (style === 1) { witch ? R(6, 3, 12, 14, hair) : R(7, 3, 10, 11, hair); R(witch ? 6 : 7, 3, 1, witch ? 14 : 11, hairD); R(witch ? 17 : 16, 3, 1, witch ? 14 : 11, hairD); }
  if (style === 3) { R(16, 5, 3, 2, hair); R(17, 7, 2, 7, hair); R(18, 8, 1, 6, hairD); R(16, 5, 2, 1, 0xd94f4f); }

  // body
  const hw = (y: number) => witch ? (y <= 16 ? 4 : 5 + Math.floor(((y - 17) * 4) / 5)) : 5 + (y >= 19 ? 1 : 0);   // sleek: straight sides, barely any flare
  for (let y = 12; y <= 21; y++) {
    const h = hw(y), x0 = 12 - h, w = h * 2;
    R(x0, y, w, 1, rm); R(x0, y, 1, 1, rl); R(x0 + w - 2, y, 2, 1, rd);
    if (witch && y >= 17 && y % 2 === 1) R(12 - Math.floor(h / 2), y, 1, 1, rd);   // skirt folds
    if (!witch && y >= 18) R(12, y, 1, 1, 0x08080c);                  // front slit of the long coat
    if (!witch && y % 3 === 0 && y < 18) R(12, y, 1, 1, rd);
  }
  const hemX = 12 - hw(21), hemW = hw(21) * 2;
  R(hemX, 21, hemW, 1, robe.trim); R(hemX, 20, hemW, 1, rd);
  if (witch) {
    R(8, 12, 8, 1, robe.trim); R(10, 13, 4, 1, robe.trim);                   // neckline trim
    R(8, 16, 8, 1, mul(robe.trim, 0.8)); R(15, 15, 2, 3, robe.trim); R(14, 16, 1, 1, rd);   // sash + bow
    R(6, 13, 2, 4, rm); R(16, 13, 2, 4, rd); R(6, 17, 2, 1, skin); R(16, 17, 2, 1, skinD);  // slim sleeves
    R(8, 22, 3, 2, 0x3a1a2a); R(13, 22, 3, 2, 0x3a1a2a); R(8, 22, 3, 1, 0x7a3a5a); R(13, 22, 3, 1, 0x7a3a5a);
  } else {
    R(7, 16, 10, 1, dark ? 0x4a3220 : 0xffd34d); R(11, 16, 2, 1, 0xffd34d);   // belt + buckle
    R(10, 12, 4, 1, robe.trim); R(11, 13, 2, 1, robe.trim);                   // collar
    R(5, 13, 2, 5, rm); R(17, 13, 2, 5, rd); R(5, 18, 2, 1, skin); R(17, 18, 2, 1, skinD);  // slim sleeves
    R(8, 22, 3, 2, 0x2a1a10); R(13, 22, 3, 2, 0x2a1a10); R(8, 22, 3, 1, 0x4a3020); R(13, 22, 3, 1, 0x4a3020);
  }
  if (witch && style === 1) { R(7, 12, 2, 5, hair); R(15, 12, 2, 5, hairD); }   // hair over shoulders

  // head
  R(8, 5, 8, 6, skin); R(9, 4, 6, 1, skin); witch ? R(10, 11, 4, 1, skin) : R(9, 11, 6, 1, skin);
  R(15, 5, 1, 6, skinD);
  if (witch) {
    R(9, 7, 2, 2, eyeC); R(13, 7, 2, 2, eyeC); R(9, 7, 1, 1, 0xfdfdfd); R(13, 7, 1, 1, 0xfdfdfd);
    R(9, 6, 2, 1, 0x1a1a2a); R(13, 6, 2, 1, 0x1a1a2a); R(8, 6, 1, 1, 0x1a1a2a); R(15, 6, 1, 1, 0x1a1a2a);   // lashes
    R(8, 9, 2, 1, 0xf5a0b0); R(14, 9, 2, 1, 0xf5a0b0); R(11, 10, 2, 1, 0xd0505f);                         // blush, lips
  } else {
    R(10, 7, 1, 2, eyeC); R(13, 7, 1, 2, eyeC); R(10, 7, 1, 1, 0xfdfdfd); R(13, 7, 1, 1, 0xfdfdfd);
    R(9, 6, 3, 1, hairD); R(12, 6, 3, 1, hairD);                                                             // heavy brows
    R(12, 9, 1, 1, skinD); R(9, 9, 1, 1, 0xf0a0a0); R(14, 9, 1, 1, 0xf0a0a0); R(11, 10, 2, 1, 0xb5604f);   // nose, cheeks, mouth
  }
  if (beard) {
    R(9, 9, 6, 1, hair); R(11, 10, 2, 1, 0xb5604f);                          // moustache over a visible mouth
    R(9, 11, 6, 3, hair); R(10, 14, 4, 1, hair); R(11, 15, 2, 1, hairD);
    R(9, 11, 1, 3, hairD); R(11, 11, 1, 1, hairL);
  }

  // hair on top
  if (style === 2) {
    R(8, 4, 8, 1, hair); R(9, 3, 6, 1, hair); R(8, 5, 2, 1, hair); R(14, 5, 2, 1, hair);
    R(9, 1, 1, 2, hair); R(12, 0, 1, 3, hair); R(14, 1, 1, 2, hair); R(11, 2, 1, 1, hair); R(12, 0, 1, 1, hairL); R(15, 3, 1, 1, hairD);
  } else {
    R(8, 3, 8, 2, hair); R(9, 2, 6, 1, hair); R(8, 5, 3, 1, hair); R(13, 5, 3, 1, hair);
    R(10, 2, 2, 1, hairL); R(9, 3, 1, 1, hairL); R(15, 3, 1, 2, hairD);
    if (style === 1) { R(8, 6, 1, 5, hair); R(15, 6, 1, 5, hairD); }
    if (style === 4) { R(10, -1, 4, 3, hair); R(11, -2, 2, 1, hair); R(10, -1, 1, 2, hairL); R(13, 0, 1, 2, hairD); }
  }

  // hats
  const cone = (rows: number[][], col: number) => rows.forEach(([x, w], i) => { R(x, 2 - i, w, 1, col); R(x, 2 - i, 1, 1, mul(col, 1.4)); R(x + w - 1, 2 - i, 1, 1, mul(col, 0.7)); });
  if (hatId === 'wizard') {
    cone([[8, 8], [8, 8], [9, 6], [9, 6], [10, 4], [10, 4], [11, 2], [11, 2]], 0x2b3a8f);
    R(6, 3, 12, 1, 0x1f2a6a); R(8, 2, 8, 1, 0xffd34d); R(11, -1, 1, 1, 0xfff3a0);
  } else if (hatId === 'witch') {
    cone([[8, 8], [9, 6], [9, 6], [10, 4], [10, 4], [11, 3], [12, 3], [13, 2]], 0x23232f);
    R(5, 3, 14, 1, 0x15151d); R(9, 2, 6, 1, 0x7a2fd0); R(13, 2, 1, 1, 0xffd34d);
  } else if (hatId === 'pumpkin') {
    R(8, -1, 8, 5, 0xe8821a); R(7, 0, 10, 3, 0xe8821a); R(10, -1, 1, 5, 0xb85f0c); R(13, -1, 1, 5, 0xb85f0c);
    R(7, 0, 1, 3, 0xf5a040); R(8, 4, 8, 1, 0xb85f0c); R(11, -3, 2, 2, 0x2f7d32); R(12, -3, 1, 1, 0x4fa852);
  } else if (hatId === 'crown') {
    R(8, 2, 8, 2, 0xf2c230); R(8, 0, 1, 2, 0xf2c230); R(11, -1, 2, 3, 0xf2c230); R(15, 0, 1, 2, 0xf2c230);
    R(8, 3, 8, 1, 0xc99a10); R(9, 2, 1, 1, 0xd94f4f); R(12, 2, 1, 1, 0x4f8fe8); R(14, 2, 1, 1, 0xd94f4f); R(11, -1, 1, 1, 0xfff3a0);
  }
  if (th.ink !== null) {                                   // outline pass for themes with inked sprites
    const img = ctx.getImageData(0, 0, W, H), d = img.data, out = new Uint8ClampedArray(d);
    const a = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : d[(y * W + x) * 4 + 3];
    const r = (th.ink >> 16) & 255, g = (th.ink >> 8) & 255, b = th.ink & 255;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (a(x, y) === 0 && (a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1))) { const i = (y * W + x) * 4; out[i] = r; out[i + 1] = g; out[i + 2] = b; out[i + 3] = 255; }
    }
    img.data.set(out); ctx.putImageData(img, 0, 0);
  }
  tex.refresh();

  if (!scene.textures.exists('broom')) makeBroom(scene);
}

/** Broom flying right: fanned bristles trail at the LEFT (back), handle points RIGHT (front). */
function makeBroom(scene: Phaser.Scene) {
  const b = scene.textures.createCanvas('broom', 32, 8)!;
  const c = b.getContext();
  const P = (x: number, y: number, w: number, h: number, col: number) => { c.fillStyle = css(col); c.fillRect(x, y, w, h); };
  for (let x = 0; x < 11; x++) {
    const h = 8 - Math.floor(x * 0.4), y0 = Math.floor((8 - h) / 2);
    P(x, y0, 1, h, x % 3 === 0 ? 0xa07d14 : 0xd4a82c);
  }
  P(0, 3, 4, 1, 0xf0cf5a);
  P(11, 1, 2, 6, 0x7a1f1f); P(11, 1, 1, 6, 0xa83030);
  P(13, 3, 19, 2, 0x8a5a2b); P(13, 3, 19, 1, 0xa87240);
  P(30, 3, 2, 2, 0x5a3a1e);
  b.refresh();
}
