import type { Outfit } from "./character";

/** The sorts of people who live here. Anyone without one is an ordinary human. */
export type Folk = "human" | "robed" | "twilek" | "togruta" | "rodian" | "ithorian" | "wookiee" | "gold" | "trooper" | "pilot" | "police" | "diver" | "cap" | "lantern" | "fin";

const MIX: Folk[] = ["robed", "human", "twilek", "pilot", "robed", "togruta", "human", "rodian", "trooper", "human", "twilek", "robed", "gold", "human", "ithorian", "togruta", "wookiee", "human", "rodian", "robed"];
const SKIN: Partial<Record<Folk, number[]>> = { twilek: [0x6fb0c8, 0x86b86a, 0xd98aa0], togruta: [0xd97a4a, 0xc85f4a], rodian: [0x6fa85a, 0x5fa08a], ithorian: [0x9a7a58, 0xa88a62], cap: [0xe8d8c0, 0xd8c8d8], lantern: [0xffe08a, 0xffc070, 0xc8f0a0], fin: [0x5aa8a0, 0x7a8ad0, 0xc87a9a] };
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
  if (folk === "police") return { ...base, ...bare, top: 0x2f3f66, legs: 0x26304a, shoes: 0x1a1e2c, skin: look.skin, coat: false };
  if (folk === "diver") return { ...base, ...bare, top: 0x3f6a62, legs: 0x35564f, shoes: 0x5a4030, skin: 0xb8803a, scarf: 0xc85a3a, pack: 0x8a6a3a, coat: false };
  if (folk === "gold") return { ...base, ...bare, top: 0xd9a83c, legs: 0xc9962c, shoes: 0xb98624, hair: 0xd9a83c, skin: 0xd9a83c, coat: false };
  if (folk === "wookiee") return { ...base, ...bare, top: 0x7a5236, legs: 0x7a5236, shoes: 0x6a452c, hair: 0x5f3e28, skin: 0x8a6242, coat: false };
  // Mushroom caps and fins come in their own colours.
  if (folk === "cap" || folk === "fin") base.hair = [0xc8503a, 0xd9a03a, 0x8a5ab0, 0x4f8a6a][n % 4];
  return { ...base, ...bare, skin: skins ? skins[n % skins.length] : look.skin, coat: base.robe && (folk === "twilek" || folk === "rodian") };
}
/** Coal, oil, mud and dried rust, for people who would rather not be noticed. */
const GRIM = [0x45434f, 0x5a4636, 0x3a4c44, 0x5e3a36, 0x414a5c, 0x38383f, 0x64533a, 0x4e3e56], CLOTHS = [0x9a3a32, 0x2a282f, 0xb0a68e, 0x5a6a48, 0x35384a];
/** Dressed for level 718: dark coats, hoods up and faces covered. */
export function shady(look: Outfit, only: Folk[], n: number): Outfit {
  const o = galactic({ ...look, coat: true }, only, n), top = GRIM[(n * 5) % GRIM.length], human = o.folk === "human", long = o.folk === "robed";
  const dim = (c: number) => ((c >> 1) & 0x7f7f7f) + ((c >> 3) & 0x1f1f1f);
  return {
    ...o, top, legs: [0x302e37, 0x3c342c, 0x333a40][n % 3], shoes: 0x201d24, robe: long, coat: !long && n % 3 !== 1, bun: false, pack: n % 9 === 4 ? 0x3a3428 : undefined, scarf: undefined,
    hair: human ? o.hair : dim(o.hair), hood: human && n % 4 !== 3 ? top : undefined, hat: human && n % 4 === 3 ? 0x2c2932 : undefined,
    mask: (human || long) && n % 5 < 3 ? CLOTHS[(n * 3) % CLOTHS.length] : undefined,
  };
}
const JEWELS = [0xb83a6a, 0x2f8fa8, 0x7a4ac0, 0xd0703a, 0x2f9a78, 0xc8a03a, 0x4a62c8, 0xa83a94], LIGHTS = [0x5cf0e0, 0xff7fc0, 0xffd06a, 0xa88aff, 0x7affa8];
/** The same crowd dressed for a night out: coats open, hoods down, and lit up. */
export function revel(look: Outfit, only: Folk[], n: number): Outfit {
  const o = shady(look, only, n), top = JEWELS[(n * 5) % JEWELS.length], hidden = n % 6 === 0;
  return { ...o, top, robe: o.folk === "robed", coat: n % 4 === 0 && o.folk !== "robed", legs: [0x4a4668, 0x3a4a5e, 0x5a4460][n % 3], hood: hidden && o.hood ? top : undefined, hat: undefined, mask: hidden ? o.mask : undefined, hair: o.folk === "human" ? [0x2a2028, 0x6af0e0, 0x3a2418, 0xff8ab8, 0xe8d8b0, 0x5b3522][n % 6] : galactic(look, only, n).hair, glow: LIGHTS[(n * 3) % LIGHTS.length] };
}
/** Tall or short for their kind. */
export const build = (o: Outfit) => (o.folk === "wookiee" ? 1.2 : o.folk === "ithorian" ? 1.08 : 1);
/** Kinds whose heads have something other than hair on them. */
export const bald = (o: Outfit) => !!o.folk && !["human", "gold", "wookiee"].includes(o.folk);
