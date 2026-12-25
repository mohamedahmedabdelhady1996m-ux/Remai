/* Finds the product in a photograph (IS-Net, Apache 2.0: github.com/xuebinqin/DIS), here on the phone: the photo goes nowhere and nothing is paid for.
   The first message brings the network and the engine, gzipped, as src/lib/kit.web.ts fetched them. */
import * as ort from './ort.js';
const SIDE = 768;
let kit = null, net = null;
async function open(blob, size) {
  const whole = new Uint8Array(size), from = blob.stream().pipeThrough(new DecompressionStream('gzip')).getReader(); let at = 0;
  for (;;) { const { done, value } = await from.read(); if (done) break; whole.set(value, at); at += value.length; }
  if (at !== size) throw new Error('KIT');
  return whole;
}
function load() {
  return net ??= (async () => {
    ort.env.wasm.wasmPaths = { mjs: new URL('ort-run.js', import.meta.url).href };
    ort.env.wasm.wasmBinary = await open(kit.run, kit.runSize);
    ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
    return ort.InferenceSession.create(await open(kit.net, kit.netSize), { executionProviders: ['wasm'], graphOptimizationLevel: 'all',
      enableCpuMemArena: false, enableMemPattern: false }); // gives memory back between steps: phones have little to spare
  })().catch((e) => { net = null; throw e; });
}
onmessage = async ({ data: { id, pixels, kit: k } }) => { // pixels: a 768 square, RGBA
  if (k) kit = k;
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
