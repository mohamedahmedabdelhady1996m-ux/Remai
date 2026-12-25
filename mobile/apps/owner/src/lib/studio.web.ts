import { tr } from '@remai/core';
/* The store's studio. A photo taken anywhere comes in, and the piece leaves standing in Remai's own room: the same slanting light as the sample photos,
   on a wall whose colour is chosen to suit it. All of it happens on this device, so nothing is paid for and the photo is sent nowhere. */
import { kit } from './kit';
export type Stand = 'full' | 'bust' | 'obj';
export type Cut = { w: number; h: number; rgb: Uint8ClampedArray; a: Float32Array; box: [number, number, number, number]; stand: Stand; tone: number; sure: boolean; edge: [boolean, boolean] };
/** Finding the piece takes about 700 MB for a few seconds. On a phone with 2 GB Android would close the app, so there the photo is used as it is. */
export const canStage = typeof navigator === 'undefined' || ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) >= 3;

/** The walls: reflectance in linear light, and the colour of the button that picks it. */
export const TONES = [
  { name: tr('وردي', 'pink'), dot: '#EDBFC3', lin: [0.847, 0.521, 0.546] },
  { name: tr('بودرة', 'powder'), dot: '#F3DAD2', lin: [0.896, 0.701, 0.644] },
  { name: tr('خوخي', 'peach'), dot: '#F0CBB4', lin: [0.871, 0.597, 0.456] },
  { name: tr('زبدي', 'butter'), dot: '#F2E0B6', lin: [0.888, 0.745, 0.468] },
  { name: tr('نعناعي', 'mint'), dot: '#CDE2D4', lin: [0.61, 0.761, 0.658] },
  { name: tr('سماوي', 'sky blue'), dot: '#C8DBEC', lin: [0.578, 0.708, 0.839] },
  { name: tr('لافندر', 'lavender'), dot: '#DBC9E5', lin: [0.708, 0.584, 0.784] },
  { name: tr('نبيتي', 'burgundy'), dot: '#8E3B50', lin: [0.27, 0.044, 0.08] },
] as const;
const HERE = `${typeof location === 'undefined' ? '' : location.origin}${process.env.EXPO_BASE_URL ?? ''}/cut/`;
const SIDE = 768, W = 1200, H = 1600;
// Where the piece stands in each room, in parts of the picture: the foot, the tallest and widest it may be, and where the floor meets the wall.
const PLACE = { obj: { foot: 0.7323, tall: 0.50, wide: 0.66, wall: 0.7143 }, full: { foot: 0.90, tall: 0.76, wide: 0.80, wall: 0.86 }, bust: { foot: 1, tall: 0.84, wide: 0.92, wall: 1 } } as const;

const LIN = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
const SRGB = Uint8ClampedArray.from({ length: 4097 }, (_, i) => { const v = i / 4096; return 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055); });
const out = (v: number) => SRGB[v >= 1 ? 4096 : v <= 0 ? 0 : (v * 4096) | 0];
const sheet = (w: number, h: number) => { const e = document.createElement('canvas'); e.width = w; e.height = h; return [e, e.getContext('2d', { willReadFrequently: true })!] as const; };
const step = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Three passes of a running average: as soft as a Gaussian, at the same cost for any width. */
function soften(src: Float32Array, w: number, h: number, r: number) {
  let a = src.slice(), b = new Float32Array(src.length); r = Math.max(1, Math.round(r));
  const line = (from: Float32Array, to: Float32Array, start: number, by: number, n: number) => {
    let sum = 0; for (let i = -r; i <= r; i++) sum += from[start + Math.min(n - 1, Math.max(0, i)) * by];
    for (let i = 0; i < n; i++) { to[start + i * by] = sum / (2 * r + 1); sum += from[start + Math.min(n - 1, i + r + 1) * by] - from[start + Math.max(0, i - r) * by]; }
  };
  for (let k = 0; k < 2; k++) { for (let y = 0; y < h; y++) line(a, b, y * w, 1, w); for (let x = 0; x < w; x++) line(b, a, x, w, h); }
  return a;
}

let worker: Worker | null = null, seq = 0, closing: ReturnType<typeof setTimeout> | undefined;
const waiting = new Map<number, { ok: (d: { mask: Uint8ClampedArray; sure: number }) => void; no: (e: Error) => void }>();
/** The finder holds hundreds of megabytes, which Android would take back by closing the app: it is let go as soon as the photos are done. */
function rest(ms: number) { clearTimeout(closing); closing = setTimeout(() => { if (!waiting.size) { worker?.terminate(); worker = null; } }, ms); }
async function studio() {
  const k = await kit(); // may take minutes the first time
  if (worker) return worker;
  const at = `${HERE}worker.js?2`; // a plain file beside the app, not a part of its bundle
  worker = new Worker(at, { type: 'module' });
  worker.onmessage = ({ data }) => { const w = waiting.get(data.id); if (!w) return; waiting.delete(data.id); if (!waiting.size) rest(4000); if (data.error) w.no(new Error(data.error)); else w.ok(data); };
  worker.onerror = () => { for (const w of waiting.values()) w.no(new Error('CUT')); waiting.clear(); worker = null; };
  worker.postMessage({ id: 0, kit: k });
  return worker;
}
/** Called when the owner opens a product: the studio is ready by the time a photo is picked. */
export const warmStudio = () => { studio().then(() => rest(45000)).catch(() => {}); };

/** Finds the piece in a photo. */
export async function cutOut(uri: string, clothes: boolean | null): Promise<Cut> {
  const bmp = await createImageBitmap(await (await fetch(uri)).blob(), { imageOrientation: 'from-image' });
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
  const [big, b] = sheet(w, h); b.imageSmoothingQuality = 'high'; b.drawImage(bmp, 0, 0, w, h); bmp.close();
  const [, s] = sheet(SIDE, SIDE); s.imageSmoothingQuality = 'high'; s.drawImage(big, 0, 0, SIDE, SIDE);
  const it = await studio(), id = ++seq, pixels = s.getImageData(0, 0, SIDE, SIDE).data;
  const { mask } = await new Promise<{ mask: Uint8ClampedArray; sure: number }>((ok, no) => { clearTimeout(closing); waiting.set(id, { ok, no }); it.postMessage({ id, pixels }, [pixels.buffer]); });
  return measure(b.getImageData(0, 0, w, h).data, w, h, mask, clothes);
}

export function measure(rgb: Uint8ClampedArray, w: number, h: number, mask: Uint8ClampedArray, clothes: boolean | null): Cut {
  // the outline at the size of the photo
  const [m1, m] = sheet(SIDE, SIDE), im = m.createImageData(SIDE, SIDE); for (let i = 0; i < mask.length; i++) { im.data[i * 4] = mask[i]; im.data[i * 4 + 3] = 255; } m.putImageData(im, 0, 0);
  const [, g] = sheet(w, h); g.imageSmoothingQuality = 'high'; g.drawImage(m1, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data, a = new Float32Array(w * h);
  for (let i = 0; i < a.length; i++) a[i] = step(0.18, 0.86, d[i * 4] / 255);
  let x0 = w, x1 = 0, y0 = h, y1 = 0, full = 0, half = 0, low = 0, sl = 0, sr = 0, st = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = a[y * w + x]; if (v > 0.5) { full++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (v > 0.1 && v < 0.9) half++; }
  for (let x = 0; x < w; x++) { if (a[(h - 2) * w + x] > 0.5) low++; if (a[w + x] > 0.5) st++; }
  for (let y = 0; y < h; y++) { sl += +(a[y * w + 1] > 0.5); sr += +(a[y * w + w - 2] > 0.5); }
  const cutLow = low > (x1 - x0) * 0.3, tall = (y1 - y0) / Math.max(1, x1 - x0);
  const chopped = st > w * 0.03 || (!cutLow && sl + sr > h * 0.03); // the photo ends in the middle of the piece: standing in a room it would show a straight cut
  // colour just outside the edge belongs to the old background: carry the piece's own colour outwards over it
  const q = Math.max(2, Math.round(w / 420)), ch = [0, 1, 2].map((c) => { const p = new Float32Array(w * h); for (let i = 0; i < p.length; i++) p[i] = LIN[rgb[i * 4 + c]] * (a[i] > 0.97 ? 1 : 0); return soften(p, w, h, q); });
  const inside = soften(a.map((v) => (v > 0.97 ? 1 : 0)), w, h, q), clean = rgb.slice();
  for (let i = 0; i < a.length; i++) if (a[i] > 0.004 && a[i] <= 0.97 && inside[i] > 0.02) for (let c = 0; c < 3; c++) { const t = 1 - a[i] * a[i] * 0.5; clean[i * 4 + c] = out(ch[c][i] / inside[i] * t + LIN[rgb[i * 4 + c]] * (1 - t)); }
  const c: Cut = { w, h, rgb: clean, a, box: [x0, y0, x1 + 1, y1 + 1], stand: cutLow ? 'bust' : clothes ?? tall > 1.7 ? 'full' : 'obj', tone: 0, sure: !chopped && full > w * h * 0.012 && full < w * h * 0.9 && half < full * 0.45 && sl + sr < h * 0.7, edge: [sl > h * 0.04, sr > h * 0.04] };
  c.tone = suits(c); return c;
}

/** The wall that suits a piece: its own colour in a pale tint, so that one colour fills the picture; gold stands on rose and silver on sky. */
function suits({ rgb, a, box: [x0, y0, x1, y1], w, stand }: Cut) {
  let n = 0, sx = 0, sy = 0, light = 0, vivid = 0;
  for (let y = y0; y < y1; y += 3) for (let x = x0; x < x1; x += 3) {
    const i = y * w + x; if (a[i] < 0.9) continue;
    const r = rgb[i * 4], g = rgb[i * 4 + 1], b = rgb[i * 4 + 2], hi = Math.max(r, g, b), lo = Math.min(r, g, b), sat = hi ? (hi - lo) / hi : 0;
    const hue = hi === lo ? 0 : hi === r ? ((g - b) / (hi - lo) + 6) % 6 : hi === g ? (b - r) / (hi - lo) + 2 : (r - g) / (hi - lo) + 4, k = sat * sat * hi;
    n++; light += hi / 255; vivid += sat * (hi / 255); sx += Math.cos(hue * Math.PI / 3) * k; sy += Math.sin(hue * Math.PI / 3) * k;
  }
  light /= n || 1; vivid /= n || 1;
  const hue = (Math.atan2(sy, sx) * 180 / Math.PI + 360) % 360;
  if (vivid < 0.13) return light > 0.62 ? 0 : light < 0.32 ? 1 : stand === 'obj' ? 5 : 1; // white, black, silver
  if (hue > 13 && hue < 62) return stand === 'obj' && light > 0.55 ? 0 : 2; // gold; tan and cream
  if (hue >= 62 && hue < 165) return 4;
  if (hue >= 165 && hue < 205) return 4;
  if (hue >= 205 && hue < 262) return 5;
  if (hue >= 262 && hue < 318) return 6;
  return 0;
}

const rooms = new Map<Stand, Promise<Uint8ClampedArray>>();
/** The empty room, photographed in three parts one above the other: the dim light, the shaft, and where the shaft crosses the place of the piece. */
function room(k: Stand) {
  if (!rooms.has(k)) rooms.set(k, (async () => {
    const bmp = await createImageBitmap(await (await fetch(`${HERE}${k}.webp`)).blob()), [, x] = sheet(W, H * 3);
    x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, W, H * 3); bmp.close();
    const d = x.getImageData(0, 0, W, H * 3).data, one = new Uint8ClampedArray(W * H * 3); for (let i = 0; i < one.length; i++) one[i] = d[i * 4]; return one;
  })().catch((e) => { rooms.delete(k); throw e; }));
  return rooms.get(k)!;
}

/** Stands the piece in the room. Quick enough to run again at every touch of a colour. */
export async function stage(cut: Cut, tone = cut.tone, stand = cut.stand): Promise<HTMLCanvasElement> {
  const part = await room(stand), P = PLACE[stand], n = W * H, T = TONES[tone].lin;
  const [x0, y0, x1, y1] = cut.box, bw = x1 - x0, bh = y1 - y0, [el, er] = stand === 'bust' ? cut.edge : [false, false];
  // a photo that ends in the middle of the piece ends at the edge of the picture too, so no straight cut is seen in the room
  const k = el && er ? W / bw : Math.min(P.tall * H / bh, P.wide * W / bw, stand === 'bust' ? 9 : 2.6);
  const left = el ? -x0 * k : er ? W - x1 * k : W / 2 - (x0 + bw / 2) * k, top = P.foot * H - y1 * k + (stand === 'bust' ? 2 : 0);
  // the piece at its new size
  const [c0, x] = sheet(cut.w, cut.h), im = x.createImageData(cut.w, cut.h); for (let i = 0; i < cut.a.length; i++) { im.data[i * 4] = cut.rgb[i * 4]; im.data[i * 4 + 1] = cut.rgb[i * 4 + 1]; im.data[i * 4 + 2] = cut.rgb[i * 4 + 2]; im.data[i * 4 + 3] = cut.a[i] * 255; } x.putImageData(im, 0, 0);
  const [e, g] = sheet(W, H); g.imageSmoothingQuality = 'high'; g.drawImage(c0, left, top, cut.w * k, cut.h * k);
  const img = g.getImageData(0, 0, W, H), p = img.data;
  // its shadow, a quarter of the size: thrown on the wall to the right and lower down, and a dark line where it touches
  const w = W / 4, h = H / 4, small = new Float32Array(w * h), cast = new Float32Array(w * h), near = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) small[y * w + q] = p[((y * 4 + 2) * W + q * 4 + 2) * 4 + 3] / 255;
  const tallQ = bh * k / 4, dx = Math.round(w * 0.17), dy = Math.round(tallQ * 0.10 + h * 0.03), foot = P.foot * h, wall = P.wall * h;
  for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) {
    const i = y * w + q;
    if (y < wall) cast[i] = q >= dx && y >= dy ? small[(y - dy) * w + q - dx] : 0; // on the wall
    else if (y < foot) { const f = (foot - y) / (foot - wall), sy = Math.round(foot - f * tallQ * 0.16), sx = Math.round(q - f * dx); cast[i] = sx >= 0 && sx < w ? small[Math.min(h - 1, Math.max(0, sy - 1)) * w + sx] : 0; } // along the floor
  }
  if (stand !== 'bust') for (let q = 0; q < w; q++) { let v = 0; for (let u = 1; u < 5; u++) v = Math.max(v, small[Math.max(0, Math.round(foot) - u) * w + q]); for (let u = -1; u < 2; u++) near[(Math.round(foot) + u) * w + q] = v; }
  const S = soften(cast, w, h, 3.2), C = soften(near, w, h, 2.2), round = soften(small, w, h, 14);
  const at = (f: Float32Array, X: number, Y: number) => { const fx = Math.min(w - 1.001, Math.max(0, (X - 1.5) / 4)), fy = Math.min(h - 1.001, Math.max(0, (Y - 1.5) / 4)), i = (fy | 0) * w + (fx | 0), u = fx % 1, v = fy % 1; return (f[i] * (1 - u) + f[i + 1] * u) * (1 - v) + (f[i + w] * (1 - u) + f[i + w + 1] * u) * v; };
  for (let Y = 0, i = 0; Y < H; Y++) for (let X = 0; X < W; X++, i++) {
    const al = p[i * 4 + 3] / 255, dim = LIN[part[i]], sun = LIN[part[n + i]], hit = LIN[part[2 * n + i]] / 0.40;
    let r = 0, gr = 0, b = 0;
    if (al < 1) {
      const sh = 1 - 0.80 * Math.min(1, at(S, X, Y)), ao = (1 - 0.55 * Math.min(1, at(C, X, Y) * 1.7)) * (1 - 0.14 * at(round, X, Y)) * (1 - 0.13 * at(S, X, Y)), A = 0.75 * Math.pow(dim / 0.061, 0.45) * ao, B = sun * 1.02 * sh * ao, grain = 1 + (((X * 7919 + Y * 104729) * 2654435761 >>> 0) / 4294967296 - 0.5) * 0.035;
      r = (A * 1.02 + B * 1.06) * T[0] * grain; gr = (A * 0.97 + B * 0.99) * T[1] * grain; b = (A * 0.97 + B * 0.90) * T[2] * grain;
      const bounce = (A + B) * 0.012; r += bounce; gr += bounce * 0.9; b += bounce * 0.8;
    }
    if (al > 0) {
      const lit = Math.min(1, hit), f = 0.90 + 0.16 * lit; // daylight everywhere, and a little more of it in the shaft
      const R = LIN[p[i * 4]] * f * (1 + 0.035 * lit), G = LIN[p[i * 4 + 1]] * f, B = LIN[p[i * 4 + 2]] * f * (1 - 0.06 * lit);
      r = r * (1 - al) + R * al; gr = gr * (1 - al) + G * al; b = b * (1 - al) + B * al;
    }
    p[i * 4] = out(r); p[i * 4 + 1] = out(gr); p[i * 4 + 2] = out(b); p[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0); return e;
}

/** When the piece cannot be told from what is behind it, nothing is cut: the whole photo hangs as a picture in the store's light, so every card still belongs to one shop. */
export async function hang(uri: string, tone = 0): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(await (await fetch(uri)).blob(), { imageOrientation: 'from-image' }), [e, x] = sheet(W, H);
  const wall = x.createLinearGradient(0, 0, W * 0.5, H); wall.addColorStop(0, '#FFFFFF'); wall.addColorStop(0.35, TONES[tone].dot); wall.addColorStop(1, TONES[tone].dot);
  x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, W, H); x.globalAlpha = 0.9; x.fillStyle = wall; x.fillRect(0, 0, W, H); x.globalAlpha = 1;
  const sun = x.createLinearGradient(0, H * 0.75, W, 0); sun.addColorStop(0.36, 'rgba(255,255,255,0)'); sun.addColorStop(0.44, 'rgba(255,255,255,.42)'); sun.addColorStop(0.58, 'rgba(255,255,255,.42)'); sun.addColorStop(0.66, 'rgba(255,255,255,0)');
  x.fillStyle = sun; x.fillRect(0, 0, W, H);
  // the photo keeps its own shape, between a square and the shape of the card
  const shape = Math.min(1, Math.max(0.72, bmp.width / bmp.height)), w = W * 0.84, h = Math.min(H * 0.84, w / shape), l = (W - w) / 2, t = (H - h) / 2;
  const mat = () => { x.beginPath(); x.roundRect(l, t, w, h, 44); };
  x.shadowColor = 'rgba(70,20,38,.30)'; x.shadowBlur = 70; x.shadowOffsetX = 26; x.shadowOffsetY = 40; x.fillStyle = '#FFF'; mat(); x.fill(); x.shadowColor = 'transparent';
  const k = Math.max(w / bmp.width, h / bmp.height); x.save(); mat(); x.clip(); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, l + (w - bmp.width * k) / 2, t + (h - bmp.height * k) / 2, bmp.width * k, bmp.height * k); x.restore(); bmp.close();
  return e;
}
