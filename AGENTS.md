# Agent Instructions — Poo Dash!

## What this is

A two-player browser racing game for 4-year-olds. Two characters jump over poo obstacles
in parallel horizontal lanes. First to the finish wins. Ships as a single self-contained
`poodash.html` with no server or internet required at runtime.

## Essential commands

| Command | Purpose |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Dev server at localhost:5173 |
| `npm test` | Unit tests (vitest) — must pass before any commit |
| `npx tsc --noEmit` | Type check — must pass before any commit |
| `npm run build` | Production build -> `dist/poodash.html` |

All three checks (tsc + test + build) must be green before finishing any task.

## Architecture

```
src/
  main.ts              # Phaser game config, scene registry
  config.ts            # All tunable constants + charProgressX()
  scenes/
    BootScene.ts        # Preloads all assets; generates procedural textures
    MenuScene.ts        # Title screen + Play button
    CountdownScene.ts   # 3...2...1...GO! animation
    RaceScene.ts        # Main gameplay — owns all runtime state; handles in-place victory
  objects/
    Player.ts           # Sprite + state machine (run/jump/squish/celebrate)
    ObstaclePool.ts     # Object pool for poo sprites
    Crown.ts            # Bouncing crown above the leading player
  systems/
    InputManager.ts     # Key bindings + localStorage persistence
    ObstacleSpawner.ts  # Seeded deterministic obstacle sequence
    RaceController.ts   # Progress, speed, penalty, soft cap, finish detection
  ui/
    ProgressBar.ts      # Per-lane progress bar (Phaser Rectangle, no DOM)
    ControlsOverlay.ts  # In-game key rebinding UI
    formatKey.ts        # Pure function: KeyboardEvent.code -> display string
```

## Key constraints

- **Single HTML output**: everything (code + assets) must be bundled into one file via
  `vite-plugin-singlefile`. Do not add network fetches or external CDN references.
- **No mobile**: keyboard-only by design (Left Shift = P1, Right Shift = P2).
- **1920x1080 logical resolution**, Phaser Scale FIT mode.
- **Relative character X**: `charProgressX(myProgress, opponentProgress)` encodes the
  gap between players, not absolute distance — so poo penalties are always visible.

## What NOT to do

- Do not add `localStorage` access outside `InputManager`.
- Do not split the Vite bundle into multiple chunks.
- Do not add any runtime network requests.
- Do not add mobile/touch controls.
- Do not add a backend, database, or any server-side component.
