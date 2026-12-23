import * as THREE from "three";
import { Character, PLAYER, statues, type Outfit } from "./character";
import { MARKET, OBSTACLES, SHOPPERS, SPAWN, STALLS, WALKABLE, heightAt, placeNear, type Place } from "./layout";
import { CityLights, SUNSET } from "./lighting";
import { PLAYER_RADIUS, RUN_SPEED, WALK_SPEED, ease, resolve, steer, turn, type Vec } from "./movement";
import { PixelView } from "./pixelView";
import { buildWorld } from "./world";

const KEYS: Record<string, [number, number]> = {
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};

type Walker = { who: Character; route: Vec[]; next: number; pos: Vec; face: number; speed: number; pace: number };
const coat = (top: number, hair: number, skin: number, more: Partial<Outfit> = {}): Outfit =>
  ({ top, legs: 0x37333f, shoes: 0x2a2429, hair, skin, coat: true, ...more });
const inMarket = (...pts: [number, number][]): Vec[] => pts.map(([x, z]) => ({ x: MARKET.x + x, z: MARKET.z + z }));
const WALKERS: { outfit: Outfit; route: Vec[]; pace: number; height: number }[] = [
  { outfit: coat(0xb98246, 0x2a1d1a, 0xb97a52, { scarf: 0x8f3f35 }), route: [{ x: 1.7, z: -28 }, { x: 1.7, z: -9 }, { x: 6.6, z: -3 }, { x: 1.7, z: -9 }], pace: 1.5, height: 1.02 },
  { outfit: coat(0x35757a, 0x6b3b22, 0xe0ab80, { pack: 0x3a3340 }), route: [{ x: -1.6, z: -10 }, { x: -1.6, z: -36 }], pace: 1.3, height: 0.98 },
  { outfit: coat(0xc24d33, 0x17120f, 0x8a5637, { bun: true }), route: [{ x: 9, z: 5.6 }, { x: 9.3, z: 0.6 }, { x: 5.4, z: 3 }], pace: 1.4, height: 1 },
  { outfit: coat(0xd9cdb8, 0x1d1716, 0xd99a6c, { bun: true, scarf: 0xb8472f }), route: [{ x: 6, z: -36.4 }, { x: 0.6, z: -38.4 }, { x: 8.6, z: -37.6 }], pace: 1.2, height: 0.96 },
  { outfit: coat(0x4f6b4a, 0x241a18, 0xc98d63, { hat: 0x7a4a34 }), route: [{ x: -2, z: -38.5 }, { x: 5.4, z: -32.6 }], pace: 1.25, height: 1.04 },
  { outfit: { top: 0xd98a3a, legs: 0x4b4450, shoes: 0x2a2429, hair: 0x2a1d1a, skin: 0x7a4a30, hat: 0xe8dcc8 }, route: [{ x: 1.2, z: 6.8 }, { x: 2.4, z: 4.6 }], pace: 0.8, height: 1 },
  { outfit: coat(0x2f6f86, 0x2a1d1a, 0xc98d63, { scarf: 0xc24d33 }), route: [{ x: 10, z: -38.8 }, { x: 31, z: -38.8 }], pace: 1.4, height: 1.01 },
  { outfit: coat(0xc9693a, 0x17120f, 0x9a6240, { pack: 0x2f7f86, hat: 0x3a4a55 }), route: inMarket([6, -1.4], [1, 5.4], [-5.2, 1.6], [-1.6, -5.8]), pace: 1.2, height: 1 },
  { outfit: coat(0x5b5872, 0x3a2418, 0xe0ab80, { bun: true }), route: inMarket([-1.8, 6.2], [6, 3.4], [6.2, -2]), pace: 1.1, height: 0.96 },
  { outfit: coat(0xb8472f, 0x1d1716, 0xd99a6c), route: inMarket([9, 1.5], [7.8, 7.4], [6.8, 3.4]), pace: 1, height: 1.03 },
];
/** People who stay put: one behind each counter, and a few customers. */
const STANDING: { outfit: Outfit; at: Vec; face: number }[] = [
  ...STALLS.map((s, i) => ({
    outfit: { top: s.color, legs: 0x37333f, shoes: 0x2a2429, hair: [0x2a1d1a, 0x17120f, 0x5b3522][i % 3], skin: [0xd99a6c, 0x8a5637, 0xe0ab80, 0xb97a52][i % 4], hat: i % 2 ? 0xe8dcc8 : undefined, bun: i % 3 === 0 },
    at: s.keeper, face: s.side === "x" ? Math.PI / 2 : 0,
  })),
  ...SHOPPERS.map((s, i) => ({ outfit: [coat(0x6b4a34, 0x17120f, 0xc98d63, { hat: 0xc98a3c }), coat(0x35757a, 0x2a1d1a, 0x8a5637, { pack: 0x5b3a30 }), coat(0x4a4a5c, 0x6b3b22, 0xe0ab80, { bun: true })][i], at: s, face: s.face })),
];

export type GameHud = { fps(value: number): void; moved(): void; near(place: Place | null): void; open(place: Place): void; stick(s: { x: number; y: number; dx: number; dy: number } | null): void };

export class CityGame {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private view: PixelView;
  private lights: CityLights;
  private world: { update(dt: number): void };
  private player = new Character(PLAYER);
  private pos: Vec = { ...SPAWN };
  private vel: Vec = { x: 0, z: 0 };
  private face = Math.PI * 0.95;
  private look = new THREE.Vector3(SPAWN.x, 0.9, SPAWN.z);
  private walkers: Walker[];
  private near: Place | null = null;
  private paused = false;
  private marker: THREE.Mesh;
  private keys = new Set<string>();
  private goal: Vec | null = null;
  private stuck = 0;
  private stick: { id: number; x: number; y: number; dx: number; dy: number } | null = null;
  private mouseDown = false;
  private stop = new AbortController();
  private resizer: ResizeObserver;
  private raf = 0;
  private last = 0;
  private frames = 0;
  private fpsAt = 0;
  private hasMoved = false;

  constructor(private box: HTMLElement, private hud: GameHud) {
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    const el = this.renderer.domElement;
    el.style.cssText = "position:absolute;left:0;top:0;image-rendering:pixelated;will-change:transform;max-width:none";
    box.appendChild(el);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.lights = new CityLights(this.scene, SUNSET);
    this.world = buildWorld(this.scene, this.lights.lamps);
    this.scene.add(this.player.root);
    this.walkers = WALKERS.map(({ outfit, route, pace, height }) => {
      const who = new Character(outfit, height);
      this.scene.add(who.root);
      return { who, route, pace, next: 1, pos: { ...route[0] }, face: 0, speed: 0 };
    });
    this.scene.add(statues(STANDING.map(({ outfit, at, face }) => {
      const who = new Character(outfit, 1);
      who.root.position.set(at.x, 0, at.z);
      who.root.rotation.y = face;
      return who;
    })));
    this.marker = new THREE.Mesh(
      new THREE.RingGeometry(0.2, 0.3, 20).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xfff2d8, transparent: true, depthWrite: false }),
    );
    this.marker.position.y = 0.04;
    this.marker.visible = false;
    this.scene.add(this.marker);

    this.view = new PixelView(this.renderer, box, this.lights.haze);
    this.resizer = new ResizeObserver(() => this.view.resize());
    this.resizer.observe(box);
    this.listen();
    this.raf = requestAnimationFrame(this.frame);
  }

  zoom(by: number) {
    this.view.zoom = Math.min(23, Math.max(6, this.view.zoom * by));
  }

  /** Stops the visitor while they read a panel; the city keeps moving behind it. */
  pause(on: boolean) {
    this.paused = on;
    this.keys.clear();
    this.goal = null;
    this.mouseDown = false;
    if (this.stick) this.setStick(null);
  }

  /** For checks: where the player is and what the graphics card is asked to draw. */
  get stats() {
    return { pos: { ...this.pos }, speed: Math.hypot(this.vel.x, this.vel.z), draws: this.draws };
  }
  private draws = 0;

  private listen() {
    const o = { signal: this.stop.signal }, release = () => { this.keys.clear(); this.mouseDown = false; this.setStick(null); };
    window.addEventListener("keydown", (e) => {
      if (this.paused || e.metaKey || e.ctrlKey || e.altKey) return;
      if (KEYS[e.code]) { e.preventDefault(); this.keys.add(e.code); this.goal = null; }
      if (e.code.startsWith("Shift")) this.keys.add(e.code);
      if (e.code === "KeyE" && this.near && !e.repeat) { e.preventDefault(); this.hud.open(this.near); return; }
      if (e.code === "Equal") this.zoom(0.85);
      if (e.code === "Minus") this.zoom(1 / 0.85);
    }, o);
    window.addEventListener("keyup", (e) => {
      // macOS drops key-up events while Cmd is held, so let everything go with it.
      if (e.key === "Meta") this.keys.clear();
      else this.keys.delete(e.code);
    }, o);
    window.addEventListener("blur", release, o);
    document.addEventListener("visibilitychange", release, o);
    this.box.addEventListener("wheel", (e) => { e.preventDefault(); this.zoom(Math.exp(e.deltaY * 0.0015)); }, { ...o, passive: false });
    this.box.addEventListener("pointerdown", (e) => {
      if (e.button || !e.isPrimary) return;
      this.box.setPointerCapture(e.pointerId);
      if (e.pointerType === "touch") this.setStick({ id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
      else { this.mouseDown = true; this.aim(e); }
    }, o);
    this.box.addEventListener("pointermove", (e) => {
      if (this.stick?.id === e.pointerId) {
        const dx = e.clientX - this.stick.x, dy = e.clientY - this.stick.y, k = Math.min(1, 56 / (Math.hypot(dx, dy) || 1));
        this.setStick({ ...this.stick, dx: dx * k, dy: dy * k });
      } else if (this.mouseDown) this.aim(e);
    }, o);
    const up = (e: PointerEvent) => { if (this.stick?.id === e.pointerId) this.setStick(null); this.mouseDown = false; };
    this.box.addEventListener("pointerup", up, o);
    this.box.addEventListener("pointercancel", up, o);
  }

  private setStick(s: CityGame["stick"]) {
    this.stick = s;
    this.hud.stick(s);
  }

  private aim(e: PointerEvent) {
    const p = this.view.ground(e.clientX, e.clientY);
    this.goal = { x: p.x, z: p.z };
    this.stuck = 0;
  }

  /** The velocity the visitor is asking for, from keys, touch stick or a clicked spot. */
  private wish(): Vec {
    let sx = 0, sy = 0, speed = this.keys.has("ShiftLeft") || this.keys.has("ShiftRight") ? RUN_SPEED : WALK_SPEED;
    for (const k of this.keys) if (KEYS[k]) { sx += KEYS[k][0]; sy += KEYS[k][1]; }
    if (this.stick) {
      sx = this.stick.dx; sy = -this.stick.dy;
      const pull = Math.hypot(sx, sy) / 56;
      if (pull < 0.15) return { x: 0, z: 0 };
      speed = pull > 0.92 ? RUN_SPEED : WALK_SPEED * Math.min(1, pull / 0.6);
    } else if (!sx && !sy) {
      if (!this.goal) return { x: 0, z: 0 };
      const x = this.goal.x - this.pos.x, z = this.goal.z - this.pos.z, d = Math.hypot(x, z);
      if (d < 0.12) { if (!this.mouseDown) this.goal = null; return { x: 0, z: 0 }; }
      const v = Math.min(speed, d * 6) / d;
      return { x: x * v, z: z * v };
    }
    const n = Math.hypot(sx, sy);
    if (!n) return { x: 0, z: 0 };
    // Screen directions laid onto the ground, at the same walking speed whichever way you go.
    const r = this.view.right, c = Math.SQRT1_2;
    return { x: ((r.x * sx - c * sy) / n) * speed, z: ((r.z * sx - c * sy) / n) * speed };
  }

  private movePlayer(dt: number) {
    const wish = this.wish(), before = this.pos;
    this.vel = steer(this.vel, wish, dt);
    const obstacles = { boxes: OBSTACLES.boxes, circles: [...OBSTACLES.circles, ...this.walkers.map((w) => ({ ...w.pos, r: 0.3 }))] };
    // Small steps, so a slow frame can't carry you through something thin.
    const steps = Math.max(1, Math.ceil((Math.hypot(this.vel.x, this.vel.z) * dt) / 0.15));
    let p = this.pos;
    for (let i = 0; i < steps; i++) {
      p = resolve({ x: p.x + (this.vel.x * dt) / steps, z: p.z + (this.vel.z * dt) / steps }, PLAYER_RADIUS, WALKABLE, obstacles);
    }
    this.pos = p;
    const went = { x: (p.x - before.x) / dt, z: (p.z - before.z) / dt };
    const asked = Math.hypot(wish.x, wish.z), speed = Math.min(Math.hypot(went.x, went.z), RUN_SPEED);
    // Walking into a wall bleeds off speed instead of storing it up.
    this.vel = { x: this.vel.x + (went.x - this.vel.x) * ease(20, dt), z: this.vel.z + (went.z - this.vel.z) * ease(20, dt) };
    if (this.goal && !this.mouseDown) {
      this.stuck = speed < 0.4 ? this.stuck + dt : 0;
      if (this.stuck > 0.4) this.goal = null;
    }
    if (asked > 0.2) this.face = turn(this.face, Math.atan2(wish.x, wish.z), ease(13, dt));
    if (!this.hasMoved && speed > 1) { this.hasMoved = true; this.hud.moved(); }
    this.player.root.position.x = p.x;
    this.player.root.position.z = p.z;
    this.player.root.position.y += (heightAt(p) - this.player.root.position.y) * ease(22, dt);
    const near = placeNear(p);
    if (near !== this.near) { this.near = near; this.hud.near(near); }
    this.player.root.rotation.y = this.face;
    this.player.update(dt, speed);
    this.marker.visible = !!this.goal;
    if (this.goal) this.marker.position.set(this.goal.x, 0.04, this.goal.z);
  }

  private moveWalkers(dt: number) {
    for (const w of this.walkers) {
      const to = w.route[w.next], x = to.x - w.pos.x, z = to.z - w.pos.z, d = Math.hypot(x, z);
      if (d < 0.15) w.next = (w.next + 1) % w.route.length;
      const px = this.pos.x - w.pos.x, pz = this.pos.z - w.pos.z, near = Math.hypot(px, pz);
      const blocked = near < 1.3 && (px * x + pz * z) / (near * d || 1) > 0.3;
      w.speed += ((blocked ? 0 : w.pace) - w.speed) * ease(7, dt);
      if (d > 0.01) {
        w.pos.x += (x / d) * w.speed * dt;
        w.pos.z += (z / d) * w.speed * dt;
        w.face = turn(w.face, blocked ? Math.atan2(px, pz) : Math.atan2(x, z), ease(6, dt));
      }
      w.who.root.position.set(w.pos.x, 0, w.pos.z);
      w.who.root.rotation.y = w.face;
      w.who.update(dt, w.speed);
    }
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const real = this.last ? (now - this.last) / 1000 : 1 / 60;
    this.last = now;
    const dt = Math.min(Math.max(real, 0.001), 0.05);
    this.moveWalkers(dt);
    this.movePlayer(dt);
    this.world.update(dt);

    // The camera trails slightly and looks a little ahead of where you're going.
    const k = ease(7, dt);
    this.look.x += (this.pos.x + this.vel.x * 0.22 - this.look.x) * k;
    this.look.z += (this.pos.z + this.vel.z * 0.22 - this.look.z) * k;
    this.lights.follow(this.look);
    this.renderer.info.autoReset = false;
    this.renderer.info.reset();
    this.view.render(this.scene, this.look, ease(10, dt));
    this.draws = this.renderer.info.render.calls;

    this.frames++;
    if (now - this.fpsAt > 500) {
      if (this.fpsAt) this.hud.fps(Math.round((this.frames * 1000) / (now - this.fpsAt)));
      this.fpsAt = now;
      this.frames = 0;
    }
  };

  dispose() {
    cancelAnimationFrame(this.raf);
    this.stop.abort();
    this.resizer.disconnect();
    this.view.dispose();
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      const m = o.material as THREE.MeshToonMaterial;
      m.map?.dispose();
      m.emissiveMap?.dispose();
      m.dispose();
    });
    this.lights.sun.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
