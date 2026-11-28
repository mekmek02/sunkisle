// Drawing for SUNKISLE: a dusk sky over a lavender cloud sea, the island's own block art, the
// glowing things (shards, seeds, Liftblooms, glowcaps), the yellow digger with its teal cap, the
// aim bracket, the top-bar HUD with the isle's bar and hotbar, and the title, pause, win and lost
// cards. Everything is drawn with canvas paths and flat colours; there are no image files.
import {
  AIR,
  BLOCKS,
  BLOOM_TIME,
  CLOUD_SEA_RISE,
  CLOUD_SEA_ROW,
  CLOUDBED,
  DRIFT,
  EMBER,
  GLOWCAP,
  GLOWSEED,
  HOTBAR,
  LIFT,
  LOAM,
  PEBBLE,
  PLAYER,
  SHARD,
  TILE,
  TURF,
  VIEW,
} from './config.js';
import { MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const CLOUD = '#cfd6f2';

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** A stable 0..1 value for a cell, so speckles do not flicker between frames. */
function hash(x, y, salt = 0) {
  const n = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const g = canvas.getContext('2d');

  function roundRect(x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function glow(sx, sy, radius, color, alpha = 0.5) {
    const cx = sx + TILE / 2;
    const cy = sy + TILE / 2;
    const grad = g.createRadialGradient(cx, cy, 1, cx, cy, radius);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = alpha;
    g.fillStyle = grad;
    g.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    g.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- sky and cloud sea

  function drawSky() {
    const sky = g.createLinearGradient(0, 0, 0, VIEW.height);
    sky.addColorStop(0, '#274b73');
    sky.addColorStop(0.52, '#7fa8c9');
    sky.addColorStop(1, '#e8a56a');
    g.fillStyle = sky;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    // A low sun above the cloud line.
    const sun = g.createRadialGradient(1000, 452, 8, 1000, 452, 130);
    sun.addColorStop(0, 'rgba(255,236,196,0.95)');
    sun.addColorStop(0.25, 'rgba(255,214,158,0.55)');
    sun.addColorStop(1, 'rgba(255,196,132,0)');
    g.fillStyle = sun;
    g.fillRect(850, 300, 300, 300);
    g.fillStyle = '#ffe3af';
    g.beginPath();
    g.arc(1000, 452, 34, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.beginPath();
    g.arc(990, 443, 12, 0, Math.PI * 2);
    g.fill();
  }

  /** The cloud sea's top on screen. The world row it comes from rises as the isle sinks. */
  function cloudTop(game) {
    const row = game.world.cloudRow(game.run.isle);
    const sink = (CLOUD_SEA_ROW - row) / CLOUD_SEA_RISE;
    return VIEW.height - 152 - sink * 268;
  }

  function drawCloudSea(game, t) {
    const top = cloudTop(game);
    const sky = g.createLinearGradient(0, top - 30, 0, VIEW.height);
    sky.addColorStop(0, 'rgba(231,235,250,0)');
    sky.addColorStop(0.08, 'rgba(207,214,242,0.9)');
    sky.addColorStop(1, '#cfd6f2');
    g.fillStyle = sky;
    g.fillRect(0, top - 30, VIEW.width, VIEW.height - top + 30);

    // Soft rolling puffs along the surface, with a slow drift and a parallax nudge.
    const drift = (t * 7) % 220;
    for (let i = -2; i < 10; i += 1) {
      const x = i * 190 - drift + (game.camera.x * 0.12) % 190;
      const y = top + 6 + Math.sin(i * 1.7) * 5;
      g.fillStyle = 'rgba(238,241,252,0.95)';
      g.beginPath();
      g.arc(x, y + 22, 58, Math.PI, 0);
      g.fill();
      g.beginPath();
      g.arc(x + 52, y + 26, 40, Math.PI, 0);
      g.fill();
      g.beginPath();
      g.arc(x - 46, y + 30, 34, Math.PI, 0);
      g.fill();
    }
    g.fillStyle = 'rgba(180,190,224,0.35)';
    for (let i = 0; i < 8; i += 1) {
      const x = i * 210 - ((t * 4) % 210);
      const y = top + 66 + (i % 3) * 26;
      g.beginPath();
      g.ellipse(x, y, 92, 16, 0, 0, Math.PI * 2);
      g.fill();
    }
  }

  /** Cloud puffs in front of the island's lower half, so the sea reads even when the rim is off screen. */
  function drawFrontClouds(game, t) {
    const top = cloudTop(game);
    if (top >= VIEW.height) return;
    const veil = g.createLinearGradient(0, top, 0, VIEW.height);
    veil.addColorStop(0, 'rgba(207,214,242,0)');
    veil.addColorStop(0.35, 'rgba(207,214,242,0.16)');
    veil.addColorStop(1, 'rgba(207,214,242,0.38)');
    g.fillStyle = veil;
    g.fillRect(0, top, VIEW.width, VIEW.height - top);

    const drift = (t * 9) % 240;
    for (let i = -2; i < 8; i += 1) {
      const x = i * 220 - drift + ((game.camera.x * 0.2) % 220);
      const y = top + 8 + Math.sin(i * 2.1) * 6;
      softPuff(x, y, 74, 0.5);
      softPuff(x + 62, y + 10, 54, 0.45);
      softPuff(x - 54, y + 12, 48, 0.4);
      softPuff(x + 22, y - 8, 40, 0.35);
    }
  }

  /** One soft cloud lump: a light core fading to nothing at its edge. */
  function softPuff(x, y, radius, alpha) {
    const puff = g.createRadialGradient(x, y, radius * 0.08, x, y, radius);
    puff.addColorStop(0, `rgba(240,243,253,${alpha})`);
    puff.addColorStop(0.55, `rgba(232,236,250,${alpha * 0.7})`);
    puff.addColorStop(1, 'rgba(226,231,247,0)');
    g.fillStyle = puff;
    g.beginPath();
    g.ellipse(x, y, radius, radius * 0.62, 0, 0, Math.PI * 2);
    g.fill();
  }

  /** A few thin clouds in the high sky, behind everything. */
  function drawHighClouds(game) {
    g.fillStyle = 'rgba(255,255,255,0.14)';
    for (let i = 0; i < 5; i += 1) {
      const x = (i * 320 - game.camera.x * 0.15 + 1200) % 1500 - 110;
      const y = 100 + (i % 3) * 54;
      g.beginPath();
      g.ellipse(x, y, 120, 12, 0, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.ellipse(x + 80, y + 8, 80, 9, 0, 0, Math.PI * 2);
      g.fill();
    }
  }

  // ---------------------------------------------------------------- blocks

  function drawBlock(id, sx, sy, x, y, t) {
    const px = Math.round(sx);
    const py = Math.round(sy);
    if (id === SHARD) {
      const pulse = 0.6 + 0.4 * Math.sin(t * 2.6 + x * 0.8 + y * 0.5);
      glow(px, py, 40 + pulse * 10, 'rgba(182,120,240,0.85)', 0.55);
      const cx = px + TILE / 2;
      const cy = py + TILE / 2;
      g.fillStyle = '#5b3a7c';
      g.fillRect(px + 5, py + 5, TILE - 10, TILE - 10);
      g.beginPath();
      g.moveTo(cx, cy - 13);
      g.lineTo(cx + 12, cy);
      g.lineTo(cx, cy + 13);
      g.lineTo(cx - 12, cy);
      g.closePath();
      g.fillStyle = '#b678f0';
      g.fill();
      g.fillStyle = `rgba(255,255,255,${0.55 + pulse * 0.35})`;
      g.beginPath();
      g.moveTo(cx, cy - 8);
      g.lineTo(cx + 6, cy - 1);
      g.lineTo(cx, cy + 2);
      g.lineTo(cx - 5, cy - 2);
      g.closePath();
      g.fill();
      return;
    }

    if (id === EMBER) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 4 + x * 1.3 + y * 0.7);
      g.fillStyle = '#a83613';
      g.fillRect(px, py, TILE, TILE);
      g.fillStyle = '#e2541c';
      g.fillRect(px, py + 3, TILE, TILE - 5);
      g.fillStyle = `rgba(255,184,92,${0.35 + pulse * 0.4})`;
      for (let i = 0; i < 3; i += 1) {
        const bx = px + 6 + hash(x, y, i) * 20;
        const by = py + 24 - ((t * 14 + i * 11) % 20);
        g.beginPath();
        g.arc(bx, by, 2 + (i % 2), 0, Math.PI * 2);
        g.fill();
      }
      return;
    }

    if (id === GLOWSEED) {
      const pulse = 0.65 + 0.35 * Math.sin(t * 3 + x + y);
      glow(px, py, 32, 'rgba(127,224,195,0.9)', 0.5);
      const cx = px + TILE / 2;
      const cy = py + TILE / 2;
      g.fillStyle = '#3f7d70';
      g.beginPath();
      g.ellipse(cx, cy, 5, 8, -0.35, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = `rgba(190,255,236,${0.6 + pulse * 0.35})`;
      g.beginPath();
      g.ellipse(cx - 1, cy - 2, 2.5, 4, -0.35, 0, Math.PI * 2);
      g.fill();
      return;
    }

    if (id === LIFT) {
      const pulse = 0.6 + 0.4 * Math.sin(t * 2.4 + x * 0.9);
      glow(px, py, 38, 'rgba(159,245,210,0.9)', 0.5);
      g.fillStyle = 'rgba(109,196,164,0.42)';
      g.fillRect(px + 4, py + 4, TILE - 8, TILE - 8);
      const cx = px + TILE / 2;
      g.strokeStyle = '#3f9c78';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(cx, py + 28);
      g.lineTo(cx, py + 17);
      g.stroke();
      g.fillStyle = '#4db98c';
      g.beginPath();
      g.ellipse(cx - 5, py + 21, 5, 3, -0.5, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.ellipse(cx + 5, py + 24, 5, 3, 0.5, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = `rgba(255,255,255,${0.82 + pulse * 0.18})`;
      for (let p = 0; p < 5; p += 1) {
        const a = -Math.PI / 2 + (p / 5) * Math.PI * 2;
        g.beginPath();
        g.ellipse(cx + Math.cos(a) * 6, py + 15 + Math.sin(a) * 6, 4.5, 3.2, a, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = '#f4cf62';
      g.beginPath();
      g.arc(cx, py + 15, 3.2, 0, Math.PI * 2);
      g.fill();
      return;
    }

    if (id === GLOWCAP) {
      const pulse = 0.65 + 0.35 * Math.sin(t * 3 + x * 1.4);
      glow(px, py, 26, 'rgba(94,201,167,0.8)', 0.4);
      const cx = px + TILE / 2;
      g.fillStyle = '#e7f2c8';
      g.fillRect(cx - 2, py + 18, 4, 8);
      g.fillStyle = `rgba(94,201,167,${0.75 + pulse * 0.25})`;
      g.beginPath();
      g.ellipse(cx, py + 17, 11, 7, 0, Math.PI, 0);
      g.fill();
      g.fillStyle = 'rgba(235,255,246,0.8)';
      g.beginPath();
      g.arc(cx - 4, py + 14, 1.6, 0, Math.PI * 2);
      g.arc(cx + 4, py + 15, 1.4, 0, Math.PI * 2);
      g.fill();
      return;
    }

    if (id === CLOUDBED) {
      g.fillStyle = '#2c2d33';
      g.fillRect(px, py, TILE, TILE);
      g.fillStyle = '#3a3b43';
      g.fillRect(px, py + 2, TILE, 3);
      g.fillStyle = '#24252a';
      g.fillRect(px, py + TILE - 5, TILE, 4);
      return;
    }

    if (id === TURF) {
      g.fillStyle = '#58b368';
      g.fillRect(px, py, TILE, TILE);
      g.fillStyle = '#74d084';
      g.fillRect(px, py, TILE, 7);
      g.fillStyle = '#3d8a51';
      g.fillRect(px, py + TILE - 4, TILE, 4);
      g.strokeStyle = '#3f9456';
      g.lineWidth = 2;
      for (let i = 0; i < 3; i += 1) {
        const bx = px + 6 + hash(x, y, i) * 22;
        g.beginPath();
        g.moveTo(bx, py + 8);
        g.lineTo(bx + 1, py + 3);
        g.stroke();
      }
    } else if (id === LOAM) {
      g.fillStyle = '#7a5230';
      g.fillRect(px, py, TILE, TILE);
      g.fillStyle = '#664227';
      for (let i = 0; i < 4; i += 1) {
        g.fillRect(px + 4 + hash(x, y, i) * 22, py + 5 + hash(y, x, i + 2) * 22, 3, 2);
      }
      g.fillStyle = '#916441';
      g.fillRect(px + 3, py + 3, 4, 3);
    } else if (id === DRIFT) {
      g.fillStyle = '#d8c27a';
      g.fillRect(px, py, TILE, TILE);
      g.fillStyle = '#c0aa66';
      for (let i = 0; i < 6; i += 1) {
        g.fillRect(px + 3 + hash(x, y, i) * 25, py + 3 + hash(y * 2, x, i) * 25, 2, 2);
      }
      g.fillStyle = '#ead9a0';
      g.fillRect(px + 5, py + 25, 5, 2);
    } else if (id === PEBBLE) {
      g.fillStyle = '#8d939e';
      g.fillRect(px, py, TILE, TILE);
      g.fillStyle = '#a8aeb8';
      for (let i = 0; i < 3; i += 1) {
        g.beginPath();
        g.ellipse(px + 7 + hash(x, y, i) * 18, py + 8 + hash(y, x, i) * 17, 5, 4, i, 0, Math.PI * 2);
        g.fill();
      }
      g.strokeStyle = '#737984';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(px + 4, py + 26);
      g.lineTo(px + 12, py + 20);
      g.lineTo(px + 18, py + 25);
      g.stroke();
    }
    g.strokeStyle = 'rgba(0,0,0,0.12)';
    g.lineWidth = 1;
    g.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
  }

  function drawTiles(game, t) {
    const { world, camera } = game;
    const x0 = Math.max(0, Math.floor(camera.x / TILE) - 1);
    const y0 = Math.max(0, Math.floor(camera.y / TILE) - 1);
    const x1 = Math.min(world.width - 1, x0 + Math.ceil(VIEW.width / TILE) + 2);
    const y1 = Math.min(world.height - 1, y0 + Math.ceil(VIEW.height / TILE) + 2);
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const id = world.get(x, y);
        if (id === AIR) continue;
        const sx = x * TILE - camera.x;
        const sy = y * TILE - camera.y;
        drawBlock(id, sx, sy, x, y, t);
        if (id === GLOWSEED) {
          const age = world.seedAge(x, y);
          if (age >= 0) {
            const grow = Math.min(1, age / BLOOM_TIME);
            g.strokeStyle = 'rgba(159,245,210,0.85)';
            g.lineWidth = 2.5;
            g.beginPath();
            g.arc(sx + TILE / 2, sy + TILE / 2, 12, -Math.PI / 2, -Math.PI / 2 + grow * Math.PI * 2);
            g.stroke();
          }
        }
      }
    }
  }

  function drawGlowcaps(game, t) {
    // Glowcaps sit on the grass and need a soft halo under them.
    for (const cap of game.world.state.glowcaps) {
      if (game.world.get(cap.x, cap.y) !== GLOWCAP) continue;
      const sx = cap.x * TILE - game.camera.x;
      const sy = cap.y * TILE - game.camera.y;
      if (sx < -40 || sx > VIEW.width + 40 || sy < -40 || sy > VIEW.height + 40) continue;
      glow(sx, sy, 24, 'rgba(94,201,167,0.7)', 0.25 + 0.15 * Math.sin(t * 3 + cap.x));
    }
  }

  // ---------------------------------------------------------------- digger and aim

  function drawPlayer(game) {
    const b = game.player.body;
    const px = b.x * TILE - game.camera.x;
    const py = b.y * TILE - game.camera.y;
    const w = PLAYER.width * TILE;
    const h = PLAYER.height * TILE;

    g.fillStyle = 'rgba(0,0,0,0.18)';
    g.beginPath();
    g.ellipse(px + w / 2, py + h + 2, w * 0.55, 4, 0, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = '#f4d24f';
    g.fillRect(px, py, w, h);
    g.fillStyle = '#dcb63d';
    g.fillRect(px + w - 6, py + 10, 6, h - 10);
    g.fillStyle = '#f9e78f';
    g.fillRect(px + 2, py + 10, 3, h - 16);

    // Teal cap with a small brim.
    g.fillStyle = '#2fb7a8';
    roundRect(px - 3, py - 6, w + 6, 11, 4);
    g.fill();
    g.fillStyle = '#1d8c80';
    g.fillRect(px + (b.facing > 0 ? w - 1 : -4), py - 1, 5, 6);

    // Eyes and a satchel.
    g.fillStyle = '#27313a';
    g.fillRect(px + (b.facing > 0 ? w - 8 : 4), py + 13, 4, 4);
    g.fillStyle = '#b98a3f';
    g.fillRect(px + (b.facing > 0 ? 1 : w - 5), py + 27, 5, 9);
  }

  function drawAim(game, mouse) {
    const cell = game.cellAt(mouse.x, mouse.y);
    if (!game.player.reaches(cell.x, cell.y)) return;
    const sx = cell.x * TILE - game.camera.x;
    const sy = cell.y * TILE - game.camera.y;
    g.strokeStyle = 'rgba(255,255,255,0.82)';
    g.lineWidth = 2;
    g.setLineDash([5, 3]);
    g.strokeRect(sx + 1.5, sy + 1.5, TILE - 3, TILE - 3);
    g.setLineDash([]);
  }

  // ---------------------------------------------------------------- HUD

  function isleColor(isle) {
    if (isle > 50) return '#66dd88';
    if (isle >= 25) return '#f0b84b';
    return '#f26363';
  }

  function drawIcon(id, cx, cy, size) {
    const half = size / 2;
    if (id === GLOWSEED) {
      g.fillStyle = '#3f7d70';
      g.beginPath();
      g.ellipse(cx, cy, size * 0.18, size * 0.32, -0.35, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#b9ffe9';
      g.beginPath();
      g.ellipse(cx - 1, cy - 2, size * 0.08, size * 0.15, -0.35, 0, Math.PI * 2);
      g.fill();
      return;
    }
    g.fillStyle = BLOCKS[id].color;
    g.fillRect(cx - half, cy - half, size, size);
    g.fillStyle = 'rgba(255,255,255,0.18)';
    g.fillRect(cx - half, cy - half, size, 4);
    g.fillStyle = 'rgba(0,0,0,0.2)';
    g.fillRect(cx - half, cy + half - 4, size, 4);
    if (id === DRIFT) {
      g.fillStyle = '#c0aa66';
      for (let i = 0; i < 4; i += 1) g.fillRect(cx - half + 4 + i * 6, cy - 2 + (i % 2) * 6, 2, 2);
    }
    if (id === PEBBLE) {
      g.fillStyle = '#a8aeb8';
      g.beginPath();
      g.arc(cx - 5, cy - 3, 4, 0, Math.PI * 2);
      g.arc(cx + 6, cy + 5, 3, 0, Math.PI * 2);
      g.fill();
    }
  }

  function drawHud(game) {
    const { run } = game;
    const strip = g.createLinearGradient(0, 0, 0, 104);
    strip.addColorStop(0, 'rgba(9,19,29,0.62)');
    strip.addColorStop(1, 'rgba(9,19,29,0)');
    g.fillStyle = strip;
    g.fillRect(0, 0, VIEW.width, 104);

    g.textAlign = 'left';
    g.fillStyle = '#f7fffd';
    g.font = `bold 23px ${FONT}`;
    g.fillText(`Shards ${run.shards} / 6 · Isle ${Math.round(run.isle)}% · Time ${formatTime(run.time)}`, 22, 34);

    // Isle bar.
    const barX = 22;
    const barY = 46;
    const barW = 320;
    const barH = 12;
    g.fillStyle = 'rgba(0,0,0,0.42)';
    roundRect(barX, barY, barW, barH, 6);
    g.fill();
    g.fillStyle = isleColor(run.isle);
    const fill = Math.max(0, Math.min(1, run.isle / 100));
    if (fill > 0) {
      roundRect(barX + 1, barY + 1, Math.max(8, (barW - 2) * fill), barH - 2, 5);
      g.fill();
    }
    g.strokeStyle = 'rgba(255,255,255,0.25)';
    g.lineWidth = 1;
    roundRect(barX + 0.5, barY + 0.5, barW - 1, barH - 1, 6);
    g.stroke();

    g.fillStyle = 'rgba(235,248,255,0.86)';
    g.font = `15px ${FONT}`;
    g.fillText('Digging sinks the isle — plant Glowseeds to lift it', 22, 80);

    // Hotbar.
    const size = 60;
    const gap = 10;
    const total = HOTBAR.length * size + (HOTBAR.length - 1) * gap;
    const startX = (VIEW.width - total) / 2;
    const y = VIEW.height - 86;
    HOTBAR.forEach((id, i) => {
      const x = startX + i * (size + gap);
      g.fillStyle = i === run.slot ? 'rgba(25,58,55,0.9)' : 'rgba(10,20,24,0.66)';
      roundRect(x, y, size, size, 9);
      g.fill();
      g.strokeStyle = i === run.slot ? '#9ff5d2' : 'rgba(255,255,255,0.2)';
      g.lineWidth = i === run.slot ? 3 : 1.5;
      roundRect(x + 1, y + 1, size - 2, size - 2, 8);
      g.stroke();
      drawIcon(id, x + size / 2, y + size / 2 - 4, 30);
      g.fillStyle = 'rgba(255,255,255,0.75)';
      g.font = `bold 12px ${FONT}`;
      g.textAlign = 'left';
      g.fillText(String(i + 1), x + 7, y + 15);
      g.fillStyle = '#ffffff';
      g.font = `bold 15px ${FONT}`;
      g.textAlign = 'right';
      g.fillText(String(run.carried[id]), x + size - 7, y + size - 7);
    });

    if (run.message) {
      const alpha = run.messageAge > 5 ? Math.max(0, 1 - (run.messageAge - 5) / 2) : 1;
      g.globalAlpha = alpha;
      g.textAlign = 'center';
      g.font = `bold 19px ${FONT}`;
      g.fillStyle = 'rgba(0,0,0,0.55)';
      g.fillText(run.message, VIEW.width / 2 + 1, 117);
      g.fillStyle = '#f2fff9';
      g.fillText(run.message, VIEW.width / 2, 116);
      g.globalAlpha = 1;
    }
  }

  // ---------------------------------------------------------------- cards

  function shade(alpha = 0.62) {
    g.fillStyle = `rgba(7,14,23,${alpha})`;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  function centered(text, y, size, color, weight = '') {
    g.textAlign = 'center';
    g.font = `${weight ? `${weight} ` : ''}${size}px ${FONT}`;
    g.fillStyle = color;
    g.fillText(text, VIEW.width / 2, y);
  }

  function drawShardMark(cx, cy, size, color) {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(cx, cy - size);
    g.lineTo(cx + size * 0.7, cy);
    g.lineTo(cx, cy + size);
    g.lineTo(cx - size * 0.7, cy);
    g.closePath();
    g.fill();
  }

  function drawTitle(game, best) {
    shade(0.46);
    const panel = g.createLinearGradient(0, 90, 0, 630);
    panel.addColorStop(0, 'rgba(18,42,58,0.55)');
    panel.addColorStop(1, 'rgba(10,20,30,0.2)');
    g.fillStyle = panel;
    roundRect(150, 84, VIEW.width - 300, 552, 24);
    g.fill();
    g.strokeStyle = 'rgba(159,245,210,0.28)';
    g.lineWidth = 1.5;
    roundRect(150.5, 84.5, VIEW.width - 301, 551, 24);
    g.stroke();

    centered('SUNKISLE', 186, 84, '#f4fffb', 'bold');
    g.textAlign = 'center';
    g.font = `16px ${FONT}`;
    g.fillStyle = '#9ff5d2';
    g.fillText('T H E   S I N K I N G   I S L E', VIEW.width / 2, 214);

    drawShardMark(VIEW.width / 2 - 132, 250, 8, '#b678f0');
    drawShardMark(VIEW.width / 2 - 66, 250, 7, '#b678f0');
    drawShardMark(VIEW.width / 2, 250, 9, '#b678f0');
    drawShardMark(VIEW.width / 2 + 66, 250, 7, '#b678f0');
    drawShardMark(VIEW.width / 2 + 132, 250, 8, '#b678f0');

    centered('Dig deep. Keep it afloat.', 300, 30, '#bfe9dd', 'bold');
    centered('Every block you dig sinks the isle 1%.', 352, 20, '#f4e7cf');
    centered('Plant a Glowseed in any empty cell: in 6 seconds it blooms into a Liftbloom and lifts the isle 2%.', 382, 20, '#f4e7cf');
    centered('Dig out all 6 Sky Shards before the isle sinks.', 412, 20, '#f4e7cf');

    centered('A / D walk   ·   W or Space jump   ·   Left click dig   ·   Right click place   ·   1-4 pick a block   ·   P pause', 470, 17, 'rgba(235,248,255,0.82)');

    const pulse = 0.78 + 0.22 * Math.sin(game.run.time * 3 + 1);
    g.globalAlpha = pulse;
    centered('Press Space or click to start', 522, 26, '#ffe6a8', 'bold');
    g.globalAlpha = 1;
    if (best > 0) centered(`Best time ${formatTime(best)}`, 562, 18, 'rgba(235,248,255,0.8)');
    else centered('An island. Six shards. Every dig costs you.', 562, 17, 'rgba(235,248,255,0.65)');
  }

  function drawPaused(game) {
    drawHud(game);
    shade(0.5);
    centered('Paused', 320, 52, '#f4fffb', 'bold');
    centered('Press P or Space to go on', 372, 21, '#bfe9dd');
  }

  function drawWon(game, best) {
    shade(0.66);
    centered('All six Sky Shards!', 250, 62, '#f4fffb', 'bold');
    centered('The isle holds — for now.', 300, 24, '#9ff5d2');
    centered(`Time ${formatTime(game.run.time)}   ·   Isle ${Math.round(game.run.isle)}%   ·   ${game.run.dug} blocks dug`, 360, 24, '#f4e7cf');
    centered(`${game.run.placed} blocks placed   ·   ${game.run.bloomed} Liftblooms opened`, 396, 20, 'rgba(235,248,255,0.82)');
    if (best > 0) centered(`Best time ${formatTime(best)}`, 432, 20, 'rgba(235,248,255,0.72)');
    centered('Press Space to try a new isle', 500, 24, '#ffe6a8', 'bold');
  }

  function drawLost(game) {
    shade(0.66);
    centered(game.run.lostReason || 'The run is over', 268, 46, '#ffd8c9', 'bold');
    centered(`Shards ${game.run.shards} / 6   ·   Time ${formatTime(game.run.time)}   ·   Isle ${Math.round(game.run.isle)}%`, 332, 24, '#f4e7cf');
    centered(`${game.run.dug} blocks dug   ·   ${game.run.bloomed} Liftblooms opened`, 370, 20, 'rgba(235,248,255,0.8)');
    centered('Press Space to try a new isle', 446, 24, '#ffe6a8', 'bold');
  }

  // ---------------------------------------------------------------- frame

  /** Paint one whole frame for `game` in its mode; `best` is the best time kept (0 for none). */
  function draw(game, mouse, best) {
    const t = game.run.time;
    drawSky();
    drawHighClouds(game);
    drawCloudSea(game, t);
    drawTiles(game, t);
    drawPlayer(game);
    drawFrontClouds(game, t);

    const { run } = game;
    if (run.mode === MODE_PLAY) {
      drawAim(game, mouse);
      drawHud(game);
    } else if (run.mode === MODE_PAUSED) {
      drawPaused(game);
    } else if (run.mode === MODE_TITLE) {
      drawTitle(game, best);
    } else if (run.mode === MODE_WON) {
      drawHud(game);
      drawWon(game, best);
    } else if (run.mode === MODE_LOST) {
      drawHud(game);
      drawLost(game);
    }
  }

  return { draw, cloudTop };
}
