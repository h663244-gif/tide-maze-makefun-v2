[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/h663244-gif/tide-maze-makefun-v2/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/h663244-gif/tide-maze-makefun-v2/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

# Tide Maze

The maze floods. Beat the tide to the coral gate.

Tide Maze is an original 2D canvas maze game in five levels. Each maze is
generated with Prim's algorithm from a fixed seed, with extra loop openings
so a wrong turn is rarely a dead end — but the tide is the real enemy.
Low corridors (marked with a pale water sheen) flood on a repeating cycle:
shimmering sand warns the tide is rising, then the corridors run deep and
every step there costs air. Cross them at low tide, or pay for the shortcut.

## How to play

- The maze is fully visible on the left. The glowing coral square marked
  EXIT is the way out.
- The chart in the right-hand panel starts dark and fills in only where
  you have swum. The exit glows on the chart once you have charted it.
- Your run is timed and counted from your first step: time, moves, pearls,
  tide clock, air and chart percentage are always visible in the top bar,
  with a tide-progress bar underneath.
- Pearls are worth collecting: each one gives back 2 seconds.
- Currents (arrows) push you one extra cell in their direction.
- Whirlpools teleport you to their partner — a shortcut that costs
  4 seconds and 5 air.
- Deep water costs 8 air per step; dry sand restores 4. Run out of air
  and the level restarts. The Hint button shows the route for +5 seconds.
- Levels get harder for a reason: bigger mazes, faster tides, more
  floodable corridors, more pearls, currents and whirlpools.

## Controls

- Arrow keys or WASD: swim one cell (instant movement).
- Click any open sand square: the diver swims the shortest route there.
- On-screen direction pad: tap to swim.
- R: restart the level. P: pause. H: hint. Sound toggle in the side panel.

## Features

- Prim's-algorithm generation with seeded levels and loop openings
- Tide cycles with flood warning, deep-water air cost and a tide clock
- Pearls, currents and paired whirlpools that change the route
- A chart that fills as you explore, with an explored percentage
- Timed, counted runs across 5 levels, with win and out-of-air screens
- WebAudio oscillator sounds only; no libraries, no network requests

## Screenshots

The four screenshots in `screenshots/` are real renders of this game's own
code in headless Chrome at 1280x720: the start scene, a mid-run scene, a
high-tide scene with flooded corridors, and the win screen. They were
captured with a CDP script outside this repository driving a local static
server, using deterministic `?shot=start|play|tide|win` staging that drives
the real world forward with the real step function.

## Running the hand-in

`main.ts` at the repository root copies `game/` and `screenshots/` to the
output directory and writes `dossier.json` with `buildDossier` from
`vendor/makefun-game.ts`:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

To play locally, serve `game/` with any static server and open
`game/index.html` in desktop Chrome.
