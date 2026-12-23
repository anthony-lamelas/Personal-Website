import { FAR_BENCHES, FAR_LAMPS, FAR_PALMS, FAR_PLANTERS, TREES } from "./layout";
import type { Rect, Vec } from "./movement";
import { bench, lamp, planter, tree } from "./parts";
import { palm } from "./sports";
import type { Kit } from "./toon";

/** Puts the lamps, greenery and benches that belong to one district into its model. */
export function dress(k: Kit, lit: Kit, r: Rect, rnd: () => number) {
  const here = <T extends Vec>(list: T[]) => list.filter((p) => p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1);
  for (const p of here(FAR_LAMPS)) lamp(k, lit, p.x, p.z);
  for (const p of here(FAR_PLANTERS)) planter(k, lit, p.x, p.z, p.s, rnd);
  for (const p of here(FAR_BENCHES)) bench(k, p.x, p.z);
  for (const p of here(TREES)) tree(k, p.x, p.z, 0, p.s, rnd);
  for (const p of here(FAR_PALMS)) palm(k, p, rnd);
}
