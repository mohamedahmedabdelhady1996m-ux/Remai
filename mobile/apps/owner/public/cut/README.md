# The studio

What `src/lib/studio.web.ts` needs to stand a product in the store's room, all of it on the owner's phone.

- `net-0.onnx`, `net-1.onnx`: IS-Net (Apache 2.0, github.com/xuebinqin/DIS) at 768 px with its weights in 8 bits (`tools/studio/`), in two parts because Cloudflare Pages takes files up to 25 MB.
- `ort.js`, `ort-run.js`, `ort-run.wasm`: onnxruntime-web 1.31.1 (MIT). To update: `ort.wasm.min.mjs`, `ort-wasm-simd-threaded.mjs` and `.wasm` from its `dist`, renamed so that every server and the Android shell give them the right type.
- `obj.webp`, `full.webp`, `bust.webp`: the empty room for a piece on a plinth, a standing figure and one cut at the waist, each in three parts one above the other (dim light, shaft, shaft at the product's place). Rendered by `tools/studio/stage.py`.
