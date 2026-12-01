import Phaser from 'phaser';
import { get, HAIR_COLORS, HAIR_STYLES, owns, save, SKIN_TONES } from '../save';
import { HATS, Item, ROBES } from '../items';
import { makeWizardTexture } from '../wizard';
import { music } from '../music';
import { button, clickable, label } from './ui';

interface Entry { slot: 'hat' | 'robe'; item: Item }

export class Mirror extends Phaser.Scene {
  private img!: Phaser.GameObjects.Image;
  private ui!: Phaser.GameObjects.Container;
  private entries: Entry[] = []; private cursor = 0;
  constructor() { super('Mirror'); }

  create() {
    this.add.rectangle(400, 240, 800, 480, 0x20123d);
    this.add.rectangle(590, 250, 330, 330, 0x1a0d26).setStrokeStyle(2, 0x6a4bd6);
    label(this, 400, 36, 'Mirror Room', 24, '#c9a9ff');
    music.play('mirror');

    // everything the player owns, hats first and then robes
    this.entries = [
      ...HATS.filter(h => owns(`hat:${h.id}`)).map(item => ({ slot: 'hat' as const, item })),
      ...ROBES.filter(r => owns(`robe:${r.id}`)).map(item => ({ slot: 'robe' as const, item })),
    ];
    const s = get();
    this.cursor = Math.max(0, this.entries.findIndex(e => e.slot === 'hat' && e.item.id === s.hat));

    makeWizardTexture(this);
    this.img = this.add.image(190, 175, 'wiz').setScale(6);
    this.ui = this.add.container(0, 0);
    label(this, 400, 458, 'Click anything to change it     (or A / D, W / S, Q / E, B, UP / DOWN, ENTER, ESC)', 11, '#ffe08a');
    button(this, 70, 458, 100, 26, '< BACK', () => this.leave(), 12);

    const k = this.input.keyboard!;
    k.on('keydown-Q', () => this.flip()); k.on('keydown-E', () => this.flip());
    k.on('keydown-B', () => this.beard());
    k.on('keydown-A', () => this.style(-1)); k.on('keydown-D', () => this.style(1));
    k.on('keydown-W', () => this.color(1)); k.on('keydown-S', () => this.color(-1));
    k.on('keydown-UP', () => this.browse(-1)); k.on('keydown-DOWN', () => this.browse(1));
    k.on('keydown-ENTER', () => this.wear());
    k.on('keydown-ESC', () => this.leave());
    this.refresh();
  }

  private leave() { save(); makeWizardTexture(this); this.scene.stop(); this.scene.wake('Hub'); }
  private flip() { const s = get(); s.body = s.body === 'wizard' ? 'witch' : 'wizard'; this.refresh(); }
  private beard() { const s = get(); if (s.body === 'wizard') { s.beard = !s.beard; this.refresh(); } }
  private style(d: number) { const s = get(); s.hairStyle = (s.hairStyle + d + HAIR_STYLES.length) % HAIR_STYLES.length; this.refresh(); }
  private color(d: number) { const s = get(); s.hairColor = (s.hairColor + d + HAIR_COLORS.length) % HAIR_COLORS.length; this.refresh(); }
  private skin(d: number) { const s = get(); s.skin = (s.skin + d + SKIN_TONES.length) % SKIN_TONES.length; this.refresh(); }
  private browse(d: number) { this.cursor = (this.cursor + d + this.entries.length) % this.entries.length; this.refresh(); }
  private wear() { const e = this.entries[this.cursor], s = get(); s[e.slot] = e.item.id; save(); this.refresh(); }

  private refresh() {
    const s = get(), cur = this.entries[this.cursor];
    makeWizardTexture(this, cur.slot === 'hat' ? { hat: cur.item.id } : { robe: cur.item.id });   // preview the highlighted piece
    this.img.setTexture('wiz');
    this.ui.removeAll(true);
    const add = <O extends Phaser.GameObjects.GameObject>(o: O) => { this.ui.add(o); return o; };
    const txt = (x: number, y: number, t: string, size: number, color: string, ox = 0.5) => add(this.add.text(x, y, t, { fontSize: `${size}px`, color }).setOrigin(ox, 0.5));

    // left: body, skin, hair controls as clickable buttons
    const rows: [string, string, () => void, () => void][] = [
      ['Body', s.body === 'wizard' ? 'Wizard' : 'Witch', () => this.flip(), () => this.flip()],
      ['Hair', HAIR_STYLES[s.hairStyle], () => this.style(-1), () => this.style(1)],
      ['Color', `${s.hairColor + 1} / ${HAIR_COLORS.length}`, () => this.color(-1), () => this.color(1)],
      ['Skin', `${s.skin + 1} / ${SKIN_TONES.length}`, () => this.skin(-1), () => this.skin(1)],
    ];
    rows.forEach(([name, val, minus, plus], i) => {
      const y = 322 + i * 28;
      txt(40, y, name, 13, '#c9a9ff', 0);
      add(button(this, 150, y, 26, 22, '<', minus, 13)); txt(215, y, val, 13, '#ffffff'); add(button(this, 280, y, 26, 22, '>', plus, 13));
    });
    if (s.body === 'wizard') {
      add(button(this, 150, 322 + 4 * 28, 90, 22, s.beard ? 'Beard: ON' : 'Beard: OFF', () => this.beard(), 12));
      txt(40, 322 + 4 * 28, 'Face', 13, '#c9a9ff', 0);
    }
    HAIR_COLORS.forEach((c, j) => add(clickable(this.add.rectangle(48 + j * 30, 300, 22, 16, c).setStrokeStyle(j === s.hairColor ? 3 : 1, j === s.hairColor ? 0xffd35a : 0x000000), () => { s.hairColor = j; this.refresh(); })));

    // right: every hat and robe you own; click one to wear it
    txt(590, 104, 'YOUR CLOTHES', 14, '#ffd35a');
    let y = 128, last = '';
    this.entries.forEach((e, i) => {
      if (e.slot !== last) { txt(440, y + 6, e.slot === 'hat' ? 'HATS' : 'ROBES', 11, '#7dffb0', 0); y += 20; last = e.slot; }
      const sel = i === this.cursor, worn = s[e.slot] === e.item.id;
      const row = this.add.rectangle(590, y + 9, 290, 20, sel ? 0x2c1850 : 0x1a0d26, sel ? 1 : 0.01).setStrokeStyle(sel ? 2 : 0, 0xffd35a);
      clickable(row, () => { this.cursor = i; this.wear(); }, () => { if (this.cursor !== i) { this.cursor = i; this.refresh(); } });
      add(row);
      txt(452, y + 9, e.item.name, 14, sel ? '#ffffff' : '#d8c8ff', 0);
      if (worn) txt(722, y + 9, 'WORN', 12, '#7dffb0', 1);
      y += 22;
    });
  }
}
