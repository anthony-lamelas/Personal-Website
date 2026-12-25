import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { CityGame } from "@/city/game";
import { savedFinds, saveFinds } from "@/city/finds";
import { EGGS, type Place } from "@/city/layout";
import { KeyList, KeyStrip } from "@/city/Keys";
import PlacePanel from "@/city/PlacePanel";
import TimeDial, { SkyIcon, timeText, useNow } from "@/city/TimeDial";
import TopBar from "@/city/TopBar";
import { HAZE, SITE, skyNow } from "@/components/start/visit";
import { projects } from "@/data/projects";
import type { Mark } from "@/city/marks";
import { countVisitor, loadWall, visitors as askVisitors, type Visitors, type Wall } from "@/lib/backend";

const ArcadePanel = lazy(() => import("@/arcade/ArcadePanel"));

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
  // The lift changes these many times a second, so they're written straight to the page.
  const dark = useRef<HTMLDivElement>(null), iris = useRef<HTMLDivElement>(null), level = useRef<HTMLParagraphElement>(null);
  const [fps, setFps] = useState(0);
  const [moved, setMoved] = useState(false);
  const [failed, setFailed] = useState(false);
  const [stick, setStick] = useState<Stick | null>(null);
  const [near, setNear] = useState<Place | null>(null);
  const [open, setOpen] = useState<Place | null>(null);
  const [sprint, setSprint] = useState(true);
  const [low, setLow] = useState(false);
  const [ride, setRide] = useState<string | null>(null);
  const [aboard, setAboard] = useState(false);
  const [found, setFound] = useState(savedFinds);
  const [keys, setKeys] = useState(false);
  const [dial, setDial] = useState(false);
  const [hour, setHour] = useState<number | null>(null);
  const now = useNow();
  // The haze covers the city until it can be drawn smoothly, and the controls wait for the ship to land.
  const [ready, setReady] = useState(false);
  const [landed, setLanded] = useState(false);
  const [haze] = useState(() => HAZE[skyNow()]);

  // Everything from the backend turns up when it's ready, and the city does without whatever doesn't.
  const [visitors, setVisitors] = useState<Visitors | null>(null);
  const [wall, setWall] = useState<Wall | null>(null);
  const [draft, setDraft] = useState<Mark | null>(null);
  const [hello, setHello] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    const none = () => { /* The signs say so. */ };
    askVisitors().then((v) => live && setVisitors(v));
    // Says so again if they're counted while they're here.
    countVisitor().then((v) => live && v && setVisitors(v));
    loadWall().then((w) => live && setWall(w), none);
    return () => { live = false; };
  }, []);
  useEffect(() => { if (ready && wall) game.current?.marks(draft ? wall.marks.filter((m) => m.spot !== wall.mine) : wall.marks, draft); }, [ready, wall, draft]);
  useEffect(() => {
    if (!landed || !visitors) return;
    game.current?.visitors(visitors.count);
    if (!visitors.number) return;
    setHello(visitors.fresh ? `You're visitor ${visitors.number.toLocaleString("en")}. The fountain in the market just rose a little for you.` : `Welcome back, visitor ${visitors.number.toLocaleString("en")}`);
    const t = window.setTimeout(() => setHello(null), visitors.fresh ? 8000 : 4500);
    return () => clearTimeout(t);
  }, [landed, visitors]);
  const shared = useMemo(() => ({ visitors, wall, onDraft: setDraft, onPainted: setWall }), [visitors, wall]);

  useEffect(() => game.current?.pause(open, !!open || dial), [open, dial]);

  const playing = open?.kind === "arcade" ? open : null;
  useEffect(() => game.current?.rest(!!playing), [playing]);

  // Opening an easter egg's sign is what finds it.
  const fresh = open?.egg && !found.includes(open.id) ? open.id : null;
  useEffect(() => {
    if (!fresh) return;
    const all = [...found, fresh];
    setFound(all);
    saveFinds(all);
    game.current?.found(all, fresh);
  }, [fresh, found]);
  useEffect(() => game.current?.setHour(hour), [hour]);

  useEffect(() => {
    // Building the city holds the page up for a moment, so let the haze appear first.
    const wait = window.setTimeout(() => {
      try {
        game.current = new CityGame(box.current!, { ready: () => setReady(true), landed: () => setLanded(true), fps: setFps, moved: () => setMoved(true), stick: setStick, near: setNear, open: setOpen, sprint: setSprint, view: setLow, ride: setRide, aboard: setAboard, lift: (at) => {
          dark.current!.dataset.on = String(!!at?.dark);
          level.current!.dataset.on = String(at?.level != null);
          if (at?.level != null) level.current!.textContent = `Level ${at.level}`;
        }, iris: (shut) => { iris.current!.dataset.shut = String(shut); }, dial: () => setDial(true), keys: () => setKeys((k) => !k) });
        game.current.found(savedFinds());
        if (import.meta.env.DEV) (window as unknown as { city: CityGame }).city = game.current;
      } catch (e) {
        console.error(e);
        setFailed(true);
      }
    }, 50);
    return () => {
      clearTimeout(wait);
      game.current?.dispose();
      game.current = null;
      // The next city starts fresh, so nothing said about this one may linger on screen.
      setNear(null); setOpen(null); setRide(null); setAboard(false); setStick(null); setSprint(true); setLow(false); setDial(false); setHour(null); setReady(false); setLanded(false);
    };
  }, []);

  if (failed) {
    return (
      <main className="grid min-h-screen place-content-center gap-3 p-6 text-center">
        <h1 className="text-2xl font-semibold">The city can't run in this browser</h1>
        <p>It needs 3D graphics, which are turned off or unavailable here.</p>
        <Link to={SITE} className="underline">Go to the regular website</Link>
      </main>
    );
  }

  return (
    <main className={`city-ui fixed inset-0 select-none overflow-hidden ${landed ? "" : "city-landing"}`} style={{ background: haze }}>
      <link rel="stylesheet" href={FONTS} />
      <h1 className="sr-only">Anthony Lamelas: explore the city</h1>
      <div ref={box} className="city-view absolute inset-0 touch-none overflow-hidden" />
      <div ref={dark} className="lift-dark" aria-hidden="true" />
      <div ref={iris} className="iris" aria-hidden="true" />
      <p ref={level} className="lift-level" aria-hidden="true" />
      <TopBar open={open?.id} onVisit={(id) => { setOpen(null); setDial(false); game.current?.visit(id); }} />
      <Link to={SITE} target="_blank" rel="noopener noreferrer" className={`chip absolute right-4 top-4 max-[600px]:top-[76px] ${open ? "invisible" : ""}`}>Regular Website</Link>
      <div className="absolute bottom-4 left-4 flex flex-col items-start gap-2">
        {keys && !open && <KeyList onClose={() => setKeys(false)} />}
        <button type="button" aria-label="Zoom in" className="chip chip-square" onClick={() => game.current?.zoom(0.85)}><Dots rows={PLUS} /></button>
        <button type="button" aria-label="Zoom out" className="chip chip-square" onClick={() => game.current?.zoom(1 / 0.85)}><Dots rows={MINUS} /></button>
        <div className="flex gap-2">
          <button type="button" aria-label="Turn the view left" title="Turn the view (Q)" className="chip chip-key" onClick={() => game.current?.turn(1)}><Dots rows={TURN} /><kbd className="cap">Q</kbd></button>
          <button type="button" aria-label="Turn the view right" title="Turn the view (R)" className="chip chip-key" onClick={() => game.current?.turn(-1)}><Dots rows={BACK} /><kbd className="cap">R</kbd></button>
          <button type="button" aria-pressed={low} aria-label="Lower view" title="Change view (V)" className={`chip chip-key ${low ? "chip-on" : ""}`} onClick={() => game.current?.switchView()}><Dots rows={TOWERS} /><kbd className="cap">V</kbd></button>
          <button type="button" aria-expanded={keys} aria-label="Controls" title="All the controls (H)" className={`chip chip-key chip-help ${keys ? "chip-on" : ""}`} onClick={() => setKeys(!keys)}>Keys<kbd className="cap">H</kbd></button>
        </div>
      </div>
      <div className={`absolute bottom-4 right-4 flex flex-col items-end gap-2 max-[600px]:bottom-20 ${open ? "invisible" : ""}`}>
        <p className="chip tabular-nums" title="Easter eggs found"><i className="egg-star" aria-hidden="true" /><span className="sr-only">Easter eggs found: </span>{found.length}/{EGGS.length}</p>
        <div className="flex items-end gap-2">
        <p className="chip tabular-nums">{fps || "–"} fps</p>
        <button type="button" aria-haspopup="dialog" aria-expanded={dial} title="Change the time (T)" className={`chip chip-key ${dial ? "chip-on" : ""}`} onClick={(e) => { e.currentTarget.blur(); setDial(!dial); }}>
          <SkyIcon hour={hour ?? now} /><span className="sr-only">Change the time. It is </span><span className="tabular-nums">{timeText(hour ?? now)}</span><kbd className="cap">T</kbd>
        </button>
        </div>
      </div>
      <div className={`pointer-events-none absolute bottom-48 left-1/2 w-max max-w-[92vw] -translate-x-1/2 transition-opacity duration-700 sm:bottom-20 ${moved || near || open || dial || keys || ride || aboard ? "opacity-0" : ""}`}>
        <div className="[@media(pointer:coarse)]:hidden"><KeyStrip /></div>
        <div className="hidden [@media(pointer:coarse)]:block"><p className="chip text-center">Drag anywhere to walk. Drag further to run.</p></div>
      </div>
      {dial && <TimeDial chosen={hour} now={now} onPick={setHour} onClose={() => setDial(false)} />}
      {near && !open && !dial && (
        <button type="button" onClick={() => game.current?.use()} className="chip absolute bottom-48 left-1/2 min-h-12 w-max max-w-[92vw] -translate-x-1/2 text-left sm:bottom-20">
          <kbd className="key key-light [@media(pointer:coarse)]:hidden">E</kbd>
          <span>{near.kind !== "ride" && <span className="sr-only">Open </span>}{placeName(near)}</span>
        </button>
      )}
      {aboard && !open && !dial && (
        <button type="button" onClick={(e) => { e.currentTarget.blur(); game.current?.use(); }} className="chip absolute bottom-48 left-1/2 min-h-12 w-max -translate-x-1/2 sm:bottom-20">
          <kbd className="key key-light [@media(pointer:coarse)]:hidden">E</kbd>
          <span>Get off</span>
        </button>
      )}
      {!sprint && <p className="chip pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2">Sprint off</p>}
      <p role="status" className={`chip pointer-events-none absolute left-1/2 top-20 w-max max-[600px]:top-32 max-w-[90vw] -translate-x-1/2 text-center transition-opacity duration-300 ${ride || (hello && !open && !dial) ? "" : "opacity-0"}`}>{ride ?? hello}</p>
      <PlacePanel place={playing ? null : open} found={found.length} shared={shared} onClose={() => setOpen(null)} onTravel={(id) => { setOpen(null); game.current?.travel(id); }} onRethink={() => game.current?.rethink()} onBack={(side) => game.current?.back(side)} />
      {playing && <Suspense fallback={null}><ArcadePanel key={playing.id} id={playing.id} onClose={() => setOpen(null)} /></Suspense>}
      {stick && (
        <div className="pointer-events-none fixed h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/60 bg-white/10" style={{ left: stick.x, top: stick.y }}>
          <div className="absolute left-1/2 top-1/2 h-12 w-12 rounded-full bg-white/70" style={{ transform: `translate(calc(-50% + ${stick.dx}px), calc(-50% + ${stick.dy}px))` }} />
        </div>
      )}
      <div className="city-haze" data-clear={ready} style={{ background: haze }}><p>Coming in to land</p></div>
    </main>
  );
};

export default City;
