// SUNKISLE — The Sinking Isle: a 2D canvas voxel sandbox that is handed in from this file. The
// player mines a small floating island for six Sky Shards while every dug block costs the isle 1%
// of its height; planting Glowseeds grows Liftblooms that give 2% back. The game is plain static
// files under game/ (no build step, no library, no network request), so this program's whole job is
// to copy game/ and screenshots/ to the grader's /output and write /output/dossier.json with the
// vendored make.fun library. That dossier is the outline the judge reads, so the game's files each
// keep one clear job and are named for it.
//
// Play it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// SUNKISLE's own guard: never hand in a copy of the game folder without the page that boots it.
const page = join(here, 'game', 'index.html');
if (!existsSync(page)) {
  throw new Error('SUNKISLE: game/index.html is missing; the static game folder is incomplete');
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one over 256 KiB; more than
// 993 files in game/ or 48 MiB of game files, in all, or a path under game/ over 1000 bytes).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
