// The painted wall in the old quarter: what a mark can be and where it can go. The backend checks marks with this same file.

/** The wall is a grid of spots, each holding one mark. */
export const WALL = { cols: 14, rows: 5 };
export const SPOTS = WALL.cols * WALL.rows;

export const PAINTS = { coral: "#ff6f5a", amber: "#ffc04a", lime: "#a6e34f", mint: "#5fe8b0", cyan: "#62dcf2", blue: "#7f9bff", violet: "#c58bff", pink: "#ff8ac6" };
export type Paint = keyof typeof PAINTS;

/** Eleven by eleven dots each. */
export const STAMPS = {
  heart: ["...........", ".xxx...xxx.", "xxxxx.xxxxx", "xxxxxxxxxxx", "xxxxxxxxxxx", "xxxxxxxxxxx", ".xxxxxxxxx.", "..xxxxxxx..", "...xxxxx...", "....xxx....", ".....x....."],
  star: [".....x.....", ".....x.....", "....xxx....", "....xxx....", "xxxxxxxxxxx", ".xxxxxxxxx.", "..xxxxxxx..", "..xxxxxxx..", ".xxxx.xxxx.", ".xx.....xx.", "x.........x"],
  bolt: ["......xxxx.", ".....xxxx..", "....xxxx...", "...xxxx....", "..xxxxxxxx.", ".xxxxxxxx..", "....xxxx...", "...xxxx....", "..xxx......", ".xx........", "x.........."],
  smile: ["...xxxxx...", ".xx.....xx.", ".x.......x.", "x..x...x..x", "x..x...x..x", "x.........x", "x.x.....x.x", "x..xxxxx..x", ".x.......x.", ".xx.....xx.", "...xxxxx..."],
  crown: ["...........", "x....x....x", "xx..xxx..xx", "xxx.xxx.xxx", "xxxxxxxxxxx", "xxxxxxxxxxx", "xxxxxxxxxxx", ".xxxxxxxxx.", "...........", ".xxxxxxxxx.", ".xxxxxxxxx."],
  rocket: [".....x.....", "....xxx....", "...xxxxx...", "...xx.xx...", "...xx.xx...", "...xxxxx...", "...xxxxx...", "..xxxxxxx..", ".xxxxxxxxx.", ".xx.xxx.xx.", ".....x....."],
  cat: [".x.......x.", ".xx.....xx.", ".xxxxxxxxx.", ".xxxxxxxxx.", "xxx.xxx.xxx", "xxx.xxx.xxx", "xxxxxxxxxxx", "xxxxx.xxxxx", ".xxx.x.xxx.", "..xxxxxxx..", "...xxxxx..."],
  ghost: ["...xxxxx...", "..xxxxxxx..", ".xxxxxxxxx.", ".xx..x..xx.", ".xx..x..xx.", ".xxxxxxxxx.", ".xxxxxxxxx.", ".xxxxxxxxx.", ".xxxxxxxxx.", ".xxx.x.xxx.", ".x...x...x."],
  flower: ["....xxx....", "...xxxxx...", ".xx.xxx.xx.", "xxxx.x.xxxx", "xxxxx.xxxxx", "xxxx.x.xxxx", ".xx.xxx.xx.", "...xxxxx...", "....xxx....", ".....x.....", "....xx....."],
  wave: ["...........", "...xxxx....", ".xxxxxxx...", ".xx...xxx..", "xx.....xx..", "xx...xxxx..", "xx....xx...", "xxx........", "xxxxx....xx", "xxxxxxxxxxx", ".xxxxxxxxx."],
};
export type Stamp = keyof typeof STAMPS;

export type Mark = { spot: number; stamp: Stamp; paint: Paint; initials: string };

/** Three letters can still be rude. Anything here can't go on the wall, on its own or as part of a set of three. */
const RUDE = ["ASS", "AZZ", "BJ", "CNT", "COC", "COK", "COX", "CUM", "CUK", "DIC", "DIK", "DIX", "FAG", "FAP", "FCK", "FUC", "FUK", "FUX", "FKU", "FU", "GAY", "GTF", "HOE", "JAP", "JEW", "JIZ", "KKK", "KKE", "KUM", "KYS", "NGA", "NGR", "NIG", "NZI", "PIS", "PUS", "RAP", "SEX", "SHT", "SS", "STD", "SUK", "TIT", "TWT", "VAG", "WTF", "XXX"];
/** Initials as they'd be painted: up to three capital letters. */
export const tidy = (text: string) => text.normalize("NFD").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3);
export const rude = (initials: string) => RUDE.some((r) => (r.length === 3 ? initials === r : initials.includes(r)));

const among = (list: object, key: unknown) => typeof key === "string" && Object.keys(list).includes(key);
/** The mark in some untrusted data, or null if it isn't one that can go on the wall. */
export function readMark(from: unknown): Mark | null {
  if (typeof from !== "object" || !from) return null;
  const { spot, stamp, paint, initials } = from as Record<string, unknown>;
  if (typeof spot !== "number" || !Number.isInteger(spot) || spot < 0 || spot >= SPOTS) return null;
  if (!among(STAMPS, stamp) || !among(PAINTS, paint)) return null;
  if (typeof initials !== "string" || !initials || tidy(initials) !== initials || rude(initials)) return null;
  return { spot, stamp: stamp as Stamp, paint: paint as Paint, initials };
}
