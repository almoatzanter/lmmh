# Tank Battle — Battle City-style replacement

## Product decision
The previous artillery duel has been removed from the Tank Battle screen. The new game is a self-contained, offline, top-down arcade tank battle built for Lamma's existing React `Mode` contract. It does not copy upstream graphics, audio, or game code.

## Implemented
- Pixel-art canvas battlefield with destructible brick walls and steel barriers.
- Player tank movement, aiming by direction, projectile firing and collision handling.
- Enemy tank spawning and basic AI movement / firing.
- Base defence, lives, score, enemy counter and victory / defeat states.
- Three selectable battlefield layouts.
- Keyboard controls, mobile touch D-pad and fire button.
- Local two-player controls on the same device.
- Arabic game HUD and responsive dark arcade presentation.
- Existing shared Lamma audio and result-sound hooks.

## Controls
- Player 1: arrow keys or WASD; Space / Enter to fire.
- Player 2 (local mode): I/J/K/L; U to fire.
- Mobile: on-screen directional pad and fire button.

## Source and licensing
The selected reference project remains https://github.com/feichao93/battle-city. Its MIT notice is retained in `src/games/tank/THIRD_PARTY_NOTICES.md` as a record of the reviewed reference. The current Lamma implementation is independently written and uses original canvas-drawn visuals; it does not bundle upstream assets or claim to be a direct source port.

## Validation still required
Run the repository CI checks (tests, TypeScript, production build), then inspect the game in the Lovable preview on desktop and mobile. Do not treat this PR as deployed until the hosting deployment is confirmed.
