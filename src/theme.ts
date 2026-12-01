/** The one art style: Spooky Night. Colors for tiles, characters, lights and the day/night tint. */
export interface Theme {
  id: 'spooky'; name: string;
  ink: number | null;          // outline around characters (null = none)
  treeEdge: number; mortar: number;
  grass: number[]; grassNoise: number; tufts: number; flowers: number[];
  path: number[]; pebbles: boolean; water: number[];
  leaf: number[]; leafDots: number; trunk: number[];
  wall: number[]; roof: number[]; trim: number; glass: number; door: number[]; wood: number[];
  stone: number[]; cliff: number[];
  lamp: number; eye: number; glow: number;
  tint: { day: number; dusk: number; night: number };   // multiply colors by time of day
  sky: { day: number; night: number };                  // race sky
}

const SPOOKY: Theme = {
  id: 'spooky', name: 'Spooky Night', ink: null, treeEdge: 0x0e2628, mortar: 0x1a1628,
  grass: [0x2a3a5a, 0x243350, 0x33466a, 0x1e2a46, 0x3a4f78], grassNoise: 20, tufts: 2, flowers: [0xc8a0ff, 0xff8ac8, 0x8affea],
  path: [0x5a4a6e, 0x4a3c5e, 0x6e5c84, 0x3e3250], pebbles: true, water: [0x2a4a9a, 0x1a2e6a, 0x7ab0ff],
  leaf: [0x1e4a4e, 0x2a6a64, 0x143638, 0x3a8a7a], leafDots: 0.18, trunk: [0x2a1e2e, 0x1a1220],
  wall: [0x4a4466, 0x3c3858, 0x5e5882], roof: [0x5a2a6e, 0x3e1c52, 0x7a3e92], trim: 0x2a2038, glass: 0x6a78c0,
  door: [0x2a1a2e, 0x4a2a3a], wood: [0x3a2a3a, 0x5a4258],
  stone: [0x2e2840, 0x4a4466, 0x433d5e, 0x6a6490], cliff: [0x3a3454, 0x28243c, 0x56507a],
  lamp: 0xffd070, eye: 0x7af0ff, glow: 0xffa040,
  tint: { day: 0xdcd4ff, dusk: 0xc080b0, night: 0x4048a0 }, sky: { day: 0x5a4a9a, night: 0x0a0820 },
};

export const getTheme = (): Theme => SPOOKY;
