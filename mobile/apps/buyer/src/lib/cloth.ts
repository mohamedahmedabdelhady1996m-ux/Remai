/*
 * A sheet of silk the size of the screen, moved by hand. Points on a grid keep their distance from their neighbours
 * (Verlet, as in game cloth), air pushes against its folds, and a soft pull brings it back to lying flat.
 * Units: the screen is 2 tall and 2 * aspect wide, centred on zero; z comes towards the viewer.
 */
// A phone that has shown itself slow, or has little to work with, gets a coarser weave. It still folds like silk.
const nav = globalThis.navigator as (Navigator & { deviceMemory?: number }) | undefined;
export const pace = { weak: (nav?.hardwareConcurrency ?? 8) <= 4 || (nav?.deviceMemory ?? 8) <= 3 };
try { if (globalThis.localStorage?.getItem('remai-pace-2')) pace.weak = true; } catch { /* private browsing */ }
export const NX = pace.weak ? 26 : 30, NY = pace.weak ? 52 : 60;
const N = NX * NY, OVER = 1.05; // a little larger than the screen, so its edge never shows at rest

export class Cloth {
  p = new Float32Array(N * 3); q = new Float32Array(N * 3); home = new Float32Array(N * 3); n = new Float32Array(N * 3);
  mode: 'flat' | 'held' | 'away' | 'back' = 'flat';
  t = 0; // seconds in this mode
  care = pace.weak ? 5 : 8; // passes over the links each step
  private dx = 0; private dy = 0; private grip = new Float32Array(N); private off = new Float32Array(N * 2); private hx = 0; private hy = 0; private vx = 0; private last = 1 / 60;

  constructor(public aspect: number) {
    this.dx = (2 * aspect * OVER) / (NX - 1); this.dy = (2 * OVER) / (NY - 1);
    for (let y = 0, i = 0; y < NY; y++) for (let x = 0; x < NX; x++, i += 3) { this.home[i] = (x - (NX - 1) / 2) * this.dx; this.home[i + 1] = ((NY - 1) / 2 - y) * this.dy; }
    this.lay();
  }
  lay() { this.p.set(this.home); this.q.set(this.home); this.mode = 'flat'; this.t = 0; this.normals(); }
  /** Hangs it just above the screen, gathered, ready to be pulled down. */
  above() {
    for (let i = 0; i < N * 3; i += 3) { const x = this.home[i], y = this.home[i + 1]; this.p[i] = x * 0.86 + 0.12; this.p[i + 1] = 1.08 + (y + 1) * 0.8; this.p[i + 2] = 0.1 + 0.09 * Math.sin(x * 16 + y * 2) + 0.05 * Math.sin(y * 9); }
    this.q.set(this.p); this.normals();
  }
  /** Takes hold at a point; the hand gathers a patch and carries what is above it, so the sheet lifts away instead of rolling up. */
  hold(x: number, y: number) {
    this.mode = 'held'; this.t = 0; this.hx = x; this.hy = y; this.vx = 0;
    for (let i = 0; i < N; i++) { const a = this.p[i * 3] - x, b = this.p[i * 3 + 1] - y; this.grip[i] = Math.exp(-(a * a * 0.7 + b * b * (b > 0 ? 0.13 : 1)) / 0.09); this.off[i * 2] = a; this.off[i * 2 + 1] = b; }
  }
  move(x: number, y: number) { this.vx = x - this.hx; this.hx = x; this.hy = y; }
  /** Throws it up and off the screen. */
  toss() { this.mode = 'away'; this.t = 0; }
  settle() { this.mode = 'back'; this.t = 0; }
  get gone() { if (this.mode !== 'away') return false; if (this.t > 1.5) return true; for (let i = 1; i < N * 3; i += 9) if (this.p[i] < 1.12) return false; return true; }

  step(dt: number, time: number) {
    if (this.mode === 'flat' || !(dt > 0)) return;
    this.t += dt;
    // Any frame rate moves the same: what was tuned at 90 steps a second is stretched to the length of this one.
    const keep = dt / this.last, beat = dt * 90; this.last = dt;
    const { p, q, n, home, grip, off } = this, d2 = dt * dt, away = this.mode === 'away', held = this.mode === 'held', back = this.mode === 'back';
    const damp = keep * Math.pow(back ? 0.90 : away ? 0.985 : 0.95, beat), holdOn = 1 - Math.pow(0.45, beat), pull = back ? 40 + this.t * 130 : held ? 3.2 : 0, side = Math.max(-1, Math.min(1, this.vx * 40)) || 0.35;
    for (let i = 0, k = 0; i < N * 3; i += 3, k++) {
      const x = p[i], y = p[i + 1], z = p[i + 2];
      const vx = (x - q[i]) * damp, vy = (y - q[i + 1]) * damp, vz = (z - q[i + 2]) * damp;
      let ax = (home[i] - x) * pull, ay = (home[i + 1] - y) * pull, az = -z * (pull + (away ? 1 : 8));
      if (!back) {
        // air catches the cloth along its normal; slow gusts, stronger as it flies
        const g = (away ? 6 : 1.2) * (Math.sin(x * 5.2 + y * 2.1 + time * 4) + 0.8 * Math.sin(x * 8.4 - y * 2.6 - time * 5) + 0.4 * Math.sin(x * 3 + y * 6 + time * 6));
        const drag = ((vx * n[i] + vy * n[i + 1] + vz * n[i + 2]) / dt) * 3;
        ax += n[i] * (g - drag); ay += n[i + 1] * (g - drag); az += n[i + 2] * (g - drag);
      }
      if (away) { const row = home[i + 1]; const up = Math.min(1, this.t * 3.2) * (13 + 5 * row + 9 * grip[k]); ay += up; ax += side * up * 0.32; az += 2.4 * Math.sin(x * 4 + this.t * 6) + 1.2; }
      q[i] = x; q[i + 1] = y; q[i + 2] = z;
      p[i] = x + vx + ax * d2; p[i + 1] = y + vy + ay * d2; p[i + 2] = z + vz + az * d2;
      if (held && grip[k] > 0.02) { const g = grip[k] * holdOn; p[i] += (this.hx + off[k * 2] * 0.86 - p[i]) * g; p[i + 1] += (this.hy + off[k * 2 + 1] * 0.92 - p[i + 1]) * g; p[i + 2] += (0.16 * grip[k] - p[i + 2]) * g; }
    }
    const rounds = back ? 4 : this.care;
    for (let r = 0; r < rounds; r++) { this.links(1, 0, this.dx, 1); this.links(0, 1, this.dy, 1); this.links(1, 1, Math.hypot(this.dx, this.dy), 0.4); this.links(-1, 1, Math.hypot(this.dx, this.dy), 0.4); this.links(3, 0, this.dx * 3, 0.3); this.links(0, 3, this.dy * 3, 0.45); if (r % 3 === 0) { this.links(6, 0, this.dx * 6, 0.12); this.links(0, 8, this.dy * 8, 0.3); } }
    this.normals();
    if (back) { let far = 0; for (let i = 0; i < N * 3; i += 7) far = Math.max(far, Math.abs(p[i] - home[i])); if ((far < 0.002 && this.t > 0.3) || this.t > 1.6) this.lay(); }
  }
  private links(ox: number, oy: number, len: number, stiff: number) {
    const { p } = this, step = (oy * NX + ox) * 3;
    for (let y = 0; y < NY - oy; y++) for (let x = Math.max(0, -ox); x < NX - Math.max(0, ox); x++) {
      const i = (y * NX + x) * 3, j = i + step;
      const a = p[j] - p[i], b = p[j + 1] - p[i + 1], c = p[j + 2] - p[i + 2], d = Math.sqrt(a * a + b * b + c * c) + 1e-7;
      const s = ((d - len) / d) * 0.5 * (d > len ? stiff : stiff * 0.8); // the long links keep the folds wide, as silk folds, not paper
      p[i] += a * s; p[i + 1] += b * s; p[i + 2] += c * s; p[j] -= a * s; p[j + 1] -= b * s; p[j + 2] -= c * s;
    }
  }
  private normals() {
    const { p, n } = this;
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
      const i = (y * NX + x) * 3, l = x ? i - 3 : i, r = x < NX - 1 ? i + 3 : i, u = y ? i - NX * 3 : i, d = y < NY - 1 ? i + NX * 3 : i;
      const ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2], bx = p[u] - p[d], by = p[u + 1] - p[d + 1], bz = p[u + 2] - p[d + 2];
      const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, m = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) + 1e-9);
      n[i] = nx * m; n[i + 1] = ny * m; n[i + 2] = nz * m;
    }
  }
}
