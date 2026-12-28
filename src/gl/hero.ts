import {
  BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Euler, Group, Mesh, MeshPhysicalMaterial, PerspectiveCamera,
  PlaneGeometry, Points, Quaternion, Scene, ShaderMaterial, type Texture, Vector2, Vector3, type WebGLRenderer, AdditiveBlending,
} from "three";
import { COBALT, FLAME, studio } from "./env";
import { type Face, letter, type Placed, setLine } from "./glyphs";

const FOV = 28;
const FAR = 14;
/** World height seen at the portrait */
const TALL = 2 * FAR * Math.tan((FOV * Math.PI) / 360);
const RATIO = 1140 / 1085;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ramp = (v: number, a: number, b: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
// Repeatable randomness, so the letters scatter the same way every visit
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const spread = (n: number) => (rnd() - 0.5) * 2 * n;

const noise = /* glsl */ `
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }
float burn(vec2 uv){ return n2(uv * 13.) * .42 + n2(uv * 41.) * .33 + n2(uv * 110.) * .25; }
// 0 to 1 order in which the portrait lets go: right side and edges first
float order(vec2 uv){ return clamp(burn(uv) * .75 + (1. - uv.x) * .32 - .05, 0., 1.); }`;

const lighting = /* glsl */ `
uniform vec3 lampPos; uniform float lampOn; uniform float rimOn; uniform vec3 cobalt; uniform vec3 flame; uniform float turn;
vec3 shade(vec3 albedo, vec3 n, vec3 p){
  vec3 toLamp = lampPos - p; float d = length(toLamp); toLamp /= d;
  float lamp = pow(max(dot(n, toLamp), 0.), 1.15) * 15. / (3.5 + d * d);
  vec3 half1 = normalize(toLamp + vec3(0., 0., 1.));
  float shine = pow(max(dot(n, half1), 0.), 26.) * .16;
  float edge = pow(1. - clamp(n.z, 0., 1.), 1.4);
  vec3 l = normalize(vec3(-1., .15 + turn * .3, .02)); vec3 r = normalize(vec3(1., -.05 - turn * .3, -.02));
  float a = max(dot(n, l), 0.); float b = max(dot(n, r), 0.);
  vec3 c = albedo * (vec3(.012, .013, .018) + lamp * lampOn);
  c += (albedo * .85 + .05) * (cobalt * a * (.8 + edge * 3.4) + flame * b * (.8 + edge * 3.)) * rimOn * 1.9;
  c += shine * lampOn * lamp;
  return c;
}`;

const portraitVert = /* glsl */ `
uniform sampler2D relief; uniform float deep; varying vec2 vUv; varying vec3 vPos;
void main(){ vUv = uv; vec3 p = position; p.z += (texture2D(relief, uv).b - .55) * deep;
  vec4 w = modelMatrix * vec4(p, 1.); vPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;

const portraitFrag = /* glsl */ `
uniform sampler2D photo; uniform sampler2D relief; uniform float gone; uniform float floorFade; varying vec2 vUv; varying vec3 vPos;
${noise}
${lighting}
void main(){
  vec4 t = texture2D(photo, vUv); t.a = smoothstep(.12, .62, t.a);
  vec3 albedo = pow(t.rgb, vec3(2.2));
  vec2 m = texture2D(relief, vUv).rg * 2. - 1.;
  vec3 n = normalize(vec3(m.x, -m.y, sqrt(max(.05, 1. - dot(m, m)))));
  float o = order(vUv); float left = o - gone * 1.12 + .02;
  if (left < 0. || t.a < .01) discard;
  vec3 c = shade(albedo, n, vPos);
  // The shirt falls away into the dark, so the name reads over it
  float low = smoothstep(.0, floorFade, vUv.y);
  c *= mix(.0, 1., low);
  float ember = gone > .001 ? smoothstep(.045, .0, left) : 0.;
  c += ember * ember * mix(vec3(.1, .3, 2.4), vec3(2.6, .42, .08), smoothstep(.2, .8, vUv.x)) * 1.1;
  gl_FragColor = vec4(c, t.a * smoothstep(0., .02, low));
}`;

const dustVert = /* glsl */ `
uniform sampler2D photo; uniform sampler2D relief; uniform float gone; uniform float time; uniform float scale; uniform vec2 size; uniform float deep; uniform float travel;
attribute vec4 chance; varying vec3 vCol; varying float vA;
${noise}
${lighting}
void main(){
  vec2 u = uv; vec4 t = texture2D(photo, u); vec3 r = texture2D(relief, u).rgb; vec2 m = r.rg * 2. - 1.;
  vec3 p = vec3((u - .5) * size, (r.b - .55) * deep);
  vec3 start = (modelMatrix * vec4(p, 1.)).xyz;
  float age = max(gone * 1.12 - .02 - order(u), 0.);
  vec3 n = normalize(vec3(m.x, -m.y, .6));
  // Carried off to the right and back, along the camera's own path
  float s = 1. - exp(-age * 2.6);
  vec3 swirl = vec3(sin(start.y * 1.7 + chance.x * 6. + age * 3.), cos(start.x * 1.3 + chance.y * 6. + age * 2.4), sin(start.x + start.y + chance.z * 6.));
  vec3 q = start + n * age * (1.2 + chance.w * 2.) + swirl * (.25 + 1.5 * s) * min(age * 2., 1.) + vec3(24. * chance.y, (chance.z - .5) * 7., -7. * chance.w + 3.) * s * s;
  q += vec3(sin(time * .35 + chance.x * 40.), cos(time * .3 + chance.y * 40.), sin(time * .27 + chance.z * 40.)) * .09 * s;
  vec4 v = viewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * v;
  float near = smoothstep(.25, 1.6, -v.z);
  gl_PointSize = scale * (.018 + .05 * chance.w * chance.w) * (1. + s) / max(-v.z, .2) * near;
  vec3 lit = shade(pow(t.rgb, vec3(2.2)), n, start) + .02;
  vec3 spark = mix(vec3(.1, .3, 2.2), vec3(2.2, .45, .08), step(.5, fract(chance.x * 7.)));
  spark = mix(spark, vec3(1.5), step(.72, chance.z));
  vCol = mix(lit * 1.6, spark, s) ; vA = step(.0005, age) * near * mix(1., step(.66, fract(chance.y * 13.)), smoothstep(.25, .85, s)) * (.35 + .65 * (.5 + .5 * sin(time * (1. + chance.y * 2.) + chance.x * 50.)));
}`;

const dustFrag = /* glsl */ `varying vec3 vCol; varying float vA; void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .1, d) * vA; if (a < .01) discard; gl_FragColor = vec4(vCol * a, a); }`;

interface Floating {
  mesh: Mesh;
  home: Vector3;
  rest: Quaternion;
  tumble: Euler;
  phase: number;
  /** 0 name behind, 1 name in front, 2 question, 3 decoy, 4 passed on the way */
  kind: number;
  order: number;
}

export class Hero {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(FOV, 1, 0.1, 80);
  private name = new Group();
  private words = new Group();
  private floats: Floating[] = [];
  private portrait!: Mesh<PlaneGeometry, ShaderMaterial>;
  private dust!: Points<BufferGeometry, ShaderMaterial>;
  private shared: Record<string, { value: unknown }>;
  private back: MeshPhysicalMaterial;
  private front: MeshPhysicalMaterial;
  private ink: MeshPhysicalMaterial;
  private decoy: MeshPhysicalMaterial;
  private path!: CatmullRomCurve3;
  private askPos = new Vector3(9.2, 0.35, 3.4);
  private askTurn = new Quaternion().setFromEuler(new Euler(0.03, -1.31, 0, "YXZ"));
  private from = new Quaternion();
  private lampAt = new Vector3();
  private tmp = new Quaternion();
  private angle = new Euler();
  private env: Texture;
  speed = 0;
  private lastPos = new Vector3();

  constructor(renderer: WebGLRenderer, photo: Texture, relief: Texture, private quality: { points: number; bevels: number }) {
    this.env = studio(renderer, COBALT, FLAME);
    this.scene.environment = this.env;
    this.shared = {
      photo: { value: photo },
      relief: { value: relief },
      lampPos: { value: new Vector3(2, 2, 4) },
      lampOn: { value: 1 },
      rimOn: { value: 1 },
      cobalt: { value: COBALT },
      flame: { value: FLAME },
      turn: { value: 0 },
      gone: { value: 0 },
      deep: { value: 1 },
      floorFade: { value: 0.3 },
    };
    const chrome = { color: 0xffffff, metalness: 1, roughness: 0.1, iridescence: 0.28, iridescenceIOR: 1.7, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 420 };
    this.back = new MeshPhysicalMaterial({ ...chrome, envMapIntensity: 0.75 });
    this.front = new MeshPhysicalMaterial({ ...chrome, envMapIntensity: 1.1 });
    this.ink = new MeshPhysicalMaterial({ ...chrome, emissive: new Color(1, 1, 1), emissiveIntensity: 0 });
    this.decoy = new MeshPhysicalMaterial({ ...chrome, envMapIntensity: 0.9 });
    this.scene.add(this.name, this.words);

    const plane = new PlaneGeometry(1, 1, 150, 158);
    this.portrait = new Mesh(plane, new ShaderMaterial({ uniforms: this.shared, vertexShader: portraitVert, fragmentShader: portraitFrag, transparent: true, side: DoubleSide }));
    this.portrait.renderOrder = 2;
    this.portrait.frustumCulled = false;
    this.scene.add(this.portrait);
    this.makeDust(photo);
  }

  private makeDust(photo: Texture) {
    // Only place points where the photo has something in it
    const img = photo.image as HTMLImageElement;
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 134;
    const x = c.getContext("2d", { willReadFrequently: true })!;
    x.drawImage(img, 0, 0, 128, 134);
    const px = x.getImageData(0, 0, 128, 134).data;
    const n = this.quality.points;
    const uv = new Float32Array(n * 2);
    const chance = new Float32Array(n * 4);
    for (let i = 0; i < n; ) {
      const u = rnd();
      const v = rnd();
      if (px[(Math.floor((1 - v) * 134) * 128 + Math.floor(u * 128)) * 4 + 3] < 140) continue;
      uv.set([u, v], i * 2);
      chance.set([rnd(), rnd(), rnd(), rnd()], i * 4);
      i++;
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("uv", new BufferAttribute(uv, 2));
    g.setAttribute("chance", new BufferAttribute(chance, 4));
    this.dust = new Points(
      g,
      new ShaderMaterial({
        uniforms: { ...this.shared, time: { value: 0 }, scale: { value: 900 }, size: { value: new Vector2(1, 1) } },
        vertexShader: dustVert,
        fragmentShader: dustFrag,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    this.dust.frustumCulled = false;
    this.dust.renderOrder = 3;
    this.scene.add(this.dust);
  }

  /** `copyTop` is where the introduction starts on the page, so the name can stay clear of it */
  resize(width: number, height: number, pixels: number, copyTop: number) {
    const aspect = width / height;
    const tallScreen = aspect < 0.8;
    const short = !tallScreen && height < 520;
    const above = TALL * (0.5 - (copyTop - 22) / height);
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    seed = 7;
    this.floats = [];
    this.name.clear();
    this.words.clear();
    const wide = TALL * aspect;
    const bevels = this.quality.bevels;

    // --- Portrait
    const h = tallScreen ? Math.min(wide * 1.5 * RATIO, (TALL * 0.385 - above) * 1.4) : TALL * (aspect < 1.2 ? 0.86 : 0.965);
    const w = h / RATIO;
    const top = tallScreen ? TALL * 0.385 : -TALL / 2 + h - 0.02;
    this.portrait.scale.set(w, h, 1);
    this.portrait.position.set(tallScreen ? 0.07 * w : 0.05 * w, top - h / 2, 0);
    this.dust.scale.set(1, 1, 1);
    this.dust.position.copy(this.portrait.position);
    this.dust.material.uniforms.size.value.set(w, h);
    this.dust.material.uniforms.scale.value = pixels;
    this.shared.deep.value = h * 0.2;
    this.shared.floorFade.value = tallScreen ? 0.56 : 0.3;

    // --- The name: one word behind the head, one in front of the chest
    const face: Face = tallScreen ? "slim" : "wide";
    const fill = wide * (tallScreen ? 0.885 : short ? 0.66 : 0.93);
    const cap = 0.729;
    const probe = setLine(face, "ROBERT", { fill, x: 0, y: 0, bevels })[0].em;
    const line1 = tallScreen ? TALL * 0.405 - cap * probe : TALL * (short ? 0.36 : 0.382) - cap * probe;
    const line2 = tallScreen ? above : short ? above + 0.1 : -TALL * 0.402;
    const put = (list: Placed[], kind: number, zs: number[]) =>
      list.forEach((p, i) => {
        const z = zs[i % zs.length];
        const f = (FAR - z) / FAR;
        const mesh = new Mesh(letter(p.face, p.char, bevels), kind ? this.front : this.back);
        mesh.scale.setScalar(p.em * f);
        this.name.add(mesh);
        this.floats.push({
          mesh, kind, home: new Vector3(p.x * f, p.y * f, z), rest: new Quaternion(),
          tumble: new Euler(spread(1.5), spread(2.2), spread(0.9)), phase: rnd() * 9, order: i,
        });
      });
    put(setLine(face, "ROBERT", { fill, x: 0, y: line1, bevels }), 0, [-1.6, -3.4, -2.2, -2.7, -3.8, -1.4]);
    put(setLine(face, "THOMAS", { fill, x: 0, y: line2, bevels }), 1, [2.9, 1.6, 2.4, 1.3, 2.1, 3.2]);

    // --- The question, laid out as seen from one point in space and nowhere else
    const R = 12;
    const tall2 = 2 * R * Math.tan((FOV * Math.PI) / 360);
    const wide2 = tall2 * aspect;
    const lines = tallScreen ? ["Who else", "can read", "this?"] : ["Who else can", "read this?"];
    const room = wide2 * (tallScreen ? 0.86 : 0.74);
    const em = setLine("text", lines[0], { fill: room, x: 0, y: 0, bevels: 1 })[0].em;
    const lead = em * 1.02;
    const y0 = ((lines.length - 1) * lead) / 2 - em * 0.33;
    const place = (p: Placed, d: number, kind: number, order: number) => {
      const f = d / R;
      const mesh = new Mesh(letter(p.face, p.char, 1), kind === 2 ? this.ink : this.decoy);
      mesh.scale.setScalar(p.em * f);
      const home = new Vector3(p.x * f, p.y * f, -d).applyQuaternion(this.askTurn).add(this.askPos);
      const rest = this.askTurn.clone();
      // Decoys turn edge-on to that point, so there they all but vanish
      if (kind === 3) rest.multiply(new Quaternion().setFromEuler(new Euler(spread(0.5), Math.PI / 2, 0)));
      this.words.add(mesh);
      this.floats.push({ mesh, kind, home, rest, tumble: new Euler(spread(0.7), spread(1.1), spread(0.5)), phase: rnd() * 9, order });
    };
    let k = 0;
    lines.forEach((l, i) =>
      setLine("text", l, { em, x: tallScreen ? -room / 2 : -room / 2, align: "left", y: y0 - i * lead, bevels: 1 }).forEach((p) => {
        place(p, 6.5 + rnd() * 13, 2, k++);
      }),
    );
    const junk = "#+/=xkqzv0123456789GQKWZaeords";
    for (let i = 0; i < (tallScreen ? 40 : 70); i++) {
      const char = junk[Math.floor(rnd() * junk.length)];
      const x = spread(wide2 * 0.75);
      const y = (rnd() < 0.5 ? -1 : 1) * (lines.length * lead * 0.55 + 0.25 + rnd() * tall2 * 0.42);
      place({ char, face: "text", x, y, em: em * (0.3 + rnd() * 0.6) }, 5 + rnd() * 17, 3, i);
    }

    this.path = new CatmullRomCurve3([new Vector3(0, 0, FAR), new Vector3(1.6, 0.1, 11.4), new Vector3(tallScreen ? 3.4 : 4.6, 0.25, 7.2), this.askPos.clone()], false, "centripetal");

    // Loose letters along the way, for the camera to fly between
    const crowd = "ROBERTHMASEBT";
    const passing = tallScreen ? 11 : 18;
    const spot = new Vector3();
    const offset = new Vector3();
    for (let i = 0; i < passing; i++) {
      const s = 0.2 + (i / passing) * 0.62;
      this.path.getPoint(s, spot);
      this.tmp.identity().slerp(this.askTurn, ramp(s, 0.18, 1));
      const side = i % 2 ? 1 : -1;
      offset.set(side * (tallScreen ? 0.55 + rnd() * 0.6 : 1.25 + rnd() * 1.5), (i % 3 ? 1 : -1) * (0.25 + rnd() * 1.1), -2.4 - rnd() * 2.6);
      const home = spot.clone().add(offset.applyQuaternion(this.tmp));
      const mesh = new Mesh(letter("wide", crowd[i % crowd.length], bevels), this.front);
      this.words.add(mesh);
      this.floats.push({ mesh, kind: 4, home, rest: this.tmp.clone().multiply(new Quaternion().setFromEuler(new Euler(spread(0.7), spread(1.1), spread(0.6)))), tumble: new Euler(spread(0.8), spread(1.3), spread(0.8)), phase: rnd() * 9, order: 0.42 + rnd() * 0.4 });
    }
  }

  /**
   * p: scroll through the opening, 0 to 1. enter: 0 to 1 as the page loads.
   * lamp: where the light is, -1 to 1 on both axes.
   */
  update(p: number, enter: number, t: number, lamp: { x: number; y: number }, still: boolean) {
    const cam = this.camera;
    const go = still ? (p > 0.35 ? 1 : 0) : ramp(p, 0.05, 0.6);
    const leave = still ? 0 : ramp(p, 0.84, 1);
    const come = 1 - Math.pow(1 - enter, 3);

    // --- Camera: one continuous shot from the portrait to the question
    this.path.getPoint(go, cam.position);
    const swing = (1 - come) * (1 - go);
    cam.position.add(this.lampAt.set(6.5 * swing, 1.6 * swing, -2.6 * swing));
    this.from.setFromEuler(new Euler(-0.1 * swing, 0.46 * swing, 0, "YXZ"));
    cam.quaternion.copy(this.from).slerp(this.askTurn, ramp(go, 0.18, 1));
    const sway = 1 - go * 0.93;
    cam.position.x += lamp.x * 0.55 * sway;
    cam.position.y += lamp.y * 0.3 * sway;
    this.tmp.setFromEuler(new Euler(-lamp.y * 0.02 * sway, lamp.x * 0.039 * sway, 0));
    cam.quaternion.multiply(this.tmp);
    if (leave) {
      cam.position.add(this.lampAt.set(5.5 * leave, -1.8 * leave, 1.2 * leave));
      this.tmp.setFromEuler(new Euler(-0.05 * leave, 0.22 * leave, 0.05 * leave));
      cam.quaternion.multiply(this.tmp);
    }
    this.speed = cam.position.distanceTo(this.lastPos);
    this.lastPos.copy(cam.position);

    // --- Light
    const spot = this.shared.lampPos.value as Vector3;
    spot.set(lamp.x * 4.2, lamp.y * 2.9 + 0.7, 3.7);
    this.shared.lampOn.value = ramp(enter, 0.35, 1) * (1 - go * 0.6);
    this.shared.rimOn.value = ramp(enter, 0.05, 0.6);
    this.shared.turn.value = Math.sin(t * 0.4);
    this.shared.gone.value = still ? go : ramp(p, 0.07, 0.42);
    this.scene.environmentRotation.set(lamp.y * 0.25, -lamp.x * 0.55 + Math.sin(t * 0.22) * 0.16 + go * 1.3, 0);
    this.dust.material.uniforms.time.value = t;
    this.portrait.visible = (this.shared.gone.value as number) < 0.97;
    this.dust.visible = (this.shared.gone.value as number) > 0.001;
    this.name.visible = go < 0.93;
    this.words.visible = go > 0.02;

    // --- Letters
    const snap = go * (1 - leave);
    this.ink.emissiveIntensity = Math.pow(ramp(snap, 0.8, 1), 2) * 0.62;
    this.decoy.envMapIntensity = 0.9 - 0.78 * ramp(snap, 0.7, 1);
    const q = this.tmp;
    for (const f of this.floats) {
      const drift = Math.sin(t * 0.7 + f.phase);
      f.mesh.position.copy(f.home);
      f.mesh.quaternion.copy(f.rest);
      let loose = 0;
      if (f.kind < 2) {
        const late = clamp(come * 1.5 - f.order * 0.08);
        loose = Math.pow(1 - late, 2) + ramp(p, 0.06, 0.5) * 1.1;
        f.mesh.position.y += drift * 0.03 * f.mesh.scale.x;
        f.mesh.position.z += (1 - late) * (f.kind ? 5 : -5) + ramp(p, 0.1, 0.55) * (f.kind ? 2.5 : -3);
        f.mesh.position.x += ramp(p, 0.1, 0.55) * f.tumble.y * 1.2;
      } else if (f.kind === 4) {
        loose = go * 1.4 + t * 0.04;
        f.mesh.position.y += drift * 0.08;
        f.mesh.scale.setScalar(Math.max(0.001, f.order * ramp(go, 0.02, 0.2) * (1 - ramp(go, 0.9, 0.99))));
      } else {
        loose = 1 - ramp(snap, 0.45, 1);
        f.mesh.position.y += drift * 0.12 * loose;
      }
      if (loose > 0.0005) f.mesh.quaternion.multiply(q.setFromEuler(this.angle.set(f.tumble.x * loose, f.tumble.y * loose, f.tumble.z * loose)));
      if (f.kind < 2) f.mesh.quaternion.multiply(q.setFromEuler(this.angle.set(drift * 0.03, Math.cos(t * 0.5 + f.phase) * 0.07 + lamp.x * 0.1, 0)));
    }
  }

  dispose() {
    this.env.dispose();
    [this.back, this.front, this.ink, this.decoy, this.portrait.material, this.dust.material].forEach((m) => m.dispose());
    this.portrait.geometry.dispose();
    this.dust.geometry.dispose();
  }
}
