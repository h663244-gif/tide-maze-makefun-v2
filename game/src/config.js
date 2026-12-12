// Tide Maze configuration: five levels, palette, and tide tuning.
// One job: every number the rest of the game reads, in one place.
export const GAME_NAME = 'TIDE MAZE';
export const GAME_TAGLINE = 'The maze floods. Beat the tide to the coral gate.';

export const LEVELS = [
  { name: 'Shallows', cols: 9, rows: 7, seed: 1201, tideCycle: 26, pearls: 4, whirlpools: 0, currents: 2, lowShare: 0.22 },
  { name: 'Reef Pass', cols: 11, rows: 9, seed: 1202, tideCycle: 24, pearls: 5, whirlpools: 1, currents: 3, lowShare: 0.26 },
  { name: 'Sunken Garden', cols: 13, rows: 9, seed: 1203, tideCycle: 22, pearls: 6, whirlpools: 1, currents: 4, lowShare: 0.30 },
  { name: 'Deep Channel', cols: 15, rows: 11, seed: 1204, tideCycle: 20, pearls: 7, whirlpools: 2, currents: 5, lowShare: 0.32 },
  { name: 'Abyss Gate', cols: 17, rows: 11, seed: 1205, tideCycle: 18, pearls: 8, whirlpools: 2, currents: 6, lowShare: 0.34 },
];

export const PALETTE = {
  page: '#04141f',
  panel: '#0a2436',
  panelEdge: '#1d4a63',
  wall: '#132c4a',
  wallTop: '#2b6f8e',
  sand: '#c9b078',
  sandDark: '#a8935e',
  water: '#1b7f9e',
  waterDeep: '#0e5a7d',
  coral: '#ff7a59',
  coralGlow: '#ffb199',
  pearl: '#f4f0ff',
  player: '#3fe0d0',
  playerDark: '#0f7d74',
  whirlpool: '#7aa8ff',
  current: '#8ef0e2',
  text: '#eaf6f8',
  muted: '#9fc3cf',
  danger: '#ffd166',
};

export const TIDE_TUNING = {
  deepAirCost: 8,
  dryAirRegen: 4,
  maxAir: 100,
  whirlpoolPenaltySeconds: 4,
  whirlpoolAirCost: 5,
  hintPenaltySeconds: 5,
  pearlBonusSeconds: -2,
};

export const CANVAS = { width: 872, height: 520 };
export const CHART = { width: 296, height: 172 };
