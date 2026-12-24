# The live entrance

`apps/buyer/public/entrance.js` draws the logo as a solid, live, so it is sharp at any size. These scripts made what it reads:

1. `outline.py` traces smooth outlines from the original logo picture.
2. `mesh.py` turns them into a solid, `pack.py` writes `mark.bin` (gzip it with `gzip -9 -n`) and `shade.webp`.
3. `line.py` writes the thin line in `index.html` that shows while the app loads.
4. `wall2.py` renders the satin (`silk-wide.webp`, `silk-tall.webp`) with Blender.

They work in `/tmp/remai-mark`. After changing any of the files the browser gets, raise `V` in `index.html`: they are cached for good.
