import Phaser from 'phaser';
import { get, xpForLevel } from '../save';
import { getTheme } from '../theme';
import { css } from '../wizard';

interface Skin { border: number; frame: number; hi: number; fill: number; xp: number; xpDark: number; text: string; gold: string }
const SKINS: Record<string, Skin> = {
  spooky: { border: 0x0a0614, frame: 0x5a3a8a, hi: 0x8a62c8, fill: 0x160e2a, xp: 0xa070ff, xpDark: 0x6a3ad0, text: '#e8e0ff', gold: '#ffc060' },
};

/** 12x12 pixel-art Koin: dark outline, gold body, highlight, shaded edge, engraved K. */
function makeCoinTexture(scene: Phaser.Scene) {
  if (scene.textures.exists('coin')) return;
  const t = scene.textures.createCanvas('coin', 12, 12)!, c = t.getContext();
  const P = (x: number, y: number, col: number) => { c.fillStyle = css(col); c.fillRect(x, y, 1, 1); };
  for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) {
    const dx = x - 5.5, dy = y - 5.5, d = Math.hypot(dx, dy);
    if (d > 5.9) continue;
    if (d > 4.9) P(x, y, 0x7a4a08);
    else if (dx + dy < -3.5) P(x, y, 0xfff3a0);
    else if (dx + dy > 3.5) P(x, y, 0xc99a10);
    else if (d > 3.6 && d < 4.6) P(x, y, 0xd9a820);
    else P(x, y, 0xf2c230);
  }
  for (const [x, y] of [[4, 3], [4, 4], [4, 5], [4, 6], [4, 7], [4, 8], [5, 6], [6, 5], [7, 4], [6, 7], [7, 8]]) P(x, y, 0x9a6a10);
  t.refresh();
}

/** Crops the current character's head and shoulders out of the 'wiz' texture. */
function drawPortrait(scene: Phaser.Scene, skin: Skin) {
  const t = scene.textures.get('portrait') as Phaser.Textures.CanvasTexture, c = t.getContext();
  c.imageSmoothingEnabled = false;
  c.fillStyle = css(skin.fill); c.fillRect(0, 0, 24, 24);
  c.fillStyle = css(skin.frame); c.globalAlpha = 0.35; c.fillRect(0, 12, 24, 12); c.globalAlpha = 1;
  if (scene.textures.exists('wiz')) c.drawImage(scene.textures.get('wiz').getSourceImage() as HTMLCanvasElement, 0, 2, 24, 24, 0, 0, 24, 24);
  t.refresh();
}

/** RPG status panel: portrait, level, XP bar, Koin count. Returns an update function and its objects. */
export function hud(scene: Phaser.Scene) {
  const th = getTheme(), sk = SKINS[th.id];
  makeCoinTexture(scene);
  if (!scene.textures.exists('portrait')) scene.textures.createCanvas('portrait', 24, 24);
  const objs: Phaser.GameObjects.GameObject[] = [];
  const add = <O extends Phaser.GameObjects.GameObject & { setScrollFactor(x: number): unknown; setDepth(v: number): unknown }>(o: O) => { o.setScrollFactor(0); o.setDepth(100); objs.push(o); return o; };

  // panel: dark outline, colored frame with a light top edge, dark fill, gold rivets
  const g = add(scene.add.graphics());
  const box = (x: number, y: number, w: number, h: number, col: number) => { g.fillStyle(col, 1); g.fillRect(x, y, w, h); };
  box(6, 6, 240, 86, sk.border); box(8, 8, 236, 82, sk.frame); box(8, 8, 236, 2, sk.hi); box(11, 11, 230, 76, sk.border); box(12, 12, 228, 74, sk.fill);
  for (const [x, y] of [[8, 8], [242, 8], [8, 88], [242, 88]]) { box(x - 1, y - 1, 4, 4, 0xf2c230); box(x, y, 2, 2, 0xfff3a0); }
  // portrait frame
  box(14, 14, 52, 52, sk.border); box(15, 15, 50, 50, sk.hi); box(16, 16, 48, 48, sk.border);
  const portrait = add(scene.add.image(16, 16, 'portrait').setOrigin(0).setScale(2));

  const lvLabel = add(scene.add.text(78, 17, 'LV', { fontSize: '11px', color: sk.gold, fontStyle: 'bold' }));
  const lvNum = add(scene.add.text(98, 10, '1', { fontSize: '24px', color: sk.text, fontStyle: 'bold' }));
  const lvUp = add(scene.add.text(140, 17, '', { fontSize: '11px', color: sk.gold, fontStyle: 'bold' }));

  // XP bar
  const bx = 78, by = 42, bw = 160, bh = 12;
  box(bx - 2, by - 2, bw + 4, bh + 4, sk.border); box(bx, by, bw, bh, 0x120a08);
  const fill = add(scene.add.rectangle(bx + 2, by + 2, 1, bh - 4, sk.xp).setOrigin(0, 0));
  const shine = add(scene.add.rectangle(bx + 2, by + 2, 1, 2, 0xffffff).setOrigin(0, 0).setAlpha(0.45));
  const low = add(scene.add.rectangle(bx + 2, by + bh - 4, 1, 2, sk.xpDark).setOrigin(0, 0));
  const xpTxt = add(scene.add.text(bx + bw / 2, by + bh / 2, '', { fontSize: '9px', color: '#ffffff', fontStyle: 'bold', stroke: '#000000', strokeThickness: 2 }).setOrigin(0.5));

  // Koins
  const coin = add(scene.add.image(78, 62, 'coin').setOrigin(0.5, 0).setScale(2).setPosition(90, 62));
  const koinTxt = add(scene.add.text(110, 64, '', { fontSize: '18px', color: sk.gold, fontStyle: 'bold', stroke: '#000000', strokeThickness: 3 }));
  scene.tweens.add({ targets: coin, scaleX: 0.3, duration: 700, yoyo: true, repeat: -1, hold: 900, repeatDelay: 900, ease: 'Sine.easeInOut' });

  let prevLevel = get().level, shownWidth = -1, leveling = false;
  const update = () => {
    const s = get(), need = xpForLevel(s.level), width = Math.round(((bw - 4) * Math.min(1, s.xp / need)));
    drawPortrait(scene, sk);
    lvNum.setText(String(s.level));
    xpTxt.setText(`XP ${s.xp} / ${need}`);
    koinTxt.setText(String(s.koins));
    if (!leveling) lvUp.setText(s.name);   // the player's name sits next to the level; "LEVEL UP!" replaces it briefly
    const bars = [fill, shine, low];
    if (shownWidth < 0) bars.forEach(b => { b.width = Math.max(1, width); });
    else scene.tweens.add({ targets: bars, width: Math.max(1, width), duration: 450, ease: 'Cubic.easeOut' });
    shownWidth = width;
    if (s.level > prevLevel) {   // level up: pulse the number
      lvUp.setText('LEVEL UP!');
      scene.tweens.add({ targets: lvNum, scale: { from: 1.8, to: 1 }, duration: 700, ease: 'Back.easeOut' });
      leveling = true;
      scene.time.delayedCall(2500, () => { leveling = false; lvUp.setText(get().name); });
    }
    prevLevel = s.level;
  };
  void portrait; void lvLabel;
  update();
  return Object.assign(update, { objs });
}

export const label = (scene: Phaser.Scene, x: number, y: number, txt: string, size = 14, color = '#ffffff') =>
  scene.add.text(x, y, txt, { fontSize: `${size}px`, color, align: 'center' }).setOrigin(0.5);

/** Make any game object respond to the mouse: pointer cursor, click handler and optional hover handler. */
export function clickable<O extends Phaser.GameObjects.GameObject>(o: O, onClick: () => void, onOver?: () => void): O {
  o.setInteractive({ useHandCursor: true });
  o.on('pointerdown', onClick);
  if (onOver) o.on('pointerover', onOver);
  return o;
}

/** A framed text button. Returns a container so it can be added to another container or destroyed with it. */
export function button(scene: Phaser.Scene, x: number, y: number, w: number, h: number, text: string, onClick: () => void, size = 14, enabled = true) {
  const base = enabled ? 0x2c1850 : 0x1a1226;
  const r = scene.add.rectangle(x, y, w, h, base).setStrokeStyle(2, enabled ? 0xffd35a : 0x4a3a5a);
  const t = scene.add.text(x, y, text, { fontSize: `${size}px`, color: enabled ? '#ffffff' : '#7a6a8a', fontStyle: 'bold' }).setOrigin(0.5);
  if (enabled) {
    clickable(r, onClick, () => r.setFillStyle(0x3d2470));
    r.on('pointerout', () => r.setFillStyle(base));
  }
  return scene.add.container(0, 0, [r, t]);
}
