import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Asset } from 'expo-asset';

/*
 * The entrance: a drop of gold falls through the dark, runs through the MR monogram and lights a velvet curtain,
 * which then opens on the first look. Drawn by the phone's graphics chip, so it stays sharp and weighs very little.
 * gold.webp holds the logo's colour (top) and its cut-out (bottom). gold-data.webp holds, on top, the direction each
 * point of the metal faces and the moment the gold reaches it; below, the glow around the logo.
 */
const FRAG = `
precision highp float;
uniform vec2 R; uniform float t, P, T; uniform vec2 L; uniform sampler2D A, D;
const float PI = 3.14159265;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float ease(float x){ x = clamp(x, 0., 1.); return x*x*x*(x*(x*6.-15.)+10.); }
void main(){
  vec2 px = vec2(gl_FragCoord.x, R.y - gl_FragCoord.y) / P;      // points from the top left
  vec2 S = R / P;
  float rise = ease((t - 2.35) / 0.8);
  float W = mix(min(S.x * 0.8, 380.), 84., rise);
  vec2 mid = mix(vec2(S.x * 0.5, S.y * 0.43), vec2(S.x * 0.5, T + 43.), rise);
  vec2 q = (px - mid) / vec2(W, W * 0.7546) + 0.5;                // inside the logo: 0 to 1
  float flow = clamp((t - 0.42) / 1.28, 0., 1.); flow = 1. - pow(1. - flow, 1.55);
  float lit = smoothstep(0.42, 1.8, t);

  // velvet curtain, two halves, the hem trailing behind the rail
  float half_ = S.x * 0.5, u = abs(px.x - half_) / half_, y = px.y / S.y;
  float o = ease((t - 2.3 - y * 0.22) / 0.78) * 1.12;
  float s = (u - o) / max(1.12 - o, 0.03);
  float folds = mix(3.6, 5.2, o), ph = s * folds * 2. * PI + sin(y * 3.1 + s * 4.) * 0.5 + sin(t * 1.3 + s * 5.) * 0.12;
  float fold = cos(ph) * (0.62 + 0.6 * o) + cos(ph * 2.3 + 1.7) * 0.22;
  float side = px.x < half_ ? -1. : 1.;
  vec3 n = normalize(vec3(fold * side, 0.05 * sin(ph), 1.));
  vec2 to = (mid - px) / S.y; float near = exp(-dot(to, to) * 5.5);
  vec3 l = normalize(vec3(to * 1.6, 0.42));
  float dif = max(dot(n, l), 0.), sheen = pow(1. - abs(n.z), 1.6);
  vec3 velvet = vec3(0.80, 0.055, 0.27);
  vec3 cloth = velvet * (dif * (0.22 + 1.05 * near) + 0.05) + vec3(1., 0.36, 0.45) * sheen * 0.34 * (0.25 + near) + vec3(1., .6, .5) * pow(dif, 14.) * 0.22 * near;
  cloth *= lit * (1. + 0.06 * noise(px * 1.7)) * smoothstep(-0.02, 0.10, s + 0.02 + 0.06 * (1. - o));
  float trim = smoothstep(0.034, 0.028, s) * smoothstep(0.0, 0.006, s) * smoothstep(0.02, 0.1, o);
  cloth = mix(cloth, vec3(0.98, 0.74, 0.36) * (0.35 + 0.75 * dif), trim);
  float a = smoothstep(0., 0.004, u - o + 0.0001 + (o < 0.0005 ? 1. : 0.));
  float shade = (1. - a) * exp(-(o - u) * 16.) * 0.42;           // the shadow it drops on the store
  vec3 col = cloth * a; float alpha = max(a, shade);

  // the falling drop
  float topY = mid.y - W * 0.3773; vec2 land = vec2(mid.x + (0.33 - 0.5) * W, topY);
  float f = clamp(t / 0.44, 0., 1.); float dy = mix(-60., land.y, f * f);
  if (t > 0.02 && t < 0.62) {
    float after = smoothstep(0.44, 0.62, t);
    vec2 e = px - vec2(land.x, dy); float tail = clamp(-e.y / 120., 0., 1.);
    float r = 8.5 * (1. - tail) * (e.y > 0. ? 1. : 1. - tail * 0.4) * (1. - after);
    float d = length(vec2(e.x, e.y > 0. ? e.y : max(-e.y - 120., 0.)));
    float body = smoothstep(r + 1., r - 1., d) * step(0.5, r);
    float shine = 0.55 + 0.45 * smoothstep(-3., 3., -e.x) ;
    col += body * vec3(1.25, 0.88, 0.40) * shine + vec3(1., 0.62, 0.22) * exp(-length(e * vec2(1., e.y > 0. ? 1. : 0.35)) / 26.) * 0.55 * (1. - after);
    float ring = t - 0.44; if (ring > 0.) col += vec3(1., .72, .32) * exp(-pow((length(px - land) - ring * 330.) / 5., 2.)) * (1. - after) * 0.5;
  }

  // the gold itself
  if (q.x > -0.25 && q.x < 1.25 && q.y > -0.3 && q.y < 1.3) {
    vec2 c = clamp(q, 0.002, 0.998); float inside = step(abs(q.x - 0.5), 0.5) * step(abs(q.y - 0.5), 0.5);
    vec4 d0 = texture2D(D, vec2(c.x, c.y * 0.5)); vec4 g = texture2D(D, vec2(c.x, 0.5 + c.y * 0.5));
    float when = d0.b + (noise(q * 38.) - 0.5) * 0.035;
    float age = (flow * 1.06 - when);                              // how long ago the gold got here
    float on = smoothstep(0., 0.012, age);
    float hot = exp(-max(age, 0.) * 7.) * (1. - smoothstep(1.7, 2.1, t));
    vec3 base = texture2D(A, vec2(c.x, c.y * 0.5)).rgb; float cut = texture2D(A, vec2(c.x, 0.5 + c.y * 0.5)).r;
    vec2 wob = vec2(noise(q * 22. + t * 5.), noise(q * 22. - t * 5. + 9.)) - 0.5;
    vec3 m = normalize(vec3((d0.xy - 0.5) * 2.4 + wob * hot * 2.6, 0.75));
    vec3 key = normalize(vec3(L.x + cos(t * 1.5) * 0.7, L.y - 0.65, 0.75)), h = normalize(key + vec3(0., 0., 1.));
    float spec = pow(max(dot(m, h), 0.), 42.), rim = pow(1. - m.z, 2.5);
    float sweep = exp(-pow((q.x + q.y * 0.45 - mix(-0.5, 1.9, smoothstep(1.55, 2.35, t))) / 0.10, 2.));
    vec3 gold = base * (0.72 + 0.55 * max(dot(m, key), 0.)) + vec3(1., 0.86, 0.55) * (spec * 0.75 + rim * 0.18 + sweep * 0.75) * cut;
    gold = mix(gold, vec3(1.35, 0.93, 0.45) * (0.7 + 0.6 * spec) * cut, clamp(hot, 0., 1.) * 0.85);
    float keep = 1. - smoothstep(0.93, 1., (t - 2.35) / 0.95);
    float halo = (g.r * 0.55 + g.g * 0.35) * smoothstep(0., 0.08, age + 0.03) * (0.5 + 0.9 * hot) * inside * (1. - rise);
    halo *= smoothstep(0., .12, q.x) * smoothstep(1., .88, q.x) * smoothstep(0., .12, q.y) * smoothstep(1., .88, q.y);
    col += vec3(1., 0.55, 0.20) * halo * 0.55;
    float drop = texture2D(D, vec2(clamp(c.x - 0.008, 0., 1.), 0.5 + clamp(c.y - 0.022, 0.01, 0.99) * 0.5)).g * inside * on * (1. - rise);
    col *= 1. - 0.55 * drop * (1. - cut);                          // it stands off the cloth
    float k = cut * on * inside;
    col = mix(col, gold, k) ; alpha = max(alpha * 1., k);
    if (keep < 1.) { col *= mix(1., keep, k); alpha *= mix(1., keep, k); }
  }
  col = col / (1. + max(max(col.r, max(col.g, col.b)) - 0.92, 0.) * 0.8);
  gl_FragColor = vec4(min(col, vec3(alpha)), alpha);
}`;
const END = 3.35; // seconds
const OPEN = 2.35;

const image = (uri: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = uri; });

export function Entrance({ onOpen, onGone }: { onOpen: () => void; onGone: () => void }) {
  const holder = useRef<HTMLDivElement>(null);
  const skip = useRef(false);
  const { top } = useSafeAreaInsets();
  useEffect(() => {
    let live = true, raf = 0, opened = false;
    const open = () => { if (!opened) { opened = true; onOpen(); } };
    const leave = () => { if (live) { live = false; cancelAnimationFrame(raf); open(); onGone(); } };
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // On a slow line the store matters more than the show.
    const late = setTimeout(() => { if (live && !raf) leave(); }, still ? 0 : 2500);
    const canvas = document.createElement('canvas');
    Object.assign(canvas.style, { width: '100%', height: '100%', display: 'block' });
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl || still) { leave(); return () => clearTimeout(late); }
    Promise.all([Asset.fromModule(require('../../assets/gold.webp')).uri, Asset.fromModule(require('../../assets/gold-data.webp')).uri].map(image)).then((pics) => {
      if (!live || !holder.current) return;
      const shader = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader'); return s; };
      const prog = gl.createProgram()!;
      gl.attachShader(prog, shader(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }'));
      gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'a'); const at = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
      pics.forEach((p, i) => {
        gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, p);
        for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      });
      const U = (n: string) => gl.getUniformLocation(prog, n);
      gl.uniform1i(U('A'), 0); gl.uniform1i(U('D'), 1);
      holder.current.appendChild(canvas);
      const box = holder.current.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(box.width * dpr); canvas.height = Math.round(box.height * dpr); gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(U('R'), canvas.width, canvas.height); gl.uniform1f(U('P'), dpr); gl.uniform1f(U('T'), top);
      const uT = U('t'), uL = U('L'); let t = 0, last = 0;
      const frame = (now: number) => {
        if (!live) return;
        t += last ? Math.min((now - last) / 1000, 0.05) : 0; last = now;
        if (skip.current && t < 2.3) t = 2.3;
        if (t >= OPEN) open();
        if (t >= END) return leave();
        gl.uniform1f(uT, t); gl.uniform2f(uL, tilt.x, tilt.y); gl.drawArrays(gl.TRIANGLES, 0, 3);
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    }).catch(leave);
    // The light follows the finger, or the phone as it tips.
    const tilt = { x: -0.2, y: 0 };
    const move = (e: PointerEvent) => { tilt.x = (e.clientX / innerWidth - 0.5) * 1.6; tilt.y = (e.clientY / innerHeight - 0.5) * 1.2; };
    const tip = (e: DeviceOrientationEvent) => { if (e.gamma !== null) { tilt.x = Math.max(-1, Math.min(1, e.gamma / 28)); tilt.y = Math.max(-1, Math.min(1, ((e.beta ?? 45) - 45) / 40)); } };
    addEventListener('pointermove', move); addEventListener('deviceorientation', tip);
    return () => { live = false; clearTimeout(late); cancelAnimationFrame(raf); removeEventListener('pointermove', move); removeEventListener('deviceorientation', tip); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
  }, []);
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 50 }]} accessibilityLabel="ريماي">
      <div ref={holder} onClick={() => { skip.current = true; }} style={{ position: 'absolute', inset: 0 }} />
    </View>
  );
}
