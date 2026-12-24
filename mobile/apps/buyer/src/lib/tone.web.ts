import { useEffect, useState } from 'react';
import { c } from '@remai/core';
import type { Tone } from './tone';

const known = new Map<string, Tone>();
const plain = (): Tone => ({ deep: c.paper, clear: `${c.paper}00` });

/** The colour of the room in a photograph, taken down until ivory letters read on it: a ruby photograph makes a ruby page. */
function read(im: HTMLImageElement): Tone {
  const N = 16, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const x = cv.getContext('2d', { willReadFrequently: true })!; x.drawImage(im, 0, 0, N, N);
  const d = x.getImageData(0, 0, N, N).data; let r = 0, g = 0, b = 0, sum = 0;
  for (let i = 0; i < d.length; i += 4) { // the edges are the room, the middle is the piece
    const px = (i / 4) % N, py = Math.floor(i / 4 / N), w = px < 3 || px > 12 || py > 12 ? 3 : 0.4;
    r += d[i] * w; g += d[i + 1] * w; b += d[i + 2] * w; sum += w;
  }
  r /= sum * 255; g /= sum * 255; b /= sum * 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), k = max - min;
  const hue = !k ? 30 : max === r ? 60 * (((g - b) / k + 6) % 6) : max === g ? 60 * ((b - r) / k + 2) : 60 * ((r - g) / k + 4);
  const S = Math.min(0.46, (k / (max + 0.05)) * 0.62), L = 0.085, a = S * L;
  const f = (n: number) => { const t = (n + hue / 30) % 12; return Math.round((L - a * Math.max(-1, Math.min(t - 3, 9 - t, 1))) * 255); }, rgb = [f(0), f(8), f(4)].join(',');
  return { deep: `rgb(${rgb})`, clear: `rgba(${rgb},0)` };
}

export function useTone(uri?: string): Tone {
  const [tone, set] = useState<Tone>(() => (uri && known.get(uri)) || plain());
  useEffect(() => {
    if (!uri) return; const had = known.get(uri); if (had) { set(had); return; }
    let live = true; const im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = () => { try { const t = read(im); known.set(uri, t); if (live) set(t); } catch { /* a photograph that may not be read keeps the store's colour */ } };
    im.src = uri; return () => { live = false; };
  }, [uri]);
  return tone;
}
