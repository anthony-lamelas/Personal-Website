import { SPOTS, readMark } from "../../src/city/marks";

type Env = { DB: D1Database };

const SITES = /^(https:\/\/(www\.)?anthonylamelas\.com|http:\/\/localhost:\d+)$/;
const ID = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/;
/** How often one network can do something in a day. High enough for an office or a campus, low enough to stop a script. */
const LIMITS = { visit: 20, mark: 10, change: 60 };

class Refused extends Error {
  constructor(public status: number, public code: string) { super(code); }
}

/** One network today, as a hash that means nothing once the day's salt is gone. Addresses are never stored. */
async function network(env: Env, req: Request, what: keyof typeof LIMITS) {
  const day = new Date().toISOString().slice(0, 10), ip = req.headers.get("cf-connecting-ip") ?? "";
  // One home gets a whole block of the longer kind of address.
  const block = ip.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip;
  await env.DB.prepare("INSERT OR IGNORE INTO salts VALUES (?, ?)").bind(day, crypto.randomUUID()).run();
  const salt = await env.DB.prepare("SELECT salt FROM salts WHERE day = ?").bind(day).first<string>("salt");
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt} ${block}`));
  const who = [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
  const times = await env.DB.prepare("SELECT times FROM networks WHERE day = ? AND who = ? AND what = ?").bind(day, who, what).first<number>("times");
  return {
    full: (times ?? 0) >= LIMITS[what],
    count: () => env.DB.batch([
      env.DB.prepare("INSERT INTO networks VALUES (?, ?, ?, 1) ON CONFLICT DO UPDATE SET times = times + 1").bind(day, who, what),
      env.DB.prepare("DELETE FROM networks WHERE day < ?").bind(day),
      env.DB.prepare("DELETE FROM salts WHERE day < ?").bind(day),
    ]),
  };
}

const total = async (env: Env) => (await env.DB.prepare("SELECT MAX(n) AS n FROM visitors").first<number>("n")) ?? 0;

function readId({ id }: Record<string, unknown>) {
  if (typeof id !== "string" || !ID.test(id)) throw new Refused(400, "bad-id");
  return id;
}

/** Counts a browser the first time it's seen, and tells it which visitor it is. */
async function visit(env: Env, req: Request, body: Record<string, unknown>) {
  const id = readId(body);
  const find = () => env.DB.prepare("SELECT n FROM visitors WHERE id = ?").bind(id).first<number>("n");
  let number = await find(), fresh = false;
  if (number === null) {
    const net = await network(env, req, "visit");
    if (!net.full) {
      fresh = (await env.DB.prepare("INSERT OR IGNORE INTO visitors (id, at) VALUES (?, ?)").bind(id, Date.now()).run()).meta.changes > 0;
      if (fresh) await net.count();
      number = await find();
    }
  }
  return { count: await total(env), number, fresh };
}

const markOf = (env: Env, id: string) => env.DB.prepare("SELECT spot FROM marks WHERE visitor = ?").bind(id).first<number>("spot");
/** Everything on the wall, and which spot is this visitor's own. Nobody is told whose the others are. */
const wall = async (env: Env, id: string) => ({ marks: (await env.DB.prepare("SELECT spot, stamp, paint, blend, fill, back, initials FROM marks ORDER BY spot").all()).results, mine: await markOf(env, id) });

/** Paints a visitor's one mark, or changes the one they have. Taken spots stay as they are until the whole wall is covered; after that, new marks go over old ones. */
async function paint(env: Env, req: Request, body: Record<string, unknown>) {
  const id = readId(body), mark = readMark(body);
  if (!mark) throw new Refused(400, "bad-mark");
  const { spot, stamp, paint, blend, fill, back, initials } = mark, again = (await markOf(env, id)) !== null;
  const net = await network(env, req, again ? "change" : "mark");
  if (net.full) throw new Refused(429, "busy");
  // A changed mark can only move to an empty spot, so nobody can work their way along a full wall wiping it.
  const done = again
    ? await env.DB.prepare("UPDATE OR IGNORE marks SET spot = ?, stamp = ?, paint = ?, blend = ?, fill = ?, back = ?, initials = ?, at = ? WHERE visitor = ?").bind(spot, stamp, paint, blend, fill, back, initials, Date.now(), id).run()
    : await env.DB.prepare(`
      INSERT INTO marks (spot, stamp, paint, blend, fill, back, initials, visitor, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (spot) DO UPDATE SET stamp = excluded.stamp, paint = excluded.paint, blend = excluded.blend, fill = excluded.fill, back = excluded.back, initials = excluded.initials, visitor = excluded.visitor, at = excluded.at
      WHERE (SELECT COUNT(*) FROM marks) >= ?`).bind(spot, stamp, paint, blend, fill, back, initials, id, Date.now(), SPOTS).run();
  if (!done.meta.changes) throw new Refused(409, "taken");
  await net.count();
  return wall(env, id);
}

/** Takes a visitor's own mark off the wall. Nothing is kept of it, and asking twice does no harm. */
async function remove(env: Env, body: Record<string, unknown>) {
  const id = readId(body);
  await env.DB.prepare("DELETE FROM marks WHERE visitor = ?").bind(id).run();
  return wall(env, id);
}

async function readBody(req: Request) {
  const text = await req.text();
  if (text.length > 500) throw new Refused(413, "too-long");
  try {
    const body: unknown = JSON.parse(text);
    if (typeof body === "object" && body) return body as Record<string, unknown>;
  } catch { /* Refused below. */ }
  throw new Refused(400, "bad-body");
}

async function answer(env: Env, req: Request) {
  switch (`${req.method} ${new URL(req.url).pathname}`) {
    case "GET /visits": return { count: await total(env), number: null, fresh: false };
    case "POST /visits": return visit(env, req, await readBody(req));
    case "POST /wall": return wall(env, readId(await readBody(req)));
    case "POST /marks": return paint(env, req, await readBody(req));
    case "POST /marks/remove": return remove(env, await readBody(req));
  }
  throw new Refused(404, "nothing-here");
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get("origin") ?? "", ours = SITES.test(origin);
    const headers: Record<string, string> = { vary: "origin", "cache-control": "no-store", ...(ours && { "access-control-allow-origin": origin, "access-control-allow-headers": "content-type" }) };
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (req.method === "POST" && !ours) return Response.json({ error: "not-from-here" }, { status: 403, headers });
    try {
      return Response.json(await answer(env, req), { headers });
    } catch (e) {
      if (e instanceof Refused) return Response.json({ error: e.code }, { status: e.status, headers });
      console.error(e);
      return Response.json({ error: "broken" }, { status: 500, headers });
    }
  },
} satisfies ExportedHandler<Env>;
