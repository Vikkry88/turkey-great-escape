# 🦃 Turkey's Great Escape — make.fun turkey-run-game-01

[![make.fun](https://img.shields.io/badge/make.fun-turkey--run--game--01-orange)](https://make.fun/bounty/turkey-run-game-01)
[![3D](https://img.shields.io/badge/3D-Three.js%20r186-blue)](https://threejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**Thanksgiving is coming — and YOU are the main course.** A complete 3D turkey
escape game built with Three.js: outrun the farmer from the farmyard, through
the barn and the farmhouse kitchen, and reach the woods 1,500 m away.

## Play it

Serve `game/` with any static server and open it in desktop Chrome:

```bash
node serve.ts        # then open http://localhost:8080
```

No build step, no network requests at runtime — every file the game loads
lives under `game/`.

## How to play

| Key | Action |
| --- | --- |
| ◀ ▶ / A D / mouse | Steer left and right |
| SPACE / W / ↑ | Jump fences, pumpkins and crates |
| SHIFT / click | Dash (brief speed burst, buys distance) |
| H | Hide behind a hay bale — the farmer loses your trail |
| P | Pause |
| ENTER / click | Start · R — run again |

## The game

- **The farmer chases you** with real pursuit AI: PATROL → SEARCH → CHASE →
  CORNER. Every hit lets him close in; every corn cob, dash and hide buys
  you distance. If the gap closes to nothing, you are **CAUGHT**.
- **Three stages that grow harder:** the farmyard (fences, pumpkins, puddles),
  the barn (hay bales to hide in), the farmhouse kitchen (a glowing oven and
  a carving knife sliding across the floor). Speed and hazard density rise
  with every stage.
- **Pickups:** corn (+50), golden corn (+150), near-miss bonuses (+25),
  stage bonuses (+200), escape bonus (+1000).
- **Feel:** screen shake on hits, squash-and-stretch turkey, speed FOV kick
  on dash, synthesized gobbles / flaps / shouts / oven sizzle via WebAudio
  (no audio files), falling autumn leaves, golden-hour light.
- **HUD:** score, distance, best, lives (♥), stage, speed, farmer proximity
  alert meter, progress bar to the woods, minimap, controls hint.
- **Screens:** title, pause, CAUGHT and ESCAPED end screens, restart with R.

## Layout

```
game/
  index.html            page + HUD DOM + import map for three.js
  style.css             autumn HUD styling
  vendor/three.module.min.js   Three.js r186 (vendored, minified)
  src/
    config.js           tuning, stages, scores, palette, seeded RNG
    input.js            keyboard + mouse input
    audio.js            synthesized WebAudio sounds
    turkey.js           procedural low-poly turkey + run animation
    farmer.js           procedural farmer + pursuit AI states
    world.js            farm, barn, kitchen, woods + spawning
    hud.js              HUD, minimap, toasts, overlays
    shots.js            deterministic screenshot staging (?shot=…)
    main.js             boot, loop, chase camera, collisions, scoring
main.ts                 hand-in program (copies game/ + screenshots/, writes dossier.json)
vendor/makefun-game.ts  kit library, unchanged
```

## Competition

Entry for [turkey-run-game-01](https://make.fun/bounty/turkey-run-game-01)
on make.fun — *Make the best turkey escape game*, $250 prize pool, top 20 paid.
Built in a fresh session after the competition opened, 27 November 2026.

## License

MIT — see [LICENSE](LICENSE).
