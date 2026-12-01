import Phaser from 'phaser';
import { css, makeWizardTexture } from '../wizard';
import { deleteSlot, loadSlot, slotSummary, SLOTS } from '../save';
import { music } from '../music';
import { button, clickable } from './ui';

const W = 200, H = 120, S = 4;   // cover art is painted at 200x120 and scaled 4x so every pixel stays crisp

function rng(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

type Painter = (x: number, y: number, w: number, h: number, c: number) => void;

function canvasTex(scene: Phaser.Scene, key: string, w: number, h: number, draw: (px: Painter, ctx: CanvasRenderingContext2D) => void) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const t = scene.textures.createCanvas(key, w, h)!, ctx = t.getContext();
  draw((x, y, ww, hh, c) => { ctx.fillStyle = css(c); ctx.fillRect(Math.round(x), Math.round(y), ww, hh); }, ctx);
  t.refresh();
}

/** The cover: a dithered twilight sky, big moon, hilltop wizard castle with lit windows, dead trees and glowing pumpkins. */
function paintCover(scene: Phaser.Scene) {
  const r = rng(11);
  canvasTex(scene, 'cover', W, H, (px) => {
    const sky = [0x07051a, 0x0b0724, 0x120a30, 0x1a0e3c, 0x261448, 0x351a56, 0x4a2264, 0x66306c, 0x8a4268, 0xb05a5a, 0xd8804a];
    for (let y = 0; y < 86; y++) for (let x = 0; x < W; x++) {
      const pos = (y / 86) * (sky.length - 1), i = Math.floor(pos), f = pos - i;
      px(x, y, 1, 1, f > 0.65 && (x + y) % 2 ? sky[Math.min(sky.length - 1, i + 1)] : sky[i]);
    }
    for (let k = 0; k < 120; k++) px(Math.floor(r() * W), Math.floor(r() * 62), 1, 1, [0xffffff, 0xfff2c0, 0xb8c8ff][Math.floor(r() * 3)]);
    for (const [x, y] of [[20, 10], [64, 18], [112, 8], [172, 20], [36, 34]]) { px(x, y, 1, 3, 0xffffff); px(x - 1, y + 1, 3, 1, 0xffffff); }

    // moon with halo and craters
    const mx = 150, my = 34;
    for (let y = my - 34; y <= my + 34; y++) for (let x = mx - 34; x <= mx + 34; x++) {
      const dx = x - mx, dy = y - my, d = Math.hypot(dx, dy);
      if (d <= 20) px(x, y, 1, 1, dx + dy > 10 ? 0xd8d0a0 : 0xf5f0c8);
      else if (d < 27 && (x + y) % 2 === 0) px(x, y, 1, 1, 0x6a4a8a);
      else if (d < 33 && (x * 3 + y) % 4 === 0) px(x, y, 1, 1, 0x4a3470);
    }
    for (const [cx, cy, cr] of [[143, 28, 4], [156, 40, 3], [147, 44, 2], [158, 26, 2]]) {
      for (let y = -cr; y <= cr; y++) for (let x = -cr; x <= cr; x++) if (x * x + y * y <= cr * cr) px(cx + x, cy + y, 1, 1, 0xcfc590);
      px(cx - cr + 1, cy - cr + 1, 1, 1, 0xfff8d8);
    }

    // far ridge
    for (let x = 0; x < W; x++) { const top = Math.round(80 + 5 * Math.sin(x / 17) + 3 * Math.sin(x / 6)); px(x, top, 1, H - top, 0x1c1040); if (x % 3 === 0) px(x, top, 1, 1, 0x3a2a6a); }
    // castle hill
    const hillTop = (x: number) => Math.round(76 + (((x - 92) / 24) ** 2) * 5);
    for (let x = 30; x < 160; x++) px(x, hillTop(x), 1, H - hillTop(x), 0x140a2c);

    // castle silhouette
    const ink = 0x0e0722, rim = 0x3a2a6a;
    const box = (x0: number, y0: number, x1: number, y1: number) => { px(x0, y0, x1 - x0 + 1, y1 - y0 + 1, ink); px(x0, y0, 1, y1 - y0 + 1, rim); };
    const cone = (x0: number, x1: number, top: number, h: number) => {
      for (let i = 0; i < h; i++) { const inset = Math.round(((x1 - x0) / 2) * (i / h)); px(x0 - 1 + inset, top - h + i, x1 - x0 + 3 - inset * 2, 1, ink); }
      px(Math.round((x0 + x1) / 2), top - h - 1, 1, 1, ink);
    };
    box(76, 46, 104, 77); for (let x = 76; x <= 102; x += 4) px(x, 43, 2, 3, ink);        // keep + battlements
    box(62, 40, 72, 77); cone(62, 72, 40, 11);
    box(108, 42, 118, 77); cone(108, 118, 42, 11);
    box(86, 30, 94, 77); cone(86, 94, 30, 12);
    box(50, 56, 58, 79); cone(50, 58, 56, 8);
    box(122, 58, 130, 79); cone(122, 130, 58, 8);
    px(90, 8, 1, 10, ink); px(91, 9, 6, 4, 0xd83838); px(91, 9, 6, 1, 0xff6a5a);          // flag on the tallest spire
    const win = (x: number, y: number) => { px(x, y, 2, 3, 0xffc860); px(x, y, 1, 1, 0xffe8a0); };
    for (const [x, y] of [[66, 48], [66, 58], [112, 50], [112, 60], [89, 40], [89, 52], [80, 54], [98, 54], [53, 64], [125, 66], [80, 64], [98, 64]]) win(x, y);
    px(87, 66, 6, 11, 0xff9a40); px(88, 65, 4, 1, 0xff9a40); px(88, 67, 4, 9, 0xffd070);   // glowing gate

    // foreground hills
    const fg = (x: number) => Math.round(102 + 4 * Math.sin(x / 13) + 2 * Math.sin(x / 5));
    for (let x = 0; x < W; x++) { px(x, fg(x), 1, H - fg(x), 0x08040f); if (x % 4 === 0) px(x, fg(x), 1, 1, 0x2a1a4a); }
    // dead trees
    const branch = (x0: number, y0: number, dx: number, dy: number, n: number) => { for (let i = 0; i < n; i++) px(x0 + Math.round(dx * i), y0 + Math.round(dy * i), 1, 1, 0x08040f); };
    for (const [tx, ty, flip] of [[16, 102, 1], [182, 104, -1]]) {
      px(tx, ty - 30, 2, 31, 0x08040f);
      branch(tx + 1, ty - 22, 0.9 * flip, -0.6, 12); branch(tx, ty - 16, -0.9 * flip, -0.7, 10); branch(tx + 1, ty - 28, 0.5 * flip, -1, 9); branch(tx, ty - 10, 0.8 * flip, -0.4, 8);
    }
    // jack-o-lanterns
    for (const [cx, cy] of [[30, 106], [168, 108], [98, 110]]) {
      for (let y = -4; y <= 4; y++) for (let x = -6; x <= 6; x++) if ((x / 6) ** 2 + (y / 4) ** 2 <= 1) px(cx + x, cy + y, 1, 1, x > 2 ? 0xb85f0c : 0xe8821a);
      px(cx - 1, cy - 6, 2, 3, 0x2f7d32);
      px(cx - 3, cy - 1, 2, 2, 0xffd060); px(cx + 2, cy - 1, 2, 2, 0xffd060); px(cx - 3, cy + 2, 7, 1, 0xffd060); px(cx - 2, cy + 3, 1, 1, 0xffd060); px(cx + 2, cy + 3, 1, 1, 0xffd060);
    }
  });
}

function paintSprites(scene: Phaser.Scene) {
  const k = 0x0a0618, rim = 0x6a4bd6;
  canvasTex(scene, 'titlewitch', 32, 20, (px) => {
    for (let x = 0; x < 8; x++) { const half = Math.round((8 - x) * 0.55); px(x, 14 - half, 1, half * 2 + 2, x % 3 === 0 ? 0x2a1a4a : k); }   // fanned bristles
    px(8, 12, 2, 5, 0x5a1a1a); px(10, 14, 22, 2, k); px(10, 14, 22, 1, 0x2a1a4a);
    px(14, 9, 8, 6, k); px(6, 10, 8, 3, k); px(3, 11, 4, 2, k); px(9, 9, 6, 2, k);                    // cloak streaming back
    px(17, 5, 4, 4, k); px(16, 4, 8, 1, k); px(17, 3, 5, 1, k); px(16, 2, 4, 1, k); px(14, 1, 3, 1, k); px(12, 0, 3, 1, k);   // hat bent by the wind
    px(21, 6, 1, 1, 0xffc860);                                                                          // glinting eye
    px(23, 4, 1, 1, rim); px(21, 9, 1, 1, rim); px(22, 14, 3, 1, rim);
  });
  const bat = (key: string, up: boolean) => canvasTex(scene, key, 11, 7, (px) => {
    px(5, 2, 1, 4, k); px(4, 1, 1, 1, k); px(6, 1, 1, 1, k); px(5, 6, 1, 1, k);
    const wing: [number, number][] = up ? [[4, 3], [3, 2], [2, 1], [1, 0], [0, 0], [3, 3], [2, 3]] : [[4, 3], [3, 4], [2, 5], [1, 6], [0, 6], [3, 3], [2, 3]];
    for (const [x, y] of wing) { px(x, y, 1, 1, k); px(10 - x, y, 1, 1, k); }
  });
  bat('bat0', true); bat('bat1', false);
  canvasTex(scene, 'titleglow', 64, 64, (_px, ctx) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.4, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  });
}

export class Title extends Phaser.Scene {
  private letters: Phaser.GameObjects.Text[] = [];
  private starting = false;
  private view: 'menu' | 'slots' = 'menu'; private mode: 'new' | 'load' = 'new'; private sel = 0;
  private pending: string | null = null; private menuReady = false;
  private menu!: Phaser.GameObjects.Container; private msg!: Phaser.GameObjects.Text;
  constructor() { super('Title'); }

  create() {
    this.starting = false; this.letters = [];
    paintCover(this); paintSprites(this);
    this.add.image(0, 0, 'cover').setOrigin(0).setScale(S).setDepth(0);

    // twinkling stars and moon glow
    const r = rng(5);
    for (let i = 0; i < 26; i++) {
      const s = this.add.rectangle(r() * 800, r() * 230, 3, 3, 0xffffff).setDepth(1).setAlpha(0.2);
      this.tweens.add({ targets: s, alpha: 1, duration: 600 + r() * 1400, yoyo: true, repeat: -1, delay: r() * 1500 });
    }
    this.add.image(600, 136, 'titleglow').setScale(6).setTint(0xfff0b0).setAlpha(0.28).setBlendMode(Phaser.BlendModes.ADD).setDepth(1);

    // lit windows and the gate flicker; pumpkins glow
    for (const [x, y, sc] of [[66, 49, 1.6], [112, 51, 1.6], [89, 41, 1.4], [90, 70, 2.4], [80, 55, 1.4], [98, 55, 1.4]]) {
      const g = this.add.image(x * S + 4, y * S + 6, 'titleglow').setScale(sc).setTint(0xffa040).setBlendMode(Phaser.BlendModes.ADD).setDepth(2).setAlpha(0.45);
      this.tweens.add({ targets: g, alpha: 0.2 + r() * 0.2, duration: 200 + r() * 500, yoyo: true, repeat: -1 });
    }
    for (const [x, y] of [[30, 106], [168, 108], [98, 110]]) {
      const g = this.add.image(x * S, y * S, 'titleglow').setScale(2.6).setTint(0xff9a30).setBlendMode(Phaser.BlendModes.ADD).setDepth(6).setAlpha(0.5);
      this.tweens.add({ targets: g, alpha: 0.3, scale: 2.9, duration: 700 + r() * 500, yoyo: true, repeat: -1 });
    }

    // drifting clouds
    for (let i = 0; i < 5; i++) {
      const y = 60 + i * 38, c = this.add.ellipse(r() * 800, y, 220 + r() * 120, 20 + r() * 10, 0x2a1650, 0.5).setDepth(1);
      this.tweens.add({ targets: c, x: c.x + 160 + r() * 120, duration: 14000 + r() * 8000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }

    // the witch crosses the moon, again and again
    const witch = this.add.image(-60, 150, 'titlewitch').setScale(3).setDepth(5);
    const fly = () => {
      witch.setPosition(-70, 120 + r() * 40);
      this.tweens.add({ targets: witch, x: 880, duration: 11000, ease: 'Linear', onComplete: () => this.time.delayedCall(1800, fly) });
    };
    this.time.delayedCall(700, fly);
    this.tweens.add({ targets: witch, angle: { from: -4, to: 4 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.time.addEvent({ delay: 60, loop: true, callback: () => {            // sparkle trail
      if (witch.x < -20 || witch.x > 820) return;
      const sp = this.add.rectangle(witch.x - 60, witch.y + 14 + (r() - 0.5) * 14, 4, 4, r() < 0.5 ? 0xffd35a : 0xb070ff).setDepth(4).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: sp, alpha: 0, y: sp.y + 20, x: sp.x - 20, duration: 700, onComplete: () => sp.destroy() });
    } });

    // bats
    for (let i = 0; i < 5; i++) {
      const b = this.add.image(r() * 800, 40 + r() * 190, 'bat0').setScale(3).setDepth(5);
      let up = true;
      this.time.addEvent({ delay: 130 + r() * 60, loop: true, callback: () => { up = !up; b.setTexture(up ? 'bat0' : 'bat1'); } });
      const dir = r() < 0.5 ? 1 : -1;
      b.setFlipX(dir < 0);
      this.tweens.add({ targets: b, x: b.x + dir * (260 + r() * 220), duration: 5000 + r() * 4000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', onYoyo: () => b.toggleFlipX(), onRepeat: () => b.toggleFlipX() });
      this.tweens.add({ targets: b, y: b.y + 26, duration: 700 + r() * 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }

    // rising magic sparks
    for (let i = 0; i < 34; i++) {
      const sp = this.add.rectangle(r() * 800, 380 + r() * 100, 3, 3, r() < 0.6 ? 0xb070ff : 0xffd35a).setDepth(7).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
      this.tweens.add({ targets: sp, y: sp.y - 150 - r() * 120, x: sp.x + (r() - 0.5) * 60, alpha: { from: 0.9, to: 0 }, duration: 2500 + r() * 2500, repeat: -1, delay: r() * 3000 });
    }
    this.add.rectangle(400, 480, 800, 90, 0x1a0e3c, 0.35).setOrigin(0.5, 1).setDepth(8);   // ground mist

    // title lettering: each letter bobs on its own wave
    this.add.image(400, 100, 'titleglow').setScale(9, 3).setTint(0x7a3ad0).setAlpha(0.5).setBlendMode(Phaser.BlendModes.ADD).setDepth(19);
    const word = (txt: string, y: number, size: number, color: string, stroke: string, delay: number) => {
      const objs = [...txt].map(ch => this.add.text(0, y, ch, { fontFamily: '"Courier New", monospace', fontSize: `${size}px`, fontStyle: 'bold', color, stroke, strokeThickness: Math.round(size / 7) }).setOrigin(0.5).setDepth(20).setShadow(0, 5, '#000000', 0, true, true));
      const gap = size * 0.64, total = (objs.length - 1) * gap;
      objs.forEach((o, i) => {
        o.setData('baseY', y).setX(400 - total / 2 + i * gap).setAlpha(0).setScale(2);
        this.tweens.add({ targets: o, alpha: 1, scale: 1, duration: 500, delay: delay + i * 70, ease: 'Back.easeOut' });
        this.letters.push(o);
      });
    };
    word('KIROWEEN', 76, 66, '#ffd35a', '#2a0f4a', 300);
    word('ACADEMY', 138, 46, '#e0c8ff', '#2a0f4a', 900);

    // subtitle banner
    const banner = this.add.container(400, 190).setDepth(20).setAlpha(0);
    banner.add([
      this.add.rectangle(0, 0, 400, 30, 0x120a24).setStrokeStyle(3, 0xffd35a),
      this.add.rectangle(0, 0, 392, 22, 0x2a1650),
      this.add.text(0, 0, 'BROOM  RACING  CHAMPIONSHIP', { fontFamily: '"Courier New", monospace', fontSize: '17px', fontStyle: 'bold', color: '#ffffff', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5),
    ]);
    this.tweens.add({ targets: banner, alpha: 1, y: 186, duration: 700, delay: 1500, ease: 'Cubic.easeOut' });

    // main menu: New Game / Load Game, then three save slots
    clickable(this.add.text(792, 6, 'Music on/off [M]', { fontSize: '11px', color: '#c9a9ff', stroke: '#000', strokeThickness: 3 }).setOrigin(1, 0).setDepth(20), () => music.toggle());
    this.msg = this.add.text(400, 458, '', { fontSize: '13px', color: '#ffd35a', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(22);
    this.menu = this.add.container(0, 0).setDepth(21).setAlpha(0);
    this.view = 'menu'; this.sel = 0; this.mode = 'new'; this.pending = null; this.menuReady = false;
    this.time.delayedCall(2200, () => { this.menuReady = true; this.drawMenu(); this.tweens.add({ targets: this.menu, alpha: 1, duration: 500 }); });

    music.play('title');
    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => this.onKey(e));
    this.cameras.main.fadeIn(900, 7, 5, 26);
  }

  update(time: number) {
    this.letters.forEach((o, i) => { if (o.alpha >= 1) o.y = (o.getData('baseY') as number) + Math.sin(time / 380 + i * 0.7) * 4; });
  }

  private go(scene: string, data?: object) {
    if (this.starting) return;
    this.starting = true;
    this.cameras.main.fadeOut(500, 7, 5, 26);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(scene, data));
  }

  private hasSaves() { return [1, 2, 3].some(i => slotSummary(i)); }

  private onKey(e: KeyboardEvent) {
    const k = e.key.toLowerCase();
    if (k === 'm') { music.toggle(); return; }
    if (!this.menuReady || this.starting) return;
    const n = this.view === 'menu' ? 2 : SLOTS;
    if (k === 'arrowup' || k === 'w') { this.sel = (this.sel + n - 1) % n; this.pending = null; this.msg.setText(''); this.drawMenu(); }
    else if (k === 'arrowdown' || k === 's') { this.sel = (this.sel + 1) % n; this.pending = null; this.msg.setText(''); this.drawMenu(); }
    else if (k === 'enter' || k === ' ') this.choose();
    else if (k === 'escape' && this.view === 'slots') this.goBack();
    else if ((k === 'x' || k === 'delete') && this.view === 'slots') this.removeSlot();
  }

  private goBack() { this.view = 'menu'; this.sel = this.mode === 'new' ? 0 : 1; this.pending = null; this.msg.setText(''); this.drawMenu(); }

  private choose() {
    if (this.view === 'menu') {
      if (this.sel === 1 && !this.hasSaves()) { this.msg.setText('No saved games yet. Start a New Game!'); return; }
      this.mode = this.sel === 0 ? 'new' : 'load'; this.view = 'slots'; this.pending = null; this.msg.setText('');
      this.sel = this.mode === 'load' ? Math.max(0, [1, 2, 3].findIndex(i => slotSummary(i))) : 0;
      this.drawMenu(); return;
    }
    const slot = this.sel + 1, info = slotSummary(slot);
    if (this.mode === 'new') {
      if (info && this.pending !== `over${slot}`) { this.pending = `over${slot}`; this.msg.setText(`Slot ${slot} holds ${info.name} (Lv ${info.level}). Press ENTER again to replace it.`); return; }
      this.go('Create', { slot });
    } else {
      if (!info) { this.msg.setText('That slot is empty.'); return; }
      loadSlot(slot); this.go('Hub');
    }
  }

  private removeSlot() {
    const slot = this.sel + 1;
    if (!slotSummary(slot)) { this.msg.setText('Nothing to delete.'); return; }
    if (this.pending !== `del${slot}`) { this.pending = `del${slot}`; this.msg.setText(`Press X again to delete slot ${slot} forever.`); return; }
    deleteSlot(slot); this.pending = null; this.msg.setText(`Slot ${slot} deleted.`); this.drawMenu();
  }

  private drawMenu() {
    this.menu.removeAll(true);
    const font = '"Courier New", monospace', add = <O extends Phaser.GameObjects.GameObject>(o: O) => { this.menu.add(o); return o; };
    if (this.view === 'menu') {
      ['NEW GAME', 'LOAD GAME'].forEach((t, i) => {
        const off = i === 1 && !this.hasSaves(), on = i === this.sel;
        const x = add(this.add.text(400, 292 + i * 56, on ? `>  ${t}  <` : t, { fontFamily: font, fontSize: '30px', fontStyle: 'bold', color: off ? '#6a5a80' : on ? '#ffd35a' : '#ffffff', stroke: '#2a0f4a', strokeThickness: 6 }).setOrigin(0.5));
        x.setInteractive({ useHandCursor: true }).on('pointerover', () => { if (this.sel !== i) { this.sel = i; this.drawMenu(); } }).on('pointerdown', () => { this.sel = i; this.choose(); });
      });
      add(this.add.text(400, 400, 'Race. Collect Koins. Rule the academy.', { fontSize: '12px', color: '#c9a9ff', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5));
      return;
    }
    add(this.add.rectangle(400, 322, 660, 232, 0x0a0618, 0.82).setStrokeStyle(2, 0x6a4bd6));
    add(this.add.text(400, 222, this.mode === 'new' ? 'NEW GAME  -  choose a slot' : 'LOAD GAME  -  choose a save', { fontFamily: font, fontSize: '18px', fontStyle: 'bold', color: '#ffd35a' }).setOrigin(0.5));
    for (let i = 0; i < SLOTS; i++) {
      const y = 272 + i * 62, info = slotSummary(i + 1), on = i === this.sel;
      const row = add(this.add.rectangle(400, y, 620, 54, on ? 0x2c1850 : 0x150a28).setStrokeStyle(on ? 3 : 1, on ? 0xffd35a : 0x4a3a7a));
      row.setInteractive({ useHandCursor: true }).on('pointerover', () => { if (this.sel !== i) { this.sel = i; this.pending = null; this.drawMenu(); } }).on('pointerdown', () => { this.sel = i; this.choose(); });
      add(this.add.text(120, y, `SLOT ${i + 1}`, { fontFamily: font, fontSize: '16px', fontStyle: 'bold', color: '#c9a9ff' }).setOrigin(0, 0.5));
      if (info) {
        const key = `slot${i + 1}`;
        makeWizardTexture(this, { body: info.body, beard: info.beard, hat: info.hat, robe: info.robe, hairStyle: info.hairStyle, hairColor: info.hairColor, skin: info.skin }, key);
        add(this.add.image(222, y + 2, key).setScale(1.5));
        add(button(this, 668, y, 70, 24, 'DELETE', () => { this.sel = i; this.removeSlot(); }, 11));
        add(this.add.text(262, y - 10, info.name, { fontFamily: font, fontSize: '18px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0, 0.5));
        add(this.add.text(262, y + 12, `Level ${info.level}   ${info.koins} Koins   ${info.trialsWon.length}/3 trials   ${info.tournamentsWon} titles`, { fontSize: '12px', color: '#d8c8ff' }).setOrigin(0, 0.5));
      } else {
        add(this.add.text(262, y, '- EMPTY -', { fontFamily: font, fontSize: '18px', color: '#7a6a9a' }).setOrigin(0, 0.5));
      }
    }
    add(this.add.text(400, 440, 'Click a slot     (or W / S, ENTER, X to delete, ESC)', { fontSize: '11px', color: '#c9a9ff', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5));
    add(button(this, 70, 440, 100, 26, '< BACK', () => this.goBack(), 12));
  }
}
