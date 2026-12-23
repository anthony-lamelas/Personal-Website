import * as THREE from "three";
import { BOARD, FOUNTAIN, MARKET, MARKET_LAMPS, MARKET_PLANTERS, STALLS, WAY } from "./layout";
import { AMBER, CORAL, COPPER, CYAN, DARK, PALE, STONE, TEAL, TILES, TRIM, box, floor, joint, lamp, paving, planter, platform, water } from "./parts";
import { icons } from "./icons";
import { Kit, canvasTexture, glow, seeded } from "./toon";

const CREAM = 0xf0e2c8, WOOD = 0x8a5a3a;

function plazaFloor() {
  const rnd = seeded(12), S = 2048, C = S / 2, k = C / MARKET.r;
  return canvasTexture(S, S, (c) => {
    c.fillStyle = TILES[0];
    c.fillRect(0, 0, S, S);
    const rings = [0, 3.6, 6.2, 8.8, 11.8, 15], cuts = [8, 14, 20, 26, 34];
    const patch = ["#a98d86", "#c9b09c", "#a3897f"];
    cuts.forEach((n, i) => {
      for (let j = 0; j < n; j++) {
        const a = ((j + (i % 2) / 2) / n) * Math.PI * 2, b = a + (Math.PI * 2) / n;
        c.fillStyle = rnd() > 0.84 ? patch[Math.floor(rnd() * 3)] : TILES[Math.floor(rnd() * 5)];
        c.beginPath(); c.arc(C, C, rings[i + 1] * k, a, b); c.arc(C, C, rings[i] * k, b, a, true); c.fill();
        joint(c, () => { c.moveTo(C + Math.cos(a) * rings[i] * k, C + Math.sin(a) * rings[i] * k); c.lineTo(C + Math.cos(a) * rings[i + 1] * k, C + Math.sin(a) * rings[i + 1] * k); }, 4);
      }
      if (i) joint(c, () => c.arc(C, C, rings[i] * k, 0, 7), 5);
    });
    const arc = (r: number, w: number, color: string, a = 0, b = 7) => { c.strokeStyle = color; c.lineWidth = w * k; c.beginPath(); c.arc(C, C, r * k, a, b); c.stroke(); };
    for (let i = 0; i < 16; i++) arc(4.5, 0.32, i % 2 ? "#4b8f8a" : "#cf6d48", (i / 16) * 6.283 + 0.03, ((i + 1) / 16) * 6.283 - 0.03);
    // Cyan inlays pointing at the fountain.
    for (let i = 0; i < 8; i++) {
      c.save(); c.translate(C, C); c.rotate((i / 8) * 6.283 + 0.39);
      c.fillStyle = "#6fd3d8"; c.fillRect(5 * k, -0.09 * k, 0.95 * k, 0.18 * k);
      c.restore();
    }
  });
}

/** One stall, built facing +z at the origin. */
function stall(color: number, seed: number, lamps: { value: number }) {
  const k = new Kit(), lit = new Kit(), rnd = seeded(seed), dark = new THREE.Color(color).multiplyScalar(0.62).getHex();
  for (const x of [-1.7, 1.7]) for (const z of [-1.05, 1.05]) k.box(0.13, 2.45, 0.13, WOOD, { at: [x, 1.22, z] });
  // Counter: panelled front and one side shelf.
  k.box(3.3, 0.85, 0.12, dark, { at: [0, 0.45, 1.12] }).box(0.12, 0.85, 2, dark, { at: [1.6, 0.45, 0.1] }).box(0.12, 0.85, 2, dark, { at: [-1.6, 0.45, 0.1] });
  for (let i = 0; i < 5; i++) k.box(0.5, 0.55, 0.05, color, { at: [-1.24 + i * 0.62, 0.46, 1.19] });
  k.add(box(3.6, 0.1, 0.75, 0.03), 0xb98a5a, { at: [0, 0.92, 0.92] }).box(0.55, 0.09, 1.4, 0xb98a5a, { at: [1.42, 0.92, -0.1] });
  // Goods.
  const goods = [color, CREAM, COPPER, TEAL, 0xd9a84a, CORAL];
  for (let i = 0; i < 9; i++) {
    const x = -1.45 + i * 0.36, s = 0.16 + rnd() * 0.14;
    if (i === 4 || i === 5) k.box(0.3, 0.03, 0.22, goods[i], { at: [x, 0.985, 1], turn: [0, rnd() - 0.5, 0] });
    else k.add(box(s * 1.2, s, s, 0.02), goods[Math.floor(rnd() * 6)], { at: [x, 0.97 + s / 2, 0.85 + rnd() * 0.25], turn: [0, rnd() * 0.6, 0] });
  }
  k.add(box(0.7, 0.6, 0.6, 0.04), 0xa9764a, { at: [-1.15, 0.3, -0.7] }).add(box(0.5, 0.45, 0.45, 0.04), CREAM, { at: [-1.1, 0.82, -0.7] }).add(box(0.6, 0.7, 0.5, 0.04), TEAL, { at: [1.1, 0.35, -0.75] });
  // Striped roof: two slopes meeting at a ridge, with a hanging edge.
  const n = 9, W = 4.1, w = W / n, drop = 0.85, run = 1.55, tilt = Math.atan2(drop, run), len = Math.hypot(drop, run);
  for (let i = 0; i < n; i++) {
    const x = -W / 2 + w * (i + 0.5), c = i % 2 ? CREAM : color;
    for (const s of [-1, 1]) {
      k.box(w + 0.005, 0.07, len + 0.04, c, { at: [x, 3.2 - drop / 2, (s * run) / 2], turn: [s * tilt, 0, 0] });
      k.box(w + 0.005, 0.26, 0.05, c, { at: [x, 2.24, s * (run + 0.01)] }).add(new THREE.CylinderGeometry(w / 2, w / 2, 0.05, 10), c, { at: [x, 2.12, s * (run + 0.01)], turn: [Math.PI / 2, 0, 0] });
    }
  }
  const gable = new THREE.Shape([new THREE.Vector2(-run, 0), new THREE.Vector2(run, 0), new THREE.Vector2(0, drop)]);
  for (const s of [-1, 1]) k.add(new THREE.ExtrudeGeometry(gable, { depth: 0.04, bevelEnabled: false }), dark, { at: [s * (W / 2 - 0.06), 2.33, 0], turn: [0, Math.PI / 2, 0] });
  k.bar([-W / 2 - 0.08, 3.23, 0], [W / 2 + 0.08, 3.23, 0], 0.06, 0.06, WOOD, 6);
  // Lanterns under the front edge.
  for (const x of [-1.35, 1.35]) lit.box(0.16, 0.22, 0.16, 0xffb75c, { at: [x, 1.98, 1.28] });
  lit.box(2.6, 0.05, 0.04, AMBER, { at: [0, 0.83, 1.31] });
  const g = new THREE.Group();
  g.add(k.mesh(), new THREE.Mesh(lit.geometry(), glow(lamps, 0xffffff, { vertexColors: true })));
  return g;
}

function board(k: Kit, lit: Kit) {
  const { x, z } = BOARD;
  for (const s of [-1, 1]) k.box(0.2, 2.9, 0.2, DARK, { at: [x + s * 1.6, 1.45, z] }).box(0.45, 0.2, 0.6, TRIM, { at: [x + s * 1.6, 0.1, z] });
  k.add(box(3.2, 1.95, 0.16, 0.04), 0x2c3440, { at: [x, 1.65, z] });
  k.add(box(3.8, 0.14, 0.75, 0.04), COPPER, { at: [x, 2.96, z + 0.1], turn: [0.18, 0, 0] });
  // Nineteen cards, one for every project.
  const tint = [CYAN, 0xffb45c, 0xff8a68, 0x86dfae];
  for (let i = 0; i < 19; i++) {
    const col = i % 5, row = Math.floor(i / 5);
    lit.box(0.48, 0.33, 0.03, tint[(i * 3 + row) % 4], { at: [x - 1.16 + col * 0.58, 2.34 - row * 0.45, z + 0.1] });
    k.box(0.32, 0.04, 0.02, 0x2c3440, { at: [x - 1.19 + col * 0.58, 2.38 - row * 0.45, z + 0.125] }).box(0.22, 0.03, 0.02, 0x2c3440, { at: [x - 1.24 + col * 0.58, 2.29 - row * 0.45, z + 0.125] });
  }
}

function fountain(scene: THREE.Scene, k: Kit, lit: Kit, lamps: { value: number }) {
  const { x, z, r } = FOUNTAIN, n = 32;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, w = ((Math.PI * 2) / n) * (r + 0.4) + 0.02;
    k.box(0.5, 0.55, w, i % 4 ? STONE : PALE, { at: [x + Math.cos(a) * (r + 0.15), 0.27, z + Math.sin(a) * (r + 0.15)], turn: [0, -a, 0] });
    lit.box(0.03, 0.07, w * 0.9, CYAN, { at: [x + Math.cos(a) * (r + 0.41), 0.22, z + Math.sin(a) * (r + 0.41)], turn: [0, -a, 0] });
  }
  k.add(new THREE.CylinderGeometry(1.25, 1.4, 0.5, 24), TRIM, { at: [x, 0.25, z] });
  lit.add(new THREE.TorusGeometry(1.2, 0.05, 6, 32), CYAN, { at: [x, 0.52, z], turn: [Math.PI / 2, 0, 0] });
  // Hologram: two ribbons winding round a column of light.
  const holo = new THREE.Group(), H = 3.9;
  const strands = new Kit();
  for (const start of [0, Math.PI]) for (let i = 0; i < 72; i++) {
    const t = i / 72, a = start + t * Math.PI * 3.2, rad = 1.05 - t * 0.25;
    strands.box(0.05, 0.24, 0.17, 0x7fe9f2, { at: [Math.cos(a) * rad, 0.75 + t * H, Math.sin(a) * rad], turn: [0, -a, 0] });
  }
  for (let i = 0; i < 16; i++) {
    const t = (i + 0.5) / 16, a = t * Math.PI * 3.2;
    strands.box((1.05 - t * 0.25) * 1.9, 0.045, 0.045, 0xffc27a, { at: [0, 0.8 + t * H, 0], turn: [0, -a, 0] });
  }
  holo.add(new THREE.Mesh(strands.geometry(), glow(lamps, 0xffffff, { vertexColors: true })));
  const fade = canvasTexture(4, 64, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(255,255,255,.5)");
    c.fillStyle = g; c.fillRect(0, 0, 4, 64);
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.15, H + 0.6, 24, 1, true), glow(lamps, 0x59d6e6, { map: fade, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  beam.position.y = 0.55 + (H + 0.6) / 2;
  holo.add(beam);
  holo.position.set(x, 0, z);
  scene.add(holo);
  return holo;
}

/** The Projects district: six stalls, a board of everything, and the hologram fountain. */
export function market(scene: THREE.Scene, lamps: { value: number }, time: { value: number }) {
  const k = new Kit(), lit = new Kit(), rnd = seeded(77);
  const base = new Kit(), baseLit = new Kit(), body = new THREE.Group();
  platform(base, baseLit, MARKET.r, WAY.half);
  body.add(base.mesh(), new THREE.Mesh(baseLit.geometry(), glow(lamps, 0xffffff, { vertexColors: true })));
  body.position.set(MARKET.x, 0, MARKET.z);
  body.rotation.y = Math.PI / 2;
  scene.add(body, floor(new THREE.CircleGeometry(MARKET.r, 96), plazaFloor(), MARKET.x, 0, MARKET.z));

  // Bridge from the court.
  const len = WAY.end - WAY.start, mid = (WAY.start + WAY.end) / 2, W = WAY.half * 2;
  scene.add(floor(new THREE.PlaneGeometry(len, W), paving(len, W, 21, (c, s) => {
    c.fillStyle = "#cf6d48"; c.fillRect(0, (WAY.half - 0.34) * s, len * s, 0.34 * s);
    c.fillStyle = "#4b8f8a"; c.fillRect(0, WAY.half * s, len * s, 0.34 * s);
  }), mid, 0.012, WAY.z));
  const l = MARKET.x - MARKET.r - WAY.start, c = WAY.start + l / 2;
  k.box(l, 0.5, W + 1, PALE, { at: [c, -0.28, WAY.z] }).box(l, 1.6, W + 0.5, DARK, { at: [c, -1.3, WAY.z] }).box(l, 0.4, W + 1, TRIM, { at: [c, -2.2, WAY.z] });
  for (let i = 0; i < 4; i++) lit.box(1.3, 0.9, 0.1, 0xf09a3e, { at: [WAY.start + 1.3 + i * 2.1, -1.3, WAY.z + W / 2 + 0.24] });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const x = WAY.start + 1.75 + i * 2.95, z = WAY.z + s * (WAY.half + 0.12);
    k.add(box(2.9, 0.7, 0.55, 0.05), i % 2 ? STONE : 0xb9a394, { at: [x, 0.33, z] }).add(box(2.92, 0.14, 0.72, 0.04), PALE, { at: [x, 0.72, z] });
    if (i === 1) k.box(1.7, 0.26, 0.58, TEAL, { at: [x, 0.36, z] });
    else lit.box(1.9, 0.07, 0.03, AMBER, { at: [x, 0.2, z - s * 0.29] });
  }

  STALLS.forEach((s, i) => {
    const m = stall(s.color, 40 + i, lamps);
    m.position.set(s.x, 0, s.z);
    if (s.side === "x") m.rotation.y = Math.PI / 2;
    scene.add(m);
  });
  board(k, lit);
  const holo = fountain(scene, k, lit, lamps);
  scene.add(water(time, FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r));
  for (const p of MARKET_LAMPS) lamp(k, lit, p.x, p.z, CYAN);
  for (const p of MARKET_PLANTERS) planter(k, lit, p.x, p.z, p.s, rnd);
  const bob = icons(scene, lamps);

  scene.add(k.mesh(), new THREE.Mesh(lit.geometry(), glow(lamps, 0xffffff, { vertexColors: true })));
  return {
    update(dt: number) {
      holo.rotation.y += dt * 0.5;
      bob(time.value);
    },
  };
}
