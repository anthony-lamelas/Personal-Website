import * as THREE from "three";
import { PLACES } from "./layout";
import { canvasTexture, glow } from "./toon";

type Draw = (c: CanvasRenderingContext2D) => void;
const line = (c: CanvasRenderingContext2D, pts: number[][]) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
const ring = (c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry = rx, turn = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, 7); c.stroke(); };

/** Drawn on a 64 by 64 grid. */
const ICONS: Record<string, Draw> = {
  ontime(c) { c.strokeRect(19, 15, 26, 28); c.strokeRect(24, 20, 16, 9); c.fillRect(23, 35, 5, 4); c.fillRect(36, 35, 5, 4); line(c, [[24, 43], [18, 50]]); line(c, [[40, 43], [46, 50]]); line(c, [[21, 47], [43, 47]]); },
  fedspend(c) { for (const [x, n] of [[24, 3], [40, 5]]) for (let i = 0; i < n; i++) ring(c, x, 45 - i * 6, 8, 3.5); },
  sleepgap(c) { c.beginPath(); c.arc(31, 32, 15, 0.9, 5.4); c.arc(38, 27, 12, 4.6, 1.75, true); c.closePath(); c.fill(); },
  "rl-hls"(c) { c.strokeRect(21, 21, 22, 22); c.fillRect(27, 27, 10, 10); for (const p of [25, 32, 39]) { line(c, [[p, 21], [p, 14]]); line(c, [[p, 43], [p, 50]]); line(c, [[21, p], [14, p]]); line(c, [[43, p], [50, p]]); } },
  paddleprompt(c) { c.lineWidth = 4; line(c, [[42, 14], [27, 41]]); c.beginPath(); c.ellipse(24, 45, 5, 9, 0.5, 0, 7); c.fill(); line(c, [[38, 12], [46, 16]]); },
  "science-qa"(c) { for (const t of [0, 1.05, 2.1]) ring(c, 32, 32, 19, 7, t); c.beginPath(); c.arc(32, 32, 3.5, 0, 7); c.fill(); },
  board(c) { for (let i = 0; i < 9; i++) c.fillRect(17 + (i % 3) * 11, 17 + Math.floor(i / 3) * 11, 8, 8); },
  experience(c) { c.strokeRect(15, 24, 34, 22); line(c, [[25, 24], [25, 17], [39, 17], [39, 24]]); line(c, [[15, 34], [49, 34]]); c.fillRect(29, 31, 6, 7); },
};

/** Floating signs that mark every place you can open. */
export function icons(scene: THREE.Scene, lamps: { value: number }) {
  const geo = new THREE.PlaneGeometry(1.7, 1.7);
  const all = PLACES.map(({ id, icon }, i) => {
    const map = canvasTexture(64, 64, (c) => {
      c.fillStyle = "rgba(30,104,126,.88)";
      c.beginPath(); c.arc(32, 32, 30, 0, 7); c.fill();
      c.strokeStyle = "rgba(140,240,250,.9)"; c.lineWidth = 2;
      ring(c, 32, 32, 30);
      c.strokeStyle = c.fillStyle = "#c9fbff"; c.lineWidth = 3; c.lineJoin = "round";
      ICONS[id](c);
    });
    const m = new THREE.Mesh(geo, glow(lamps, 0xffffff, { map, transparent: true, alphaTest: 0.3 }));
    // Square on to the fixed camera.
    m.rotation.set(-(35 * Math.PI) / 180, Math.PI / 4, 0, "YXZ");
    m.position.set(icon.x, icon.y, icon.z);
    scene.add(m);
    return { m, y: icon.y, phase: i * 1.3 };
  });
  return (t: number) => { for (const { m, y, phase } of all) m.position.y = y + Math.sin(t * 1.6 + phase) * 0.1; };
}
