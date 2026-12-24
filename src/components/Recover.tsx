import { Component, type ReactNode } from "react";

const TRIED = "reloaded-after-fault";
/** A part of the site that was replaced by a newer one while this tab was open. Loading the page again fetches the new one. */
const stale = (e: unknown) => /dynamically imported module|module script failed|error loading dynamically|Failed to fetch|ChunkLoadError/i.test(String((e as Error)?.message ?? e));

/** Catches anything that breaks while drawing a page, so the visitor gets a way back and never a blank screen. */
export default class Recover extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  componentDidCatch(e: unknown) {
    console.error(e);
    // Caught here, it would never reach the watcher that reports errors, so pass it on.
    dispatchEvent(new ErrorEvent("error", { error: e, message: String((e as Error)?.message ?? e) }));
    // An out-of-date tab mends itself, once. The mark stops it going round in circles if that doesn't help.
    try {
      if (stale(e) && !sessionStorage.getItem(TRIED)) { sessionStorage.setItem(TRIED, "yes"); location.reload(); }
    } catch { /* Without storage the button below does the same job. */ }
  }
  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <main role="alert" className="fixed inset-0 grid place-content-center justify-items-center gap-5 bg-[#1b1420] p-6 text-center text-[#fff3e4]">
        <h1 className="text-3xl font-semibold">Something broke on this page.</h1>
        <p className="max-w-md text-[#d8c8b8]">Loading it again usually fixes it.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" className="min-h-12 bg-[#ffb45c] px-5 font-semibold text-[#21130c]" onClick={() => location.reload()}>Load it again</button>
          <a className="grid min-h-12 place-content-center border-2 border-[#ffb45c] px-5 font-semibold" href="/?site">Go to the regular site</a>
        </div>
      </main>
    );
  }
}
