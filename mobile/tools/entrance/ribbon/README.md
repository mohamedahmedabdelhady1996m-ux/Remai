# The logo and the entrance

The logo is outlines, never a picture, so it is as sharp as the screen at any size.

- `draw.py` places the letters by hand and writes `logo.json`; `fit.py` compares them with the store's original artwork. `bow.mjs` writes the flat bow, `bow.json`.
- `icons.mjs` draws every icon from them at its own size.
- The same outlines are in `packages/core/src/logo.ts` (the apps), `apps/buyer/public/index.html` (the entrance), `demo/index.html` and `shell/app/src/*/assets/first.txt` (the Android start screen). Change all of them together.
- `apps/buyer/public/entrance.js` draws the satin, the ribbon and the sweep in a worker. The logo never moves. Raise `V` in `index.html` when the file changes: browsers keep it for good.
