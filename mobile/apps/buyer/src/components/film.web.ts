/*
 * Plays a film with transparency. Phones have no common video format for that, so each film carries its colour in the top
 * half and its shape in the bottom half, and the two are joined here. A film that can't play calls `fail`, once.
 */
const VERT = 'attribute vec2 a; varying vec2 u; uniform vec2 F; void main(){ u = vec2(.5 + a.x * .5 * F.x, .5 - a.y * .5 * F.y); gl_Position = vec4(a, 0., 1.); }';
const FRAG = `precision mediump float; varying vec2 u; uniform sampler2D T;
void main(){ float y = clamp(u.y, .002, .998) * .5; float a = smoothstep(.03, .97, texture2D(T, vec2(u.x, y + .5)).g); gl_FragColor = vec4(min(texture2D(T, vec2(u.x, y)).rgb, vec3(a)), a); }`;
const RATIO = 540 / 1170, LATE = 3500; // on a slow line the store matters more than the show

export const stillness = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** `tick` gets the film's time in seconds after each frame, and whether it has ended. Returns a function that removes it. */
export function film(box: HTMLElement, src: string, { from = 0, tick, fail }: { from?: number; tick: (t: number, ended: boolean) => void; fail: () => void }) {
  const video = document.createElement('video'), canvas = document.createElement('canvas');
  let live = true, raf = 0, drawn = false, url = '';
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  const stop = () => { live = false; clearTimeout(late); cancelAnimationFrame(raf); video.pause(); video.removeAttribute('src'); video.load(); if (url) URL.revokeObjectURL(url); canvas.remove(); gl?.getExtension('WEBGL_lose_context')?.loseContext(); };
  const give = () => { if (live && !drawn) { stop(); fail(); } };
  const late = setTimeout(give, LATE);
  if (!gl) { setTimeout(give); return stop; }
  Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%' }); box.appendChild(canvas);
  const sh = (t: number, s: string) => { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); return x; };
  const g = gl.createProgram()!; gl.attachShader(g, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(g, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(g); gl.useProgram(g);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(g, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const r = box.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), here = r.width / r.height;
  canvas.width = r.width * d; canvas.height = r.height * d; gl.viewport(0, 0, canvas.width, canvas.height);
  gl.uniform2f(gl.getUniformLocation(g, 'F'), here > RATIO ? 1 : here / RATIO, here > RATIO ? RATIO / here : 1);

  Object.assign(video, { muted: true, playsInline: true, preload: 'auto' });
  video.setAttribute('playsinline', ''); video.setAttribute('muted', '');
  if (from) video.addEventListener('loadedmetadata', () => { video.currentTime = from; }, { once: true });
  const frame = () => {
    if (!live) return; raf = requestAnimationFrame(frame);
    const t = video.currentTime; if (video.readyState < 2 || t < from - 0.1) return;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    drawn = true; tick(t, video.ended || t >= video.duration - 0.04);
  };
  raf = requestAnimationFrame(frame);
  video.addEventListener('error', give);
  // Fetched whole first: iPhones refuse films from hosts that don't serve byte ranges, and Cloudflare Pages doesn't.
  fetch(src).then((r) => (r.ok ? r.blob() : Promise.reject(r.status))).then((b) => { if (!live) return; url = URL.createObjectURL(b); video.src = url; return video.play(); }).catch(give); // a phone in low-power mode refuses films too
  return stop;
}
