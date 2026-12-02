import Phaser from 'phaser';
import { get, save } from '../save';
import { DIFFICULTIES, KOIN_SCALE, raceConfig, TOURNAMENT_MIN_LEVEL, tournament, tournamentRound, TRIALS } from '../modes';
import { music } from '../music';
import { button, clickable, hud, label } from './ui';

/** Race Gate menu: pick Race, Trials or Tournament. */
export class Modes extends Phaser.Scene {
  private view: 'cards' | 'trials' = 'cards';
  private card = 0; private trial = 0; private launching = false;
  private layer!: Phaser.GameObjects.Container;
  private msg!: Phaser.GameObjects.Text;
  constructor() { super('Modes'); }

  create() {
    this.view = 'cards'; this.card = 0; this.trial = 0; this.launching = false;
    music.play('modes');
    this.add.rectangle(400, 240, 800, 480, 0x20123d);
    label(this, 400, 118, 'Race Gate', 24, '#ffb347');
    this.layer = this.add.container(0, 0);
    this.msg = label(this, 400, 440, '', 14, '#ff8a8a');
    hud(this);

    const k = this.input.keyboard!;
    const move = (d: number) => {
      this.msg.setText('');
      if (this.view === 'cards') this.card = (this.card + d + 3) % 3;
      else this.trial = (this.trial + d + TRIALS.length) % TRIALS.length;
      this.render();
    };
    k.on('keydown-A', () => this.view === 'cards' && move(-1)); k.on('keydown-LEFT', () => this.view === 'cards' && move(-1));
    k.on('keydown-D', () => this.view === 'cards' && move(1)); k.on('keydown-RIGHT', () => this.view === 'cards' && move(1));
    k.on('keydown-W', () => this.view === 'trials' && move(-1)); k.on('keydown-UP', () => this.view === 'trials' && move(-1));
    k.on('keydown-S', () => this.view === 'trials' && move(1)); k.on('keydown-DOWN', () => this.view === 'trials' && move(1));
    k.on('keydown-Q', () => this.diff(-1)); k.on('keydown-E', () => this.diff(1));
    k.on('keydown-ENTER', () => this.choose());
    k.on('keydown-ESC', () => this.back());
    this.render();
  }

  private diff(dir: number) { const s = get(); s.difficulty = (s.difficulty + dir + DIFFICULTIES.length) % DIFFICULTIES.length; save(); this.render(); }

  private back() {
    if (this.view === 'trials') { this.view = 'cards'; this.msg.setText(''); this.render(); }
    else { this.scene.stop(); this.scene.wake('Hub'); }
  }

  private choose() {
    const level = get().level;
    if (this.view === 'cards') {
      if (this.card === 0) this.go(raceConfig());
      else if (this.card === 1) { this.view = 'trials'; this.render(); }
      else if (level < TOURNAMENT_MIN_LEVEL) this.msg.setText(`The Tournament opens at level ${TOURNAMENT_MIN_LEVEL}.`);
      else { tournament.start(); this.go(tournamentRound(1)); }
    } else {
      const t = TRIALS[this.trial];
      if (level < t.unlock) this.msg.setText(`${t.title} unlocks at level ${t.unlock}.`);
      else this.go(t.cfg);
    }
  }

  private go(cfg: ReturnType<typeof raceConfig>) {
    if (this.launching) return;   // a double click or a held Enter must not start two races
    this.launching = true;
    this.scene.stop(); this.scene.launch('Race', cfg);
  }

  private render() {
    this.layer.removeAll(true);
    const s = get(), add = <O extends Phaser.GameObjects.GameObject>(o: O) => { this.layer.add(o); return o; };
    const txt = (x: number, y: number, t: string, size: number, color: string, w = 0, origin = 0.5) =>
      add(this.add.text(x, y, t, { fontSize: `${size}px`, color, align: 'center', wordWrap: w ? { width: w } : undefined }).setOrigin(origin, 0));

    const dd = DIFFICULTIES[s.difficulty];
    txt(400, 134, `Difficulty: ${dd.name}`, 15, dd.name === 'Impossible' ? '#ff6b6b' : '#ffd35a');
    add(button(this, 270, 142, 34, 22, '<', () => this.diff(-1), 14));      // click to change difficulty
    add(button(this, 530, 142, 34, 22, '>', () => this.diff(1), 14));
    txt(400, 152, `Rivals x${dd.speed.toFixed(2)} speed   Damage x${dd.dmg}   Hearts ${dd.heartGap > 2 ? 'almost none' : dd.heartGap > 1.4 ? 'very rare' : dd.heartGap > 1 ? 'rarer' : 'rare'}   Rewards x${dd.reward}`, 11, '#c9a9ff');

    if (this.view === 'cards') {
      const cards = [
        { name: 'RACE', tag: '1 vs 3', desc: 'Fly against three rival wizards. Finish first to win the biggest prize. 45 seconds.', lock: 0, extra: '' },
        { name: 'TRIALS', tag: '1 vs 1', desc: 'One rival, one special challenge. Win each trial to earn Koins.', lock: 0, extra: `Cleared ${s.trialsWon.length}/${TRIALS.length}` },
        { name: 'TOURNAMENT', tag: '3 rounds', desc: 'Three races against three rivals. Points decide the champion.', lock: TOURNAMENT_MIN_LEVEL, extra: `Titles won: ${s.tournamentsWon}` },
      ];
      cards.forEach((c, i) => {
        const x = 150 + i * 250, sel = i === this.card, locked = s.level < c.lock;
        add(clickable(this.add.rectangle(x, 290, 220, 250, sel ? 0x2c1850 : 0x1a0d26).setStrokeStyle(sel ? 4 : 2, sel ? 0xffd35a : 0x6a4bd6),
          () => { this.card = i; this.msg.setText(''); this.choose(); }, () => { if (this.card !== i) { this.card = i; this.render(); } }));
        txt(x, 176, c.tag, 26, locked ? '#777' : '#ffd35a');
        txt(x, 222, c.name, 18, locked ? '#888' : '#ffffff');
        txt(x, 258, c.desc, 12, locked ? '#777' : '#d8c8ff', 190);
        txt(x, 360, locked ? `Unlocks at level ${c.lock}` : c.extra, 12, locked ? '#ff8a8a' : '#7dffb0');
      });
      label(this, 400, 465, 'A / D: choose     Q / E: difficulty     ENTER: select     ESC: leave', 12, '#ffe08a');
    } else {
      TRIALS.forEach((t, i) => {
        const y = 165 + i * 85, sel = i === this.trial, locked = s.level < t.unlock, done = s.trialsWon.includes(t.id);
        add(clickable(this.add.rectangle(400, y + 32, 640, 72, sel ? 0x2c1850 : 0x1a0d26).setStrokeStyle(sel ? 4 : 2, sel ? 0xffd35a : 0x6a4bd6),
          () => { this.trial = i; this.msg.setText(''); this.choose(); }, () => { if (this.trial !== i) { this.trial = i; this.render(); } }));
        txt(110, y + 8, `${t.title}  vs ${t.cfg.ais[0].name}`, 16, locked ? '#888' : '#ffffff', 0, 0);
        txt(110, y + 32, t.desc, 12, locked ? '#777' : '#d8c8ff', 420, 0);
        txt(690, y + 8, locked ? `Level ${t.unlock}` : done ? 'CLEARED' : `Win: ${Math.round(t.cfg.reward!.koins * KOIN_SCALE)} Koins`, 14, locked ? '#ff8a8a' : done ? '#7dffb0' : '#ffd35a', 0, 1);
      });
      label(this, 400, 465, 'W / S: choose     Q / E: difficulty     ENTER: start     ESC: back', 12, '#ffe08a');
    }
    add(button(this, 70, 458, 100, 26, '< BACK', () => this.back(), 12));
  }
}
