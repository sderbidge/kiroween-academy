export interface SaveData {
  name: string; skin: number;
  koins: number; xp: number; level: number;
  hairStyle: number; hairColor: number;
  body: 'wizard' | 'witch'; beard: boolean;
  trialsWon: string[]; tournamentsWon: number; difficulty: number; potions: Record<string, number>;
  hat: string; robe: string; owned: string[]; trailColor: string; trailEffect: string;
  upgrades: { speed: number; turn: number };
}
const fresh = (): SaveData => ({
  name: 'Wizard', skin: 0,
  koins: 0, xp: 0, level: 1, hairStyle: 0, hairColor: 0,
  body: 'wizard', beard: false,
  trialsWon: [], tournamentsWon: 0, difficulty: 1, potions: {},
  hat: 'none', robe: 'black', owned: ['hat:none', 'robe:black', 'robe:purple', 'tcolor:white', 'teffect:sparkle'],
  trailColor: 'white', trailEffect: 'sparkle',
  upgrades: { speed: 0, turn: 0 },
});
export const HAIR_COLORS = [0x3b2a1a, 0xe8c547, 0xd94f4f, 0x6a4bd6, 0x2fbf9b, 0xf2f2f2];
export const HAIR_STYLES = ['Short', 'Long', 'Spiky', 'Ponytail', 'Bun'];
export const SKIN_TONES: [number, number][] = [[0xf1c9a5, 0xe2b38f], [0xffe0c8, 0xefc8aa], [0xd9a066, 0xc08850], [0xa86a3c, 0x8e5530], [0x6a3e24, 0x54301c], [0xa8d890, 0x8cc078]];
export const SKIN_NAMES = ['Fair', 'Light', 'Tan', 'Brown', 'Deep', 'Swamp'];
export const xpForLevel = (lvl: number) => 100 + (lvl - 1) * 60;

// ---- three save slots, each its own localStorage entry ----
export const SLOTS = 3;
const LEGACY_KEY = 'kiroween-academy-save-v1';
const slotKey = (i: number) => `kiroween-academy-slot-${i}`;

/** Fill in anything an older save is missing. */
function normalize(raw: unknown): SaveData {
  const d: SaveData = { ...fresh(), ...(raw as object) };
  if (!d.owned.includes('robe:black')) { d.owned.push('robe:black'); if (d.robe === 'purple') d.robe = 'black'; }
  for (const k of ['tcolor:white', 'teffect:sparkle']) if (!d.owned.includes(k)) d.owned.push(k);
  return d;
}
function readSlot(i: number): SaveData | null {
  const s = localStorage.getItem(slotKey(i));
  if (!s) return null;
  try { return normalize(JSON.parse(s)); } catch { return null; }
}
(function migrateLegacySave() {   // the old single save becomes slot 1
  try {
    const old = localStorage.getItem(LEGACY_KEY);
    if (old && !readSlot(1)) { const d = normalize(JSON.parse(old)); localStorage.setItem(slotKey(1), JSON.stringify(d)); }
    if (old) localStorage.removeItem(LEGACY_KEY);
  } catch { /* ignore a corrupt legacy save */ }
})();

let data: SaveData = fresh();   // nothing is loaded until the player picks a slot
let currentSlot = 0;
export const get = () => data;
export const save = () => { if (currentSlot) localStorage.setItem(slotKey(currentSlot), JSON.stringify(data)); };
export const slotSummary = (i: number) => readSlot(i);
export function loadSlot(i: number): boolean { const d = readSlot(i); if (!d) return false; data = d; currentSlot = i; return true; }
export function newGame(i: number, look: Partial<SaveData>) { data = { ...fresh(), ...look }; currentSlot = i; save(); }
export function deleteSlot(i: number) { localStorage.removeItem(slotKey(i)); if (currentSlot === i) currentSlot = 0; }

export function addReward(koins: number, xp: number): boolean {
  data.koins += koins; data.xp += xp;
  let leveled = false;
  while (data.xp >= xpForLevel(data.level)) { data.xp -= xpForLevel(data.level); data.level++; leveled = true; }
  save(); return leveled;
}
export const upgradeCost = (lvl: number) => 30 + lvl * 25;
export function buyUpgrade(k: 'speed' | 'turn'): boolean {
  const lvl = data.upgrades[k];
  if (lvl >= 5 || data.koins < upgradeCost(lvl)) return false;
  data.koins -= upgradeCost(lvl); data.upgrades[k]++; save(); return true;
}
export const owns = (key: string) => data.owned.includes(key);
export type Slot = 'hat' | 'robe' | 'tcolor' | 'teffect';
const FIELD = { hat: 'hat', robe: 'robe', tcolor: 'trailColor', teffect: 'trailEffect' } as const;
export const equippedId = (slot: Slot) => data[FIELD[slot]];
/** Buy (if not owned) and equip. 'locked' = player level too low, 'poor' = not enough Koins. */
export function buyAndEquip(slot: Slot, id: string, cost: number, minLevel = 1): 'ok' | 'poor' | 'locked' {
  const key = `${slot}:${id}`;
  if (!owns(key)) {
    if (data.level < minLevel) return 'locked';
    if (data.koins < cost) return 'poor';
    data.koins -= cost; data.owned.push(key);
  }
  data[FIELD[slot]] = id; save(); return 'ok';
}

export const MAX_POTIONS = 5;
export const potionCount = (id: string) => data.potions[id] ?? 0;
/** Buy one potion. Returns 'ok', 'poor' or 'full'. */
export function buyPotion(id: string, cost: number): 'ok' | 'poor' | 'full' {
  if (potionCount(id) >= MAX_POTIONS) return 'full';
  if (data.koins < cost) return 'poor';
  data.koins -= cost; data.potions[id] = potionCount(id) + 1; save(); return 'ok';
}
/** Drink one potion from the inventory. Returns false if there is none. */
export function usePotion(id: string): boolean {
  if (potionCount(id) <= 0) return false;
  data.potions[id]--; save(); return true;
}
