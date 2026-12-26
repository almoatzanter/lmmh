# Lamma UI refresh

This update is a visual-only refresh of the existing Arabic RTL home screen.

## Changed
- Refined the warm, playful color palette and page background.
- Added softer surfaces, clearer active navigation, and a more polished offline status pill.
- Improved the hero section, typography, buttons, category filters, game cards, and install banner.
- Added hover/focus feedback and responsive refinements for tablet and mobile widths.

## Intentionally unchanged
- Game rules and gameplay components.
- Local multiplayer / computer modes.
- Offline/PWA setup and service worker logic.
- Routing, search, favorites behavior, and install flow.

## Verify locally
Run `npm install`, then `npm run lint`, `npm run test`, and `npm run build`.


## Local progress update

- Favorites now persist on the current device.
- The home screen shows locally stored play counts and three simple achievements.
- No account, server, analytics endpoint, or network dependency was added.
- If browser storage is unavailable, games remain playable and the progress panel simply cannot retain changes.

- Progress counts started rounds (including the shared new-round button), not wins or unfinished match results.
- Game card illustrations are recovered originals, compressed to WebP and cached with the hero before showing offline readiness.
