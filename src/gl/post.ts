import {
  ClampToEdgeWrapping, HalfFloatType, LinearFilter, Mesh, NoBlending, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial,
  Vector2, Vector4, type WebGLRenderer, WebGLRenderTarget,
} from "three";

const vert = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

const down = /* glsl */ `
varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float cut;
vec3 s(vec2 o){ vec3 c = min(texture2D(t, vUv + o * px).rgb, vec3(24.)); 
  if (cut > 0.) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(cut, cut + 1.6, l); } return c; }
void main(){
  vec3 c = s(vec2(0.)) * .25;
  c += (s(vec2(-1.,-1.)) + s(vec2(1.,-1.)) + s(vec2(-1.,1.)) + s(vec2(1.,1.))) * .125;
  c += (s(vec2(-2.,0.)) + s(vec2(2.,0.)) + s(vec2(0.,-2.)) + s(vec2(0.,2.))) * .0625;
  gl_FragColor = vec4(c, 1.);
}`;

const up = /* glsl */ `
varying vec2 vUv; uniform sampler2D t; uniform sampler2D same; uniform vec2 px; uniform float mixUp;
void main(){
  vec3 c = vec3(0.);
  c += texture2D(t, vUv + vec2(-1.,-1.) * px).rgb + texture2D(t, vUv + vec2(1.,-1.) * px).rgb;
  c += texture2D(t, vUv + vec2(-1.,1.) * px).rgb + texture2D(t, vUv + vec2(1.,1.) * px).rgb;
  c += texture2D(t, vUv).rgb * 4.;
  gl_FragColor = vec4(texture2D(same, vUv).rgb + c * .125 * mixUp, 1.);
}`;

const finish = /* glsl */ `
varying vec2 vUv; uniform sampler2D scene; uniform sampler2D bloom; uniform float glow; uniform float time; uniform float smear;
uniform vec4 edges; uniform float aspect;
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  // A touch of lens colour split towards the edges, stronger while the camera is moving
  vec2 c = vUv - .5; vec2 o = c * dot(c, c) * (.006 + smear * .05);
  vec3 col = vec3(texture2D(scene, vUv - o).r, texture2D(scene, vUv).g, texture2D(scene, vUv + o).b);
  col += texture2D(bloom, vUv).rgb * glow;
  // Light spilling in from the white sections above and below
  float under = edges.x > -1. ? exp(-max(vUv.y - edges.x, 0.) * 9.) * smoothstep(-.35, .12, edges.x) : 0.;
  float over = edges.y < 2. ? exp(-max(edges.y - vUv.y, 0.) * 9.) * smoothstep(1.35, .88, edges.y) : 0.;
  float across = 1. - .55 * abs(c.x) * 2.;
  col += (under + over) * across * vec3(.55, .6, .7);
  col = aces(col * 1.05);
  col = pow(col, vec3(1. / 2.2));
  col += (hash(vUv * 917. + fract(time)) - .5) * .022;
  gl_FragColor = vec4(col, 1.);
}`;

const LEVELS = 5;

/** Draws the scene to a buffer, blooms the bright parts, then grades it to the screen */
export class Post {
  readonly target: WebGLRenderTarget;
  private levels: WebGLRenderTarget[] = [];
  private ups: WebGLRenderTarget[] = [];
  private cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private quad = new Mesh(new PlaneGeometry(2, 2));
  private scene = new Scene();
  private down: ShaderMaterial;
  private up: ShaderMaterial;
  private finish: ShaderMaterial;
  readonly edges = new Vector4(-9, 9, 0, 0);
  smear = 0;

  constructor(private renderer: WebGLRenderer, samples: number) {
    const opts = { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, wrapS: ClampToEdgeWrapping, wrapT: ClampToEdgeWrapping };
    this.target = new WebGLRenderTarget(4, 4, { ...opts, samples });
    for (let i = 0; i < LEVELS; i++) {
      this.levels.push(new WebGLRenderTarget(4, 4, { ...opts, depthBuffer: false }));
      if (i < LEVELS - 1) this.ups.push(new WebGLRenderTarget(4, 4, { ...opts, depthBuffer: false }));
    }
    const mat = (fragmentShader: string, uniforms: Record<string, unknown>) =>
      new ShaderMaterial({
        vertexShader: vert,
        fragmentShader,
        uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])),
        depthTest: false,
        depthWrite: false,
        blending: NoBlending,
      });
    this.down = mat(down, { t: null, px: new Vector2(), cut: 0 });
    this.up = mat(up, { t: null, same: null, px: new Vector2(), mixUp: 1 });
    this.finish = mat(finish, { scene: null, bloom: null, glow: 0.2, time: 0, smear: 0, edges: this.edges, aspect: 1 });
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
  }

  resize(w: number, h: number) {
    this.target.setSize(w, h);
    this.levels.forEach((l, i) => l.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))));
    this.ups.forEach((l, i) => l.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))));
    this.finish.uniforms.aspect.value = w / h;
  }

  private pass(m: ShaderMaterial, to: WebGLRenderTarget | null) {
    this.quad.material = m;
    this.renderer.setRenderTarget(to);
    this.renderer.render(this.scene, this.cam);
  }

  render(time: number) {
    let from = this.target;
    this.levels.forEach((to, i) => {
      this.down.uniforms.t.value = from.texture;
      this.down.uniforms.px.value.set(1 / from.width, 1 / from.height);
      this.down.uniforms.cut.value = i === 0 ? 1.05 : 0;
      this.pass(this.down, to);
      from = to;
    });
    for (let i = LEVELS - 2; i >= 0; i--) {
      this.up.uniforms.t.value = from.texture;
      this.up.uniforms.same.value = this.levels[i].texture;
      this.up.uniforms.px.value.set(1 / from.width, 1 / from.height);
      this.pass(this.up, this.ups[i]);
      from = this.ups[i];
    }
    this.finish.uniforms.scene.value = this.target.texture;
    this.finish.uniforms.bloom.value = from.texture;
    this.finish.uniforms.time.value = time;
    this.finish.uniforms.smear.value = this.smear;
    this.pass(this.finish, null);
  }

  dispose() {
    [this.target, ...this.levels, ...this.ups].forEach((t) => t.dispose());
    [this.down, this.up, this.finish].forEach((m) => m.dispose());
  }
}
