// Gobble's Great Escape — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One metre of escape is this many pixels of world scrolled past. */
export const PX_PER_METRE = 10;

/** Reach this distance and the turkey is out of the farm for good. */
export const ESCAPE_METRES = 2500;

export const TURKEY = {
  x: 210,
  width: 62,
  height: 64,
  duckHeight: 34,
  jumpVelocity: -1050,
  gravity: 2500,
  invulnerable: 1.2,
};

export const LIVES = 3;

/** The farmer's gap behind the turkey, in pixels, at full lives and after each hit. */
export const FARMER = {
  gapFull: 120,
  gapPerLife: 30,
  width: 74,
  height: 118,
};

export const SPEED = {
  start: 300,
  perMetre: 0.09,
  max: 560,
};

/** Stages of the escape, by distance in metres, farmyard to kitchen. */
export const STAGES = [
  { from: 0, name: 'FARMYARD', sky: ['#f7c873', '#f9e3a8'], hill: '#c98a3d', far: '#8a5a24' },
  { from: 500, name: 'CORNFIELD', sky: ['#f2b25c', '#fbe6a0'], hill: '#b57e2e', far: '#7d5220' },
  { from: 1100, name: 'BARN', sky: ['#e89a4e', '#f7cf8e'], hill: '#9c6a28', far: '#6e4a1c' },
  { from: 1700, name: 'KITCHEN', sky: ['#d97f3e', '#f0b878'], hill: '#7d5426', far: '#5a3a1a' },
];

/** Obstacle kinds. Jump ones sit on the ground; fly ones come at head height. */
export const OB = {
  FENCE: 'fence',
  HAY: 'hay',
  PUMPKIN: 'pumpkin',
  BARREL: 'barrel',
  OVEN: 'oven',
  KNIFE_GROUND: 'knife-ground',
  KNIFE_FLY: 'knife-fly',
};

/** Width, height and the stage it first appears in, per obstacle kind. */
export const OBSTACLES = {
  [OB.FENCE]: { width: 46, height: 58, from: 0 },
  [OB.HAY]: { width: 76, height: 56, from: 0 },
  [OB.PUMPKIN]: { width: 52, height: 44, from: 0 },
  [OB.BARREL]: { width: 58, height: 72, from: 1100 },
  [OB.OVEN]: { width: 84, height: 104, from: 1700 },
  [OB.KNIFE_GROUND]: { width: 60, height: 30, from: 500 },
  [OB.KNIFE_FLY]: { width: 66, height: 22, from: 1100 },
};

/** Pickups: corn, pie and the rare golden feather. */
export const PICKUPS = {
  CORN: { points: 10, size: 26 },
  PIE: { points: 25, size: 30 },
  FEATHER: { points: 50, size: 24 },
};

/** How many obstacles and pickups can exist at once; the pools are allocated once, at boot. */
export const POOL_SIZE = 48;

export const PALETTE = {
  backdrop: '#2a1a0e',
  ground: '#7a4a1e',
  groundTop: '#9c6a2e',
  grass: '#5d7a2a',
  turkeyBody: '#8a5230',
  turkeyDark: '#6b3d20',
  tail: ['#a0522d', '#d2691e', '#e8a33c', '#c96a1e', '#8a4a1a'],
  head: '#e8d8b8',
  beak: '#e8a33c',
  wattle: '#e5534b',
  leg: '#e8a33c',
  farmerShirt: '#c0392b',
  farmerPants: '#2e4a6b',
  farmerHat: '#e8d8a0',
  farmerSkin: '#e8b88a',
  knife: '#d7dce3',
  knifeHandle: '#5a3a1a',
  ovenBody: '#2b2b2e',
  ovenGlow: '#ff7a1a',
  corn: '#f2c94c',
  pie: '#d97f3e',
  feather: '#f2c94c',
  panel: '#241708',
  panelEdge: '#e8a33c',
  text: '#fff3d6',
  muted: '#d8b88a',
  danger: '#ff5a3c',
  good: '#7ddb5a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best distance is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-great-escape.best';
