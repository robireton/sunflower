# AGENTS.md

Static single-page canvas animation (phyllotaxis "growing sunflower"). Vanilla HTML/CSS/JS only: no package manager, no build, no tests, no CI, no dependencies.

## Running / verifying

There is no build, lint, or test command. To view the page, serve the repo over HTTP — `sunflower.html` loads `sunflower.js` with `type="module"`, which fails under `file://` (CORS):

```sh
npx http-server -p 1248 -c-1 # then open http://localhost:1248/sunflower.html
```

`test/smoke.mjs` is a DOM-stubbed smoke test for the wiring and animation logic — run `node test/smoke.mjs` from the repo root. It stubs `globalThis.document`/`window` (rAF, `performance.now`, fake 2D context, `matchMedia`, dpr 2) before importing `sunflower.js`.

## Structure

- `sunflower.html` — the only page; a 640×640 (logical CSS px) canvas, a 0–1 slider, and 4 playback buttons.
- `sunflower.js` — the whole app: `Sunflower` class first, then top-level DOM/event wiring. Keep the class above the wiring (classes aren't hoisted; the old `DOMContentLoaded` wrapper masked this). No wrapper is needed — module scripts are deferred. Animation duration is the `animationLength` constant (26000 ms). The canvas attribute is the logical CSS px size; `resize()` sizes the bitmap to `logical × devicePixelRatio` with `setTransform` so drawing stays in CSS px, and a `matchMedia('(resolution: …dppx)')` listener re-inits on zoom/monitor changes. `scale` is in CSS px — 4 is the canonical dense-fine look.
- `sunflower.css` — centered content-sized `#sunflower` card (canvas + controls set its height) with the NARA photo as a `cover` background and a `::after` credit caption. `margin: auto` on the card does the centering; don't switch to `align-items/justify-content` on body (overflow clipping trap).
- `old/` — a 2012-era legacy version of the site, kept for reference and **not referenced by anything**. Do not edit it, and don't confuse its duplicated filenames (`old/sunflower.js`, etc.) with the live files.

## Code quirks

- Greek-letter identifiers are intentional: `this.φ_radians` (golden angle), `ρ`, and the `value` setter parameter `τ`. Don't transliterate or "fix" them.
- `Sunflower.value` is normalized progress in `[0, 1]`, mapped to an integer seed count (`step`) against `limit`, which is derived from canvas size and the `scale` constructor arg (default 8).

## Assets & attribution

- `3953239497_4f944903c3_o.jpg` is a NARA photograph used as the card's CSS background, with an on-page credit caption (`#sunflower::after`). `README.md` documents its full provenance — keep both attributions if you change the background image.
