import * as THREE from "three";
import { SIDES, facing } from "./facing";
import { Kit, glow } from "./toon";
import { ALWAYS } from "./lighting";

// Capital letters on a 5 by 7 grid, one number per row, for signs built out of glowing blocks.
const ROWS: Record<string, string> = {
  A: "0E11111F111111", B: "1E11111E11111E", C: "0E11101010110E", D: "1E11111111111E", E: "1F10101E10101F", F: "1F10101E101010", G: "0E11101711110F",
  H: "1111111F111111", I: "0E04040404040E", J: "0702020202120C", K: "11121418141211", L: "1010101010101F", M: "111B1515111111", N: "11191513111111",
  O: "0E11111111110E", P: "1E11111E101010", Q: "0E11111115120D", R: "1E11111E141211", S: "0F10100E01011E", T: "1F040404040404", U: "1111111111110E",
  V: "11111111110A04", W: "11111115151B11", X: "11110A040A1111", Y: "11110A04040404", Z: "1F01020408101F",
  0: "0E11131519110E", 1: "040C040404040E", 2: "0E11010608101F", 3: "1F02040201110E", 4: "02060A121F0202", 5: "1F101E0101110E", 6: "0608101E11110E",
  7: "1F010204080808", 8: "0E11110E11110E", 9: "0E11110F01020C", "-": "0000001F000000", ":": "000C0C000C0C00", ".": "00000000000606", $: "040F140E051E04", "'": "0C040800000000",
};
/** Dots across the longest line of a text, with one empty column between letters. */
export const dotsWide = (text: string) => Math.max(...text.split("\n").map((t) => t.length * 6 - 1));
/** Dots down a text, with two empty rows between lines. */
export const dotsTall = (text: string) => text.split("\n").length * 9 - 2;

/** Horizontal runs of dots: column, row and length. */
export function* runs(text: string) {
  for (let n = 0; n < text.length; n++) {
    const code = ROWS[text[n]];
    if (!code) continue;
    for (let y = 0; y < 7; y++) {
      const bits = parseInt(code.slice(y * 2, y * 2 + 2), 16);
      for (let x = 0; x < 5; x++) {
        if (!(bits & (16 >> x))) continue;
        let l = 1;
        while (x + l < 5 && bits & (16 >> (x + l))) l++;
        yield [n * 6 + x, y, l] as const;
        x += l;
      }
    }
  }
}

/** Raised letters centred on a point, facing +z, or +x when `side` is set. `dot` is the size of one dot in metres. Each line break starts a new line below. */
export function letters(k: Kit, text: string, x: number, y: number, z: number, dot: number, color: number, side = false) {
  const lines = text.split("\n");
  if (lines.length > 1) return lines.forEach((line, i) => letters(k, line, x, y + ((lines.length - 1) / 2 - i) * 9 * dot, z, dot, color, side));
  const W = dotsWide(text);
  for (const [cx, cy, l] of runs(text)) {
    const a = (cx + l / 2 - W / 2) * dot, up = y + (3 - cy) * dot;
    if (side) k.box(dot, dot, l * dot, color, { at: [x, up, z - a] });
    else k.box(l * dot, dot, dot, color, { at: [x + a, up, z] });
  }
}

/** Glowing material that is only drawn while the camera is on one of the given sides, for signs that would otherwise show through or read backwards. */
export function sided(seen: (side: (typeof SIDES)[number]) => boolean) {
  const m = glow(ALWAYS, 0xffffff, { vertexColors: true }), before = m.onBeforeCompile, show = { value: new THREE.Vector4(...SIDES.map((s) => (seen(s) ? 1 : 0))) };
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    Object.assign(s.uniforms, { facing, show });
    s.vertexShader = "uniform vec4 facing, show;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed *= step(.49, dot(facing, show));");
  };
  m.customProgramCacheKey = () => "sided";
  return m;
}

/** Letters standing on a roof with nothing behind them. A second set is swapped in when the view is turned, so they never read backwards. */
export function roofLetters(text: string, x: number, y: number, z: number, dot: number, color: number) {
  const group = new THREE.Group();
  for (const front of [true, false]) {
    const k = new Kit();
    letters(k, text, 0, 0, 0, dot, color);
    const mesh = new THREE.Mesh(k.geometry(), sided((s) => s[1] > 0 === front));
    mesh.position.set(x, y, z);
    if (!front) mesh.rotation.y = Math.PI;
    group.add(mesh);
  }
  return group;
}

/** The same letters on a canvas, from their top left corner. */
export function drawLetters(c: CanvasRenderingContext2D, text: string, x: number, y: number, dot: number, color: string) {
  c.fillStyle = color;
  for (const [cx, cy, l] of runs(text)) c.fillRect(x + cx * dot, y + cy * dot, l * dot, dot);
}
