import * as THREE from "three";
import { FIELD, HOOPS, PALMS, PARK, STATUE, VOLLEY } from "./layout";
import { DARK, LEAF, STONE, TRIM, box, deck, flame, floor, openings, paving, pieces, weather } from "./parts";
import { PLAYER_RADIUS, type Vec } from "./movement";
import { Kit, canvasTexture, painted, seeded } from "./toon";

const NAVY = 0x1f3566, GOLD = 0xe8aa35, GREEN = 0x2f5a41, SNOW = 0xf1f3fa, YELLOW = 0xf2c230;

/** The court letter: a plain slab-serif B in gold with a white edge. */
function letterB(c: CanvasRenderingContext2D, x: number, y: number, size: number, turn = 0) {
  c.save(); c.translate(x, y); c.rotate(turn);
  c.font = `900 ${size}px Georgia, "Times New Roman", serif`;
  c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
  c.lineWidth = size * 0.1; c.strokeStyle = "#fff"; c.strokeText("B", 0, 0);
  c.fillStyle = "#e8aa35"; c.fillText("B", 0, 0);
  c.restore();
}

function volleyFloor() {
  const s = 64, { w, d } = VOLLEY;
  return canvasTexture(w * s, d * s, (c) => {
    c.fillStyle = "#16233f"; c.fillRect(0, 0, w * s, d * s);
    c.fillStyle = "#223a70"; c.fillRect(1.5 * s, 1.5 * s, (w - 3) * s, (d - 3) * s);
    c.strokeStyle = "#f6f1e4"; c.lineWidth = 0.1 * s;
    c.strokeRect(1.5 * s, 1.5 * s, (w - 3) * s, (d - 3) * s);
    for (const x of [w / 2, w / 2 - 2.4, w / 2 + 2.4]) { c.beginPath(); c.moveTo(x * s, 1.5 * s); c.lineTo(x * s, (d - 1.5) * s); c.stroke(); }
    // Turned to face the fixed camera.
    letterB(c, (w / 2 + 4.7) * s, (d / 2) * s, 4 * s, -Math.PI / 4);
  });
}

function hoopFloor() {
  const s = 64, { w, d } = HOOPS, m = w / 2;
  return canvasTexture(w * s, d * s, (c) => {
    c.fillStyle = "#3a1c24"; c.fillRect(0, 0, w * s, d * s);
    c.fillStyle = "#2b2629"; c.fillRect(0.9 * s, 0.9 * s, (w - 1.8) * s, (d - 1.8) * s);
    c.fillStyle = "#a82f33"; c.fillRect((m - 1.9) * s, 0.9 * s, 3.8 * s, 4.6 * s);
    c.strokeStyle = "#f2ead9"; c.lineWidth = 0.09 * s;
    c.strokeRect(0.9 * s, 0.9 * s, (w - 1.8) * s, (d - 1.8) * s);
    c.strokeRect((m - 1.9) * s, 0.9 * s, 3.8 * s, 4.6 * s);
    c.beginPath(); c.arc(m * s, 5.5 * s, 1.5 * s, 0, 7); c.stroke();
    c.beginPath(); c.moveTo((m - 4.6) * s, 0.9 * s); c.lineTo((m - 4.6) * s, 2.4 * s); c.arc(m * s, 2.2 * s, 4.6 * s, Math.PI, 0, true); c.lineTo((m + 4.6) * s, 0.9 * s); c.stroke();
    c.beginPath(); c.arc(m * s, (d - 0.9) * s, 1.6 * s, Math.PI, 0); c.stroke();
    // Drawn flames licking in from the far edge.
    for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? "#e8843a" : "#d2502f"; const x = (1.3 + i * 1.12) * s; c.beginPath(); c.moveTo(x, (d - 0.95) * s); c.quadraticCurveTo(x + 0.1 * s, (d - 1.9) * s, x + 0.45 * s, (d - 2.1 - (i % 3) * 0.3) * s); c.quadraticCurveTo(x + 0.5 * s, (d - 1.5) * s, x + 0.85 * s, (d - 0.95) * s); c.fill(); }
  });
}

function fieldFloor() {
  const s = 48, { w, d } = FIELD, rnd = seeded(83);
  return canvasTexture(w * s, d * s, (c) => {
    for (let i = 0; i < 14; i++) { c.fillStyle = i % 2 ? "#3b6a49" : "#437552"; c.fillRect((i * w * s) / 14, 0, (w * s) / 14 + 1, d * s); }
    c.fillStyle = "#d9a932"; c.fillRect(0, 0, 3 * s, d * s); c.fillRect((w - 3) * s, 0, 3 * s, d * s);
    c.strokeStyle = "#f4f4ee"; c.lineWidth = 0.1 * s;
    for (let i = 0; i <= 10; i++) { const x = (3 + i * 2.2) * s; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, d * s); c.stroke(); }
    for (let i = 0; i < 44; i++) for (const y of [d * 0.36, d * 0.64]) { c.beginPath(); c.moveTo((3 + i * 0.5) * s, (y - 0.12) * s); c.lineTo((3 + i * 0.5) * s, (y + 0.12) * s); c.stroke(); }
    c.strokeRect(0.05 * s, 0.05 * s, (w - 0.1) * s, (d - 0.1) * s);
    // Wind-blown snow in ragged drifts, heaviest along the edges.
    for (let i = 0; i < 110; i++) {
      const edge = rnd() < 0.72, x = rnd() * w, y = edge ? (rnd() < 0.5 ? rnd() * 1.3 : d - rnd() * 1.3) : rnd() * d, len = 0.8 + rnd() * 1.8;
      for (let j = 0; j < 26; j++) {
        const along = (rnd() - 0.5) * 2, r = 0.07 + rnd() * 0.17 * (1 - Math.abs(along));
        c.fillStyle = `rgba(240,243,250,${0.5 + rnd() * 0.4})`;
        c.beginPath(); c.ellipse((x + along * len) * s, (y + along * 0.25 + (rnd() - 0.5) * 0.5 * (1 - Math.abs(along))) * s, r * 1.7 * s, r * s, 0, 0, 7); c.fill();
      }
    }
  });
}

/** A bowl of glowing tiers under a curved roof, with snow that never lets up. */
function stadium(k: Kit, lit: Kit, rnd: () => number) {
  const { x, z, w, d } = FIELD, back = z - d / 2 - 1, left = x - w / 2 - 1, rows = 7, STEEL = 0x9aa0ab;
  for (let i = 0; i < rows; i++) {
    const y = 0.7 + i * 0.62, out = i * 1.15 + 0.6, c = i % 2 ? GREEN : 0x376a4c, l = d + 2 + out;
    // Back stand, then the end stand, each row a step higher, with a line of light along the front of it.
    k.box(w + 3 + out, y, 1.15, c, { at: [x - out / 2 + 0.6, y / 2, back - out] }).box(1.0, y, l, c, { at: [left - out * 0.62, y / 2, z - out / 2 + 0.4] });
    if (i % 2 === 0) lit.box(w + 2 + out, 0.07, 0.05, YELLOW, { at: [x - out / 2 + 0.6, y - 0.12, back - out + 0.6] }).box(0.05, 0.07, l - 1, YELLOW, { at: [left - out * 0.62 + 0.52, y - 0.12, z - out / 2 + 0.6] });
    for (let j = 0; j < 12; j++) if (rnd() < 0.3) k.add(box(1.8, 0.16, 1, 0.07), SNOW, { at: [x - w / 2 + j * 2.4 + rnd() * 0.5, y + 0.06, back - out] });
  }
  const topY = 0.7 + rows * 0.62, zb = back - rows * 1.15 - 0.4;
  k.box(w + 12, topY + 0.8, 0.5, 0x25352f, { at: [x - 1.5, (topY + 0.8) / 2, zb] }).box(w + 12, 0.3, 0.8, STEEL, { at: [x - 1.5, topY + 0.9, zb] });
  // Ribs curl up over the back stand and carry a thin roof with lights under its edge.
  const curve = (f: number): [number, number] => [topY + 0.8 + Math.sin(f * 1.35) * 4.2, zb + 0.1 + (1 - Math.cos(f * 1.35)) * 5.6];
  for (let i = 0; i <= 6; i++) { const rx = x - w / 2 - 5.6 + i * 6.4; for (let j = 0; j < 4; j++) { const [y0, z0] = curve(j / 4), [y1, z1] = curve((j + 1) / 4); k.bar([rx, y0, z0], [rx, y1, z1], 0.2 - j * 0.03, 0.17 - j * 0.03, STEEL, 6); } }
  for (let j = 1; j < 4; j++) { const [y0, z0] = curve(j / 4), [y1, z1] = curve((j + 1) / 4), a = Math.atan2(y1 - y0, z1 - z0), l = Math.hypot(y1 - y0, z1 - z0); k.box(w + 11.6, 0.1, l, j % 2 ? 0xe9edf4 : 0xd9dfe8, { at: [x - 1.4, (y0 + y1) / 2 + 0.16, (z0 + z1) / 2], turn: [-a, 0, 0] }); }
  { const [y, zz] = curve(1); k.box(w + 11.8, 0.3, 0.3, GREEN, { at: [x - 1.4, y + 0.1, zz] }); lit.box(w + 11, 0.12, 0.1, 0xfff4d8, { at: [x - 1.4, y - 0.02, zz + 0.16] }); }
  // Low wall round the front with snow along it, open in the middle.
  const bank = (bx: number, bz: number, l: number, alongX: boolean) => {
    k.add(alongX ? box(l, 0.8, 0.55, 0.12) : box(0.55, 0.8, l, 0.12), GREEN, { at: [bx, 0.4, bz] }).add(alongX ? box(l - 0.3, 0.2, 0.7, 0.09) : box(0.7, 0.2, l - 0.3, 0.09), SNOW, { at: [bx, 0.86, bz] });
    lit.box(alongX ? l - 0.4 : 0.6, 0.08, alongX ? 0.6 : l - 0.4, YELLOW, { at: [bx, 0.52, bz] });
  };
  const front = z + d / 2 + 1, half = w / 2 - 1;
  bank(x - 2 - half / 2 - 0.3, front, half, true); bank(x + 2 + half / 2 + 0.3, front, half, true); bank(x + w / 2 + 1, z, d + 1.6, false);
  for (const s of [-1, 1]) { k.add(new THREE.CylinderGeometry(0.34, 0.44, 2.6, 12), GREEN, { at: [x + s * 2.1, 1.3, front] }).add(new THREE.SphereGeometry(0.42, 10, 5, 0, 7, 0, 1.6), SNOW, { at: [x + s * 2.1, 2.56, front], scale: [1, 0.6, 1] }); for (const y of [0.9, 1.6, 2.3]) lit.add(new THREE.CylinderGeometry(0.43, 0.43, 0.07, 12, 1, true), YELLOW, { at: [x + s * 2.1, y, front] }); }
  // Goalposts that light up.
  for (const s of [-1, 1]) {
    const gx = x + s * (w / 2 - 0.4);
    k.bar([gx, 0, z], [gx, 1.7, z], 0.26, 0.12, GREEN, 10).bar([gx, 1.7, z - 1.6], [gx, 1.7, z + 1.6], 0.09, 0.09, STEEL, 6);
    for (const e of [-1, 1]) lit.bar([gx, 1.7, z + e * 1.6], [gx, 5, z + e * 1.6], 0.09, 0.07, YELLOW, 6);
  }
}

/** Bronze wolverine: low and heavy in front, short legs, bushy tail, pale stripe along each side. */
function wolverine(k: Kit) {
  const { x, z } = STATUE, B = 0x9a6a3a, L = 0xc99a55, D = 0x6f4a2a;
  k.add(new THREE.CylinderGeometry(1.1, 1.2, 0.3, 18), TRIM, { at: [x, 0.15, z] }).add(box(1.7, 1.1, 1.7, 0.2), DARK, { at: [x, 0.85, z] }).add(new THREE.CylinderGeometry(1.1, 0.95, 0.16, 18), GOLD, { at: [x, 1.45, z] });
  k.box(0.9, 0.6, 0.04, NAVY, { at: [x, 0.85, z + 0.86] }).box(0.04, 0.6, 0.9, NAVY, { at: [x + 0.86, 0.85, z] });
  // Paw mark on both plates.
  for (const [a, y, r] of [[0, 0.78, 0.13], [-0.18, 0.96, 0.06], [-0.06, 1.03, 0.06], [0.06, 1.03, 0.06], [0.18, 0.96, 0.06]]) k.add(new THREE.SphereGeometry(r, 8, 6), GOLD, { at: [x + a, y, z + 0.88], scale: [1, 1, 0.3] }).add(new THREE.SphereGeometry(r, 8, 6), GOLD, { at: [x + 0.88, y, z - a], scale: [0.3, 1, 1] });
  const y = 1.53, s = (px: number, py: number, pz: number, sx: number, sy: number, sz: number, c: number, turn = 0) => k.add(new THREE.SphereGeometry(1, 12, 9), c, { at: [x + px, y + py, z + pz], scale: [sx, sy, sz], turn: [turn, 0, 0] });
  s(0, 0.55, -0.12, 0.36, 0.33, 0.62, B); s(0, 0.62, 0.3, 0.33, 0.3, 0.34, B); s(0, 0.66, -0.4, 0.33, 0.33, 0.34, B);
  for (const e of [-1, 1]) {
    s(e * 0.29, 0.62, -0.1, 0.12, 0.12, 0.6, L);
    for (const [lz, f] of [[0.38, 0.1], [-0.48, 0.06]]) { k.bar([x + e * 0.22, y + 0.45, z + lz], [x + e * 0.27, y + 0.08, z + lz + f], 0.15, 0.12, D, 8); s(e * 0.28, 0.07, lz + f + 0.08, 0.14, 0.08, 0.2, D); for (const c of [-0.07, 0, 0.07]) k.add(new THREE.ConeGeometry(0.022, 0.12, 5), L, { at: [x + e * 0.28 + c, y + 0.05, z + lz + f + 0.31], turn: [Math.PI / 2, 0, 0] }); }
    s(e * 0.17, 0.93, 0.56, 0.07, 0.07, 0.04, D);
  }
  s(0, 0.72, 0.66, 0.24, 0.21, 0.25, B); s(0, 0.64, 0.88, 0.13, 0.1, 0.15, D); s(0, 0.68, 1.01, 0.05, 0.04, 0.04, 0x2f2018); s(0, 0.84, 0.72, 0.18, 0.07, 0.12, L);
  k.bar([x, y + 0.62, z - 0.65], [x, y + 0.86, z - 1.08], 0.13, 0.19, D, 8); s(0, 0.92, -1.14, 0.18, 0.2, 0.2, D);
}

export function palm(k: Kit, { x, z, tall }: Vec & { tall?: number }, rnd: () => number) {
  k.add(new THREE.CylinderGeometry(0.8, 0.62, 0.6, 14), STONE, { at: [x, 0.3, z] }).add(new THREE.CylinderGeometry(0.66, 0.66, 0.04, 12), 0x4d3a38, { at: [x, 0.62, z] });
  const lean = (rnd() - 0.5) * 0.8, H = tall ?? 3.6 + rnd() * 0.8, p = (t: number): [number, number, number] => [x + lean * t * t, 0.6 + H * t, z];
  for (let i = 0; i < 7; i++) k.bar(p(i / 7), p((i + 1) / 7), 0.17 - i * 0.008, 0.13 - i * 0.008, i % 2 ? 0x9a7450 : 0x87643f, 7);
  const [cx, cy, cz] = p(1);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.283 + rnd() * 0.3, q = (d: number): [number, number, number] => [cx + Math.cos(a) * d, cy + 0.35 * Math.sin(d * 1.5) - d * d * 0.22, cz + Math.sin(a) * d];
    for (let j = 0; j < 5; j++) {
      const m = q(j * 0.42 + 0.21), tilt = Math.atan2(q(j * 0.42 + 0.42)[1] - q(j * 0.42)[1], 0.42);
      k.box(0.48, 0.05, 0.52 - Math.abs(j - 1.5) * 0.1, LEAF[(i + j) % 3], { at: m, turn: [0, -a, tilt] });
    }
  }
  for (let i = 0; i < 3; i++) k.add(new THREE.SphereGeometry(0.13, 7, 5), 0x6b4a34, { at: [cx + Math.cos(i * 2.1) * 0.18, cy - 0.12, cz + Math.sin(i * 2.1) * 0.18] });
}

/** Rooftop sports park: volleyball, basketball under palms, and a football stadium where it never stops snowing. */
export function sports(scene: THREE.Scene, lamps: { value: number }, air: { value: THREE.Color }, time: { value: number }) {
  const k = new Kit(), lit = new Kit(), rnd = seeded(91);
  const base = new Kit(), baseLit = new Kit();
  deck(scene, base, baseLit, PARK, openings(PARK), paving(PARK.x1 - PARK.x0, PARK.z1 - PARK.z0, 33, undefined, 36), rnd);
  scene.add(pieces(base, baseLit, lamps));
  for (const [spot, map] of [[VOLLEY, volleyFloor()], [HOOPS, hoopFloor()], [FIELD, fieldFloor()]] as const) scene.add(floor(new THREE.PlaneGeometry(spot.w, spot.d), map, spot.x, 0.02, spot.z));

  // Lines of light set into the courts.
  const line = (ax: number, az: number, bx: number, bz: number, c: number) => lit.box(Math.abs(bx - ax) + 0.1, 0.03, Math.abs(bz - az) + 0.1, c, { at: [(ax + bx) / 2, 0.04, (az + bz) / 2] });
  const outline = (cx: number, cz: number, w: number, d: number, c: number) => { for (const s of [-1, 1]) { line(cx - w / 2, cz + (s * d) / 2, cx + w / 2, cz + (s * d) / 2, c); line(cx + (s * w) / 2, cz - d / 2, cx + (s * w) / 2, cz + d / 2, c); } };
  outline(VOLLEY.x, VOLLEY.z, VOLLEY.w - 3, VOLLEY.d - 3, GOLD); outline(VOLLEY.x, VOLLEY.z, VOLLEY.w - 0.4, VOLLEY.d - 0.4, 0x5f8fe0);
  outline(HOOPS.x, HOOPS.z, HOOPS.w - 1.8, HOOPS.d - 1.8, 0xff8a4a); outline(HOOPS.x, HOOPS.z, HOOPS.w - 0.4, HOOPS.d - 0.4, 0xd8443a);
  // A net of light between two emitters.
  const { x: vx, z: vz } = VOLLEY;
  for (const s of [-1, 1]) { k.add(new THREE.CylinderGeometry(0.2, 0.32, 0.5, 10), NAVY, { at: [vx, 0.25, vz + s * 4.7] }).bar([vx, 0.4, vz + s * 4.7], [vx, 2.6, vz + s * 4.7], 0.12, 0.08, NAVY, 8); for (const y of [1.35, 2.35]) lit.add(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 10), GOLD, { at: [vx, y, vz + s * 4.7] }); }
  for (let i = 0; i < 5; i++) lit.box(0.04, i % 4 ? 0.03 : 0.09, 9.3, i % 4 ? 0xffd98a : GOLD, { at: [vx, 1.35 + i * 0.25, vz] });
  for (let i = 0; i < 16; i++) lit.box(0.03, 1, 0.03, 0xffd98a, { at: [vx, 1.85, vz - 4.6 + i * 0.613] });
  // Navy banners with the letter, kept to this court only.
  const cloth = canvasTexture(96, 176, (c) => { c.fillStyle = "#1f3566"; c.fillRect(0, 0, 96, 176); c.fillStyle = "#e8aa35"; c.fillRect(0, 0, 96, 9); c.fillRect(0, 160, 96, 7); letterB(c, 48, 82, 80); });
  const flag = painted({ map: cloth, side: THREE.DoubleSide });
  for (const [px, pz] of [[-46.2, -23], [-26, -28.4], [-36.5, -22.4]]) {
    k.bar([px, 0, pz], [px, 4.3, pz], 0.08, 0.06, DARK, 7).bar([px - 0.1, 4.1, pz], [px + 1.25, 4.1, pz], 0.04, 0.04, GOLD, 5).box(0.4, 0.14, 0.4, DARK, { at: [px, 0.07, pz] });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.1), flag);
    m.position.set(px + 0.65, 3, pz); m.castShadow = true;
    scene.add(m);
  }
  wolverine(k);

  // Basketball hoop facing the camera, rim on fire.
  const hx = HOOPS.x, hz = HOOPS.z - HOOPS.d / 2 - 0.2, rim: Vec = { x: hx, z: hz + 1.75 };
  k.add(new THREE.CylinderGeometry(0.5, 0.62, 0.3, 14), 0x2b2629, { at: [hx, 0.15, hz] }).bar([hx, 0.2, hz], [hx, 2.4, hz + 0.1], 0.24, 0.17, 0x3a3640, 8).bar([hx, 2.4, hz + 0.1], [hx, 3.5, hz + 1.1], 0.17, 0.1, 0x3a3640, 8);
  k.add(box(2.1, 1.4, 0.08, 0.06), 0x8fa6b4, { at: [hx, 3.5, hz + 1.2] });
  lit.add(new THREE.CylinderGeometry(0.57, 0.59, 0.07, 14, 1, true), 0xff6a3c, { at: [hx, 0.18, hz] });
  for (const [w, h, y] of [[2.16, 1.46, 3.5], [0.8, 0.62, 3.34]]) { for (const s of [-1, 1]) lit.box(0.06, h, 0.05, 0xff6a3c, { at: [hx + (s * w) / 2, y, hz + 1.26] }).box(w, 0.06, 0.05, 0xff6a3c, { at: [hx, y + (s * h) / 2, hz + 1.26] }); }
  k.add(new THREE.TorusGeometry(0.42, 0.05, 6, 18), 0xe8743a, { at: [rim.x, 3, rim.z], turn: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; k.bar([rim.x + Math.cos(a) * 0.4, 2.98, rim.z + Math.sin(a) * 0.4], [rim.x + Math.cos(a + 0.4) * 0.24, 2.4, rim.z + Math.sin(a + 0.4) * 0.24], 0.018, 0.018, 0xf2ead9, 4); }
  const fires = Array.from({ length: 6 }, (_, i) => {
    const f = flame([0xe8431f, 0xff8a2a, 0xffdf7a], 0.42 + (i % 2) * 0.1), a = (i / 6) * 6.283;
    f.group.position.set(rim.x + Math.cos(a) * 0.42, 3, rim.z + Math.sin(a) * 0.42);
    scene.add(f.group);
    return f;
  });
  k.add(new THREE.SphereGeometry(0.2, 12, 8), 0xd9702f, { at: [hx + 3.6, 0.2, HOOPS.z + 2] });

  for (const p of PALMS) palm(k, p, rnd);
  stadium(k, lit, rnd);
  scene.add(pieces(k, lit, lamps));
  scene.add(weather(time, air, { x0: PARK.x0, x1: -29, z0: PARK.z0, z1: -51 }, "snow", 700, 5));

  // A volleyball you can knock about; it stays on the court side of the park.
  const skin = canvasTexture(64, 32, (c) => { c.fillStyle = "#f4ead0"; c.fillRect(0, 0, 64, 32); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? "#e8aa35" : "#223a70"; c.fillRect(i * 11, 0, 5, 32); } });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), painted({ map: skin })), v: Vec = { x: 0, z: 0 }, spin = new THREE.Vector3();
  ball.position.set(vx - 7.4, 0.26, vz + 4.9);
  ball.castShadow = true;
  scene.add(ball);
  const x0 = vx - VOLLEY.w / 2, x1 = vx + VOLLEY.w / 2, z0 = vz - VOLLEY.d / 2, z1 = vz + VOLLEY.d / 2;
  let flare = 0;
  const update = (t: number, dt: number, player: Vec, going: Vec) => {
    flare = Math.max(0, flare - dt * 0.9);
    fires.forEach((f, i) => { f.update(t + i * 0.7); f.group.scale.setScalar((0.42 + (i % 2) * 0.1) * (1 + flare * 1.5)); });
    const p = ball.position, dx = p.x - player.x, dz = p.z - player.z, d = Math.hypot(dx, dz) || 1, reach = PLAYER_RADIUS + 0.24;
    if (d < reach) {
      const push = Math.max(2.2, Math.hypot(going.x, going.z) * 1.5);
      v.x = (dx / d) * push; v.z = (dz / d) * push;
      p.x = player.x + (dx / d) * reach; p.z = player.z + (dz / d) * reach;
    }
    if (!v.x && !v.z) return;
    p.x += v.x * dt; p.z += v.z * dt;
    if (p.x < x0 || p.x > x1) { v.x *= -0.6; p.x = Math.min(x1, Math.max(x0, p.x)); }
    if (p.z < z0 || p.z > z1) { v.z *= -0.6; p.z = Math.min(z1, Math.max(z0, p.z)); }
    const speed = Math.hypot(v.x, v.z);
    ball.rotateOnWorldAxis(spin.set(v.z, 0, -v.x).normalize(), (speed * dt) / 0.24);
    const drag = Math.exp(-1.3 * dt);
    v.x *= drag; v.z *= drag;
    if (speed < 0.08) v.x = v.z = 0;
  };
  /** The rim flares up whenever a shot goes in. */
  return { update, blaze() { flare = 1; } };
}
