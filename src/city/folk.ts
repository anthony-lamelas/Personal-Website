import type { Outfit } from "./character";

/** The sorts of people who live here. Anyone without one is an ordinary human. */
export type Folk = "human" | "robed" | "twilek" | "togruta" | "rodian" | "ithorian" | "wookiee" | "gold" | "trooper" | "pilot";

const MIX: Folk[] = ["robed", "human", "twilek", "pilot", "robed", "togruta", "human", "rodian", "trooper", "human", "twilek", "robed", "gold", "human", "ithorian", "togruta", "wookiee", "human", "rodian", "robed"];
const SKIN: Partial<Record<Folk, number[]>> = { twilek: [0x6fb0c8, 0x86b86a, 0xd98aa0], togruta: [0xd97a4a, 0xc85f4a], rodian: [0x6fa85a, 0x5fa08a], ithorian: [0x9a7a58, 0xa88a62] };
/** Cloth in the colours of the city: earth, rust, slate and dusty blue. */
const CLOTH = [0x7a5a44, 0x4f6f78, 0xa8583a, 0x8a7a5a, 0x4a4a5e, 0xb99a62, 0x5a6a54, 0x7a3f3a, 0xc0b090];

let next = 0;
/** Turns an everyday outfit into one that belongs here. The same people come out the same way on every visit. */
export function galactic(look: Outfit, only?: Folk[], n = next++): Outfit {
  const mix = only ?? MIX, folk = mix[(n * 7) % mix.length], top = CLOTH[(n * 5) % CLOTH.length], skins = SKIN[folk], bare = { hat: undefined, scarf: undefined, bun: false, pack: undefined };
  const base: Outfit = { ...look, hat: undefined, scarf: undefined, folk, top, legs: [0x3a3640, 0x4a4048, 0x33404a][n % 3], shoes: 0x2a2428, robe: look.coat !== false };
  if (folk === "human") return { ...base, coat: base.robe };
  if (folk === "pilot") return { ...base, top: 0xc9702e, legs: 0xb8622a, coat: false, hat: 0xf0e6d2, pack: undefined };
  if (folk === "trooper") return { ...base, ...bare, top: 0xf2efe8, legs: 0xf2efe8, shoes: 0xf2efe8, skin: 0xf2efe8, coat: false };
  if (folk === "gold") return { ...base, ...bare, top: 0xd9a83c, legs: 0xc9962c, shoes: 0xb98624, hair: 0xd9a83c, skin: 0xd9a83c, coat: false };
  if (folk === "wookiee") return { ...base, ...bare, top: 0x7a5236, legs: 0x7a5236, shoes: 0x6a452c, hair: 0x5f3e28, skin: 0x8a6242, coat: false };
  return { ...base, ...bare, skin: skins ? skins[n % skins.length] : look.skin, coat: base.robe && (folk === "twilek" || folk === "rodian") };
}
/** Tall or short for their kind. */
export const build = (o: Outfit) => (o.folk === "wookiee" ? 1.2 : o.folk === "ithorian" ? 1.08 : 1);
/** Kinds whose heads have something other than hair on them. */
export const bald = (o: Outfit) => !!o.folk && !["human", "gold", "wookiee"].includes(o.folk);
