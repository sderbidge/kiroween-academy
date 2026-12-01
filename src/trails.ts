import Phaser from 'phaser';

export interface TrailColor { id: string; name: string; cost: number; level: number; colors: number[]; rainbow?: boolean }
export interface TrailEffect { id: string; name: string; cost: number; level: number; desc: string }

export const RAINBOW = [0xff5a5a, 0xffa040, 0xffe040, 0x58e060, 0x58a8ff, 0xb070ff];

// Broom trails = a color and an effect, equipped separately so players can mix them. Some are level-locked.
export const TRAIL_COLORS: TrailColor[] = [
  { id: 'white', name: 'Plain Wisp', cost: 0, level: 1, colors: [0xffffff, 0xd8e8ff] },
  { id: 'ember', name: 'Ember Orange', cost: 30, level: 1, colors: [0xff9a30, 0xffd060, 0xff5a20] },
  { id: 'sky', name: 'Sky Blue', cost: 30, level: 1, colors: [0x58a8f8, 0xa8d8ff, 0x3a78e0] },
  { id: 'toxic', name: 'Toxic Green', cost: 40, level: 2, colors: [0x7aff4a, 0xc8ff80, 0x3ab820] },
  { id: 'rose', name: 'Rose Pink', cost: 60, level: 3, colors: [0xff7ab8, 0xffb0d8, 0xe04890] },
  { id: 'violet', name: 'Arcane Violet', cost: 80, level: 5, colors: [0xb070ff, 0xd8a8ff, 0x7a3ad0] },
  { id: 'gold', name: 'Royal Gold', cost: 120, level: 8, colors: [0xffd35a, 0xfff3a0, 0xe8a820] },
  { id: 'rainbow', name: 'Rainbow', cost: 160, level: 10, colors: [], rainbow: true },
  { id: 'ghost', name: 'Ghostfire', cost: 200, level: 12, colors: [0x9af0ff, 0xffffff, 0x4ac8e8] },
];
export const TRAIL_EFFECTS: TrailEffect[] = [
  { id: 'sparkle', name: 'Sparkles', cost: 0, level: 1, desc: 'Tiny twinkling squares.' },
  { id: 'smoke', name: 'Smoke Puffs', cost: 30, level: 1, desc: 'Soft puffs that swell and fade.' },
  { id: 'stars', name: 'Stardust', cost: 50, level: 2, desc: 'Little spinning stars.' },
  { id: 'bubbles', name: 'Bubbles', cost: 50, level: 3, desc: 'Round bubbles that float upward.' },
  { id: 'ribbon', name: 'Ribbon', cost: 90, level: 5, desc: 'Long glowing streaks.' },
  { id: 'lightning', name: 'Lightning', cost: 120, level: 7, desc: 'Jagged crackling bolts.' },
];
// the rivals fly with their own trails
export const AI_TRAILS: Record<string, [string, string]> = {
  Pip: ['ember', 'sparkle'], Rook: ['sky', 'smoke'], Luna: ['rose', 'stars'], 'Madam Vex': ['violet', 'lightning'], 'Sage Mira': ['ghost', 'ribbon'],
};

/** Spawns trail particles behind a broom. Call emit() every frame; it limits itself to one burst per `rate` ms. */
export class TrailEmitter {
  private last = 0; private hue = 0;
  constructor(private scene: Phaser.Scene, private depth = 8) {}

  private pick(c: TrailColor): number {
    if (c.rainbow) {
      this.hue = (this.hue + 0.045) % 1;
      const k = Phaser.Display.Color.HSVToRGB(this.hue, 1, 1) as Phaser.Types.Display.ColorObject;
      return Phaser.Display.Color.GetColor(k.r, k.g, k.b);
    }
    return c.colors[Math.floor(Math.random() * c.colors.length)];
  }

  emit(x: number, y: number, colorId: string, effectId: string, now: number, rate = 40) {
    if (now - this.last < rate) return;
    this.last = now;
    const s = this.scene, c = TRAIL_COLORS.find(t => t.id === colorId) ?? TRAIL_COLORS[0], col = this.pick(c);
    const r = (a: number) => (Math.random() - 0.5) * a, add = Phaser.BlendModes.ADD;
    const fade = (o: Phaser.GameObjects.GameObject, props: object, duration: number) =>
      s.tweens.add({ targets: o, ...props, duration, onComplete: () => o.destroy() });

    switch (effectId) {
      case 'smoke': {
        const o = s.add.circle(x + r(6), y + r(10), 4, col, 0.55).setDepth(this.depth);
        fade(o, { scale: 3, alpha: 0, x: o.x - 40, y: o.y - 10 }, 900); break;
      }
      case 'stars': {
        const o = s.add.star(x + r(6), y + r(14), 5, 2, 5, col).setDepth(this.depth).setBlendMode(add);
        fade(o, { angle: 200, alpha: 0, x: o.x - 50 - Math.random() * 20, y: o.y + r(30) }, 800); break;
      }
      case 'bubbles': {
        const o = s.add.circle(x + r(6), y + r(12), 3 + Math.random() * 4).setStrokeStyle(1.5, col, 0.9).setDepth(this.depth);
        fade(o, { scale: 1.5, alpha: 0, x: o.x - 20 - Math.random() * 20, y: o.y - 30 - Math.random() * 25 }, 1000); break;
      }
      case 'ribbon': {
        const o = s.add.rectangle(x, y + r(4), 30, 4, col, 0.85).setOrigin(1, 0.5).setDepth(this.depth).setBlendMode(add);
        fade(o, { scaleX: 0.2, alpha: 0, x: o.x - 24 }, 450); break;
      }
      case 'lightning': {
        const g = s.add.graphics().setDepth(this.depth).setBlendMode(add);
        g.lineStyle(2, col, 1); g.beginPath(); g.moveTo(x, y);
        let px = x, py = y;
        for (let i = 0; i < 4; i++) { px -= 7 + Math.random() * 3; py += r(16); g.lineTo(px, py); }
        g.strokePath();
        fade(g, { alpha: 0 }, 350); break;
      }
      default: {   // sparkle
        const o = s.add.rectangle(x + r(8), y + r(14), 3, 3, col).setDepth(this.depth).setBlendMode(add);
        fade(o, { alpha: 0, x: o.x - 30 - Math.random() * 30, y: o.y + r(24) }, 600);
      }
    }
  }
}
