// The island itself: generation from one seed (a rolling turf surface over loam and pebble, a
// tapered underside on a cloudbed, drift-sand pockets, ember pools, glowcaps and six buried Sky
// Shards), reading and writing cells, digging and placing, and the two timed rules — loose
// DriftSand falls a tile, a planted Glowseed becomes a Liftbloom after six seconds.
import {
  AIR,
  BLOCKS,
  BLOOM_TIME,
  CLOUD_SEA_RISE,
  CLOUD_SEA_ROW,
  CLOUDBED,
  DRIFT,
  DRIFT_POCKETS,
  EMBER,
  EMBER_POOLS,
  FALL_EVERY,
  GLOWCAP,
  GLOWCAPS,
  GLOWSEED,
  LIFT,
  LOAM,
  PEBBLE,
  SHARD,
  SHARDS,
  TURF,
  WORLD,
} from './config.js';
import { createRandom } from './random.js';

const key = (x, y) => `${x},${y}`;

export function createWorld(seed) {
  const w = WORLD.width;
  const h = WORLD.height;
  const cells = new Uint8Array(w * h);
  const state = {
    cells,
    surface: new Int16Array(w),
    depth: new Int16Array(w),
    shards: [],
    glowcaps: [],
    seeds: new Map(),
    fallClock: 0,
  };

  const index = (x, y) => y * w + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  // Off the island is open sky, not a wall: that is how a digger walks off the edge.
  const get = (x, y) => (inside(x, y) ? cells[index(x, y)] : AIR);
  const set = (x, y, id) => {
    if (inside(x, y)) cells[index(x, y)] = id;
  };
  const solid = (x, y) => BLOCKS[get(x, y)].solid;

  /** The island's thickness at column x: deep in the middle, thin at the rim. */
  const depthAt = (x) => Math.max(6, 8 + Math.round(14 * Math.sin((Math.PI * (x + 0.5)) / w)));

  function generate() {
    // Re-seed every generation: a reset must rebuild the very same island, not the next one.
    const random = createRandom(seed);
    cells.fill(AIR);
    state.shards.length = 0;
    state.glowcaps.length = 0;
    state.seeds.clear();
    state.fallClock = 0;

    // Rolling surface, +/- 4 rows around row 14, and the tapered body under it.
    let ground = WORLD.surface;
    for (let x = 0; x < w; x += 1) {
      if (random() < 0.45) ground += random() < 0.5 ? -1 : 1;
      ground = Math.max(WORLD.surface - 4, Math.min(WORLD.surface + 4, ground));
      state.surface[x] = ground;
      state.depth[x] = depthAt(x);
      for (let d = 0; d < state.depth[x]; d += 1) {
        const y = ground + d;
        const id = d === 0 ? TURF : d < 4 ? LOAM : PEBBLE;
        set(x, y, id);
      }
      set(x, ground + state.depth[x] - 1, CLOUDBED);
    }

    // Nine DriftSand pockets just under the crust.
    for (let pocket = 0; pocket < DRIFT_POCKETS; pocket += 1) {
      const cx = 3 + Math.floor(random() * (w - 6));
      const cy = state.surface[cx] + 2 + Math.floor(random() * 5);
      for (let dy = 0; dy < 2; dy += 1) {
        for (let dx = -2; dx <= 2; dx += 1) {
          const id = get(cx + dx, cy + dy);
          if (id === PEBBLE || id === LOAM) set(cx + dx, cy + dy, DRIFT);
        }
      }
    }

    // Three ember pools inside the lower island: shallow basins of burning liquid.
    for (let pool = 0; pool < EMBER_POOLS; pool += 1) {
      const cx = 9 + Math.floor(random() * (w - 18));
      const base = state.surface[cx] + state.depth[cx] - 4;
      const half = 2 + Math.floor(random() * 2);
      for (let dy = 0; dy < 2; dy += 1) {
        for (let dx = -half; dx <= half; dx += 1) {
          if (get(cx + dx, base + dy) === PEBBLE) set(cx + dx, base + dy, EMBER);
        }
      }
    }

    // Six Sky Shards, spread across the width and buried in pebble, seven or more rows down.
    for (let shard = 0; shard < SHARDS; shard += 1) {
      let spot = null;
      const wantedX = Math.round(((shard + 0.5) / SHARDS) * w + (random() - 0.5) * 5);
      for (let attempt = 0; attempt < 90 && spot === null; attempt += 1) {
        const x = Math.max(3, Math.min(w - 4, wantedX + Math.round((random() - 0.5) * 7)));
        const top = state.surface[x] + 7;
        const bottom = state.surface[x] + state.depth[x] - 3;
        const y = top + Math.floor(random() * Math.max(1, bottom - top + 1));
        const clear = state.shards.every((other) => Math.abs(other.x - x) > 4 || Math.abs(other.y - y) > 3);
        if (clear && get(x, y) === PEBBLE) spot = { x, y };
      }
      if (spot === null) {
        const x = Math.max(3, Math.min(w - 4, wantedX));
        let y = state.surface[x] + 7;
        while (y < state.surface[x] + state.depth[x] - 2 && get(x, y) === EMBER) y += 1;
        set(x, y, PEBBLE);
        spot = { x, y };
      }
      set(spot.x, spot.y, SHARD);
      state.shards.push(spot);
    }

    // No drift sand may hang over a shard: clear the four columns either side, surface to shard,
    // so a shaft straight down to a shard can never bury the digger in falling sand.
    for (const shard of state.shards) {
      for (let dx = -4; dx <= 4; dx += 1) {
        const x = shard.x + dx;
        if (!inside(x, 0)) continue;
        for (let y = state.surface[x]; y <= shard.y; y += 1) {
          if (get(x, y) === DRIFT) set(x, y, PEBBLE);
        }
      }
    }

    // Eight Glowcaps sitting on the grass, the island's own little lamps.
    for (let cap = 0; cap < GLOWCAPS; cap += 1) {
      for (let attempt = 0; attempt < 40; attempt += 1) {
        const x = 2 + Math.floor(random() * (w - 4));
        const y = state.surface[x] - 1;
        if (get(x, y) === AIR && get(x, y + 1) === TURF) {
          set(x, y, GLOWCAP);
          state.glowcaps.push({ x, y });
          break;
        }
      }
    }
  }

  /** Dig a cell; returns the block that was removed, or AIR when nothing could be dug. */
  function dig(x, y) {
    if (!inside(x, y)) return AIR;
    const id = get(x, y);
    if (id === AIR || BLOCKS[id].unbreakable) return AIR;
    set(x, y, AIR);
    if (id === GLOWSEED || id === LIFT || id === GLOWCAP) state.seeds.delete(key(x, y));
    return id;
  }

  /** Place `id` in an empty cell; false when the cell is taken or out of the world. */
  function place(x, y, id) {
    if (!inside(x, y) || get(x, y) !== AIR) return false;
    set(x, y, id);
    if (id === GLOWSEED) state.seeds.set(key(x, y), { x, y, age: 0 });
    return true;
  }

  /**
   * Loose DriftSand drops one tile every FALL_EVERY seconds when air holds it up; sand that falls
   * onto ember is baked into Pebble. Returns how many cells moved.
   */
  function settle(dt) {
    state.fallClock += dt;
    if (state.fallClock < FALL_EVERY) return 0;
    state.fallClock -= FALL_EVERY;
    let fell = 0;
    for (let y = h - 2; y >= 0; y -= 1) {
      for (let x = 0; x < w; x += 1) {
        if (get(x, y) !== DRIFT) continue;
        const below = get(x, y + 1);
        if (below === AIR) {
          set(x, y + 1, DRIFT);
          set(x, y, AIR);
          fell += 1;
        } else if (below === EMBER) {
          set(x, y + 1, PEBBLE);
          set(x, y, AIR);
          fell += 1;
        }
      }
    }
    return fell;
  }

  /** Age every planted Glowseed; returns the cells that opened into Liftblooms this step. */
  function grow(dt) {
    const bloomed = [];
    for (const seed of state.seeds.values()) {
      seed.age += dt;
      if (seed.age < BLOOM_TIME) continue;
      set(seed.x, seed.y, LIFT);
      bloomed.push({ x: seed.x, y: seed.y });
    }
    for (const bloom of bloomed) state.seeds.delete(key(bloom.x, bloom.y));
    return bloomed;
  }

  /** The top solid cell of column x. */
  function topAt(x) {
    for (let y = 0; y < h; y += 1) if (solid(x, y)) return y;
    return h - 1;
  }

  /** The cloud sea's line, in world rows: row 42 at 100%, row 26 at 0%. */
  function cloudRow(isle) {
    const held = Math.max(0, Math.min(100, isle)) / 100;
    return CLOUD_SEA_ROW - (1 - held) * CLOUD_SEA_RISE;
  }

  /** How long ago the Glowseed in a cell was planted, or -1 when there is none. */
  function seedAge(x, y) {
    const seed = state.seeds.get(key(x, y));
    return seed ? seed.age : -1;
  }

  generate();
  return { state, get, set, solid, dig, place, settle, grow, topAt, cloudRow, seedAge, generate, width: w, height: h };
}
