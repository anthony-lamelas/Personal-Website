import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Minus, Plus } from "lucide-react";
import { CityGame } from "@/city/game";
import type { Place } from "@/city/layout";
import PlacePanel from "@/city/PlacePanel";
import { projects } from "@/data/projects";

type Stick = { x: number; y: number; dx: number; dy: number };
const pill = "rounded-md bg-[#2a1d24]/80 text-[#fdf3e6] shadow-md";

const placeName = (p: Place) =>
  p.kind === "board" ? "All projects" : p.kind === "experience" ? "Experience" : projects.find((x) => x.id === p.id)?.title ?? p.id;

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

  useEffect(() => game.current?.pause(!!open), [open]);

  useEffect(() => {
    try {
      game.current = new CityGame(box.current!, { fps: setFps, moved: () => setMoved(true), stick: setStick, near: setNear, open: setOpen });
      if (import.meta.env.DEV) (window as unknown as { city: CityGame }).city = game.current;
    } catch (e) {
      console.error(e);
      setFailed(true);
    }
    return () => {
      game.current?.dispose();
      game.current = null;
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
    <main className="fixed inset-0 select-none overflow-hidden bg-[#ffc490]">
      <h1 className="sr-only">Anthony Lamelas: explore the city</h1>
      <div ref={box} className="absolute inset-0 touch-none overflow-hidden" />
      <Link to="/" className={`${pill} absolute right-4 top-4 px-4 py-2 text-sm font-medium hover:bg-[#2a1d24]`}>Regular site</Link>
      <div className="absolute bottom-4 left-4 flex flex-col gap-2">
        <button type="button" aria-label="Zoom in" className={`${pill} grid h-10 w-10 place-content-center`} onClick={() => game.current?.zoom(0.85)}><Plus size={18} /></button>
        <button type="button" aria-label="Zoom out" className={`${pill} grid h-10 w-10 place-content-center`} onClick={() => game.current?.zoom(1 / 0.85)}><Minus size={18} /></button>
      </div>
      <p className={`${pill} absolute bottom-4 right-4 px-3 py-1.5 text-xs tabular-nums`}>{fps || "–"} fps</p>
      <p className={`${pill} pointer-events-none absolute bottom-32 left-1/2 sm:bottom-20 w-max max-w-[90vw] -translate-x-1/2 px-4 py-2 text-center text-sm transition-opacity duration-700 ${moved || near ? "opacity-0" : ""}`}>
        <span className="[@media(pointer:coarse)]:hidden">Walk with WASD or the arrow keys, or click a spot. Hold Shift to run.</span>
        <span className="hidden [@media(pointer:coarse)]:inline">Drag anywhere to walk. Drag further to run.</span>
      </p>
      {near && !open && (
        <button type="button" onClick={() => setOpen(near)} className={`${pill} absolute bottom-32 left-1/2 flex w-max max-w-[90vw] -translate-x-1/2 items-center gap-3 px-4 py-2.5 text-left font-medium hover:bg-[#2a1d24] sm:bottom-20`}>
          <kbd className="grid h-6 w-6 shrink-0 place-content-center rounded bg-[#fdf3e6] font-sans text-sm font-bold text-[#2a1d24] [@media(pointer:coarse)]:hidden">E</kbd>
          <span><span className="sr-only">Open </span>{placeName(near)}</span>
        </button>
      )}
      <PlacePanel place={open} onClose={() => setOpen(null)} />
      {stick && (
        <div className="pointer-events-none fixed h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/60 bg-white/10" style={{ left: stick.x, top: stick.y }}>
          <div className="absolute left-1/2 top-1/2 h-12 w-12 rounded-full bg-white/70" style={{ transform: `translate(calc(-50% + ${stick.dx}px), calc(-50% + ${stick.dy}px))` }} />
        </div>
      )}
    </main>
  );
};

export default City;
