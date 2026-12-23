import * as THREE from "three";

const PITCH = THREE.MathUtils.degToRad(35), YAW = Math.PI / 4, DIST = 90, NEAR = 1, FAR = 230;

/**
 * Fixed overhead camera plus the pixel look: the scene is drawn small, outlined, then scaled up crisp.
 * The camera moves in whole pixels and the canvas slides by the remainder, so walking scrolls smoothly
 * without the picture crawling.
 */
export class PixelView {
  camera = new THREE.OrthographicCamera(-1, 1, 1, -1, NEAR, FAR);
  right = new THREE.Vector3();
  up = new THREE.Vector3();
  forward = new THREE.Vector3();
  /** Metres of world shown from top to bottom. */
  zoom = 15;
  private zoomNow = 15;
  private px = 2;
  private w = 1;
  private h = 1;
  private target: THREE.WebGLRenderTarget;
  private quad: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  /** Two small images used to spread the glow of lamps and signs. */
  private blur = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }));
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

  constructor(private renderer: THREE.WebGLRenderer, private box: HTMLElement, haze: { near: THREE.Color; far: THREE.Color; glare: THREE.Color }) {
    this.forward.set(-Math.sin(YAW) * Math.cos(PITCH), -Math.sin(PITCH), -Math.cos(YAW) * Math.cos(PITCH));
    this.right.set(Math.cos(YAW), 0, -Math.sin(YAW));
    this.up.crossVectors(this.right, this.forward);
    this.camera.quaternion.setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(this.right, this.up, this.forward.clone().negate()),
    );
    const depth = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
    this.target = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: depth,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: {
        tColor: { value: this.target.texture }, tDepth: { value: depth },
        tGlow: { value: this.blur[1].texture }, glare: { value: haze.glare },
        hazeNear: { value: haze.near }, hazeFar: { value: haze.far },
        camY: { value: 0 }, halfH: { value: 1 }, texel: { value: 0.02 },
      },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: `
        uniform sampler2D tColor, tDepth, tGlow; uniform vec3 hazeNear, hazeFar, glare;
        uniform float camY, halfH, texel; varying vec2 vUv;
        const float RANGE = ${(FAR - NEAR).toFixed(1)};
        float d(ivec2 p){ return texelFetch(tDepth, clamp(p, ivec2(0), textureSize(tDepth, 0) - 1), 0).r * RANGE; }
        // Soft darkening where surfaces meet, found by comparing nearby depths with the local surface tilt.
        float corner(ivec2 p, float c, vec2 slope){
          float sum = 0.;
          for (int i = 0; i < 18; i++) {
            float a = float(i) * 2.4, r = .75 * sqrt((float(i) + .5) / 18.) / texel;
            vec2 o = floor(vec2(cos(a), sin(a)) * r + .5);
            float rise = (c + dot(slope, o) - d(p + ivec2(o)));
            float run = length(o) * texel + .02;
            sum += clamp(rise / run - .08, 0., 1.) * smoothstep(2.2, .9, rise / run) ;
          }
          return sum / 18.;
        }
        void main(){
          ivec2 p = ivec2(gl_FragCoord.xy);
          vec3 col = texelFetch(tColor, p, 0).rgb;
          float c = d(p);
          // Flat surfaces have no curvature in depth, so whatever is left is an edge.
          vec4 n = vec4(d(p + ivec2(1,0)), d(p - ivec2(1,0)), d(p + ivec2(0,1)), d(p - ivec2(0,1)));
          vec2 slope = vec2(abs(n.x - c) < abs(c - n.y) ? n.x - c : c - n.y, abs(n.z - c) < abs(c - n.w) ? n.z - c : c - n.w);
          float lit = 1. - clamp(texelFetch(tColor, p, 0).a, 0., 1.);
          col *= mix(vec3(1.), vec3(.3, .2, .38), corner(p, c, slope) * 1.5 * (1. - lit));
          float bend = max(n.x + n.y, n.z + n.w) - 2. * c;
          float line = max(smoothstep(3., 6., bend / texel) * .3, smoothstep(.16, .3, bend) * .78);
          col = mix(col, col * vec3(.16, .11, .15), line);
          // Haze thickens with height below the platforms, not with distance.
          float y = camY + (vUv.y * 2. - 1.) * halfH * ${Math.cos(PITCH).toFixed(5)} - (c + ${NEAR.toFixed(1)}) * ${Math.sin(PITCH).toFixed(5)};
          float low = clamp((-y - 4.) / 42., 0., 1.);
          vec3 haze = mix(hazeNear, hazeFar, smoothstep(.1, .8, low));
          col = mix(col, haze, (1. - pow(1. - low, 1.9)) * (1. - lit * .5));
          if (c > RANGE * .999) col = hazeFar;
          // Low sun spilling in from the upper right, then lamp glow, then a gentle grade.
          float spill = smoothstep(.1, 1.5, vUv.x * .75 + vUv.y);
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

  private get texel() {
    return (this.zoomNow * this.px) / this.box.clientHeight;
  }

  render(scene: THREE.Scene, look: THREE.Vector3, zoomK: number) {
    this.zoomNow += (this.zoom - this.zoomNow) * zoomK;
    const t = this.texel, a = look.dot(this.right) / t, b = look.dot(this.up) / t;
    const sa = Math.round(a), sb = Math.round(b);
    const cam = this.camera;
    cam.position.set(0, 0, 0).addScaledVector(this.right, sa * t).addScaledVector(this.up, sb * t)
      .addScaledVector(this.forward, look.dot(this.forward) - DIST);
    cam.right = (this.w * t) / 2; cam.left = -cam.right;
    cam.top = (this.h * t) / 2; cam.bottom = -cam.top;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const u = this.quad.material.uniforms;
    u.camY.value = cam.position.y; u.halfH.value = cam.top; u.texel.value = t;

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

  /** Where a screen point touches the ground. */
  ground(clientX: number, clientY: number) {
    const r = this.box.getBoundingClientRect(), t = this.texel / this.px;
    const p = this.camera.position.clone()
      .addScaledVector(this.right, (clientX - r.left - r.width / 2) * t)
      .addScaledVector(this.up, (r.top + r.height / 2 - clientY) * t);
    return p.addScaledVector(this.forward, -p.y / this.forward.y);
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
