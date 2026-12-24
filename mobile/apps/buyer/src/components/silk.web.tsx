import { useEffect, useRef } from 'react';
import { Cloth, NX, NY, pace } from '../lib/cloth';

/** `air` says how the photograph moves: where the cloth is and which way it folds, and how far each thing stands. */
export type Sheet = { uri: string; silk: string; air?: string };
/** `frame` says where the sheet hangs when it is not the whole window. Pulled, it flies over all of it. */
type Props = { sheets: Sheet[]; at: number; onAt: (i: number) => void; onPull: (k: number) => void; onTap: (i: number) => void; peek?: boolean; onReady?: () => void; jump?: { to: number }; alive?: boolean; frame?: { left: number; w: number } };

const VERT = `
attribute vec3 p, n; attribute vec2 uv; uniform float A, S; uniform vec2 Q; varying vec3 N, P; varying vec2 U;
void main(){ N = n; P = p; U = uv; float w = 3.4 - p.z; gl_Position = vec4(p.x * 3.4 / A * Q.x + Q.y * w, p.y * 3.4, (-p.z * .2 - S) * w, w); }`;
const FRAG = `
precision highp float;
varying vec3 N, P; varying vec2 U; uniform sampler2D T; uniform vec3 K; uniform vec4 F; uniform float D, O;
#ifdef AIR
uniform sampler2D M; uniform vec3 W; uniform float J; // W: time and tilt. J: how alive it is
vec3 mapL(vec2 p){ return texture2D(M, vec2(clamp(p.x, .004, .996) * .5, p.y)).rgb; }
vec3 mapR(vec2 p){ return texture2D(M, vec2(.5 + clamp(p.x, .004, .996) * .5, p.y)).rgb; }
// wind: long gusts that carry the cloth, and small ripples that run along its folds
float swell(vec2 p){ float a = dot(p, vec2(.368, .930)), b = dot(p, vec2(-.930, .368)); return .62 * sin(b * 7. - W.x * 1.35 + 1.3 * sin(a * 3.1 + W.x * .4)) + .38 * sin(b * 13. - a * 4. - W.x * 2.1 + 1.7); }
float ripple(vec2 p){ float a = dot(p, vec2(.368, .930)), b = dot(p, vec2(-.930, .368)); return sin(b * 24. + a * 9. - W.x * 3.1 + 1.5 * sin(b * 5. - W.x * .8)); }
vec3 photo(vec2 p){
  p += W.yz * (mapR(p).r - .42) * vec2(.055, .03) * J;
  vec3 m = mapL(p); vec2 g = m.rg * 2. - 1., q = vec2(p.x * .5625, p.y); float A = m.b * J * (.72 + .28 * sin(W.x * .55 + p.x * 2.)), s = swell(q), w = ripple(q);
  vec2 d = (g * (s * .0145 + w * .0024) + vec2(.0045, -.002) * sin(W.x * .9 + q.y * 5.)) * A; d.x /= .75;
  vec3 c = texture2D(T, p - d).rgb; float k = ((swell(q + vec2(.0103, -.0041)) - s) * 1.9 + w * .10) * A; // light follows the slope of the wave
  c *= 1. + k * .42; return c + c * c * max(k, 0.) * .35;
}
#else
vec3 photo(vec2 p){ return texture2D(T, p).rgb; }
#endif
float ph(vec3 a, vec3 b, float e){ return pow(max(dot(a, b), 0.), e); }
void main(){
  vec3 n = normalize(N); bool back = n.z < 0.; if (back) n = -n;
  vec3 v = normalize(vec3(-P.xy, 3.4 - P.z)), l = normalize(vec3(-.45, .62, .64)), l2 = normalize(vec3(.7, -.1, .7));
  float bend = clamp(1. - n.z, 0., 1.);                              // 0 where it lies flat, so the photograph is untouched
  float lit = 1. + (dot(n, l) - l.z) * .85 + (dot(n, l2) - l2.z) * .25;
  // satin: the light stretches along the weave
  vec3 h = normalize(l + v); float along = dot(normalize(vec3(1., 0., -n.x / max(n.z, .2))), h), satin = pow(max(1. - along * along, 0.), 26.) * max(dot(n, l), 0.);
  float shine = (ph(n, h, 38.) * .34 + satin * .20) * smoothstep(.004, .10, bend);
  vec2 q = F.xy + (U - .5) * F.zw;
  vec3 base = back ? K * .92 : photo(q);
  if (back) { lit = .62 + lit * .5; shine *= 1.5; }
  lit = lit > .6 ? lit : .6 - (.6 - lit) * .5;
  vec3 col = base * lit; vec3 room = max(vec3(1.) - col, 0.);          // light only fills the room left, so pale photographs never burn out
  if (lit > 1.) col = base + (1. - base) * (1. - exp(-(lit - 1.) * base * 1.1));
  col += room * mix(vec3(1., .95, .9), base + .3, .6) * shine * 1.15;
  col += K * pow(1. - max(dot(n, v), 0.), 3.) * .35;                 // the edge glows with the colour of the silk
  gl_FragColor = vec4(col * D, 1.) * O;
}`;
/** How many pixels the moving photograph may use, best last. A phone that can't hold the pace goes down one, and then keeps still. */
const LIVE = [1.3, 1.75, 2.25];
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

type Live = { current: Props };
/** Without WebGL the looks are ordinary photographs, turned with the same swipe. */
function plain(el: HTMLElement, page: HTMLElement, live: Live, turn: { current: ((to: number) => void) | null }) {
  const show = (i: number) => { const s = live.current.sheets[i]; el.style.background = s ? `${s.silk} url("${s.uri}") center 30% / cover` : 'none'; page.style.touchAction = s ? 'none' : ''; };
  let y = NaN;
  const go = (d: number) => { const to = live.current.at + d; if (live.current.at < live.current.sheets.length && to >= 0) live.current.onAt(to); };
  const down = (e: PointerEvent) => { y = e.clientY; }, up = (e: PointerEvent) => { const d = e.clientY - y; if (Math.abs(d) > 60) go(d < 0 ? 1 : -1); }, wheel = (e: WheelEvent) => { if (Math.abs(e.deltaY) > 30) go(e.deltaY > 0 ? 1 : -1); };
  page.addEventListener('pointerdown', down); page.addEventListener('pointerup', up); page.addEventListener('wheel', wheel, { passive: true });
  turn.current = show; show(live.current.at);
  return () => { page.removeEventListener('pointerdown', down); page.removeEventListener('pointerup', up); page.removeEventListener('wheel', wheel); page.style.touchAction = ''; turn.current = null; };
}

/** Photographs printed on sheets of silk, one over the other. Pull the top one and it comes away as cloth, showing the next. */
export function Silk(props: Props) {
  const holder = useRef<HTMLDivElement>(null);
  const live = useRef(props); live.current = props;
  const key = props.sheets.map((s) => s.uri).join() + (props.frame ? [props.frame.left, props.frame.w] : '');
  useEffect(() => {
    const el = holder.current!; const canvas = document.createElement('canvas');
    Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', touchAction: 'none' }); const page = el.parentElement!; // the words over the photograph can be pulled as well
    const gl = canvas.getContext('webgl', { alpha: true, antialias: !pace.weak, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl) { live.current.onReady?.(); return plain(el, page, live, turn); }
    el.appendChild(canvas);
    const sh = (t: number, s: string) => { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
    // Two of them: the plain one while the silk is pulled or lies still, and the one with the wind, which costs more.
    const made = (frag: string) => {
      const g = gl.createProgram()!; gl.attachShader(g, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(g, sh(gl.FRAGMENT_SHADER, frag)); ['p', 'n', 'uv'].forEach((n, i) => gl.bindAttribLocation(g, i, n)); gl.linkProgram(g);
      const U = (n: string) => gl.getUniformLocation(g, n); return { g, A: U('A'), S: U('S'), Q: U('Q'), K: U('K'), F: U('F'), D: U('D'), O: U('O'), W: U('W'), J: U('J'), T: U('T'), M: U('M') };
    };
    const calm = made(FRAG); let windy: typeof calm | null = null;
    const buf = (n: string, size: number, data: Float32Array | null) => { const b = gl.createBuffer()!, a = ['p', 'n', 'uv'].indexOf(n); gl.bindBuffer(gl.ARRAY_BUFFER, b); if (data) gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, size, gl.FLOAT, false, 0, 0); return b; };
    const uv = new Float32Array(NX * NY * 2), idx = new Uint16Array((NX - 1) * (NY - 1) * 6);
    for (let y = 0, i = 0, k = 0; y < NY; y++) for (let x = 0; x < NX; x++, i++) {
      uv[i * 2] = (x / (NX - 1) - 0.5) * 1.05 + 0.5; uv[i * 2 + 1] = (y / (NY - 1) - 0.5) * 1.05 + 0.5;
      if (x < NX - 1 && y < NY - 1) { idx.set([i, i + NX, i + 1, i + 1, i + NX, i + NX + 1], k); k += 6; }
    }
    buf('uv', 2, uv); const bp = buf('p', 3, null), bn = buf('n', 3, null);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.enable(gl.DEPTH_TEST);

    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sheets = live.current.sheets; const tex: { t: WebGLTexture; w: number; h: number; ok: boolean; air?: WebGLTexture }[] = [];
    const load = (i: number) => {
      if (i < 0 || i >= sheets.length || tex[i]) return;
      const t = gl.createTexture()!; tex[i] = { t, w: 9, h: 16, ok: false };
      gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(rgb(sheets[i].silk).map((v) => v * 255)));
      const flt = () => { for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }; flt();
      if (sheets[i].air && !still) { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { queue.push(() => { if (dead) return; const m = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, m); flt(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); tex[i].air = m; }); draws(1); }; im.src = sheets[i].air!; }
      const put = (im: TexImageSource, w: number, h: number) => { if (dead) return; gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); Object.assign(tex[i], { w, h, ok: true }); (im as ImageBitmap).close?.(); draws(2); };
      // Decoded away from the main thread, and handed to the graphics chip between movements unless it is needed now.
      const later = (im: TexImageSource, w: number, h: number) => { if (cloth?.mode !== 'flat' && i !== top && i !== top + 1) queue.push(() => put(im, w, h)); else put(im, w, h); };
      const plainly = () => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => later(im, im.width, im.height); im.src = sheets[i].uri; };
      if (typeof createImageBitmap === 'undefined') plainly();
      else fetch(sheets[i].uri).then((r) => (r.ok ? r.blob() : Promise.reject(r.status))).then((b) => createImageBitmap(b)).then((im) => later(im, im.width, im.height)).catch(plainly);
    };
    const queue: (() => void)[] = [];
    let W = 0, H = 0, A = 0.46, full = 0, left = 0, cloth: Cloth, dead = false, raf = 0, inside = false, last = 0, time = 0, dirty = 0, at = live.current.at, top = at; // `top` is the sheet the cloth is; `at` is the look she is on
    // Standing still the photograph always has every pixel the screen can show: it is drawn once. Only moving silk may use fewer.
    const FULL = Math.min(devicePixelRatio || 1, 3); let swift = Math.min(FULL, pace.weak ? 1.5 : 2), sharp = FULL;
    // Nothing is drawn while nothing moves: `draws` asks for frames, and the loop stops by itself.
    // There is one loop only: a frame that asks for more drawing while it is being drawn must not start a second.
    const again = () => { if (!raf && !dead) raf = requestAnimationFrame(frame); };
    const draws = (n: number) => { dirty = Math.max(dirty, n); if (!raf && !inside) { last = 0; again(); } };
    const fit = () => { canvas.width = Math.round(full * sharp); canvas.height = Math.round(H * sharp); gl.viewport(0, 0, canvas.width, canvas.height); };
    const size = () => {
      const b = el.getBoundingClientRect(); if (!b.width || !b.height) return;
      const f = live.current.frame, w = Math.round(b.width * sharp), h = Math.round(b.height * sharp); if (cloth && canvas.width === w && canvas.height === h && W === (f?.w ?? b.width)) return draws(2);
      W = f?.w ?? b.width; H = b.height; full = b.width; left = f?.left ?? 0; canvas.style.transformOrigin = `${left + W / 2}px 50%`; fit(); if (!cloth || A !== W / H) { A = W / H; cloth = new Cloth(A); flat = new Cloth(A); } draws(2);
    };

    const draw = (i: number, c: Cloth, depth: number, zoom: number, dim: number) => {
      const x = tex[i]; if (!x) return;
      const ta = x.w / x.h, fx = ta > A ? A / ta : 1, fy = ta > A ? 1 : ta / A;
      const blown = !!x.air && breath > 0, u = blown ? (windy ??= made('#define AIR\n' + FRAG)) : calm; gl.useProgram(u.g);
      if (blown) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, x.air!); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.M, 1); gl.uniform1f(u.J, breath); gl.uniform3f(u.W, time + 3, tilt.x, tilt.y); }
      gl.bindTexture(gl.TEXTURE_2D, x.t); gl.uniform3fv(u.K, rgb(sheets[i].silk)); gl.uniform4f(u.F, 0.5, ta > A ? 0.5 : fy / 2 + (1 - fy) * 0.3, fx / zoom, fy / zoom); gl.uniform1f(u.D, dim); gl.uniform1f(u.S, depth); gl.uniform1f(u.A, A); gl.uniform1f(u.O, 1); gl.uniform2f(u.Q, W / full, (2 * left + W) / full - 1);
      gl.bindBuffer(gl.ARRAY_BUFFER, bp); gl.bufferData(gl.ARRAY_BUFFER, c.p, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, bn); gl.bufferData(gl.ARRAY_BUFFER, c.n, gl.DYNAMIC_DRAW);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    };
    // The wind. It rises once the curtain is open, and it is the first thing to go if the phone can't keep up.
    let breath = 0, air = LIVE.length - 1, seen = true, pulse = 0, count = 0; const tilt = { x: 0, y: 0 }, lean = { x: 0, y: 0, by: false };
    const blowing = () => !still && air >= 0 && seen && !document.hidden && !!live.current.alive && at < sheets.length && !!tex[at]?.air;
    let flat: Cloth, slow = 0, beat = 0, frames = 0, first = true, wait = 0, lifting = false;

    // At rest the photograph drifts closer. The canvas is one still picture then, and the browser moves it at no cost.
    const NEAR = 1.055, DRIFT = 0.045; let zoom = NEAR, drift: Animation | null = null;
    const rest = () => { if (still || drift || zoom > NEAR + DRIFT - 0.004) return; drift = canvas.animate([{ transform: 'scale(1)' }, { transform: `scale(${(NEAR + DRIFT) / zoom})` }], { duration: 9000, easing: 'cubic-bezier(.3,.3,.4,1)', fill: 'forwards' }); };
    const stir = () => { if (!drift) return; zoom *= 1 + ((NEAR + DRIFT) / zoom - 1) * (drift.effect?.getComputedTiming().progress ?? 0); drift.cancel(); drift = null; };

    const go = (to: number, side = 0) => {
      if (to === at || to < 0 || to > sheets.length) return;
      if (cloth.mode === 'away' || cloth.mode === 'back') finish();
      stir();
      if (to > at) { top = at; cloth.lay(); cloth.hold(side || 0.1, -0.35); cloth.move((side || 0.1) + 0.03, -0.3); cloth.toss(); at = to; }
      else { top = to; at = to; zoom = NEAR; cloth.above(); cloth.settle(); }
      tell();
    };
    const finish = () => { if (cloth.mode === 'away') { top = at; cloth.lay(); zoom = NEAR; } else if (cloth.mode === 'back') cloth.lay(); draws(2); };
    const tell = () => { for (const i of [at, at + 1, at - 1]) load(i); live.current.onAt(at); draws(2); };
    // Once, a corner lifts by itself, to show that the photograph is silk and can be pulled.
    const lift = () => { if (!from && !at && !still && cloth.mode === 'flat') { stir(); lifting = true; wait = time; top = at; cloth.lay(); cloth.hold(A * 0.62, -0.86); draws(2); } };

    const frame = (now: number) => { raf = 0; if (dead) return; inside = true; turnOver(now); inside = false; if (dirty > 0) again(); };
    const turnOver = (now: number) => {
      // Two frames can carry the same time, and a step of no length would tear the cloth apart.
      const gap = last ? now - last : 16.7, dt = Math.max(0.004, Math.min(gap / 1000, 0.034)); last = now; time += dt;
      if (lifting) {
        const k = (time - wait) / 1.15;
        if (from || at || cloth.mode !== 'held') lifting = false;
        else if (k >= 1) { lifting = false; cloth.settle(); } else { const e = Math.sin((k * Math.PI) / 2); cloth.move(A * 0.62 - 0.16 * e, -0.86 + 0.24 * e); }
      }
      const wind = blowing(); const pulled = cloth.mode !== 'flat'; breath += ((wind && !pulled ? 1 : 0) - breath) * Math.min(1, dt * (pulled ? 9 : 1.6)); // in her hand it is the cloth that moves, and the wind would only cost frames
      if (breath < (pulled ? 0.04 : 0.004) && !(wind && !pulled)) breath = 0;
      if (!lean.by) { lean.x = Math.sin(time * 0.5) * 0.7; lean.y = Math.cos(time * 0.37) * 0.5; } tilt.x += (lean.x - tilt.x) * Math.min(1, dt * 3); tilt.y += (lean.y - tilt.y) * Math.min(1, dt * 3);
      let moving = cloth.mode !== 'flat';
      if (moving) {
        const t0 = performance.now(), n = dt > 0.022 && slow < 3 ? 2 : 1; for (let i = 0; i < n; i++) cloth.step(dt / n, time);
        slow = slow * 0.8 + ((performance.now() - t0) / n) * 0.2; if (slow > 4 && cloth.care > 3) cloth.care--;
        beat = beat * 0.9 + Math.min(gap, 50) * 0.1; frames++;
      }
      if (cloth.mode === 'away' && cloth.gone) finish();
      moving = cloth.mode !== 'flat';
      const all = at >= sheets.length && !moving; canvas.style.pointerEvents = all ? 'none' : 'auto'; canvas.style.visibility = all ? 'hidden' : 'visible'; page.style.touchAction = all ? '' : 'none'; page.style.userSelect = all ? '' : 'none';
      if (all) { dirty = 0; return; }
      const want = moving ? swift : breath > 0 ? Math.min(FULL, LIVE[Math.max(air, 0)]) : FULL; if (sharp !== want) { sharp = want; fit(); }
      dirty--;
      const shown = moving ? Math.min(1, Math.max(0, (cloth.p[(NY - 1) * NX * 3 + 1 + (NX >> 1) * 3] + 1.05) / 2.1)) : 0; // how much of the sheet below is bare
      if (!lifting) live.current.onPull(shown);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // The nearest first, so that what it covers is never worked out.
      if (top < sheets.length) draw(top, cloth, 0, zoom, 1);
      if (moving && top + 1 < sheets.length) draw(top + 1, flat, -0.5, NEAR + 0.06 * (1 - Math.min(1, shown * 1.4)), 0.62 + 0.38 * Math.min(1, shown * 1.7));
      if (first && tex[at]?.ok) { first = false; live.current.onReady?.(); load(at + 1); }
      if (moving || dirty > 0) { again(); return; }
      if (!first && !drift) rest(); if (queue.length) { while (queue.length) queue.shift()!(); }
      if (blowing() || breath > 0) {
        pulse = pulse ? pulse * 0.95 + Math.min(gap, 80) * 0.05 : 16.7; if (++count > 50 && pulse > 38) { count = 0; pulse = 0; air--; } // 30 a second is a phone saving its battery, not one that struggles
        again(); return;
      }
      // Resting.
      if (frames > 40 && beat > 24 && swift > 1.2) { swift = Math.max(1.2, swift - 0.4); try { localStorage.setItem('remai-pace-2', '1'); } catch { /* private browsing */ } } // it struggled: fewer pixels in the next pull
      if (frames > 40) { frames = 0; beat = 0; }
    };
    size(); const watch = new ResizeObserver(size); watch.observe(el);
    const eye = new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; if (seen) draws(2); }); eye.observe(el);
    const wake = () => { if (!document.hidden) draws(2); }; document.addEventListener('visibilitychange', wake);
    // It has depth: it leans with the mouse, or with the phone in her hand.
    const mouse = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; lean.by = true; lean.x = 1 - (e.clientX / innerWidth) * 2; lean.y = 1 - (e.clientY / innerHeight) * 2; };
    let g0 = NaN, b0 = NaN; const turned = (e: DeviceOrientationEvent) => { if (e.gamma == null || e.beta == null) return; if (g0 !== g0) { g0 = e.gamma; b0 = e.beta; } g0 += (e.gamma - g0) * 0.01; b0 += (e.beta - b0) * 0.01; lean.by = true; const lim = (v: number) => Math.max(-1, Math.min(1, v / 14)); lean.x = lim(g0 - e.gamma); lean.y = lim(b0 - e.beta); };
    if (!still) { addEventListener('pointermove', mouse, { passive: true }); addEventListener('deviceorientation', turned); }
    load(at);

    // hands
    let from: { x: number; y: number; t: number; up: boolean | null } | null = null, lx = 0, ly = 0, vy = 0, lt = 0, aside = 0; // aside: how far from the sheet the hand took hold
    const X = (e: PointerEvent) => ((e.clientX - el.getBoundingClientRect().left - left) / W * 2 - 1) * A - aside, Y = (e: PointerEvent) => 1 - ((e.clientY - el.getBoundingClientRect().top) / H) * 2;
    const down = (e: PointerEvent) => { if (at >= sheets.length || !e.isPrimary || (e.target as Element).closest('[role=dialog],[aria-modal]')) return; if (cloth.mode === 'away' || cloth.mode === 'back') finish(); aside = 0; { const x = X(e); aside = x - Math.max(-A * .9, Math.min(A * .9, x)); } from = { x: X(e), y: Y(e), t: e.timeStamp, up: null }; lx = from.x; ly = from.y; lt = e.timeStamp; vy = 0; };
    const move = (e: PointerEvent) => {
      if (!from) return; const x = X(e), y = Y(e), dy = y - from.y;
      if (from.up === null) {
        if (Math.hypot(x - from.x, dy) < 0.025) return;
        try { page.setPointerCapture(e.pointerId); } catch { /* a pointer that already left */ }
        lifting = false; stir();
        from.up = dy > 0 || Math.abs(x - from.x) > Math.abs(dy) * 1.2;
        if (from.up) { top = at; cloth.lay(); cloth.hold(from.x, from.y); }
        else if (at > 0) { top = at - 1; zoom = NEAR; load(top); cloth.above(); cloth.hold(from.x, 1.1); }
        else { from.up = true; top = at; cloth.lay(); cloth.hold(from.x, from.y); }
      }
      draws(2);
      vy = vy * 0.6 + ((y - ly) / Math.max(8, e.timeStamp - lt)) * 400; lx = x; ly = y; lt = e.timeStamp;
      cloth.move(x, from.up ? y : 1.1 + dy * 1.7);
    };
    const up = (e: PointerEvent) => {
      if (!from) return; const f = from; from = null;
      if (f.up === null) { if (e.target === canvas && Math.abs(aside) < A * .1 && e.type === 'pointerup' && e.timeStamp - f.t < 450) live.current.onTap(at); return; }
      dragged = e.timeStamp; draws(2);
      if (f.up) { if (ly - f.y > 0.42 || vy > 0.9 || Math.abs(lx - f.x) > A * 0.9) { cloth.toss(); at++; tell(); } else { cloth.settle(); live.current.onPull(0); } }
      else if (f.y - ly > 0.3 || vy < -0.9) { at--; cloth.settle(); tell(); } else { cloth.toss(); }
    };
    // A pull that began on a button is not a press.
    let dragged = -1e9; const click = (e: MouseEvent) => { if (e.timeStamp - dragged < 80) { e.stopPropagation(); e.preventDefault(); } };
    let quiet = 0;
    const wheel = (e: WheelEvent) => { if (at >= sheets.length) return; e.preventDefault(); if (e.timeStamp - quiet < 700 || Math.abs(e.deltaY) < 12) return; quiet = e.timeStamp; go(at + (e.deltaY > 0 ? 1 : -1)); };
    const on: [string, (e: never) => void, AddEventListenerOptions?][] = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['click', click, { capture: true }], ['wheel', wheel, { passive: false }]];
    for (const [n, f, o] of on) page.addEventListener(n, f as EventListener, o);
    wakeUp.current = () => draws(2); turn.current = go; peekAt.current = () => setTimeout(lift, 2200);
    return () => { dead = true; for (const [n, f, o] of on) page.removeEventListener(n, f as EventListener, o); page.style.touchAction = ''; turn.current = null; peekAt.current = null; cancelAnimationFrame(raf); watch.disconnect(); eye.disconnect(); document.removeEventListener('visibilitychange', wake); removeEventListener('pointermove', mouse); removeEventListener('deviceorientation', turned); wakeUp.current = null; canvas.remove(); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
  }, [key]);
  // Buttons and the page underneath can turn the sheets too.
  const turn = useRef<((to: number) => void) | null>(null), peekAt = useRef<(() => ReturnType<typeof setTimeout>) | null>(null);
  const wakeUp = useRef<(() => void) | null>(null); useEffect(() => { if (props.alive) wakeUp.current?.(); }, [props.alive]);
  useEffect(() => { if (props.jump) turn.current?.(props.jump.to); }, [props.jump]);
  useEffect(() => { if (!props.peek) return; const t = peekAt.current?.(); return () => clearTimeout(t); }, [props.peek]);
  return <div ref={holder} data-silk="" data-photo="" style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }} />;
}
