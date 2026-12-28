// A field of short strokes, each resting at one of four angles (0, 45, 90, 135
// degrees), like the photons in BB84. Strokes start out spinning, then settle
// in a wave. A pointer pulls nearby strokes round to face it.

export interface Cell {
  /** Centre of the stroke in field units, 0 to 1 */
  x: number;
  y: number;
  /** Resting angle in steps of 45 degrees */
  turn: number;
  /** Weight per theme, 0 to 1 */
  dark: number;
  light: number;
}

interface Options {
  /** Size of one cell in field units */
  pitch: number;
  /** Point the settling wave starts from, in field units */
  origin?: [number, number];
  /** Pointer reach in CSS pixels */
  reach?: number;
  still?: boolean;
  onSettled?: () => void;
}

const HALF = Math.PI / 2;
const BUCKETS = 7;

/** Shortest way round between two undirected angles */
const turnTo = (d: number) => {
  d = (d + HALF) % Math.PI;
  if (d < 0) d += Math.PI;
  return d - HALF;
};

export class StrokeField {
  private ctx: CanvasRenderingContext2D;
  private n: number;
  private angle: Float32Array;
  private spin: Float32Array;
  private size: Float32Array;
  private free: Float32Array;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private raf = 0;
  private last = 0;
  private clock = 0;
  private visible = false;
  private inks = ["#0a0", "#f0a"];
  private isDark = true;
  private pointer = { x: 0, y: 0, pull: 0, on: false };
  private waves: { x: number; y: number; r: number; power: number }[] = [];
  private leave = 0;
  private hole = { x: 0.5, y: 0.5, r: 0 };
  private settledAt: number;
  private settled = false;
  private io: IntersectionObserver;
  private ro: ResizeObserver;

  constructor(private canvas: HTMLCanvasElement, private cells: Cell[], private opt: Options) {
    this.ctx = canvas.getContext("2d")!;
    const n = (this.n = cells.length);
    this.angle = new Float32Array(n);
    this.spin = new Float32Array(n);
    this.size = new Float32Array(n);
    this.free = new Float32Array(n);
    const [ox, oy] = opt.origin ?? [0.5, 0.5];
    let latest = 0;
    for (let i = 0; i < n; i++) {
      const c = cells[i];
      const rest = (c.turn * Math.PI) / 4;
      if (opt.still) {
        this.angle[i] = rest;
        this.size[i] = 1;
      } else {
        this.angle[i] = Math.random() * Math.PI;
        this.spin[i] = (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 9);
        this.size[i] = 0.3;
        this.free[i] = 0.35 + Math.hypot(c.x - ox, c.y - oy) * 1.5 + Math.random() * 0.25;
        latest = Math.max(latest, this.free[i]);
      }
    }
    this.settledAt = latest + 0.5;
    this.readInks();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.io = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      if (this.visible) this.wake();
    });
    this.io.observe(canvas);
    this.resize();
  }

  /** Pick the two inks up from CSS, so the field follows the theme */
  readInks() {
    const css = getComputedStyle(this.canvas);
    this.inks = [css.getPropertyValue("--ink-a").trim() || "#0a0", css.getPropertyValue("--ink-b").trim() || "#f0a"];
    this.isDark = document.documentElement.classList.contains("dark");
    this.wake();
  }

  point(x: number, y: number) {
    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.on = true;
    this.wake();
  }

  release() {
    this.pointer.on = false;
    this.wake();
  }

  /** Send a ring of disturbance out from a point (field units) */
  wave(x: number, y: number, power = 1) {
    if (this.opt.still) return;
    this.waves.push({ x: x * this.w, y: y * this.h, r: 0, power });
    this.wake();
  }

  /** 0 is at rest, 1 is gone. Drives the scroll exit. */
  exit(p: number) {
    if (this.opt.still || p === this.leave) return;
    this.leave = p;
    this.wake();
  }

  /** Clear a circle, for showing the photo behind it. Radius in field widths. */
  open(x: number, y: number, r: number) {
    this.hole = { x, y, r };
    this.wake();
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.io.disconnect();
    this.ro.disconnect();
  }

  private resize() {
    const r = this.canvas.getBoundingClientRect();
    if (!r.width) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = this.canvas.clientWidth;
    this.h = this.canvas.clientHeight;
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.draw();
    this.wake();
  }

  private wake() {
    if (this.raf || !this.visible) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    this.raf = 0;
    const dt = Math.min((now - this.last) / 1000, 1 / 30);
    this.last = now;
    this.clock += dt;
    const busy = this.step(dt);
    this.draw();
    if (!this.settled && this.clock > this.settledAt) {
      this.settled = true;
      this.opt.onSettled?.();
    }
    if (busy && this.visible) this.raf = requestAnimationFrame(this.tick);
  };

  private step(dt: number) {
    const { cells, angle, spin, size, free, w, h, pointer } = this;
    const reach = this.opt.reach ?? 130;
    pointer.pull += ((pointer.on ? 1 : 0) - pointer.pull) * Math.min(1, dt * 7);
    if (pointer.pull < 0.004) pointer.pull = 0;
    for (const v of this.waves) v.r += dt * Math.max(w, 420) * 0.9;
    this.waves = this.waves.filter((v) => v.r < Math.hypot(w, h) * 1.1);
    const drag = Math.exp(-dt * 7.5);
    let energy = 0;
    for (let i = 0; i < this.n; i++) {
      const c = cells[i];
      if (this.clock < free[i]) {
        angle[i] += spin[i] * dt;
        energy += 1;
        continue;
      }
      const x = c.x * w;
      const y = c.y * h;
      let rest = (c.turn * Math.PI) / 4 + this.leave * (2.2 + c.y * 1.6);
      if (pointer.pull) {
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < reach * reach) {
          const near = 1 - Math.sqrt(d2) / reach;
          rest += turnTo(Math.atan2(dy, dx) - rest) * Math.min(1, near * 1.8) * pointer.pull;
        }
      }
      for (const v of this.waves) {
        const off = Math.abs(Math.hypot(x - v.x, y - v.y) - v.r);
        if (off < 34) spin[i] += (1 - off / 34) * 95 * v.power * dt;
      }
      const off = turnTo(rest - angle[i]);
      spin[i] = (spin[i] + off * 150 * dt) * drag;
      angle[i] += spin[i] * dt;
      size[i] += (1 - size[i]) * Math.min(1, dt * 6);
      energy += Math.abs(spin[i]) + Math.abs(off) + (1 - size[i]);
    }
    return energy > this.n * 0.004 || pointer.pull > 0 || this.waves.length > 0;
  }

  private draw() {
    const { ctx, cells, angle, size, w, h, dpr, hole, leave } = this;
    if (!w) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const pitch = this.opt.pitch * w;
    const paths: Path2D[] = Array.from({ length: BUCKETS * 2 }, () => new Path2D());
    const holeR = hole.r * w;
    for (let i = 0; i < this.n; i++) {
      const c = cells[i];
      let weight = (this.isDark ? c.dark : c.light) * size[i];
      const x = c.x * w;
      const y = c.y * h;
      if (leave) weight *= Math.max(0, Math.min(1, 1.6 - leave * 2.4 + (1 - c.y) * 0.5));
      if (holeR) {
        const d = Math.hypot(x - hole.x * w, y - hole.y * h);
        if (d < holeR) continue;
        if (d < holeR + 26) weight *= (d - holeR) / 26;
      }
      if (weight < 0.05) continue;
      const len = pitch * (0.42 + 0.2 * weight);
      const cx = Math.cos(angle[i]) * len;
      const sy = Math.sin(angle[i]) * len;
      const bucket = Math.min(BUCKETS - 1, (weight * BUCKETS) | 0);
      const p = paths[(c.turn & 1) * BUCKETS + bucket];
      p.moveTo(x - cx, y - sy);
      p.lineTo(x + cx, y + sy);
    }
    ctx.lineCap = "butt";
    for (let ink = 0; ink < 2; ink++) {
      ctx.strokeStyle = this.inks[ink];
      for (let b = 0; b < BUCKETS; b++) {
        ctx.lineWidth = pitch * (0.1 + 0.62 * ((b + 0.6) / BUCKETS));
        ctx.stroke(paths[ink * BUCKETS + b]);
      }
    }
  }
}
