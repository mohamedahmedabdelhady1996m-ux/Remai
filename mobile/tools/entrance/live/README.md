# The live entrance

The logo is the original 6000 px artwork, cut out and shown as a still picture that never moves until it lands in the header. Everything else starts from it. Never zoom into it, and never redraw its gold.

- `apps/buyer/public/entrance.js` runs the scene. The silk and gold dust are drawn in a worker, away from the app; the light, the name and the glints are browser animations of `transform` and `opacity` only.
- `outline.py` traces smooth outlines from the logo picture; `cut.py <logo picture>` uses them to write `logo-*.webp`, and `mark-small.webp` for `apps/buyer/assets`.
- `line.py` writes the outline in `index.html` that shows until the picture is ready.
- `wall2.py` renders the satin (`silk-wide.webp`, `silk-tall.webp`) with Blender.

They work in `/tmp/remai-mark`. After changing any of the files the browser gets, raise `V` in `index.html`: they are cached for good.
