import { Look } from './wizard';

export interface NpcDef {
  id: string; name: string; look: Look;
  home: { x: number; y: number };   // tile
  radius: number;                   // wander radius in tiles (0 = stands still)
  lines: string[];
}

// hairColor: 0 brown, 1 blond, 2 red, 3 violet, 4 green, 5 white
export const NPCS: NpcDef[] = [
  { id: 'orin', name: 'Headmaster Orin', look: { body: 'wizard', beard: true, hat: 'wizard', robe: 'midnight', hairStyle: 0, hairColor: 5 },
    home: { x: 20, y: 17 }, radius: 0,
    lines: ['Welcome to Kiroween Academy.', 'A fast broom is good. A steady hand is better.', 'The fountain has never run dry. Nobody knows why.'] },
  { id: 'vex', name: 'Madam Vex', look: { body: 'witch', hat: 'witch', robe: 'crimson', hairStyle: 1, hairColor: 3 },
    home: { x: 30, y: 9 }, radius: 3,
    lines: ['Rings give a burst of speed. Grab every one.', 'Ghosts swoop. Do not fly where they swoop.', 'Forty-five seconds. Not one more.'] },
  { id: 'pip', name: 'Pip', look: { body: 'wizard', hat: 'none', robe: 'blue', hairStyle: 2, hairColor: 2 },
    home: { x: 14, y: 12 }, radius: 4,
    lines: ['I almost finished the course once!', 'Upgrade your turning first. Trust me.', 'Is it true the dungeon has a mirror that talks?'] },
  { id: 'luna', name: 'Luna', look: { body: 'witch', hat: 'none', robe: 'green', hairStyle: 4, hairColor: 1 },
    home: { x: 33, y: 20 }, radius: 4,
    lines: ['The rune circles hum at night.', 'I saved up for a crown. Almost there.', 'Look at the banners. They change with the stars.'] },
  { id: 'grim', name: 'Grim the Gatekeeper', look: { body: 'wizard', beard: true, hat: 'none', robe: 'black', hairStyle: 0, hairColor: 0 },
    home: { x: 26, y: 7 }, radius: 0,
    lines: ['The gate opens for anyone with a broom.', 'Mind the boulders in the narrow gates.', 'No running in the courtyard. Flying is fine.'] },
  { id: 'willow', name: 'Willow', look: { body: 'witch', hat: 'pumpkin', robe: 'purple', hairStyle: 3, hairColor: 4 },
    home: { x: 12, y: 27 }, radius: 3,
    lines: ['Do you like my pumpkin hat? It is from the Boutique.', 'Do not drop crates on the stairs. Ask me how I know.', 'Something rattles behind that iron gate.'] },
  { id: 'rook', name: 'Rook', look: { body: 'wizard', hat: 'none', robe: 'green', hairStyle: 4, hairColor: 2 },
    home: { x: 35, y: 26 }, radius: 3,
    lines: ['I race for Koins and bragging rights.', 'Speed upgrades beat everything. Ignore Pip.', 'Torchlight makes the stones look different at night.'] },
  { id: 'mira', name: 'Sage Mira', look: { body: 'witch', hat: 'wizard', robe: 'midnight', hairStyle: 1, hairColor: 5 },
    home: { x: 40, y: 15 }, radius: 2,
    lines: ['I have seen forty winters in this courtyard.', 'Every cracked stone has a story.', 'Wear what suits you. The broom does not care.'] },
];
