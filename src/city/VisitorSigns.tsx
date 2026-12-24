import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { FILMS, LETTERBOXD } from "@/data/letterboxd";
import { Refused, loadWall, paintMark, type Visitors, type Wall } from "@/lib/backend";
import { SPOT, drawMark, drawWall } from "./graffiti";
import { PAINTS, SPOTS, STAMPS, WALL, rude, tidy, type Mark, type Paint, type Stamp } from "./marks";
import { PixelPicture, Sign } from "./Sign";

// Signs whose words come from the backend: how many have visited and the painted wall. The cinema is here too.

/** The sign at the fountain. */
export const VisitorsSign = ({ visitors }: { visitors: Visitors | null }) => {
  if (!visitors) return <Sign title="Visitors" about="This fountain counts everyone who visits, but it has lost its place just now. Check back later." />;
  const { count, number } = visitors;
  return (
    <Sign title={number ? `You're visitor ${number.toLocaleString("en")}` : `${count.toLocaleString("en")} visitors`}
      about={number ? `${count === 1 ? "You're the very first." : `${count.toLocaleString("en")} people have been here so far.`}` : "This browser isn't counted."}>
      <p>The water jumps a little higher with everyone who visits.</p>
    </Sign>
  );
};

const Stars = ({ of }: { of: number }) => (
  <span role="img" aria-label={`${of} out of 5 stars`} className="film-stars">{"★".repeat(Math.floor(of))}{of % 1 ? "½" : ""}</span>
);

/** The cinema: films and what they were given. */
export const CinemaSign = () => (
  <Sign title="Cinema" about="Everything I've rated, best first." actions={
    <a href={LETTERBOXD} target="_blank" rel="noopener noreferrer" className="sign-button main">Add me on Letterboxd</a>
  }>
    <ul className="sign-rows">
      {FILMS.map(({ title, year, stars, link, poster }) => (
        <li key={link}>
          <a href={link} target="_blank" rel="noopener noreferrer" className="sign-row film">
            <PixelPicture src={poster} w={26} h={39} dot={2} />
            <span className="min-w-0"><b>{title} ({year})</b><Stars of={stars} /></span>
          </a>
        </li>
      ))}
    </ul>
  </Sign>
);

const WHY: Record<string, string> = {
  busy: "A lot of people near you have painted today. Try again tomorrow.",
  taken: "Somebody just painted there. Pick another spot.",
  "bad-mark": "Those initials can't go on the wall. Try some others.",
};

const Canvas = ({ w, h, draw, className }: { w: number; h: number; draw: (c: CanvasRenderingContext2D) => void; className?: string }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const c = ref.current?.getContext("2d"); if (c) { c.clearRect(0, 0, w, h); draw(c); } }, [w, h, draw]);
  return <canvas ref={ref} width={w} height={h} className={className} aria-hidden="true" />;
};
const StampPicture = ({ stamp, color }: { stamp: Stamp; color: string }) => (
  <svg width="33" height="33" viewBox="0 0 11 11" fill={color} shapeRendering="crispEdges" aria-hidden="true">
    {STAMPS[stamp].flatMap((row, y) => [...row].map((v, x) => v === "x" && <rect key={`${x} ${y}`} x={x} y={y} width="1" height="1" />))}
  </svg>
);
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
/** Where this visitor's mark can go: anywhere empty or where it is already. A new one can also cover an old one once the wall is full. */
const freeSpots = ({ marks, mine }: Wall) => {
  const all = Array.from({ length: SPOTS }, (_, i) => i);
  return mine === null && marks.length >= SPOTS ? all : all.filter((s) => s === mine || !marks.some((m) => m.spot === s));
};

type Painting = { onDraft: (m: Mark | null) => void; onPainted: (wall: Wall) => void };
/** The painted wall. */
export const WallSign = ({ wall, ...rest }: { wall: Wall | null } & Painting) =>
  wall ? <Painter wall={wall} {...rest} /> : <Sign title="The painted wall" about="Visitors leave their mark here, but the paint is locked away just now. Check back later." />;

/** Picks a spot, a stamp, a colour and initials, or changes the ones picked before. The real wall beside it shows the mark as it's made. */
const Painter = ({ wall, onDraft, onPainted }: { wall: Wall } & Painting) => {
  const { marks, mine } = wall, own = marks.find((m) => m.spot === mine);
  const [stamp, setStamp] = useState<Stamp>(() => own?.stamp ?? pick(Object.keys(STAMPS) as Stamp[]));
  const [paint, setPaint] = useState<Paint>(() => own?.paint ?? pick(Object.keys(PAINTS) as Paint[]));
  const [initials, setInitials] = useState(own?.initials ?? "");
  const [picked, setPicked] = useState<number | null>(mine);
  const [state, setState] = useState<"choosing" | "painting" | "done">("choosing");
  const [problem, setProblem] = useState("");
  const grid = useRef<HTMLDivElement>(null);
  const free = freeSpots(wall), bad = rude(initials);
  // Starts on any free spot, and moves off one that somebody else has just taken.
  const firstFree = useRef(Math.random()), spot = picked !== null && free.includes(picked) ? picked : free[Math.floor(firstFree.current * free.length)] ?? 0;
  const choosing = state !== "done", same = !!own && own.spot === spot && own.stamp === stamp && own.paint === paint && own.initials === initials;

  useEffect(() => { onDraft(choosing ? { spot, stamp, paint, initials: bad ? "" : initials } : null); }, [choosing, spot, stamp, paint, initials, bad, onDraft]);
  useEffect(() => () => onDraft(null), [onDraft]);

  const draw = useCallback((c: CanvasRenderingContext2D) => {
    drawWall(c, choosing ? marks.filter((m) => m.spot !== spot && m.spot !== mine) : marks, 3);
    if (choosing) drawMark(c, { spot, stamp, paint, initials: bad ? "" : initials }, (spot % WALL.cols) * SPOT.w * 3, Math.floor(spot / WALL.cols) * SPOT.h * 3, 3);
  }, [marks, mine, choosing, spot, stamp, paint, initials, bad]);

  const move = (e: KeyboardEvent) => {
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -WALL.cols, ArrowDown: WALL.cols }[e.key];
    if (!by) return;
    e.preventDefault();
    for (let s = spot + by; s >= 0 && s < SPOTS; s += by) if (free.includes(s)) {
      setPicked(s);
      grid.current?.querySelector<HTMLElement>(`[data-spot="${s}"]`)?.focus();
      return;
    }
  };
  const go = async () => {
    setState("painting");
    setProblem("");
    try {
      onPainted(await paintMark({ spot, stamp, paint, initials }));
      setPicked(spot);
      setState("done");
    } catch (e) {
      const code = e instanceof Refused ? e.message : "";
      setProblem(WHY[code] ?? "The paint wouldn't stick. Try again in a moment.");
      setState("choosing");
      if (code === "taken") loadWall().then(onPainted, () => { /* The old picture will do. */ });
    }
  };

  const about = !choosing ? "That's you on the wall. Come back and change it whenever you like."
    : own ? "This one's yours. Change it however you like." : marks.length >= SPOTS ? "The wall is full, so yours goes over an old one." : "Leave your mark for everyone who comes after you. You get one, and you can change it later.";
  return (
    <Sign title="The painted wall" about={about} actions={!choosing ? <button type="button" className="sign-button" onClick={() => setState("choosing")}>Change it</button> : <>
      <button type="button" className="sign-button main" disabled={!initials || bad || same || state === "painting"} onClick={go}>{state === "painting" ? "Painting…" : own ? "Paint over it" : "Paint it"}</button>
      <p role="alert" className="sign-note self-center">{problem || (bad ? WHY["bad-mark"] : "")}</p>
    </>}>
      <div className="wall-scroll">
        <div className="wall" style={{ aspectRatio: `${WALL.cols * SPOT.w} / ${WALL.rows * SPOT.h}` }}>
          <Canvas w={WALL.cols * SPOT.w * 3} h={WALL.rows * SPOT.h * 3} draw={draw} className="wall-paint" />
          {choosing && (
            <div ref={grid} role="radiogroup" aria-label="Spot on the wall" className="wall-spots" style={{ gridTemplateColumns: `repeat(${WALL.cols}, 1fr)` }} onKeyDown={move}>
              {Array.from({ length: SPOTS }, (_, s) => (
                <button key={s} type="button" role="radio" data-spot={s} aria-checked={s === spot} disabled={!free.includes(s)} tabIndex={s === spot ? 0 : -1}
                  aria-label={`Row ${Math.floor(s / WALL.cols) + 1}, spot ${(s % WALL.cols) + 1}`} onClick={() => setPicked(s)} />
              ))}
            </div>
          )}
        </div>
      </div>
      {!choosing && <p className="sign-note">{marks.length} {marks.length === 1 ? "mark" : "marks"} on the wall.</p>}
      {choosing && <>
        <fieldset className="wall-set">
          <legend>Stamp</legend>
          {(Object.keys(STAMPS) as Stamp[]).map((s) => (
            <label key={s} className="wall-pick"><input type="radio" name="stamp" checked={s === stamp} onChange={() => setStamp(s)} aria-label={s} /><StampPicture stamp={s} color={PAINTS[paint]} /></label>
          ))}
        </fieldset>
        <fieldset className="wall-set">
          <legend>Paint</legend>
          {(Object.keys(PAINTS) as Paint[]).map((p) => (
            <label key={p} className="wall-pick"><input type="radio" name="paint" checked={p === paint} onChange={() => setPaint(p)} aria-label={p} /><i style={{ background: PAINTS[p] }} /></label>
          ))}
        </fieldset>
        <label className="wall-name">Initials
          <input type="text" value={initials} onChange={(e) => setInitials(tidy(e.target.value))} placeholder="ABC" autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-invalid={bad} />
        </label>
      </>}
    </Sign>
  );
};
