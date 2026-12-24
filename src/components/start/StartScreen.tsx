import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Arrival } from "./arrival";
import { HAZE, loadCity, setVisit, skyNow, visit } from "./visit";
import "./start.css";

/** Letters, digits, Space, Enter, Escape and the arrows. */
const SKIPS = /^(.|Enter|Escape|Arrow\w+)$/;

/** The first thing a visitor sees: a short flight in, then a choice between the city and the regular site. */
const StartScreen = ({ onSite }: { onSite: () => void }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const first = useRef<HTMLAnchorElement>(null);
  const flight = useRef<Arrival | null>(null);
  const [sky] = useState(skyNow);
  const [still] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [stage, setStage] = useState<"flight" | "choose" | "city" | "site">(() => (still || visit() === "played" ? "choose" : "flight"));
  const [quick] = useState(stage === "choose");
  const go = useNavigate();

  useEffect(() => {
    const arrived = () => { setVisit("played"); setStage((s) => (s === "flight" ? "choose" : s)); };
    try {
      flight.current = new Arrival(canvas.current!, sky, still ? "still" : quick ? "there" : "fly", arrived);
    } catch {
      arrived();
    }
    return () => { flight.current?.dispose(); flight.current = null; };
  }, [sky, still, quick]);

  // A key or a tap during the flight skips it. Tab, the function keys and browser shortcuts are left alone.
  useEffect(() => {
    if (stage !== "flight") return;
    const stop = new AbortController(), skip = (e: Event) => { if (e instanceof KeyboardEvent && (e.metaKey || e.ctrlKey || e.altKey || !SKIPS.test(e.key))) return; e.preventDefault(); flight.current?.skip(); };
    window.addEventListener("keydown", skip, { signal: stop.signal });
    window.addEventListener("pointerdown", skip, { signal: stop.signal });
    return () => stop.abort();
  }, [stage]);

  useEffect(() => {
    if (stage !== "choose") return;
    first.current?.focus({ preventScroll: true });
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (connection?.saveData) return;
    const wait = window.setTimeout(() => loadCity().catch(() => { /* It loads again when it's opened. */ }), 900);
    return () => clearTimeout(wait);
  }, [stage]);

  const enterCity = useCallback((e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || !flight.current) return;
    e.preventDefault();
    setStage("city");
    flight.current.land(() => go("/city"));
  }, [go]);

  const site = () => { setVisit("site"); setStage("site"); window.setTimeout(onSite, still ? 0 : 420); };

  const arrows = (e: React.KeyboardEvent) => {
    if (!["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
    e.preventDefault();
    const all = [...e.currentTarget.querySelectorAll<HTMLElement>("a, button")], at = all.indexOf(document.activeElement as HTMLElement);
    all[(at + (e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : all.length - 1)) % all.length].focus();
  };

  return (
    <div className="start" data-stage={stage} data-quick={quick} style={{ background: quick ? HAZE[sky] : "#0a081a" }}>
      <canvas ref={canvas} aria-hidden="true" />
      <main className="start-front" hidden={stage === "flight"}>
        <h1>Anthony Lamelas</h1>
        <nav aria-label="Choose how to look around" onKeyDown={arrows}>
          <Link ref={first} to="/city" onClick={enterCity} className="start-choice start-city">
            <b>Enter the city</b>
            <span>Walk around my work in 3D</span>
          </Link>
          <button type="button" onClick={site} className="start-choice">
            <b>Regular website</b>
            <span>My projects and experience</span>
          </button>
        </nav>
      </main>
    </div>
  );
};

export default StartScreen;
