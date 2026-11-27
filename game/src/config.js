// config.js — Turkey's Great Escape: tuning, stages, palettes, spawn tables.
// One place for every number the designers tune: speeds, gaps, hazards, scores.

export const GAME = {
  name: "Turkey's Great Escape",
  escapeDistance: 1500, // metres to the woods: reach it and you are free
  startLives: 3,
  laneHalfWidth: 6, // how far left/right the turkey can run
  baseSpeed: 9, // m/s at the start line
  maxSpeed: 17, // m/s in the kitchen sprint
  jumpVelocity: 9.5,
  gravity: 26,
  dashSpeed: 26, // m/s while dashing
  dashTime: 0.55, // seconds of dash
  dashCooldown: 2.2,
  farmerStartGap: 20, // metres behind the turkey at the start
  farmerCatchGap: 2.2, // gap at or below this means CAUGHT
  farmerChaseGap: 11, // gap below this: the farmer is in full CHASE
  farmerSearchGap: 16, // gap above this after hiding: farmer drops to SEARCH
  hitGapPenalty: 6, // metres the farmer gains when the turkey hits something
  cornGapBonus: 0.6, // metres the farmer loses per corn cob eaten
  hideTime: 1.4, // seconds tucked behind a hay bale
  hideGapBonus: 9, // metres the farmer loses while the turkey hides
  invulnerableTime: 1.6, // seconds of grace after a hit
  seed: 20261127,
};

// Stages the run passes through as distance grows. Speed and hazard density
// rise with every stage; the kitchen is the hardest stretch before the woods.
export const STAGES = [
  { name: 'FARMYARD', from: 0, to: 450, speed: 9, density: 0.55,
    ground: 0xb5772e, grass: 0x9a7b2d, sky: 0xffb45e,
    hint: 'Dodge the fences — grab the corn!' },
  { name: 'THE BARN', from: 450, to: 900, speed: 12, density: 0.75,
    ground: 0x8a5a28, grass: 0x7d6b22, sky: 0xff9a4d,
    hint: 'Hay bales! Press H near one to HIDE.' },
  { name: 'FARMHOUSE KITCHEN', from: 900, to: 1500, speed: 15, density: 0.95,
    ground: 0x6e4a2f, grass: 0x5a4a33, sky: 0xff7a3c,
    hint: 'The OVEN is hot and the KNIFE is loose — run!' },
  { name: 'THE WOODS', from: 1500, to: Infinity, speed: 17, density: 0.4,
    ground: 0x4d6b2f, grass: 0x3f6b2a, sky: 0xffc46b,
    hint: 'Freedom! You made it to the woods!' },
];

// What an obstacle is, how tall it stands, and whether a jump clears it.
export const OBSTACLES = {
  fence: { height: 1.5, jumpable: true, score: 0 },
  pumpkin: { height: 0.9, jumpable: true, score: 0 },
  hay: { height: 1.8, jumpable: false, score: 0, hideSpot: true },
  crate: { height: 1.3, jumpable: true, score: 0 },
  oven: { height: 2.2, jumpable: false, score: 0, hot: true },
  knife: { height: 1.1, jumpable: true, score: 0, moving: true },
  puddle: { height: 0.2, jumpable: false, score: 0, slows: true },
};

export const SCORES = {
  corn: 50,
  goldenCorn: 150,
  feedSack: 100,
  nearMiss: 25, // slipping past a hazard with less than a metre to spare
  stageBonus: 200,
  escapeBonus: 1000,
};

// Autumn palette shared by every mesh builder.
export const PALETTE = {
  turkeyBody: 0x8a5a2b,
  turkeyWing: 0x6b4423,
  turkeyTail: 0xc96a1e,
  turkeyTailTip: 0x7a3b0e,
  turkeyHead: 0xd98a4a,
  turkeyWattle: 0xd92038,
  turkeyBeak: 0xffb020,
  turkeyLeg: 0xff9a3c,
  farmerShirt: 0x3b6ea5,
  farmerOveralls: 0x2e4a6b,
  farmerHat: 0xd9a441,
  farmerSkin: 0xe8b98a,
  farmerBeard: 0x8a6a4a,
  corn: 0xffd21f,
  cornHusk: 0x4d8a2f,
  hay: 0xe8c25a,
  pumpkin: 0xe86a1e,
  fence: 0x7a5230,
  barnRed: 0xa83226,
  oven: 0x3a3a3f,
  ovenGlow: 0xff5a00,
  knife: 0xd8dde2,
  leafOrange: 0xe87a1e,
  leafGold: 0xffc21f,
  leafRed: 0xc23a1e,
};

// Tiny deterministic random: same seed, same farm, every run and screenshot.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
