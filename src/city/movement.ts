// Walking rules with no rendering in them, so they can be tested on their own.
export type Vec = { x: number; z: number };
export type Circle = { x: number; z: number; r: number };
export type Rect = { x0: number; x1: number; z0: number; z1: number };
export type Walkable = { circles: Circle[]; rects: Rect[] };
export type Obstacles = { circles: Circle[]; boxes: Rect[] };

export const WALK_SPEED = 3.4;
export const RUN_SPEED = 6.2;
export const PLAYER_RADIUS = 0.32;

/** Frame-rate independent easing: the share of the gap to close this frame. */
export const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

/** Speeds up quickly and stops a little quicker, so steps feel responsive but not robotic. */
export function steer(vel: Vec, wish: Vec, dt: number): Vec {
  const stopping = wish.x === 0 && wish.z === 0;
  const k = ease(stopping ? 16 : 11, dt);
  const x = vel.x + (wish.x - vel.x) * k;
  const z = vel.z + (wish.z - vel.z) * k;
  return stopping && Math.hypot(x, z) < 0.03 ? { x: 0, z: 0 } : { x, z };
}

/** Turns toward `to` along the shorter way round. */
export function turn(from: number, to: number, k: number) {
  const d = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + d * k;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

function pushOut(p: Vec, r: number, o: Obstacles): Vec {
  let { x, z } = p;
  for (const c of o.circles) {
    const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), min = r + c.r;
    if (d >= min) continue;
    if (d < 1e-6) { x = c.x + min; continue; }
    x = c.x + (dx / d) * min;
    z = c.z + (dz / d) * min;
  }
  for (const b of o.boxes) {
    const nx = clamp(x, b.x0, b.x1), nz = clamp(z, b.z0, b.z1);
    const dx = x - nx, dz = z - nz, d = Math.hypot(dx, dz);
    if (d >= r) continue;
    if (d > 1e-6) {
      x = nx + (dx / d) * r;
      z = nz + (dz / d) * r;
      continue;
    }
    // Centre is inside the box: leave by the nearest side.
    const out = [x - b.x0, b.x1 - x, z - b.z0, b.z1 - z];
    const side = out.indexOf(Math.min(...out));
    if (side === 0) x = b.x0 - r;
    else if (side === 1) x = b.x1 + r;
    else if (side === 2) z = b.z0 - r;
    else z = b.z1 + r;
  }
  return { x, z };
}

/** Keeps the point on the platforms, sliding along the nearest edge. */
function keepOn(p: Vec, r: number, w: Walkable): Vec {
  let best = p, bestD = Infinity;
  for (const c of w.circles) {
    const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), max = c.r - r;
    if (d <= max) return p;
    if (d - max < bestD) {
      bestD = d - max;
      best = { x: c.x + (dx / d) * max, z: c.z + (dz / d) * max };
    }
  }
  for (const b of w.rects) {
    const x = clamp(p.x, b.x0 + r, b.x1 - r), z = clamp(p.z, b.z0 + r, b.z1 - r);
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < 1e-9) return p;
    if (d < bestD) { bestD = d; best = { x, z }; }
  }
  return best;
}

export function resolve(p: Vec, r: number, walkable: Walkable, obstacles: Obstacles): Vec {
  let q = p;
  for (let i = 0; i < 3; i++) q = keepOn(pushOut(q, r, obstacles), r, walkable);
  return q;
}
