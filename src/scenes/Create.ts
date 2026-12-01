import Phaser from 'phaser';
import { HAIR_COLORS, HAIR_STYLES, newGame, SKIN_TONES } from '../save';
import { makeWizardTexture } from '../wizard';
import { TrailEmitter } from '../trails';
import { button, clickable, label } from './ui';

const ROBES = [{ id: 'black', name: 'Shadow Black' }, { id: 'purple', name: 'Apprentice Purple' }];   // the free starter robes
const ROWS = ['Body', 'Skin', 'Hair style', 'Hair color', 'Beard', 'Robe', 'START'];
const FONT = '"Courier New", monospace';

/** New Game: first type a name, then shape your wizard or witch. Everything is clickable. Nothing is saved until START. */
export class Create extends Phaser.Scene {
  private slot = 1;
  private phase: 'name' | 'look' = 'name';
  private name = ''; private row = 0;
  private look = { body: 'wizard' as 'wizard' | 'witch', skin: 0, hairStyle: 0, hairColor: 0, beard: false, robe: 'black' };
  private ui!: Phaser.GameObjects.Container; private nameTxt: Phaser.GameObjects.Text | null = null;
  private broom!: Phaser.GameObjects.Image; private emitter!: TrailEmitter; private starting = false;
  constructor() { super('Create'); }

  init(data: { slot?: number }) {
    this.slot = data.slot ?? 1; this.phase = 'name'; this.name = ''; this.row = 0; this.starting = false; this.nameTxt = null;
    this.look = { body: 'wizard', skin: 0, hairStyle: 0, hairColor: 0, beard: false, robe: 'black' };
  }

  private previewLook() {
    const l = this.look;
    return { body: l.body, beard: l.body === 'wizard' && l.beard, hat: 'none', robe: l.robe, hairStyle: l.hairStyle, hairColor: l.hairColor, skin: l.skin };
  }

  create() {
    this.add.rectangle(400, 240, 800, 480, 0x14091f);
    for (let i = 0; i < 70; i++) this.add.rectangle(Math.random() * 800, Math.random() * 480, 2, 2, 0xffffff, 0.15 + Math.random() * 0.4);
    this.add.rectangle(190, 250, 300, 380, 0x0a0618, 0.85).setStrokeStyle(2, 0x6a4bd6);
    this.add.rectangle(590, 250, 400, 380, 0x0a0618, 0.85).setStrokeStyle(2, 0x6a4bd6);
    label(this, 400, 34, 'Create Your Character', 26, '#ffd35a').setFontFamily(FONT);
    makeWizardTexture(this, this.previewLook());
    this.add.image(190, 215, 'wiz').setScale(8);
    this.broom = this.add.image(190, 365, 'broom').setScale(5);
    this.emitter = new TrailEmitter(this, 5);
    this.ui = this.add.container(0, 0);

    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => this.onKey(e));
    this.cameras.main.fadeIn(500, 7, 5, 26);
    this.render();
  }

  update(time: number) {
    this.emitter.emit(this.broom.x - 80, this.broom.y, 'white', 'sparkle', time, 40);
    if (this.phase === 'name' && this.nameTxt?.active) this.nameTxt.setText(this.name + (Math.floor(time / 450) % 2 ? '_' : ' '));
  }

  private onKey(e: KeyboardEvent) {
    if (this.starting) return;
    if (this.phase === 'name') {
      if (e.key === 'Enter') this.next();
      else if (e.key === 'Escape') this.back();
      else if (e.key === 'Backspace') { this.name = this.name.slice(0, -1); this.render(); }
      else if (e.key.length === 1 && /[A-Za-z0-9 '\-]/.test(e.key) && this.name.length < 12) { this.name += e.key; this.render(); }
      return;
    }
    const k = e.key.toLowerCase();
    if (k === 'arrowup' || k === 'w') { this.row = (this.row + ROWS.length - 1) % ROWS.length; this.render(); }
    else if (k === 'arrowdown' || k === 's') { this.row = (this.row + 1) % ROWS.length; this.render(); }
    else if (k === 'arrowleft' || k === 'a') this.change(-1);
    else if (k === 'arrowright' || k === 'd') this.change(1);
    else if (k === 'enter') { if (this.row === ROWS.length - 1) this.start(); else { this.row++; this.render(); } }
    else if (k === 'escape') this.back();
  }

  private next() { if (this.name.trim().length) { this.phase = 'look'; this.row = 0; this.render(); } }
  private back() {
    if (this.phase === 'look') { this.phase = 'name'; this.render(); }
    else { this.starting = true; this.scene.start('Title'); }
  }

  /** Change the value on the selected row by one step (or toggle). */
  private change(d: number) {
    const l = this.look, wrap = (v: number, n: number) => (v + d + n) % n;
    if (this.row === 0) l.body = l.body === 'wizard' ? 'witch' : 'wizard';
    else if (this.row === 1) l.skin = wrap(l.skin, SKIN_TONES.length);
    else if (this.row === 2) l.hairStyle = wrap(l.hairStyle, HAIR_STYLES.length);
    else if (this.row === 3) l.hairColor = wrap(l.hairColor, HAIR_COLORS.length);
    else if (this.row === 4) { if (l.body === 'wizard') l.beard = !l.beard; }
    else if (this.row === 5) l.robe = l.robe === 'black' ? 'purple' : 'black';
    this.render();
  }

  private start() {
    const l = this.look;
    if (this.starting) return;
    newGame(this.slot, { name: this.name.trim(), body: l.body, skin: l.skin, hairStyle: l.hairStyle, hairColor: l.hairColor, beard: l.body === 'wizard' && l.beard, robe: l.robe });
    this.starting = true;
    this.cameras.main.fadeOut(600, 7, 5, 26);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Hub'));
  }

  private render() {
    this.ui.removeAll(true); this.nameTxt = null;
    makeWizardTexture(this, this.previewLook());
    const add = <O extends Phaser.GameObjects.GameObject>(o: O) => { this.ui.add(o); return o; };
    const txt = (x: number, y: number, t: string, size: number, color: string, ox = 0.5) => add(this.add.text(x, y, t, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: 'bold', color, stroke: '#000', strokeThickness: 3 }).setOrigin(ox, 0.5));
    add(button(this, 70, 458, 100, 26, '< BACK', () => this.back(), 12));

    if (this.phase === 'name') {
      txt(590, 130, 'What is your name?', 22, '#ffffff');
      add(this.add.rectangle(590, 200, 330, 56, 0x1a0d26).setStrokeStyle(3, 0xffd35a));
      this.nameTxt = txt(590, 200, this.name + '_', 28, '#ffd35a');
      txt(590, 262, 'Type with your keyboard. Up to 12 characters.', 12, '#c9a9ff');
      const ready = this.name.trim().length > 0;
      add(button(this, 590, 335, 240, 40, ready ? 'CONTINUE' : 'Type a name first', () => this.next(), 18, ready));
      txt(190, 120, `Slot ${this.slot}`, 14, '#c9a9ff');
      return;
    }

    txt(190, 120, this.name.trim(), 22, '#ffd35a');
    txt(190, 142, this.look.body === 'wizard' ? 'Wizard' : 'Witch', 13, '#c9a9ff');
    const L = this.look;
    ROWS.forEach((r, i) => {
      const y = 100 + i * 48, sel = i === this.row;
      const pick = () => { if (this.row !== i) { this.row = i; this.render(); } };
      if (r === 'START') {
        const b = add(this.add.rectangle(590, y + 24, 300, 44, sel ? 0x3a7a3a : 0x1f3a24).setStrokeStyle(sel ? 4 : 2, sel ? 0xffd35a : 0x4a8a4a));
        clickable(b, () => this.start(), pick);
        txt(590, y + 24, 'START ADVENTURE', 20, sel ? '#ffffff' : '#a8d8a8');
        return;
      }
      add(clickable(this.add.rectangle(590, y, 380, 40, 0x1a0d26, 0.01).setStrokeStyle(sel ? 2 : 0, 0xffd35a), pick, pick));
      txt(420, y, r, 15, sel ? '#ffffff' : '#c9a9ff', 0);
      const swatches = (colors: number[], cur: number, set: (j: number) => void) => colors.forEach((c, j) => {
        add(clickable(this.add.rectangle(520 + j * 36, y, 26, 26, c).setStrokeStyle(j === cur ? 4 : 1, j === cur ? 0xffd35a : 0x000000), () => { this.row = i; set(j); this.render(); }));
      });
      if (r === 'Skin') swatches(SKIN_TONES.map(t => t[0]), L.skin, j => { L.skin = j; });
      else if (r === 'Hair color') swatches(HAIR_COLORS, L.hairColor, j => { L.hairColor = j; });
      else {
        const v = r === 'Body' ? (L.body === 'wizard' ? 'Wizard' : 'Witch') : r === 'Hair style' ? HAIR_STYLES[L.hairStyle]
          : r === 'Beard' ? (L.body === 'wizard' ? (L.beard ? 'On' : 'Off') : 'n/a') : ROBES.find(x => x.id === L.robe)!.name;
        const off = r === 'Beard' && L.body === 'witch';
        txt(650, y, v, 15, off ? '#6a5a80' : sel ? '#ffd35a' : '#ffffff');
        if (!off) {   // click the arrows to change the value
          add(button(this, 548, y, 24, 24, '<', () => { this.row = i; this.change(-1); }, 13));
          add(button(this, 752, y, 24, 24, '>', () => { this.row = i; this.change(1); }, 13));
        }
      }
    });
    txt(590, 452, 'Click anything     (or W / S, A / D, ENTER, ESC)', 11, '#c9a9ff');
  }
}
