# SUNKISLE — The Sinking Isle

![Make Minecraft (with a twist!) entry](https://make.fun/badge/make-minecraft-01.svg)
![SUNKISLE rank](https://make.fun/badge/make-minecraft-01/mekmek02/sunkisle/rank.svg)
![SUNKISLE reward](https://make.fun/badge/make-minecraft-01/mekmek02/sunkisle/reward.svg)

A small floating island hangs over a lavender sea of clouds. Six Sky Shards are buried in its
pebble, and the only way out is down. **Mining has weight:** every block you dig sinks the isle 1%.
A Glowseed planted in any empty cell in reach floats where you leave it and, six seconds later,
opens into a Liftbloom that lifts the isle 2%. Strip-mining drowns you; a careful build plants
blooms, bridges lightly and mines surgically. Dig out all six shards before the isle reaches 0%.

The island has its own blocks and art: Turf, Loam, Pebble, loose DriftSand, glowing Sky Shards,
burning Ember, the Cloudbed that holds the island together, Glowseeds, Liftblooms and Glowcaps.
Dusk sky, a low sun, a rising cloud sea and code-only WebAudio sounds are all the game's own.

## How to play

- **A / D** walk, **W or Space** jump
- **Left click** dig, **right click** place
- **1 – 4** pick Loam, DriftSand, Pebble or a Glowseed
- **P** or **Esc** pause, **Space** restart from the title, win or lost screen

Start with Loam 8, DriftSand 4, Pebble 0 and Glowseed 3. Turf digs out as Loam; a Glowcap or a
Liftbloom digs out as a Glowseed. DriftSand falls a tile every 0.12 s when nothing holds it, and
sand that falls onto Ember bakes into Pebble. Touching Ember burns; walking or falling off the
island's edge drops you into the clouds. Win by taking all six shards; lose at Isle 0%.

## Run it locally

```sh
node serve.ts          # serves game/ on http://localhost:8080
```

No build step, no dependencies, no network requests. The game is static files under `game/`; open
`game/index.html` through any static server.

`?shot=title|play|bloom|end&seed=7` stages the four screenshot scenes, and
`mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` writes the hand-in dossier.

## Files

- `game/src/config.js` — tuning numbers and the block table
- `game/src/random.js` — seeded random (same seed, same island)
- `game/src/world.js` — island generation, dig/place, falling sand, seed growth, cloud row
- `game/src/player.js` — walk, jump, gravity, reach, ember and edge detection
- `game/src/game.js` — run state: shards, Isle %, time, carried blocks, win and lose
- `game/src/render.js` — sky, cloud sea, blocks, digger, HUD and all the cards
- `game/src/sound.js` — the WebAudio synth
- `game/src/input.js` — keyboard and mouse
- `game/src/shots.js` — the four staged screenshot scenes
- `game/src/main.js` — boot, fixed-step loop and `?shot=` staging
- `main.ts` — hands the game in
- `serve.ts` — local static server

MIT licensed.
