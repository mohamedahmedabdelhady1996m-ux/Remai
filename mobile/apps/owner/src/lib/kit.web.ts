import { useSyncExternalStore } from 'react';
/* The finder that cuts a piece out of its photo weighs 43 MB. It is not packed in the APK, which people could not download: it comes once from the owners' site, piece by piece, and stays on the phone.
   A piece that has arrived is never asked for again, so a lost connection costs one piece at most. Made by tools/studio/kit.py. */
const KIT = {
  net: { raw: 46740181, parts: [5563075, 5563075, 5563075, 5563075, 5563075, 5563075, 5563071] },
  run: { raw: 14848852, parts: [3792479] },
} as const;
const NAME = 'remai-kit-1', APK = 'appassets.androidplatform.net';
const HOME = typeof location === 'undefined' ? '' : location.hostname === APK ? 'https://remai-owner.pages.dev/cut/kit-1/' : `${location.origin}${process.env.EXPO_BASE_URL ?? ''}/cut/kit-1/`;
export type Kit = { net: Blob; run: Blob; netSize: number; runSize: number };
type State = { on: 'idle' | 'loading' | 'ready' | 'failed'; part: number };
let state: State = { on: 'idle', part: 0 }, going: Promise<Kit> | null = null;
const heard = new Set<() => void>(), set = (s: State) => { state = s; heard.forEach((f) => f()); };
const names = (k: 'net' | 'run') => KIT[k].parts.map((size, i) => ({ name: `${k}-${i}.bin`, size }));
const TOTAL = [...KIT.net.parts, ...KIT.run.parts].reduce((a, b) => a + b, 0);
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

async function piece(box: Cache | null, { name, size }: { name: string; size: number }, got: (n: number) => void): Promise<Blob> {
  const url = HOME + name, kept = await box?.match(url).catch(() => undefined);
  if (kept) { const b = await kept.blob(); if (b.size === size) { got(size); return b; } }
  for (let turn = 1; ; turn++) {
    let n = 0, quiet: ReturnType<typeof setTimeout> | undefined; const stop = new AbortController();
    const alive = () => { clearTimeout(quiet); quiet = setTimeout(() => stop.abort(), 30000); }; // a line that went silent is dropped and tried again
    try {
      alive();
      const r = await fetch(url, { signal: stop.signal }); if (!r.ok || !r.body) throw new Error(`KIT ${r.status}`);
      const bits: Uint8Array<ArrayBuffer>[] = [], from = r.body.getReader();
      for (;;) { const { done, value } = await from.read(); if (done) break; alive(); bits.push(value); n += value.length; got(value.length); }
      if (n !== size) throw new Error('KIT SIZE');
      const b = new Blob(bits); try { await box?.put(url, new Response(b)); } catch { /* no room to keep it: it is used now and fetched again another day */ }
      return b;
    } catch (e) { got(-n); if (turn === 4) throw e; await wait(1500 * turn); } finally { clearTimeout(quiet); }
  }
}

/** The finder, from the phone or, the first time, from the owners' site. Many may ask at once; it is fetched once. */
export function kit(): Promise<Kit> {
  return going ??= (async () => {
    let done = 0; set({ on: 'loading', part: 0 });
    const got = (n: number) => { done += n; const part = Math.floor(done / TOTAL * 100) / 100; if (part !== state.part) set({ on: 'loading', part }); };
    const box = await caches.open(NAME).catch(() => null); caches.delete('remai-cut-1').catch(() => {});
    const all = [...names('run'), ...names('net')], blobs: Blob[] = []; let next = 0;
    await Promise.all([0, 1].map(async () => { while (next < all.length) { const i = next++; blobs[i] = await piece(box, all[i], got); } }));
    const runs = KIT.run.parts.length;
    set({ on: 'ready', part: 1 });
    return { run: new Blob(blobs.slice(0, runs)), net: new Blob(blobs.slice(runs)), netSize: KIT.net.raw, runSize: KIT.run.raw };
  })().catch((e) => { going = null; set({ on: 'failed', part: state.part }); throw e; });
}
export const useKit = () => useSyncExternalStore((f) => { heard.add(f); return () => { heard.delete(f); }; }, () => state, () => state);
/** Fetches the finder ahead of the first photo, unless that would spend the owner's mobile data unasked. */
export function kitAhead() {
  const line = (navigator as { connection?: { type?: string; saveData?: boolean } }).connection;
  if (state.on === 'idle' && line?.type !== 'cellular' && !line?.saveData) kit().catch(() => {});
}
