import Phaser from 'phaser';
import { buyAndEquip, equippedId, get, owns, Slot } from '../save';
import { HATS, ROBES } from '../items';
import { RAINBOW, TRAIL_COLORS, TRAIL_EFFECTS, TrailEmitter } from '../trails';
import { makeWizardTexture } from '../wizard';
import { music } from '../music';
import { button, clickable, hud, label } from './ui';

interface Entry { id: string; name: string; cost: number; level: number; desc?: string; swatch?: number[] }
const TABS: { slot: Slot; title: string; items: Entry[] }[] = [
  { slot: 'hat', title: 'HATS', items: HATS.map(h => ({ ...h, level: 1 })) },
  { slot: 'robe', title: 'ROBES', items: ROBES.map(r => ({ id: r.id, name: r.name, cost: r.cost, level: 1, swatch: [r.main, r.trim] })) },
  { slot: 'tcolor', title: 'TRAIL COLORS', items: TRAIL_COLORS.map(c => ({ id: c.id, name: c.name, cost: c.cost, level: c.level, swatch: c.rainbow ? RAINBOW : c.colors.slice(0, 3) })) },
  { slot: 'teffect', title: 'TRAIL EFFECTS', items: TRAIL_EFFECTS.map(e => ({ id: e.id, name: e.name, cost: e.cost, level: e.level, desc: e.desc })) },
];
const TAB_X = [112, 207, 345, 520], TAB_W = [82, 82, 134, 144];

export class Boutique extends Phaser.Scene {
  private tab = 0; private idx = [0, 0, 0, 0];
  private ui!: Phaser.GameObjects.Container; private msg!: Phaser.GameObjects.Text; private note!: Phaser.GameObjects.Text;
  private broom!: Phaser.GameObjects.Image; private emitter!: TrailEmitter; private upd!: () => void;
  constructor() { super('Boutique'); }

  private cur() { return TABS[this.tab].items[this.idx[this.tab]]; }

  create() {
    this.tab = 0; this.idx = [0, 0, 0, 0];
    music.play('boutique');
    this.add.rectangle(400, 240, 800, 480, 0x2a1638);
    this.add.rectangle(595, 278, 310, 300, 0x1a0d26).setStrokeStyle(2, 0x6a4bd6);
    label(this, 400, 30, 'Boutique', 24, '#ff9ee0');
    makeWizardTexture(this);
    this.add.image(620, 226, 'wiz').setScale(6);
    this.broom = this.add.image(620, 328, 'broom').setScale(4);
    this.emitter = new TrailEmitter(this, 5);
    this.note = this.add.text(595, 362, '', { fontSize: '12px', color: '#d8c8ff', align: 'center', wordWrap: { width: 290 } }).setOrigin(0.5, 0);
    this.ui = this.add.container(0, 0);
    this.msg = label(this, 270, 426, '', 14, '#7dffb0');
    label(this, 400, 458, 'Click a tab or an item, then the button     (or A / D, W / S, ENTER, ESC)', 12, '#ffe08a');
    button(this, 70, 458, 100, 26, '< BACK', () => this.leave(), 12);
    this.upd = hud(this);

    const k = this.input.keyboard!;
    k.on('keydown-W', () => this.move(-1)); k.on('keydown-UP', () => this.move(-1));
    k.on('keydown-S', () => this.move(1)); k.on('keydown-DOWN', () => this.move(1));
    k.on('keydown-A', () => this.swap(-1)); k.on('keydown-LEFT', () => this.swap(-1));
    k.on('keydown-D', () => this.swap(1)); k.on('keydown-RIGHT', () => this.swap(1));
    k.on('keydown-ENTER', () => this.buy());
    k.on('keydown-ESC', () => this.leave());
    this.render();
  }

  private leave() { makeWizardTexture(this); this.scene.stop(); this.scene.wake('Hub'); }
  private move(d: number) { const n = TABS[this.tab].items.length; this.idx[this.tab] = (this.idx[this.tab] + d + n) % n; this.msg.setText(''); this.render(); }
  private swap(d: number) { this.tab = (this.tab + d + TABS.length) % TABS.length; this.msg.setText(''); this.render(); }

  update(time: number) {
    // live preview: the highlighted trail color or effect, mixed with whatever is worn for the other half
    const slot = TABS[this.tab].slot, it = this.cur();
    const color = slot === 'tcolor' ? it.id : get().trailColor, effect = slot === 'teffect' ? it.id : get().trailEffect;
    this.emitter.emit(this.broom.x - 64, this.broom.y, color, effect, time, 40);
  }

  private buy() {
    const slot = TABS[this.tab].slot, it = this.cur(), had = owns(`${slot}:${it.id}`);
    const res = buyAndEquip(slot, it.id, it.cost, it.level);
    this.msg.setText(res === 'ok' ? (had ? `Now using ${it.name}` : `Bought ${it.name}!`) : res === 'locked' ? `Reach level ${it.level} to unlock ${it.name}.` : `Need ${it.cost - get().koins} more Koins`);
    this.msg.setColor(res === 'ok' ? '#7dffb0' : '#ff8a8a');
    this.render();
  }

  private render() {
    const t = TABS[this.tab], s = get();
    this.ui.removeAll(true);
    TABS.forEach((x, i) => {   // clickable tabs
      const on = i === this.tab;
      const r = this.add.rectangle(TAB_X[i], 104, TAB_W[i], 22, on ? 0x3d2470 : 0x1a0d26).setStrokeStyle(on ? 3 : 1, on ? 0xffd35a : 0x6a4bd6);
      clickable(r, () => { this.tab = i; this.msg.setText(''); this.render(); });
      this.ui.add([r, this.add.text(TAB_X[i], 104, x.title, { fontSize: '11px', color: on ? '#ffffff' : '#c9a9ff', fontStyle: 'bold' }).setOrigin(0.5)]);
    });
    t.items.forEach((it, i) => {
      const y = 136 + i * 31, owned = owns(`${t.slot}:${it.id}`), worn = equippedId(t.slot) === it.id, locked = !owned && s.level < it.level;
      const sel = i === this.idx[this.tab];
      const tag = worn ? 'WORN' : owned ? 'owned' : locked ? `Lv ${it.level}` : `${it.cost} K`;
      const row = this.add.rectangle(235, y + 10, 410, 28, sel ? 0x2c1850 : 0x2a1638, sel ? 1 : 0).setStrokeStyle(sel ? 2 : 0, 0xffd35a);
      clickable(row, () => { this.idx[this.tab] = i; this.msg.setText(''); this.render(); }, () => { if (this.idx[this.tab] !== i) { this.idx[this.tab] = i; this.render(); } });
      this.ui.add(row);
      this.ui.add(this.add.text(36, y, sel ? '>' : '', { fontSize: '16px', color: '#ffe08a' }));
      (it.swatch ?? []).forEach((c, j) => this.ui.add(this.add.rectangle(66 + j * 14, y + 9, 12, 12, c).setStrokeStyle(1, 0x000000)));
      this.ui.add(this.add.text(120, y, it.name, { fontSize: '16px', color: locked ? '#777777' : sel ? '#ffffff' : '#d8c8ff' }));
      this.ui.add(this.add.text(430, y, tag, { fontSize: '14px', color: worn ? '#7dffb0' : locked ? '#ff8a8a' : owned ? '#c9a9ff' : s.koins >= it.cost ? '#ffd35a' : '#9a8aaa' }).setOrigin(1, 0));
    });

    const it = this.cur(), owned = owns(`${t.slot}:${it.id}`), worn = equippedId(t.slot) === it.id, locked = !owned && s.level < it.level;
    this.note.setText(it.desc ? `${it.name}\n${it.desc}` : t.slot === 'tcolor' ? `${it.name}\nMix any color with any effect.` : it.name);
    const label2 = worn ? 'WORN' : owned ? 'WEAR' : locked ? `LOCKED  (Lv ${it.level})` : `BUY  (${it.cost} K)`;
    this.ui.add(button(this, 595, 414, 210, 28, label2, () => this.buy(), 14, !worn && !locked));
    // hats and robes preview on the character; trails preview behind the broom
    makeWizardTexture(this, t.slot === 'hat' ? { hat: it.id } : t.slot === 'robe' ? { robe: it.id } : {});
    this.upd();
  }
}
