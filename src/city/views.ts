import * as THREE from "three";
import type { Outfit } from "./character";
import { galactic, type Folk } from "./folk";
import { BELIEVER, GARDENER, LITTER_BIN, LOOKER, PHONE_BENCHES, SLEEPER, TICKET, TRAVELLER } from "./layout";
import { DARK, LEAF, TEAL, bench, box, pieces, puff } from "./parts";
import type { Arm, People } from "./people";
import { Kit } from "./toon";

const LOOK: Outfit = { top: 0x4a4a5e, legs: 0x37333f, shoes: 0x2a2429, hair: 0x2a1d1a, skin: 0xc98d63, coat: false };

/** Small scenes about things Anthony cares about. What people say when you stop is in PlacePanel. */
export function views(scene: THREE.Scene, lamps: { value: number }, people: People) {
  const k = new Kit(), lit = new Kit();
  const put = (x: number, z: number, face: number, folk: Folk, n: number, more: Partial<Outfit> = {}) => people.add({ ...galactic(LOOK, [folk], n), ...more }).at(x, z, face);

  // A ticket for littering, with a bin two steps away.
  const { x, z } = TICKET, officer = put(x - 0.55, z, Math.PI / 2 - 0.35, "police", 0), litterer = put(x + 0.6, z, -Math.PI / 2 + 0.35, "human", 3, { top: 0xc9693a, skin: 0xe0ab80, coat: false, robe: false });
  k.box(0.17, 0.02, 0.23, 0xf2e6c8, { at: [x - 0.12, 1.17, z + 0.06], turn: [0.35, 0.3, 0.2] });
  k.add(new THREE.CylinderGeometry(0.075, 0.055, 0.2, 8), 0xf4efe6, { at: [x + 0.2, 0.08, z + 0.62], turn: [0, 0.5, Math.PI / 2] }).add(new THREE.CylinderGeometry(0.079, 0.079, 0.04, 8), 0xc24d33, { at: [x + 0.3, 0.08, z + 0.57], turn: [0, 0.5, Math.PI / 2] });
  k.add(new THREE.IcosahedronGeometry(0.09, 0), 0xe0ac38, { at: [x + 0.62, 0.07, z + 0.7] }).box(0.22, 0.02, 0.15, 0xf4efe6, { at: [x - 0.1, 0.02, z + 0.85], turn: [0, 0.7, 0] });
  k.add(new THREE.CylinderGeometry(0.29, 0.24, 0.82, 12), TEAL, { at: [LITTER_BIN.x, 0.41, LITTER_BIN.z] }).add(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 12), DARK, { at: [LITTER_BIN.x, 0.85, LITTER_BIN.z] });

  // Everybody on the benches has their back to the pond and their eyes on a screen.
  const scrollers = PHONE_BENCHES.flatMap((b, i) => { bench(k, b.x, b.z); return [-0.5, 0.5].map((s, j) => {
    const p = put(b.x + s, b.z + 0.06, 0, "human", i * 2 + j + 11, { top: [0xb8433f, 0x35757a, 0xe0ac38, 0x5b5872][i * 2 + j], skin: [0xd99a6c, 0x8a5637, 0xe0ab80, 0x7a4a30][i * 2 + j], coat: false, robe: false });
    p.sit = "seat"; p.lean = 0.16; p.bow = 0.5;
    // Held flat enough for the screens to show from above.
    k.box(0.22, 0.03, 0.32, DARK, { at: [p.x, 0.99, p.z + 0.52], turn: [-0.3, 0, 0] }); lit.box(0.18, 0.02, 0.27, 0xbfe6ff, { at: [p.x, 1.012, p.z + 0.513], turn: [-0.3, 0, 0] });
    return p;
  }); });
  const looker = put(LOOKER.x, LOOKER.z, Math.PI - 0.35, "twilek", 2);

  // The rest just stand about, thinking.
  const traveller = put(TRAVELLER.x, TRAVELLER.z, 0.2, "togruta", 1), believer = put(BELIEVER.x, BELIEVER.z, 0.1, "robed", 4, { top: 0x7a6248, robe: true }), sleeper = put(SLEEPER.x, SLEEPER.z, -0.2, "human", 6, { top: 0x4f6f78 });
  k.add(box(0.5, 0.36, 0.22, 0.05), 0x9a5a34, { at: [TRAVELLER.x + 0.55, 0.18, TRAVELLER.z + 0.1] }).box(0.2, 0.05, 0.05, DARK, { at: [TRAVELLER.x + 0.55, 0.4, TRAVELLER.z + 0.1] });
  const g = GARDENER, gardener = put(g.x, g.z, Math.PI / 2 - 0.5, "human", 9, { top: 0x4f6b4a, hat: 0xd9b86a, coat: false, robe: false }), tx = g.x + 0.75, tz = g.z + 0.1;
  k.add(new THREE.CylinderGeometry(0.4, 0.46, 0.14, 12), 0x5a3f30, { at: [tx, 0.05, tz] }).bar([tx, 0.1, tz], [tx + 0.03, 1, tz], 0.035, 0.025, 0x7a5236, 5).add(puff(0.27), LEAF[2], { at: [tx + 0.03, 1.15, tz] }).add(puff(0.17), LEAF[1], { at: [tx - 0.14, 0.95, tz + 0.08] });
  k.add(new THREE.CylinderGeometry(0.13, 0.15, 0.24, 9), 0x7f97a8, { at: [g.x - 0.5, 0.12, g.z + 0.4] }).bar([g.x - 0.4, 0.12, g.z + 0.4], [g.x - 0.18, 0.28, g.z + 0.44], 0.025, 0.035, 0x7f97a8, 5);
  scene.add(pieces(k, lit, lamps));

  const REST: Arm = [0.04, 0.13, 0.2], FOLDED: [Arm, Arm] = [[-0.55, -0.1, 1.75], [-0.55, -0.1, 1.75]];
  looker.arms = [[0.35, 0.05, 0.4], [0.35, 0.05, 0.4]]; believer.arms = [[-0.5, -0.12, 1.35], [-0.5, -0.12, 1.35]]; sleeper.bow = 0.12;
  gardener.lean = 0.3;
  return (t: number) => {
    // Writing, while the other one argues about it.
    officer.arms = [[-0.6, -0.1, 1.2], [-0.75 + Math.sin(t * 11) * 0.04, -0.15, 1.25 + Math.sin(t * 7) * 0.06]]; officer.bow = Math.sin(t * 0.7) > 0.5 ? 0 : 0.3;
    const cross = Math.sin(t * 0.55) > -0.2, wave = Math.sin(t * 5) * 0.22;
    litterer.arms = cross ? [[-0.6 + wave, 0.4, 1.2], [-0.6 - wave, 0.4, 1.2]] : FOLDED;
    // One thumb each, never quite together.
    scrollers.forEach((p, i) => { p.arms = [[-0.55, -0.22, 1.35], [-0.55, -0.22, 1.35 + Math.max(0, Math.sin(t * 3.2 + i * 1.9)) * 0.12]]; });
    traveller.arms = Math.sin(t * 0.5) > 0.3 ? [REST, [-2, 0.15, 0.9]] : null;
    sleeper.arms = [[-0.5, -0.1, 1.6], [-0.85, -0.2, 2.2]];
    gardener.arms = [[-0.9 + Math.sin(t * 2.4) * 0.12, 0, 0.6], [-0.9 - Math.sin(t * 2.4) * 0.12, 0, 0.6]];
  };
}
