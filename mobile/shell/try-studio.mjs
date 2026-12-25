// Asks the owner's app, over the WebView's debugging port, to find a bag in a sample photo, twice.
const [page] = await (await fetch('http://localhost:9222/json')).json();
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((ok) => (ws.onopen = ok));
const expression = `new Promise(async (ok) => {
  const say = [navigator.userAgent, 'cores ' + navigator.hardwareConcurrency], at = performance.now(), ms = () => Math.round(performance.now() - at);
  setTimeout(() => ok([...say, 'gave up'].join('\\n')), 170000);
  try {
    const im = await createImageBitmap(await (await fetch('/photos/c-bag.webp')).blob()), x = new OffscreenCanvas(768, 768).getContext('2d'); x.drawImage(im, 0, 0, 768, 768);
    const w = new Worker('/owner/cut/worker.js', { type: 'module' }); w.onerror = (e) => ok([...say, 'worker ' + e.message].join('\\n'));
    const get = async (k, n) => new Blob(await Promise.all(Array.from({ length: n }, async (_, i) => (await fetch('https://remai-owner.pages.dev/cut/kit-1/' + k + '-' + i + '.bin')).blob())));
    w.postMessage({ id: 0, kit: { net: await get('net', 7), netSize: 46740181, run: await get('run', 1), runSize: 14848852 } }); say.push('kit in ' + ms() + ' ms');
    const ask = () => new Promise((yes) => { w.onmessage = ({ data }) => yes(data); w.postMessage({ id: 1, pixels: x.getImageData(0, 0, 768, 768).data }); });
    for (let i = 0; i < 2; i++) { const from = ms(), d = await ask(); say.push(d.error ? 'error ' + d.error : 'cut in ' + (ms() - from) + ' ms, covers ' + (d.mask.reduce((a, b) => a + (b > 127), 0) / 5898.24).toFixed(1) + '%'); }
    ok(say.join('\\n'));
  } catch (e) { ok([...say, 'failed ' + e].join('\\n')); }
})`;
ws.onmessage = ({ data }) => { console.log(JSON.parse(data).result?.result?.value ?? data); process.exit(); };
ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }));
