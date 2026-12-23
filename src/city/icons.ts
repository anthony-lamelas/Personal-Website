import * as THREE from "three";
import { PLACES } from "./layout";
import { canvasTexture, glow } from "./toon";
import { ALWAYS } from "./lighting";

type Draw = (c: CanvasRenderingContext2D) => void;
const line = (c: CanvasRenderingContext2D, pts: number[][]) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
const ring = (c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry = rx, turn = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, 7); c.stroke(); };

/** Drawn on a 64 by 64 grid. */
const ICONS: Record<string, Draw> = {
  board(c) { for (let i = 0; i < 9; i++) c.fillRect(17 + (i % 3) * 11, 17 + Math.floor(i / 3) * 11, 8, 8); },
  experience(c) { c.strokeRect(15, 24, 34, 22); line(c, [[25, 24], [25, 17], [39, 17], [39, 24]]); line(c, [[15, 34], [49, 34]]); c.fillRect(29, 31, 6, 7); },
};

const KINDS: Record<string, Draw> = {
  about(c) { c.beginPath(); c.arc(32, 24, 8, 0, 7); c.fill(); c.beginPath(); c.arc(32, 50, 15, Math.PI, 0); c.fill(); },
  education(c) { c.beginPath(); c.moveTo(12, 27); c.lineTo(32, 18); c.lineTo(52, 27); c.lineTo(32, 36); c.fill(); line(c, [[21, 33], [21, 42], [32, 47], [43, 42], [43, 33]]); line(c, [[49, 29], [49, 42]]); },
  contact(c) { c.strokeRect(15, 21, 34, 23); line(c, [[16, 23], [32, 35], [48, 23]]); },
  belen(c) { ring(c, 32, 32, 16); for (const t of [0, 2.09, 4.19]) { c.beginPath(); c.arc(32 + Math.cos(t) * 15, 32 + Math.sin(t) * 15, 15, t + 1.95, t + 3.7); c.stroke(); } },
  box(c) { c.strokeRect(17, 24, 30, 22); line(c, [[17, 24], [24, 16], [40, 16], [47, 24]]); line(c, [[32, 16], [32, 33]]); },
  train(c) { c.lineWidth = 3.5; c.beginPath(); c.roundRect(20, 14, 24, 29, 6); c.stroke(); c.fillRect(24, 20, 16, 9); c.fillRect(24, 35, 4, 4); c.fillRect(36, 35, 4, 4); line(c, [[25, 44], [20, 51]]); line(c, [[39, 44], [44, 51]]); },
};

/** Floating signs that mark every place you can open. */
export function icons(scene: THREE.Scene, lamps: { value: number }) {
  const geo = new THREE.PlaneGeometry(1.7, 1.7), small = new THREE.PlaneGeometry(1.15, 1.15);
  const all = PLACES.map(({ id, kind, icon }, i) => {
    const map = canvasTexture(64, 64, (c) => {
      c.fillStyle = "rgba(30,104,126,.88)";
      c.beginPath(); c.arc(32, 32, 30, 0, 7); c.fill();
      c.strokeStyle = "rgba(140,240,250,.9)"; c.lineWidth = 2;
      ring(c, 32, 32, 30);
      c.strokeStyle = c.fillStyle = "#c9fbff"; c.lineWidth = 3; c.lineJoin = "round";
      (KINDS[kind] ?? ICONS[id])(c);
    });
    const m = new THREE.Mesh(kind === "train" || kind === "belen" || kind === "box" ? small : geo, glow(ALWAYS, 0xffffff, { map, transparent: true, alphaTest: 0.3 }));
    // Square on to the camera, whichever view it's in.
    m.onBeforeRender = (_r, _s, camera) => { m.quaternion.copy(camera.quaternion); };
    m.position.set(icon.x, icon.y, icon.z);
    scene.add(m);
    return { m, y: icon.y, phase: i * 1.3 };
  });
  return (t: number) => { for (const { m, y, phase } of all) m.position.y = y + Math.sin(t * 1.6 + phase) * 0.1; };
}
