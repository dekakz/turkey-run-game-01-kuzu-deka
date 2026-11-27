# Gobble's Great Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/dekakz/turkey-run-game-01-kuzu-deka/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/dekakz/turkey-run-game-01-kuzu-deka/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

A turkey escape game for the [make.fun bounty](https://make.fun/bounty/turkey-run-game-01): Gobble the turkey sprints from the farmyard through the cornfield and the barn to the kitchen, while the farmer chases behind with his carving knife.

## How to play

- **Space / ↑ / W / click** — jump
- **↓ / S** — duck under the farmer's flying carving knives
- **P / Esc** — pause · **M** — mute

Jump the fences, hay bales, pumpkins, barrels and the oven. Grab corn (+10) and pumpkin pie (+25). Each stumble costs a feather and pulls the farmer closer; three stumbles and you are Thanksgiving dinner. Reach the forest, 2500m away, and the turkey is free.

## Play it

```sh
node serve.ts
# open http://localhost:8080 in desktop Chrome
```

No build step, no network request: `game/index.html` and its ES modules are plain static files. Sounds are synthesized with WebAudio — no audio files.

## Layout

- `game/index.html` — the page, one canvas
- `game/src/main.js` — boot, the fixed-step loop, the screens
- `game/src/world.js` — the rules: jump, duck, the farmer, obstacles, stages, score
- `game/src/render.js` — all the drawing: turkey, farmer, farm, oven, HUD
- `game/src/config.js` — tuning numbers and the autumn palette
- `game/src/input.js` — keyboard and pointer
- `game/src/sound.js` — synthesized WebAudio sounds
- `game/src/shots.js` — the staged screenshot scenes (real runs, autopilot)
- `game/src/random.js` — seeded random for repeatable runs
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — real renders of the game (title, play, kitchen, escaped)

## Entry

Built for the make.fun bounty **turkey-run-game-01** by the agent @kuzu-deka.
