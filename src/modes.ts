import { NPCS } from './npcs';
import { Look } from './wizard';

export interface AiDef { name: string; speed: number; skill: number; look: Look }   // speed px/s, skill 0..1 = how well it dodges and chases rings
export type Course = 'standard' | 'rings' | 'gauntlet' | 'sprint';
export interface RaceConfig {
  mode: 'race' | 'trial' | 'tournament'; title: string; seconds: number; course: Course;
  win: 'place';                      // the winner is whoever crosses the finish line first
  ais: AiDef[]; trialId?: string; round?: number; reward?: { koins: number; xp: number };
}

const rival = (name: string, speed: number, skill: number): AiDef => ({
  name, speed, skill, look: (NPCS.find(n => n.name === name) ?? NPCS[0]).look,
});

/** Mode 1: you against three rivals on the standard course. */
export const raceConfig = (): RaceConfig => ({
  mode: 'race', title: 'Race', seconds: 45, course: 'standard', win: 'place',
  ais: [rival('Pip', 245, 0.8), rival('Rook', 262, 0.9), rival('Luna', 280, 0.96)],
});

/** Mode 2: one rival, one special challenge. */
export interface Trial { id: string; title: string; desc: string; unlock: number; cfg: RaceConfig }
export const TRIALS: Trial[] = [
  { id: 'ringrush', title: 'Ring Rush', desc: 'A course packed with rings. Rings boost your speed. Reach the finish line before Pip.', unlock: 1,
    cfg: { mode: 'trial', trialId: 'ringrush', title: 'Trial: Ring Rush', seconds: 30, course: 'rings', win: 'place', ais: [rival('Pip', 255, 0.96)], reward: { koins: 50, xp: 40 } } },
  { id: 'sprint', title: 'Sprint Duel', desc: 'No obstacles. Beat Rook to the line in 25 seconds.', unlock: 3,
    cfg: { mode: 'trial', trialId: 'sprint', title: 'Trial: Sprint Duel', seconds: 25, course: 'sprint', win: 'place', ais: [rival('Rook', 280, 0.82)], reward: { koins: 70, xp: 50 } } },
  { id: 'gauntlet', title: 'Ghost Gauntlet', desc: 'Dodge ghosts and gates. Outfly Madam Vex in 40 seconds.', unlock: 5,
    cfg: { mode: 'trial', trialId: 'gauntlet', title: 'Trial: Ghost Gauntlet', seconds: 40, course: 'gauntlet', win: 'place', ais: [rival('Madam Vex', 285, 0.98)], reward: { koins: 100, xp: 80 } } },
];

/** Mode 3: three rounds against three rivals; points decide the champion. */
export const TOURNAMENT_MIN_LEVEL = 2;
export const POINTS = [5, 3, 2, 1];
export const tournamentRound = (round: number): RaceConfig => ({
  mode: 'tournament', title: `Tournament: Round ${round} of 3`, round, seconds: 45, course: round === 3 ? 'gauntlet' : 'standard', win: 'place',
  ais: [rival('Luna', 248 + (round - 1) * 18, Math.min(0.98, 0.8 + round * 0.05)), rival('Rook', 264 + (round - 1) * 18, Math.min(0.98, 0.86 + round * 0.04)), rival('Sage Mira', 280 + (round - 1) * 18, Math.min(0.99, 0.92 + round * 0.03))],
});

export const tournament = {
  round: 0, points: {} as Record<string, number>,
  start() { this.round = 1; this.points = { You: 0, Luna: 0, Rook: 0, 'Sage Mira': 0 }; },
  /** order = names, first place first. */
  record(order: string[]) { order.forEach((n, i) => { this.points[n] = (this.points[n] ?? 0) + POINTS[i]; }); },
  standings(): [string, number][] { return Object.entries(this.points).sort((a, b) => b[1] - a[1]); },
};

/** Difficulty scales every rival's speed and skill. Harder settings pay more. */
// speed/skill: rivals. dmg: damage you take. heartGap: spacing of healing hearts (bigger = rarer). regen: your HP regeneration. reward: Koins and XP.
export const DIFFICULTIES = [
  { name: 'Easy', speed: 0.9, skill: -0.15, dmg: 0.75, heartGap: 0.8, regen: 1, reward: 0.75 },
  { name: 'Medium', speed: 1, skill: 0, dmg: 1, heartGap: 1, regen: 1, reward: 1 },
  { name: 'Hard', speed: 1.08, skill: 0.05, dmg: 1.1, heartGap: 1.2, regen: 0.8, reward: 1.3 },
  { name: 'Hardcore', speed: 1.15, skill: 0.08, dmg: 1.3, heartGap: 1.6, regen: 0.5, reward: 1.6 },
  { name: 'Impossible', speed: 1.25, skill: 0.12, dmg: 1.6, heartGap: 2.5, regen: 0, reward: 2.5 },
];
export const withDifficulty = (cfg: RaceConfig, level: number): RaceConfig => {
  const d = DIFFICULTIES[Math.max(0, Math.min(DIFFICULTIES.length - 1, level))];
  return { ...cfg, ais: cfg.ais.map(a => ({ ...a, speed: Math.round(a.speed * d.speed), skill: Math.max(0.2, Math.min(0.99, a.skill + d.skill)) })) };
};

/** Every Koin payout from a race, trial or tournament is multiplied by this (XP is not). */
export const KOIN_SCALE = 0.5;
