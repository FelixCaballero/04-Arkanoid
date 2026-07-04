# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project goal

Build a playable Arkanoid game using **HTML, CSS, and vanilla JavaScript only — zero
dependencies** (per `README.md`). No frameworks, no npm packages, no build step. As of now the
game is **not yet implemented** — only assets exist.

## Project state

This repository currently contains only extracted game assets — there is no game code,
`index.html`, `package.json`, or build tooling yet. When asked to build the game, you are
starting from scratch; treat the contents of `assets/` as the art/audio resources to build
against, and keep everything plain HTML/CSS/JS with no dependencies, consistent with the
zero-dependency constraint in `README.md`.

Note: `assets/` contains a nested `assets/assets/` directory plus a `__MACOSX/` folder and
`.DS_Store` files — these are artifacts of unzipping a macOS-created archive, not part of the
actual asset set. Ignore `__MACOSX/` and `.DS_Store` entirely; the real files live under
`assets/assets/`.

## Assets

- `assets/assets/spritesheet-breakout.png` — 559x337 sprite sheet (paddle, ball, colored blocks,
  colored explosion animations).
- `assets/assets/spritesheet.js` — plain browser JS (no imports/exports, no build step) that
  defines sprite coordinates and loads/draws from the sheet via Canvas 2D:
  - `SPRITES` — pixel rects (`sx, sy, sw, sh`) for `paddle`, `ball`, and `blocks.<color>` for
    colors `gray, red, yellow, cyan, magenta, hotpink, green`.
  - `EXPLOSION_FRAMES` — per-color 4-frame explosion animations (same color set as blocks), and
    `EXPLOSION_DURATION` (150ms) for total animation length.
  - `loadSpritesheet(cb)` — loads `assets/spritesheet-breakout.png` (path is relative to the
    HTML page, i.e. expects to be served from inside `assets/`) into an offscreen canvas, then
    invokes `cb`. Safe to call multiple times before load completes; queues callbacks.
  - `drawSprite(ctx, name, x, y, w, h)` — draws a named sprite scaled into `x,y,w,h`. For blocks,
    pass `name` as `"block_<color>"` (e.g. `"block_red"`), which maps to `SPRITES.blocks[color]`.
  - `drawFrame(ctx, frame, x, y, w, h)` — draws a single explosion frame object directly (used
    for stepping through `EXPLOSION_FRAMES[color]`).
- `assets/assets/sounds/ball-bounce.mp3`, `assets/assets/sounds/break-sound.mp3` — sound effects
  for ball-paddle/wall bounces and block breaks, respectively.

## Working in this repo

- No build/lint/test commands exist yet, and per the zero-dependency goal, none should be
  introduced (no bundlers, no test frameworks requiring npm installs) unless the user explicitly
  asks for one. The game should run by opening/serving plain HTML/JS files in a browser.
- Since `spritesheet.js` uses plain global functions/consts with no module system, keep new game
  code consistent with that style (plain `<script>` tags, globals or simple namespacing) rather
  than introducing ES modules or a bundler, unless the user asks otherwise.
- Once real game files exist, update this section with the actual way to run/serve the game
  (e.g. which HTML file to open) and any dev workflow that emerges.
