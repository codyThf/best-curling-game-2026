# Granite & Ice — Club Curling

[![Competition](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/c/best-curling-game-20261228-2125)
[![Rank](https://make.fun/badge/best-curling-game-20261228-2125/codyThf/best-curling-game-2026/rank.svg)](https://make.fun/c/best-curling-game-20261228-2125)
[![Reward](https://make.fun/badge/best-curling-game-20261228-2125/codyThf/best-curling-game-2026/reward.svg)](https://make.fun/c/best-curling-game-20261228-2125)

An original, offline-capable HTML5 curling club game built for the [make.fun Best Curling Game bounty](https://make.fun/c/best-curling-game-20261228-2125).

## Features

- **Authentic top-down curling sheet**: pebbled glacial ice with overhead club lighting, beveled walnut & slate bumper boards, stone waiting racks, regulation hog/tee/back/center lines, and inlaid 12-ft / 8-ft / 4-ft / button house rings.
- **Believable curl physics**: fixed-timestep integration with velocity-dependent late-slide curl bite, in-turn/out-turn handle spin, sweeping friction reduction and line straightening, elastic granite-on-granite takeouts with spin transfer, and hog/back/side-out rules.
- **Official match rules**: 4-end / 6-end / 8-end club matches, 5-rock Free Guard Zone enforcement (with automatic guard restoration on violation), hammer rotation, blank-end retention, and live pin-distance caliper measurement.
- **Tactical AI Skip & 2P Local**: play solo against an AI Skip (Club / Provincial / Master) that evaluates draws, guards, takeouts, and active sweeping, or pass-and-play locally with two teams (Thistle Red vs Fjord Gold).
- **Tactile sweeping & procedural audio**: hold `Space` or scrub the mouse to sweep with crossed brooms, shimmering frost particles, and glowing warmed ice brush trails; Web Audio API generates ice slide rumble, broom swishes, and granite clack transients with zero external assets.

## Controls

| Action | Mouse / Keyboard |
| --- | --- |
| Aim skip broom | Move or drag over the ice |
| Adjust weight | Scroll wheel, click weight gauge, `W`/`S`, or `↑`/`↓` |
| Flip curl turn | Click `IN`/`OUT`, or press `Q`/`E`/`T` |
| Quick presets | `1` Guard, `2` Draw, `3` Takeout |
| Deliver stone | Click `THROW` or press `Enter` (or click the delivery zone) |
| Sweep ice | Hold `Space`, press `←`/`→`, or scrub mouse side-to-side during slide |
| Mute / Pause / New | `M` / `P` / `R` |

## Run Locally

Zero dependencies and zero external network requests. Serve `game/` with Node 22:

```bash
node serve.ts
```

Then open `http://localhost:8080` in Chrome.

To produce the hand-in output directory locally:

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Architecture

- `game/index.html` & `game/styles.css` — Club scoreboard frame, tactile rail, and responsive layout.
- `game/src/constants.js` — Sheet geometry, team palettes, rules config, and physics parameters.
- `game/src/random.js` — Seeded deterministic PRNG (`mulberry32`) for ice pebble, granite grain, and AI variance.
- `game/src/physics.js` — Fixed-timestep stone dynamics, curl acceleration, sweeping heat, collisions, and path prediction.
- `game/src/curling-rules.js` — Match flow, Free Guard Zone validation, hammer rotation, and caliper end scoring.
- `game/src/ai-skip.js` — Candidate shot generator and house evaluator with active AI sweeping decisions.
- `game/src/audio.js` — Procedural Web Audio synthesizer (ice rumble, broom swish, granite clacks, end bell).
- `game/src/textures.js` — Offscreen canvas baking for pebbled ice, walnut boards, and speckled granite stones.
- `game/src/ice-renderer.js` — Rink rendering, persistent brush trails, curl preview arcs, animated brooms, particles, and calipers.
- `game/src/hud.js` — Club hanging scoreboard, hammer icon, end-by-end matrix, control rail, and measurement overlays.
- `game/src/input.js` — Unified pointer, wheel, and keyboard input handler.
- `game/src/shots.js` — Deterministic showcase scene presets generated through the real physics loop.
- `game/src/game.js` — Orchestration loop, state machine, effects, and telemetry.
- `game/src/main.js` — Application bootstrapper.

## License

MIT License — see [LICENSE](./LICENSE).
