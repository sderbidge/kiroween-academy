import Phaser from 'phaser';
import { addReward, get, potionCount, save, usePotion } from '../save';
import { makePotionTextures, POTIONS } from '../potions';
import { AI_TRAILS, TrailEmitter } from '../trails';
import { css, makeWizardTexture } from '../wizard';
import { getTheme } from '../theme';
import { dayT, lerpColor, tintAt } from '../clock';
import { music } from '../music';
import { AiDef, Course, DIFFICULTIES, KOIN_SCALE, raceConfig, RaceConfig, tournament, tournamentRound, withDifficulty } from '../modes';
import { clickable, hud } from './ui';

const SPEED_PER_SEC = 265;        // track length = seconds * this, so ~265 px/s average finishes in time
const BASE_SPEED = 200;           // px/s with no upgrades
const SPEED_PER_LEVEL = 25;
const HIT_SLOW = 0.4, HIT_MS = 1100, INVULN_MS = 1600, BOOST = 1.35, BOOST_MS = 1500;
const MAX_HP = 100, ROCK_DMG = 40, GHOST_DMG = 30, HEAL = 30;   // two boulders in a row exhaust you
const DOWN_MS = 4000, DOWN_SLOW = 0.25;        // at 0 HP: exhausted, flying at 25% speed for 4 seconds
const REGEN_DELAY = 2500, REGEN_PER_S = 6;      // HP slowly returns after 2.5 s without a hit
const REVIVE_HP = 50;
const LANES = [120, 175, 305, 360];
const PLACE_K = [40, 25, 12, 0], PLACE_XP = [30, 20, 10, 0];
const ORD = ['1st', '2nd', '3rd', '4th'];

function pixelTexture(scene: Phaser.Scene, key: string, w: number, h: number, draw: (px: (x: number, y: number, w: number, h: number, c: number) => void) => void) {
  if (scene.textures.exists(key)) return;
  const t = scene.textures.createCanvas(key, w, h)!;
  const ctx = t.getContext();
  draw((x, y, ww, hh, col) => { ctx.fillStyle = css(col); ctx.fillRect(x, y, ww, hh); });
  t.refresh();
}

interface Hazard { x: number; y: number; hw: number; hh: number; o: object; dmg: number }
interface Racer {
  name: string; spr: Phaser.Physics.Arcade.Sprite; broom: Phaser.GameObjects.Image; tag: Phaser.GameObjects.Text; marker: Phaser.GameObjects.Rectangle;
  def?: AiDef; rings: number; hits: number; finishT: number | null;
  hitUntil: number; invulnUntil: number; boostUntil: number;
  hp: number; lastHit: number; downUntil: number;
  seen: Set<object>; decided: Map<object, boolean>;
}

export class Race extends Phaser.Scene {
  private cfg!: RaceConfig;
  private trackLen = 0;
  private me!: Racer; private ais: Racer[] = [];
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private started = false; private done = false; private t0 = 0;
  private rockH: Hazard[] = []; private ghostSprites: Phaser.Physics.Arcade.Sprite[] = []; private ringObjs: Phaser.GameObjects.Arc[] = [];
  private ringGroup!: Phaser.Physics.Arcade.StaticGroup;
  private heartGroup!: Phaser.Physics.Arcade.StaticGroup; private hearts: Phaser.Physics.Arcade.Sprite[] = [];
  private emitters = new Map<object, TrailEmitter>();
  private shieldUntil = 0; private magnetUntil = 0; private speedPotUntil = 0;
  private shieldAura!: Phaser.GameObjects.Arc; private magnetAura!: Phaser.GameObjects.Arc; private status!: Phaser.GameObjects.Text;
  private potSlots: { icon: Phaser.GameObjects.Image; count: Phaser.GameObjects.Text }[] = [];
  private timer!: Phaser.GameObjects.Text; private ringTxt!: Phaser.GameObjects.Text; private posTxt!: Phaser.GameObjects.Text; private bar!: Phaser.GameObjects.Rectangle;
  private big!: Phaser.GameObjects.Text; private endAt = 0;
  private hpFill!: Phaser.GameObjects.Rectangle; private hpTxt!: Phaser.GameObjects.Text; private warn!: Phaser.GameObjects.Text;
  constructor() { super('Race'); }

  init(data?: RaceConfig) { this.cfg = withDifficulty(data && data.ais ? data : raceConfig(), get().difficulty); }

  create() {
    const cfg = this.cfg;
    // start from a clean slate, so a repeated create() can never leave a second set of racers and name tags behind
    this.tweens.killAll(); this.time.removeAllEvents(); this.children.removeAll(true);
    music.play(cfg.course === 'gauntlet' || cfg.mode === 'tournament' ? 'race2' : 'race');
    this.started = false; this.done = false; this.ais = []; this.rockH = []; this.ghostSprites = []; this.ringObjs = []; this.hearts = [];
    this.shieldUntil = 0; this.magnetUntil = 0; this.speedPotUntil = 0; this.emitters = new Map(); this.endAt = 0;
    this.trackLen = cfg.seconds * SPEED_PER_SEC;
    this.makeTextures();

    const th = getTheme(), { night } = tintAt(dayT(), th);
    this.physics.world.setBounds(0, 0, this.trackLen + 600, 480);
    this.cameras.main.setBounds(0, 0, this.trackLen + 600, 480).setBackgroundColor(css(lerpColor(th.sky.day, th.sky.night, night)));
    for (let i = 0; i < 260; i++) this.add.circle(Math.random() * this.trackLen, Math.random() * 480, Math.random() < 0.2 ? 2 : 1, 0xffffff, (0.3 + Math.random() * 0.5) * night);
    for (let i = 0; i < 40; i++) {
      const cx = Math.random() * this.trackLen, cy = 30 + Math.random() * 420, r = 14 + Math.random() * 14;
      for (const [dx, dy, rr] of [[0, 0, r], [r * 0.9, 4, r * 0.7], [-r * 0.9, 5, r * 0.65]]) this.add.circle(cx + dx, cy + dy, rr, 0xffffff, 0.75 * (1 - night)).setScrollFactor(0.4);
    }
    this.add.circle(520, 70, 38, night > 0.5 ? 0xf5f0c8 : 0xfff2a0, 0.95).setScrollFactor(0);

    // racers
    const mk = (name: string, key: string, y: number, color: number, def?: AiDef): Racer => {
      const spr = this.physics.add.sprite(100, y, key).setScale(2).setCollideWorldBounds(true).setDepth(def ? 9 : 10);
      spr.body!.setSize(12, 22).setOffset(6, 6);
      const broom = this.add.image(100, y + 26, 'broom').setScale(2).setDepth(def ? 9.5 : 11);
      const tag = this.add.text(100, y - 40, name, { fontSize: '10px', color: def ? '#ffffff' : '#ffe08a', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setDepth(12);
      const marker = this.add.rectangle(250, 36, def ? 5 : 7, def ? 10 : 14, color).setScrollFactor(0).setDepth(102);
      return { name, spr, broom, tag, marker, def, rings: 0, hits: 0, finishT: null, hitUntil: 0, invulnUntil: 0, boostUntil: 0, hp: MAX_HP, lastHit: 0, downUntil: 0, seen: new Set(), decided: new Map() };
    };
    this.me = mk('YOU', 'wiz', 240, 0xffffff);
    const colors = [0xff7a7a, 0x7ab8ff, 0x7aff9a];
    const lanes = cfg.ais.length === 1 ? [300] : LANES;
    cfg.ais.forEach((d, i) => {
      makeWizardTexture(this, d.look, `ai${i}`);
      this.ais.push(mk(d.name, `ai${i}`, lanes[i] ?? 300, colors[i % 3], d));
    });
    this.cameras.main.startFollow(this.me.spr, true, 1, 1, -250, 0);

    this.add.rectangle(this.trackLen, 240, 12, 480, 0xffffff);
    for (let y = 0; y < 480; y += 24) this.add.rectangle(this.trackLen + 6, y + 6, 12, 12, (y / 24) % 2 ? 0x000000 : 0xffffff);
    this.add.text(this.trackLen - 80, 220, 'FINISH', { fontSize: '18px', color: '#fff' });

    this.ringGroup = this.physics.add.staticGroup();
    this.heartGroup = this.physics.add.staticGroup();
    const rocks = this.physics.add.staticGroup(), ghosts = this.physics.add.group({ allowGravity: false });
    this.buildCourse(cfg.course, rocks, ghosts);

    this.physics.add.overlap(this.me.spr, this.ringGroup, (_p, r) => { r.destroy(); this.me.rings++; this.me.boostUntil = this.time.now + BOOST_MS; this.updateRingText(); });
    this.physics.add.overlap(this.me.spr, this.heartGroup, (_p, h) => {      // healing pickup (not while exhausted)
      const m = this.me, now = this.time.now;
      if (now < m.downUntil || this.done) return;
      h.destroy(); m.hp = Math.min(MAX_HP, m.hp + HEAL);
      const t = this.add.text(m.spr.x, m.spr.y - 50, `+${HEAL} HP`, { fontSize: '16px', color: '#7dff9a', fontStyle: 'bold', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setDepth(120);
      this.tweens.add({ targets: t, y: t.y - 40, alpha: 0, duration: 900, onComplete: () => t.destroy() });
    });
    this.physics.add.overlap(this.me.spr, rocks, () => this.hitPlayer(ROCK_DMG));
    this.physics.add.overlap(this.me.spr, ghosts, () => this.hitPlayer(GHOST_DMG));

    this.keys = this.input.keyboard!.addKeys('W,A,S,D,M,ONE,TWO,THREE,FOUR') as Record<string, Phaser.Input.Keyboard.Key>;
    hud(this);
    this.timer = this.add.text(400, 6, '', { fontSize: '20px', color: '#fff' }).setScrollFactor(0).setOrigin(0.5, 0).setDepth(100);
    this.ringTxt = this.add.text(790, 6, '', { fontSize: '14px', color: '#ffd35a' }).setScrollFactor(0).setOrigin(1, 0).setDepth(100);
    this.posTxt = this.add.text(400, 50, '', { fontSize: '14px', color: '#c9a9ff' }).setScrollFactor(0).setOrigin(0.5, 0).setDepth(100);
    this.add.rectangle(400, 36, 300, 6, 0x000000, 0.5).setScrollFactor(0).setDepth(100);
    this.bar = this.add.rectangle(250, 36, 1, 6, 0x7dffb0).setScrollFactor(0).setOrigin(0, 0.5).setDepth(101);
    this.add.text(400, 68, `${cfg.title}  -  ${DIFFICULTIES[get().difficulty].name}`, { fontSize: '11px', color: '#ffb347' }).setScrollFactor(0).setOrigin(0.5, 0).setDepth(100);
    this.big = this.add.text(400, 200, '', { fontSize: '64px', color: '#ffe08a', stroke: '#000', strokeThickness: 6 }).setScrollFactor(0).setOrigin(0.5).setDepth(150);
    this.updateRingText();

    // health bar under the status panel
    this.add.rectangle(30, 105, 154, 18, 0x120a08).setOrigin(0, 0.5).setScrollFactor(0).setDepth(100).setStrokeStyle(2, 0x2a1a0e);
    this.hpFill = this.add.rectangle(32, 105, 146, 12, 0x58d858).setOrigin(0, 0.5).setScrollFactor(0).setDepth(101);
    this.hpTxt = this.add.text(105, 105, '', { fontSize: '9px', color: '#ffffff', fontStyle: 'bold', stroke: '#000', strokeThickness: 2 }).setOrigin(0.5).setScrollFactor(0).setDepth(102);
    this.add.image(16, 105, 'heart').setScale(2).setScrollFactor(0).setDepth(101);
    this.warn = this.add.text(400, 92, '', { fontSize: '16px', color: '#ff6b6b', fontStyle: 'bold', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(110);

    // potion belt (keys 1-4), effect auras and a status line
    this.shieldAura = this.add.circle(0, 0, 42).setStrokeStyle(3, 0x7af0e0).setDepth(13).setVisible(false);
    this.magnetAura = this.add.circle(0, 0, 150).setStrokeStyle(2, 0xb070ff, 0.5).setDepth(8).setVisible(false);
    this.status = this.add.text(400, 112, '', { fontSize: '12px', color: '#9af0ff', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(100);
    this.potSlots = POTIONS.map((p, i) => {
      const x = 14 + i * 74, y = 448;
      clickable(this.add.rectangle(x + 33, y, 68, 36, 0x000000, 0.55).setScrollFactor(0).setDepth(100).setStrokeStyle(1, 0x6a4bd6), () => this.drink(p.id, this.time.now));   // click a potion to drink it
      const icon = this.add.image(x + 12, y, `potion_${p.id}`).setScale(2).setScrollFactor(0).setDepth(101);
      this.add.text(x + 30, y - 14, `[${i + 1}]`, { fontSize: '9px', color: '#ffe08a' }).setScrollFactor(0).setDepth(101);
      const count = this.add.text(x + 30, y - 2, '', { fontSize: '14px', color: '#ffffff', fontStyle: 'bold', stroke: '#000', strokeThickness: 3 }).setScrollFactor(0).setDepth(101);
      return { icon, count };
    });
    this.updatePotionHud();

    // 3-2-1-GO
    this.timer.setText(`${cfg.seconds.toFixed(1)}`);
    ['3', '2', '1', 'GO!'].forEach((t, i) => this.time.delayedCall(700 * (i + 1), () => {
      this.big.setText(t).setScale(1.6); this.tweens.add({ targets: this.big, scale: 1, duration: 300 });
      if (i === 3) { this.started = true; this.t0 = this.time.now; this.time.delayedCall(600, () => this.big.setText('')); }
    }));
  }

  private makeTextures() {
    makePotionTextures(this);
    pixelTexture(this, 'rock', 24, 24, px => {
      for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
        const dx = x - 11.5, dy = y - 11.5, d = dx * dx + dy * dy;
        if (d > 132) continue;
        px(x, y, 1, 1, d > 108 ? 0x2f3040 : dx < -2 && dy < -2 ? 0xa9acb8 : dx > 3 && dy > 2 ? 0x55576a : 0x7d7f8c);
      }
      px(8, 9, 5, 1, 0x3c3e50); px(12, 10, 1, 4, 0x3c3e50); px(14, 16, 4, 1, 0x3c3e50); px(6, 7, 3, 2, 0xc4c7d2);
    });
    pixelTexture(this, 'heart', 11, 10, px => {            // 9x8 pixel heart with a dark outline
      const rows = ['.XX...XX.', 'XXXX.XXXX', 'XXXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....'];
      const on = (x: number, y: number) => rows[y]?.[x] === 'X';
      for (let y = -1; y <= 8; y++) for (let x = -1; x <= 9; x++) {
        if (on(x, y)) px(x + 1, y + 1, 1, 1, x <= 2 && y <= 1 ? 0xff9aa8 : x >= 6 && y >= 2 ? 0xb82a3a : 0xe84a5a);
        else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) px(x + 1, y + 1, 1, 1, 0x3a0a14);
      }
    });
    pixelTexture(this, 'ghost', 16, 16, px => {
      for (let y = 0; y < 14; y++) {
        const x0 = y === 0 ? 5 : y === 1 ? 3 : 2, x1 = 15 - x0;
        if (y >= 10) { for (let x = x0; x <= x1; x++) if (x % 4 < 2 || y < 12) px(x, y, 1, 1, 0xf4f4ff); }
        else px(x0, y, x1 - x0 + 1, 1, 0xf4f4ff);
        if (y < 10) px(x1 - 1, y, 2, 1, 0xc9c9e6);
      }
      px(4, 5, 2, 3, 0x20203a); px(10, 5, 2, 3, 0x20203a); px(7, 9, 2, 2, 0x20203a); px(4, 5, 1, 1, 0xffffff); px(10, 5, 1, 1, 0xffffff);
    });
  }

  private buildCourse(course: Course, rocks: Phaser.Physics.Arcade.StaticGroup, ghosts: Phaser.Physics.Arcade.Group) {
    const rock = (x: number, y: number) => {
      const r = (rocks.create(x, y, 'rock') as Phaser.Physics.Arcade.Sprite).setScale(2).setDepth(5).refreshBody();
      this.rockH.push({ x, y, hw: 24, hh: 24, o: r, dmg: ROCK_DMG });
    };
    const ring = (x: number, y: number) => { const c = this.add.circle(x, y, 14).setStrokeStyle(4, 0xffd34d); this.ringGroup.add(c); this.ringObjs.push(c); };
    // weights: boulders, gates, ghosts, ring arcs
    const W: Record<Course, number[]> = { standard: [0.3, 0.25, 0.3, 0.15], rings: [0.08, 0, 0.1, 0.82], gauntlet: [0.28, 0.37, 0.35, 0], sprint: [0, 0, 0, 1] };
    const STEP: Record<Course, [number, number]> = { standard: [260, 380], rings: [230, 330], gauntlet: [220, 320], sprint: [330, 430] };
    const w = W[course], [s0, s1] = STEP[course], arcN = course === 'rings' ? 5 : 3;
    for (let x = 700; x < this.trackLen - 400; x += Phaser.Math.Between(s0, s1)) {
      const roll = Math.random();
      if (roll < w[0]) {
        const y1 = Phaser.Math.Between(50, 240), y2 = y1 + Phaser.Math.Between(130, 200);
        rock(x, y1); if (y2 < 440) rock(x + 40, y2);
        ring(x + 120, Phaser.Math.Between(60, 420));
      } else if (roll < w[0] + w[1]) {
        const gy = Phaser.Math.Between(130, 350), gap = 150;
        for (let yy = gy - gap / 2 - 24; yy > -24; yy -= 48) rock(x, yy);
        for (let yy = gy + gap / 2 + 24; yy < 504; yy += 48) rock(x, yy);
        ring(x, gy);
      } else if (roll < w[0] + w[1] + w[2]) {
        const gy = Phaser.Math.Between(120, 360), amp = Phaser.Math.Between(80, 150);
        const g = ghosts.create(x, gy, 'ghost') as Phaser.Physics.Arcade.Sprite;
        g.setScale(2).setDepth(6); g.body!.setSize(12, 12).setOffset(2, 2);
        this.tweens.add({ targets: g, y: Phaser.Math.Clamp(gy + (Math.random() < 0.5 ? amp : -amp), 40, 440), duration: Phaser.Math.Between(800, 1300), yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.ghostSprites.push(g);
        ring(x + 90, Phaser.Math.Between(60, 420));
      } else {
        const cy = Phaser.Math.Between(120, 360);
        for (let i = 0; i < arcN; i++) ring(x + i * 60, cy - Math.round(Math.sin((i / (arcN - 1)) * Math.PI) * 60) + 30);
      }
    }

    // healing hearts: rare (one every ~2200 px on Medium, rarer on harder settings), placed clear of boulders
    const gap = DIFFICULTIES[get().difficulty].heartGap;
    for (let x = 1100; x < this.trackLen - 500; x += Math.round(Phaser.Math.Between(1800, 2600) * gap)) {
      let y = Phaser.Math.Between(70, 410);
      for (let tries = 0; tries < 8 && this.rockH.some(r => Math.abs(r.x - x) < 70 && Math.abs(r.y - y) < 70); tries++) y = Phaser.Math.Between(70, 410);
      const h = this.heartGroup.create(x, y, 'heart') as Phaser.Physics.Arcade.Sprite;
      h.setScale(2).setDepth(7).refreshBody();
      this.tweens.add({ targets: h, scale: 2.5, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.hearts.push(h);
    }
  }

  private updateRingText() {
    this.ringTxt?.setText(`Rings ${this.me?.rings ?? 0}`);
  }

  private updatePotionHud() {
    POTIONS.forEach((p, i) => { const n = potionCount(p.id); this.potSlots[i].count.setText(`x${n}`); this.potSlots[i].icon.setAlpha(n > 0 ? 1 : 0.3); });
  }

  private drink(id: string, now: number) {
    if (this.done || !this.started || !usePotion(id)) return;
    const m = this.me, p = POTIONS.find(q => q.id === id)!;
    if (id === 'speed') this.speedPotUntil = now + 6000;
    else if (id === 'heal') { m.hp = Math.min(MAX_HP, m.hp + 50); if (m.downUntil > 0) { m.downUntil = 0; m.invulnUntil = now + 800; } }   // also ends exhaustion
    else if (id === 'shield') this.shieldUntil = now + 8000;
    else if (id === 'magnet') this.magnetUntil = now + 10000;
    const t = this.add.text(m.spr.x, m.spr.y - 56, p.name.toUpperCase(), { fontSize: '14px', color: css(p.color), fontStyle: 'bold', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setDepth(120);
    this.tweens.add({ targets: t, y: t.y - 36, alpha: 0, duration: 1000, onComplete: () => t.destroy() });
    this.updatePotionHud();
  }

  /** Apply damage. At 0 HP the racer is exhausted: slow for DOWN_MS and untouchable until it recovers. */
  private damage(r: Racer, amt: number, now: number) {
    r.hits++; r.hp = Math.max(0, r.hp - Math.round(amt * (r === this.me ? DIFFICULTIES[get().difficulty].dmg : 1))); r.lastHit = now; r.hitUntil = now + HIT_MS; r.invulnUntil = now + INVULN_MS;
    if (r.hp <= 0) { r.downUntil = now + DOWN_MS; r.invulnUntil = now + DOWN_MS + 600; }
  }

  private hitPlayer(dmg: number) {
    const now = this.time.now, m = this.me;
    if (this.done || !this.started || now < m.invulnUntil || now < this.shieldUntil) return;
    this.damage(m, dmg, now);
    this.cameras.main.shake(m.hp <= 0 ? 400 : 150, m.hp <= 0 ? 0.03 : 0.012);
    this.tweens.add({ targets: [m.spr, m.broom], alpha: 0.3, yoyo: true, repeat: 6, duration: 100, onComplete: () => { m.spr.setAlpha(1); m.broom.setAlpha(1); } });
  }

  /** Everything an AI must avoid, right now. */
  private hazards(): Hazard[] {
    return [...this.rockH, ...this.ghostSprites.map(g => ({ x: g.x, y: g.y, hw: 12, hh: 17, o: g, dmg: GHOST_DMG }))];
  }

  private updateAi(a: Racer, now: number, elapsed: number, hz: Hazard[]) {
    const def = a.def!, s = a.spr;
    if (a.finishT !== null) { s.setVelocity(0, 0); return; }
    const mult = now < a.downUntil ? DOWN_SLOW : now < a.hitUntil ? HIT_SLOW : now < a.boostUntil ? BOOST : 1;
    const x = s.x, y = s.y;
    let target: number | null = null;

    // dodge: find the nearest hazard ahead that overlaps our lane, then the best gap in its column
    const ahead = hz.filter(h => h.x > x - 10 && h.x < x + 260 && Math.abs(h.y - y) < h.hh + 60).sort((p, q) => p.x - q.x)[0];
    if (ahead) {
      if (!a.decided.has(ahead.o)) a.decided.set(ahead.o, Math.random() < def.skill);
      if (a.decided.get(ahead.o)) {
        const col = hz.filter(h => Math.abs(h.x - ahead.x) < 40).map(h => [h.y - h.hh - 26, h.y + h.hh + 26]).sort((p, q) => p[0] - q[0]);
        const gaps: number[] = []; let cursor = 30;
        for (const [lo, hi] of col) { if (lo - cursor >= 20) gaps.push((cursor + lo) / 2); cursor = Math.max(cursor, hi); }
        if (450 - cursor >= 20) gaps.push((cursor + 450) / 2);
        if (gaps.length) target = gaps.sort((p, q) => Math.abs(p - y) - Math.abs(q - y))[0];
      }
    } else if (def.skill > 0.4) {                                   // chase hearts when hurt, otherwise rings
      const hh = a.hp < 70 ? this.hearts.find(o => o.active && !a.seen.has(o) && o.x > x + 20 && o.x < x + 360 && Math.abs(o.y - y) < 140) : undefined;
      const r: { x: number; y: number } | undefined = hh ?? this.ringObjs.find(o => o.active && !a.seen.has(o) && o.x > x + 20 && o.x < x + 320 && Math.abs(o.y - y) < 130);
      if (r) { if (!a.decided.has(r)) a.decided.set(r, Math.random() < def.skill); if (a.decided.get(r)) target = r.y; }
    }
    const vy = target === null ? 0 : Phaser.Math.Clamp((target - y) * 4, -230, 230);
    s.setVelocity(def.speed * mult, vy);

    for (const r of this.ringObjs) if (r.active && !a.seen.has(r) && Math.abs(r.x - x) < 22 && Math.abs(r.y - y) < 30) { a.seen.add(r); a.rings++; a.boostUntil = now + BOOST_MS; }
    for (const h of this.hearts) if (h.active && !a.seen.has(h) && a.downUntil === 0 && Math.abs(h.x - x) < 24 && Math.abs(h.y - y) < 30) { a.seen.add(h); a.hp = Math.min(MAX_HP, a.hp + HEAL); }
    if (now >= a.invulnUntil) {
      const h = hz.find(h => Math.abs(h.x - x) < h.hw + 12 && Math.abs(h.y - y) < h.hh + 22);
      if (h) this.damage(a, h.dmg, now);
    }
    if (x >= this.trackLen) {
      a.finishT = elapsed;
      if (!this.endAt && this.me.finishT === null) {   // a rival won: the player gets 3 more seconds to cross for a place
        this.endAt = now + 3000;
        this.add.text(400, 150, `${a.name} crosses the finish line first!`, { fontSize: '20px', color: '#ff8a8a', fontStyle: 'bold', stroke: '#000', strokeThickness: 5 }).setScrollFactor(0).setOrigin(0.5).setDepth(150);
      }
    }
  }

  /** Standings: whoever crossed the finish line first wins. Finishers are ordered by time, everyone else by distance. */
  private order(): Racer[] {
    const all = [this.me, ...this.ais];
    return all.sort((p, q) => {
      if (p.finishT !== null && q.finishT !== null) return p.finishT - q.finishT;
      if (p.finishT !== null) return -1;
      if (q.finishT !== null) return 1;
      return q.spr.x - p.spr.x;
    });
  }

  update(_time: number, delta: number) {
    if (Phaser.Input.Keyboard.JustDown(this.keys.M)) music.toggle();
    const all = [this.me, ...this.ais];
    for (const r of all) { r.broom.setPosition(r.spr.x, r.spr.y + 26); r.tag.setPosition(r.spr.x, r.def ? r.spr.y + 46 : r.spr.y - 40); }   // your name above you, rivals' names below, so close racers never stack names
    if (this.done) return;
    if (!this.started) { this.me.spr.setVelocity(0, 0); this.ais.forEach(a => a.spr.setVelocity(0, 0)); return; }

    const now = this.time.now, up = get().upgrades, k = this.keys, m = this.me;
    const elapsed = (now - this.t0) / 1000, left = this.cfg.seconds - elapsed;
    // health: recover from exhaustion, then regenerate slowly while untouched
    for (const r of all) {
      if (r.downUntil > 0 && now >= r.downUntil) { r.hp = REVIVE_HP; r.downUntil = 0; }
      else if (r.downUntil === 0 && r.hp < MAX_HP && now - r.lastHit > REGEN_DELAY) r.hp = Math.min(MAX_HP, r.hp + REGEN_PER_S * (r === m ? DIFFICULTIES[get().difficulty].regen : 1) * (delta / 1000));
    }
    const hpf = m.hp / MAX_HP, down = now < m.downUntil;
    this.hpFill.width = Math.max(1, 146 * hpf);
    this.hpFill.setFillStyle(down || hpf <= 0.25 ? 0xe04848 : hpf <= 0.5 ? 0xf0c030 : 0x58d858);
    this.hpTxt.setText(`HP ${Math.ceil(m.hp)} / ${MAX_HP}`);
    this.warn.setText(down ? `EXHAUSTED  ${((m.downUntil - now) / 1000).toFixed(1)}s` : '').setAlpha(down ? 0.6 + 0.4 * Math.sin(now / 90) : 1);
    // potions: keys 1-4
    const potKeys = [this.keys.ONE, this.keys.TWO, this.keys.THREE, this.keys.FOUR];
    POTIONS.forEach((p, i) => { if (Phaser.Input.Keyboard.JustDown(potKeys[i])) this.drink(p.id, now); });
    if (now < this.magnetUntil) {
      for (const r of this.ringObjs) if (r.active && Math.hypot(r.x - m.spr.x, r.y - m.spr.y) < 150) { r.destroy(); m.rings++; m.boostUntil = now + BOOST_MS; }
    }
    this.shieldAura.setPosition(m.spr.x, m.spr.y).setVisible(now < this.shieldUntil).setAlpha(0.6 + 0.4 * Math.sin(now / 80));
    this.magnetAura.setPosition(m.spr.x, m.spr.y).setVisible(now < this.magnetUntil);
    if (now < this.speedPotUntil) m.spr.setTint(0x88ccff); else m.spr.clearTint();
    const fx: string[] = [];
    if (now < this.speedPotUntil) fx.push(`SPEED ${((this.speedPotUntil - now) / 1000).toFixed(1)}s`);
    if (now < this.shieldUntil) fx.push(`WARD ${((this.shieldUntil - now) / 1000).toFixed(1)}s`);
    if (now < this.magnetUntil) fx.push(`MAGNET ${((this.magnetUntil - now) / 1000).toFixed(1)}s`);
    this.status.setText(fx.join('    '));
    const mult = (down ? DOWN_SLOW : now < m.hitUntil ? HIT_SLOW : now < m.boostUntil ? BOOST : 1) * (!down && now < this.speedPotUntil ? 1.4 : 1);
    const fwd = (BASE_SPEED + up.speed * SPEED_PER_LEVEL) * mult, turn = 220 + up.turn * 30;
    // steering: keys, or hold the mouse button to fly toward the pointer
    const ptr = this.input.activePointer, onBelt = ptr.y > 420 && ptr.x < 320;
    const mouse = ptr.isDown && !onBelt;
    const keyVy = ((k.S.isDown ? 1 : 0) - (k.W.isDown ? 1 : 0)) * turn, keyVx = ((k.D.isDown ? 1 : 0) - (k.A.isDown ? 1 : 0)) * 70;
    const mouseVy = mouse ? Phaser.Math.Clamp((ptr.y - m.spr.y) * 5, -turn, turn) : 0;
    const mouseVx = mouse ? Phaser.Math.Clamp((ptr.x - (m.spr.x - this.cameras.main.scrollX)) / 4, -70, 70) : 0;
    m.spr.setVelocity(fwd + (keyVx || mouseVx), keyVy || mouseVy);

    const hz = this.hazards();
    this.ais.forEach(a => this.updateAi(a, now, elapsed, hz));

    // broom trails: yours is whatever you equipped in the Boutique; rivals have their own
    const em = (r: Racer, c: string, e: string, rate: number) => {
      let t = this.emitters.get(r);
      if (!t) { t = new TrailEmitter(this, 8.5); this.emitters.set(r, t); }
      t.emit(r.spr.x - 38, r.spr.y + 26, c, e, now, rate);
    };
    em(m, get().trailColor, get().trailEffect, 28);
    this.ais.forEach(a => { const [c, e] = AI_TRAILS[a.name] ?? ['white', 'sparkle']; em(a, c, e, 70); });

    this.timer.setText(`${Math.max(0, left).toFixed(1)}`).setColor(left < 10 ? '#ff6b6b' : '#ffffff');
    this.bar.width = Math.max(1, 300 * Math.min(1, m.spr.x / this.trackLen));
    all.forEach(r => r.marker.setX(250 + 300 * Math.min(1, r.spr.x / this.trackLen)));
    const place = this.order().indexOf(m) + 1;
    this.posTxt.setText(`Position ${ORD[place - 1]} of ${all.length}`);
    this.updateRingText();

    if (m.spr.x >= this.trackLen) { m.finishT = elapsed; this.finish(); }
    else if (this.endAt && now >= this.endAt) this.finish();
    else if (left <= 0) this.finish();
  }

  private finish() {
    this.done = true; this.me.spr.setVelocity(0, 0); this.ais.forEach(a => a.spr.setVelocity(0, 0));
    const cfg = this.cfg, m = this.me, ord = this.order(), place = ord.indexOf(m) + 1, won = place === 1;
    const progress = Math.min(1, m.spr.x / this.trackLen), finished = m.finishT !== null;
    const base = Math.round(progress * 30) + m.rings * 3 - m.hits * 2;
    let koins = 0, xp = 15 + Math.round(progress * 30) + m.rings * 2, note = '';

    if (cfg.mode === 'race') {
      koins = base + PLACE_K[place - 1] + (finished ? 20 : 0); xp += PLACE_XP[place - 1] + (finished ? 15 : 0);
    } else if (cfg.mode === 'trial') {
      const s = get(), first = !s.trialsWon.includes(cfg.trialId!), r = cfg.reward!;
      koins = base;
      if (won) {
        koins += first ? r.koins : Math.round(r.koins * 0.4); xp += first ? r.xp : Math.round(r.xp * 0.4);
        note = first ? 'TRIAL CLEARED!' : 'Trial won (repeat reward)';
        if (first) { s.trialsWon.push(cfg.trialId!); save(); }
      } else note = 'Trial failed. Try again!';
    } else {
      koins = base + Math.round(PLACE_K[place - 1] / 2); xp += Math.round(PLACE_XP[place - 1] / 2);
      tournament.record(ord.map(r => r.name === 'YOU' ? 'You' : r.name));
    }
    const dm = DIFFICULTIES[get().difficulty].reward;
    koins = Math.round(Math.max(5, koins) * dm); xp = Math.round(xp * dm);

    let final: [string, number][] | null = null, champ = '';
    if (cfg.mode === 'tournament' && cfg.round === 3) {
      final = tournament.standings();
      const rank = final.findIndex(([n]) => n === 'You');
      const bonus = [[150, 100], [80, 50], [40, 25], [0, 0]][rank];
      koins += bonus[0]; xp += bonus[1];
      champ = rank === 0 ? `CHAMPION! +${bonus[0]} Koins +${bonus[1]} XP bonus` : `Final place: ${ORD[rank]}  (+${bonus[0]} Koins bonus)`;
      if (rank === 0) { get().tournamentsWon++; save(); }
    }
    koins = Math.max(3, Math.round(koins * KOIN_SCALE));
    const leveled = addReward(koins, xp);
    music.jingle(champ.startsWith('CHAMPION') ? 'champ' : won ? 'win' : place === 2 ? 'good' : 'lose');

    // results panel
    const lines: string[] = [won ? (cfg.mode === 'trial' ? 'YOU WIN!' : 'FIRST PLACE!') : `${ORD[place - 1].toUpperCase()} PLACE`, ''];
    ord.forEach((r, i) => {
      const res = r.finishT !== null ? `${r.finishT.toFixed(1)}s` : `${Math.round(100 * Math.min(1, r.spr.x / this.trackLen))}%`;
      lines.push(`${i + 1}. ${r.name.padEnd(12)} ${res}`);
    });
    lines.push('', `+${koins} Koins   +${xp} XP${leveled ? '   LEVEL UP!' : ''}`);
    if (note) lines.push(note);
    if (cfg.mode === 'tournament') {
      lines.push('', cfg.round === 3 ? 'FINAL STANDINGS' : `STANDINGS after round ${cfg.round}`);
      (final ?? tournament.standings()).forEach(([n, p], i) => lines.push(`${i + 1}. ${n.padEnd(12)} ${p} pts`));
      if (champ) lines.push('', champ);
    }
    const next = cfg.mode === 'tournament' && (cfg.round ?? 3) < 3;
    lines.push('', next ? `Press SPACE or click for round ${(cfg.round ?? 1) + 1}` : 'Press SPACE or click to return');

    const cx = this.cameras.main.scrollX + 400, h = 24 + lines.length * 19;
    this.add.rectangle(cx, 240, 520, h, 0x000000, 0.88).setDepth(200).setStrokeStyle(2, 0xffd35a);
    this.add.text(cx, 240, lines.join('\n'), { fontSize: '14px', color: '#ffffff', align: 'center', fontFamily: 'monospace', lineSpacing: 5 }).setOrigin(0.5).setDepth(201);
    let moved = false;
    const proceed = () => {
      if (moved) return; moved = true;
      if (next) { tournament.round = (cfg.round ?? 1) + 1; this.scene.start('Race', tournamentRound(tournament.round)); }
      else { this.scene.stop(); this.scene.wake('Hub'); }
    };
    this.input.keyboard!.once('keydown-SPACE', proceed);
    this.time.delayedCall(700, () => this.input.once('pointerdown', proceed));   // a short delay so the click that was steering does not skip the results
  }
}
