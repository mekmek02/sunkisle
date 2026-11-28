// The digger: a small yellow box with a teal cap that walks, jumps and falls through the block
// grid, stopped by solid cells on each axis in turn. It also reports the two ways the world can
// kill it that are not the isle sinking: touching ember, and falling off the island's edge.
import { EMBER, PLAYER, WORLD } from './config.js';

export function createPlayer(world) {
  const body = { x: 0, y: 0, vx: 0, vy: 0, onGround: false, facing: 1 };

  function spawn(x) {
    body.x = x + 0.5 - PLAYER.width / 2;
    body.y = world.topAt(x) - PLAYER.height - 0.01;
    body.vx = 0;
    body.vy = 0;
    body.onGround = true;
    body.facing = 1;
  }

  function blocked(x, y) {
    const x0 = Math.floor(x);
    const x1 = Math.floor(x + PLAYER.width - 1e-4);
    const y0 = Math.floor(y);
    const y1 = Math.floor(y + PLAYER.height - 1e-4);
    for (let cy = y0; cy <= y1; cy += 1) for (let cx = x0; cx <= x1; cx += 1) if (world.solid(cx, cy)) return true;
    return false;
  }

  /** Whether ember touches the digger's box, head or heels. */
  function touchingEmber() {
    const x0 = Math.floor(body.x);
    const x1 = Math.floor(body.x + PLAYER.width - 1e-4);
    const y0 = Math.floor(body.y);
    const y1 = Math.floor(body.y + PLAYER.height - 1e-4);
    for (let cy = y0; cy <= y1; cy += 1) for (let cx = x0; cx <= x1; cx += 1) if (world.get(cx, cy) === EMBER) return true;
    return false;
  }

  /** Advance one step; returns why the digger died this step, or null. */
  function update(dt, move, jump) {
    body.vx = move * PLAYER.speed;
    if (move !== 0) body.facing = move;
    if (jump && body.onGround) body.vy = -PLAYER.jump;
    body.vy = Math.min(body.vy + PLAYER.gravity * dt, 30);

    const nx = body.x + body.vx * dt;
    if (!blocked(nx, body.y)) body.x = nx;
    else body.vx = 0;

    const ny = body.y + body.vy * dt;
    body.onGround = false;
    if (!blocked(body.x, ny)) body.y = ny;
    else {
      if (body.vy > 0) {
        body.y = Math.floor(ny + PLAYER.height) - PLAYER.height - 0.001;
        body.onGround = true;
      } else body.y = Math.ceil(ny);
      body.vy = 0;
    }
    // A block that fell onto the digger pushes it up out of the cell.
    if (blocked(body.x, body.y)) body.y -= 1;

    if (touchingEmber()) return 'ember';
    if (body.y > WORLD.height - 2) return 'fell';
    return null;
  }

  /** Whether a cell is within reach of the digger's middle. */
  function reaches(cx, cy) {
    const mx = body.x + PLAYER.width / 2;
    const my = body.y + PLAYER.height / 2;
    return Math.hypot(cx + 0.5 - mx, cy + 0.5 - my) <= PLAYER.reach;
  }

  /** Whether a cell overlaps the digger's box (no placing a block inside yourself). */
  function overlaps(cx, cy) {
    return cx + 1 > body.x && cx < body.x + PLAYER.width && cy + 1 > body.y && cy < body.y + PLAYER.height;
  }

  return { body, spawn, update, reaches, overlaps };
}
