# Tank Battle — Battle City integration

## Selected upstream

- Repository: https://github.com/feichao93/battle-city
- Inspected ref: `master` (upstream package version `0.4.0`)
- Stack: TypeScript, React 19, PixiJS 8, Zustand, Vite and Vitest.
- License: MIT for the upstream software code; see
  [src/games/tank/THIRD_PARTY_NOTICES.md](src/games/tank/THIRD_PARTY_NOTICES.md).

## Integration direction

The current `src/games/tank/tank-game.tsx` is a turn-based artillery duel. It is
not a Battle City implementation. The selected upstream is a full standalone
application with its own hash router, persistent Zustand store, Pixi renderer,
fixed-step simulation, audio manager, stage selector, editor and optional LAN
relay. It cannot safely be mounted as a single drop-in React component.

The port must preserve the upstream simulation/rendering boundary while replacing
its standalone navigation and presentation with the Lamma game shell.

## Planned phases

1. Port the deterministic engine, stage data, renderer and input layer into an
   isolated `src/games/tank/battle-city/` namespace. Keep upstream file
   provenance clear and retain the MIT notice.
2. Build a Lamma-owned React wrapper with Arabic UI, stage selection, pause and
   restart flows, plus accessible touch controls for mobile and keyboard/gamepad
   controls where supported.
3. Connect the wrapper to the existing `Mode` contract and game sound/progress
   lifecycle without importing the upstream standalone router or LAN server.
4. Add engine and integration tests, then run the repository CI checks before
   merging.

## Asset review gate

Do not copy or redistribute upstream image/audio assets until their provenance
and individual licensing are verified. The repository's MIT license covers the
licensed software, but does not by itself clear third-party game artwork or
audio. Prefer independently recreated pixel-art assets or assets with explicit
redistribution permission where provenance is unclear.

## Current status

This file records the integration decision and review requirements only. It does
not claim that the game has been ported or that the current game has been
replaced.
