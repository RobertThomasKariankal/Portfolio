import { SRGBColorSpace, TextureLoader, WebGLRenderer, NoToneMapping, LinearSRGBColorSpace } from "three";
import { on, type SlotName, view } from "./bus";
import { Hero } from "./hero";
import { Post } from "./post";
import { makers, type StageObject } from "./objects";

export class Stage {
  private renderer: WebGLRenderer;
  private post: Post;
  private hero!: Hero;
  private objects: Partial<Record<SlotName, StageObject>> = {};
  private waiting = Object.keys(makers) as SlotName[];
  private raf = 0;
  private last = 0;
  private t = 0;
  private enter = 0;
  private lamp = { x: -0.45, y: 0.35, tx: -0.45, ty: 0.35, held: 0 };
  private w = 0;
  private h = 0;
  private ratio = 1;
  private slow = 0;
  private resting = false;
  private gone = false;
  private off: (() => void)[] = [];
  readonly small: boolean;
  ready = false;

  constructor(private canvas: HTMLCanvasElement, private still: boolean, private onReady: () => void, private onFail: () => void = () => {}) {
    this.small = Math.min(screen.width, screen.height) < 700 || matchMedia("(pointer: coarse)").matches;
    this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance", stencil: false });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = NoToneMapping;
    this.renderer.autoClear = false;
    this.renderer.setClearColor(0x000000, 1);
    this.ratio = Math.min(devicePixelRatio || 1, this.small ? 1.75 : 1.5);
    this.post = new Post(this.renderer, this.small ? 2 : 4);
    this.load().catch(() => this.onFail());
  }

  private async load() {
    const loader = new TextureLoader();
    const [photo, relief] = await Promise.all([loader.loadAsync("/portrait.webp"), loader.loadAsync("/portrait-relief.webp"), document.fonts.ready]);
    photo.colorSpace = relief.colorSpace = LinearSRGBColorSpace;
    photo.anisotropy = 4;
    this.hero = new Hero(this.renderer, photo, relief, { points: this.small ? 9000 : 26000, bevels: this.small ? 2 : 4 });
    this.listen();
    this.resize();
    this.ready = true;
    if (this.still) this.enter = 1;
    this.onReady();
    this.start();
  }

  private listen() {
    const add = <K extends keyof WindowEventMap>(k: K, fn: (e: WindowEventMap[K]) => void) => {
      addEventListener(k, fn, { passive: true });
      this.off.push(() => removeEventListener(k, fn));
    };
    add("pointermove", (e) => this.aim(e.clientX, e.clientY));
    add("pointerdown", (e) => this.aim(e.clientX, e.clientY));
    add("resize", () => this.resize());
    let base: number[] | null = null;
    add("deviceorientation", (e) => {
      if (e.gamma === null || e.beta === null || this.still) return;
      base ??= [e.gamma, e.beta];
      // Let the resting angle follow the hand slowly, so any grip works
      base[0] += (e.gamma - base[0]) * 0.01;
      base[1] += (e.beta - base[1]) * 0.01;
      this.lamp.tx = Math.max(-1, Math.min(1, (e.gamma - base[0]) / 16));
      this.lamp.ty = Math.max(-1, Math.min(1, (base[1] - e.beta) / 16 + 0.25));
      if (Math.abs(this.lamp.tx) > 0.08) this.lamp.held = 1.5;
    });
    document.addEventListener("visibilitychange", this.wake);
    this.off.push(() => document.removeEventListener("visibilitychange", this.wake));
    for (const [slot, names] of Object.entries({ lattice: ["relay"], rings: ["photons", "eve"], swarm: ["scan"], voice: ["speak"] }))
      for (const n of names) this.off.push(on(n, (v) => this.objects[slot as SlotName]?.cue?.(n, v)));
  }

  private aim(x: number, y: number) {
    if (this.still) return;
    this.lamp.tx = (x / innerWidth) * 2 - 1;
    this.lamp.ty = 1 - (y / innerHeight) * 2;
    this.lamp.held = 4;
  }

  private resize = () => {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (!w || !h) return;
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(w, h, false);
    this.post.resize(Math.round(w * this.ratio), Math.round(h * this.ratio));
    // Offsets ignore the entrance animation, which moves the text while we measure
    const line = document.querySelector<HTMLElement>(".hero-line");
    const copyTop = line ? line.offsetTop + (line.offsetParent as HTMLElement).offsetTop : h * 0.72;
    this.hero.resize(w, h, h * this.ratio, copyTop);
  };

  private make(name: SlotName) {
    const o = makers[name](this.renderer, this.small);
    this.waiting = this.waiting.filter((n) => n !== name);
    this.renderer.compile(o.scene, o.camera);
    return (this.objects[name] = o);
  }

  /** Get the next object ready while nothing else is going on */
  private prepare() {
    const name = this.waiting[0];
    if (!name || this.gone) return;
    const go = () => {
      if (this.gone) return;
      if (!this.objects[name]) this.make(name);
      setTimeout(() => this.prepare(), 350);
    };
    if ("requestIdleCallback" in window) requestIdleCallback(go, { timeout: 2500 });
    else setTimeout(go, 200);
  }

  start() {
    setTimeout(() => this.prepare(), 3200);
    this.last = performance.now();
    this.wake();
  }
  private wake = () => {
    if (!this.raf && !document.hidden) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.loop);
    }
  };

  private loop = (now: number) => {
    this.raf = 0;
    // A frame's timestamp can be earlier than the moment we asked for it
    const raw = Math.max(0, (now - this.last) / 1000);
    this.last = now;
    const drew = this.frame(Math.min(raw, 1 / 20));
    // Step the resolution down if this device can't keep up
    if (drew && raw < 0.2) {
      this.slow = this.slow * 0.95 + (raw > 1 / 38 ? 0.05 : 0);
      if (this.slow > 0.7 && this.ratio > 0.8 && this.enter >= 1) {
        this.ratio = Math.max(0.8, this.ratio * 0.8);
        this.slow = 0;
        const { w, h } = this;
        this.w = this.h = 0;
        this.resize();
        this.w = w;
        this.h = h;
      }
    }
    if (!document.hidden) this.raf = requestAnimationFrame(this.loop);
  };

  /** Move everything on by dt seconds and draw. Returns false when nothing 3D is on screen. */
  frame(dt: number) {
    if (!this.ready) return false;
    const { lamp, h: vh, w: vw } = this;
    const heroOn = view.opening < 1;
    const live: [SlotName, DOMRect][] = [];
    view.slots.forEach((el, name) => {
      const r = el.getBoundingClientRect();
      if (r.width && r.bottom > -vh * 0.35 && r.top < vh * 1.35) live.push([name, r]);
    });
    let top = -9;
    let bottom = 9;
    view.lit.forEach((el) => {
      const b = el.getBoundingClientRect();
      if (b.top > 0 && b.top < vh * 1.4) top = Math.max(top, 1 - b.top / vh);
      if (b.bottom < vh && b.bottom > -vh * 0.4) bottom = Math.min(bottom, 1 - b.bottom / vh);
    });
    const busy = heroOn || live.length > 0 || top > -9 || bottom < 9;
    // Draw one empty frame when everything has scrolled away, then rest
    if (!busy && this.resting) return false;
    this.resting = !busy;

    this.t += this.still ? 0 : dt;
    this.enter = Math.min(1, this.enter + dt / 2.6);
    lamp.held -= dt;
    if (lamp.held < 0 && !this.still) {
      // Nobody is holding the lamp, so it wanders
      lamp.tx = Math.sin(this.t * 0.55 - 0.9) * 0.62;
      lamp.ty = 0.32 + Math.sin(this.t * 0.83) * 0.3;
    }
    const ease = 1 - Math.exp(-dt * 4.2);
    lamp.x += (lamp.tx - lamp.x) * ease;
    lamp.y += (lamp.ty - lamp.y) * ease;

    const r = this.renderer;
    r.setRenderTarget(this.post.target);
    r.clear();
    if (heroOn) {
      this.hero.update(view.opening, this.enter, this.t, lamp, this.still);
      r.render(this.hero.scene, this.hero.camera);
    }
    for (const [name, box] of live) {
      const o = this.objects[name] ?? this.make(name);
      o.update(this.t, dt, lamp, box, vw, vh);
      this.frameTo(o, box, vw, vh);
      r.clearDepth();
      r.render(o.scene, o.camera);
    }
    this.post.edges.set(top, bottom, 0, 0);
    this.post.smear += (Math.min(1, heroOn ? (this.hero.speed / Math.max(dt, 0.008)) * 0.03 : 0) - this.post.smear) * 0.15;
    this.post.render(this.t);
    return true;
  }

  /** Aim an object's camera so its scene sits exactly in an element on the page */
  private frameTo(o: StageObject, box: DOMRect, vw: number, vh: number) {
    const cam = o.camera;
    const d = cam.position.length();
    const upright = box.width < box.height * 1.15;
    const tall = upright ? (o.tallUpright ?? o.tall) : o.tall;
    const need = (tall * vh) / Math.max(1, o.byHeight ? box.height : Math.min(box.height, box.width));
    cam.fov = (2 * Math.atan(need / 2 / d) * 180) / Math.PI;
    cam.aspect = vw / vh;
    cam.updateProjectionMatrix();
    // Shift the lens rather than the camera, which keeps the perspective true
    cam.projectionMatrix.elements[8] = -(((box.left + box.width / 2) / vw) * 2 - 1);
    cam.projectionMatrix.elements[9] = -(1 - ((box.top + box.height / 2) / vh) * 2);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }

  dispose() {
    this.gone = true;
    cancelAnimationFrame(this.raf);
    this.off.forEach((f) => f());
    this.hero?.dispose();
    this.post.dispose();
    this.renderer.dispose();
  }
}
