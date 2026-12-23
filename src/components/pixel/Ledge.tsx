import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

/** Sprite sheet: rows are right, left, facing us. Columns 0-11 walk, 12 stands. */
const CELL = { w: 248, h: 144 };
const FEET = 184; // how far the feet are from the left edge of a cell
const RIGHT = 0;
const LEFT = 1;
const FRONT = 2;
const STAND = 12;
const SPEED = 204; // px per second
const STRIDE = 103; // px covered by one full walk cycle

interface LedgeProps {
  className?: string;
  /** Follow the pointer. Otherwise the character just stands there. */
  walks?: boolean;
  /** Where the character stands, as a share of the width. */
  at?: number;
}

/** The rooftop walkway from the city, with the character on it. Decorative. */
const Ledge = ({ className = "", walks = false, at = 0.5 }: LedgeProps) => {
  const ledge = useRef<HTMLDivElement>(null);
  const walker = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const strip = ledge.current!;
    const man = walker.current!;
    let x = strip.clientWidth * at;
    let goal = x;
    let row = FRONT;
    let last = 0;
    let rest = 0;
    let frame = 0;
    let visible = true;

    const draw = (col: number) => {
      // Whole art pixels only (each one is 2px), so the sprite never blurs.
      man.style.transform = `translate(${Math.round((x - FEET) / 2) * 2}px, 84px)`;
      man.style.backgroundPosition = `${-col * CELL.w}px ${-row * CELL.h}px`;
    };

    const tick = (now: number) => {
      frame = 0;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const gap = goal - x;
      if (Math.abs(gap) > 6) {
        const pace = Math.abs(gap) > 420 ? SPEED * 1.7 : SPEED;
        row = gap > 0 ? RIGHT : LEFT;
        x += Math.sign(gap) * Math.min(Math.abs(gap), pace * dt);
        rest = 0;
        draw(Math.floor((x / STRIDE) * 12) % 12);
      } else {
        // Pause, then turn to face the visitor. Nothing runs after that.
        rest += dt;
        if (rest > 0.6) row = FRONT;
        draw(STAND);
        if (rest > 0.6) return;
      }
      if (visible) frame = requestAnimationFrame(tick);
    };

    const go = (to: number) => {
      goal = Math.max(60, Math.min(strip.clientWidth - 60, to));
      if (!frame && visible && Math.abs(goal - x) > 6) {
        last = 0;
        rest = 0;
        frame = requestAnimationFrame(tick);
      }
    };

    draw(STAND);

    if (!walks || reduceMotion) {
      const onResize = () => {
        x = strip.clientWidth * at;
        draw(STAND);
      };
      window.addEventListener("resize", onResize);
      return () => window.removeEventListener("resize", onResize);
    }

    const follow = (e: PointerEvent) => go(e.clientX - strip.getBoundingClientRect().left);
    const onResize = () => go(Math.min(goal, strip.clientWidth - 60));
    const area = strip.parentElement ?? strip;
    area.addEventListener("pointermove", follow);
    area.addEventListener("pointerdown", follow);
    window.addEventListener("resize", onResize);

    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) go(goal);
    });
    watcher.observe(strip);

    // Walk into view, and wander where there is no pointer to follow.
    x = strip.clientWidth * (at - 0.2);
    go(strip.clientWidth * at);
    const wander = window.matchMedia("(hover: none)").matches
      ? window.setInterval(() => go(strip.clientWidth * (0.2 + Math.random() * 0.6)), 5000)
      : undefined;

    return () => {
      cancelAnimationFrame(frame);
      clearInterval(wander);
      watcher.disconnect();
      area.removeEventListener("pointermove", follow);
      area.removeEventListener("pointerdown", follow);
      window.removeEventListener("resize", onResize);
    };
  }, [walks, at, reduceMotion]);

  return (
    <div ref={ledge} aria-hidden="true" className={`pixel-ledge ${className}`}>
      <div ref={walker} className="pixel-walker" />
    </div>
  );
};

export default Ledge;
