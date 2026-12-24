import { createElement, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentType, type Ref } from 'react';
import { ScrollView as RNScrollView, StyleSheet, Text as RNText, View as RNView } from 'react-native';

/*
 * What the store uses of react-native-reanimated, for browsers. The library itself adds about 640 KB of code to the web app.
 * Shared values are plain observable numbers; a style that reads one is written straight to the element, once per frame.
 */
type Fn = (t: number) => number;
type Run = { step: (now: number) => boolean };
type Anim = { anim: (from: number, set: (v: number) => void, end: (ok: boolean) => void) => Run };
const isAnim = (v: unknown): v is Anim => typeof v === 'object' && !!v && 'anim' in v;

// ------------------------------------------------------------------ one clock for everything
const running = new Set<() => boolean>(), dirty = new Set<() => void>(); let raf = 0, now = 0;
const tick = (t: number) => { raf = 0; now = t; for (const r of [...running]) if (r()) running.delete(r); for (const d of [...dirty]) { dirty.delete(d); d(); } if (running.size) wake(); };
const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };

let reading: Set<Shared> | null = null; // the values a style reads while it is worked out
class Shared {
  private v: unknown; private stop: ((ok: boolean) => void) | null = null; users = new Set<() => void>();
  constructor(v: unknown) { this.v = v; }
  get value() { reading?.add(this); return this.v; }
  set value(x: unknown) {
    this.cancel();
    if (!isAnim(x)) { this.put(x); return; }
    let over = false;
    const run = x.anim(this.v as number, (n) => this.put(n), () => { over = true; }), go = () => { if (over) return true; if (run.step(now)) { this.stop = null; return true; } return false; };
    this.stop = () => { over = true; running.delete(go); }; now = performance.now(); running.add(go); wake();
  }
  get() { return this.value; } set(x: unknown) { this.value = x; }
  cancel() { this.stop?.(false); this.stop = null; }
  private put(x: unknown) { if (x === this.v) return; this.v = x; for (const u of this.users) dirty.add(u); if (this.users.size) wake(); }
}
export type SharedValue<T = number> = { value: T; get: () => T; set: (v: T) => void };
export function useSharedValue<T>(v: T): SharedValue<T> { return useState(() => new Shared(v) as unknown as SharedValue<T>)[0]; }
export const cancelAnimation = (s: SharedValue<number>) => (s as unknown as Shared).cancel();
export const runOnJS = <F,>(f: F) => f;

// ------------------------------------------------------------------ curves
const bezier = (a: number, b: number, c: number, d: number): Fn => (x) => {
  if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1, t = x;
  for (let i = 0; i < 18; i++) { const k = 1 - t, e = 3 * k * k * t * a + 3 * k * t * t * c + t * t * t; if (Math.abs(e - x) < 1e-4) break; if (e < x) lo = t; else hi = t; t = (lo + hi) / 2; }
  const k = 1 - t; return 3 * k * k * t * b + 3 * k * t * t * d + t * t * t;
};
export const Easing = {
  linear: (t: number) => t, quad: (t: number) => t * t, cubic: (t: number) => t * t * t, back: (s = 1.70158): Fn => (t) => t * t * ((s + 1) * t - s), bezier,
  in: (f: Fn): Fn => f, out: (f: Fn): Fn => (t) => 1 - f(1 - t), inOut: (f: Fn): Fn => (t) => (t < 0.5 ? f(t * 2) / 2 : 1 - f((1 - t) * 2) / 2),
};
export function interpolate(x: number, from: number[], to: number[], edge?: 'clamp' | 'extend') {
  let i = 1; while (i < from.length - 1 && x > from[i]) i++;
  let k = (x - from[i - 1]) / (from[i] - from[i - 1] || 1); if (edge === 'clamp') k = Math.max(0, Math.min(1, k));
  return to[i - 1] + (to[i] - to[i - 1]) * k;
}

// ------------------------------------------------------------------ movements
type Done = (ok?: boolean) => void;
const make = (anim: Anim['anim']) => ({ anim }) as unknown as number; // assigned to a shared value, as in the library
const of = (v: number) => (isAnim(v) ? v : (withTiming(v, { duration: 0 }) as unknown as Anim));
export const withTiming = (to: number, { duration = 300, easing = Easing.inOut(Easing.quad) }: { duration?: number; easing?: Fn } = {}, done?: Done) => make((from, set, end) => {
  let t0 = -1; return { step: (t) => { if (t0 < 0) t0 = t; const k = duration ? Math.min(1, (t - t0) / duration) : 1; set(k === 1 ? to : from + (to - from) * easing(k)); if (k < 1) return false; end(true); done?.(true); return true; } };
});
export const withSpring = (to: number, { damping = 10, stiffness = 100, mass = 1 }: { damping?: number; stiffness?: number; mass?: number } = {}, done?: Done) => make((from, set, end) => {
  let t0 = -1; const w = Math.sqrt(stiffness / mass), z = damping / (2 * Math.sqrt(stiffness * mass)), x0 = from - to;
  return { step: (t) => {
    if (t0 < 0) t0 = t; const s = (t - t0) / 1000, e = Math.exp(-Math.min(z, 1) * w * s), wd = w * Math.sqrt(Math.max(1e-6, 1 - z * z));
    const x = z < 1 ? e * (x0 * Math.cos(wd * s) + ((z * w * x0) / wd) * Math.sin(wd * s)) : e * x0 * (1 + w * s);
    if (e * Math.abs(x0) > 0.001 && s < 6) { set(to + x); return false; } set(to); end(true); done?.(true); return true;
  } };
});
export const withDelay = (ms: number, v: number) => make((from, set, end) => { let t0 = -1; const run = of(v).anim(from, set, end); return { step: (t) => { if (t0 < 0) t0 = t; return t - t0 < ms ? false : run.step(t); } }; });
export const withSequence = (...list: number[]) => make((from, set, end) => {
  let i = 0, at = from; const put = (n: number) => { at = n; set(n); }; let run = of(list[0]).anim(from, put, () => {});
  return { step: (t) => { if (!run.step(t)) return false; if (++i >= list.length) { end(true); return true; } run = of(list[i]).anim(at, put, () => {}); run.step(t); return false; } };
});
export const withRepeat = (v: number, times = 2, reverse = false) => make((from, set, end) => {
  // Runs the movement once to learn where it ends, then back and forth between the two.
  let n = 0, last = from; const a = of(v); let run = a.anim(from, (x) => { last = x; set(x); }, () => {});
  return { step: (t) => { if (!run.step(t)) return false; n++; if (times > 0 && n >= times) { end(true); return true; } const to = last; run = a.anim(from, reverse && n % 2 ? (x) => set(to + from - x) : set, () => {}); run.step(t); return false; } };
});

// ------------------------------------------------------------------ styles
type Style = Record<string, unknown>;
const PLAIN = new Set(['opacity', 'zIndex', 'flex', 'strokeDashoffset']);
const css = (k: string, v: unknown) => (k === 'transform' ? (v as Style[]).map((o) => { const [n, x] = Object.entries(o)[0]; return `${n}(${typeof x === 'number' && /^translate/.test(n) ? `${x}px` : x})`; }).join(' ') : typeof v === 'number' && !PLAIN.has(k) ? `${v}px` : String(v));
class Live {
  els = new Set<HTMLElement | SVGElement>(); seen = new Set<Shared>(); fn: () => Style = () => ({});
  read() { const was = reading, s = new Set<Shared>(); reading = s; try { return this.fn(); } finally { reading = was; if (this.els.size) this.watch(s); } }
  watch(s: Set<Shared>) { for (const x of this.seen) if (!s.has(x)) x.users.delete(this.write); for (const x of s) x.users.add(this.write); this.seen = s; }
  write = () => { const st = this.read(); for (const el of this.els) for (const k in st) { const v = css(k, st[k]); const to = el.style as unknown as Style; if (to[k] !== v) to[k] = v; } };
  join(el: HTMLElement | SVGElement) { this.els.add(el); this.write(); return () => { this.els.delete(el); if (!this.els.size) this.watch(new Set()); }; }
}
/** Gives a style that keeps itself up to date without rendering anything again. */
export function useAnimatedStyle(fn: () => object, _deps?: unknown[]): object {
  const live = useState(() => new Live())[0]; live.fn = fn as () => Style;
  useLayoutEffect(() => { if (live.els.size) live.write(); });
  return useMemo(() => ({ live }), [live]);
}
export const useAnimatedProps = useAnimatedStyle;
export const useAnimatedScrollHandler = (fn: (e: { contentOffset: { x: number; y: number } }) => void) => (e: { nativeEvent: { contentOffset: { x: number; y: number } } }) => fn(e.nativeEvent);
export const useReducedMotion = () => useState(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches)[0];

// ------------------------------------------------------------------ coming, going and making room
class Move {
  ms = 300; constructor(private x: number, private y: number, private fade = 1) {}
  duration(ms: number) { this.ms = ms; return this; } springify() { return this; } damping() { return this; }
  frames() { return [{ opacity: 1 - this.fade, transform: `translate(${this.x}px, ${this.y}px)` }, { opacity: 1, transform: 'none' }]; }
}
const kind = (x: number, y: number) => ({ duration: (ms: number) => new Move(x, y).duration(ms), springify: () => new Move(x, y) });
export const FadeIn = kind(0, 0), FadeInUp = kind(0, -25), FadeOutUp = kind(0, -25), FadeOutLeft = kind(-40, 0), LinearTransition = kind(0, 0);
const CURVE = 'cubic-bezier(.16,1,.3,1)', calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const nodeOf = (r: unknown): HTMLElement | null => (r as { elementRef?: { current: HTMLElement } })?.elementRef?.current ?? ((r as HTMLElement)?.style ? (r as HTMLElement) : null);
type Extra = { entering?: Move; exiting?: Move; layout?: Move; animatedProps?: object; style?: unknown; ref?: Ref<unknown> };
function createAnimatedComponent<P extends object>(C: ComponentType<P>) {
  return function Moving({ entering, exiting, layout, animatedProps, style, ref, ...p }: P & Extra) {
    const at = useRef<unknown>(null), top = useRef<number | null>(null);
    const parts = (Array.isArray(style) ? style.flat(4) : [style]) as (object | null)[];
    const lives = parts.filter((s): s is { live: Live } => !!s && 'live' in s).map((s) => s.live), props = (animatedProps as { live: Live } | undefined)?.live;
    const first = StyleSheet.flatten([...parts.filter((s) => !s || !('live' in s)), ...lives.map((l) => l.read())] as never);
    useLayoutEffect(() => { const el = nodeOf(at.current); if (!el) return; const off = [...lives, ...(props ? [props] : [])].map((l) => l.join(el)); return () => off.forEach((f) => f()); }, [...lives, props]);
    useLayoutEffect(() => { for (const l of lives) l.write(); props?.write(); });
    useLayoutEffect(() => {
      const el = nodeOf(at.current); if (!el) return; if (entering && !calm()) el.animate(entering.frames(), { duration: entering.ms, easing: CURVE });
      return () => { // still in the page here: a copy of it leaves in its place
        if (!exiting || calm() || !el.parentElement) return; const r = el.getBoundingClientRect(); if (!r.width) return;
        const ghost = el.cloneNode(true) as HTMLElement; Object.assign(ghost.style, { position: 'fixed', left: `${r.left}px`, top: `${r.top}px`, right: 'auto', width: `${r.width}px`, height: `${r.height}px`, margin: '0', pointerEvents: 'none', zIndex: '30' }); ghost.dir = 'rtl';
        document.body.appendChild(ghost); ghost.animate(exiting.frames().reverse(), { duration: exiting.ms, easing: 'ease-in', fill: 'forwards' }).onfinish = () => ghost.remove();
      };
    }, []);
    useLayoutEffect(() => { if (!layout) return; const el = nodeOf(at.current); if (!el) return; const y = el.offsetTop, was = top.current; top.current = y; if (was !== null && was !== y && !calm()) el.animate([{ transform: `translateY(${was - y}px)` }, { transform: 'none' }], { duration: 420, easing: CURVE }); });
    const join = useMemo(() => (r: unknown) => { at.current = r; if (typeof ref === 'function') ref(r); else if (ref) (ref as { current: unknown }).current = r; }, [ref]);
    return createElement(C as ComponentType<Record<string, unknown>>, { ...p, ...(props ? props.read() : null), style: first, ref: join });
  };
}
const Animated = { createAnimatedComponent, View: createAnimatedComponent(RNView), Text: createAnimatedComponent(RNText), ScrollView: createAnimatedComponent(RNScrollView) };
export default Animated;
