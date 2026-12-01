/**
 * Procedural chiptune music (Web Audio, no audio files). Every screen has its own track:
 *   title, hub (3 selectable tracks), modes, shop, boutique, mirror, race, race2.
 * A track is a list of bars (chord + lead notes) plus a style that decides the accompaniment.
 */
export type TrackId = 'title' | 'hub' | 'modes' | 'shop' | 'boutique' | 'mirror' | 'race' | 'race2';
type Note = [step: number, midi: number, len: number];
interface Bar { chord: number[]; lead: Note[] }
type Style = 'hub' | 'groove' | 'epic' | 'march' | 'bounce' | 'waltz' | 'mystic' | 'race';
interface Track { tempo: number; bars: Bar[]; style: Style; steps?: number }   // steps per bar (default 16, waltz uses 12)

const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
const B = (chord: number[], lead: Note[]): Bar => ({ chord, lead });

const TRACKS: Record<string, Track> = {
  // ---- main (courtyard) music: three options ----
  hub0: { tempo: 84, style: 'hub', bars: [                       // Moonlit Courtyard: eerie D harmonic minor
    B([50, 53, 57], [[0, 74, 4], [4, 77, 2], [6, 76, 2], [8, 74, 4], [12, 69, 4]]),
    B([46, 50, 53], [[0, 77, 4], [4, 74, 2], [6, 77, 2], [8, 74, 4], [12, 70, 4]]),
    B([43, 46, 50], [[0, 74, 4], [4, 70, 2], [6, 74, 2], [8, 79, 4], [12, 77, 4]]),
    B([45, 49, 52], [[0, 76, 4], [4, 73, 2], [6, 76, 2], [8, 81, 6]]),
    B([50, 53, 57], [[0, 81, 4], [4, 77, 2], [6, 81, 2], [8, 82, 4], [12, 81, 4]]),
    B([46, 50, 53], [[0, 82, 4], [4, 79, 2], [6, 77, 2], [8, 74, 4], [12, 77, 4]]),
    B([43, 46, 50], [[0, 79, 4], [4, 77, 2], [6, 74, 2], [8, 70, 4], [12, 74, 4]]),
    B([45, 49, 52], [[0, 73, 4], [4, 76, 4], [8, 77, 2], [10, 76, 2], [12, 73, 4]]),
  ] },
  hub1: { tempo: 104, style: 'groove', bars: [                    // Midnight Market: jazzy D dorian walk
    B([50, 53, 57], [[0, 74, 2], [3, 77, 2], [6, 81, 2], [8, 79, 2], [10, 77, 2], [12, 74, 4]]),
    B([43, 47, 50], [[0, 79, 2], [3, 83, 2], [6, 86, 2], [8, 83, 2], [10, 79, 2], [12, 76, 4]]),
    B([45, 48, 52], [[0, 81, 2], [3, 76, 2], [6, 81, 2], [8, 84, 2], [10, 81, 2], [12, 76, 4]]),
    B([43, 47, 50], [[0, 83, 2], [2, 81, 2], [4, 79, 2], [6, 76, 2], [8, 79, 8]]),
    B([50, 53, 57], [[0, 81, 2], [3, 79, 2], [6, 77, 2], [8, 74, 2], [10, 77, 2], [12, 81, 4]]),
    B([43, 47, 50], [[0, 79, 4], [4, 83, 2], [6, 79, 2], [8, 76, 4], [12, 79, 4]]),
    B([48, 52, 55], [[0, 84, 2], [3, 79, 2], [6, 76, 2], [8, 79, 2], [10, 84, 2], [12, 88, 4]]),
    B([50, 53, 57], [[0, 86, 4], [4, 81, 4], [8, 77, 4], [12, 74, 4]]),
  ] },
  // ---- screens ----
  title: { tempo: 92, style: 'epic', bars: [                      // cover screen: soaring E minor
    B([52, 55, 59], [[0, 76, 6], [6, 79, 2], [8, 83, 8]]),
    B([48, 52, 55], [[0, 84, 6], [6, 83, 2], [8, 79, 8]]),
    B([43, 47, 50], [[0, 79, 6], [6, 83, 2], [8, 86, 8]]),
    B([50, 54, 57], [[0, 81, 4], [4, 78, 4], [8, 74, 8]]),
    B([52, 55, 59], [[0, 79, 6], [6, 83, 2], [8, 88, 8]]),
    B([48, 52, 55], [[0, 88, 4], [4, 84, 2], [6, 83, 2], [8, 79, 8]]),
    B([43, 47, 50], [[0, 86, 6], [6, 83, 2], [8, 79, 4], [12, 83, 4]]),
    B([50, 54, 57], [[0, 81, 8], [8, 86, 8]]),
  ] },
  modes: { tempo: 100, style: 'march', bars: [                    // Race Gate: heroic C minor march
    B([48, 51, 55], [[0, 72, 3], [3, 72, 1], [4, 75, 4], [8, 79, 4], [12, 75, 4]]),
    B([44, 48, 51], [[0, 80, 4], [4, 77, 4], [8, 80, 4], [12, 84, 4]]),
    B([51, 55, 58], [[0, 79, 4], [4, 82, 4], [8, 79, 4], [12, 75, 4]]),
    B([46, 50, 53], [[0, 77, 4], [4, 74, 4], [8, 77, 4], [12, 82, 4]]),
    B([48, 51, 55], [[0, 84, 4], [4, 79, 4], [8, 75, 4], [12, 79, 4]]),
    B([44, 48, 51], [[0, 80, 8], [8, 84, 4], [12, 87, 4]]),
    B([46, 50, 53], [[0, 86, 4], [4, 82, 4], [8, 77, 4], [12, 74, 4]]),
    B([43, 47, 50], [[0, 79, 2], [2, 83, 2], [4, 86, 4], [8, 91, 8]]),
  ] },
  shop: { tempo: 118, style: 'bounce', bars: [                    // Broom Shop: bouncy C major oom-pah
    B([48, 52, 55], [[0, 84, 2], [2, 79, 2], [4, 76, 2], [6, 79, 2], [8, 84, 4], [12, 79, 4]]),
    B([45, 48, 52], [[0, 81, 2], [2, 76, 2], [4, 72, 2], [6, 76, 2], [8, 81, 4], [12, 84, 4]]),
    B([41, 45, 48], [[0, 77, 2], [2, 81, 2], [4, 84, 2], [6, 81, 2], [8, 77, 4], [12, 72, 4]]),
    B([43, 47, 50], [[0, 79, 2], [2, 83, 2], [4, 86, 2], [6, 83, 2], [8, 79, 8]]),
    B([48, 52, 55], [[0, 88, 2], [2, 84, 2], [4, 79, 2], [6, 84, 2], [8, 88, 4], [12, 84, 4]]),
    B([45, 48, 52], [[0, 84, 2], [2, 81, 2], [4, 76, 2], [6, 81, 2], [8, 84, 8]]),
    B([41, 45, 48], [[0, 81, 2], [2, 84, 2], [4, 89, 2], [6, 84, 2], [8, 81, 4], [12, 77, 4]]),
    B([43, 47, 50], [[0, 83, 2], [2, 86, 2], [4, 91, 2], [6, 86, 2], [8, 79, 8]]),
  ] },
  boutique: { tempo: 120, style: 'waltz', steps: 12, bars: [      // Boutique: graceful waltz in G
    B([43, 47, 50], [[0, 79, 4], [4, 83, 4], [8, 86, 4]]),
    B([40, 43, 47], [[0, 88, 6], [6, 86, 3], [9, 83, 3]]),
    B([48, 52, 55], [[0, 84, 4], [4, 79, 4], [8, 76, 4]]),
    B([50, 54, 57], [[0, 78, 6], [6, 81, 3], [9, 78, 3]]),
    B([43, 47, 50], [[0, 79, 4], [4, 86, 4], [8, 83, 4]]),
    B([40, 43, 47], [[0, 83, 6], [6, 79, 3], [9, 83, 3]]),
    B([45, 48, 52], [[0, 81, 4], [4, 84, 4], [8, 81, 4]]),
    B([50, 54, 57], [[0, 78, 6], [6, 74, 6]]),
  ] },
  mirror: { tempo: 84, style: 'mystic', bars: [                   // Mirror Room: slow shimmering Lydian
    B([50, 54, 57], [[0, 81, 10], [10, 86, 6]]),
    B([52, 56, 59], [[0, 83, 10], [10, 80, 6]]),
    B([47, 50, 54], [[0, 78, 8], [8, 74, 8]]),
    B([45, 49, 52], [[0, 76, 12], [12, 73, 4]]),
  ] },
  race: { tempo: 152, style: 'race', bars: [                      // standard race: driving A minor
    B([45, 48, 52], [[0, 76, 2], [2, 76, 2], [4, 81, 2], [6, 79, 2], [8, 76, 2], [10, 72, 2], [12, 76, 4]]),
    B([41, 45, 48], [[0, 77, 2], [2, 77, 2], [4, 81, 2], [6, 77, 2], [8, 72, 2], [10, 77, 2], [12, 81, 4]]),
    B([48, 52, 55], [[0, 79, 2], [2, 79, 2], [4, 84, 2], [6, 79, 2], [8, 76, 2], [10, 79, 2], [12, 84, 4]]),
    B([40, 44, 47], [[0, 80, 2], [2, 80, 2], [4, 83, 2], [6, 80, 2], [8, 76, 2], [10, 80, 2], [12, 83, 4]]),
    B([45, 48, 52], [[0, 81, 2], [2, 79, 2], [4, 76, 2], [6, 72, 2], [8, 76, 2], [10, 79, 2], [12, 81, 4]]),
    B([41, 45, 48], [[0, 81, 2], [2, 77, 2], [4, 72, 2], [6, 77, 2], [8, 81, 2], [10, 84, 2], [12, 81, 4]]),
    B([48, 52, 55], [[0, 84, 2], [2, 79, 2], [4, 76, 2], [6, 79, 2], [8, 84, 2], [10, 86, 2], [12, 84, 4]]),
    B([40, 44, 47], [[0, 83, 2], [2, 80, 2], [4, 76, 2], [6, 80, 2], [8, 83, 4], [12, 80, 4]]),
  ] },
  race2: { tempo: 164, style: 'race', bars: [                     // gauntlet and tournament races: faster E minor
    B([40, 43, 47], [[0, 88, 2], [2, 88, 2], [4, 83, 2], [6, 86, 2], [8, 88, 2], [10, 91, 2], [12, 88, 4]]),
    B([36, 40, 43], [[0, 84, 2], [2, 88, 2], [4, 91, 2], [6, 88, 2], [8, 84, 2], [10, 79, 2], [12, 84, 4]]),
    B([38, 42, 45], [[0, 86, 2], [2, 90, 2], [4, 93, 2], [6, 90, 2], [8, 86, 2], [10, 81, 2], [12, 86, 4]]),
    B([35, 39, 42], [[0, 83, 2], [2, 87, 2], [4, 90, 2], [6, 87, 2], [8, 83, 2], [10, 78, 2], [12, 83, 4]]),
    B([40, 43, 47], [[0, 91, 2], [2, 88, 2], [4, 83, 2], [6, 88, 2], [8, 91, 2], [10, 95, 2], [12, 91, 4]]),
    B([36, 40, 43], [[0, 91, 2], [2, 88, 2], [4, 84, 2], [6, 79, 2], [8, 84, 2], [10, 88, 2], [12, 91, 4]]),
    B([38, 42, 45], [[0, 93, 2], [2, 90, 2], [4, 86, 2], [6, 81, 2], [8, 86, 2], [10, 90, 2], [12, 93, 4]]),
    B([35, 39, 42], [[0, 90, 2], [2, 87, 2], [4, 83, 2], [6, 87, 2], [8, 90, 4], [12, 95, 4]]),
  ] },
};

export const HUB_NAMES = ['Moonlit Courtyard', 'Midnight Market'];   // the courtyard playlist
// lead voice per style: [wave, volume, attack]
const LEAD: Record<Style, [OscillatorType, number, number]> = {
  hub: ['square', 0.07, 0.01], groove: ['square', 0.06, 0.005], epic: ['square', 0.07, 0.01],
  march: ['square', 0.09, 0.01], bounce: ['square', 0.07, 0.005], waltz: ['triangle', 0.11, 0.02], mystic: ['sine', 0.08, 0.15], race: ['square', 0.09, 0.01],
};

class MusicPlayer {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private bus: GainNode | null = null;          // one bus per track, faded out on a switch so old notes do not bleed through
  private noiseBuf: AudioBuffer | null = null;
  private timer = 0;
  private current: string | null = null;
  private step = 0; private nextTime = 0;
  enabled = localStorage.getItem('kiroween-music') !== 'off';
  hubIndex = Math.floor(Math.random() * 2);   // the courtyard plays its three tracks in a loop, starting anywhere

  constructor() {
    const unlock = () => { void this.ctx?.resume(); };
    window.addEventListener('keydown', unlock); window.addEventListener('pointerdown', unlock);
  }

  private ensure() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = this.enabled ? 0.32 : 0; this.master.connect(this.ctx.destination);
    const len = this.ctx.sampleRate; this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return this.ctx;
  }

  /** Swap to a fresh bus; the previous one fades out and is disconnected. */
  private newBus() {
    const ctx = this.ctx!, old = this.bus;
    if (old) { old.gain.setTargetAtTime(0, ctx.currentTime, 0.12); window.setTimeout(() => old.disconnect(), 900); }
    this.bus = ctx.createGain(); this.bus.gain.value = 1; this.bus.connect(this.master!);
  }

  play(id: TrackId) {
    if (id === 'hub' && this.current?.startsWith('hub')) return;   // already in the courtyard playlist
    const key = id === 'hub' ? `hub${this.hubIndex}` : id;
    if (this.current === key) return;
    const ctx = this.ensure(); void ctx.resume();
    window.clearInterval(this.timer);
    this.newBus();
    this.current = key; this.step = 0; this.nextTime = ctx.currentTime + 0.08;
    this.timer = window.setInterval(() => this.tick(), 30);
  }

  /** Courtyard playlist: after two loops of a track, crossfade into the next one. */
  private advanceHub() {
    this.hubIndex = (this.hubIndex + 1) % 2;
    this.newBus();
    this.current = `hub${this.hubIndex}`; this.step = 0;
  }

  toggle(): boolean {
    this.enabled = !this.enabled; localStorage.setItem('kiroween-music', this.enabled ? 'on' : 'off');
    if (this.ctx && this.master) this.master.gain.setTargetAtTime(this.enabled ? 0.32 : 0, this.ctx.currentTime, 0.05);
    return this.enabled;
  }

  /** Stops the loop and plays a short fanfare: 'win' and 'champ' are bright, 'good' is warm, 'lose' is a sad descent. */
  jingle(kind: 'win' | 'good' | 'lose' | 'champ') {
    const ctx = this.ensure(); void ctx.resume();
    window.clearInterval(this.timer); this.current = null; this.newBus();
    const t0 = ctx.currentTime + 0.05;
    const fan: [number, number, number][] = [[72, 0, 0.1], [76, 0.11, 0.1], [79, 0.22, 0.1], [84, 0.33, 0.12], [79, 0.47, 0.08], [84, 0.57, 0.8]];
    const seqs: Record<string, [number, number, number][]> = {
      win: fan,
      champ: [...fan, [86, 1.0, 0.1], [88, 1.11, 0.1], [91, 1.22, 1.0]],
      good: [[72, 0, 0.12], [76, 0.13, 0.12], [79, 0.26, 0.55]],
      lose: [[67, 0, 0.2], [63, 0.22, 0.2], [60, 0.44, 0.2], [55, 0.66, 0.8]],
    };
    for (const [m, at, len] of seqs[kind]) {
      this.tone(hz(m), t0 + at, len, 'square', 0.1, 0.005);
      this.tone(hz(m - 12), t0 + at, len, 'triangle', 0.12, 0.005);
    }
    if (kind === 'win' || kind === 'champ') {
      const at = kind === 'win' ? 0.57 : 1.22;
      for (const m of kind === 'win' ? [72, 76, 79] : [79, 83, 86]) this.tone(hz(m), t0 + at, 1.0, 'triangle', 0.07, 0.01);
      for (let i = 0; i < 5; i++) this.tone(hz(96 + (i % 3) * 4), t0 + at + 0.1 + i * 0.09, 0.3, 'sine', 0.04, 0.005);
    }
  }

  private tick() {
    const ctx = this.ctx!, tr = TRACKS[this.current!], stepLen = 60 / tr.tempo / 4;
    const total = tr.bars.length * (tr.steps ?? 16);
    if (this.current!.startsWith('hub') && this.step >= total * 2) { this.advanceHub(); return; }
    while (this.nextTime < ctx.currentTime + 0.15) {
      if (this.current!.startsWith('hub') && this.step >= total * 2) break;
      this.schedule(tr, this.step % total, this.nextTime, stepLen);
      this.nextTime += stepLen; this.step++;
    }
  }

  private schedule(tr: Track, s: number, t: number, L: number) {
    const steps = tr.steps ?? 16, bar = tr.bars[Math.floor(s / steps)], st = s % steps, c = bar.chord;
    const [wave, vol, atk] = LEAD[tr.style];
    for (const [at, midi, len] of bar.lead) if (at === st) this.tone(hz(midi), t, len * L * 0.92, wave, vol, atk);
    const barLen = steps * L, pad = (type: OscillatorType, v: number, a: number, oct = 0) => c.forEach((m, i) => this.tone(hz(m + oct), t, barLen, type, v, a, i * 4 - 4));
    const rnd = Math.random;

    switch (tr.style) {
      case 'hub':
        if (st === 0) { pad('triangle', 0.05, 0.5); pad('sine', 0.025, 0.8, 12); }
        if (st % 2 === 0) this.tone(hz(c[(st / 2) % 3] + 24), t, L * 1.6, 'square', 0.02, 0.005);
        if (st === 0 || st === 8) this.tone(hz(c[0] - 12), t, L * 6, 'triangle', 0.12, 0.01);
        if (rnd() < 0.07) this.tone(hz(c[Math.floor(rnd() * 3)] + 36), t, 0.5, 'sine', 0.035, 0.005);
        if (st === 4 || st === 12) this.noise(t, 0.03, 0.02, 6000);
        break;
      case 'groove': {
        const walk = [c[0], c[1], c[0] + 7, c[2]];
        if (st % 4 === 0) this.tone(hz(walk[st / 4] - 12), t, L * 3.4, 'triangle', 0.14, 0.01);
        if (st === 6 || st === 14) c.forEach(m => this.tone(hz(m + 12), t, L * 1.3, 'square', 0.03, 0.003));
        if (st % 2 === 0) this.noise(t, 0.03, 0.025, 7000);
        if (st === 4 || st === 12) this.noise(t, 0.08, 0.05, 3000);
        if (st === 0) this.kick(t, 0.18);
        break;
      }
      case 'epic':
        if (st === 0) { pad('triangle', 0.06, 0.4); pad('sine', 0.03, 0.6, 12); }
        if (st % 2 === 0) this.tone(hz(c[(st / 2) % 3] + 24), t, L * 1.6, 'square', 0.022, 0.005);
        if (st === 0 || st === 8) { this.tone(hz(c[0] - 12), t, L * 6, 'triangle', 0.14, 0.01); this.kick(t, 0.24); }
        if (st === 12) this.noise(t, 0.1, 0.08, 2500);
        break;
      case 'march':
        if (st === 0 || st === 8) { this.tone(hz(c[0] - 12), t, L * 5, 'triangle', 0.15, 0.01); this.kick(t, 0.22); }
        if (st === 4 || st === 12) this.tone(hz(c[2] - 12), t, L * 3, 'triangle', 0.1, 0.01);
        if (st === 4 || st === 12 || st === 14) this.noise(t, 0.09, 0.1, 2500);
        if (st === 0) c.forEach(m => this.tone(hz(m + 12), t, L * 3, 'square', 0.04, 0.01));
        if (st % 4 === 2) this.noise(t, 0.03, 0.04, 8000);
        break;
      case 'bounce':
        if (st === 0 || st === 8) this.tone(hz(c[0] - 12), t, L * 3, 'triangle', 0.14, 0.005);
        if (st === 4 || st === 12) c.forEach(m => this.tone(hz(m + 12), t, L * 2.5, 'square', 0.035, 0.003));
        if (st % 4 === 2) this.noise(t, 0.03, 0.03, 7000);
        break;
      case 'waltz':
        if (st === 0) this.tone(hz(c[0] - 12), t, L * 5, 'triangle', 0.14, 0.01);
        if (st === 4 || st === 8) c.forEach(m => this.tone(hz(m + 12), t, L * 3, 'triangle', 0.045, 0.01));
        if (rnd() < 0.05) this.tone(hz(c[Math.floor(rnd() * 3)] + 36), t, 0.5, 'sine', 0.03, 0.005);
        break;
      case 'mystic':
        if (st === 0) {
          pad('sine', 0.06, 0.9);
          c.forEach((m, i) => this.tone(hz(m + 12), t, barLen, 'sine', 0.03, 1.0, i % 2 ? 9 : -9));
          this.tone(hz(c[0] - 24), t, barLen, 'sine', 0.12, 0.8);
        }
        if (rnd() < 0.14) this.tone(hz(c[Math.floor(rnd() * 3)] + 36 + (rnd() < 0.3 ? 12 : 0)), t, 1.4, 'sine', 0.04, 0.005);
        break;
      case 'race':
        if (st % 2 === 0) this.tone(hz(c[0] - 12 + (st % 4 === 2 ? 12 : 0)), t, L * 1.7, 'triangle', 0.14, 0.005);
        if (st % 4 === 0) this.kick(t, 0.28);
        if (st === 4 || st === 12) this.noise(t, 0.12, 0.12, 1800);
        if (st % 2 === 1) this.noise(t, 0.04, 0.05, 7000);
        if (st % 2 === 0 && st % 4 !== 0) this.tone(hz(c[(st / 2) % 3] + 24), t, L * 1.2, 'square', 0.025, 0.003);
        break;
    }
  }

  private out() { return this.bus ?? this.master!; }

  private tone(f: number, t: number, dur: number, type: OscillatorType, vol: number, attack: number, detune = 0) {
    const ctx = this.ctx!, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f; o.detune.value = detune;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, dur / 2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.out()); o.start(t); o.stop(t + dur + 0.02);
  }
  private noise(t: number, dur: number, vol: number, hp: number) {
    const ctx = this.ctx!, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = this.noiseBuf; f.type = 'highpass'; f.frequency.value = hp;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.out()); s.start(t); s.stop(t + dur + 0.02);
  }
  private kick(t: number, vol = 0.28) {
    const ctx = this.ctx!, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(g); g.connect(this.out()); o.start(t); o.stop(t + 0.18);
  }
}

export const music = new MusicPlayer();
