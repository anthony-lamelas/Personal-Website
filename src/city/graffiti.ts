import * as THREE from "three";
import { HOUSES } from "./layout";
import { drawLetters, dotsWide } from "./letters";
import { ALWAYS } from "./lighting";
import { PAINTS, STAMPS, WALL, type Mark } from "./marks";
import { canvasTexture, glow, seeded } from "./toon";

/** Dots across and down one spot on the wall. */
export const SPOT = { w: 24, h: 22 };
const DARK = "#1d1420";

/** One mark, from the top left corner of its spot: a stamp with initials under it, and paint running off some of them. */
export function drawMark(c: CanvasRenderingContext2D, { spot, stamp, paint, initials }: Mark, x: number, y: number, dot: number) {
  const rnd = seeded(spot * 31 + initials.charCodeAt(0)), color = PAINTS[paint], left = x + 6 * dot, under = (SPOT.w - dotsWide(initials)) >> 1;
  const print = (dx: number, dy: number, ink: string) => {
    c.fillStyle = ink;
    STAMPS[stamp].forEach((row, j) => [...row].forEach((v, i) => { if (v === "x") c.fillRect(left + (i + dx) * dot, y + (j + 1 + dy) * dot, dot, dot); }));
    drawLetters(c, initials, x + (under + dx) * dot, y + (14 + dy) * dot, dot, ink);
  };
  print(1, 1, DARK);
  print(0, 0, color);
  if (rnd() < 0.55) {
    const at = 6 + Math.floor(rnd() * 11), foot = STAMPS[stamp].reduce((low, row, j) => (row[at - 6] === "x" ? j : low), -1);
    c.globalAlpha = 0.75;
    c.fillStyle = color;
    if (foot >= 0) c.fillRect(x + at * dot, y + (foot + 2) * dot, dot, (1 + Math.floor(rnd() * 2)) * dot);
    c.globalAlpha = 1;
  }
}

/** The whole wall, on a coat of old primer. */
export function drawWall(c: CanvasRenderingContext2D, marks: Mark[], dot: number) {
  const rnd = seeded(83), W = WALL.cols * SPOT.w * dot, H = WALL.rows * SPOT.h * dot;
  c.clearRect(0, 0, W, H);
  c.fillStyle = "#43364a";
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) {
    c.fillStyle = ["#4b3d52", "#3d3144", "#51435a"][i % 3];
    c.fillRect(Math.floor((rnd() * W) / dot) * dot, Math.floor((rnd() * H) / dot) * dot, Math.ceil(rnd() * 34) * dot, Math.ceil(rnd() * 5) * dot);
  }
  for (const m of marks) drawMark(c, m, (m.spot % WALL.cols) * SPOT.w * dot, Math.floor(m.spot / WALL.cols) * SPOT.h * dot, dot);
}

/** The wall itself, on the side of the old quarter that faces the alley. */
export function graffiti(scene: THREE.Scene) {
  const { x1, z0, z1 } = HOUSES[2], high = 2.84, wide = 8.5, dot = 2;
  const map = canvasTexture(WALL.cols * SPOT.w * dot, WALL.rows * SPOT.h * dot, (c) => drawWall(c, [], dot));
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, high).rotateY(Math.PI / 2), glow(ALWAYS, 0xe9e2ea, { map, transparent: true }));
  mesh.position.set(x1 + 0.03, 0.3 + high / 2, (z0 + z1) / 2);
  scene.add(mesh);
  return (marks: Mark[]) => {
    drawWall((map.image as HTMLCanvasElement).getContext("2d")!, marks, dot);
    map.needsUpdate = true;
  };
}
