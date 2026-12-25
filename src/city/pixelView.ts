import * as THREE from "three";
import { facing } from "./facing";
import { seeThrough } from "./seeThrough";

const CORNER = Math.PI / 4, QUARTER = Math.PI / 2, STEP = Math.PI / 4, TURN_TIME = 0.5, DIST = 90, NEAR = 1, FAR = 230;
/** The two views. `far` is how distant the lens sits: a very distant one shows no perspective, like the overhead view. */
const HIGH = { pitch: THREE.MathUtils.degToRad(35), far: 400, wide: 1, lift: 0 };
const LOW = { pitch: THREE.MathUtils.degToRad(13.5), far: 27, wide: 1.32, lift: 3.1 };
const mix = THREE.MathUtils.lerp;

/**
 * Overhead camera, with a lower one that shows the skyline, plus the pixel look: the scene is drawn small, outlined, then scaled up crisp.
 * The camera moves in whole pixels and the canvas slides by the remainder, so walking scrolls smoothly
 * without the picture crawling.
 */
export class PixelView {
  private flat = new THREE.OrthographicCamera(-1, 1, 1, -1, NEAR, FAR);
  private lens = new THREE.PerspectiveCamera(40, 1, 2, 400);
  camera: THREE.OrthographicCamera | THREE.PerspectiveCamera = this.flat;
  /** True for the lower view. `tilt` glides between the two. */
  low = false;
  private tilt = 0;
  /** Turns made so far, an eighth of a circle each, and the direction the camera is really looking from while it swings round. */
  private turns = 0;
  private yaw = CORNER;
  private turned = CORNER;
  private swing = { from: CORNER, t: 1 };
  /** Extra turn on top of that, in radians, for a ride that shows you round. */
  orbit = 0;
  /** Where the sun is, for the light spilling in at the side of the picture. */
  sun = new THREE.Vector3(1, 0, 0);
  /** Slides the picture left by this share of its width, leaving room for a signboard on the right. */
  aside = 0;
  private asideNow = 0;
  /** A framed shot of one thing, and how far the camera has glided over to it from its usual place: 0 to 1.
   * `zoom` works as above, and `aside` and `raise` slide the picture left and up by a share of its size. It's always seen from the angle the city was laid out for. */
  shot = { zoom: 15, aside: 0, raise: 0, on: 0 };
  /** Whether any sky can be seen, which stays true while gliding back up. */
  get horizon() { return this.low || this.tilt > 0; }
  right = new THREE.Vector3();
  up = new THREE.Vector3();
  forward = new THREE.Vector3();
  /** Metres of world shown from top to bottom. */
  zoom = 15;
  /** Pulls back at least this far, to fit something big into view. */
  least = 0;
  private zoomNow = 15;
  /** The zoom in use, which is `zoomNow` until a shot takes over. */
  private span = 15;
  private look = new THREE.Vector3();
  private px = 2;
  private w = 1;
  private h = 1;
  private target: THREE.WebGLRenderTarget;
  private quad: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  /** Two small images used to spread the glow of lamps and signs. */
  private blur: THREE.WebGLRenderTarget[];
  private blurMat = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { tex: { value: null as THREE.Texture | null }, dir: { value: new THREE.Vector2() }, first: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: `
      uniform sampler2D tex; uniform vec2 dir; uniform float first; varying vec2 vUv;
      vec3 get(vec2 uv){ vec4 c = texture2D(tex, uv); return first > .5 ? c.rgb * (1. - clamp(c.a, 0., 1.)) : c.rgb; }
      void main(){
        vec3 sum = vec3(0.); float w = 0.;
        for (int i = -6; i <= 6; i++) { float k = exp(-float(i * i) / 14.); sum += get(vUv + dir * float(i)) * k; w += k; }
        gl_FragColor = vec4(sum / w, 1.);
      }`,
  });
  private quadScene = new THREE.Scene();
  private quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  /** What the camera took in the last time a picture was drawn. */
  private taken: THREE.Frustum | null = null;
  private lens2world = new THREE.Matrix4();
  private ball = new THREE.Sphere();

  /**
   * Whether someone standing here could be in the picture, or near enough to its edge to throw a shadow into it.
   * It goes by the picture before this one, so there's room to spare for however far the camera moves in a frame.
   */
  sees = (x: number, y: number, z: number) => !this.taken || this.taken.intersectsSphere(this.ball.set(this.ball.center.set(x, y + 1, z), 5.5));

  constructor(private renderer: THREE.WebGLRenderer, private box: HTMLElement, haze: Record<"near" | "far" | "glare" | "low" | "high", THREE.Color>, stars: { value: number }) {
    this.aim(HIGH.pitch);
    const depth = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
    // Some phones can't draw into the finer kind of picture, and get the plain kind, whose brightest lights are a little flatter.
    const type = ["EXT_color_buffer_half_float", "EXT_color_buffer_float"].some((e) => renderer.extensions.has(e)) ? THREE.HalfFloatType : THREE.UnsignedByteType;
    this.blur = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { type, depthBuffer: false }));
    this.target = new THREE.WebGLRenderTarget(1, 1, {
      type, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: depth,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: {
        tColor: { value: this.target.texture }, tDepth: { value: depth },
        tGlow: { value: this.blur[1].texture }, glare: { value: haze.glare },
        hazeNear: { value: haze.near }, hazeFar: { value: haze.far },
        skyLow: { value: haze.low }, skyHigh: { value: haze.high }, stars, turned: { value: 0 },
        sunny: { value: 1 }, camY: { value: 0 }, halfH: { value: 1 }, texel: { value: 0.02 },
        range: { value: new THREE.Vector2(NEAR, FAR) }, slant: { value: new THREE.Vector2() }, tilt: { value: 0 },
      },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: `
        uniform sampler2D tColor, tDepth, tGlow; uniform vec3 hazeNear, hazeFar, glare, skyLow, skyHigh;
        uniform float camY, halfH, texel, tilt, sunny, stars, turned; uniform vec2 range, slant; varying vec2 vUv;
        // Metres from the camera. With perspective (tilt above 0), depth is stored as its inverse.
        float d(ivec2 p){
          float r = texelFetch(tDepth, clamp(p, ivec2(0), textureSize(tDepth, 0) - 1), 0).r;
          return tilt > 0. ? range.x * range.y / (range.y - r * (range.y - range.x)) : range.x + r * (range.y - range.x);
        }
        // How much further away a neighbour is, measured so that flat surfaces stay flat in perspective.
        float off(ivec2 p, float c){ float z = d(p); return tilt > 0. ? c - c * c / z : z - c; }
        // Soft darkening where surfaces meet, found by comparing nearby depths with the local surface tilt.
        float corner(ivec2 p, float c, vec2 slope, float tx){
          float sum = 0.;
          for (int i = 0; i < 18; i++) {
            float a = float(i) * 2.4, r = .75 * sqrt((float(i) + .5) / 18.) / tx;
            vec2 o = floor(vec2(cos(a), sin(a)) * r + .5);
            float rise = dot(slope, o) - off(p + ivec2(o), c);
            float run = length(o) * tx + .02;
            sum += clamp(rise / run - .08, 0., 1.) * smoothstep(2.2, .9, rise / run) ;
          }
          return sum / 18.;
        }
        void main(){
          ivec2 p = ivec2(gl_FragCoord.xy);
          vec3 col = texelFetch(tColor, p, 0).rgb;
          float c = d(p), sy = vUv.y * 2. - 1., tx = tilt > 0. ? texel * c : texel;
          // Flat surfaces have no curvature in depth, so whatever is left is an edge.
          vec4 n = vec4(off(p + ivec2(1,0), c), off(p - ivec2(1,0), c), off(p + ivec2(0,1), c), off(p - ivec2(0,1), c));
          vec2 slope = vec2(abs(n.x) < abs(n.y) ? n.x : -n.y, abs(n.z) < abs(n.w) ? n.z : -n.w);
          float lit = 1. - clamp(texelFetch(tColor, p, 0).a, 0., 1.);
          col *= mix(vec3(1.), vec3(.3, .2, .38), corner(p, c, slope, tx) * 1.5 * (1. - lit));
          float bend = max(n.x + n.y, n.z + n.w);
          float line = max(smoothstep(3., 6., bend / tx) * .3, smoothstep(.16, .3, bend) * .78);
          line *= 1. - .75 * tilt * smoothstep(35., 170., c);
          col = mix(col, col * vec3(.16, .11, .15), line);
          // Haze thickens with height below the platforms, not with distance.
          float y = tilt > 0. ? camY + c * (sy * halfH * slant.y - slant.x) : camY + sy * halfH * slant.y - c * slant.x;
          float low = clamp((-y - 4.) / 42., 0., 1.);
          vec3 haze = mix(hazeNear, hazeFar, smoothstep(.1, .8, low));
          col = mix(col, haze, (1. - pow(1. - low, 1.9)) * (1. - lit * .5));
          // Far towers fade into the evening air, and above them is open sky.
          col = mix(col, skyLow, tilt * .62 * smoothstep(50., 330., c) * (1. - lit * .4));
          if (c > range.y * .99) {
            float rise = (sy * halfH * slant.y - slant.x) / (slant.y + sy * halfH * slant.x);
            vec3 sky = mix(skyLow, skyHigh, smoothstep(-.02, .2, rise));
            // Stars sit at fixed bearings, one pixel each, and thin out towards the horizon.
            vec2 cell = vec2(atan((gl_FragCoord.x - float(textureSize(tDepth, 0).x) * .5) * texel) - turned, atan(rise)) / (texel * 11.), id = floor(cell);
            vec3 roll = fract(sin(vec3(dot(id, vec2(127.1, 311.7)), dot(id, vec2(269.5, 183.3)), dot(id, vec2(419.2, 71.9)))) * 43758.5);
            sky += vec3(.72, .78, 1.) * stars * tilt * step(.55, roll.z) * roll.z * smoothstep(.0, .12, rise) * float(floor(fract(cell) * 11.) == floor(roll.xy * 11.));
            col = mix(hazeFar, mix(hazeFar, sky, smoothstep(-.16, .02, rise)), tilt);
          }
          // Low sun spilling in from its side of the sky, then lamp glow, then a gentle grade.
          float spill = smoothstep(.1, 1.5, (vUv.x - .5) * .75 * sunny + .375 + vUv.y);
          col += glare * spill * .07;
          col += texture2D(tGlow, vUv).rgb * .7 * (1. - lit * .92);
          float lum = dot(col, vec3(.25, .65, .1));
          col = mix(vec3(lum), col, 1.12);
          col = mix(col * vec3(.93, .88, 1.08), col * vec3(1.03, 1.01, .97), smoothstep(.03, .45, lum));
          vec2 v = vUv - .5;
          col *= 1. - dot(v, v) * .42;
          gl_FragColor = vec4(col, 1.);
          #include <colorspace_fragment>
        }`,
    }));
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
    this.resize();
  }

  /** Takes on the air and light of somewhere else. The colours are shared, so they keep up with whatever changes them. */
  wear(haze: Record<"near" | "far" | "glare" | "low" | "high", THREE.Color>, stars: { value: number }, sun: THREE.Vector3) {
    const u = this.quad.material.uniforms;
    u.hazeNear.value = haze.near; u.hazeFar.value = haze.far; u.glare.value = haze.glare; u.skyLow.value = haze.low; u.skyHigh.value = haze.high; u.stars = stars;
    this.sun = sun;
  }

  resize() {
    const { clientWidth: W, clientHeight: H } = this.box;
    if (!W || !H) return;
    this.px = Math.max(2, Math.round(H / 560));
    this.w = Math.ceil(W / this.px) + 2;
    this.h = Math.ceil(H / this.px) + 2;
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(this.w, this.h, false);
    this.target.setSize(this.w, this.h);
    this.blur.forEach((b) => b.setSize(Math.ceil(this.w / 3), Math.ceil(this.h / 3)));
    const s = this.renderer.domElement.style;
    s.width = `${this.w * this.px}px`;
    s.height = `${this.h * this.px}px`;
  }

  /** Gets a scene's shaders built ahead of time, as they'll be when it's drawn here. Done when they're all ready. */
  compile(scene: THREE.Scene) {
    this.renderer.setRenderTarget(this.target);
    const done = this.renderer.compileAsync(scene, this.camera);
    this.renderer.setRenderTarget(null);
    return done;
  }

  /** Swings the camera round, an eighth of a circle at a time. Positive brings whatever is on the right up to the top. */
  turn(by: number, atOnce = false) {
    this.turns += by;
    this.swing = { from: this.turned, t: atOnce ? 1 : 0 };
  }

  /** Back to the angle the city was laid out for. */
  straighten() {
    this.turns = 0;
    this.turned = CORNER;
    this.orbit = 0;
    this.swing.t = 1;
  }

  /** How much each of the four angles counts right now: a single 1, or a blend of two in between. */
  private weigh(out: THREE.Vector4) {
    const at = THREE.MathUtils.euclideanModulo((CORNER - this.yaw) / QUARTER, 4);
    for (let i = 0; i < 4; i++) out.setComponent(i, Math.max(0, 1 - Math.min(Math.abs(at - i), 4 - Math.abs(at - i))));
  }

  private aim(pitch: number) {
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    this.right.set(cos, 0, -sin);
    this.forward.set(-sin * Math.cos(pitch), -Math.sin(pitch), -cos * Math.cos(pitch));
    this.up.crossVectors(this.right, this.forward);
    this.camera.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(this.right, this.up, this.forward.clone().negate()));
  }

  /** Metres per pixel at the visitor's distance. */
  private get texel() {
    return (this.span * mix(HIGH.wide, LOW.wide, this.tilt) * this.px) / this.box.clientHeight;
  }

  /** `tiltStep` is how far to glide towards the chosen view this frame; 1 switches at once. `dt` is the seconds since the last one. `who` is the middle of the visitor's character, when it's out. */
  render(scene: THREE.Scene, spot: THREE.Vector3, zoomK: number, tiltStep: number, dt: number, who: THREE.Vector3 | null) {
    this.zoomNow += (Math.max(this.zoom, this.least) - this.zoomNow) * zoomK;
    const { shot } = this;
    this.span = mix(this.zoomNow, shot.zoom, shot.on);
    this.tilt = THREE.MathUtils.clamp(this.tilt + (this.low ? tiltStep : -tiltStep), 0, 1);
    const s = this.tilt * this.tilt * (3 - 2 * this.tilt), pitch = mix(HIGH.pitch, LOW.pitch, s);
    this.camera = this.tilt ? this.lens : this.flat;
    const f = (this.swing.t = Math.min(1, this.swing.t + dt / TURN_TIME));
    this.turned = mix(this.swing.from, CORNER - this.turns * STEP, 1 - Math.pow(1 - f, 3));
    // A shot swings back the short way round.
    const yaw = this.turned + this.orbit;
    this.yaw = mix(yaw, CORNER + Math.round((yaw - CORNER) / (Math.PI * 2)) * Math.PI * 2, shot.on);
    this.weigh(facing.value);
    this.aim(pitch);
    const look = this.look.copy(spot);
    look.y += mix(HIGH.lift, LOW.lift, s) * (this.span / 15) * (1 - shot.on);
    this.asideNow += (this.aside - this.asideNow) * zoomK;
    look.addScaledVector(this.right, mix(this.asideNow, shot.aside, shot.on) * this.w * this.texel).addScaledVector(this.up, -shot.raise * shot.on * this.h * this.texel);
    const t = this.texel, a = look.dot(this.right) / t, b = look.dot(this.up) / t;
    const sa = Math.round(a), sb = Math.round(b);
    const cam = this.camera, half = (this.h * t) / 2;
    // Zooming moves the lower camera nearer or further, so its perspective looks the same at every distance.
    const dist = this.tilt ? (1 / mix(1 / HIGH.far, 1 / LOW.far, s)) * (this.span / 15) : DIST;
    cam.position.set(0, 0, 0).addScaledVector(this.right, sa * t).addScaledVector(this.up, sb * t)
      .addScaledVector(this.forward, look.dot(this.forward) - dist);
    if (cam === this.flat) {
      cam.right = (this.w * t) / 2; cam.left = -cam.right;
      cam.top = half; cam.bottom = -half;
    } else if (cam instanceof THREE.PerspectiveCamera) {
      cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(half / dist));
      cam.aspect = this.w / this.h;
      cam.near = Math.max(1.5, dist - 90);
      cam.far = dist + 400;
    }
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    this.taken = (this.taken ?? new THREE.Frustum()).setFromProjectionMatrix(this.lens2world.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const u = this.quad.material.uniforms;
    u.sunny.value = THREE.MathUtils.clamp(this.sun.dot(this.right) * 1.3, -1, 1);
    u.camY.value = cam.position.y; u.turned.value = this.yaw; u.tilt.value = this.tilt ? Math.max(s, 0.001) : 0;
    u.range.value.set(cam.near, cam.far); u.slant.value.set(Math.sin(pitch), Math.cos(pitch));
    // In perspective these two are per metre of distance.
    u.halfH.value = this.tilt ? half / dist : half; u.texel.value = this.tilt ? t / dist : t;
    // Whatever stands between the camera and the visitor gets a hole cut in it.
    const cut = seeThrough.uniforms;
    const at = (who ?? spot).clone().sub(cam.position), away = at.dot(this.forward), px = this.tilt ? dist / away / t : 1 / t;
    cut.seeAt.value.set(this.w / 2 + at.dot(this.right) * px, this.h / 2 + at.dot(this.up) * px, who ? 1.3 * px : 0, away);
    cut.seeRay.value.set(cam.position.y, (t / dist) * Math.cos(pitch), Math.sin(pitch) + (half / dist) * Math.cos(pitch));
    cut.seeFlat.value.set(cam.near, this.tilt ? 0 : cam.far - cam.near);
    if (!this.tilt) cut.seeRay.value.set(cam.position.y - half * Math.cos(pitch), t * Math.cos(pitch), Math.sin(pitch));

    this.renderer.setRenderTarget(this.target);
    this.renderer.render(scene, cam);
    const pass = this.quad.material, soft = this.blurMat.uniforms;
    this.quad.material = this.blurMat;
    for (const i of [0, 1]) {
      soft.tex.value = i ? this.blur[0].texture : this.target.texture;
      soft.first.value = 1 - i;
      soft.dir.value.set(i ? 0 : 1 / this.blur[0].width, i ? 1 / this.blur[0].height : 0);
      this.renderer.setRenderTarget(this.blur[i]);
      this.renderer.render(this.quadScene, this.quadCam);
    }
    this.quad.material = pass;
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.quadScene, this.quadCam);

    const dpr = window.devicePixelRatio || 1, snap = (v: number) => Math.round(v * dpr) / dpr;
    const ox = (this.box.clientWidth - this.w * this.px) / 2, oy = (this.box.clientHeight - this.h * this.px) / 2;
    this.renderer.domElement.style.transform =
      `translate(${snap(ox - (a - sa) * this.px)}px, ${snap(oy + (b - sb) * this.px)}px)`;
  }

  /** Where a screen point touches the ground, or a floor at some other height. */
  ground(clientX: number, clientY: number, height = 0) {
    const r = this.box.getBoundingClientRect(), t = this.texel / this.px;
    const x = (clientX - r.left - r.width / 2) * t, y = (r.top + r.height / 2 - clientY) * t, p = this.camera.position.clone();
    if (this.camera === this.flat) {
      p.addScaledVector(this.right, x).addScaledVector(this.up, y);
      return p.addScaledVector(this.forward, (height - p.y) / this.forward.y);
    }
    const dist = this.look.clone().sub(p).dot(this.forward);
    const ray = this.forward.clone().multiplyScalar(dist).addScaledVector(this.right, x).addScaledVector(this.up, y).normalize();
    // A click on the skyline means "that way".
    return p.addScaledVector(ray, Math.min(90, ray.y < -0.02 ? (height - p.y) / ray.y : 90));
  }

  dispose() {
    this.target.depthTexture?.dispose();
    this.target.dispose();
    this.blur.forEach((b) => b.dispose());
    this.blurMat.dispose();
    this.quad.geometry.dispose();
    this.quad.material.dispose();
  }
}
