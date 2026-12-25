# The logo and the entrance

The logo is outlines, never a picture, so it is as sharp as the screen at any size.

- `draw.py` places the letters by hand and writes `logo.json`; `fit.py` compares them with the store's original artwork. `bow.mjs` draws the bow over the one in that artwork (same shape, rose satin) and writes `bow.json`.
- `spread.mjs` puts both files into every place that draws the logo.
- `icons.mjs` draws every icon from them at its own size.
- The same outlines are in `packages/core/src/logo.ts` (the apps), `apps/buyer/public/index.html` (the entrance), `demo/index.html` and `shell/app/src/*/assets/first.txt` (the Android start screen). `spread.mjs` writes them all, except the letters in `logo.ts`.
- The entrance is in `apps/buyer/public/index.html`: the logo is written stroke by stroke in its place, the bow is tied last, and arches open on the store. Only transforms and opacity move, with upright covers and no blur, so a phone without a good graphics chip draws every frame. Keep it so: slanted covers made it ten times slower.
- `apps/buyer/public/entrance.js` draws the satin of the order confirmation in a worker. Raise `V` in `index.html` when the file changes: browsers keep it for good.
