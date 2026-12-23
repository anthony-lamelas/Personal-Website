import { createContext } from "react";

/** Whether the start screen is up, so the page under it can hold off on heavy pictures. */
export const StartOpen = createContext(false);

const KEY = "start-screen";
/** How far this visit has got: nothing yet, the arrival has played, or the regular site was chosen. */
export type Visit = "new" | "played" | "site";

let kept: Visit = "new";
export function visit(): Visit {
  try { kept = (sessionStorage.getItem(KEY) as Visit | null) ?? kept; } catch { /* Storage can be refused; the page then remembers by itself. */ }
  return kept;
}
export function setVisit(to: Visit) {
  kept = to;
  try { sessionStorage.setItem(KEY, to); } catch { /* As above. */ }
}

/** Where links that mean the regular site itself should point, so they skip the start screen. */
export const SITE = "/?site";

export type Sky = "day" | "sunset" | "night";
/** Which picture of the city matches the clock, as the city itself follows it. */
export const skyAt = (hour: number): Sky => (hour >= 8 && hour < 16.5 ? "day" : hour >= 5.5 && hour < 19.4 ? "sunset" : "night");
export const skyNow = () => { const d = new Date(); return skyAt(d.getHours() + d.getMinutes() / 60); };
/** The haze flown through on the way down, which also covers the city while it gets ready. */
export const HAZE: Record<Sky, string> = { day: "#cbe2ea", sunset: "#f3a87c", night: "#31366f" };

/** Fetches the city early so it opens quickly. */
export const loadCity = () => import("@/pages/City");
