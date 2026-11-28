// Every tuning number of SUNKISLE in one place: the world's size, the blocks, the player's body
// and speed, and the twist's own numbers (how much a dig sinks the isle, how much a Liftbloom lifts).
// Tiles are the unit of length; seconds the unit of time; the isle is a percentage.

/** The fixed simulation step, in seconds. */
export const STEP = 1 / 60;
/** The drawing surface, in pixels; the canvas is scaled to the window. */
export const VIEW = { width: 1280, height: 720 };
/** One tile on screen, in pixels. */
export const TILE = 32;
/** The world, in tiles. */
export const WORLD = { width: 72, height: 44, surface: 14 };

/** How many Sky Shards a world hides. */
export const SHARDS = 6;
/** How many DriftSand pockets, Ember pools and Glowcaps the generator scatters. */
export const DRIFT_POCKETS = 9;
export const EMBER_POOLS = 3;
export const GLOWCAPS = 8;

/** Every block dug takes this many percent off the isle. */
export const SINK_PER_DIG = 1;
/** A Glowseed becomes a Liftbloom after this many seconds. */
export const BLOOM_TIME = 6;
/** Every Liftbloom that opens gives this many percent back, up to 100. */
export const LIFT_PER_BLOOM = 2;

/** Every this many seconds each loose block with air under it falls one tile. */
export const FALL_EVERY = 0.12;

/** The cloud sea's row at 100% and how far it rises by 0%, in tiles. */
export const CLOUD_SEA_ROW = 42;
export const CLOUD_SEA_RISE = 16;

export const AIR = 0;
export const TURF = 1;
export const LOAM = 2;
export const PEBBLE = 3;
export const DRIFT = 4;
export const SHARD = 5;
export const EMBER = 6;
export const CLOUDBED = 7;
export const GLOWSEED = 8;
export const LIFT = 9;
export const GLOWCAP = 10;

/**
 * Each block kind: its name, flat colour, whether it is solid, whether it falls when nothing holds
 * it, whether it glows, whether it burns on touch, whether it cannot be dug, and what one dig gives
 * the digger (0 for nothing carried).
 */
export const BLOCKS = [
  { name: 'Air', color: null, solid: false, loose: false, glow: false, burns: false, unbreakable: true, gives: AIR },
  { name: 'Turf', color: '#58b368', solid: true, loose: false, glow: false, burns: false, unbreakable: false, gives: LOAM },
  { name: 'Loam', color: '#7a5230', solid: true, loose: false, glow: false, burns: false, unbreakable: false, gives: LOAM },
  { name: 'Pebble', color: '#8d939e', solid: true, loose: false, glow: false, burns: false, unbreakable: false, gives: PEBBLE },
  { name: 'DriftSand', color: '#d8c27a', solid: true, loose: true, glow: false, burns: false, unbreakable: false, gives: DRIFT },
  { name: 'Sky Shard', color: '#b678f0', solid: true, loose: false, glow: true, burns: false, unbreakable: false, gives: AIR },
  { name: 'Ember', color: '#e2541c', solid: false, loose: false, glow: true, burns: true, unbreakable: true, gives: AIR },
  { name: 'Cloudbed', color: '#2c2d33', solid: true, loose: false, glow: false, burns: false, unbreakable: true, gives: AIR },
  { name: 'Glowseed', color: '#7fe0c3', solid: false, loose: false, glow: true, burns: false, unbreakable: false, gives: GLOWSEED },
  { name: 'Liftbloom', color: '#9ff5d2', solid: true, loose: false, glow: true, burns: false, unbreakable: false, gives: GLOWSEED },
  { name: 'Glowcap', color: '#5ec9a7', solid: false, loose: false, glow: true, burns: false, unbreakable: false, gives: GLOWSEED },
];

/** The blocks the player can place, in hotbar order (keys 1 to 4). */
export const HOTBAR = [LOAM, DRIFT, PEBBLE, GLOWSEED];

/** What the digger starts a run carrying. */
export const START_CARRIED = { [LOAM]: 8, [DRIFT]: 4, [PEBBLE]: 0, [GLOWSEED]: 3 };

export const PLAYER = { width: 0.75, height: 1.7, speed: 6, jump: 11.5, gravity: 32, reach: 4.5 };
export const BEST_KEY = 'sunkisle-best';
