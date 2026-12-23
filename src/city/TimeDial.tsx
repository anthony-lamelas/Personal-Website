import { useEffect, useRef, useState } from "react";
import { hourNow, skyColor, wrapHour } from "./lighting";

/** The dial is drawn on a grid of this many dots. */
const DOTS = 132, MID = DOTS / 2, NOW = { r0: 57, r1: 62 }, RING = { r0: 40, r1: 54 }, STEP = 0.25;

/** 6 in the morning is at the top, noon on the right and midnight on the left. */
const spot = (hour: number, r: number) => {
  const a = ((hour - 6) / 24) * Math.PI * 2;
  return { left: `${50 + (Math.sin(a) * r * 100) / DOTS}%`, top: `${50 - (Math.cos(a) * r * 100) / DOTS}%` };
};

export function timeText(hour: number) {
  const m = Math.round(wrapHour(hour) * 60) % 1440, h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

/** The visitor's own time, kept up to date. */
export function useNow() {
  const [now, setNow] = useState(hourNow);
  useEffect(() => {
    const id = window.setInterval(() => setNow(hourNow()), 5000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

const SUN = [".....y.....", ".y...y...y.", "..y.....y..", "....yyy....", "...yyyyy...", "yy.yyyyy.yy", "...yyyyy...", "....yyy....", "..y.....y..", ".y...y...y.", ".....y....."];
const MOON = ["...www.....", "..www......", ".www.......", ".www.......", "wwww.......", "wwwww......", ".wwwww...w.", ".wwwwwwwww.", "..wwwwwww..", "....www....", "..........."];

/** A small sun or moon, for the clock and the dial. */
export const SkyIcon = ({ hour, dot = 2 }: { hour: number; dot?: number }) => {
  const day = hour >= 6 && hour < 19, rows = day ? SUN : MOON;
  return (
    <svg width={11 * dot} height={11 * dot} viewBox="0 0 11 11" shapeRendering="crispEdges" fill={day ? "#ffc457" : "#dfe6ff"} aria-hidden="true">
      {rows.flatMap((r, y) => [...r].map((c, x) => c !== "." && <rect key={`${x} ${y}`} x={x} y={y} width="1" height="1" />))}
    </svg>
  );
};

function draw(el: HTMLCanvasElement) {
  const c = el.getContext("2d")!;
  c.clearRect(0, 0, DOTS, DOTS);
  for (let y = 0; y < DOTS; y++) for (let x = 0; x < DOTS; x++) {
    const dx = x + 0.5 - MID, dy = y + 0.5 - MID, r = Math.hypot(dx, dy);
    if (r > NOW.r1 + 2 || r < RING.r0 - 2) continue;
    const hour = wrapHour(6 + (Math.atan2(dx, -dy) / (Math.PI * 2)) * 24);
    let fill = "#1f141c";
    if (r > NOW.r0 && r < NOW.r1) fill = r > NOW.r1 - 1.4 ? "#c9b3a6" : r < NOW.r0 + 1.4 ? "#77646a" : "#a08d8d";
    else if (r > RING.r0 && r < RING.r1) {
      const sky = skyColor(Math.floor(hour * 3) / 3 + 1 / 6);
      if (r > RING.r1 - 1.6) sky.lerp(sky.clone().set(0xffffff), 0.25);
      else if (r < RING.r0 + 1.6) sky.multiplyScalar(0.6);
      // A notch for every hour, longer each quarter of the day.
      const off = Math.abs(hour - Math.round(hour)) * (Math.PI / 12) * r;
      if (off < 0.6 && r < RING.r0 + (Math.round(hour) % 6 ? 3.5 : 6)) sky.set(0xfff3e4);
      fill = `#${sky.getHexString()}`;
    }
    c.fillStyle = fill;
    c.fillRect(x, y, 1, 1);
  }
}

const fit = () => Math.max(2, Math.min(4, Math.floor(Math.min(window.innerWidth - 24, window.innerHeight - 150) / DOTS)));

const BY_KEY: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, KeyD: 1, KeyW: 1, ArrowLeft: -1, ArrowDown: -1, KeyA: -1, KeyS: -1 };

/** A 24-hour ring over the city. Drag along it to change the time; the grey ring round the outside goes back to the real one. */
const TimeDial = ({ chosen, now, onPick, onClose }: { chosen: number | null; now: number; onPick: (hour: number | null) => void; onClose: () => void }) => {
  const canvas = useRef<HTMLCanvasElement>(null), ring = useRef<HTMLDivElement>(null), drag = useRef(false);
  const [dot, setDot] = useState(fit);
  const hour = chosen ?? now, latest = useRef({ hour, onPick, onClose });
  latest.current = { hour, onPick, onClose };

  useEffect(() => {
    draw(canvas.current!);
    ring.current!.focus({ preventScroll: true });
    const stop = new AbortController();
    window.addEventListener("resize", () => setDot(fit()), { signal: stop.signal });
    window.addEventListener("keydown", (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const { hour, onPick, onClose } = latest.current, by = BY_KEY[e.code];
      if (by) { e.preventDefault(); onPick(wrapHour((by > 0 ? Math.floor(hour / STEP + 1.001) : Math.ceil(hour / STEP - 1.001)) * STEP)); }
      else if (e.code === "Escape" || (e.code === "KeyT" && !e.repeat)) { e.preventDefault(); onClose(); }
    }, { signal: stop.signal });
    return () => stop.abort();
  }, []);

  const at = (e: React.PointerEvent) => {
    const b = ring.current!.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2;
    return { r: (Math.hypot(x, y) / b.width) * DOTS, hour: wrapHour(Math.round((6 + (Math.atan2(x, -y) / (Math.PI * 2)) * 24) / STEP) * STEP) };
  };

  return (
    <div className="dial-veil" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="dial-soft" aria-hidden="true" />
      <div className="dial" style={{ width: DOTS * dot, height: DOTS * dot }}
        onPointerDown={(e) => {
          const p = at(e);
          if (e.button || p.r > NOW.r1 + 3) { if (!e.button) onClose(); return; }
          if (p.r > (NOW.r0 + RING.r1) / 2) onPick(null);
          else if (p.r > RING.r0 - 5) { drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); onPick(p.hour); }
        }}
        onPointerMove={(e) => { if (drag.current) onPick(at(e).hour); }}
        onPointerUp={() => { drag.current = false; }}
        onPointerCancel={() => { drag.current = false; }}>
        <div ref={ring} role="slider" tabIndex={0} aria-label="Time of day" aria-valuemin={0} aria-valuemax={1439} aria-valuenow={Math.round(hour * 60) % 1440} aria-valuetext={timeText(hour)} className="dial-ring">
          <canvas ref={canvas} width={DOTS} height={DOTS} aria-hidden="true" />
        </div>
        <i className="dial-now" style={{ ...spot(now, (NOW.r0 + NOW.r1) / 2), width: dot * 5, height: dot * 5 }} aria-hidden="true" />
        <i className="dial-knob" style={{ ...spot(hour, (RING.r0 + RING.r1) / 2), width: dot * 11, height: dot * 11 }} aria-hidden="true" />
        <span className="dial-mark" style={spot(6, 33)} aria-hidden="true">6 am</span>
        <span className="dial-mark" style={spot(12, 31)} aria-hidden="true"><SkyIcon hour={12} dot={Math.max(2, dot - 1)} /></span>
        <span className="dial-mark" style={spot(0, 31)} aria-hidden="true"><SkyIcon hour={0} dot={Math.max(2, dot - 1)} /></span>
        <span className="dial-mark" style={spot(18, 33)} aria-hidden="true">6 pm</span>
      </div>
      <div className="dial-foot">
        <p className="dial-time" aria-hidden="true">{timeText(hour)}</p>
        <button type="button" className="sign-button" disabled={chosen === null} onClick={() => onPick(null)}>{chosen === null ? "Showing your time" : "Back to your time"}</button>
        <button type="button" className="sign-button main" onClick={onClose}>Done</button>
      </div>
    </div>
  );
};

export default TimeDial;
