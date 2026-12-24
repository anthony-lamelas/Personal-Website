import * as THREE from "three";
import { letters } from "../letters";
import { box } from "../parts";
import { canvasTexture, seeded } from "../toon";
import { BLANKET, DRUMS, HEAPS, PIT, ROOMS, STREET, TAPED, TENTS } from "./plan";
import { AMBER, type Build } from "./rooms";

const RUST = 0x6a4030, STEEL = 0x5c605e, BAG = [0x1a1a1f, 0x23231f, 0x1c2422, 0x2a2426], CARD = [0x6a5238, 0x5a4630, 0x75603f];

/** Everything nobody cleans up: rubbish, tarps, drums, cables, crates and what's left of the last bit of trouble. */
export function mess(b: Build) {
  const { u: { k, lit }, bad, pools } = b, rnd = seeded(77), pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];
  // Litter: paper, cans and broken glass, thickest along the edges.
  for (let i = 0; i < 420; i++) {
    const edge = rnd(), x = STREET.x0 + 1 + rnd() * 69, z = edge < 0.35 ? 0.3 + rnd() * 1.1 : edge < 0.7 ? 7 + rnd() * 1.6 : 0.4 + rnd() * 8, turn: [number, number, number] = [0, rnd() * 6, 0];
    if (i % 4 === 0) k.add(new THREE.CylinderGeometry(0.045, 0.045, 0.15, 6), pick([0x7a2f2a, 0x8a8f8c, 0x3f6a4a, 0x8a6a2a]), { at: [x, 0.05, z], turn: [1.57, 0, rnd() * 6] });
    else k.box(0.1 + rnd() * 0.22, 0.02, 0.1 + rnd() * 0.18, pick([0x8a8470, 0x6a6452, 0x4a4438, 0x9a937c, 0x3a3630]), { at: [x, 0.03 + (i % 3) * 0.006, z], turn });
  }
  for (const r of Object.values(ROOMS)) for (let i = 0; i < 26; i++) k.box(0.1 + rnd() * 0.16, 0.02, 0.1 + rnd() * 0.12, pick([0x8a8470, 0x6a6452, 0x4a4438]), { at: [r.x0 + 0.6 + rnd() * (r.x1 - r.x0 - 1.2), 0.05, r.z0 + 0.6 + rnd() * (r.z1 - r.z0 - 1)], turn: [0, rnd() * 6, 0] });
  // Heaps of bags, with a box or two and something sticking out.
  for (const h of HEAPS) {
    for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i < 5 ? 0.4 : 0.12, s = 0.27 + rnd() * 0.1; k.add(new THREE.IcosahedronGeometry(s, 1), pick(BAG), { at: [h.x + Math.cos(a) * r, i < 5 ? s * 0.7 : 0.52, h.z + Math.sin(a) * r * 0.8], scale: [1.05, 0.85, 1] }); }
    k.box(0.5, 0.36, 0.42, pick(CARD), { at: [h.x + 0.42, 0.2, h.z + 0.28], turn: [0, rnd() * 3, 0.1] }).bar([h.x - 0.2, 0.3, h.z], [h.x - 0.5, 1.15, h.z - 0.1], 0.035, 0.03, STEEL, 5);
  }
  // Tarps slung over poles, with a mattress inside and cardboard out front.
  for (const t of TENTS) {
    const w = t.w / 2;
    for (const s of [-1, 1]) k.box(t.w, 0.05, 1.12, new THREE.Color(t.c).multiplyScalar(s > 0 ? 1 : 0.7).getHex(), { at: [t.x, 0.78, t.z + s * 0.38], turn: [s * 0.98, 0, 0] }).bar([t.x + s * w, 0, t.z], [t.x + s * w, 1.28, t.z], 0.035, 0.035, STEEL, 5);
    k.bar([t.x - w - 0.15, 1.27, t.z], [t.x + w + 0.15, 1.24, t.z], 0.03, 0.03, STEEL, 5).box(t.w * 0.8, 0.14, 0.8, 0x6a6250, { at: [t.x, 0.09, t.z] }).box(0.5, 0.42, 0.06, pick([0x7a3f2a, 0x8a7a4a, 0x3f5a5a]), { at: [t.x - w * 0.3, 0.86, t.z + 0.5], turn: [0.98 - 1.57, 0, 0] });
    k.box(0.9, 0.03, 0.6, pick(CARD), { at: [t.x + 0.2, 0.04, t.z - 1.05], turn: [0, 0.2, 0] });
  }
  for (const d of DRUMS) {
    k.add(new THREE.CylinderGeometry(0.34, 0.32, 0.9, 12, 1, true), RUST, { at: [d.x, 0.45, d.z] }).add(new THREE.CylinderGeometry(0.37, 0.37, 0.06, 12, 1, true), 0x3a2820, { at: [d.x, 0.88, d.z] }).add(new THREE.CylinderGeometry(0.35, 0.35, 0.05, 12, 1, true), 0x3a2820, { at: [d.x, 0.46, d.z] });
    lit.add(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 10), 0xff7a2a, { at: [d.x, 0.8, d.z] }); for (let i = 0; i < 4; i++) lit.box(0.07, 0.12, 0.03, 0xff8a3a, { at: [d.x - 0.18 + i * 0.12, 0.28, d.z + 0.33] });
    pools.push([d.x, d.z - 0.2, 5.2, 4.2, 0xff7a2c, 0.5]);
  }
  // Goods with the serial numbers filed off, laid out on a blanket.
  { const { x0, x1, z0, z1 } = BLANKET; k.box(x1 - x0, 0.04, z1 - z0, 0x5a2c2a, { at: [(x0 + x1) / 2, 0.04, (z0 + z1) / 2] }); for (let i = 0; i < 15; i++) { const x = x0 + 0.3 + (i % 5) * 0.5, z = z0 + 0.2 + Math.floor(i / 5) * 0.3; if (i % 4 === 1) { k.box(0.3, 0.05, 0.2, 0x23252b, { at: [x, 0.09, z] }); lit.box(0.24, 0.02, 0.14, 0x4f8f9a, { at: [x, 0.12, z] }); } else if (i % 4 === 2) k.add(new THREE.TorusGeometry(0.09, 0.025, 5, 10), 0xc9a03a, { at: [x, 0.09, z], turn: [1.57, 0, 0] }); else k.box(0.2, 0.16, 0.16, pick([0x7d8488, 0x4a4f58, 0x8a5a2c]), { at: [x, 0.13, z], turn: [0, i, 0] }); } }
  // The taped-off corner: posts, sagging tape and little numbered markers.
  {
    const { x0, x1, z0, z1 } = TAPED, posts = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    posts.forEach(([x, z], i) => {
      const [nx, nz] = posts[(i + 1) % 4], mx = (x + nx) / 2, mz = (z + nz) / 2;
      k.box(0.08, 1.02, 0.08, 0x8a8a84, { at: [x, 0.51, z] }).add(new THREE.CylinderGeometry(0.2, 0.24, 0.08, 10), 0x2a2a2c, { at: [x, 0.04, z] });
      for (const [ax, az, ay, bx, bz, by] of [[x, z, 0.95, mx, mz, 0.8], [mx, mz, 0.8, nx, nz, 0.95]]) for (let j = 0; j < 6; j++) { const at = (f: number): [number, number, number] => [ax + (bx - ax) * f, ay + (by - ay) * f, az + (bz - az) * f]; k.bar(at(j / 6), at((j + 1) / 6), 0.045, 0.045, j % 2 ? 0x1a1a1c : 0xe0b02c, 4); }
    });
    for (let i = 0; i < 4; i++) k.add(new THREE.ConeGeometry(0.1, 0.2, 4), 0xe0b02c, { at: [x0 + 0.5 + i * 0.66, 0.1, z0 + 0.4 + ((i * 7) % 4) * 0.34] });
  }
  // Boards and plates over the holes in the shopfronts, and wire along the tops.
  for (const r of Object.values(ROOMS)) for (const [a, c] of [[r.x0, r.door - r.half], [r.door + r.half, r.x1]]) {
    for (let x = a + 0.5; x < c - 0.5; x += 1.3 + rnd() * 1.8) { const turn: [number, number, number] = [0, 0, (rnd() - 0.5) * 0.4]; if (rnd() < 0.6) k.box(0.7 + rnd() * 0.5, 0.16, 0.05, pick([0x5a4632, 0x4a3a2a, 0x6a5238]), { at: [x, 0.3 + rnd() * 0.2, 0.19], turn }).box(0.6 + rnd() * 0.4, 0.15, 0.05, pick([0x5a4632, 0x4a3a2a]), { at: [x + 0.1, 0.55, 0.2], turn: [0, 0, -turn[2]] }); else k.box(0.7, 0.55, 0.05, pick([RUST, 0x4a4f4c, 0x553a2c]), { at: [x, 0.4, 0.18], turn }); }
    for (let x = a + 0.15; x < c - 0.1; x += 0.24) k.add(new THREE.TorusGeometry(0.13, 0.014, 3, 7), 0x7a7f7c, { at: [x, 1.12, 0], turn: [0.3, 1.2, 0] });
  }
  // Cables slung across from the lamp posts, with rags drying on a few.
  [[-22.6, 8.4, -24.4], [-22.6, 8.4, -13.6], [-10.6, 8.4, -14.2], [-10.6, 8.4, -6], [9.6, 8.4, 7], [9.6, 8.4, 17], [30, 8.4, 27], [30, 8.4, 37.6], [30, 8.4, 24]].forEach(([x, z, to], n) => {
    const end = -3.4, high = 4.4 + (n % 3) * 0.5; let last: [number, number, number] = [x, 3.4, z];
    for (let i = 1; i <= 7; i++) { const f = i / 7, p: [number, number, number] = [x + (to - x) * f, 3.4 + (high - 3.4) * f - Math.sin(f * Math.PI) * 0.7, z + (end - z) * f]; k.bar(last, p, 0.022, 0.022, 0x141516, 4); if (n % 3 === 1 && i > 3 && i < 7) k.box(0.42, 0.5, 0.03, pick([0x5a4a42, 0x4a4f52, 0x6a3a34, 0x55583f]), { at: [p[0], p[1] - 0.28, p[2]], turn: [0, 0.5, 0.06] }); last = p; }
  });
  // Crates, pallets and a trolley somebody wheeled a long way.
  for (const [x, z, h] of [[-26.1, 0.45, 1], [26.7, -1.8, 3], [-13.6, -2.5, 2]]) for (let i = 0; i < h; i++) k.add(box(0.8, 0.62, 0.66, 0.02), pick(CARD), { at: [x + (i % 2) * 0.1, 0.32 + i * 0.63 + (z < -1.7 && z > -2 ? 1 : 0), z], turn: [0, i * 0.25, 0] });
  // Handmade signs. The second one has given up.
  k.box(1.9, 0.5, 0.05, 0x5a4632, { at: [-29.4, 2.5, 0.1], turn: [0, 0, 0.05] }); letters(k, "NO CREDIT", -29.4, 2.5, 0.14, 0.032, 0xc9bfa2);
  k.box(1.9, 0.62, 0.08, 0x1c1a1e, { at: [28.05, 2.7, -3.12] }); letters(bad[2], "ROOMS", 28.05, 2.7, -3.06, 0.055, 0xff4a3a);
  pools.push([28, -1.6, 3, 3, 0xff3a2a, 0.3], [-12, -1.6, 3, 3, 0x9aa02a, 0.2], [(TAPED.x0 + TAPED.x1) / 2, 7, 5, 3.6, AMBER, 0.2]);
}

const COLS = 4, ROWS = 6, WORDS = ["PAY UP", "NO LAW", "RATS", "U OWE ME", "GET OUT", "SOLD", "NO COPS", "LIARS"];
/** Paint, posters, soot and stains, all on one sheet and drawn in one go. */
export function marks({ scene }: Build) {
  const rnd = seeded(19), inks = ["#c23a2c", "#9ab03a", "#d8d0b8", "#c85a9a", "#4a9aa0", "#d08a2c"];
  const map = canvasTexture(COLS * 128, ROWS * 64, (c) => {
    c.lineCap = c.lineJoin = "round";
    const cell = (n: number, draw: () => void) => { c.save(); c.beginPath(); c.rect((n % COLS) * 128 + 1, Math.floor(n / COLS) * 64 + 1, 126, 62); c.clip(); c.translate((n % COLS) * 128, Math.floor(n / COLS) * 64); draw(); c.restore(); };
    // Tags, with the paint running.
    WORDS.forEach((w, n) => cell(n, () => { c.fillStyle = inks[n % 6]; c.translate(64, 30); c.rotate((rnd() - 0.5) * 0.16); c.font = `900 italic ${w.length > 6 ? 25 : 32}px sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(w, 0, 0, 116); for (let i = 0; i < 6; i++) c.fillRect(-46 + rnd() * 92, 4, 2, 10 + rnd() * 16); }));
    // Scribbles: a crossed-out face, an arrow, a scrawl and a spiral.
    cell(8, () => { c.strokeStyle = inks[2]; c.lineWidth = 4; c.beginPath(); c.arc(64, 32, 24, 0, 7); c.stroke(); for (const x of [54, 74]) { c.beginPath(); c.moveTo(x - 5, 21); c.lineTo(x + 5, 31); c.moveTo(x + 5, 21); c.lineTo(x - 5, 31); c.stroke(); } c.beginPath(); c.moveTo(52, 44); c.lineTo(76, 42); c.stroke(); });
    cell(9, () => { c.strokeStyle = inks[0]; c.lineWidth = 6; c.beginPath(); c.moveTo(12, 34); c.lineTo(104, 30); c.moveTo(84, 14); c.lineTo(108, 30); c.lineTo(86, 48); c.stroke(); });
    cell(10, () => { c.strokeStyle = inks[1]; c.lineWidth = 4; c.beginPath(); c.moveTo(6, 40); for (let i = 0; i < 9; i++) c.quadraticCurveTo(14 + i * 13, i % 2 ? 62 : 2, 20 + i * 12, 32); c.stroke(); });
    cell(11, () => { c.strokeStyle = inks[4]; c.lineWidth = 4; c.beginPath(); for (let i = 0; i < 60; i++) c.lineTo(64 + Math.cos(i * 0.32) * i * 0.8, 32 + Math.sin(i * 0.32) * i * 0.45); c.stroke(); });
    // Rust running down, soot climbing up, and stains.
    for (const n of [12, 13]) cell(n, () => { for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(${n === 12 ? "92,52,24" : "14,16,14"},${0.2 + rnd() * 0.4})`; c.fillRect(rnd() * 124, 0, 2 + rnd() * 5, 14 + rnd() * 48); } });
    for (const n of [14, 15]) cell(n, () => { for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(${n === 14 ? "10,10,9" : "58,34,20"},${0.12 + rnd() * 0.25})`; const a = rnd() * 6.3, r = rnd() * 24; c.beginPath(); c.ellipse(64 + Math.cos(a) * r * 1.8, 32 + Math.sin(a) * r * 0.8, 4 + rnd() * 16, 3 + rnd() * 8, 0, 0, 7); c.fill(); } });
    // Torn posters, pasted over one another.
    for (const n of [16, 17]) cell(n, () => { for (let i = 0; i < 6; i++) { const x = 4 + i * 20, y = 6 + rnd() * 10; c.fillStyle = ["#8a7f62", "#6a3a30", "#3f5550", "#7a6a3a", "#5a4a5a"][(i + n) % 5]; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 22, y + 2); c.lineTo(x + 21, y + 34 + rnd() * 8); c.lineTo(x + 12, y + 32); c.lineTo(x + 2, y + 42); c.fill(); c.fillStyle = "rgba(20,18,16,.6)"; c.fillRect(x + 5, y + 7, 12, 10); c.fillRect(x + 4, y + 21, 14, 3); c.fillRect(x + 4, y + 26, 10, 2); } });
    // A chalk outline.
    cell(18, () => { c.strokeStyle = "#e8e4d6"; c.lineWidth = 3; c.setLineDash([9, 4]); c.beginPath(); c.arc(20, 30, 9, 0.6, 5.7); c.moveTo(29, 26); c.lineTo(44, 6); c.lineTo(50, 10); c.lineTo(42, 24); c.lineTo(72, 24); c.lineTo(104, 10); c.lineTo(108, 17); c.lineTo(80, 33); c.lineTo(112, 44); c.lineTo(108, 52); c.lineTo(70, 42); c.lineTo(44, 40); c.lineTo(52, 57); c.lineTo(45, 59); c.lineTo(28, 36); c.stroke(); });
  });
  map.magFilter = THREE.NearestFilter;
  const at: number[] = [], uv: number[] = [], normal: number[] = [];
  const put = (n: number, x: number, y: number, z: number, w: number, h: number, on: "z" | "x" | "up", tilt = 0) => {
    const u = (n % COLS) / COLS, v = 1 - Math.floor(n / COLS) / ROWS, C = Math.cos(tilt), S = Math.sin(tilt);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
      const p = (a * w * C - b * h * S) / 2, q = (a * w * S + b * h * C) / 2;
      at.push(...(on === "z" ? [x + p, y + q, z] : on === "x" ? [x, y + q, z - p] : [x + p, y, z - q]));
      uv.push(u + ((a + 1) / 2) / COLS, v - ((1 - b) / 2) / ROWS); normal.push(...(on === "z" ? [0, 0, 1] : on === "x" ? [1, 0, 0] : [0, 1, 0]));
    }
  };
  let n = 0;
  for (const r of Object.values(ROOMS)) {
    // Along the front, then high on the two walls inside.
    for (const [a, c] of [[r.x0, r.door - r.half], [r.door + r.half, r.x1]]) { put(13, (a + c) / 2, 0.5, 0.165, c - a, 0.9, "z"); for (let x = a + 0.9; x < c - 0.7; x += 1.9) put((n++ * 5) % 12, x, 0.5, 0.235, 1.6, 0.74, "z"); }
    for (let x = r.x0 + 1.2; x < r.x1 - 1; x += 3.1) put(12 + (n++ % 2), x, 2.7, r.z0 + 0.27, 3, 1.5, "z");
    for (let z = r.z0 + 1.4; z < r.z1 - 1; z += 2.8) { put(12 + (n % 2), r.x0 + 0.27, 2.6, z, 2.8, 1.7, "x"); put([16, 3, 17, 6, 8][n++ % 5], r.x0 + 0.29, 1.7, z, 1.9, 0.95, "x", 0.05); }
    for (let i = 0; i < 9; i++) put(14 + (i % 2), r.x0 + 1.4 + rnd() * (r.x1 - r.x0 - 2.8), 0.04, r.z0 + 1 + rnd() * (r.z1 - r.z0 - 2), 2 + rnd() * 1.6, 1 + rnd(), "up", rnd() * 6);
  }
  for (const [i, x] of [-13, 6.75, 27].entries()) { put(i, x - 0.5, 1.5, -3.235, 1.9, 0.95, "z", 0.08); put(16 + (i % 2), x - 0.4, 2.55, -3.235, 2, 1, "z"); put(13, x, 1.7, -3.24, 3.2, 3.2, "z"); }
  put(17, -29.4, 1.6, 0.06, 1.1, 0.8, "z"); put(9, -29.4, 0.6, 0.06, 1, 0.6, "z"); put(7, -25.2, 1.6, 0.06, 1.1, 0.7, "z"); put(16, -25.2, 2.5, 0.06, 1, 0.8, "z");
  for (let i = 0; i < 46; i++) put(14 + (i % 2), STREET.x0 + 1 + rnd() * 69, 0.022, 0.6 + rnd() * 8, 1.6 + rnd() * 2.4, 0.9 + rnd() * 1.5, "up", rnd() * 6);
  for (const [i, x] of [-16, -3.4, 10.4, 22].entries()) put([1, 4, 7, 11][i], x, 0.026, 3.4 + (i % 2) * 1.7, 2.8, 1.4, "up", (i - 1.5) * 0.2);
  put(18, (TAPED.x0 + TAPED.x1) / 2, 0.03, (TAPED.z0 + TAPED.z1) / 2 + 0.1, 2.2, 1.1, "up", 0.15); put(5, PIT.x + 2, 0.03, 8.2, 2.2, 1.1, "up", 0.1);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  const m = new THREE.Mesh(g, new THREE.MeshToonMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
  m.frustumCulled = false; m.receiveShadow = true;
  scene.add(m);
}

/** Flames in the drums, each a few tongues that never sit still. */
export function fires(scene: THREE.Scene, material: THREE.Material) {
  const N = 6, mesh = new THREE.InstancedMesh(new THREE.ConeGeometry(0.15, 0.7, 5).translate(0, 0.35, 0), material, DRUMS.length * N), o = new THREE.Object3D();
  DRUMS.forEach((_, d) => { for (let i = 0; i < N; i++) mesh.setColorAt(d * N + i, new THREE.Color([0xff5a1c, 0xff8a2a, 0xffc84a][i % 3])); });
  mesh.frustumCulled = false; scene.add(mesh);
  return (t: number) => {
    DRUMS.forEach((d, n) => { for (let i = 0; i < N; i++) { const a = i * 1.05 + n, r = i % 3 === 2 ? 0.03 : 0.15, k = Math.floor(t * 9 + i * 1.7); o.position.set(d.x + Math.cos(a) * r, 0.8, d.z + Math.sin(a) * r); o.rotation.set(Math.sin(k * 2.1) * 0.16, a, Math.sin(k * 1.3 + i) * 0.16); o.scale.set(1, 0.7 + Math.abs(Math.sin(k * 1.9 + i * 2)) * 0.8, 1); o.updateMatrix(); mesh.setMatrixAt(n * N + i, o.matrix); } });
    mesh.instanceMatrix.needsUpdate = true;
  };
}
