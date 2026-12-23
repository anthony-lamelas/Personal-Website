import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { CityGame } from "@/city/game";
import { savedFinds, saveFinds } from "@/city/finds";
import { EGGS, type Place } from "@/city/layout";
import PlacePanel from "@/city/PlacePanel";
import TopBar from "@/city/TopBar";
import { projects } from "@/data/projects";

type Stick = { x: number; y: number; dx: number; dy: number };
const FONTS = "https://fonts.googleapis.com/css2?family=Jersey+10&family=Jersey+20&display=swap";

// Button pictures, one character per dot.
const PLUS = ["..x..", "..x..", "xxxxx", "..x..", "..x.."], MINUS = [".....", ".....", "xxxxx", ".....", "....."];
const TOWERS = ["...x....", "...x....", "..xxx...", "..xxx.x.", "x.xxx.xx", "xxxxxxxx", "xxxxxxxx"];
const TURN = ["..xxxx..", ".x....x.", "x......x", "x......x", "x.x.x...", ".xxx....", "..x....."], BACK = TURN.map((r) => [...r].reverse().join(""));
const Dots = ({ rows }: { rows: string[] }) => (
  <svg width={rows[0].length * 3} height={rows.length * 3} viewBox={`0 0 ${rows[0].length} ${rows.length}`} fill="currentColor" shapeRendering="crispEdges" aria-hidden="true">
    {rows.flatMap((r, y) => [...r].map((c, x) => c === "x" && <rect key={`${x} ${y}`} x={x} y={y} width="1" height="1" />))}
  </svg>
);

const placeName = (p: Place) =>
  p.name ?? (p.kind === "board" ? "All projects" : p.kind === "experience" ? "Experience" : projects.find((x) => x.id === p.id)?.title ?? p.id);

/** The explorable version of the site. Loaded only when someone opens /city. */
const City = () => {
  const box = useRef<HTMLDivElement>(null);
  const game = useRef<CityGame | null>(null);
  const [fps, setFps] = useState(0);
  const [moved, setMoved] = useState(false);
  const [failed, setFailed] = useState(false);
  const [stick, setStick] = useState<Stick | null>(null);
  const [near, setNear] = useState<Place | null>(null);
  const [open, setOpen] = useState<Place | null>(null);
  const [sprint, setSprint] = useState(false);
  const [low, setLow] = useState(false);
  const [ride, setRide] = useState<string | null>(null);
  const [aboard, setAboard] = useState(false);
  const [found, setFound] = useState(savedFinds);

  useEffect(() => game.current?.pause(open), [open]);

  // Opening an easter egg's sign is what finds it.
  const fresh = open?.egg && !found.includes(open.id) ? open.id : null;
  useEffect(() => {
    if (!fresh) return;
    const all = [...found, fresh];
    setFound(all);
    saveFinds(all);
    game.current?.found(all, fresh);
  }, [fresh, found]);

  useEffect(() => {
    try {
      game.current = new CityGame(box.current!, { fps: setFps, moved: () => setMoved(true), stick: setStick, near: setNear, open: setOpen, sprint: setSprint, view: setLow, ride: setRide, aboard: setAboard });
      game.current.found(savedFinds());
      if (import.meta.env.DEV) (window as unknown as { city: CityGame }).city = game.current;
    } catch (e) {
      console.error(e);
      setFailed(true);
    }
    return () => {
      game.current?.dispose();
      game.current = null;
      // The next city starts fresh, so nothing said about this one may linger on screen.
      setNear(null); setOpen(null); setRide(null); setAboard(false); setStick(null); setSprint(false); setLow(false);
    };
  }, []);

  if (failed) {
    return (
      <main className="grid min-h-screen place-content-center gap-3 p-6 text-center">
        <h1 className="text-2xl font-semibold">The city can't run in this browser</h1>
        <p>It needs 3D graphics, which are turned off or unavailable here.</p>
        <Link to="/" className="underline">Go to the regular site</Link>
      </main>
    );
  }

  return (
    <main className="city-ui fixed inset-0 select-none overflow-hidden bg-[#ffc490]">
      <link rel="stylesheet" href={FONTS} />
      <h1 className="sr-only">Anthony Lamelas: explore the city</h1>
      <div ref={box} className="absolute inset-0 touch-none overflow-hidden" />
      <TopBar open={open?.id} onVisit={(id) => { setOpen(null); game.current?.visit(id); }} />
      <Link to="/" target="_blank" rel="noopener noreferrer" className={`chip absolute right-4 top-4 max-[600px]:top-[76px] ${open ? "invisible" : ""}`}>Regular site</Link>
      <div className="absolute bottom-4 left-4 flex items-end gap-2">
        <div className="flex flex-col gap-2">
        <button type="button" aria-pressed={low} aria-label="Lower view" title="Change view (V)" className={`chip chip-square ${low ? "chip-on" : ""}`} onClick={() => game.current?.switchView()}><Dots rows={TOWERS} /></button>
        <button type="button" aria-label="Zoom in" className="chip chip-square" onClick={() => game.current?.zoom(0.85)}><Dots rows={PLUS} /></button>
        <button type="button" aria-label="Zoom out" className="chip chip-square" onClick={() => game.current?.zoom(1 / 0.85)}><Dots rows={MINUS} /></button>
        </div>
        <button type="button" aria-label="Turn the view left" title="Turn the view (Q)" className="chip chip-square" onClick={() => game.current?.turn(1)}><Dots rows={TURN} /></button>
        <button type="button" aria-label="Turn the view right" title="Turn the view (R)" className="chip chip-square" onClick={() => game.current?.turn(-1)}><Dots rows={BACK} /></button>
      </div>
      <div className={`pointer-events-none absolute bottom-4 right-4 flex flex-col items-end gap-2 tabular-nums ${open ? "invisible" : ""}`}>
        <p className="chip" title="Easter eggs found"><i className="egg-star" aria-hidden="true" /><span className="sr-only">Easter eggs found: </span>{found.length}/{EGGS.length}</p>
        <p className="chip">{fps || "–"} fps</p>
      </div>
      <p className={`chip pointer-events-none absolute bottom-48 left-1/2 w-max max-w-[92vw] -translate-x-1/2 text-center sm:max-w-[min(1000px,calc(100vw-460px))] transition-opacity duration-700 sm:bottom-20 ${moved || near || open || ride || aboard ? "opacity-0" : ""}`}>
        <span className="[@media(pointer:coarse)]:hidden">Walk with WASD or the arrow keys, or click a spot. Shift turns sprint on or off, Q and R turn the view, and V lowers it.</span>
        <span className="hidden [@media(pointer:coarse)]:inline">Drag anywhere to walk. Drag further to run.</span>
      </p>
      {near && !open && (
        <button type="button" onClick={() => game.current?.use()} className="chip absolute bottom-48 left-1/2 min-h-12 w-max max-w-[92vw] -translate-x-1/2 text-left sm:bottom-20">
          <kbd className="key key-light [@media(pointer:coarse)]:hidden">E</kbd>
          <span>{near.kind !== "ride" && <span className="sr-only">Open </span>}{placeName(near)}</span>
        </button>
      )}
      {aboard && !open && (
        <button type="button" onClick={(e) => { e.currentTarget.blur(); game.current?.use(); }} className="chip absolute bottom-48 left-1/2 min-h-12 w-max -translate-x-1/2 sm:bottom-20">
          <kbd className="key key-light [@media(pointer:coarse)]:hidden">E</kbd>
          <span>Get off</span>
        </button>
      )}
      {sprint && <p className="chip pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2">Sprint on</p>}
      <p role="status" className={`chip pointer-events-none absolute left-1/2 top-20 w-max max-[600px]:top-32 max-w-[90vw] -translate-x-1/2 text-center transition-opacity duration-300 ${ride ? "" : "opacity-0"}`}>{ride}</p>
      <PlacePanel place={open} found={found.length} onClose={() => setOpen(null)} onTravel={(id) => { setOpen(null); game.current?.travel(id); }} />
      {stick && (
        <div className="pointer-events-none fixed h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/60 bg-white/10" style={{ left: stick.x, top: stick.y }}>
          <div className="absolute left-1/2 top-1/2 h-12 w-12 rounded-full bg-white/70" style={{ transform: `translate(calc(-50% + ${stick.dx}px), calc(-50% + ${stick.dy}px))` }} />
        </div>
      )}
    </main>
  );
};

export default City;
