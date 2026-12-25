# The studio

What `src/lib/studio.web.ts` needs to stand a product in the store's room, all of it on the owner's phone.

- `kit-1/`: IS-Net (Apache 2.0, github.com/xuebinqin/DIS) at 768 px with its weights in 8 bits (`tools/studio/`), and the `.wasm` of the engine, gzipped and in pieces of up to 6 MB (`tools/studio/kit.py`). The APK does not hold it: the app fetches it once from https://remai-owner.pages.dev and keeps it (`src/lib/kit.web.ts`). Never change or delete this folder: installed APKs ask for it. A new kit goes in `kit-2/`.
- `ort.js`, `ort-run.js`, and the `.wasm` in the kit: onnxruntime-web 1.31.1 (MIT). To update: `ort.wasm.min.mjs`, `ort-wasm-simd-threaded.mjs` and `.wasm` from its `dist`, renamed so that every server and the Android shell give them the right type.
- `obj.webp`, `full.webp`, `bust.webp`: the empty room for a piece on a plinth, a standing figure and one cut at the waist, each in three parts one above the other (dim light, shaft, shaft at the product's place). Rendered by `tools/studio/stage.py`.
