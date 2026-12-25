# The logo and the entrance

The logo is outlines, never a picture, so it is as sharp as the screen at any size.

- `draw.py` places the letters by hand; `fit.py` compares them with the store's original artwork. The whole letters are in `letters.json`. `bow.py` ties the bow over them, in the letters' own colour as in that artwork, cuts thin gaps where it crosses, and writes `logo.json`.
- `spread.mjs` puts that file into every place that draws the logo.
- `icons.mjs` draws every icon from them at its own size.
- The same outlines are in `packages/core/src/logo.ts` (the apps), `apps/buyer/public/index.html` (the entrance), `demo/index.html` and `shell/app/src/*/assets/first.txt` (the Android start screen). `spread.mjs` writes them all.
- The entrance is in `apps/buyer/public/index.html`: two lights write the logo, meet in the bow, and the light opens on the store. Only transforms and opacity move, with upright covers and no blur, so a phone without a good graphics chip draws every frame. Keep it so: slanted covers made it ten times slower.
- `apps/buyer/public/entrance.js` draws the satin of the order confirmation in a worker. Raise `V` in `index.html` when the file changes: browsers keep it for good.
