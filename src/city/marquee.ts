import * as THREE from "three";
import { FILMS } from "@/data/letterboxd";
import { CINEMA } from "./layout";
import { drawLetters, dotsWide } from "./letters";
import { ALWAYS } from "./lighting";
import { AMBER, DARK, box, pieces } from "./parts";
import { Kit, canvasTexture, glow } from "./toon";

const DOT = 0.095, ACROSS = 56, DOWN = 11, RATE = 15;

/** Words the sign's letters can spell. */
export const spell = (text: string) =>
  text.normalize("NFD").replace(/[\u0300-\u036f'’]/g, "").toUpperCase().replace(/&/g, " AND ").replace(/[^A-Z0-9:.-]+/g, " ").trim();

/** The lights over the cinema doors, with the best films running across them. */
export function marquee(scene: THREE.Scene, lamps: { value: number }, calm: boolean) {
  const { x, y, z } = CINEMA, w = ACROSS * DOT, h = DOWN * DOT, k = new Kit(), lit = new Kit();
  k.add(box(w + 0.5, h + 0.42, 0.36, 0.08), DARK, { at: [x, y, z] });
  // Bulbs all the way round.
  for (let i = 0; i <= 14; i++) for (const s of [-1, 1]) lit.add(new THREE.SphereGeometry(0.07, 6, 5), i % 2 ? AMBER : 0xfff0c8, { at: [x - w / 2 - 0.1 + (i * (w + 0.2)) / 14, y + s * (h / 2 + 0.11), z + 0.19] });
  for (const s of [-1, 1]) for (const v of [-0.25, 0.25]) lit.add(new THREE.SphereGeometry(0.07, 6, 5), 0xfff0c8, { at: [x + s * (w / 2 + 0.14), y + v, z + 0.19] });
  scene.add(pieces(k, lit, lamps));

  const text = spell(`Five stars: ${FILMS.filter((f) => f.stars === 5).map((f) => f.title).join(" - ")}`), long = Math.max(ACROSS, dotsWide(text) + 18);
  const map = canvasTexture(long, DOWN, (c) => { c.fillStyle = "#1a1016"; c.fillRect(0, 0, long, DOWN); drawLetters(c, text, 2, 2, 1, "#ffb84a"); });
  map.magFilter = map.minFilter = THREE.NearestFilter;
  map.generateMipmaps = false;
  map.wrapS = THREE.RepeatWrapping;
  map.repeat.x = ACROSS / long;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glow(ALWAYS, 0xffffff, { map }));
  face.position.set(x, y, z + 0.2);
  scene.add(face);
  let run = 0;
  return (dt: number) => {
    run += dt;
    // Runs a dot at a time, or turns over a page at a time for anyone who'd rather things didn't move.
    map.offset.x = ((calm ? Math.floor(run / 3) * ACROSS : Math.floor(run * RATE)) % long) / long;
  };
}
