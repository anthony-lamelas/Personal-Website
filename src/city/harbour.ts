import * as THREE from "three";
import { dress } from "./dress";
import { BEACH_NET, HARBOUR, HUTS, LIFEGUARDS, PARASOLS, QUAYS, SHORE } from "./layout";
import { letters } from "./letters";
import { ALWAYS } from "./lighting";
import { AMBER, CORAL, COPPER, CYAN, DARK, PALE, STONE, TEAL, TRIM, box, deck, floor, loft, openings, paving, pieces } from "./parts";
import { pier } from "./pier";
import { Kit, canvasTexture, glow, painted, seeded } from "./toon";

type Lamps = { value: number };
type Time = { value: number };
const CREAM = 0xf0e2c8, WOOD = 0x7a5138, POST = 0x6b4a34, SKY_BLUE = 0x8fc3d2, SIGN_BLUE = 0x23568c;
/** Height of the sea, and how far out from the top of the sand it starts. */
const SEA = -1.1, WATERLINE = SHORE.x1 + SEA / SHORE.slope, OUT = -460, SIDE = 300, BACK = -70;

/** Open sea: turquoise by the beach, dark further out, with surf rolling in along the sand. */
function sea(time: Time, x0: number, x1: number, z0: number, z1: number) {
  const m = painted({ color: 0xffffff }), base = m.onBeforeCompile.bind(m);
  m.onBeforeCompile = (s, gl) => {
    base(s, gl);
    s.uniforms.time = time;
    s.fragmentShader = "uniform float time;\n" + s.fragmentShader.replace("#include <opaque_fragment>", `
      float off = ${WATERLINE.toFixed(2)} - vAt.x, beach = smoothstep(${(SHORE.z0 - 3).toFixed(1)}, ${(SHORE.z0 + 2).toFixed(1)}, vAt.z) * smoothstep(${(SHORE.z1 + 10).toFixed(1)}, ${SHORE.z1.toFixed(1)}, vAt.z);
      vec3 tint = mix(vec3(.13, .52, .5), vec3(.045, .24, .4), smoothstep(2., 46., off + (1. - beach) * 24.));
      float w = n3(vec3(vAt.x * .9 + time * .3, vAt.z * .9 - time * .15, time * .3)) + .5 * n3(vec3(vAt.zx * 2.1 - time * .3, time * .4));
      float swell = n3(vec3(vAt.x * .16 + time * .22, vAt.z * .09, time * .1));
      tint *= mix(.86, 1.14, floor(swell * 4.) / 3.) * (w > .72 ? 1.2 : 1.);
      outgoingLight *= tint;
      // The low sun catches the tops of the ripples.
      outgoingLight += vec3(1., .66, .4) * step(1.13, w) * .5;
      // Lines of surf, breaking up as they come in, and foam running up the sand.
      float bend = n3(vec3(vAt.z * .11, 0., time * .08)) * 9., crest = fract((off + bend + time * 2.1) / 7.5);
      float surf = step(.86, crest + (n3(vec3(vAt.xz * 1.7, time * .7)) - .5) * .22) * smoothstep(27., 9., off + bend * .5) * beach;
      float lap = step(off, 1.1 + sin(time * .9 + vAt.z * .16) * .7 + n3(vec3(vAt.xz * 1.4, time * .5)) * 1.2) * beach;
      outgoingLight = mix(outgoingLight, vec3(.95, .84, .78), max(surf * .8, lap * .85));
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "sea";
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), m);
  mesh.position.set((x0 + x1) / 2, SEA, (z0 + z1) / 2);
  mesh.receiveShadow = true;
  return mesh;
}

/** A wide beach with lifeguard towers and tall palms, the pier, and open ocean. */
export function harbour(scene: THREE.Scene, lamps: Lamps, time: Time) {
  const k = new Kit(), lit = new Kit(), rnd = seeded(161), [q, dock, fair] = QUAYS, b = HARBOUR;
  deck(scene, k, lit, q, [...openings(q), { side: "x0", at: (dock.z0 + dock.z1) / 2, half: (dock.z1 - dock.z0) / 2 }, { side: "x0", at: (SHORE.z0 + SHORE.z1) / 2, half: (SHORE.z1 - SHORE.z0) / 2 }], paving(q.x1 - q.x0, q.z1 - q.z0, 81, (c, s) => {
    const X = (x: number) => (x - q.x0) * s, Z = (z: number) => (z - q.z0) * s;
    // Sand with a ragged edge, dimpled by feet.
    c.fillStyle = "#e6c48e";
    c.beginPath(); c.moveTo(0, Z(SHORE.z0));
    for (let z = SHORE.z0; z <= q.z1; z += 0.8) c.lineTo(X(-34.9 + Math.sin(z * 0.7) * 0.35 + rnd() * 0.25), Z(z));
    c.lineTo(0, Z(q.z1)); c.fill();
    for (let i = 0; i < 2600; i++) { c.fillStyle = i % 2 ? "#d8b27a" : "#f2d6a4"; c.fillRect(rnd() * 10.6 * s, Z(SHORE.z0 + 0.4 + rnd() * (q.z1 - SHORE.z0 - 0.6)), 0.13 * s, 0.09 * s); }
    // Boardwalk across the sand to the pier.
    for (let x = q.x0; x < -34; x += 0.4) { c.fillStyle = ["#a07a58", "#94704f", "#ab8562"][Math.round(x * 5) % 3 === 0 ? 0 : Math.abs(Math.round(x * 2.5)) % 3]; c.fillRect(X(x), Z(27.6), 0.37 * s, 9.6 * s); }
    // Cycle path along the front.
    c.fillStyle = "#8f8087"; c.fillRect(X(-33.1), 0, 2 * s, (q.z1 - q.z0) * s);
    c.fillStyle = "#f0c860"; for (let z = q.z0; z < q.z1; z += 2.2) c.fillRect(X(-32.17), Z(z), 0.13 * s, 1.2 * s);
    c.fillStyle = "#f0e2c8"; c.fillRect(X(-33.1), 0, 0.1 * s, (q.z1 - q.z0) * s); c.fillRect(X(-31.2), 0, 0.1 * s, (q.z1 - q.z0) * s);
  }, 36), rnd);

  // The ocean, and the sea wall that holds it up on the city side.
  scene.add(sea(time, OUT, q.x0, b.z0, SIDE), sea(time, OUT, BACK, -SIDE, b.z0));
  const fall = canvasTexture(64, 64, (c) => { c.fillStyle = "#3fa9ab"; c.fillRect(0, 0, 64, 64); for (let i = 0; i < 46; i++) { c.fillStyle = ["#7fd4d2", "#d9f4ee", "#2f8f94"][i % 3]; c.fillRect(Math.floor(rnd() * 64), Math.floor(rnd() * 64), 2, 8 + rnd() * 22); } });
  fall.wrapS = fall.wrapT = THREE.RepeatWrapping;
  fall.repeat.set(3, 3);
  const falls = new THREE.InstancedMesh(new THREE.PlaneGeometry(8, 32).rotateY(Math.PI / 2), glow(ALWAYS, 0xd8d0d8, { map: fall }), 10), m4 = new THREE.Matrix4();
  let n = 0;
  for (const [x, z0, z1] of [[q.x0, q.z1, SIDE], [BACK, -SIDE, b.z0]]) {
    const l = z1 - z0, z = (z0 + z1) / 2;
    k.box(1, 0.7, l, PALE, { at: [x + 0.4, SEA + 0.1, z] }).box(0.8, 4, l, DARK, { at: [x + 0.3, SEA - 2.2, z] }).box(1.2, 0.5, l, TRIM, { at: [x + 0.4, SEA - 4.4, z] }).box(1, 60, l, 0x5f4c55, { at: [x - 0.6, SEA - 32, z] });
    for (let a = z0 + 3; a < z1 - 2; a += 4.2) lit.box(0.1, 1.5, 2, 0xf09a3e, { at: [x + 0.72, SEA - 2.2, a] });
    for (let i = 0; i < 5; i++) {
      const a = z0 + (l * (i + 0.5)) / 5;
      falls.setMatrixAt(n++, m4.makeTranslation(x + 1.05, SEA - 15.8, a));
      for (const s of [-1, 1]) k.box(1.4, 1, 0.6, COPPER, { at: [x + 0.5, SEA + 0.1, a + s * 4.2] });
    }
  }
  k.box(q.x0 - BACK, 5, 0.8, DARK, { at: [(q.x0 + BACK) / 2, SEA - 2.4, b.z0 - 0.4] }).box(q.x0 - BACK, 0.5, 1, PALE, { at: [(q.x0 + BACK) / 2, SEA, b.z0 - 0.4] });
  falls.frustumCulled = false;
  scene.add(falls);
  // Hills on the horizon, down the coast.
  for (const [x, z, r, h] of [[-330, -190, 90, 30], [-400, -110, 80, 21], [-270, -262, 84, 38], [-190, -290, 70, 27], [-430, 180, 70, 16]]) k.add(new THREE.SphereGeometry(1, 18, 8, 0, 7, 0, 1.57), 0x7f6284, { at: [x, SEA - 1, z], scale: [r, h, r * 0.6], turn: [0, 0.6, 0] });

  // Wet sand sliding under the waves, with a rock jetty at the far end.
  const slope = SHORE.x1 - WATERLINE + 3.6, long = SHORE.z1 - SHORE.z0;
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(slope, long), painted({ map: canvasTexture(slope * 24, long * 24, (c) => {
    const W = slope * 24, H = long * 24, g = c.createLinearGradient(W, 0, 0, 0);
    g.addColorStop(0, "#e6c48e"); g.addColorStop(0.3, "#dcb882"); g.addColorStop(0.5, "#b08c62"); g.addColorStop(1, "#8f7355");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 1500; i++) { c.fillStyle = i % 2 ? "rgba(120,90,60,.35)" : "rgba(255,230,180,.4)"; c.fillRect(rnd() * W, rnd() * H, 4, 2); }
  }) }));
  sand.geometry.rotateX(-Math.PI / 2).translate(-slope / 2, 0, 0).rotateZ(Math.atan(SHORE.slope));
  sand.position.set(SHORE.x1, 0, (SHORE.z0 + SHORE.z1) / 2);
  sand.receiveShadow = true;
  scene.add(sand);
  // A strip of the same sand over the edge of the deck, so the beach runs down without a seam.
  for (const [z0, z1] of [[SHORE.z0, fair.z0], [fair.z1, SHORE.z1]]) k.box(1.5, 0.05, z1 - z0, 0xe6c48e, { at: [SHORE.x1 + 0.35, 0, (z0 + z1) / 2] });
  for (let i = 0; i < 46; i++) { const s = 0.7 + rnd() * 0.7; k.add(new THREE.IcosahedronGeometry(s, 0), [0x7d6a6a, TRIM, 0x6a5a60][i % 3], { at: [q.x0 - 0.4 - rnd() * 17, SEA + 0.35 + rnd() * 0.5, SHORE.z1 + 0.7 + (rnd() - 0.5) * 1.8], turn: [rnd() * 3, rnd() * 3, 0], scale: [1.2, 0.8, 1] }); }

  // The boat dock: planks on posts, with railings along the water.
  {
    const p = dock, pw = p.x1 - p.x0, pd = p.z1 - p.z0, x = (p.x0 + p.x1) / 2, z = (p.z0 + p.z1) / 2;
    scene.add(floor(new THREE.PlaneGeometry(pw, pd), canvasTexture(pw * 32, pd * 32, (c) => {
      for (let j = 0; j * 0.4 < pw; j++) { c.fillStyle = ["#a07a58", "#94704f", "#ab8562"][(j * 7 + (j >> 2)) % 3]; c.fillRect(j * 12.8, 0, 12.8, pd * 32); c.fillStyle = "#6b4d3a"; c.fillRect(j * 12.8, 0, 1.4, pd * 32); }
      c.fillStyle = "rgba(60,36,28,.25)"; for (let j = 0; j < pw * 3; j++) c.fillRect(rnd() * pw * 32, rnd() * pd * 32, 12, 2);
    }), x, 0.01, z));
    k.box(pw, 0.4, pd, WOOD, { at: [x, -0.21, z] });
    for (let a = p.x0 + 0.6; a < p.x1; a += 4) for (let c = p.z0 + 0.4; c <= p.z1; c += (pd - 0.8) / Math.max(2, Math.round(pd / 6))) k.bar([a, SEA - 0.6, c], [a, -0.3, c], 0.2, 0.18, POST, 7);
  }
  const rail = (ax: number, az: number, bx: number, bz: number) => {
    const l = Math.hypot(bx - ax, bz - az), c = Math.max(1, Math.round(l / 2.4));
    for (let i = 0; i <= c; i++) { const x = ax + ((bx - ax) * i) / c, z = az + ((bz - az) * i) / c; k.box(0.13, 1.02, 0.13, CREAM, { at: [x, 0.5, z] }); }
    for (const [y, r] of [[0.98, 0.055], [0.66, 0.03], [0.36, 0.03]]) k.bar([ax, y, az], [bx, y, bz], r, r, CREAM, 5);
  };
  rail(dock.x0 + 0.1, dock.z1 - 0.1, dock.x1, dock.z1 - 0.1); rail(dock.x0 + 0.1, dock.z0 + 0.1, dock.x0 + 0.1, dock.z1 - 0.1);

  // Lifeguard towers looking out to sea.
  LIFEGUARDS.forEach(({ x, z }, i) => {
    for (const s of [-1, 1]) for (const a of [-1, 1]) k.bar([x + a * 1.05, 0, z + s * 1.05], [x + a * 0.85, 1.3, z + s * 0.85], 0.08, 0.08, CREAM, 6);
    k.box(2.9, 0.14, 2.9, CREAM, { at: [x, 1.32, z] }).box(1.8, 1.45, 1.9, SKY_BLUE, { at: [x + 0.3, 2.1, z] }).box(2.5, 0.14, 2.6, 0x5f93a8, { at: [x + 0.1, 2.95, z], turn: [0, 0, 0.07] });
    k.box(1.7, 0.7, 0.05, 0x2f4f63, { at: [x + 0.3, 2.3, z + 0.95] }).box(0.05, 0.7, 1.2, 0x2f4f63, { at: [x - 0.62, 2.3, z] }).box(0.5, 0.5, 0.05, CORAL, { at: [x + 0.98, 1.72, z + 0.98] });
    letters(lit, String(i + 1), x + 1.24, 2.25, z, 0.11, 0xfff3d2, true);
    for (const s of [-1.4, 1.4]) k.bar([x - 1.4, 1.95, z + s], [x + 1.4, 1.95, z + s], 0.03, 0.03, CREAM, 4);
    k.box(0.9, 0.08, 2.6, WOOD, { at: [x - 0.9, 0.66, z + 2.55], turn: [0.47, 0, 0] }).bar([x + 1.2, 1.3, z - 1.2], [x + 1.2, 4.2, z - 1.2], 0.04, 0.03, CREAM, 5).box(0.75, 0.45, 0.04, i % 2 ? 0xe0ac38 : CORAL, { at: [x + 0.8, 3.95, z - 1.2] });
    k.add(new THREE.CylinderGeometry(0.13, 0.13, 0.55, 8), CORAL, { at: [x - 0.75, 1.75, z + 1.2], turn: [Math.PI / 2, 0, 0] });
  });
  // Volleyball net.
  const net = BEACH_NET;
  for (const z of [net.z0, net.z1]) k.bar([net.x, 0, z], [net.x, 2.5, z], 0.07, 0.06, 0xe0ac38, 7);
  for (const y of [2.4, 1.5]) k.box(0.05, 0.08, net.z1 - net.z0, CREAM, { at: [net.x, y, (net.z0 + net.z1) / 2] });
  for (let z = net.z0 + 0.35; z < net.z1; z += 0.35) k.box(0.02, 0.9, 0.02, CREAM, { at: [net.x, 1.95, z] });
  k.add(new THREE.SphereGeometry(0.2, 10, 7), CREAM, { at: [net.x + 1.6, 0.2, net.z1 - 1] });
  PARASOLS.forEach(({ x, z }, i) => {
    k.bar([x, 0, z], [x + 0.2, 2.3, z], 0.05, 0.04, CREAM, 6);
    for (let j = 0; j < 8; j++) k.add(new THREE.CylinderGeometry(0.02, 1.5, 0.55, 1, 1, true, (j / 8) * 6.283, 0.8), j % 2 ? CREAM : [CORAL, TEAL, 0xe0ac38][i % 3], { at: [x + 0.2, 2.35, z], turn: [0, 0, -0.1] });
    k.add(box(0.75, 0.1, 1.8, 0.03), [TEAL, CORAL][i % 2], { at: [x - 0.55, 0.3, z + 0.3], turn: [-0.08, 0, 0] }).box(0.7, 0.24, 1.6, DARK, { at: [x - 0.55, 0.13, z + 0.3] });
  });
  // Huts on the front.
  HUTS.map((h, i) => ({ ...h, name: i ? "ICES" : "SURF" })).forEach(({ x, z, s, c, name }) => {
    k.box(s, 2.3, s, c, { at: [x, 1.15, z] }).add(new THREE.ConeGeometry(s * 0.98, 1.3, 4).rotateY(Math.PI / 4), 0xd9b56a, { at: [x, 2.95, z] }).box(s + 0.1, 0.4, s + 0.1, CREAM, { at: [x, 0.2, z] });
    lit.box(1.5, 0.9, 0.05, 0xffd48a, { at: [x, 1.35, z + s / 2 + 0.02] }).box(0.05, 0.9, 1.5, 0xffd48a, { at: [x + s / 2 + 0.02, 1.35, z] });
    k.box(1.8, 0.09, 0.5, 0xb98a5a, { at: [x, 0.88, z + s / 2 + 0.2] });
    for (let i = 0; i < 6; i++) k.box(s / 6, 0.06, 0.6, i % 2 ? CREAM : CORAL, { at: [x - s / 2 + (i + 0.5) * (s / 6), 1.92, z + s / 2 + 0.28], turn: [0.4, 0, 0] });
    letters(lit, name, x, 2.2, z + s / 2 + 0.06, 0.07, 0xfff0c8);
    if (name === "SURF") for (let j = 0; j < 3; j++) k.add(new THREE.SphereGeometry(1, 10, 6), [CORAL, CREAM, 0xe0ac38][j], { at: [x + s / 2 + 0.25, 1.1, z - 0.9 + j * 0.55], scale: [0.07, 1.1, 0.23], turn: [0, 0, -0.12] });
  });
  // Lighthouse on its own rock, up the coast.
  const lx = -90, lz = -16;
  k.add(new THREE.CylinderGeometry(3, 4, 1.6, 9), 0x7d6a6a, { at: [lx, SEA + 0.5, lz] });
  for (let i = 0; i < 6; i++) k.add(new THREE.CylinderGeometry(1.75 - i * 0.14, 1.89 - i * 0.14, 1.6, 16), i % 2 ? CORAL : CREAM, { at: [lx, 1 + i * 1.6, lz] });
  k.add(new THREE.CylinderGeometry(1.6, 1.3, 0.3, 16), DARK, { at: [lx, 9.9, lz] }).add(new THREE.ConeGeometry(1.35, 1.1, 14), COPPER, { at: [lx, 12, lz] });
  lit.add(new THREE.CylinderGeometry(0.85, 0.85, 1.4, 12), 0xffe6a0, { at: [lx, 10.75, lz] });
  const fun = pier(scene, k, lit, lamps, rnd);
  dress(k, lit, b, rnd);
  scene.add(pieces(k, lit, lamps));

  // The lighthouse beam.
  const fade = canvasTexture(64, 4, (c) => { const g = c.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, "rgba(255,235,180,.5)"); g.addColorStop(1, "rgba(255,235,180,0)"); c.fillStyle = g; c.fillRect(0, 0, 64, 4); });
  const beam = new THREE.Group(), ray = new THREE.Mesh(new THREE.PlaneGeometry(26, 1.7).translate(13, 0, 0), glow(lamps, 0xffffff, { map: fade, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })), back = ray.clone();
  back.rotation.y = Math.PI;
  beam.add(ray, back);
  beam.position.set(lx, 10.75, lz);
  scene.add(beam);

  // Sailing boats out on the water, and rowing boats tied up at the dock.
  const LOOPS = [[-74, 57, 13, 8], [-124, 30, 8, 16], [-118, 0, 8, 5], [-114, 68, 14, 9]];
  const boats = [CORAL, TEAL, CREAM, 0xe0ac38, 0x8a5d74, COPPER].map((tint, i) => {
    const c = new Kit(), g = new Kit(), sails = i < LOOPS.length;
    c.add(loft([{ z: -1.9, w: 0.55, h: 0.42, y: 0.3 }, { z: -0.6, w: 0.85, h: 0.55, y: 0.24 }, { z: 0.8, w: 0.75, h: 0.52, y: 0.27 }, { z: 2.1, w: 0.06, h: 0.12, y: 0.62 }], 12), 0x8f5f3c, {}).box(1.1, 0.08, 2.8, 0xc09468, { at: [0, 0.55, -0.4] }).box(1.5, 0.1, 0.3, tint, { at: [0, 0.68, -0.9] });
    if (sails) {
      c.bar([0, 0.4, 0.3], [0, 4.6, 0.3], 0.07, 0.04, 0x6e452c, 6);
      for (let j = 0; j < 7; j++) c.box(0.05, 0.5, 2 - j * 0.27, j % 3 ? CREAM : tint, { at: [0.1, 1.2 + j * 0.47, -0.75 + j * 0.13], turn: [0, 0.12, 0] });
      g.box(0.14, 0.14, 0.14, AMBER, { at: [0, 4.7, 0.3] });
    } else c.bar([-1.3, 0.75, -0.2], [1.3, 0.75, -0.2], 0.04, 0.04, 0xc09468, 5);
    const boat = pieces(c, g, lamps);
    boat.scale.setScalar(sails ? 1.15 : 0.9);
    scene.add(boat);
    return { boat, sails };
  });
  // Surfers, who paddle out, turn and ride the same waves back in.
  const surfers = [{ z: 46, c: TEAL, skin: 0x8a5637, at: 0 }, { z: 62, c: CORAL, skin: 0xd99a6c, at: 0.45 }, { z: 53, c: 0xe0ac38, skin: 0xb97a52, at: 0.75 }].map((s) => {
    const c = new Kit().add(new THREE.SphereGeometry(1, 12, 6), CREAM, { scale: [0.3, 0.06, 1.15] }).box(0.08, 0.07, 1.9, s.c, { at: [0, 0.03, 0] });
    const stand = new Kit();
    for (const f of [-1, 1]) stand.bar([0, 0.05, f * 0.34], [0, 0.62, f * 0.1], 0.08, 0.1, s.c, 7);
    stand.bar([0, 0.6, 0], [0.1, 1.12, 0.05], 0.14, 0.17, s.c, 8).add(new THREE.SphereGeometry(0.15, 10, 7), s.skin, { at: [0.13, 1.36, 0.07] }).add(new THREE.SphereGeometry(0.16, 9, 6, 0, 7, 0, 1.5), 0x2a1d1a, { at: [0.11, 1.4, 0.05] });
    stand.bar([0.08, 1.05, 0.1], [0.1, 0.95, 0.72], 0.06, 0.05, s.skin, 6).bar([0.08, 1.05, 0], [0, 1, -0.6], 0.06, 0.05, s.skin, 6);
    const board = c.mesh(), rider = stand.mesh(), g = new THREE.Group();
    g.add(board, rider);
    scene.add(g);
    return { ...s, g, rider };
  });
  let last = 0;
  return { rides: fun.rides, update(t: number) {
    beam.rotation.y = t * 0.5;
    fall.offset.y = (t * 0.55) % 1;
    fun.update(t, Math.min(0.05, t - last));
    last = t;
    boats.forEach(({ boat, sails }, i) => {
      const bob = Math.sin(t * 1.1 + i * 1.7);
      if (sails) {
        // Each sails its own slow loop, clear of the pier and the beach.
        const n = t * 0.06 * (i % 2 ? -1 : 1) + i * 2.2, [ox, oz, rx, rz] = LOOPS[i];
        boat.position.set(ox + Math.cos(n) * rx, SEA + 0.1 + bob * 0.07, oz + Math.sin(n) * rz);
        boat.rotation.y = Math.atan2(-Math.sin(n) * rx, Math.cos(n) * rz) + (i % 2 ? Math.PI : 0);
      } else { boat.position.set(i === 4 ? -60.5 : -67.6, SEA + 0.1 + bob * 0.05, i === 4 ? 7.6 : 2); boat.rotation.y = (i === 4 ? Math.PI / 2 : 0) + bob * 0.04; }
      boat.rotation.z = bob * 0.05;
    });
    surfers.forEach(({ g, rider, z, at }) => {
      const f = (t / 19 + at) % 1, riding = f > 0.5, u = riding ? (f - 0.5) * 2 : 1 - f * 2;
      g.position.set(WATERLINE - 24 + u * 19, SEA + 0.1 + Math.sin(t * 1.6 + z) * 0.08 + (riding ? 0.12 : 0), z + (riding ? u * 9 : (1 - f * 2) * 9));
      // Flat on the board going out, on their feet coming in.
      rider.rotation.x = riding ? 0 : 1.35;
      rider.position.y = riding ? 0 : 0.12;
      g.rotation.set(0, riding ? 1.13 : -2, riding ? Math.sin(t * 2.2 + z) * 0.14 : 0);
    });
  } };
}
