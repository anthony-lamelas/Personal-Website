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
  // The act lets go of any page still waiting for one, so it can't answer the next test's.
  afterEach(async () => { await act("click"); vi.unstubAllEnvs(); vi.unstubAllGlobals(); history.replaceState(null, "", "/"); });
  const bodies = () => fetch.mock.calls.map(([, init]) => init.body && JSON.parse(init.body));
  const sent = () => bodies().map((body) => body?.id);
  /** Something a person does, and whatever comes of it. */
  const act = async (type: string) => { window.dispatchEvent(new Event(type)); await settle(); };
  const settle = () => new Promise((done) => setTimeout(done));
  const stranger = () => fetch.mockResolvedValue(reply({ count: 3, number: null, fresh: false }));

  it.each(["pointerdown", "keydown", "wheel", "click"])("counts somebody new once they do something (%s)", async (type) => {
    stranger();
    const site = await open(), counted = site.countVisitor();
    await settle();
    expect(bodies()).toEqual([{ id: expect.any(String) }]);
    fetch.mockResolvedValue(reply({ count: 4, number: 4, fresh: true }));
    await act(type);
    expect(bodies()[1]).toEqual({ id: sent()[0], acted: true });
    expect(await counted).toEqual({ count: 4, number: 4, fresh: true });
    await act(type);
    await site.countVisitor();
    expect(sent()).toHaveLength(2);
  });

  it("doesn't count a page that only loads, even if it scrolls by itself", async () => {
    stranger();
    (await open()).countVisitor();
    await settle();
    await act("scroll");
    await act("mousemove");
    expect(bodies()).toEqual([{ id: expect.any(String) }]);
  });

  it("counts somebody who did something before the backend answered", async () => {
    let answer!: (r: Response) => void;
    fetch.mockReturnValueOnce(new Promise((done) => { answer = done; }));
    const counted = (await open()).countVisitor();
    await act("keydown");
    expect(sent()).toHaveLength(1);
    answer(reply({ count: 3, number: null, fresh: false }));
    expect(await counted).toEqual({ count: 3, number: 3, fresh: true });
    expect(bodies()[1]).toMatchObject({ acted: true });
  });

  it("knows somebody who was counted before without them doing anything", async () => {
    fetch.mockResolvedValue(reply({ count: 9, number: 3, fresh: false }));
    const site = await open();
    expect(await site.countVisitor()).toBeNull();
    expect((await site.visitors())?.number).toBe(3);
    await act("pointerdown");
    expect(bodies()).toEqual([{ id: expect.any(String) }]);
  });

  it("asks once per page, and is the same visitor next time", async () => {
    const first = await open();
    await Promise.all([first.visitors(), first.visitors()]);
    await (await open()).visitors();
    expect(sent()).toHaveLength(2);
    expect(sent()[0]).toBe(sent()[1]);
  });

  it("never counts a browser that has opened the site with ?uncounted", async () => {
    for (const address of ["/?uncounted", "/"]) {
      history.replaceState(null, "", address);
      const site = await open();
      await site.visitors();
      const counted = site.countVisitor();
      await act("pointerdown");
      expect(await counted).toBeNull();
    }
    expect(sent()).toEqual([undefined, undefined]);
  });

  it("carries on without a backend", async () => {
    const site = await open("");
    expect(await site.visitors()).toBeNull();
    expect(await site.countVisitor()).toBeNull();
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

describe("reporting errors", () => {
  const fetch = vi.fn();
  /** What a page listens for goes when the page does. */
  let listening: ReturnType<typeof vi.spyOn<Window, "addEventListener">>;
  beforeEach(() => { fetch.mockReset().mockResolvedValue(reply({})); vi.stubGlobal("fetch", fetch); listening = vi.spyOn(window, "addEventListener"); });
  afterEach(() => {
    for (const [type, listener] of listening.mock.calls) window.removeEventListener(type, listener);
    listening.mockRestore();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  /** Told to the page alone, so the test runner doesn't take the error for one of its own. */
  const tell = (type: string, event: object) => { for (const [heard, listener] of listening.mock.calls) if (heard === type) (listener as (e: object) => void)(event); };
  const fail = (error: unknown) => tell("error", { error });
  const sent = () => fetch.mock.calls.map(([, init]) => JSON.parse(init.body));

  it("sends an error nothing caught, once, with where it happened", async () => {
    (await open()).watchErrors();
    fail(new Error("no canvas"));
    fail(new Error("no canvas"));
    tell("unhandledrejection", { reason: new Error("no wall") });
    expect(fetch.mock.calls[0][0]).toBe("http://backend.test/errors");
    expect(sent().map((e) => e.message)).toEqual(["no canvas", "no wall"]);
    expect(sent()[0]).toMatchObject({ page: "/", stack: expect.stringContaining("no canvas") });
  });

  it("stops after a few, and says nothing about other people's scripts", async () => {
    (await open()).watchErrors();
    fail("Script error.");
    for (let n = 0; n < 8; n++) fail(new Error(`broken ${n}`));
    expect(sent()).toHaveLength(5);
  });

  it("stays quiet without a backend", async () => {
    (await open("")).watchErrors();
    fail(new Error("no canvas"));
    expect(fetch).not.toHaveBeenCalled();
  });
});
