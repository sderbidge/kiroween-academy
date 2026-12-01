import Phaser from 'phaser';
import { buyPotion, buyUpgrade, get, MAX_POTIONS, potionCount, upgradeCost } from '../save';
import { makePotionTextures, Potion, POTIONS } from '../potions';
import { music } from '../music';
import { button, clickable, hud, label } from './ui';

type Row = { kind: 'up'; id: 'speed' | 'turn'; name: string; desc: string } | { kind: 'potion'; p: Potion };
const ROWS: Row[] = [
  { kind: 'up', id: 'speed', name: 'Broom Speed', desc: 'Permanent. +25 forward speed per level (max 5).' },
  { kind: 'up', id: 'turn', name: 'Broom Turning', desc: 'Permanent. +30 steering speed per level (max 5).' },
  ...POTIONS.map(p => ({ kind: 'potion' as const, p })),
];

export class Shop extends Phaser.Scene {
  private cursor = 0;
  private rows!: Phaser.GameObjects.Container; private side!: Phaser.GameObjects.Container; private msg!: Phaser.GameObjects.Text;
  private upd!: () => void;
  constructor() { super('Shop'); }

  create() {
    this.cursor = 0;
    music.play('shop');
    makePotionTextures(this);
    this.add.rectangle(400, 240, 800, 480, 0x10261f);
    this.add.rectangle(590, 285, 320, 290, 0x0a1a15).setStrokeStyle(2, 0x2fbf9b);
    label(this, 400, 36, 'Broom Shop', 24, '#7dffb0');
    this.rows = this.add.container(0, 0); this.side = this.add.container(0, 0);
    this.msg = label(this, 400, 432, '', 14, '#ffe08a');
    label(this, 400, 458, 'Click an item, then BUY     (or W / S, ENTER, ESC)', 12, '#7dffb0');
    button(this, 70, 458, 100, 26, '< BACK', () => this.leave(), 12);
    this.upd = hud(this);

    const k = this.input.keyboard!;
    const move = (d: number) => { this.cursor = (this.cursor + d + ROWS.length) % ROWS.length; this.msg.setText(''); this.render(); };
    k.on('keydown-W', () => move(-1)); k.on('keydown-UP', () => move(-1));
    k.on('keydown-S', () => move(1)); k.on('keydown-DOWN', () => move(1));
    k.on('keydown-ENTER', () => this.buy());
    k.on('keydown-ESC', () => this.leave());
    this.render();
  }

  private leave() { this.scene.stop(); this.scene.wake('Hub'); }

  private buy() {
    const r = ROWS[this.cursor];
    if (r.kind === 'up') this.msg.setText(buyUpgrade(r.id) ? `${r.name} upgraded!` : get().upgrades[r.id] >= 5 ? `${r.name} is maxed out.` : 'Not enough Koins.');
    else {
      const res = buyPotion(r.p.id, r.p.cost);
      this.msg.setText(res === 'ok' ? `Bought ${r.p.name}!` : res === 'full' ? `You can carry ${MAX_POTIONS} at most.` : 'Not enough Koins.');
    }
    this.render();
  }

  private render() {
    const u = get().upgrades;
    this.rows.removeAll(true); this.side.removeAll(true);
    const head = (y: number, t: string) => this.rows.add(this.add.text(40, y, t, { fontSize: '12px', color: '#7dffb0' }));
    head(98, '-- BROOM UPGRADES --'); head(212, '-- POTIONS (drink in a race with keys 1-4) --');
    ROWS.forEach((r, i) => {
      const y = i < 2 ? 124 + i * 40 : 238 + (i - 2) * 40, sel = i === this.cursor;
      const row = this.add.rectangle(230, y + 14, 380, 34, sel ? 0x1d4a3a : 0x0f2a22).setStrokeStyle(sel ? 3 : 1, sel ? 0xffd35a : 0x2fbf9b);
      clickable(row, () => { this.cursor = i; this.msg.setText(''); this.render(); }, () => { if (this.cursor !== i) { this.cursor = i; this.render(); } });
      this.rows.add(row);
      if (r.kind === 'up') {
        const l = u[r.id];
        this.rows.add(this.add.text(52, y + 5, r.name, { fontSize: '15px', color: '#ffffff' }));
        this.rows.add(this.add.text(412, y + 5, `Lv ${l}/5   ${l >= 5 ? 'MAX' : upgradeCost(l) + ' K'}`, { fontSize: '14px', color: '#ffd35a' }).setOrigin(1, 0));
      } else {
        this.rows.add(this.add.image(62, y + 14, `potion_${r.p.id}`).setScale(1.5));
        this.rows.add(this.add.text(84, y + 5, r.p.name, { fontSize: '15px', color: '#ffffff' }));
        this.rows.add(this.add.text(412, y + 5, `x${potionCount(r.p.id)}    ${r.p.cost} K`, { fontSize: '14px', color: '#ffd35a' }).setOrigin(1, 0));
      }
    });

    const r = ROWS[this.cursor];
    let title: string, body: string, price: number, canBuy: boolean;
    if (r.kind === 'potion') {
      this.side.add(this.add.image(590, 190, `potion_${r.p.id}`).setScale(7));
      title = r.p.name; price = r.p.cost; canBuy = potionCount(r.p.id) < MAX_POTIONS;
      body = `${r.p.desc}\n\nPrice: ${r.p.cost} Koins\nYou carry: ${potionCount(r.p.id)} / ${MAX_POTIONS}\nDrink with key ${POTIONS.indexOf(r.p) + 1} during a race.`;
    } else {
      const l = u[r.id];
      title = r.name; price = upgradeCost(l); canBuy = l < 5;
      body = `${r.desc}\n\nLevel ${l} / 5\n${l >= 5 ? 'Fully upgraded.' : `Next level: ${upgradeCost(l)} Koins`}`;
    }
    this.side.add(this.add.text(590, r.kind === 'potion' ? 242 : 150, `${title}\n\n${body}`, { fontSize: '13px', color: '#d8ffe8', align: 'center', wordWrap: { width: 290 }, lineSpacing: 5 }).setOrigin(0.5, 0));
    this.side.add(button(this, 590, 410, 200, 32, canBuy ? `BUY  (${price} K)` : 'SOLD OUT', () => this.buy(), 15, canBuy));
    this.upd();
  }
}
