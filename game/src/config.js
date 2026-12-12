// The Batik Labyrinth — shared tuning: canvas size, the three cloths (levels),
// the indigo-and-gold palette, and the scoring penalties a wrong turn costs.
export const VIEW = { width: 1280, height: 720 };
export const MAZE_BOX = { x: 28, y: 92, width: 772, height: 596 };
export const MAP_BOX = { x: 824, y: 92, width: 428, height: 596 };

export const LEVELS = [
  { name: 'Cloth I — Kawung Dawn', cols: 21, rows: 15, guards: 1, guardSpeed: 1.55, loops: 7 },
  { name: 'Cloth II — Parang Current', cols: 27, rows: 19, guards: 2, guardSpeed: 1.8, loops: 11 },
  { name: 'Cloth III — Mega Mendung', cols: 33, rows: 23, guards: 3, guardSpeed: 2.05, loops: 16 },
];

export const PLAYER_SPEED = 5.4; // cells per second
export const CANTING_NEEDED = 3;
export const GUARD_PENALTY_SECONDS = 5;
export const HINT_PENALTY_SECONDS = 10;
export const HINT_SECONDS = 4;

export const PALETTE = {
  night: '#141a3d',
  nightDeep: '#0b0f2a',
  indigo: '#232c63',
  indigoWall: '#1c2454',
  indigoEdge: '#39448f',
  gold: '#e8b64c',
  goldBright: '#ffd977',
  cream: '#f6ead0',
  parchment: '#efdcb2',
  rust: '#c85a32',
  teal: '#1f7a72',
  magenta: '#a03d63',
  ink: '#10142e',
  dawn: '#ff9a3d',
};
