/* Finds the product in a photograph (IS-Net, Apache 2.0: github.com/xuebinqin/DIS), here on the phone: the photo goes nowhere and nothing is paid for.
   The network is 44 MB, so it is fetched once, the first time a photo is added, and kept (inside the APK it is already on the phone). */
import * as ort from './ort.js';
ort.env.wasm.wasmPaths = { mjs: new URL('ort-run.js', import.meta.url).href, wasm: new URL('ort-run.wasm', import.meta.url).href };
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
const PARTS = ['net-0.onnx', 'net-1.onnx'], SIDE = 768;
let net = null;
async function part(name, got) {
  const url = new URL(name, import.meta.url).href;
  let box = null, r = null;
  try { if (!url.includes('appassets.')) box = await caches.open('remai-cut-1'); r = await box?.match(url); } catch { /* no room to keep it: it is fetched again next time */ }
  if (!r) { r = await fetch(url); if (!r.ok) throw new Error('NET ' + r.status); try { await box?.put(url, r.clone()); } catch { /* as above */ } }
  const b = new Uint8Array(await r.arrayBuffer()); got(b.length); return b;
}
function load() {
  return net ??= (async () => {
    let done = 0;
    const all = await Promise.all(PARTS.map((p) => part(p, (n) => { done += n; postMessage({ loaded: done }); })));
    const whole = new Uint8Array(all.reduce((n, b) => n + b.length, 0)); let at = 0; for (const b of all) { whole.set(b, at); at += b.length; }
    return ort.InferenceSession.create(whole, { executionProviders: ['wasm'], graphOptimizationLevel: 'all',
      enableCpuMemArena: false, enableMemPattern: false }); // gives memory back between steps: phones have little to spare
  })().catch((e) => { net = null; throw e; });
}
onmessage = async ({ data: { id, pixels } }) => { // pixels: a 768 square, RGBA
  try {
    if (!pixels) { await load(); return; }
    const s = await load(), n = SIDE * SIDE, x = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { x[i] = pixels[i * 4] / 255 - .5; x[n + i] = pixels[i * 4 + 1] / 255 - .5; x[2 * n + i] = pixels[i * 4 + 2] / 255 - .5; }
    const out = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, SIDE, SIDE]) }), y = out[s.outputNames[0]].data, m = new Uint8ClampedArray(n);
    let lo = 1, hi = 0; for (let i = 0; i < n; i++) { if (y[i] < lo) lo = y[i]; if (y[i] > hi) hi = y[i]; }
    for (let i = 0; i < n; i++) m[i] = (y[i] - lo) / (hi - lo || 1) * 255;
    postMessage({ id, mask: m, sure: hi }, [m.buffer]);
  } catch (e) { postMessage({ id, error: String(e && e.message || e) }); }
};
