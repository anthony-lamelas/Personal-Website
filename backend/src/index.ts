import { SPOTS, readMark } from "../../src/city/marks";

type Env = { DB: D1Database; /** Set up in wrangler.toml. */ FLOOD?: RateLimit };

const SITES = /^(https:\/\/(www\.)?anthonylamelas\.com|http:\/\/localhost:\d+)$/;
const ID = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/;
/** How often one network can do something in a day. High enough for an office or a campus, low enough to stop a script. */
const LIMITS = { visit: 20, mark: 10, change: 60, error: 30 };
/** Once the wall is full, a new mark can only go over one of its oldest few, and only so many get covered in a day. Nobody can wipe it. */
const OLDEST = 5, COVERED = 5;
/** Programs that read pages for search engines, link previews and tests. They aren't visitors. */
const ROBOT = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|embedly|whatsapp|telegram|discord|slack|skype|curl|wget|python|java\/|axios|node-fetch|undici|go-http|okhttp|phantom|puppeteer|playwright|selenium|scrapy|monitor|uptime|pingdom|gtmetrix/i;

class Refused extends Error {
  constructor(public status: number, public code: string) { super(code); }
}

/** The part of an address that one home or office shares: all of the short kind, the first half of the long kind however it's written. */
function block(ip: string) {
  if (!ip.includes(":")) return ip;
  const [head, tail] = ip.split("::").map((part) => (part ? part.split(":") : []));
  const groups = tail ? [...head, ...Array(Math.max(0, 8 - head.length - tail.length)).fill("0"), ...tail] : head;
  return groups.slice(0, 4).map((g) => parseInt(g, 16).toString(16)).join(":");
}

const today = () => new Date().toISOString().slice(0, 10);
/** Something that can only happen so often in a day. Checked and counted in one step, so a burst can't slip past the limit. */
const turns = (env: Env, who: string, what: string, limit: number, day = today()) => ({
  take: async () => (await env.DB.prepare("INSERT INTO networks VALUES (?, ?, ?, 1) ON CONFLICT DO UPDATE SET times = times + 1 WHERE times < ?").bind(day, who, what, limit).run()).meta.changes > 0,
  /** Hands a turn back when nothing came of it. */
  giveBack: () => env.DB.prepare("UPDATE networks SET times = times - 1 WHERE day = ? AND who = ? AND what = ? AND times > 0").bind(day, who, what).run(),
});

/** Today's salt, kept while this copy of the backend is running so it's only looked up once. */
let salted: { day: string; salt: string } | undefined;
async function saltFor(env: Env, day: string) {
  if (salted?.day === day) return salted.salt;
  // Whoever starts a new day also clears out the days before it.
  if ((await env.DB.prepare("INSERT OR IGNORE INTO salts VALUES (?, ?)").bind(day, crypto.randomUUID()).run()).meta.changes) await env.DB.batch([env.DB.prepare("DELETE FROM networks WHERE day < ?").bind(day), env.DB.prepare("DELETE FROM salts WHERE day < ?").bind(day)]);
  const salt = (await env.DB.prepare("SELECT salt FROM salts WHERE day = ?").bind(day).first<string>("salt"))!;
  salted = { day, salt };
  return salt;
}

/** One network today, as a hash that means nothing once the day's salt is gone. Addresses are never stored. */
async function network(env: Env, req: Request, what: keyof typeof LIMITS) {
  const day = today(), ip = req.headers.get("cf-connecting-ip") ?? "";
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${await saltFor(env, day)} ${block(ip)}`));
  return turns(env, [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join(""), what, LIMITS[what], day);
}

/** The count, remembered for a few seconds, so a flood of readers costs the database next to nothing. */
let counted: { n: number; until: number } | undefined;
async function total(env: Env, sure = false) {
  if (sure || !counted || counted.until < Date.now()) counted = { n: (await env.DB.prepare("SELECT MAX(n) AS n FROM visitors").first<number>("n")) ?? 0, until: Date.now() + 10_000 };
  return counted.n;
}

function readId({ id }: Record<string, unknown>) {
  if (typeof id !== "string" || !ID.test(id)) throw new Refused(400, "bad-id");
  return id;
}

/** Tells a browser which visitor it is, and counts it the first time somebody does something in it. One that only loads a page isn't counted, as most of those are robots that don't say so. */
async function visit(env: Env, req: Request, body: Record<string, unknown>) {
  const id = readId(body);
  const find = () => env.DB.prepare("SELECT n FROM visitors WHERE id = ?").bind(id).first<number>("n");
  let number = await find(), fresh = false;
  if (number === null && body.acted === true && !ROBOT.test(req.headers.get("user-agent") ?? "bot")) {
    const net = await network(env, req, "visit");
    if (await net.take()) {
      // Written so that a browser already counted doesn't use up a number.
      fresh = (await env.DB.prepare("INSERT INTO visitors (id, at) SELECT ?1, ?2 WHERE NOT EXISTS (SELECT 1 FROM visitors WHERE id = ?1)").bind(id, Date.now()).run()).meta.changes > 0;
      if (!fresh) await net.giveBack();
      number = await find();
    }
  }
  return { count: await total(env, fresh), number, fresh };
}

const markOf = (env: Env, id: string) => env.DB.prepare("SELECT spot FROM marks WHERE visitor = ?").bind(id).first<number>("spot");
const covering = (env: Env) => turns(env, "everyone", "cover", COVERED);
/** Everything on the wall, which spot is this visitor's own, and which spots a new mark may go over: none until the wall is full or once enough have been covered today. Nobody is told whose the others are. */
async function wall(env: Env, id: string) {
  const [marks, oldest, covered] = await env.DB.batch<Record<string, unknown>>([
    env.DB.prepare("SELECT spot, stamp, paint, blend, fill, back, initials FROM marks ORDER BY spot"),
    env.DB.prepare("SELECT spot FROM marks ORDER BY at, spot LIMIT ?").bind(OLDEST),
    env.DB.prepare("SELECT times FROM networks WHERE day = ? AND who = 'everyone' AND what = 'cover'").bind(today()),
  ]);
  const open = marks.results.length >= SPOTS && ((covered.results[0]?.times as number) ?? 0) < COVERED;
  return { marks: marks.results, mine: await markOf(env, id), over: open ? oldest.results.map((r) => r.spot) : [] };
}

/** Paints a visitor's one mark, or changes the one they have. Taken spots stay as they are until the whole wall is covered; after that, a new mark can go over one of the oldest. */
async function paint(env: Env, req: Request, body: Record<string, unknown>) {
  const id = readId(body), mark = readMark(body);
  if (!mark) throw new Refused(400, "bad-mark");
  const { spot, stamp, paint, blend, fill, back, initials } = mark, again = (await markOf(env, id)) !== null;
  const over = !again && (await env.DB.prepare("SELECT 1 AS there FROM marks WHERE spot = ?").bind(spot).first("there")) !== null;
  const net = await network(env, req, again ? "change" : "mark"), cover = covering(env);
  if (!(await net.take())) throw new Refused(429, "busy");
  if (over && !(await cover.take())) {
    await net.giveBack();
    throw new Refused(409, "taken");
  }
  // A changed mark can only move to an empty spot, so nobody can work their way along a full wall wiping it.
  const done = again
    ? await env.DB.prepare("UPDATE OR IGNORE marks SET spot = ?, stamp = ?, paint = ?, blend = ?, fill = ?, back = ?, initials = ?, at = ? WHERE visitor = ?").bind(spot, stamp, paint, blend, fill, back, initials, Date.now(), id).run()
    : await env.DB.prepare(`
      INSERT INTO marks (spot, stamp, paint, blend, fill, back, initials, visitor, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (spot) DO UPDATE SET stamp = excluded.stamp, paint = excluded.paint, blend = excluded.blend, fill = excluded.fill, back = excluded.back, initials = excluded.initials, visitor = excluded.visitor, at = excluded.at
      WHERE ? AND (SELECT COUNT(*) FROM marks) >= ? AND marks.spot IN (SELECT spot FROM marks ORDER BY at, spot LIMIT ?)`).bind(spot, stamp, paint, blend, fill, back, initials, id, Date.now(), over ? 1 : 0, SPOTS, OLDEST).run();
  if (!done.meta.changes) {
    await net.giveBack();
    if (over) await cover.giveBack();
    throw new Refused(409, "taken");
  }
  return wall(env, id);
}

/** Takes a visitor's own mark off the wall. Nothing is kept of it, and asking twice does no harm. */
async function remove(env: Env, body: Record<string, unknown>) {
  const id = readId(body);
  await env.DB.prepare("DELETE FROM marks WHERE visitor = ?").bind(id).run();
  return wall(env, id);
}

/** Writes an error from a visitor's browser into the logs, beside the backend's own, where it counts as a failure. Nothing is stored. */
async function browserError(env: Env, req: Request, body: Record<string, unknown>) {
  const text = (said: unknown, most: number) => (typeof said === "string" ? said.slice(0, most) : "");
  const message = text(body.message, 300);
  if (!message) throw new Refused(400, "bad-error");
  if (!(await (await network(env, req, "error")).take())) throw new Refused(429, "busy");
  console.error({ from: "browser", message, stack: text(body.stack, 2500), page: text(body.page, 200) });
  return {};
}

async function readBody(req: Request, most = 500) {
  const text = await req.text();
  if (text.length > most) throw new Refused(413, "too-long");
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
    case "POST /errors": return browserError(env, req, await readBody(req, 4000));
  }
  throw new Refused(404, "nothing-here");
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get("origin") ?? "", ours = SITES.test(origin);
    const headers: Record<string, string> = { vary: "origin", "cache-control": "no-store", ...(ours && { "access-control-allow-origin": origin, "access-control-allow-headers": "content-type", "access-control-max-age": "86400" }) };
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
    // One network asking far more often than people do is turned away before it costs anything. Cloudflare keeps this count itself, for a minute.
    if (env.FLOOD && !(await env.FLOOD.limit({ key: block(req.headers.get("cf-connecting-ip") ?? "") })).success) return Response.json({ error: "slow-down" }, { status: 429, headers: { ...headers, "retry-after": "60" } });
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
