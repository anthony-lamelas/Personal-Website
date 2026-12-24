import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { FILMS, LETTERBOXD } from "@/data/letterboxd";
import { Refused, loadWall, paintMark, removeMark, type Visitors, type Wall } from "@/lib/backend";
import { SPOT, drawWall, markPicture } from "./graffiti";
import { BACKS, FILLS, PAINTS, SPOTS, STAMPS, WALL, rude, tidy, type Mark, type Paint, type Stamp } from "./marks";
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
type Look = Omit<Mark, "spot">;
const STAMP_NAMES = Object.keys(STAMPS) as Stamp[], PAINT_NAMES = Object.keys(PAINTS) as Paint[];
/** A mark on its own, on a bit of the wall. */
const MarkPicture = ({ look, className }: { look: Look; className?: string }) => {
  const { stamp, paint, blend, fill, back, initials } = look;
  const draw = useCallback((c: CanvasRenderingContext2D) => c.drawImage(markPicture({ stamp, paint, blend, fill, back, initials }), 0, 0), [stamp, paint, blend, fill, back, initials]);
  return <Canvas w={SPOT} h={SPOT} draw={draw} className={`wall-mark ${className ?? ""}`} />;
};
/** A row of things to choose one of. */
const Picks = <T extends string>({ title, list, value, onPick, children }: { title: string; list: readonly T[]; value: T; onPick: (v: T) => void; children: (v: T) => ReactNode }) => (
  <fieldset className="wall-set">
    <legend>{title}</legend>
    {list.map((v) => <label key={v} className="wall-pick"><input type="radio" name={title} checked={v === value} onChange={() => onPick(v)} aria-label={v} />{children(v)}</label>)}
  </fieldset>
);

const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
/** Everything about a mark but its initials, at random. */
const surprise = () => {
  const paint = pick(PAINT_NAMES);
  return { stamp: pick(STAMP_NAMES), paint, blend: pick(PAINT_NAMES.filter((p) => p !== paint)), fill: pick(FILLS.slice(1)), back: pick(BACKS) };
};
/** Where this visitor's mark can go: anywhere empty or where it is already. Once the wall is full a new one can cover one of the oldest, a few a day. */
const freeSpots = ({ marks, mine, over }: Wall) => {
  const all = Array.from({ length: SPOTS }, (_, i) => i);
  return mine === null && marks.length >= SPOTS ? over ?? all : all.filter((s) => s === mine || !marks.some((m) => m.spot === s));
};
/** The bottom left corner, which the freight lift stands in front of. Only suggested once everywhere else is taken. */
const behindLift = (s: number) => s % WALL.cols < 2 && s >= SPOTS - 2 * WALL.cols;

type Painting = { onDraft: (m: Mark | null) => void; onPainted: (wall: Wall) => void };
/** The painted wall. */
export const WallSign = ({ wall, ...rest }: { wall: Wall | null } & Painting) =>
  wall ? <Painter wall={wall} {...rest} /> : <Sign title="The painted wall" about="Visitors leave their mark here, but the paint is locked away just now. Check back later." />;

/** Picks a spot and a look for this visitor's one mark, or changes or removes the one they have. The real wall beside it shows the mark as it's made. */
const Painter = ({ wall, onDraft, onPainted }: { wall: Wall } & Painting) => {
  const { marks, mine } = wall, own = marks.find((m) => m.spot === mine);
  const [look, setLook] = useState<Look>(() => { if (!own) return { ...surprise(), initials: "" }; const { spot: _, ...rest } = own; return rest; });
  const [picked, setPicked] = useState<number | null>(mine);
  const [state, setState] = useState<"choosing" | "busy" | "done" | "gone">("choosing");
  const [problem, setProblem] = useState("");
  const grid = useRef<HTMLDivElement>(null);
  const change = (part: Partial<Look>) => setLook((l) => ({ ...l, ...part }));
  const free = freeSpots(wall), bad = rude(look.initials), clear = free.filter((s) => !behindLift(s)), offer = clear.length ? clear : free;
  // Starts on any free spot, and moves off one that somebody else has just taken.
  const start = useRef(Math.random()), spot = picked !== null && free.includes(picked) ? picked : offer[Math.floor(start.current * offer.length)] ?? 0;
  const { stamp, paint, blend, fill, back } = look, initials = bad ? "" : look.initials;
  const choosing = state === "choosing" || state === "busy", busy = state === "busy", room = free.length > 0;
  const same = !!own && own.spot === spot && (Object.keys(look) as (keyof Look)[]).every((k) => own[k] === look[k]);

  useEffect(() => { onDraft(choosing && room ? { spot, stamp, paint, blend, fill, back, initials } : null); }, [choosing, room, spot, stamp, paint, blend, fill, back, initials, onDraft]);
  useEffect(() => () => onDraft(null), [onDraft]);

  const draw = useCallback((c: CanvasRenderingContext2D) => {
    drawWall(c, choosing && room ? [...marks.filter((m) => m.spot !== spot && m.spot !== mine), { spot, stamp, paint, blend, fill, back, initials }] : marks, 3);
  }, [marks, mine, choosing, room, spot, stamp, paint, blend, fill, back, initials]);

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
  const send = async (job: () => Promise<Wall>, after: "done" | "gone", fault: string) => {
    setState("busy");
    setProblem("");
    try {
      onPainted(await job());
      setPicked(spot);
      setState(after);
    } catch (e) {
      const code = e instanceof Refused ? e.message : "";
      setProblem(WHY[code] ?? fault);
      setState("choosing");
      if (code === "taken") loadWall().then(onPainted, () => { /* The old picture will do. */ });
    }
  };
  const remove = own && <button type="button" className="sign-button" disabled={busy} onClick={() => send(removeMark, "gone", "It wouldn't scrub off. Try again in a moment.")}>Remove it</button>;

  const about = state === "gone" ? "Your mark is gone. The spot is free for somebody else, or for you if you change your mind."
    : state === "done" ? "That's you on the wall. Come back to change it or remove it whenever you like."
    : own ? "This one's yours. Change it however you like, or remove it." : !room ? "The wall is full, and enough of it has been painted over for one day. Come back tomorrow." : marks.length >= SPOTS ? "The wall is full, so yours goes over one of the oldest marks." : "Leave your mark for everyone who comes after you. You get one, and you can change or remove it later.";
  return (
    <Sign title="The painted wall" about={about} actions={!choosing ? <>
      <button type="button" className="sign-button main" onClick={() => setState("choosing")}>{state === "gone" ? "Paint a new one" : "Change it"}</button>{remove}
    </> : <>
      <button type="button" className="sign-button main" disabled={bad || same || busy || !room} onClick={() => send(() => paintMark({ spot, ...look }), "done", "The paint wouldn't stick. Try again in a moment.")}>{busy ? "One moment…" : own ? "Paint over it" : "Paint it"}</button>{remove}
      <p role="alert" className="sign-note self-center">{problem || (bad ? WHY["bad-mark"] : "")}</p>
    </>}>
      <div className="wall-scroll">
        <div className="wall" style={{ aspectRatio: `${WALL.cols} / ${WALL.rows}` }}>
          <Canvas w={WALL.cols * SPOT * 3} h={WALL.rows * SPOT * 3} draw={draw} className="wall-paint" />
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
        <div className="wall-now">
          <MarkPicture look={{ ...look, initials }} className="wall-big" />
          <div className="wall-side">
            <button type="button" className="sign-button teal" onClick={() => change(surprise())}>Surprise me</button>
            <label className="wall-name">Initials
              <input type="text" value={look.initials} onChange={(e) => change({ initials: tidy(e.target.value) })} placeholder="None" autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-invalid={bad} />
            </label>
          </div>
        </div>
        <Picks title="Stamp" list={STAMP_NAMES} value={stamp} onPick={(v) => change({ stamp: v })}>{(v) => <MarkPicture look={{ stamp: v, paint, blend: paint, fill: "plain", back: "none", initials: "" }} />}</Picks>
        <Picks title="First colour" list={PAINT_NAMES} value={paint} onPick={(v) => change({ paint: v })}>{(v) => <i style={{ background: PAINTS[v] }} />}</Picks>
        <Picks title="Second colour" list={PAINT_NAMES} value={blend} onPick={(v) => change({ blend: v })}>{(v) => <i style={{ background: PAINTS[v] }} />}</Picks>
        <Picks title="Paint style" list={FILLS} value={fill} onPick={(v) => change({ fill: v })}>{(v) => <MarkPicture look={{ stamp, paint, blend, fill: v, back: "none", initials: "" }} />}</Picks>
        <Picks title="Behind it" list={BACKS} value={back} onPick={(v) => change({ back: v })}>{(v) => <MarkPicture look={{ stamp, paint, blend, fill, back: v, initials: "" }} />}</Picks>
      </>}
    </Sign>
  );
};
