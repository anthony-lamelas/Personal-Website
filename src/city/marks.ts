// The painted wall in the old quarter: what a mark can be and where it can go. The backend checks marks with this same file.

/** The wall is a grid of spots, each holding one mark. */
export const WALL = { cols: 10, rows: 5 };
export const SPOTS = WALL.cols * WALL.rows;

export const PAINTS = { red: "#ff4d5e", coral: "#ff8a5a", amber: "#ffc04a", lime: "#a6e34f", mint: "#5fe8b0", cyan: "#62dcf2", blue: "#7f9bff", violet: "#c58bff", pink: "#ff8ac6", white: "#fff3e4" };
export type Paint = keyof typeof PAINTS;

/** Eleven by eleven dots each. */
export const STAMPS = {
  heart: ["...........", ".xxx...xxx.", "xxxxx.xxxxx", "xxxxxxxxxxx", "xxxxxxxxxxx", "xxxxxxxxxxx", ".xxxxxxxxx.", "..xxxxxxx..", "...xxxxx...", "....xxx....", ".....x....."],
  star: [".....x.....", ".....x.....", "....xxx....", "....xxx....", "xxxxxxxxxxx", ".xxxxxxxxx.", "..xxxxxxx..", "..xxxxxxx..", ".xxxx.xxxx.", ".xx.....xx.", "x.........x"],
  bolt: ["......xxxx.", ".....xxxx..", "....xxxx...", "...xxxx....", "..xxxxxxxx.", ".xxxxxxxx..", "....xxxx...", "...xxxx....", "..xxx......", ".xx........", "x.........."],
  smile: ["...xxxxx...", ".xx.....xx.", ".x.......x.", "x..x...x..x", "x..x...x..x", "x.........x", "x.x.....x.x", "x..xxxxx..x", ".x.......x.", ".xx.....xx.", "...xxxxx..."],
  crown: ["...........", "x....x....x", "xx..xxx..xx", "xxx.xxx.xxx", "xxxxxxxxxxx", "xxxxxxxxxxx", "xxxxxxxxxxx", ".xxxxxxxxx.", "...........", ".xxxxxxxxx.", ".xxxxxxxxx."],
  cat: [".x.......x.", ".xx.....xx.", ".xxxxxxxxx.", ".xxxxxxxxx.", "xxx.xxx.xxx", "xxx.xxx.xxx", "xxxxxxxxxxx", "xxxxx.xxxxx", ".xxx.x.xxx.", "..xxxxxxx..", "...xxxxx..."],
  ghost: ["...xxxxx...", "..xxxxxxx..", ".xxxxxxxxx.", ".xx..x..xx.", ".xx..x..xx.", ".xxxxxxxxx.", ".xxxxxxxxx.", ".xxxxxxxxx.", ".xxxxxxxxx.", ".xxx.x.xxx.", ".x...x...x."],
  flower: ["....xxx....", "...xxxxx...", ".xx.xxx.xx.", "xxxx.x.xxxx", "xxxxx.xxxxx", "xxxx.x.xxxx", ".xx.xxx.xx.", "...xxxxx...", "....xxx....", ".....x.....", "....xx....."],
  wave: ["...........", "...xxxx....", ".xxxxxxx...", ".xx...xxx..", "xx.....xx..", "xx...xxxx..", "xx....xx...", "xxx........", "xxxxx....xx", "xxxxxxxxxxx", ".xxxxxxxxx."],
  skull: ["..xxxxxxx..", ".xxxxxxxxx.", "xxxxxxxxxxx", "xx...x...xx", "xx...x...xx", "xx...x...xx", "xxxxx.xxxxx", ".xxxx.xxxx.", "..xxxxxxx..", "..x.x.x.x..", "..x.x.x.x.."],
  ufo: ["....xxx....", "...xxxxx...", "...xx.xx...", "...xxxxx...", "...........", ".xxxxxxxxx.", "xx.xx.xx.xx", "xxxxxxxxxxx", ".xxxxxxxxx.", "...........", "..x..x..x.."],
  moon: ["....xxxx...", "..xxxx.....", ".xxxx......", ".xxx.......", "xxxx.......", "xxxx.......", "xxxxx.....x", ".xxxxx...xx", ".xxxxxxxxx.", "..xxxxxxx..", "....xxx...."],
  sun: [".....x.....", ".x.......x.", "...xxxxx...", "..xxxxxxx..", "..xxxxxxx..", "x.xxxxxxx.x", "..xxxxxxx..", "..xxxxxxx..", "...xxxxx...", ".x.......x.", ".....x....."],
  music: ["...xxxxxxxx", "...xxxxxxxx", "...xx....xx", "...xx....xx", "...xx....xx", "...xx....xx", "...xx....xx", ".xxxx..xxxx", "xxxxx.xxxxx", "xxxxx.xxxxx", ".xxx...xxx."],
  fish: ["...........", "...xxxx....", ".xxxxxxx..x", "xx.xxxxx.xx", "xx.xxxxxxxx", "xxxxxxxxxx.", "xxxxxxxxxxx", ".xxxxxxx.xx", "...xxxx...x", "...........", "..........."],
  paw: ["...xx.xx...", "...xx.xx...", "xx.xx.xx.xx", "xx.......xx", "xx..xxx..xx", "...xxxxx...", "..xxxxxxx..", ".xxxxxxxxx.", ".xxxxxxxxx.", ".xxxx.xxxx.", "..xx...xx.."],
  mushroom: ["...xxxxx...", "..xx..xxx..", ".xxx..xxxx.", "xxxxxxxx.xx", "xx.xxxxxxxx", "xxxxxxxxxxx", ".xxxxxxxxx.", "....xxx....", "....xxx....", "...xxxxx...", "...xxxxx..."],
  gem: ["...........", "..xxxxxxx..", ".xx.xxx.xx.", "xx.xxxxx.xx", "...........", "xxx.xxx.xxx", ".xx.xxx.xx.", "..xx.x.xx..", "...x.x.x...", "....x.x....", ".....x....."],
  alien: ["...xxxxx...", "..xxxxxxx..", ".xxxxxxxxx.", ".xxxxxxxxx.", ".x..xxx..x.", ".x...x...x.", ".xx..x..xx.", "..xxxxxxx..", "...xxxxx...", "...xx.xx...", "....xxx...."],
};
export type Stamp = keyof typeof STAMPS;

/** How the two colours fill a mark in, and what's sprayed behind it. */
export const FILLS = ["plain", "fade", "stripes", "dots", "chrome"] as const;
export const BACKS = ["none", "glow", "cloud", "splat", "burst", "sticker"] as const;
export type Fill = (typeof FILLS)[number];
export type Back = (typeof BACKS)[number];

/** `blend` is the second colour. Initials can be left out. */
export type Mark = { spot: number; stamp: Stamp; paint: Paint; blend: Paint; fill: Fill; back: Back; initials: string };

/** Three letters can still be rude. Anything here can't go on the wall, on its own or as part of a set of three. */
const RUDE = ["ASS", "AZZ", "BJ", "CNT", "COC", "COK", "COQ", "COX", "CUK", "CUM", "CUN", "DCK", "DIC", "DIK", "DIX", "DTF", "DYK", "FAG", "FAP", "FCK", "FUC", "FUK", "FUX", "FGT", "FKU", "FU", "GAY", "GOK", "GTF", "HOE", "HOR", "JAP", "JEW", "JIZ", "KKK", "KKE", "KUM", "KYS", "NGA", "NGR", "NIG", "NZI", "PIS", "PKI", "POO", "PUS", "RAP", "SEX", "SHT", "SOB", "SPC", "SS", "STD", "SUK", "TIT", "TWT", "VAG", "WOP", "WTF", "XXX"];
/** Initials as they'd be painted: up to three capital letters. */
export const tidy = (text: string) => text.normalize("NFD").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3);
export const rude = (initials: string) => RUDE.some((r) => (r.length === 3 ? initials === r : initials.includes(r)));

const among = (list: object, key: unknown) => typeof key === "string" && Object.keys(list).includes(key);
/** The mark in some untrusted data, or null if it isn't one that can go on the wall. Marks from before there were patterns come out plain. */
export function readMark(from: unknown): Mark | null {
  if (typeof from !== "object" || !from) return null;
  const { spot, stamp, paint, blend = paint, fill = "plain", back = "none", initials } = from as Record<string, unknown>;
  if (typeof spot !== "number" || !Number.isInteger(spot) || spot < 0 || spot >= SPOTS) return null;
  if (!among(STAMPS, stamp) || !among(PAINTS, paint) || !among(PAINTS, blend) || !FILLS.includes(fill as Fill) || !BACKS.includes(back as Back)) return null;
  if (typeof initials !== "string" || tidy(initials) !== initials || rude(initials)) return null;
  return { spot, stamp: stamp as Stamp, paint: paint as Paint, blend: blend as Paint, fill: fill as Fill, back: back as Back, initials };
}
