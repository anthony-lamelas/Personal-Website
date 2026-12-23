import { EGGS } from "./layout";

const KEY = "city-easter-eggs";

/** The easter eggs this visitor has found, kept between visits. */
export function savedFinds(): string[] {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(ids) ? EGGS.map((e) => e.id).filter((id) => ids.includes(id)) : [];
  } catch {
    return [];
  }
}

export function saveFinds(ids: string[]) {
  try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch { /* Private windows can refuse; the count then lasts one visit. */ }
}
