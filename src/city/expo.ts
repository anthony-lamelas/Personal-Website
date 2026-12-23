import * as THREE from "three";
import { projects } from "@/data/projects";
import { imageFit } from "@/lib/projectMedia";
import { EXPO, PLAZA, PLINTHS } from "./layout";
import { drawLetters, roofLetters } from "./letters";
import { dress } from "./dress";
import { AMBER, CORAL, COPPER, CYAN, DARK, PALE, STONE, TEAL, TRIM, box, deck, openings, paving, pieces, rear } from "./parts";
import { Kit, canvasTexture, glow, seeded } from "./toon";
import { ALWAYS } from "./lighting";

/** The wall of screens: one picture for every project, drawn as each one loads. */
function wall(lamps: { value: number }) {
  const cols = 7, rows = Math.ceil(projects.length / cols), W = 448, H = 26 + rows * 50, cw = 62, ch = 46;
  const map = canvasTexture(W, H, (c) => {
    c.fillStyle = "#241820"; c.fillRect(0, 0, W, H);
    drawLetters(c, `${projects.length} PROJECTS`, 8, 7, 2, "#ffd08a");
    c.fillStyle = "#6fe3ee"; c.fillRect(148, 13, W - 156, 2);
  });
  const c = (map.image as HTMLCanvasElement).getContext("2d")!;
  let live = true;
  projects.forEach((p, i) => {
    const x = 7 + (i % cols) * (cw + 0.6), y = 26 + Math.floor(i / cols) * 50;
    c.fillStyle = "#5d4351"; c.fillRect(x, y, cw, ch);
    const image = new Image();
    image.onload = () => {
      if (!live) return;
      const whole = imageFit(p).includes("contain"), w = cw - 4, h = ch - 4, k = (whole ? Math.min : Math.max)(w / image.naturalWidth, h / image.naturalHeight), iw = image.naturalWidth * k, ih = image.naturalHeight * k;
      c.save(); c.beginPath(); c.rect(x + 2, y + 2, w, h); c.clip();
      c.fillStyle = imageFit(p).includes("white") ? "#fff" : "#1b1218"; c.fillRect(x, y, cw, ch);
      c.imageSmoothingQuality = "high";
      c.drawImage(image, x + cw / 2 - iw / 2, y + ch / 2 - ih / 2, iw, ih);
      c.restore();
      map.needsUpdate = true;
    };
    image.src = p.image;
  });
  const high = 6.1, mesh = new THREE.Mesh(new THREE.PlaneGeometry((high * W) / H, high), glow(ALWAYS, 0xd8d0d0, { map }));
  mesh.geometry.addEventListener("dispose", () => { live = false; });
  return { mesh, wide: (high * W) / H, high };
}

/** The project hall: one building whose whole front is a board of everything built so far. */
export function expo(scene: THREE.Scene, lamps: { value: number }) {
  const k = new Kit(), lit = new Kit(), rnd = seeded(131), { x0, x1, z0, z1, h } = EXPO, x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
  deck(scene, k, lit, PLAZA, openings(PLAZA), paving(PLAZA.x1 - PLAZA.x0, PLAZA.z1 - PLAZA.z0, 51, (c, s) => {
    // Stripes run from both bridges to the front of the hall.
    const X = (v: number) => (v - PLAZA.x0) * s, Z = (v: number) => (v - PLAZA.z0) * s;
    for (const [o, color] of [[-0.35, "#cf6d48"], [0.05, "#4b8f8a"]] as const) {
      c.fillStyle = color;
      c.fillRect(X(46.2 + o), Z(-70), 0.34 * s, 8 * s); c.fillRect(X(44), Z(-70 + o), 13.6 * s, 0.34 * s); c.fillRect(X(57.4 + o), Z(-76), 0.34 * s, 6 * s);
    }
    c.fillStyle = "#6d5a5f"; c.fillRect(X(52), Z(-78.8), 11 * s, 2.4 * s);
    c.strokeStyle = "#e0a04a"; c.lineWidth = 0.14 * s; c.strokeRect(X(52.2), Z(-78.8), 10.6 * s, 2.2 * s);
  }, 40), rnd);
  // Stone base, a dark frame for the board, and a glass vault along the top.
  k.box(w + 0.8, 0.5, d + 0.8, PALE, { at: [x, 0.25, z] }).box(w, h, d, 0x7a6069, { at: [x, h / 2, z] }).add(box(w + 1, 0.5, d + 1, 0.1), TRIM, { at: [x, h, z] }).box(w + 0.6, 0.18, d + 0.6, TEAL, { at: [x, h + 0.32, z] });
  k.add(new THREE.CylinderGeometry(3.3, 3.3, w - 1, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), 0x5fa39b, { at: [x, h + 0.35, z], scale: [1, 0.72, 1] });
  for (let i = 0; i <= 8; i++) k.add(new THREE.TorusGeometry(3.34, 0.09, 5, 16, Math.PI), COPPER, { at: [x - (w - 1) / 2 + (i * (w - 1)) / 8, h + 0.35, z], turn: [0, Math.PI / 2, 0], scale: [1, 0.72, 1] });
  // Name in lights, standing on the edge of the roof.
  scene.add(roofLetters(lamps, "PROJECTS", x, h + 1.35, z1 + 0.2, 0.24, 0xffd890));
  for (let i = 0; i < 8; i++) k.box(0.08, 0.6, 0.08, DARK, { at: [x - 5 + i * 1.44, h + 0.55, z1 + 0.12] });
  // Doors and windows under the board.
  for (let i = 0; i < 9; i++) lit.box(1.45, 1.5, 0.06, i === 4 ? 0xffe0a0 : 0xffb35a, { at: [x - 6.8 + i * 1.7, 1.25, z1 + 0.02] });
  for (let i = 0; i <= 9; i++) k.add(box(0.26, 1.9, 0.4, 0.04), STONE, { at: [x - 7.65 + i * 1.7, 1.2, z1 + 0.12] });
  // Side wall: tall lit panes between copper ribs, with banners.
  for (let i = 0; i < 4; i++) {
    const pz = z0 + 1.35 + i * 2.1;
    lit.box(0.06, 5.6, 1.4, [0xff9d3c, 0xffb35a][i % 2], { at: [x1 + 0.03, 4, pz] });
    for (const y of [2.4, 4, 5.6]) k.box(0.1, 0.09, 1.45, 0x7a4c33, { at: [x1 + 0.07, y, pz] });
    k.box(0.3, h - 0.5, 0.26, COPPER, { at: [x1 + 0.12, h / 2, pz + 1.05] });
  }
  rear(k, lit, EXPO, { from: 4, to: 4, tall: 5.6, wide: 1.4, step: 2.1, frame: STONE, ribs: true });
  const { mesh, wide, high } = wall(lamps), by = 2.15 + high / 2;
  k.add(box(wide + 0.7, high + 0.6, 0.3, 0.08), DARK, { at: [x, by, z1 + 0.14] });
  for (const s of [-1, 1]) k.add(box(0.4, high + 0.9, 0.5, 0.06), COPPER, { at: [x + s * (wide / 2 + 0.35), by, z1 + 0.2] });
  mesh.position.set(x, by, z1 + 0.31);
  scene.add(mesh);
  for (let i = 0; i < 6; i++) k.bar([x - 6.2 + i * 2.5, h - 0.05, z1 + 0.3], [x - 6.2 + i * 2.5, h + 0.1, z1 + 1.1], 0.04, 0.04, DARK, 5).add(new THREE.ConeGeometry(0.16, 0.24, 8), DARK, { at: [x - 6.2 + i * 2.5, h, z1 + 1.15], turn: [0.7, 0, 0] });
  // Prototypes on plinths out front.
  const plinth = (px: number, pz: number, c: number) => { k.add(box(1.3, 0.9, 1.3, 0.05), STONE, { at: [px, 0.45, pz] }).box(1.4, 0.1, 1.4, c, { at: [px, 0.93, pz] }); lit.box(0.7, 0.1, 0.03, CYAN, { at: [px, 0.5, pz + 0.67] }).box(0.03, 0.1, 0.7, CYAN, { at: [px + 0.67, 0.5, pz] }); };
  const [a, b] = PLINTHS;
  plinth(a.x, a.z, CORAL); plinth(b.x, b.z, TEAL);
  k.add(box(0.7, 0.6, 0.6, 0.1), PALE, { at: [a.x, 1.7, a.z] }).add(box(0.5, 0.5, 0.45, 0.08), TEAL, { at: [a.x, 1.25, a.z] }).bar([a.x, 2, a.z], [a.x, 2.35, a.z], 0.03, 0.03, DARK, 5);
  lit.box(0.12, 0.12, 0.05, CYAN, { at: [a.x - 0.15, 1.76, a.z + 0.31] }).box(0.12, 0.12, 0.05, CYAN, { at: [a.x + 0.15, 1.76, a.z + 0.31] }).add(new THREE.SphereGeometry(0.07, 6, 5), AMBER, { at: [a.x, 2.4, a.z] });
  for (let i = 0; i < 3; i++) k.add(new THREE.TorusGeometry(0.55, 0.05, 6, 20), COPPER, { at: [b.x, 1.65, b.z], turn: [i * 1.05, i * 0.8, 0] });
  lit.add(new THREE.SphereGeometry(0.2, 10, 8), 0xffc060, { at: [b.x, 1.65, b.z] });
  dress(k, lit, PLAZA, rnd);
  scene.add(pieces(k, lit, lamps));
}
