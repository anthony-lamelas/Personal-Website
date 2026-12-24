import * as THREE from "three";
import { SUNDIAL } from "./layout";
import { sunAt, wrapHour } from "./lighting";
import type { Vec } from "./movement";
import { AMBER, COPPER, PALE, STONE, TILES, floor, joint, pieces } from "./parts";
import { Kit, canvasTexture, glow, seeded } from "./toon";

/** The hours cut into the stone. The sun is up for these, and VI is there twice, as it is on a real one. */
const HOURS = Array.from({ length: 13 }, (_, i) => i + 6);
const ROMAN = ["VI", "IX", "XII", "III", "VI"];
/** The way the shadow points at an hour, as a step of one metre from the middle. */
export function shadowAt(hour: number): Vec {
  const s = sunAt(hour), l = Math.hypot(s.x, s.z);
  return { x: -s.x / l, z: -s.z / l };
}
/** The mark to light at an hour. The face only has room for twelve, so the night goes round it a second time. */
export const markAt = (hour: number) => { const h = Math.floor(wrapHour(hour)) % 12; return h < 6 ? h + 12 : h; };

/** Cut into stone: a dark groove with a light edge. Only the strokes that Roman numerals need. */
function numeral(c: CanvasRenderingContext2D, text: string, h: number) {
  const wide = { I: 0.32, V: 0.74, X: 0.74 } as Record<string, number>, total = [...text].reduce((w, l) => w + wide[l] * h, 0);
  const cut = () => {
    let x = -total / 2;
    for (const l of text) {
      const w = wide[l] * h, a = x + h * 0.1, b = x + w - h * 0.1, m = x + w / 2;
      c.beginPath();
      if (l === "I") { c.moveTo(m, -h / 2); c.lineTo(m, h / 2); }
      if (l === "V") { c.moveTo(a, -h / 2); c.lineTo(m, h / 2); c.lineTo(b, -h / 2); }
      if (l === "X") { c.moveTo(a, -h / 2); c.lineTo(b, h / 2); c.moveTo(b, -h / 2); c.lineTo(a, h / 2); }
      c.stroke();
      x += w;
    }
  };
  c.lineCap = "square";
  c.save(); c.translate(1.5, 1.5); c.strokeStyle = "rgba(255,240,214,.75)"; c.lineWidth = h * 0.13; cut(); c.restore();
  c.strokeStyle = "#4a3436"; c.lineWidth = h * 0.13; cut();
}

/** The stone face, with each hour cut where the city's own sun will throw the shadow. */
function face() {
  const r = SUNDIAL.r, k = 72, C = r * k, rnd = seeded(211);
  return canvasTexture(C * 2, C * 2, (c) => {
    const circle = (d: number) => { c.beginPath(); c.arc(C, C, d * k, 0, 7); };
    const at = (hour: number, d: number): [number, number] => { const s = shadowAt(hour); return [C + s.x * d * k, C + s.z * d * k]; };
    c.fillStyle = "#6d5a5c"; c.fillRect(0, 0, C * 2, C * 2);
    // Two rings of slabs round a sunburst.
    for (const [from, to, n, tones] of [[1.02, r * 0.68, 14, TILES], [r * 0.68, r, 22, ["#e2d2bd", "#dbc9b3", "#e8dac6", "#d6c3ad"]]] as const) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2;
        c.fillStyle = tones[Math.floor(rnd() * tones.length)]; c.beginPath(); c.arc(C, C, to * k, a, b); c.arc(C, C, from * k, b, a, true); c.closePath(); c.fill();
        joint(c, () => { c.moveTo(C + Math.cos(a) * from * k, C + Math.sin(a) * from * k); c.lineTo(C + Math.cos(a) * to * k, C + Math.sin(a) * to * k); }, 2);
      }
    }
    c.fillStyle = "#4b918b"; circle(1.02); c.fill();
    c.fillStyle = "#e0ac58"; c.beginPath();
    for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, d = (i % 2 ? 0.52 : i % 4 ? 0.78 : 0.96) * k; c.lineTo(C + Math.cos(a) * d, C + Math.sin(a) * d); }
    c.closePath(); c.fill();
    for (const d of [1.02, r * 0.68, r - 0.06]) { c.strokeStyle = "#8a5a3a"; c.lineWidth = 7; circle(d); c.stroke(); c.strokeStyle = "#e0ac58"; c.lineWidth = 3; circle(d); c.stroke(); }
    // Hour lines on the inside, numerals on the outside for every third one.
    for (const h of HOURS) {
      const main = h % 3 === 0;
      c.lineCap = "butt"; c.strokeStyle = "#4a3436"; c.lineWidth = main ? 8 : 5;
      c.beginPath(); c.moveTo(...at(h, main ? 1.3 : r * 0.5)); c.lineTo(...at(h, r * 0.68)); c.stroke();
      if (!main) { c.fillStyle = "#4a3436"; c.beginPath(); c.arc(...at(h, r * 0.75), 5, 0, 7); c.fill(); continue; }
      const s = shadowAt(h);
      c.save(); c.translate(...at(h, r * 0.835)); c.rotate(Math.atan2(s.x, -s.z)); numeral(c, ROMAN[h / 3 - 2], 0.58 * k); c.restore();
    }
  });
}

/** A sundial that keeps the city's time, as a thank-you to Peter Oravec, whose own town has a much bigger one. Gives back a way to set it. */
export function sundial(scene: THREE.Scene, lamps: { value: number }) {
  const { x, z, r } = SUNDIAL, k = new Kit(), lit = new Kit();
  scene.add(floor(new THREE.CircleGeometry(r, 56), face(), x, 0.036, z));
  k.add(new THREE.CylinderGeometry(r + 0.28, r + 0.34, 0.06, 56), PALE, { at: [x, 0.002, z] });
  // A stepped foot, then a slim spire. The ball on top is what you read the time from.
  k.add(new THREE.CylinderGeometry(0.42, 0.48, 0.16, 8), STONE, { at: [x, 0.1, z] }).add(new THREE.CylinderGeometry(0.27, 0.34, 0.16, 8), PALE, { at: [x, 0.25, z] });
  k.add(new THREE.CylinderGeometry(0.03, 0.15, 2.35, 6), COPPER, { at: [x, 1.5, z] })
    .add(new THREE.CylinderGeometry(0.17, 0.17, 0.07, 8), 0xe0ac58, { at: [x, 0.62, z] }).add(new THREE.SphereGeometry(0.14, 12, 9), 0xe0ac58, { at: [x, 2.75, z] });
  lit.add(new THREE.CylinderGeometry(0.44, 0.44, 0.045, 8, 1, true), AMBER, { at: [x, 0.19, z] });
  scene.add(pieces(k, lit, lamps));
  // After dark there's no sun to go by, so the hour glows instead.
  const bead = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 10), glow(lamps, 0xffb347));
  bead.position.y = 0.05;
  scene.add(bead);
  return (hour: number) => {
    const s = shadowAt(markAt(hour));
    bead.position.x = x + s.x * r * 0.6; bead.position.z = z + s.z * r * 0.6;
    bead.visible = lamps.value > 0.4;
  };
}
