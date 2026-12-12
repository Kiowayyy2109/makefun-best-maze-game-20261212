# The Batik Labyrinth

[![make.fun competition](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/Kiowayyy2109/makefun-best-maze-game-20261212/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/Kiowayyy2109/makefun-best-maze-game-20261212/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

Entry for the make.fun bounty [Make the best maze game](https://make.fun/bounty/best-maze-game-20261212-1200).

You are the cartographer of a living batik cloth. Every corridor you walk is
dyed into the cloth map beside the maze, so the map literally fills with
kawung and parang motif as you go. Collect **3 golden canting** (the wax
tools of batik makers) to melt the seals on the **Dawn Gate**, dodge the
shadow guards who send you back to your last checkpoint with a time penalty,
and finish each of the three cloths — Kawung Dawn, Parang Current and Mega
Mendung — against the clock. Every run is timed and counted: time, steps,
canting, cloth-map percentage, catches and hints all show in the HUD.

## How to play

- Walk: **WASD / arrow keys**, or **click a corridor** to walk there.
- **H** — golden-thread hint toward the next canting (costs +10s).
- **M** — mute the synthesized gamelan. **R** — restart the run.
- Each canting dyes a new checkpoint; a guard catch costs +5s and sends
  you back to it. The Dawn Gate opens only with all 3 canting.

## Run it

Static files, zero dependencies, no network requests. Serve `game/` with any
static server, or from this repository:

```sh
node serve.ts        # http://localhost:8080
```

Hand-in (writes `out/dossier.json` with the vendored kit library):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

All art is procedural canvas drawing (kawung petals, parang diagonals,
indigo-and-gold palette) and all sound is synthesized WebAudio gamelan —
no external assets. Source is split by job under `game/src/`: `config.js`,
`random.js`, `maze.js` (generation + pathfinding), `world.js` (rules),
`render.js` (batik drawing + cloth map), `audio.js`, `input.js`,
`shots.js` (screenshot scenes), `main.js` (wiring).

License: MIT (see `LICENSE`).
