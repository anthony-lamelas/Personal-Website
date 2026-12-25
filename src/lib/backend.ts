import { readMark, type Mark } from "@/city/marks";

// Everything that needs the backend: counting visitors, the painted wall and reporting errors. The code for it is in /backend.
// The site works without it; the city then leaves these things out.

/** Where the backend runs once it's deployed. */
const LIVE = "https://city-backend.city-backend.workers.dev";
const { DEV, MODE } = import.meta.env;
export const BACKEND: string = import.meta.env.VITE_BACKEND ?? (MODE === "test" ? "" : DEV ? "http://localhost:8787" : LIVE);

export type Visitors = { /** How many there have been. */ count: number; /** Which one this is, unless they aren't counted. */ number: number | null; /** Just counted for the first time. */ fresh: boolean };

/** Why the backend said no, in its own short code. */
export class Refused extends Error {}

async function call<T>(path: string, body?: object): Promise<T> {
  if (!BACKEND) throw new Refused("off");
  const res = await fetch(`${BACKEND}${path}`, { ...(body && { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }), signal: AbortSignal.timeout(12_000) });
  const said = await res.json();
  if (!res.ok) throw new Refused(said.error ?? "broken");
  return said;
}

const WHO = "visitor-id", SKIP = "visitor-uncounted";
let spare: string | undefined;
/** Whether this browser can remember its name. One that can't would look like somebody new on every page. */
let remembers = true;
/** A random name for this browser, so coming back doesn't count twice. */
function browserId() {
  try {
    const kept = localStorage.getItem(WHO);
    if (kept) return kept;
    const id = (spare ??= crypto.randomUUID());
    localStorage.setItem(WHO, id);
    return id;
  } catch {
    remembers = false;
    return (spare ??= crypto.randomUUID());
  }
}

/** Browsers that aren't counted: robots, any that can't keep a name, and any that has opened the site once with ?uncounted on the end. */
function uncounted() {
  if (navigator.webdriver) return true;
  try {
    if (new URLSearchParams(location.search).has("uncounted")) localStorage.setItem(SKIP, "yes");
    return localStorage.getItem(SKIP) === "yes";
  } catch {
    return false;
  }
}

let asked: Promise<Visitors | null> | undefined;
/** How many there have been, and which one this is if it has been counted before. Doesn't count anyone. Null if the backend can't be reached. */
export const visitors = () => (asked ??= (async () => {
  const id = browserId();
  return uncounted() || !remembers ? call<Visitors>("/visits") : call<Visitors>("/visits", { id });
})().catch(() => null));

/** A tap or click, a key, or scrolling. Pages scroll by themselves too, so that goes by the wheel; a finger that scrolls has already touched down. "click" is for screen readers, which can press things without the rest. */
const ACTS = ["pointerdown", "keydown", "wheel", "click"];
const firstAct = () => new Promise<void>((done) => {
  const heard = new AbortController();
  for (const act of ACTS) addEventListener(act, () => { heard.abort(); done(); }, { capture: true, passive: true, signal: heard.signal });
});

let counting: Promise<Visitors | null> | undefined;
/** Counts this visitor once they do something, however often it's called. Most robots load a page and leave, so they never are. Null if there's nothing new to say, as when they were counted before. */
export const countVisitor = () => (counting ??= (async () => {
  const id = browserId();
  if (!BACKEND || uncounted() || !remembers) return null;
  // Listened for from the start, in case it comes before the backend has answered.
  const acted = firstAct();
  if ((await visitors())?.number) return null;
  await acted;
  return call<Visitors>("/visits", { id, acted: true });
})().catch(() => null));

/** Every mark on the painted wall, the spot this visitor's own is in, if they've painted, and the spots a new mark may go over once the wall is full. Null from a backend that doesn't say, which means any. */
export type Wall = { marks: Mark[]; mine: number | null; over: number[] | null };
/** Only marks this version of the site knows how to draw, so a wall painted by a newer one can't break it. */
const ask = async (path: string, body?: object): Promise<Wall> => {
  const { marks, mine, over } = await call<Wall>(path, { ...body, id: browserId() });
  return { marks: (Array.isArray(marks) ? marks : []).flatMap((m) => readMark(m) ?? []), mine: typeof mine === "number" ? mine : null, over: Array.isArray(over) ? over.filter((s) => typeof s === "number") : null };
};
export const loadWall = () => ask("/wall");
/** Paints this visitor's mark, or swaps the one they have for this. */
export const paintMark = (mark: Mark) => ask("/marks", mark);
/** Takes this visitor's mark off the wall for good. */
export const removeMark = () => ask("/marks/remove");

/** Sends errors nothing caught to the backend, which logs them with its own. A page sends five at most, and none of them twice. */
export function watchErrors() {
  if (!BACKEND) return;
  const sent = new Set<string>();
  const report = (error: unknown) => {
    const { message = String(error), stack = "" } = error instanceof Error ? error : {};
    // "Script error." is all a browser says about a script from somewhere else, such as an extension.
    if (!message || message === "Script error." || sent.has(message) || sent.size >= 5) return;
    sent.add(message);
    const body = JSON.stringify({ message: message.slice(0, 300), stack: stack.slice(0, 2500), page: location.pathname });
    fetch(`${BACKEND}/errors`, { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true }).catch(() => {});
  };
  addEventListener("error", (e) => report(e.error ?? e.message));
  addEventListener("unhandledrejection", (e) => report(e.reason));
}
