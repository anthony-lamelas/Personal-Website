// The shape of a speeder trip. No rendering in here, so it can be tested on its own.
export const COME = 0.95, HOP = 0.36, AWAY = 1.3;
/** Seconds in the air for a trip this long. */
export const airTime = (metres: number) => Math.min(2.8, Math.max(1.25, 1 + metres / 100));
const smooth = (f: number) => f * f * f * (f * (f * 6 - 15) + 10);
/** Share of the way covered, and height above a straight line between the ends, at a share `f` of the time. */
export function arc(f: number, metres: number) {
  const along = smooth(Math.min(1, Math.max(0, f)));
  return { along, up: Math.min(19, 5 + metres * 0.13) * (1 - (2 * along - 1) ** 4) };
}
