import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ALWAYS } from "./lighting";
import { Kit, glow } from "./toon";

type P = [number, number, number];

const BACK = 0x1b181f, SIDE = 0x35303a, BELLY = 0x7d2a2a, WEB = 0xa8322c, WEB_DARK = 0x3a1a22, BONE = 0x2a252e, HORN = 0x8d7f78, SPIKE = 0x8c2a28, GUM = 0x7a2430, TOOTH = 0xf4ead2;
const BULK = 1.18, SPAN = 1.08;

const V = (p: P) => new THREE.Vector3(...p);
const mix = (a: number, b: number, f: number) => new THREE.Color(a).lerp(new THREE.Color(b), f).getHex();

function shape(pos: number[], col: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** A tapering tube through some points. `color` is asked for each spot along it and round it. */
function loft(pts: P[], radii: number[], color: (t: number, a: number) => number, sides = 8, steps = 12, tall = 1) {
  const curve = new THREE.CatmullRomCurve3(pts.map(V)), pos: number[] = [], col: number[] = [], c = new THREE.Color();
  const thick = (t: number) => { const f = t * (radii.length - 1), i = Math.min(radii.length - 2, Math.floor(f)); return THREE.MathUtils.lerp(radii[i], radii[i + 1], THREE.MathUtils.smoothstep(f - i, 0, 1)); };
  const ring = (t: number) => {
    const p = curve.getPoint(t), d = curve.getTangent(t), side = new THREE.Vector3(0, 1, 0).cross(d).normalize(), up = d.clone().cross(side).normalize(), r = thick(t);
    return Array.from({ length: sides }, (_, j) => { const a = (j / sides) * Math.PI * 2; return p.clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r * tall); });
  };
  let last = ring(0);
  for (let i = 1; i <= steps; i++) {
    const now = ring(i / steps);
    for (let j = 0; j < sides; j++) {
      const n = (j + 1) % sides;
      for (const q of [last[j], last[n], now[j], last[n], now[n], now[j]]) pos.push(q.x, q.y, q.z);
      c.set(color((i - 0.5) / steps, ((j + 0.5) / sides) * Math.PI * 2));
      for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b);
    }
    last = now;
  }
  return { g: shape(pos, col), curve, thick };
}

/** Arm, forearm and thumb claw, then four long fingers holding the skin, which runs back to the hip. */
function wing(s: number) {
  const parts: THREE.BufferGeometry[] = [], k = new Kit();
  const at = (x: number, y: number, z: number): P => [s * x * SPAN, y + (x > 3.6 ? (x - 3.6) * 0.1 : 0), z * (0.75 + SPAN * 0.25)];
  const root: P = [s * 0.6 * BULK, 0.45, 1.35], elbow = at(1.9, 0.75, -0.1), wrist = at(3.4, 1.05, 1.9), hip: P = [s * 0.5 * BULK, 0, -2.1];
  const tips = [at(7.7, 0.35, 0.5), at(7.2, -0.1, -2.2), at(5.5, -0.35, -3.9), at(3.4, -0.35, -4.1)];
  parts.push(loft([root, elbow], [0.42 * BULK, 0.24], () => SIDE, 8, 6).g, loft([elbow, wrist], [0.25, 0.15], () => SIDE, 8, 6).g);
  k.bar(wrist, [wrist[0] + s * 0.15, wrist[1] + 0.35, wrist[2] + 0.75], 0.1, 0.01, HORN, 5);
  const finger = (t: P, v: number) => V(wrist).lerp(V(t), v).add(new THREE.Vector3(0, Math.sin(v * Math.PI) * 0.42, 0));
  for (const t of tips) parts.push(loft([0, 0.34, 0.67, 1].map((v) => finger(t, v).toArray() as P), [0.12, 0.085, 0.06, 0.02], () => BONE, 6, 10).g);
  const pos: number[] = [], col: number[] = [], c = new THREE.Color();
  const skin = (point: (u: number, v: number) => THREE.Vector3) => {
    const U = 8, W = 10;
    for (let i = 0; i < U; i++) for (let j = 0; j < W; j++) {
      const a = point(i / U, j / W), b = point((i + 1) / U, j / W), d = point((i + 1) / U, (j + 1) / W), e = point(i / U, (j + 1) / W);
      for (const v of [a, b, d, a, d, e]) pos.push(v.x, v.y, v.z);
      c.set(mix(WEB, WEB_DARK, Math.min(1, Math.pow(Math.abs(((i + 0.5) / U) * 2 - 1), 3) * 0.8 + (1 - (j + 0.5) / W) * 0.45)));
      for (let q = 0; q < 6; q++) col.push(c.r, c.g, c.b);
    }
  };
  // Between two fingers the edge is pulled in, so it hangs in scallops.
  for (let i = 0; i < 3; i++) skin((u, v) => finger(tips[i], v).lerp(finger(tips[i + 1], v), u).lerp(V(wrist), Math.sin(u * Math.PI) * 0.2 * v).add(new THREE.Vector3(0, Math.sin(u * Math.PI) * v * 0.16, 0)));
  skin((u, v) => {
    if (u === 0) return finger(tips[3], v);
    const top = u < 0.5 ? V(wrist).lerp(V(elbow), u * 2) : V(elbow).lerp(V(root), u * 2 - 1), low = V(tips[3]).lerp(V(hip), u);
    low.z += Math.sin(u * Math.PI);
    return top.lerp(low, v).add(new THREE.Vector3(0, Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.3, 0));
  });
  parts.push(shape(pos, col), k.geometry(true));
  return mergeGeometries(parts)!;
}

/** Body, tail, spikes and legs, all in one piece facing +z. */
function trunk() {
  const parts: THREE.BufferGeometry[] = [], k = new Kit();
  const scales = (t: number, a: number) => {
    const up = Math.sin(a), band = Math.floor(t * 56) % 2;
    return up < -0.55 ? (band ? BELLY : mix(BELLY, SIDE, 0.35)) : up > 0.55 ? BACK : band ? SIDE : mix(SIDE, BACK, 0.3);
  };
  const body = loft([[0, 0.5, -9.4], [0, 0, -7.6], [0, -0.35, -5.6], [0, -0.25, -3.8], [0, 0, -2], [0, 0.12, -0.4], [0, 0.1, 1.2], [0, 0.55, 2.4], [0, 1.25, 3.4], [0, 1.7, 4.4], NECK],
    [0.075, 0.13, 0.2, 0.33, 0.6 * BULK, 0.68 * BULK, 0.86 * BULK, 0.6 * BULK, 0.4, 0.33, 0.3], scales, 12, 60, 1.08);
  parts.push(body.g);
  for (let i = 0; i < 46; i++) {
    const t = 0.05 + (i / 46) * 0.91, p = body.curve.getPoint(t), d = body.curve.getTangent(t), r = body.thick(t), s = 1.15 * (0.15 + r * 0.46) * (i % 2 ? 0.72 : 1);
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1, 0).addScaledVector(d, -0.9).normalize()));
    k.add(new THREE.ConeGeometry(s * 0.3, s * 1.5, 4), SPIKE, { at: [p.x, p.y + r * 1.02 + s * 0.42, p.z - s * 0.2], turn: [e.x, e.y, e.z], scale: [0.55, 1, 1.25] });
  }
  k.add(new THREE.ConeGeometry(0.34, 1.2, 4), SPIKE, { at: [0, 0.62, -9.75], turn: [-1.8, 0, 0], scale: [1, 1, 0.42] });
  // Hind legs, tucked back in flight.
  for (const s of [-1, 1]) {
    const foot: P = [s * 0.85 * BULK, -1.35, -3.1];
    parts.push(loft([[s * 0.5 * BULK, -0.15, -1.7], [s * 0.98 * BULK, -0.85, -1.35], [s * 0.85 * BULK, -1.05, -2.6], foot], [0.46 * BULK, 0.3, 0.15, 0.13], (_t, a) => (Math.sin(a) < -0.5 ? BELLY : SIDE), 8, 14).g);
    for (const f of [-1, 0, 1]) {
      const toe: P = [foot[0] + f * 0.2, foot[1] - 0.22, foot[2] - 0.5];
      k.bar(foot, toe, 0.08, 0.05, SIDE, 5).bar(toe, [toe[0] + f * 0.03, toe[1] - 0.24, toe[2] - 0.12], 0.05, 0.005, HORN, 4);
    }
  }
  return mergeGeometries([...parts, k.geometry(true)])!;
}

/** Where the head joins on. */
const NECK: P = [0, 1.72, 5.4];

/** Long wedge of a skull with a heavy brow and a crown of swept-back horns, and a jaw that opens. */
function skull(pair: (g: THREE.BufferGeometry, bent: boolean) => THREE.Mesh[]) {
  const head = new THREE.Group(), jaw = new THREE.Group(), up: THREE.BufferGeometry[] = [], h = new Kit(), j = new Kit(), eyes = new Kit();
  up.push(loft([[0, 0.06, -0.25], [0, 0.12, 0.2], [0, 0.1, 0.75], [0, 0.02, 1.3], [0, -0.03, 1.62]], [0.32, 0.45, 0.33, 0.24, 0.13], (_t, a) => (Math.sin(a) > 0.3 ? BACK : SIDE), 10, 16, 0.74).g);
  const chin = loft([[0, 0, -0.1], [0, -0.03, 0.5], [0, -0.02, 1], [0, 0.03, 1.32]], [0.27, 0.26, 0.18, 0.07], (_t, a) => (Math.sin(a) < -0.2 ? BELLY : GUM), 8, 10, 0.42).g;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const z = 0.62 + i * 0.17, w = 0.27 - i * 0.03;
      h.add(new THREE.ConeGeometry(0.035, i === 4 ? 0.24 : 0.16, 4), TOOTH, { at: [s * w, -0.15 - i * 0.008, z], turn: [Math.PI, 0, 0] });
      j.add(new THREE.ConeGeometry(0.032, i === 5 ? 0.22 : 0.14, 4), TOOTH, { at: [s * (w - 0.05), 0.1, z - 0.22] });
    }
    h.add(new THREE.BoxGeometry(0.16, 0.13, 0.52), BACK, { at: [s * 0.27, 0.33, 0.42], turn: [0.24, s * 0.22, s * -0.35] }).add(new THREE.SphereGeometry(0.07, 6, 5), BACK, { at: [s * 0.12, 0.15, 1.46] });
    eyes.add(new THREE.SphereGeometry(0.085, 8, 6), 0xffe2a0, { at: [s * 0.345, 0.21, 0.5] });
    for (const [r, ...pts] of [
      [0.15, [0.2, 0.3, 0.05], [0.36, 0.62, -0.5], [0.44, 0.76, -1.1], [0.36, 0.98, -1.65]],
      [0.11, [0.34, 0.2, 0], [0.62, 0.36, -0.42], [0.76, 0.42, -0.85], [0.78, 0.58, -1.2]],
      [0.085, [0.36, 0, 0], [0.62, 0.02, -0.35], [0.74, 0.02, -0.62], [0.78, 0.1, -0.9]],
      [0.075, [0.08, 0.38, 0.15], [0.12, 0.62, -0.2], [0.14, 0.72, -0.5], [0.1, 0.86, -0.8]],
    ] as [number, ...P[]][]) up.push(loft(pts.map(([x, y, z]) => [s * x, y, z] as P), [r, r * 0.72, r * 0.38, 0.012], (t) => mix(BACK, HORN, Math.min(1, t * 2.2)), 7, 12).g);
  }
  jaw.position.set(0, -0.16, 0.15);
  jaw.add(...pair(mergeGeometries([chin, j.geometry(true)])!, false));
  head.add(...pair(mergeGeometries([...up, h.geometry(true)])!, false), new THREE.Mesh(eyes.geometry(), glow(ALWAYS, 0xffffff, { vertexColors: true })), jaw);
  head.scale.setScalar(1.15);
  return { head, jaw };
}

// The whole body bends, so the wings beat, the tail trails and the neck follows the turn.
const BEND = `
  uniform float flap, sway, lean, curl; attribute float wing;
  vec3 bend(vec3 p, inout vec3 n){
    if (wing != 0.) {
      vec2 q = vec2(p.x * wing - .7, p.y - .45);
      float a = flap * (.55 + max(q.x, 0.) * .09) - max(q.x - 3., 0.) * .05 * abs(flap), c = cos(a), s = sin(a);
      q = vec2(q.x * c - q.y * s, q.x * s + q.y * c);
      p.xy = vec2((q.x + .7) * wing, q.y + .45);
      vec2 m = vec2(n.x * wing, n.y); m = vec2(m.x * c - m.y * s, m.x * s + m.y * c);
      n.xy = vec2(m.x * wing, m.y);
    } else {
      float tail = max(-2. - p.z, 0.), neck = max(p.z - 2.4, 0.);
      p.x += sin(sway + p.z * .55) * tail * .09;
      p.y += sin(sway * 1.3 + p.z * .5) * tail * .06 + sin(sway * .9) * neck * .07;
    }
    p.xy += vec2(-cos(lean), sin(lean)) * p.z * p.z * curl;
    return p;
  }
`;

// A picture made of light: brighter at its edges, with lines running up it, and only its nearest surface showing.
const clock = { value: 0 };
const LOOK = `
  uniform float clock, day; varying vec3 seen, facing, tint; varying float high;
  void main(){
    float edge = 1. - abs(dot(normalize(facing), isOrthographic ? vec3(0., 0., 1.) : normalize(-seen)));
    float lum = dot(tint, vec3(.5, .3, .2)), line = step(.42, fract(high * 4.2 - clock * .9)), sweep = smoothstep(.93, 1., fract(high * .07 - clock * .22));
    vec3 c = mix(vec3(.02, .2, .42), vec3(.16, .72, .95), clamp(lum * 2.6 + edge * .7, 0., 1.)) + vec3(.55, .9, 1.) * (pow(edge, 3.) * .8 + sweep * .7);
    c *= (.72 + .28 * line) * (.94 + .06 * sin(clock * 31.));
    gl_FragColor = vec4(c, .66 + .2 * edge);
  }`;
function hologram(u: Record<string, { value: number }>, bent: boolean, unseen = false) {
  const m = new THREE.ShaderMaterial({
    uniforms: { ...u, clock }, vertexColors: true, side: THREE.DoubleSide, transparent: !unseen, colorWrite: !unseen, depthFunc: THREE.LessEqualDepth,
    // Zero alpha in the result marks it as something that glows.
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.ZeroFactor,
    vertexShader: `varying vec3 seen, facing, tint; varying float high; ${bent ? BEND : ""}
      void main(){ vec3 n = normal, p = ${bent ? "bend(position, n)" : "position"}; vec4 w = modelMatrix * vec4(p, 1.), e = viewMatrix * w; high = w.y; seen = e.xyz; facing = normalMatrix * n; tint = color; gl_Position = projectionMatrix * e; }`,
    fragmentShader: LOOK,
  });
  return m;
}

/** The dragon the tower projects into the air. It circles, glides, and breathes light now and then. */
export function dragon(scene: THREE.Scene, x: number, z: number, base: number) {
  const R = 10.5, SIZE = 0.95, LEAN = 0.5, CURL = SIZE / (2 * R);
  const u = { flap: { value: 0 }, sway: { value: 0 }, lean: { value: LEAN }, curl: { value: CURL } };
  const pieces = [trunk(), wing(-1), wing(1)].map((g, i) => g.setAttribute("wing", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill([0, -1, 1][i]), 1)));
  const skin = mergeGeometries(pieces)!, all = new THREE.Group();
  // Drawn once into the depth alone, so the far side doesn't show through the near one.
  const pair = (g: THREE.BufferGeometry, bent: boolean) => [true, false].map((unseen) => { const m = new THREE.Mesh(g, hologram(u, bent, unseen)); m.renderOrder = unseen ? 3 : 4; m.frustumCulled = false; return m; });

  const { head, jaw } = skull(pair);
  const PUFFS = 44, fire = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), glow(ALWAYS, 0xffffff), PUFFS);
  const heat = [0x1f7fe8, 0x46d8ff, 0xe0fbff].map((c) => new THREE.Color(c)), o = new THREE.Object3D();
  fire.setColorAt(0, heat[0]);
  fire.frustumCulled = false;
  head.add(fire);
  all.add(...pair(skin, true), head);
  all.scale.setScalar(SIZE);
  all.rotation.order = "YXZ";
  // The beam that draws it.
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 0.12, 1, 14, 1, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({
    uniforms: { clock }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: "varying vec2 at; void main(){ at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "uniform float clock; varying vec2 at; void main(){ float ray = .5 + .5 * step(.5, fract(at.x * 14. + clock * .15)); gl_FragColor = vec4(vec3(.12, .5, .7) * ray * (1. - at.y) * .5, 0.); }",
  }));
  beam.position.set(x, base, z); beam.renderOrder = 5; beam.frustumCulled = false;
  scene.add(all, beam);
  const UP = new THREE.Vector3(0, 1, 0), aim = new THREE.Vector3();

  /** Where to look to keep the dragon in view. */
  const at = new THREE.Vector3(x, 8.3, z);
  return { at, update(t: number) {
    const a = t * 0.4;
    all.position.set(x + Math.cos(a) * R, 8.3 + Math.sin(a * 1.7) * 0.8, z + Math.sin(a) * R);
    at.set(x, 6.6, z).lerp(all.position, 0.75);
    all.rotation.set(-Math.cos(a * 1.7) * 0.08, -a, LEAN);
    // A few strong beats, then a glide with the wings held slightly up.
    const work = THREE.MathUtils.smoothstep(Math.sin(t * 0.7), -0.5, 0.3);
    u.flap.value = 0.18 + Math.sin(t * 3.6) * 0.62 * work;
    u.sway.value = t * 1.7;
    clock.value = t % 1000;
    aim.copy(all.position).sub(beam.position);
    beam.scale.set(1, aim.length(), 1);
    beam.quaternion.setFromUnitVectors(UP, aim.normalize());

    const [, y0, z0] = NECK, off = z0 * z0 * CURL;
    head.position.set(-Math.cos(LEAN) * off, y0 + Math.sin(LEAN) * off + Math.sin(u.sway.value * 0.9) * (z0 - 2.4) * 0.07, z0);
    head.rotation.set(0.16 - Math.sin(u.sway.value * 0.9) * 0.07 - 2 * z0 * CURL * Math.sin(LEAN) * 0.6, -2 * z0 * CURL * Math.cos(LEAN), 0);

    // About every eleven seconds.
    const blast = THREE.MathUtils.smoothstep(Math.sin(t * 0.55), 0.78, 0.9);
    jaw.rotation.x = 0.12 + Math.sin(t * 1.1) * 0.05 + blast * 0.45;
    fire.visible = blast > 0.01;
    if (!fire.visible) return;
    for (let i = 0; i < PUFFS; i++) {
      const v = (i / PUFFS + t * 1.5) % 1, turn = i * 2.4, out = v * 0.42 * ((i * 7) % 5) / 4, hot = v + ((i * 3) % 5) * 0.09 + out * 0.6;
      o.position.set(Math.cos(turn) * out, -0.32 - v * 1.35 + Math.sin(turn) * out, 1.35 + v * 3.6);
      o.rotation.set(turn + t * 3, turn, 0);
      o.scale.setScalar(Math.max(0.001, blast * (0.07 + v * 0.34) * (1 - ((i * 3) % 4) * 0.13) * Math.min(1, (1 - v) * 6)));
      o.updateMatrix();
      fire.setMatrixAt(i, o.matrix);
      fire.setColorAt(i, heat[hot < 0.42 ? 2 : hot < 0.86 ? 1 : 0]);
    }
    fire.instanceMatrix.needsUpdate = fire.instanceColor!.needsUpdate = true;
  } };
}
