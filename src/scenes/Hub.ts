import Phaser from 'phaser';
import { makeWizardTexture } from '../wizard';
import { buildHubMap, Door, makeTileset, MAP_H, MAP_W, T, TILE } from '../tiles';
import { getTheme } from '../theme';
import { NPCS, NpcDef } from '../npcs';
import { music } from '../music';
import { save } from '../save';
import { clockText, dayT, skipTime, tintAt } from '../clock';
import { hud, label } from './ui';

const FRAME: Record<string, number[]> = {   // [base tile, optional tile stacked above it]
  pillar: [T.PILLAR_BASE, T.PILLAR_TOP], brazier: [T.BRAZIER], barrel: [T.BARREL], crate: [T.CRATE], cobweb: [T.COBWEB],
};
const SOLID_PROPS = new Set(['pillar', 'brazier', 'barrel', 'crate']);

function makeGlowTexture(scene: Phaser.Scene) {
  if (scene.textures.exists('glow')) return;
  const S = 48, t = scene.textures.createCanvas('glow', S, S)!, ctx = t.getContext();
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const d = Math.hypot(x - S / 2 + 0.5, y - S / 2 + 0.5) / (S / 2);
    const a = d < 0.35 ? 0.9 : d < 0.65 ? ((x + y) % 2 ? 0.45 : 0.7) : d < 1 ? ((x + y) % 2 ? 0 : 0.35) : 0;
    if (a > 0) { ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.fillRect(x, y, 1, 1); }
  }
  t.refresh();
}

interface Npc {
  def: NpcDef; sprite: Phaser.Physics.Arcade.Sprite; bubble: Phaser.GameObjects.Text;
  nextMove: number; talkUntil: number; line: number;
}

/** Where a mouse click sent the player: a spot on the floor, a door to enter, or an NPC to talk to. */
interface Goal { x: number; y: number; door?: Door; npc?: Npc; px: number; py: number; checkAt: number }

export class Hub extends Phaser.Scene {
  private npcs: Npc[] = [];
  private hint!: Phaser.GameObjects.Text;
  private nearNpc: Npc | null = null;
  private goal: Goal | null = null;
  private cam!: Phaser.Cameras.Scene2D.Camera;
  private uiCam!: Phaser.Cameras.Scene2D.Camera;
  private p!: Phaser.Physics.Arcade.Sprite;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private doors: Door[] = [];
  private near: Door | null = null;
  private prompt!: Phaser.GameObjects.Text;
  private clockTxt!: Phaser.GameObjects.Text;
  private overlay!: Phaser.GameObjects.Rectangle;
  private glows: { img: Phaser.GameObjects.Image; kind: string; k: number }[] = [];
  private updateHud!: () => void;
  constructor() { super('Hub'); }

  create() {
    const th = getTheme();
    makeWizardTexture(this); makeTileset(this); makeGlowTexture(this);
    const { ground, walls, props, lights, doors } = buildHubMap();
    this.doors = doors; this.glows = []; this.npcs = [];

    const map = this.make.tilemap({ tileWidth: TILE, tileHeight: TILE, width: MAP_W, height: MAP_H });
    const tiles = map.addTilesetImage('tiles', 'tiles', TILE, TILE, 0, 0)!;
    const groundL = map.createBlankLayer('ground', tiles, 0, 0, MAP_W, MAP_H)!.setDepth(-2);
    const wallsL = map.createBlankLayer('walls', tiles, 0, 0, MAP_W, MAP_H)!.setDepth(-1);
    for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
      groundL.putTileAt(ground[y][x], x, y);
      if (walls[y][x] >= 0) wallsL.putTileAt(walls[y][x], x, y);
    }
    wallsL.setCollisionByExclusion([-1]);
    const world: Phaser.GameObjects.GameObject[] = [groundL, wallsL];

    // y-sorted props: depth = the pixel row of their feet, so the player walks in front of or behind them
    const solid = this.physics.add.staticGroup();
    for (const pr of props) {
      const f = FRAME[pr.kind], depth = pr.kind === 'cobweb' ? 3000 : (pr.y + 1) * TILE;
      const base = this.add.image(pr.x * TILE, pr.y * TILE, 'tiles', `t${f[0]}`).setOrigin(0, 0).setDepth(depth);
      world.push(base);
      if (f[1] !== undefined) world.push(this.add.image(pr.x * TILE, (pr.y - 1) * TILE, 'tiles', `t${f[1]}`).setOrigin(0, 0).setDepth(depth));
      if (SOLID_PROPS.has(pr.kind)) solid.add(base);
    }

    for (const d of doors) world.push(this.add.text(d.x * TILE + 8, d.ly, d.name, { fontSize: '10px', color: '#fff', backgroundColor: '#00000099' }).setOrigin(0.5).setDepth(4000));

    this.p = this.physics.add.sprite(23.5 * TILE + 8, 21 * TILE, 'wiz');
    this.p.body!.setSize(12, 8).setOffset(6, 22);
    this.physics.add.collider(this.p, wallsL);
    this.physics.add.collider(this.p, solid);
    world.push(this.p);

    // NPCs: each gets its own look; they wander near their home tile, and block the player like walls
    const npcGroup = this.physics.add.group();
    NPCS.forEach((def, i) => {
      const key = `npc${i}`;
      makeWizardTexture(this, def.look, key);
      const sprite = this.physics.add.sprite(def.home.x * TILE + 8, def.home.y * TILE + 8, key);
      sprite.body!.setSize(12, 8).setOffset(6, 22); sprite.setImmovable(true);
      npcGroup.add(sprite); sprite.setImmovable(true);
      const bubble = this.add.text(0, 0, '', { fontSize: '9px', color: '#1a1020', backgroundColor: '#fff6d8', padding: { x: 4, y: 3 }, wordWrap: { width: 140 }, align: 'center' })
        .setOrigin(0.5, 1).setDepth(4001).setVisible(false);
      world.push(sprite, bubble);
      this.npcs.push({ def, sprite, bubble, nextMove: 0, talkUntil: 0, line: 0 });
    });
    this.physics.add.collider(npcGroup, wallsL);
    this.physics.add.collider(npcGroup, solid);
    this.physics.add.collider(npcGroup, npcGroup);
    this.physics.add.collider(this.p, npcGroup);
    this.physics.world.setBounds(0, 0, MAP_W * TILE, MAP_H * TILE);
    this.p.setCollideWorldBounds(true);

    // torch / brazier / arrow-slit glows, brighter at night
    lights.forEach((l, i) => {
      const big = l.kind === 'brazier', slit = l.kind === 'slit', rune = l.kind === 'rune';
      const img = this.add.image(l.x * TILE + (rune ? 16 : 8), l.y * TILE + (rune ? 16 : big ? 4 : 8), 'glow').setScale(rune ? 1.9 : big ? 2.1 : slit ? 0.8 : 1.5)
        .setTint(rune ? 0xa070ff : slit ? 0x9ab8ff : th.glow).setBlendMode(Phaser.BlendModes.ADD).setDepth(5001).setAlpha(0);
      this.glows.push({ img, kind: l.kind, k: i }); world.push(img);
    });

    // embers drifting up from braziers and torches
    for (const l of lights.filter(l => l.kind === 'torch' || l.kind === 'brazier')) {
      for (let n = 0; n < 2; n++) {
        const e = this.add.rectangle(l.x * TILE + 8 + Phaser.Math.Between(-4, 4), l.y * TILE + 6, 1, 1, 0xffa040).setBlendMode(Phaser.BlendModes.ADD).setDepth(5002);
        this.tweens.add({ targets: e, y: e.y - Phaser.Math.Between(18, 34), x: e.x + Phaser.Math.Between(-8, 8), alpha: { from: 1, to: 0 }, duration: Phaser.Math.Between(900, 1800), repeat: -1, delay: Phaser.Math.Between(0, 1500) });
        world.push(e);
      }
    }

    // time-of-day tint over the world
    this.overlay = this.add.rectangle(400, 240, 4000, 4000, 0xffffff).setScrollFactor(0).setBlendMode(Phaser.BlendModes.MULTIPLY).setDepth(5000);
    world.push(this.overlay);

    // shimmering fountain water
    let flip = false;
    this.time.addEvent({ delay: 600, loop: true, callback: () => { flip = !flip; map.replaceByIndex(flip ? T.WATER : T.WATER2, flip ? T.WATER2 : T.WATER, 0, 0, MAP_W, MAP_H, wallsL); } });

    const cam = this.cameras.main;
    cam.setZoom(2).setBounds(0, 0, MAP_W * TILE, MAP_H * TILE).startFollow(this.p, true, 0.15, 0.15).setRoundPixels(true);

    this.keys = this.input.keyboard!.addKeys('W,A,S,D,E,N,M,ESC') as Record<string, Phaser.Input.Keyboard.Key>;

    // UI sits on an un-zoomed camera
    this.prompt = label(this, 400, 455, '', 14, '#ffe08a');
    const title = label(this, 400, 36, 'Kiroween Academy', 20, '#ffb347');
    this.clockTxt = this.add.text(792, 28, '', { fontSize: '14px', color: '#fff', align: 'right' }).setOrigin(1, 0);
    const hint = this.add.text(8, 462, '', { fontSize: '11px', color: '#c9a9ff' });
    this.hint = hint; this.refreshHint();
    const h = hud(this);
    this.updateHud = h;
    const ui = [this.prompt, title, this.clockTxt, hint, ...h.objs];
    const uiCam = this.cameras.add(0, 0, 800, 480);
    this.uiCam = uiCam;
    uiCam.ignore(world);
    cam.ignore(ui);

    // mouse: click the floor to walk, an NPC to talk, a door to enter
    this.cam = cam; this.goal = null;
    const pick = (p: Phaser.Input.Pointer) => {
      const w = cam.getWorldPoint(p.x, p.y);
      const npc = this.npcs.find(n => Phaser.Math.Distance.Between(w.x, w.y, n.sprite.x, n.sprite.y) < 22);
      const door = npc ? undefined : this.doors.find(d => Math.abs(w.x - (d.x * TILE + 8)) < 28 && Math.abs(w.y - (d.y * TILE + 8)) < 26);
      return { w, npc, door };
    };
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => { const o = pick(p); this.input.setDefaultCursor(o.npc || o.door ? 'pointer' : 'default'); });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      const feet = this.p.body!.center, { w, npc, door } = pick(p);
      const goal: Goal = { x: w.x, y: w.y, px: feet.x, py: feet.y, checkAt: this.time.now };
      if (npc) { goal.npc = npc; goal.x = npc.sprite.x; goal.y = npc.sprite.y; }
      else if (door) { goal.door = door; goal.x = door.x * TILE + 8; goal.y = (door.scene === 'Mirror' ? door.y - 1 : door.y + 1) * TILE + 8; }
      this.goal = goal;
      const ring = this.add.circle(goal.x, goal.y, 5).setStrokeStyle(2, 0xffd35a).setDepth(5003);   // click marker
      this.uiCam.ignore(ring);
      this.tweens.add({ targets: ring, scale: 3, alpha: 0, duration: 450, onComplete: () => ring.destroy() });
    });
    this.events.once('shutdown', () => this.input.setDefaultCursor('default'));
    this.events.off('sleep'); this.events.on('sleep', () => this.input.setDefaultCursor('default'));

    music.play('hub');
    this.events.off('wake');
    this.events.on('wake', () => {
      // keys pressed in a shop were released while this scene slept, so Phaser still thinks they are held (a stuck W cancels S)
      this.input.keyboard!.resetKeys();
      this.goal = null; this.p.setVelocity(0, 0);
      makeWizardTexture(this); this.updateHud(); music.play('hub');
    });
  }

  update(time: number) {
    const k = this.keys;
    const typing = k.D.isDown || k.A.isDown || k.S.isDown || k.W.isDown;
    if (typing) this.goal = null;   // the keyboard always wins over a click
    this.p.setVelocity((k.D.isDown ? 1 : 0) - (k.A.isDown ? 1 : 0), (k.S.isDown ? 1 : 0) - (k.W.isDown ? 1 : 0));
    this.p.body!.velocity.normalize().scale(110);
    if (!typing && this.goal) this.followGoal(time);
    this.p.setDepth(this.p.body!.bottom);   // y-sort against props

    if (Phaser.Input.Keyboard.JustDown(k.ESC)) { save(); this.scene.start('Title'); return; }   // progress is saved after every change; go back to pick another slot
    if (Phaser.Input.Keyboard.JustDown(k.N)) skipTime();
    if (Phaser.Input.Keyboard.JustDown(k.M)) { music.toggle(); this.refreshHint(); }

    const t = dayT(), { color, night } = tintAt(t, getTheme());
    this.overlay.setFillStyle(color, 1);
    for (const g of this.glows) {
      const base = g.kind === 'slit' ? 0.2 + night * 0.7 : g.kind === 'rune' ? 0.2 + night * 0.6 : 0.55 + night * 0.45;    // torches burn all day, runes and slits glow at night
      g.img.setAlpha(base * (0.85 + 0.15 * Math.sin(time / 120 + g.k * 2.3)));
    }
    this.clockTxt.setText(`${clockText(t)}  ${night > 0.6 ? 'Night' : night > 0.2 ? 'Dusk' : 'Day'}`);

    const feet = this.p.body!.center;
    this.updateNpcs(time, feet);
    const door = this.doors.map(d => ({ d, dist: Phaser.Math.Distance.Between(feet.x, feet.y, d.x * TILE + 8, d.y * TILE + 8) })).filter(o => o.dist < 30).sort((a, b) => a.dist - b.dist)[0];
    const npcDist = this.nearNpc ? Phaser.Math.Distance.Between(feet.x, feet.y, this.nearNpc.sprite.body!.center.x, this.nearNpc.sprite.body!.center.y) : Infinity;
    const talk = this.nearNpc !== null && (!door || npcDist <= door.dist);
    this.near = talk ? null : door?.d ?? null;
    this.prompt.setText(talk ? `Press E: talk to ${this.nearNpc!.def.name}` : this.near ? `Press E: enter ${this.near.name}` : '');
    if (Phaser.Input.Keyboard.JustDown(k.E)) {
      if (talk) this.talkTo(this.nearNpc!, time);
      else if (this.near) this.enter(this.near);
    }
  }

  private enter(d: Door) { this.goal = null; this.p.setVelocity(0, 0); this.input.keyboard!.resetKeys(); this.scene.sleep(); this.scene.launch(d.scene); }

  /** Walk toward the clicked spot; talk or enter when we arrive; give up if a wall blocks the way. */
  private followGoal(time: number) {
    const g = this.goal!, feet = this.p.body!.center;
    if (g.npc) { g.x = g.npc.sprite.x; g.y = g.npc.sprite.body!.center.y; }
    if (g.door && Phaser.Math.Distance.Between(feet.x, feet.y, g.door.x * TILE + 8, g.door.y * TILE + 8) < 30) { this.enter(g.door); return; }
    const dist = Phaser.Math.Distance.Between(feet.x, feet.y, g.x, g.y);
    if (g.npc && dist < 26) { this.p.setVelocity(0, 0); this.talkTo(g.npc, time); this.goal = null; return; }
    if (!g.npc && !g.door && dist < 5) { this.p.setVelocity(0, 0); this.goal = null; return; }
    if (time - g.checkAt > 350) {   // not getting anywhere: blocked by a wall or prop
      if (Phaser.Math.Distance.Between(feet.x, feet.y, g.px, g.py) < 3) { this.p.setVelocity(0, 0); this.goal = null; return; }
      g.px = feet.x; g.py = feet.y; g.checkAt = time;
    }
    const a = Math.atan2(g.y - feet.y, g.x - feet.x);
    this.p.setVelocity(Math.cos(a) * 110, Math.sin(a) * 110);
  }

  private refreshHint() {
    this.hint.setText(`Skip 3 hours [N]    Music: ${music.enabled ? 'on' : 'off'} [M]    Title [Esc]    Click to walk, talk or enter`);
  }

  private talkTo(n: Npc, time: number) {
    n.bubble.setText(`${n.def.name}: ${n.def.lines[n.line++ % n.def.lines.length]}`).setVisible(true);
    n.talkUntil = time + 3500; n.sprite.setVelocity(0, 0);
  }

  private updateNpcs(time: number, feet: Phaser.Math.Vector2) {
    this.nearNpc = null; let best = 28;
    for (const n of this.npcs) {
      const s = n.sprite, c = s.body!.center;
      s.setDepth(s.body!.bottom);
      const talking = time < n.talkUntil;
      if (n.bubble.visible) { n.bubble.setPosition(s.x, s.y - 22); if (!talking) n.bubble.setVisible(false); }
      const d = Phaser.Math.Distance.Between(feet.x, feet.y, c.x, c.y);
      if (d < best) { best = d; this.nearNpc = n; }
      if (talking || n.def.radius === 0) { s.setVelocity(0, 0); continue; }
      if (time >= n.nextMove) {
        n.nextMove = time + Phaser.Math.Between(700, 2200);
        const hx = n.def.home.x * TILE + 8, hy = n.def.home.y * TILE + 8, far = Phaser.Math.Distance.Between(s.x, s.y, hx, hy) > n.def.radius * TILE;
        if (far) { const a = Math.atan2(hy - s.y, hx - s.x); s.setVelocity(Math.cos(a) * 30, Math.sin(a) * 30); }
        else if (Math.random() < 0.4) s.setVelocity(0, 0);
        else { const a = Math.floor(Math.random() * 8) * (Math.PI / 4); s.setVelocity(Math.cos(a) * 30, Math.sin(a) * 30); }
      }
    }
  }
}
