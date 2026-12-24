import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const reply = (body: unknown, ok = true) => ({ ok, json: async () => body }) as Response;
/** A fresh page load. The browser's storage is kept. */
const open = async (backend = "http://backend.test") => {
  vi.resetModules();
  vi.stubEnv("VITE_BACKEND", backend);
  return import("../backend");
};

describe("counting visitors", () => {
  const fetch = vi.fn();
  beforeEach(() => { localStorage.clear(); fetch.mockReset().mockResolvedValue(reply({ count: 3, number: 3, fresh: true })); vi.stubGlobal("fetch", fetch); });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); history.replaceState(null, "", "/"); });
  const sent = () => fetch.mock.calls.map(([, init]) => init.body && JSON.parse(init.body).id);

  it("asks once per page, and is the same visitor next time", async () => {
    const first = await open();
    await Promise.all([first.visitors(), first.visitors()]);
    await (await open()).visitors();
    expect(sent()).toHaveLength(2);
    expect(sent()[0]).toBe(sent()[1]);
  });

  it("never counts a browser that has opened the site with ?uncounted", async () => {
    history.replaceState(null, "", "/?uncounted");
    await (await open()).visitors();
    history.replaceState(null, "", "/");
    await (await open()).visitors();
    expect(sent()).toEqual([undefined, undefined]);
  });

  it("carries on without a backend", async () => {
    expect(await (await open("")).visitors()).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
    fetch.mockRejectedValue(new TypeError("offline"));
    expect(await (await open()).visitors()).toBeNull();
  });

  const mark = { spot: 1, stamp: "cat", paint: "mint", blend: "pink", fill: "fade", back: "none", initials: "AL" } as const;
  it("passes on why a mark was turned down", async () => {
    fetch.mockResolvedValue(reply({ error: "taken" }, false));
    await expect((await open()).paintMark(mark)).rejects.toThrow("taken");
  });

  it("leaves out marks it can't draw", async () => {
    fetch.mockResolvedValue(reply({ marks: [mark, { ...mark, spot: 2, stamp: "dodo" }], mine: 1 }));
    expect(await (await open()).loadWall()).toEqual({ marks: [mark], mine: 1, over: null });
  });

  it("passes on which spots a new mark may go over", async () => {
    fetch.mockResolvedValue(reply({ marks: [mark], mine: null, over: [4, "x", 9] }));
    expect((await (await open()).loadWall()).over).toEqual([4, 9]);
  });

  it("removes a mark as the visitor who painted it", async () => {
    fetch.mockResolvedValue(reply({ marks: [], mine: null }));
    const site = await open();
    await site.paintMark(mark);
    expect(await site.removeMark()).toEqual({ marks: [], mine: null, over: null });
    expect(fetch.mock.calls[1][0]).toBe("http://backend.test/marks/remove");
    expect(sent()[1]).toBe(sent()[0]);
  });

  it("doesn't count a browser that can't keep its name, as it would be somebody new on every page", async () => {
    const refuse = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("refused"); });
    await (await open()).visitors();
    await (await open()).visitors();
    refuse.mockRestore();
    expect(sent()).toEqual([undefined, undefined]);
  });

  it("leaves out marks it can't draw", async () => {
    const mine = { spot: 1, stamp: "cat", paint: "mint", blend: "pink", fill: "fade", back: "glow", initials: "AL" };
    fetch.mockResolvedValue(reply({ marks: [mine, { ...mine, spot: 2, stamp: "from-a-newer-site" }, null], mine: 1 }));
    expect(await (await open()).loadWall()).toEqual({ marks: [mine], mine: 1, over: null });
  });
});
