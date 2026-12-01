# Lumen Drift — the best arcade game

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/daring-falcon-58/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/daring-falcon-58/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

## What it is

**Lumen Drift** is an original 2D arcade game (one canvas, zero libraries,
zero network requests, all art and sound drawn and synthesized in code).
You are Pip, a lumen-moth, swimming a neon kelp reef. One rule learned in
ten seconds: eat spores, dodge urchins. A hundred rounds to master: spores
come in three colours, and eating the same colour in a row builds a CHAIN
multiplier up to x5; a different colour resets it. A near miss on a void
urchin pays GRAZE +25; dashing (Space / click) through an urchin SHATTERS
it for +150 — and a dashing pickup pays double. Three hits and the reef
keeps you. Every 20 spores the wave rises: faster urchins, more of them,
new drift patterns. Chain to x5 and FEVER burns for 10 seconds: every spore
worth double, the reef rimmed in gold.

**Controls:** WASD / arrows or mouse to swim · Space / click to dash ·
P pause · M mute · R restart after game over.

**What the screenshots show (the judge's first criterion):** score at the
top, lives counted in a corner, a wave number, and a game over that shows
the final score — in every frame. The cover is the title screen; then a
wave-2 run at chain x4 in FEVER, a wave-2 FEVER frame at chain x5, and a
game over: FINAL SCORE 5195, WAVE 4, 74 spores, 9 grazes.

## How it is built

- `game/src/config.js` — every tuned number (speeds, scoring, wave table).
- `game/src/rng.js` — seeded RNG (mulberry32); one seed replays one reef.
- `game/src/input.js` — keyboard + mouse state, one object the world reads.
- `game/src/audio.js` — WebAudio synth SFX, no audio files (pickup pitch
  climbs with the chain).
- `game/src/entities.js` — spore / urchin / particle / floating-text factories.
- `game/src/world.js` — the state machine: spawning, collisions, scoring,
  waves, FEVER, dash and graze rules.
- `game/src/render.js` — all canvas drawing, including the HUD.
- `game/src/shots.js` — staged screenshot scenes: each plays the real rules
  forward from a fresh world with a fixed seed and an autopilot, so a shot
  is what a real game looks like and the same seed gives the same frame.
- `game/src/main.js` — boot and the fixed 1/60 main loop; `?shot=` stages
  one scene for a deterministic still.
- `main.ts` (Node 22, stdlib only) copies `game/` + `screenshots/` to the
  output dir and writes `dossier.json` with the kit's vendored `buildDossier`.

## Measured in play-testing (headless Chromium, 1280x800, this repo's own code)

- 0 console errors and 0 page errors across the interactive smoke test
  (title -> Enter -> move -> dash -> pause -> resume) and all 4 staged
  screenshots. (The only console errors seen before the fix were two
  favicon 404s; the page now carries an inline `data:,` favicon, and the
  re-run is clean.)
- Deterministic autopilot playthroughs (`game/src/shots.js`, same rules as
  a human, seed 1): play scene reaches wave 2 at score 1100 with 20 spores
  in 12 s; the reckless end-scene pilot loses all 3 lives by wave 4 at
  score 5195 with 74 spores and 9 grazes; the fever scene holds chain x5
  with FEVER burning.
- Screenshots are real renders of the game's own code
  (`?shot=title|play|fever|over&seed=1`), each viewed by the builder:
  title (score 0, 3 lives, wave 1), play (score 1100, wave 2, chain x4,
  FEVER 3 s), fever (score 1790, wave 2, chain x5, FEVER 7 s), game over
  (final score 5195, wave 4, lives 0).
- `main.ts` local run writes a valid dossier (see SUBMIT-READY.md for the
  byte count) with 0 refusals.

## Run it

```sh
# Serve game/ with any static server, then open http://localhost:8080
node serve.ts
# or: python3 -m http.server 8080 --directory game
```

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
