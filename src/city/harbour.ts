import * as THREE from "three";
import { dress } from "./dress";
import { slab } from "./blocks";
import { BEACH_NET, HARBOUR, HUTS, LIDO, LIFEGUARDS, PARASOLS, QUAYS, SAND } from "./layout";
import { letters } from "./letters";
import { ALWAYS } from "./lighting";
import { AMBER, CORAL, COPPER, CYAN, DARK, PALE, STONE, TEAL, TRIM, box, deck, loft, openings, paving, pieces } from "./parts";
import { overhang, pier } from "./pier";
import { Kit, canvasTexture, glow, painted, seeded } from "./toon";

type Lamps = { value: number };
type Time = { value: number };
const CREAM = 0xf0e2c8, SLATE = 0x7d8494, GLASS = 0x57c9d0;
/** Height of the water in the pool, and where it meets the sand. */
const WATER = -0.3, WATERLINE = LIDO.x1 + WATER / LIDO.slope;

/** Pool water: ripples of light over turquoise, lapping at the sand, and lit from below after dark. */
function pool(lamps: Lamps, time: Time) {
  const m = painted({ color: 0xffffff }), base = m.onBeforeCompile.bind(m), x0 = LIDO.x0 + 0.35, x1 = WATERLINE + 0.6, z0 = LIDO.z0 + 0.3, z1 = LIDO.z1 - 0.3;
  m.onBeforeCompile = (s, gl) => {
    base(s, gl);
    s.uniforms.time = time; s.uniforms.lamps = lamps;
    s.fragmentShader = "uniform float time, lamps;\n" + s.fragmentShader.replace("#include <opaque_fragment>", `
      float off = ${WATERLINE.toFixed(2)} - vAt.x, lap = off + sin(time * .8 + vAt.z * .5) * .22 + (n3(vec3(vAt.xz * 1.6, time * .4)) - .5) * .5;
      if (lap < -.25) discard;
      vec3 tint = mix(vec3(.36, .82, .78), vec3(.07, .5, .58), smoothstep(0., 5., off));
      // Two drifting patterns whose ridges cross to make the net of light on the bottom.
      float a = abs(n3(vec3(vAt.xz * 1.15 + time * .22, time * .25)) - .5), b = abs(n3(vec3(vAt.zx * 1.35 - time * .18, time * .3 + 7.)) - .5), net = step(min(a, b), .035);
      outgoingLight = outgoingLight * tint * (1. + net * .5) + tint * lamps * (.3 + net * .25);
      outgoingLight = mix(outgoingLight, vec3(.95, .92, .86), step(lap, .12) * .8);
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "pool";
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), m);
  mesh.position.set((x0 + x1) / 2, WATER, (z0 + z1) / 2);
  mesh.receiveShadow = true;
  return mesh;
}

/** A rooftop beach with lifeguard towers, tall palms and a pool off the edge, and the pier, all high over the city. */
export function harbour(scene: THREE.Scene, lamps: Lamps, time: Time) {
  const k = new Kit(), lit = new Kit(), rnd = seeded(161), [q, dock, fair] = QUAYS, b = HARBOUR, long = LIDO.z1 - LIDO.z0, mid = (LIDO.z0 + LIDO.z1) / 2;
  deck(scene, k, lit, q, [...openings(q), { side: "x0", at: (dock.z0 + dock.z1) / 2, half: (dock.z1 - dock.z0) / 2 }, { side: "x0", at: (fair.z0 + fair.z1) / 2, half: (fair.z1 - fair.z0) / 2 }, { side: "x0", at: mid, half: long / 2 }], paving(q.x1 - q.x0, q.z1 - q.z0, 81, (c, s) => {
    const X = (x: number) => (x - q.x0) * s, Z = (z: number) => (z - q.z0) * s;
    // Sand with a ragged edge, dimpled by feet.
    c.fillStyle = "#e6c48e";
    c.beginPath(); c.moveTo(0, Z(SAND.z0));
    for (let z = SAND.z0; z <= q.z1; z += 0.8) c.lineTo(X(-34.9 + Math.sin(z * 0.7) * 0.35 + rnd() * 0.25), Z(z));
    c.lineTo(0, Z(q.z1)); c.fill();
    for (let i = 0; i < 2600; i++) { c.fillStyle = i % 2 ? "#d8b27a" : "#f2d6a4"; c.fillRect(rnd() * 10.6 * s, Z(SAND.z0 + 0.4 + rnd() * (q.z1 - SAND.z0 - 0.6)), 0.13 * s, 0.09 * s); }
    // Boardwalk across the sand to the pier.
    for (let x = q.x0; x < -34; x += 0.4) { c.fillStyle = ["#857d8c", "#7d7585", "#8b8391"][Math.round(x * 5) % 3 === 0 ? 0 : Math.abs(Math.round(x * 2.5)) % 3]; c.fillRect(X(x), Z(27.6), 0.37 * s, 9.6 * s); }
    // Cycle path along the front.
    c.fillStyle = "#8f8087"; c.fillRect(X(-33.1), 0, 2 * s, (q.z1 - q.z0) * s);
    c.fillStyle = "#f0c860"; for (let z = q.z0; z < q.z1; z += 2.2) c.fillRect(X(-32.17), Z(z), 0.13 * s, 1.2 * s);
    c.fillStyle = "#f0e2c8"; c.fillRect(X(-33.1), 0, 0.1 * s, (q.z1 - q.z0) * s); c.fillRect(X(-31.2), 0, 0.1 * s, (q.z1 - q.z0) * s);
  }, 36), rnd);

  // The last plank of the pier covers the join, so no light shows between the two floors.
  k.box(0.2, 0.04, fair.z1 - fair.z0, 0x625b6d, { at: [q.x0, 0, (fair.z0 + fair.z1) / 2] });

  // The pool: sand running down into the water, a stone rim, and glass sides you can see from the city below.
  {
    const wide = LIDO.x1 - LIDO.x0, x = (LIDO.x0 + LIDO.x1) / 2, slope = LIDO.depth / LIDO.slope;
    const sand = new THREE.Mesh(new THREE.PlaneGeometry(slope, long), painted({ map: canvasTexture(slope * 24, long * 24, (c) => {
      const W = slope * 24, H = long * 24, g = c.createLinearGradient(W, 0, 0, 0);
      g.addColorStop(0, "#e6c48e"); g.addColorStop(0.3, "#dcb882"); g.addColorStop(0.6, "#b08c62");
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 700; i++) { c.fillStyle = i % 2 ? "rgba(120,90,60,.35)" : "rgba(255,230,180,.4)"; c.fillRect(rnd() * W, rnd() * H, 4, 2); }
    }) }));
    sand.geometry.rotateX(-Math.PI / 2).translate(-slope / 2, 0, 0).rotateZ(Math.atan(LIDO.slope));
    sand.position.set(LIDO.x1, 0, mid);
    sand.receiveShadow = true;
    scene.add(sand, pool(lamps, time));
    // A strip of the same sand over the edge of the deck, so the beach runs down without a seam.
    k.box(1.5, 0.05, long, 0xe6c48e, { at: [LIDO.x1 + 0.35, 0, mid] });
    for (const s of [-1, 1]) {
      const z = mid + s * (long / 2);
      k.box(wide, 0.5, 0.6, PALE, { at: [x, 0.02, z] }); lit.box(wide - 0.5, 1.05, 0.1, GLASS, { at: [x - 0.1, -0.78, z + s * 0.2] });
      for (let a = LIDO.x0 + 0.2; a < LIDO.x1; a += 1.9) k.box(0.16, 1.1, 0.2, DARK, { at: [a, -0.78, z + s * 0.24] });
    }
    // The far side has no rim: the water slips over a glass lip and falls into a trough.
    lit.box(0.12, 1.15, long, GLASS, { at: [LIDO.x0 + 0.3, WATER - 0.55, mid] }).box(0.14, 0.05, long, 0xd9fbf6, { at: [LIDO.x0 + 0.3, WATER + 0.05, mid] });
    for (let a = LIDO.z0; a <= LIDO.z1 + 0.1; a += long / 12) k.box(0.2, 1.1, 0.16, DARK, { at: [LIDO.x0 + 0.24, WATER - 0.6, a] });
    k.box(wide + 1, 0.6, long + 1, TRIM, { at: [x - 0.3, -1.6, mid] }).box(0.3, 0.6, long + 1, PALE, { at: [LIDO.x0 - 0.7, -1.2, mid] }).box(wide - 1, 0.8, long - 1, DARK, { at: [x + 0.4, -2.3, mid] });
    lit.box(0.06, 0.12, long + 1, CYAN, { at: [LIDO.x0 - 0.87, -1.6, mid] }).box(wide + 0.8, 0.12, 0.06, CYAN, { at: [x - 0.3, -1.6, LIDO.z1 + 0.52] });
    // Great brackets leaning out from the block underneath.
    for (let a = LIDO.z0 + 2.5; a < LIDO.z1; a += 6.4) k.bar([LIDO.x1 + 3.2, -12, a], [LIDO.x0 + 1.2, -2.6, a], 0.75, 0.4, 0x75606a, 8);
  }
  const fall = canvasTexture(64, 64, (c) => { c.fillStyle = "#3fa9ab"; c.fillRect(0, 0, 64, 64); for (let i = 0; i < 46; i++) { c.fillStyle = ["#7fd4d2", "#d9f4ee", "#2f8f94"][i % 3]; c.fillRect(Math.floor(rnd() * 64), Math.floor(rnd() * 64), 2, 8 + rnd() * 22); } });
  fall.wrapS = fall.wrapT = THREE.RepeatWrapping;
  fall.repeat.set(12, 0.4);
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(long, 1).rotateY(-Math.PI / 2), glow(ALWAYS, 0xd8d0d8, { map: fall }));
  spill.position.set(LIDO.x0 + 0.1, WATER - 0.5, mid);
  scene.add(spill);

  // The skiff dock, with railings along the drop.
  overhang(scene, k, lit, dock, [[-61, 2]]);
  const rail = (ax: number, az: number, bx: number, bz: number) => {
    const l = Math.hypot(bx - ax, bz - az), c = Math.max(1, Math.round(l / 2.4));
    for (let i = 0; i <= c; i++) { const x = ax + ((bx - ax) * i) / c, z = az + ((bz - az) * i) / c; k.box(0.13, 1.02, 0.13, CREAM, { at: [x, 0.5, z] }); }
    for (const [y, r] of [[0.98, 0.055], [0.66, 0.03], [0.36, 0.03]]) k.bar([ax, y, az], [bx, y, bz], r, r, CREAM, 5);
  };
  rail(dock.x0 + 0.1, dock.z1 - 0.1, dock.x1, dock.z1 - 0.1); rail(dock.x0 + 0.1, dock.z0 + 0.1, dock.x0 + 0.1, dock.z1 - 0.1);

  // Lifeguard pods by the pool.
  LIFEGUARDS.forEach(({ x, z }, i) => {
    k.add(new THREE.CylinderGeometry(0.4, 0.8, 1.3, 14), SLATE, { at: [x, 0.65, z] }).add(new THREE.CylinderGeometry(1.6, 1.35, 0.2, 22), CREAM, { at: [x, 1.4, z] }).add(new THREE.CylinderGeometry(1.05, 1.05, 1.3, 18), i % 2 ? 0xe0ac38 : CORAL, { at: [x, 2.1, z] }).add(new THREE.CylinderGeometry(1.08, 1.08, 0.6, 18), 0x26384a, { at: [x, 2.3, z] }).add(new THREE.CylinderGeometry(1.1, 1.65, 0.22, 22), CREAM, { at: [x, 2.86, z] });
    lit.add(new THREE.CylinderGeometry(1.62, 1.62, 0.06, 22, 1, true), CYAN, { at: [x, 1.38, z] }).add(new THREE.CylinderGeometry(1.67, 1.67, 0.05, 22, 1, true), AMBER, { at: [x, 2.77, z] });
    letters(lit, String(i + 1), x + 1.12, 2.3, z, 0.08, 0xfff3d2, true);
    k.box(0.9, 0.08, 2.4, SLATE, { at: [x, 0.7, z + 2.6], turn: [0.53, 0, 0] });
  });
  // Volleyball net.
  const net = BEACH_NET;
  for (const z of [net.z0, net.z1]) k.bar([net.x, 0, z], [net.x, 2.5, z], 0.14, 0.07, SLATE, 7);
  for (let i = 0; i < 4; i++) lit.box(0.04, i % 3 ? 0.03 : 0.07, net.z1 - net.z0, AMBER, { at: [net.x, 1.5 + i * 0.3, (net.z0 + net.z1) / 2] });
  k.add(new THREE.SphereGeometry(0.2, 10, 7), CREAM, { at: [net.x + 1.6, 0.2, net.z1 - 1] });
  PARASOLS.forEach(({ x, z }, i) => {
    k.bar([x, 0, z], [x + 0.2, 2.3, z], 0.07, 0.05, SLATE, 6).add(new THREE.CylinderGeometry(1.4, 1.5, 0.1, 18), [CORAL, CREAM, TEAL][i % 3], { at: [x + 0.2, 2.35, z], turn: [0, 0, -0.1] });
    k.add(box(0.75, 0.14, 1.8, 0.06), CREAM, { at: [x - 0.55, 0.34, z + 0.3], turn: [-0.08, 0, 0] }).box(0.3, 0.24, 1, SLATE, { at: [x - 0.55, 0.13, z + 0.3] });
  });
  // Round kiosks on the front.
  HUTS.map((h, i) => ({ ...h, name: i ? "ICES" : "SWIM" })).forEach(({ x, z, s, c, name }) => {
    const h = s / 2;
    slab(k, [x - h, x + h, z - h, z + h], 0, 2.4, h * 0.55, c); slab(k, [x - h - 0.12, x + h + 0.12, z - h - 0.12, z + h + 0.12], 0.82, 0.94, h * 0.6, CREAM);
    slab(k, [x - h - 0.55, x + h + 0.55, z - h - 0.4, z + h + 0.7], 2.4, 2.64, h * 0.9, CREAM); slab(lit, [x - h - 0.58, x + h + 0.58, z - h - 0.43, z + h + 0.73], 2.46, 2.54, h * 0.9, AMBER);
    lit.box(h * 0.95, 0.95, 0.05, 0xffd48a, { at: [x, 1.5, z + h + 0.02] }).box(0.05, 0.95, h * 0.95, 0xffd48a, { at: [x + h + 0.02, 1.5, z] });
    k.add(box(name.length * 0.62 + 0.3, 0.85, 0.16, 0.06), DARK, { at: [x, 3.1, z + h * 0.6] }); letters(lit, name, x, 3.1, z + h * 0.6 + 0.1, 0.09, 0xfff0c8);
  });
  const fun = pier(scene, k, lit, lamps, rnd);
  dress(k, lit, b, rnd);
  scene.add(pieces(k, lit, lamps));

  // Hover skiffs tied up at the dock.
  const skiffs = [{ x: -60.5, z: 7.6, turn: Math.PI / 2, tint: 0xe0ac38 }, { x: -67.6, z: 2, turn: 0, tint: CORAL }].map(({ x, z, turn, tint }) => {
    const c = new Kit(), g = new Kit();
    c.add(loft([{ z: -1.9, w: 0.55, h: 0.42, y: 0.3 }, { z: -0.6, w: 0.85, h: 0.55, y: 0.24 }, { z: 0.8, w: 0.75, h: 0.52, y: 0.27 }, { z: 2.1, w: 0.06, h: 0.12, y: 0.62 }], 12), CREAM, {}).box(1.1, 0.08, 2.8, SLATE, { at: [0, 0.55, -0.4] }).box(1.5, 0.1, 0.3, tint, { at: [0, 0.68, -0.9] }).add(box(0.8, 0.4, 0.7, 0.12), 0x26384a, { at: [0, 0.85, 0.3] });
    for (const s of [-1, 1]) { c.bar([s * 0.95, 0.35, -1.9], [s * 0.95, 0.35, -0.5], 0.2, 0.26, tint, 8); g.add(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 8).rotateX(Math.PI / 2), CYAN, { at: [s * 0.95, 0.35, -1.94] }); }
    g.box(1.3, 0.06, 2.6, CYAN, { at: [0, -0.02, -0.5] });
    const skiff = pieces(c, g, lamps);
    skiff.position.set(x, 0, z); skiff.rotation.y = turn;
    scene.add(skiff);
    return skiff;
  });
  // Swimmers drifting about in rubber rings.
  const floaters = [{ x: -50.6, z: 45, c: CORAL, skin: 0x8a5637 }, { x: -51.4, z: 55.5, c: 0xe0ac38, skin: 0xd99a6c }, { x: -50.4, z: 64.4, c: TEAL, skin: 0xb97a52 }].map((f) => {
    const c = new Kit().add(new THREE.TorusGeometry(0.62, 0.2, 7, 18).rotateX(Math.PI / 2), f.c, {});
    for (let i = 0; i < 4; i++) c.add(new THREE.TorusGeometry(0.62, 0.21, 7, 3, 0.4).rotateX(Math.PI / 2), CREAM, { turn: [0, (i * Math.PI) / 2, 0] });
    c.add(new THREE.SphereGeometry(0.3, 10, 7), f.skin, { at: [0, 0.12, -0.18], scale: [0.95, 0.75, 1.1] }).add(new THREE.SphereGeometry(0.16, 10, 7), f.skin, { at: [0, 0.38, -0.6] }).add(new THREE.SphereGeometry(0.17, 9, 6, 0, 7, 0, 1.6), 0x2a1d1a, { at: [0, 0.4, -0.64], turn: [-0.7, 0, 0] });
    for (const s of [-1, 1]) c.bar([s * 0.12, 0.2, 0.05], [s * 0.16, 0.26, 0.85], 0.09, 0.06, f.skin, 6).bar([s * 0.26, 0.24, -0.3], [s * 0.72, 0.16, -0.05], 0.06, 0.05, f.skin, 6);
    const g = c.mesh();
    scene.add(g);
    return { ...f, g };
  });
  let last = 0;
  return { rides: fun.rides, update(t: number) {
    fall.offset.y = (t * 0.55) % 1;
    fun.update(t, Math.min(0.05, t - last));
    last = t;
    skiffs.forEach((s, i) => { const bob = Math.sin(t * 1.1 + i * 1.7); s.position.y = -0.2 + bob * 0.07; s.rotation.z = bob * 0.03; });
    floaters.forEach(({ g, x, z }, i) => {
      g.position.set(x + Math.sin(t * 0.13 + i * 2) * 1.5, WATER + 0.08 + Math.sin(t * 1.3 + i) * 0.03, z + Math.cos(t * 0.1 + i) * 2);
      g.rotation.y = t * 0.12 + i * 2.1;
    });
  } };
}
