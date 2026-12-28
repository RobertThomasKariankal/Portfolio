import {
  AdditiveBlending, BoxGeometry, type BufferGeometry, CapsuleGeometry, Color, CylinderGeometry, Euler, Group, InstancedMesh, Matrix4, Mesh,
  MeshBasicMaterial, MeshPhysicalMaterial, Object3D, PerspectiveCamera, Quaternion, Scene, SphereGeometry, TorusGeometry, Vector3, type WebGLRenderer,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { SlotName } from "./bus";
import { COBALT, EMERALD, FLAME, GOLD, studio } from "./env";
import { letter, setLine, widthOf } from "./glyphs";

type Lamp = { x: number; y: number };

export abstract class StageObject {
  scene = new Scene();
  camera = new PerspectiveCamera(30, 1, 0.5, 60);
  /** How many units fit in the shorter side of the slot */
  tall = 5;
  /** The same, for a slot that is taller than it is wide */
  tallUpright?: number;
  byHeight = false;
  protected body = new Group();
  constructor(renderer: WebGLRenderer, left: Color, right: Color, key = 1) {
    this.scene.environment = studio(renderer, left, right, key);
    this.scene.add(this.body);
    this.camera.position.set(0, 0, 14);
  }
  /** Swing the camera round the object */
  protected orbit(x: number, y: number, d = 14) {
    this.camera.position.set(Math.sin(x) * Math.cos(y), Math.sin(y), Math.cos(x) * Math.cos(y)).multiplyScalar(d);
    this.camera.lookAt(0, 0, 0);
  }
  abstract update(t: number, dt: number, lamp: Lamp, box: DOMRect, vw: number, vh: number): void;
  cue?(name: string, v?: number | boolean): void;
}

const chrome = (o: Partial<ConstructorParameters<typeof MeshPhysicalMaterial>[0]> = {}) =>
  new MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 0.14, ...o });
/** Adds light on top of whatever is behind it. Black means off. */
const light = () => new MeshBasicMaterial({ color: 0xffffff, blending: AdditiveBlending, transparent: true, depthWrite: false });

const dummy = new Object3D();
const col = new Color();
const v1 = new Vector3();
const v2 = new Vector3();
const Y = new Vector3(0, 1, 0);
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (v: number, a: number, b: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

const pool = (g: BufferGeometry, m: MeshPhysicalMaterial | MeshBasicMaterial, n: number) => {
  const mesh = new InstancedMesh(g, m, n);
  mesh.frustumCulled = false;
  for (let i = 0; i < n; i++) mesh.setColorAt(i, col.setRGB(0, 0, 0));
  return mesh;
};

/* ---------- RelayBoy: a crystal lattice that carries messages ---------- */

class Lattice extends StageObject {
  private n = 4;
  private nodes: InstancedMesh;
  private halo: InstancedMesh;
  private rods: InstancedMesh;
  private packets: InstancedMesh;
  private at: Vector3[] = [];
  private grid: Vector3[] = [];
  private links: [number, number][] = [];
  private runs: { route: Vector3[]; s: number; speed: number; power: number }[] = [];
  private skew = 0;
  private skewTo = 0;
  private next = 0.6;
  private spin = 0;

  constructor(r: WebGLRenderer, small: boolean) {
    super(r, COBALT, new Color(0.5, 0.62, 1), 1.1);
    this.tall = 5;
    const { n } = this;
    const id = (x: number, y: number, z: number) => x * n * n + y * n + z;
    for (let x = 0; x < n; x++)
      for (let y = 0; y < n; y++)
        for (let z = 0; z < n; z++) {
          this.grid.push(new Vector3(x, y, z).subScalar((n - 1) / 2));
          this.at.push(new Vector3());
          if (x < n - 1) this.links.push([id(x, y, z), id(x + 1, y, z)]);
          if (y < n - 1) this.links.push([id(x, y, z), id(x, y + 1, z)]);
          if (z < n - 1) this.links.push([id(x, y, z), id(x, y, z + 1)]);
        }
    const ball = new SphereGeometry(0.17, small ? 18 : 28, small ? 14 : 20);
    this.nodes = pool(ball, chrome(), this.grid.length);
    this.halo = pool(new SphereGeometry(0.178, 16, 12), light(), this.grid.length);
    this.rods = pool(new CylinderGeometry(0.024, 0.024, 1, 8), chrome({ roughness: 0.3 }), this.links.length);
    this.packets = pool(new SphereGeometry(0.1, 12, 10), light(), 60);
    this.body.add(this.nodes, this.rods, this.halo, this.packets);
  }

  cue() {
    this.skewTo = this.skewTo > 0.5 ? 0 : 1;
    for (let i = 0; i < 3; i++) this.launch(1.5);
  }

  private launch(power = 1) {
    // Walk from one corner to the far one, one edge at a time
    const n = this.n;
    const flip = [Math.random() < 0.5, Math.random() < 0.5, Math.random() < 0.5];
    const steps = [0, 0, 0];
    const route: Vector3[] = [];
    const push = () => route.push(new Vector3(...(steps.map((s, i) => (flip[i] ? n - 1 - s : s) - (n - 1) / 2) as [number, number, number])));
    push();
    while (steps.some((s) => s < n - 1)) {
      const open = steps.map((s, i) => (s < n - 1 ? i : -1)).filter((i) => i >= 0);
      steps[open[Math.floor(Math.random() * open.length)]]++;
      push();
    }
    this.runs.push({ route, s: 0, speed: 3.4 + Math.random() * 1.6, power });
    if (this.runs.length > 6) this.runs.shift();
  }

  /** Shear the square lattice into a slanted one. The points stay a lattice either way. */
  private bend(p: Vector3, out: Vector3) {
    const s = this.skew;
    return out.set(p.x + p.y * 0.52 * s, p.y * (1 - 0.1 * s) + p.z * 0.24 * s, p.z * (1 - 0.06 * s) - p.x * 0.12 * s);
  }

  update(t: number, dt: number, lamp: Lamp) {
    this.next -= dt;
    if (this.next < 0) {
      this.launch(0.8);
      this.next = 1.3 + Math.random();
    }
    this.skew += (this.skewTo - this.skew) * (1 - Math.exp(-dt * 2.4));
    this.spin += dt * 0.16;
    this.body.rotation.set(0.42 + lamp.y * -0.12, this.spin + lamp.x * 0.35, 0.08);
    this.orbit(0, 0.05);
    this.scene.environmentRotation.set(0, lamp.x * 0.6 + t * 0.1, 0);

    const lights: { p: Vector3; k: number }[] = [];
    let i = 0;
    this.runs = this.runs.filter((run) => {
      run.s += dt * run.speed;
      const end = run.route.length - 1;
      if (run.s > end + 2) return false;
      for (let k = 0; k < 10; k++) {
        const s = run.s - k * 0.11;
        if (s < 0 || s > end) continue;
        const a = Math.floor(Math.min(s, end - 1e-4));
        this.bend(v1.copy(run.route[a]).lerp(run.route[a + 1], s - a), v2);
        const f = 1 - k / 10;
        dummy.position.copy(v2);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(0.35 + f * 0.75);
        dummy.updateMatrix();
        this.packets.setMatrixAt(i, dummy.matrix);
        this.packets.setColorAt(i++, col.setRGB(0.5, 0.75, 2.4).multiplyScalar(f * f * 2.4 * run.power));
        if (k === 0) lights.push({ p: v2.clone(), k: run.power });
      }
      return true;
    });
    this.packets.count = i;

    this.grid.forEach((g, j) => {
      const p = this.bend(g, this.at[j]);
      let glow = 0.0;
      for (const l of lights) glow += l.k * Math.exp(-p.distanceToSquared(l.p) * 2.6);
      dummy.position.copy(p);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1 + glow * 0.35);
      dummy.updateMatrix();
      this.nodes.setMatrixAt(j, dummy.matrix);
      this.halo.setMatrixAt(j, dummy.matrix);
      this.nodes.setColorAt(j, col.setRGB(0.95, 0.97, 1));
      this.halo.setColorAt(j, col.setRGB(0.08, 0.25, 1.6).multiplyScalar(glow));
    });
    this.links.forEach(([a, b], j) => {
      const p = this.at[a];
      const q = this.at[b];
      dummy.position.copy(p).add(q).multiplyScalar(0.5);
      v1.copy(q).sub(p);
      dummy.scale.set(1, v1.length(), 1);
      dummy.quaternion.setFromUnitVectors(Y, v1.normalize());
      dummy.updateMatrix();
      this.rods.setMatrixAt(j, dummy.matrix);
      let glow = 0;
      for (const l of lights) glow += Math.exp(-dummy.position.distanceToSquared(l.p) * 3);
      this.rods.setColorAt(j, col.setRGB(0.5 + glow, 0.55 + glow * 1.6, 0.7 + glow * 5));
    });
    for (const m of [this.nodes, this.halo, this.rods, this.packets]) {
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor!.needsUpdate = true;
    }
  }
}

/* ---------- Quantum keys: light passing through four filters ---------- */

const ANGLES = [0, Math.PI / 4, Math.PI / 2, -Math.PI / 4];

class Rings extends StageObject {
  private filters: { group: Group; glow: MeshBasicMaterial; x: number; angle: number; hit: number }[] = [];
  private eve!: { group: Group; glow: MeshBasicMaterial; hit: number };
  private bolts: InstancedMesh;
  private tails: InstancedMesh;
  private photons: { x: number; angle: number; from: number; y: number; z: number; v: number; hot: number; mix: number }[] = [];
  private next = 0;
  private burst = 0;
  private spying = 0;
  private spyTo = 0;

  constructor(r: WebGLRenderer, private small: boolean) {
    super(r, GOLD.clone().multiplyScalar(0.55), new Color(0.55, 0.12, 0.03), 1.35);
    this.tall = 3.7;
    this.tallUpright = 5.2;
    ANGLES.forEach((angle, i) => {
      const x = (i - 1.5) * 2.05;
      const f = this.filter(angle, new Color(1, 0.55, 0.1));
      f.group.position.x = x;
      this.body.add(f.group);
      this.filters.push({ ...f, x, angle, hit: 0 });
    });
    const e = this.filter(Math.PI / 8, new Color(1, 0.04, 0.02));
    e.group.position.x = 0;
    this.body.add(e.group);
    this.eve = { ...e, hit: 0 };
    this.bolts = pool(new CapsuleGeometry(0.034, 0.44, 4, 8), light(), 70);
    this.tails = pool(new BoxGeometry(1, 0.012, 0.012), light(), 70);
    this.body.add(this.bolts, this.tails);
  }

  private filter(angle: number, tint: Color) {
    const group = new Group();
    const hoop = new Mesh(new TorusGeometry(1.32, 0.055, this.small ? 12 : 18, this.small ? 72 : 120), chrome());
    hoop.rotation.y = Math.PI / 2;
    const glow = new MeshBasicMaterial({ color: 0, blending: AdditiveBlending, transparent: true, depthWrite: false });
    glow.userData.tint = tint;
    const rim = new Mesh(new TorusGeometry(1.24, 0.018, 8, 96), glow);
    rim.rotation.y = Math.PI / 2;
    // The slits that give each filter its angle
    const count = 23;
    const bars = new InstancedMesh(new BoxGeometry(0.02, 1, 0.022), chrome({ roughness: 0.25, color: 0x8c8f98 }), count);
    for (let i = 0; i < count; i++) {
      const off = ((i - (count - 1) / 2) / (count / 2)) * 1.24;
      dummy.position.set(0, 0, off);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 2 * Math.sqrt(Math.max(0, 1.27 ** 2 - off * off)), 1);
      dummy.updateMatrix();
      bars.setMatrixAt(i, dummy.matrix);
    }
    const grid = new Group();
    grid.add(bars);
    grid.rotation.x = angle;
    group.add(hoop, rim, grid);
    return { group, glow };
  }

  cue(name: string, v?: number | boolean) {
    if (name === "photons") this.burst = 26;
    if (name === "eve") this.spyTo = v ? 1 : 0;
  }

  update(t: number, dt: number, lamp: Lamp) {
    this.orbit(0.72 + lamp.x * 0.2, 0.2 + lamp.y * 0.1);
    this.scene.environmentRotation.set(0, lamp.x * 0.5 + Math.sin(t * 0.2) * 0.3, 0);
    this.next -= dt * (this.burst > 0 ? 9 : 1);
    if (this.next < 0 && this.photons.length < 60) {
      this.next = 0.42;
      if (this.burst > 0) this.burst--;
      const a = ANGLES[Math.floor(Math.random() * 4)];
      const rad = Math.random() * 0.7;
      const th = Math.random() * 7;
      this.photons.push({ x: -6.6, angle: a, from: a, y: Math.cos(th) * rad, z: Math.sin(th) * rad, v: 4.2 + Math.random() * 1.2, hot: 0, mix: 1 });
    }
    this.spying += (this.spyTo - this.spying) * (1 - Math.exp(-dt * 5));
    this.eve.group.scale.setScalar(Math.max(0.001, this.spying));
    this.eve.group.rotation.x = (1 - this.spying) * 4 + t * 0.4 * this.spying;
    this.eve.group.visible = this.spying > 0.01;

    const take = (p: (typeof this.photons)[number], angle: number) => {
      p.from = p.angle;
      p.angle = angle;
      p.mix = 0;
    };
    this.photons = this.photons.filter((p) => {
      const was = p.x;
      p.x += p.v * dt;
      p.mix = Math.min(1, p.mix + dt * 5);
      for (const f of this.filters)
        if (was < f.x && p.x >= f.x) {
          f.hit = 1;
          take(p, f.angle);
        }
      if (this.spying > 0.6 && was < 0 && p.x >= 0) {
        this.eve.hit = 1;
        p.hot = 1;
        take(p, ANGLES[Math.floor(Math.random() * 4)]);
      }
      return p.x < 6.8;
    });
    this.photons.forEach((p, i) => {
      const fade = smooth(p.x, -6.6, -4.6) * (1 - smooth(p.x, 4.8, 6.8));
      const angle = p.from + (p.angle - p.from) * (1 - Math.pow(1 - p.mix, 3));
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(angle, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      this.bolts.setMatrixAt(i, dummy.matrix);
      const c = p.hot ? col.setRGB(3.4, 0.22, 0.12) : col.setRGB(3, 1.7, 0.5);
      this.bolts.setColorAt(i, c.multiplyScalar(fade * 1.5));
      dummy.position.x -= 0.6;
      dummy.scale.set(1.2, 1, 1);
      dummy.updateMatrix();
      this.tails.setMatrixAt(i, dummy.matrix);
      this.tails.setColorAt(i, c.multiplyScalar(0.3));
    });
    this.bolts.count = this.tails.count = this.photons.length;
    for (const m of [this.bolts, this.tails]) {
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor!.needsUpdate = true;
    }
    for (const f of [...this.filters, this.eve]) {
      f.hit *= Math.exp(-dt * 3.2);
      f.glow.color.copy(f.glow.userData.tint).multiplyScalar(0.3 + f.hit * 1.7);
    }
  }
}

/* ---------- Aegis: a crowd of comments, scanned ---------- */

class Swarm extends StageObject {
  private count: number;
  private tiles: InstancedMesh;
  private hot: InstancedMesh;
  private dir: Vector3[] = [];
  private bad: boolean[] = [];
  private out: Float32Array;
  private heat: Float32Array;
  private hoop: Mesh<TorusGeometry, MeshBasicMaterial>;
  private scan = 0;
  private wait = 1.2;
  private spin = 0;
  private facing = new Matrix4();

  constructor(r: WebGLRenderer, small: boolean) {
    super(r, FLAME, new Color(1, 0.04, 0.12), 0.9);
    this.tall = 5.1;
    this.count = small ? 230 : 330;
    this.out = new Float32Array(this.count);
    this.heat = new Float32Array(this.count);
    const w = small ? 0.33 : 0.285;
    const g = new RoundedBoxGeometry(w, w * 0.62, 0.045, 2, 0.02);
    this.tiles = pool(g, chrome({ roughness: 0.2, color: 0xffffff }), this.count);
    this.hot = pool(g, light(), this.count);
    for (let i = 0; i < this.count; i++) {
      const y = 1 - ((i + 0.5) / this.count) * 2;
      const a = i * Math.PI * (3 - Math.sqrt(5));
      const q = Math.sqrt(1 - y * y);
      this.dir.push(new Vector3(Math.cos(a) * q, y, Math.sin(a) * q));
      this.bad.push(Math.random() < 0.2);
    }
    this.hoop = new Mesh(new TorusGeometry(1, 0.011, 8, 140), light());
    this.hoop.rotation.x = Math.PI / 2;
    this.body.add(this.tiles, this.hot, this.hoop);
  }

  cue() {
    this.scan = 0.0001;
    this.bad = this.bad.map(() => Math.random() < 0.2);
  }

  update(t: number, dt: number, lamp: Lamp) {
    if (this.scan > 0) {
      this.scan += dt / 2.8;
      if (this.scan >= 1) {
        this.scan = 0;
        this.wait = 3.4;
      }
    } else if ((this.wait -= dt) < 0) this.cue();
    this.spin += dt * 0.14;
    this.body.rotation.set(0.22 - lamp.y * 0.15, this.spin + lamp.x * 0.4, 0.1);
    this.orbit(0, 0.04);
    this.scene.environmentRotation.set(0, lamp.x * 0.6 - t * 0.08, 0);
    const R = 2.05;
    const line = R * 1.12 * (1 - this.scan * 2);
    this.hoop.visible = this.scan > 0;
    const across = Math.sqrt(Math.max(0.02, (R * 1.16) ** 2 - line * line));
    this.hoop.position.y = line;
    this.hoop.scale.set(across, across, 1);
    this.hoop.material.color.setRGB(3.2, 0.5, 0.12).multiplyScalar(smooth(this.scan, 0, 0.06) * (1 - smooth(this.scan, 0.94, 1)));

    for (let i = 0; i < this.count; i++) {
      const d = this.dir[i];
      const y = d.y * R;
      if (this.scan > 0 && Math.abs(y - line) < 0.1) this.heat[i] = this.bad[i] ? 1 : Math.max(this.heat[i], 0.22);
      this.heat[i] *= Math.exp(-dt * (this.bad[i] ? 0.42 : 2.6));
      const push = this.bad[i] ? this.heat[i] : 0;
      this.out[i] += (push - this.out[i]) * (1 - Math.exp(-dt * 6));
      dummy.position.copy(d).multiplyScalar(R + this.out[i] * 0.55 + Math.sin(t * 0.9 + i) * 0.02);
      this.facing.lookAt(v1.set(0, 0, 0), v2.copy(d).negate(), Y);
      dummy.quaternion.setFromRotationMatrix(this.facing);
      dummy.scale.setScalar(1 + this.out[i] * 0.25);
      dummy.updateMatrix();
      this.tiles.setMatrixAt(i, dummy.matrix);
      dummy.scale.multiplyScalar(1.02);
      dummy.updateMatrix();
      this.hot.setMatrixAt(i, dummy.matrix);
      this.tiles.setColorAt(i, col.setRGB(0.62, 0.6, 0.62));
      this.hot.setColorAt(i, col.setRGB(2.6, 0.24, 0.05).multiplyScalar(this.heat[i]));
    }
    for (const m of [this.tiles, this.hot]) {
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor!.needsUpdate = true;
    }
  }
}

/* ---------- Grammai: a ring that speaks ---------- */

class Voice extends StageObject {
  private n: number;
  private bars: InstancedMesh;
  private glow: InstancedMesh;
  private level: Float32Array;
  private loud = 0;
  private until = 0;
  private quiet = 1;

  constructor(r: WebGLRenderer, small: boolean) {
    super(r, EMERALD.clone().multiplyScalar(0.6), new Color(0.05, 0.4, 0.7), 1.3);
    this.tall = 6;
    this.n = small ? 84 : 120;
    this.level = new Float32Array(this.n);
    const g = new CapsuleGeometry(small ? 0.044 : 0.034, 1, 4, 10);
    this.bars = pool(g, chrome({ roughness: 0.18 }), this.n);
    this.glow = pool(g, light(), this.n);
    this.body.add(this.bars, this.glow);
  }

  cue(_: string, seconds?: number | boolean) {
    this.until = typeof seconds === "number" ? seconds : 2.4;
  }

  update(t: number, dt: number, lamp: Lamp) {
    this.until -= dt;
    this.quiet -= dt;
    if (this.quiet < 0) {
      this.quiet = 4.5 + Math.random() * 2;
      if (this.until < 0) this.until = 1.5;
    }
    const speaking = this.until > 0 ? 0.55 + 0.45 * Math.abs(Math.sin(t * 5.1) * Math.sin(t * 2.3 + 1)) : 0.06;
    this.loud += (speaking - this.loud) * (1 - Math.exp(-dt * 7));
    this.body.rotation.set(-0.5 - lamp.y * 0.18, 0.12 + lamp.x * 0.3, t * 0.05);
    this.orbit(0, 0);
    this.scene.environmentRotation.set(0, lamp.x * 0.5 + t * 0.1, 0);
    for (let i = 0; i < this.n; i++) {
      const a = (i / this.n) * Math.PI * 2;
      const wave = Math.abs(Math.sin(a * 3 + t * 2.6) * 0.5 + Math.sin(a * 7 - t * 4.1) * 0.32 + Math.sin(a * 13 + t * 6.3) * 0.22);
      const to = 0.1 + this.loud * (0.18 + wave * 1.25);
      this.level[i] += (to - this.level[i]) * (1 - Math.exp(-dt * 12));
      const h = this.level[i];
      dummy.position.set(Math.cos(a) * 2.35, Math.sin(a) * 2.35, Math.sin(a * 2 + t * 0.8) * 0.16);
      dummy.rotation.set(0, 0, a - Math.PI / 2);
      dummy.scale.set(1, h, 1);
      dummy.updateMatrix();
      this.bars.setMatrixAt(i, dummy.matrix);
      this.glow.setMatrixAt(i, dummy.matrix);
      this.bars.setColorAt(i, col.setRGB(0.85, 0.95, 0.9));
      this.glow.setColorAt(i, col.setRGB(0.04, 1.3, 0.5).multiplyScalar(Math.pow(clamp((h - 0.3) / 1), 1.6) * 1.1));
    }
    for (const m of [this.bars, this.glow]) {
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor!.needsUpdate = true;
    }
  }
}

/* ---------- Contact: two words that line up as you arrive ---------- */

class Hello extends StageObject {
  private made = 0;
  private ink = chrome({ iridescence: 0.5, iridescenceIOR: 1.7, emissive: new Color(1, 1, 1), emissiveIntensity: 0 });
  private parts: { mesh: Mesh; tumble: Euler; phase: number; y: number }[] = [];
  private turn = new Quaternion();

  constructor(r: WebGLRenderer, private small: boolean) {
    super(r, COBALT, FLAME, 1);
    this.tall = 4;
    this.byHeight = true;
  }

  private build(aspect: number) {
    this.made = aspect;
    this.body.clear();
    this.parts = [];
    const wide = this.tall * aspect;
    const lines = aspect < 1.6 ? ["Say", "hello"] : ["Say hello"];
    const longest = Math.max(...lines.map((l) => widthOf("text", l)));
    const em = Math.min((wide * 0.96) / longest, (this.tall * 0.92) / lines.length);
    lines.forEach((l, i) =>
      setLine("text", l, { em, x: -wide * 0.48, align: "left", y: ((lines.length - 1) / 2 - i) * em * 0.98 - em * 0.3, bevels: this.small ? 1 : 3 }).forEach((p, j) => {
        const z = Math.sin(j * 2.4 + i * 3) * 3.4;
        const f = (14 - z) / 14;
        const mesh = new Mesh(letter("text", p.char, this.small ? 1 : 3), this.ink);
        mesh.position.set(p.x * f, p.y * f, z);
        mesh.scale.setScalar(p.em * f);
        this.body.add(mesh);
        this.parts.push({ mesh, tumble: new Euler(Math.sin(j * 5) * 0.9, Math.cos(j * 3) * 1.4, Math.sin(j * 9) * 0.5), phase: j * 1.7, y: p.y * f });
      }),
    );
  }

  update(t: number, _dt: number, lamp: Lamp, box: DOMRect, _vw: number, vh: number) {
    const aspect = box.width / box.height;
    if (Math.abs(aspect - this.made) > 0.02) this.build(aspect);
    // 1 while the words are still below the middle of the screen, 0 once they arrive
    const away = 1 - smooth(1 - (box.top + box.height / 2) / vh, 0, 0.52);
    this.body.rotation.set(-0.35 * away, -1.15 * away + lamp.x * 0.05, 0.12 * away);
    this.orbit(0, 0);
    this.scene.environmentRotation.set(lamp.y * 0.2, -lamp.x * 0.32 + Math.sin(t * 0.25) * 0.12, 0);
    this.ink.emissiveIntensity = 0.12 * Math.pow(1 - away, 4);
    for (const p of this.parts) {
      p.mesh.position.y = p.y + Math.sin(t * 0.8 + p.phase) * 0.025;
      this.turn.setFromEuler(new Euler(p.tumble.x * away + lamp.y * 0.06, p.tumble.y * away + lamp.x * 0.16 + Math.sin(t * 0.6 + p.phase) * 0.05, p.tumble.z * away));
      p.mesh.quaternion.copy(this.turn);
    }
  }
}

/** Built one at a time, when each is about to be needed */
export const makers: Record<SlotName, (r: WebGLRenderer, small: boolean) => StageObject> = {
  lattice: (r, small) => new Lattice(r, small),
  rings: (r, small) => new Rings(r, small),
  swarm: (r, small) => new Swarm(r, small),
  voice: (r, small) => new Voice(r, small),
  hello: (r, small) => new Hello(r, small),
};
