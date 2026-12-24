import { useCallback, useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { BrollyBrawl } from "./brollyBrawl";
import { H, NO_PAD, W, type Cabinet, type Pad, type Result } from "./cabinet";
import { ColdSnap } from "./coldSnap";
import { DeepLantern } from "./deepLantern";
import { ScrapRush } from "./scrapRush";
import "./arcade.css";

type Start = { label: string; make: () => Cabinet };
type Game = { title: string; about: string; keys: [string, string][]; starts: Start[]; ink: string; lit: string };
const GAMES: Record<string, Game> = {
  scrap: {
    title: "Scrap Rush", ink: "#7a3f24", lit: "#ffb070", about: "Two robot crews, two rockets. Load yours with 16 cells before the other crew does. Stand by their rocket to siphon some back.",
    keys: [["Move", "Arrows"], ["Jump or fly", "A"], ["Shove", "B"]], starts: [{ label: "Be a hauler", make: () => new ScrapRush("hauler") }, { label: "Be a skimmer", make: () => new ScrapRush("skimmer") }],
  },
  sled: { title: "Cold Snap", ink: "#24406e", lit: "#8df3ff", about: "Eight rocket sleds, one frozen river. Hold the burner to go faster, but let it cool or it floods.", keys: [["Steer", "Arrows"], ["Burner", "A"], ["Brake", "B"]], starts: [{ label: "Start", make: () => new ColdSnap() }] },
  deep: { title: "Deep Lantern", ink: "#3a2c58", lit: "#ffcf70", about: "Take the submarine down the canyon. At the bottom, hit the big fish's lamp while it's lit.", keys: [["Steer", "Arrows"], ["Fire", "A"]], starts: [{ label: "Start", make: () => new DeepLantern() }] },
  brolly: { title: "Brolly Brawl", ink: "#5a2440", lit: "#ff8aa0", about: "A fox, a heron and two umbrellas. Open yours to block, then jab while the heron is off balance. Best of three.", keys: [["Move", "Arrows"], ["Jab", "A"], ["Block", "B"]], starts: [{ label: "Start", make: () => new BrollyBrawl() }] },
};
const KEYS: Record<string, "left" | "right" | "up" | "down" | "a" | "b"> = {
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", Space: "a", KeyJ: "a", KeyZ: "a", KeyK: "b", KeyX: "b",
};
const STEP = 1 / 60;
const best = (id: string) => { try { return Number(localStorage.getItem(`arcade-${id}`)) || 0; } catch { return 0; } };
const keep = (id: string, score: number) => { try { localStorage.setItem(`arcade-${id}`, String(score)); } catch { /* Scores just aren't kept. */ } };

/** The machine itself. It sits inside the dialog, so its screen exists by the time it starts up. */
const Machine = ({ id, onClose }: { id: string; onClose: () => void }) => {
  const game = GAMES[id], screen = useRef<HTMLCanvasElement>(null), glass = useRef<HTMLDivElement>(null), cabinet = useRef<Cabinet | null>(null);
  const held = useRef(new Set<string>()), down = useRef(new Set<string>()), last = useRef(game.starts[0]);
  const [playing, setPlaying] = useState(false), [result, setResult] = useState<Result | null>(null), [record, setRecord] = useState(() => best(id));

  const start = useCallback((s: Start) => { last.current = s; held.current.clear(); cabinet.current = s.make(); setResult(null); setPlaying(true); }, []);

  // The picture is always a whole number of screen pixels per dot where there's room for it.
  useEffect(() => {
    const fit = () => { const w = glass.current!.clientWidth, k = Math.min(w / W, (window.innerHeight * 0.62) / H), size = k >= 1 ? Math.floor(k * 2) / 2 : k; Object.assign(screen.current!.style, { width: `${W * size}px`, height: `${H * size}px` }); };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const k = KEYS[e.code], up = e.type === "keyup";
      if (!k) return;
      if (!playing) {
        // A key still down from the game mustn't press Play again when it repeats or lets go.
        if (e.repeat || down.current.has(e.code)) e.preventDefault();
        if (up) down.current.delete(e.code);
        return;
      }
      if (up) { held.current.delete(k); down.current.delete(e.code); }
      // Reload and the other browser shortcuts still work.
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // A menu button that still has the focus mustn't be pressed by the fire key.
      e.preventDefault();
      e.stopPropagation();
      if (!up) { held.current.add(k); down.current.add(e.code); }
    };
    const drop = () => { held.current.clear(); down.current.clear(); };
    window.addEventListener("keydown", key, true); window.addEventListener("keyup", key, true); window.addEventListener("blur", drop);
    return () => { window.removeEventListener("keydown", key, true); window.removeEventListener("keyup", key, true); window.removeEventListener("blur", drop); };
  }, [playing]);

  useEffect(() => {
    const c = screen.current!.getContext("2d")!;
    if (!playing) {
      // Behind the start screen, a moment from the game.
      if (!cabinet.current) { const g = id === "scrap" ? new ScrapRush("none", 5) : game.starts[0].make(); for (let i = 0; i < 200; i++) g.step(STEP, NO_PAD); g.draw(c); }
      return;
    }
    let raf = 0, before = 0, spare = 0, was = NO_PAD;
    const tick = (n: number, pad: Partial<Pad> = {}) => {
      const g = cabinet.current!, h = held.current;
      for (let i = 0; i < n && !g.result; i++) {
        const now = { x: Number(h.has("right")) - Number(h.has("left")), y: Number(h.has("down")) - Number(h.has("up")), a: h.has("a"), b: h.has("b"), ...pad };
        g.step(STEP, { ...now, aHit: now.a && !was.a, bHit: now.b && !was.b });
        was = { ...now, aHit: false, bHit: false };
      }
      g.draw(c);
      if (g.result) { setResult(g.result); setPlaying(false); if (g.result.score > best(id)) { keep(id, g.result.score); setRecord(g.result.score); } }
      return g;
    };
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      spare = Math.min(0.1, spare + (before ? (t - before) / 1000 : 0));
      before = t;
      const n = Math.floor(spare / STEP);
      spare -= n * STEP;
      if (n && !cabinet.current!.result) tick(n);
    };
    raf = requestAnimationFrame(frame);
    if (import.meta.env.DEV) (window as unknown as { arcade: typeof tick }).arcade = tick;
    return () => cancelAnimationFrame(raf);
  }, [playing, id, game]);

  const hold = (...ks: string[]) => ({
    onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); ks.forEach((k) => held.current.add(k)); },
    onPointerUp: () => ks.forEach((k) => held.current.delete(k)), onPointerCancel: () => ks.forEach((k) => held.current.delete(k)), onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });
  // Sliding a thumb across the pad changes direction without lifting it.
  const steer = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5, h = held.current;
    for (const [k, on] of [["left", x < -0.14], ["right", x > 0.14], ["up", y < -0.2], ["down", y > 0.2]] as const) if (on) h.add(k); else h.delete(k);
  };
  const letGo = () => ["left", "right", "up", "down"].forEach((k) => held.current.delete(k));

  return (
    <>
          <div className="arcade-top">
            <Dialog.Title>{game.title}</Dialog.Title>
            <p className="tabular-nums">Best {record}</p>
            <Dialog.Close className="key" aria-label="Leave the game"><span className="[@media(pointer:coarse)]:hidden">Esc</span><span className="hidden [@media(pointer:coarse)]:inline">Leave</span></Dialog.Close>
          </div>
          <div className="arcade-glass" ref={glass}>
            <canvas ref={screen} width={W} height={H} role="img" aria-label={`${game.title} screen`} />
            {!playing && (
              <div className="arcade-menu">
                {result && <><h3>{result.title}</h3><p role="status">{result.line.replace(/\.$/, "")}. Score {result.score}.</p></>}
                <Dialog.Description className={result ? "sr-only" : undefined}>{game.about}</Dialog.Description>
                {!result && <ul>{game.keys.map(([what, k]) => <li key={what}>{what} <kbd className="for-keys">{k === "A" ? "Space" : k === "B" ? "K" : k}</kbd><kbd className="for-touch">{k === "Arrows" ? "Pad" : k}</kbd></li>)}</ul>}
                <div>
                  {result ? <><button type="button" className="sign-button main" autoFocus onClick={() => start(last.current)}>Play again</button><button type="button" className="sign-button" onClick={onClose}>Leave</button></>
                    : game.starts.map((s, i) => <button key={s.label} type="button" autoFocus={!i} className={`sign-button ${i ? "teal" : "main"}`} onClick={() => start(s)}>{s.label}</button>)}
                </div>
              </div>
            )}
          </div>
          <div className="arcade-deck">
            <div className="arcade-pad" aria-hidden="true" onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); steer(e); }} onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) steer(e); }} onPointerUp={letGo} onPointerCancel={letGo}><i /></div>
            <div className="arcade-buttons" aria-hidden="true">{game.keys.some(([, k]) => k === "B") && <button type="button" tabIndex={-1} {...hold("b")}>B</button>}<button type="button" tabIndex={-1} {...hold("a")}>A</button></div>
          </div>
    </>
  );
};

/** One of the cabinets, up close and playable. */
const ArcadePanel = ({ id, onClose }: { id: string; onClose: () => void }) => (
  <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
    <Dialog.Portal>
      <Dialog.Overlay className="arcade-room" />
      <Dialog.Content className="city-ui arcade" style={{ "--ink": GAMES[id].ink, "--lit": GAMES[id].lit } as React.CSSProperties} onInteractOutside={(e) => e.preventDefault()}>
        <Machine id={id} onClose={onClose} />
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
);

export default ArcadePanel;
