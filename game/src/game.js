// The rules of one run: the island, the digger, the six Sky Shards, the isle's percentage, the
// clock and the blocks carried. Mining costs the isle; a Liftbloom gives it back. The run ends with
// all six shards (a win), at 0% (the isle sank), in ember, or in the clouds below the edge.
import {
  AIR,
  BLOCKS,
  CLOUDBED,
  EMBER,
  GLOWSEED,
  HOTBAR,
  LIFT_PER_BLOOM,
  SHARD,
  SHARDS,
  SINK_PER_DIG,
  START_CARRIED,
  TILE,
  VIEW,
} from './config.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

export const SUNK = 'The isle sank into the clouds';
export const BURNED = 'Burned in the ember';
export const FELL = 'Fell into the clouds';

export function createGame(seed) {
  const world = createWorld(seed);
  const player = createPlayer(world);
  const run = {
    mode: MODE_TITLE,
    time: 0,
    shards: 0,
    isle: 100,
    slot: 0,
    carried: { ...START_CARRIED },
    dug: 0,
    placed: 0,
    bloomed: 0,
    message: '',
    messageAge: 0,
    lostReason: '',
  };
  const camera = { x: 0, y: 0 };
  let events = [];

  const emit = (name) => events.push(name);
  const message = (text) => {
    run.message = text;
    run.messageAge = 0;
  };

  function reset() {
    world.generate();
    player.spawn(Math.floor(world.width / 2));
    Object.assign(run, {
      mode: MODE_TITLE,
      time: 0,
      shards: 0,
      isle: 100,
      slot: 0,
      carried: { ...START_CARRIED },
      dug: 0,
      placed: 0,
      bloomed: 0,
      message: '',
      messageAge: 0,
      lostReason: '',
    });
    events = [];
    follow(1);
  }

  /** Ease the camera toward the digger, kept inside the world's edges. */
  function follow(rate) {
    const b = player.body;
    const tx = (b.x + 0.4) * TILE - VIEW.width / 2;
    const ty = (b.y + 0.8) * TILE - VIEW.height / 2;
    camera.x += (tx - camera.x) * rate;
    camera.y += (ty - camera.y) * rate;
    camera.x = Math.max(0, Math.min(world.width * TILE - VIEW.width, camera.x));
    camera.y = Math.max(0, Math.min(world.height * TILE - VIEW.height, camera.y));
  }

  /** The cell under a point of the screen. */
  function cellAt(px, py) {
    return { x: Math.floor((px + camera.x) / TILE), y: Math.floor((py + camera.y) / TILE) };
  }

  function lose(reason) {
    run.mode = MODE_LOST;
    run.lostReason = reason;
    message(reason);
    if (reason === SUNK) emit('sink');
  }

  function win() {
    run.mode = MODE_WON;
    message('All six Sky Shards!');
  }

  /**
   * Dig one cell. Every dug block takes 1% off the isle; a shard is a shard, and turf, glowcaps and
   * Liftblooms give the blocks the hotbar knows. Returns whether anything was dug.
   */
  function digAt(cx, cy) {
    if (!player.reaches(cx, cy)) return false;
    const here = world.get(cx, cy);
    if (here === EMBER) {
      message('Ember cannot be dug — it burns');
      return false;
    }
    if (here === CLOUDBED) {
      message('The cloudbed holds the isle together');
      return false;
    }
    const removed = world.dig(cx, cy);
    if (removed === AIR) return false;

    run.dug += 1;
    run.isle = Math.max(0, run.isle - SINK_PER_DIG);
    emit('dig');

    if (removed === SHARD) {
      run.shards += 1;
      emit('shard');
      if (run.shards >= SHARDS) win();
      else message(`Sky Shard ${run.shards} / ${SHARDS} — ${SHARDS - run.shards} still buried`);
    } else {
      const gives = BLOCKS[removed].gives;
      if (gives in run.carried) run.carried[gives] += 1;
      message(`${BLOCKS[removed].name} mined — the isle sinks ${SINK_PER_DIG}%`);
      if (run.isle <= 0) lose(SUNK);
    }
    return true;
  }

  /** Place the hotbar's block in an empty cell in reach. Glowseeds may hang in open air. */
  function placeAt(cx, cy) {
    if (run.mode !== MODE_PLAY) return false;
    const id = HOTBAR[run.slot];
    if (!(run.carried[id] > 0)) return false;
    if (!player.reaches(cx, cy) || player.overlaps(cx, cy)) return false;
    if (!world.place(cx, cy, id)) return false;
    run.carried[id] -= 1;
    run.placed += 1;
    emit('place');
    if (id === GLOWSEED) message('Glowseed planted — a Liftbloom opens in 6 seconds');
    else message(`${BLOCKS[id].name} placed`);
    return true;
  }

  /** One fixed step of play. */
  function step(dt, controls) {
    if (run.mode !== MODE_PLAY) return;
    run.time += dt;
    run.messageAge += dt;
    if (run.message && run.messageAge > 7) run.message = '';

    world.settle(dt);
    for (const bloom of world.grow(dt)) {
      run.isle = Math.min(100, run.isle + LIFT_PER_BLOOM);
      run.bloomed += 1;
      message(`A Liftbloom opens — the isle lifts ${LIFT_PER_BLOOM}%`);
      emit('bloom');
      if (bloom) run.lastBloom = bloom;
    }

    if (controls.slot >= 0) run.slot = controls.slot;
    const death = player.update(dt, controls.move, controls.jump);
    if (death === 'ember') lose(BURNED);
    else if (death === 'fell') lose(FELL);
    if (run.mode !== MODE_PLAY) {
      follow(0.12);
      return;
    }

    const cell = cellAt(controls.mouse.x, controls.mouse.y);
    if (controls.dig) digAt(cell.x, cell.y);
    if (controls.place) placeAt(cell.x, cell.y);
    follow(0.12);
  }

  function takeEvents() {
    const taken = events;
    events = [];
    return taken;
  }

  reset();
  return {
    world,
    player,
    run,
    camera,
    reset,
    step,
    follow,
    cellAt,
    digAt,
    placeAt,
    takeEvents,
    blockName: (id) => BLOCKS[id].name,
  };
}
