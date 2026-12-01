export interface Item { id: string; name: string; cost: number }
export interface Robe extends Item { main: number; trim: number }

export const HATS: Item[] = [
  { id: 'none', name: 'No Hat', cost: 0 },
  { id: 'wizard', name: 'Wizard Hat', cost: 40 },
  { id: 'witch', name: 'Witch Hat', cost: 60 },
  { id: 'pumpkin', name: 'Pumpkin Hat', cost: 80 },
  { id: 'crown', name: 'Golden Crown', cost: 150 },
];

export const ROBES: Robe[] = [
  { id: 'black', name: 'Shadow Black', cost: 0, main: 0x1c1c24, trim: 0x7a7a9a },
  { id: 'purple', name: 'Apprentice Purple', cost: 0, main: 0x4b2a8a, trim: 0xc9a9ff },
  { id: 'blue', name: 'Sky Blue', cost: 30, main: 0x2f62b8, trim: 0x9fd0ff },
  { id: 'green', name: 'Swamp Green', cost: 30, main: 0x2d7a4a, trim: 0xa8f0b8 },
  { id: 'crimson', name: 'Crimson', cost: 50, main: 0xa8283a, trim: 0xffb0a0 },
  { id: 'midnight', name: 'Midnight Gold', cost: 100, main: 0x181c40, trim: 0xf2c230 },
];
