import * as THREE from "three";
import { MAST, SIGNAL } from "./layout";
import { AMBER, COPPER, CYAN, DARK, PALE, STONE, TILES, TRIM, box, floor, joint, pieces, platform } from "./parts";
import { Kit, canvasTexture, glow, seeded } from "./toon";

function plaza() {
  const rnd = seeded(71), S = 1024, C = S / 2, k = C / SIGNAL.r;
  return canvasTexture(S, S, (c) => {
    c.fillStyle = TILES[0]; c.fillRect(0, 0, S, S);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 8 + i * 6; j++) {
      const n = 8 + i * 6, a = (j / n) * 6.283, b = a + 6.283 / n, r0 = i * 2.25 * k, r1 = r0 + 2.25 * k;
      c.fillStyle = TILES[Math.floor(rnd() * 5)]; c.beginPath(); c.arc(C, C, r1, a, b); c.arc(C, C, r0, b, a, true); c.fill();
      joint(c, () => { c.moveTo(C + Math.cos(a) * r0, C + Math.sin(a) * r0); c.lineTo(C + Math.cos(a) * r1, C + Math.sin(a) * r1); }, 3);
    }
    // Signal waves spreading out from the foot of the mast.
    const x = C + (MAST.x - SIGNAL.x) * k, y = C + (MAST.z - SIGNAL.z) * k;
    [3.4, 4.7, 6, 7.3].forEach((r, i) => { c.strokeStyle = i % 2 ? "#cf6d48" : "#4b8f8a"; c.lineWidth = 0.3 * k; c.beginPath(); c.arc(x, y, r * k, -0.2, 1.75); c.stroke(); });
  });
}

/** The Contact district: a slim broadcast tower with rings of light leaving its tip. */
export function signal(scene: THREE.Scene, lamps: { value: number }) {
  const base = new Kit(), baseLit = new Kit(), k = new Kit(), lit = new Kit();
  platform(base, baseLit, SIGNAL.r, [{ a: Math.PI, half: 1.7 }, { a: Math.PI / 2, half: 1.8 }, { a: 0.421, half: 1.8 }]);
  const body = pieces(base, baseLit, lamps);
  body.position.set(SIGNAL.x, 0, SIGNAL.z);
  scene.add(body, floor(new THREE.CircleGeometry(SIGNAL.r, 72), plaza(), SIGNAL.x, 0, SIGNAL.z));

  const { x, z } = MAST, H = 15;
  const cyl = (r1: number, r0: number, h: number, y: number, c: number, sides = 20, kit = k) => kit.add(new THREE.CylinderGeometry(r1, r0, h, sides), c, { at: [x, y + h / 2, z] });
  cyl(2.3, 2.5, 0.4, 0, PALE); cyl(1.9, 2.1, 0.4, 0.4, STONE); cyl(1.7, 1.7, 0.08, 0.8, CYAN, 20, lit);
  cyl(0.62, 1.45, H - 3, 0.85, TRIM, 8);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283 + 0.39, p = (r: number, y: number): [number, number, number] => [x + Math.cos(a) * r, y, z + Math.sin(a) * r];
    k.bar(p(2, 0.8), p(0.78, H - 2.2), 0.13, 0.08, i % 2 ? PALE : STONE, 5);
    if (i % 2) lit.box(0.07, H - 5.5, 0.16, CYAN, { at: p(1.16, 6), turn: [0, -a, 0] });
  }
  for (const y of [3.4, 6.2, 9]) { const r = 1.9 - y * 0.1; k.add(new THREE.TorusGeometry(r, 0.09, 6, 24), COPPER, { at: [x, y, z], turn: [Math.PI / 2, 0, 0] }); }
  // Lookout ring near the top.
  cyl(2.4, 1.1, 0.8, H - 2.6, DARK, 28); cyl(2.45, 2.45, 0.7, H - 1.8, 0xffb35a, 28, lit); cyl(2.7, 2.7, 0.18, H - 1.1, PALE, 28); cyl(1.2, 2.5, 0.7, H - 0.92, COPPER, 28);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; k.box(0.1, 0.72, 0.1, DARK, { at: [x + Math.cos(a) * 2.47, H - 1.45, z + Math.sin(a) * 2.47] }); }
  k.bar([x, H - 0.3, z], [x, H + 4.6, z], 0.18, 0.05, PALE, 8);
  for (const [y, w] of [[1.2, 1.5], [2.1, 1.1], [3, 0.7]]) k.box(w, 0.07, 0.07, PALE, { at: [x, H + y, z] }).box(0.07, 0.07, w, PALE, { at: [x, H + y, z] });
  // Dishes on the shaft.
  for (const [a, y] of [[0.7, 4.6], [0.1, 7.4], [1.5, 7.8]]) {
    const px = x + Math.cos(a) * 1.75, pz = z + Math.sin(a) * 1.75;
    k.bar([x + Math.cos(a) * 0.8, y, z + Math.sin(a) * 0.8], [px, y, pz], 0.07, 0.07, DARK, 5);
    k.add(new THREE.SphereGeometry(0.62, 14, 5, 0, 7, 0, 1.05), PALE, { at: [px - Math.cos(a) * 0.35, y, pz - Math.sin(a) * 0.35], turn: [0, -a, -Math.PI / 2] }).add(new THREE.SphereGeometry(0.1, 6, 5), COPPER, { at: [px + Math.cos(a) * 0.35, y, pz + Math.sin(a) * 0.35] });
  }
  // Message desk where the Contact panel opens.
  k.add(box(1.5, 0.9, 0.7, 0.07), DARK, { at: [34, 0.45, -67.9] }).add(box(1.7, 0.12, 0.95, 0.04), COPPER, { at: [34, 0.98, -67.85], turn: [0.25, 0, 0] });
  lit.box(1.3, 0.04, 0.6, CYAN, { at: [34, 1.05, -67.83], turn: [0.25, 0, 0] }).box(1.1, 0.07, 0.03, AMBER, { at: [34, 0.3, -67.53] });
  k.bar([33.4, 1, -68.1], [33.4, 1.9, -68.1], 0.03, 0.02, DARK, 5);
  scene.add(pieces(k, lit, lamps));

  const tip = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 1), glow(lamps, 0xa9f6ff));
  tip.position.set(x, H + 4.7, z);
  const waves = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 5, 40).rotateX(Math.PI / 2), glow(lamps, 0x7fe9f2, { transparent: true, depthWrite: false }));
    m.position.copy(tip.position);
    scene.add(m);
    return m;
  });
  scene.add(tip);
  return (t: number) => {
    tip.scale.setScalar(1 + Math.max(0, Math.sin(t * 2.6)) * 0.35);
    waves.forEach((m, i) => {
      const f = (t * 0.4 + i / 3) % 1;
      m.scale.set(0.4 + f * 4.6, 1, 0.4 + f * 4.6);
      (m.material as THREE.MeshBasicMaterial).opacity = (1 - f) * 0.85;
    });
  };
}
