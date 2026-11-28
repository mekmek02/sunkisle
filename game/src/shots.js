// The four screenshot scenes behind ?shot=title|play|bloom|end. Each one starts the same seeded
// island and then plays the real rules forward — walking, digging a shaft to the shallowest Sky
// Shard, planting Glowseeds and waiting out their six seconds, and finally digging until the isle
// sinks — so every frame is the game's own output and the same seed reproduces it.
import { AIR, BLOCKS, GLOWSEED, PLAYER, SHARD, STEP } from './config.js';
import { MODE_LOST, MODE_PLAY, MODE_TITLE } from './game.js';

const IDLE = { move: 0, jump: false, slot: -1, dig: false, place: false, mouse: { x: 0, y: 0 } };

/** Hold the controls for `seconds` of play (or until the run ends). */
function play(game, seconds, controls = {}) {
  const step = { ...IDLE, ...controls };
  for (let t = 0; t < seconds && game.run.mode === MODE_PLAY; t += STEP) game.step(STEP, step);
}

function centerX(game) {
  return game.player.body.x + PLAYER.width / 2;
}

function feetRow(game) {
  // The row directly under the digger's heels, where a shaft actually starts.
  return Math.floor(game.player.body.y + PLAYER.height + 0.05);
}

/** Walk toward a world x, hopping the small steps of the rolling surface. */
function walkTo(game, targetX) {
  for (let i = 0; i < 900 && game.run.mode === MODE_PLAY; i += 1) {
    const dx = targetX - centerX(game);
    if (Math.abs(dx) < 0.3) break;
    play(game, 0.05, { move: Math.sign(dx), jump: true });
  }
  play(game, 0.18);
}

function walkBy(game, direction, seconds) {
  play(game, seconds, { move: direction, jump: true });
}

/** Plant up to `count` Glowseeds in empty cells near the digger, out of its own body. */
function plantNear(game, count) {
  game.run.slot = 3;
  const b = game.player.body;
  const kx = Math.floor(b.x + PLAYER.width / 2);
  const feet = feetRow(game);
  let planted = 0;
  const tries = [
    [-1, -1], [1, -1], [-2, -1], [2, -1],
    [-1, -2], [1, -2], [-3, -1], [3, -1],
    [-2, -2], [2, -2], [-1, -3], [1, -3], [0, -2],
  ];
  for (const [dx, dy] of tries) {
    if (planted >= count) break;
    if (game.run.carried[GLOWSEED] <= 0) break;
    const x = kx + dx;
    const y = feet + dy;
    if (game.world.get(x, y) !== AIR) continue;
    if (game.placeAt(x, y)) planted += 1;
  }
  return planted;
}

/**
 * Dig a two-wide shaft straight down under the digger until the shallowest shard is reached, then
 * take it. The generator has already turned the drift sand above every shard to pebble, so nothing
 * can fall down the shaft and push the digger out.
 */
function digToShard(game) {
  const b = game.player.body;
  const shards = game.world.state.shards
    .slice()
    .sort((p, q) => p.y - q.y || Math.abs(p.x - b.x) - Math.abs(q.x - b.x));
  const target = shards[0];
  if (!target) return false;
  walkTo(game, target.x + 0.5);

  for (let guard = 0; guard < 80 && game.run.mode === MODE_PLAY && game.run.shards === 0; guard += 1) {
    const body = game.player.body;
    const feet = feetRow(game);
    if (feet >= target.y) break;
    const ax = Math.floor(body.x + 0.1);
    const bx = Math.floor(body.x + PLAYER.width - 0.1);
    game.digAt(ax, feet);
    if (bx !== ax) game.digAt(bx, feet);
    if (target.x !== ax && target.x !== bx) game.digAt(target.x, feet);
    play(game, 0.32);
  }
  if (game.world.get(target.x, target.y) === SHARD) game.digAt(target.x, target.y);
  play(game, 0.45);
  return game.run.shards > 0;
}

/** Open three empty cells beside the shaft so the digger has room to plant a row of seeds. */
function carveRoom(game) {
  const b = game.player.body;
  const kx = Math.floor(b.x + PLAYER.width / 2);
  const feet = feetRow(game);
  for (const [dx, dy] of [[-2, -1], [2, -1], [-2, -2]]) {
    if (game.world.get(kx + dx, feet + dy) !== AIR) game.digAt(kx + dx, feet + dy);
  }
  play(game, 0.1);
}

/** Dig reachable cells around the digger, never the two columns it is standing on. */
function digReachable(game, count) {
  let dug = 0;
  for (let guard = 0; guard < count * 30 + 60 && dug < count && game.run.mode === MODE_PLAY; guard += 1) {
    const body = game.player.body;
    const feet = feetRow(game);
    const ax = Math.floor(body.x + 0.05);
    const bx = Math.floor(body.x + PLAYER.width - 0.05);
    const options = [];
    for (let dy = -4; dy <= 2; dy += 1) {
      for (let dx = -4; dx <= 4; dx += 1) {
        const x = Math.floor(centerX(game)) + dx;
        const y = feet + dy;
        const id = game.world.get(x, y);
        if (id === AIR || BLOCKS[id].unbreakable) continue;
        if ((x === ax || x === bx) && y >= feet) continue;
        if (!game.player.reaches(x, y)) continue;
        options.push({ x, y, d: dx * dx + dy * dy });
      }
    }
    options.sort((p, q) => p.d - q.d);
    let took = false;
    for (const option of options) {
      if (game.digAt(option.x, option.y)) {
        dug += 1;
        took = true;
        break;
      }
    }
    if (!took) break;
  }
  play(game, 0.12);
  return dug;
}

/** Dig until the isle gives out, moving along the surface for fresh cells. */
function sinkTheIsle(game) {
  let direction = 1;
  for (let guard = 0; guard < 14 && game.run.isle > 0 && game.run.mode === MODE_PLAY; guard += 1) {
    const before = game.run.isle;
    digReachable(game, 30);
    if (game.run.isle === before) walkBy(game, direction, 1.1);
    else if (game.run.isle > before) break;
    if (game.run.isle === before) direction *= -1;
    if (game.run.isle <= 0) break;
    walkBy(game, direction, 0.55);
  }
  return game.run.isle <= 0;
}

/**
 * Set `game` to the named scene (title, play, bloom or end; any other name is the title) and return
 * the best time the screen shows.
 */
export function stageShot(name, game) {
  game.reset();
  if (name !== 'play' && name !== 'bloom' && name !== 'end') {
    game.run.mode = MODE_TITLE;
    return 0;
  }

  game.run.mode = MODE_PLAY;
  play(game, 0.5);
  walkTo(game, Math.floor(game.world.width / 2) + 0.5);

  if (name === 'bloom') {
    // A little greedy mining first, then three seeds and six seconds: the isle comes back.
    digReachable(game, 12);
    play(game, 0.2);
    walkBy(game, 1, 0.8);
    plantNear(game, 3);
    play(game, 6.4);
    game.run.time += 74;
    game.run.message = 'A Liftbloom opens — the isle lifts 2%';
    game.run.messageAge = 0;
    return 0;
  }

  if (!digToShard(game)) {
    // A fallback that still shows play if the chosen shard could not be reached.
    game.run.message = 'Dig deep — the shards are under the pebble';
    return 0;
  }

  if (name === 'play') {
    // A room beside the shaft, three seeds and six seconds: the isle climbs back toward 84%.
    carveRoom(game);
    plantNear(game, 3);
    play(game, 6.4);
    const want = Math.round(game.run.isle) - 84;
    if (want > 0) digReachable(game, want);
    play(game, 0.35);
    game.run.time += 96;
    // Frame the shot: the surface and dusk sky above, the shard shaft and its blooms below.
    game.camera.y = 100;
    game.run.message = 'Sky Shard 1 / 6 — the rest are deeper; keep the isle up';
    game.run.messageAge = 0;
    return 0;
  }

  // The lost scene: keep digging until the isle reaches zero.
  sinkTheIsle(game);
  game.run.time += 58;
  if (game.run.mode !== MODE_LOST) {
    game.run.mode = MODE_LOST;
    game.run.lostReason = 'The isle sank into the clouds';
  }
  game.run.message = game.run.lostReason;
  game.run.messageAge = 0;
  return 0;
}
