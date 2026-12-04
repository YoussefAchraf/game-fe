---
feature: game
title: Game modal
status: in-progress
since: -
task: 021
summary: The "Pingu sauve la planete" game opens in a modal on the first page load and from the "Game" nav links.
routes: /game.html [public] (shown in the index.html modal on every route)
---

# Game modal

## Overview

`game.html` (next to `index.html`) is a self-contained browser game. `index.html` declares a separate
`<div id="game-modal">` OUTSIDE the React root: a native `<dialog>` with a close button and an iframe of
`/game.html`. The modal opens on every full page load; the visitor closes it with the close button, Escape
or a click on the backdrop, and reopens it from the "Game" / "Jeu" link of the site header (public shell),
the sidebar or the bottom navigation (signed-in shell). The game keeps its progress in localStorage (same
origin); the iframe is unloaded on close so its music stops.

## Screens & states

| Screen (route) | States designed | Notes |
|---|---|---|
| every route (modal) | open on load, closed, reopened | Full screen on phones, centred window (max 1200 x 860) from tablet. Title and close label follow `<html lang>` (FR / EN). |
| `/game.html` | the game itself | Works on its own too; its "Quit" button cannot close a tab it did not open (browser rule). |

## API usage

None. The game makes no network calls.

## Build & security

- Dev: Vite serves `game.html` as is.
- Build: `gamePage()` in `vite.config.ts` writes `dist/game.html` with the inline `<style>`, every inline
  `<script>` and `style=""` attributes moved to hashed files in `dist/assets/` (order and global scope kept),
  because the site CSP allows same-origin files only (`script-src 'self'; style-src 'self'`). The build
  fails if any inline code is left.
- Framing: `frame-ancestors 'self'` and `X-Frame-Options: SAMEORIGIN` (nginx
  `docker/nginx/security-headers.conf`; Render static site headers in the workspace Terraform) so only this
  site can frame its pages.

## Code map

| Part | Files |
|---|---|
| Game page | `game.html` |
| Modal markup | `index.html` (`#game-modal`) |
| Modal logic | `src/shared/lib/gameModal.ts` (`mountGameModal`, `openGame`), called from `src/main.tsx` |
| Styles | `src/styles/gameModal.css` |
| Nav links | `src/layouts/PublicShell/PublicShell.tsx`, `src/layouts/AppShell/AppShell.tsx` |
| i18n | `src/shared/i18n/locales/{en,fr}/common.json` (`nav.game`, `nav.gameOpen`) |
| Build | `vite.config.ts` (`gamePage()`) |

## State & caching

No query state. Nav links dispatch the `game:open` window event; the modal listens to it.

## Testing

`src/shared/lib/gameModal.test.ts`: opens on load outside `#root`, close unloads the game, reopen from
`openGame()` in the page language, missing markup is ignored. Run `npm test`.
