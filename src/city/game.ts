import * as THREE from "three";
import { Character, PLAYER } from "./character";
import { pickShip } from "./arrivals";
import { STANDING, WALKERS } from "./crowd";
import { games } from "./games";
import { DISTRICTS, OBSTACLES, PLACES, QUARTER, SHIP, SHIP_OBSTACLES, SPAWN, WALKABLE, heightAt, placeNear, type Place } from "./layout";
import { life } from "./life";
import { CityLights, hourNow, hoursTo, wrapHour } from "./lighting";
import { PLAYER_RADIUS, RUN_SPEED, WALK_SPEED, ease, resolve, steer, turn, type Obstacles, type Vec } from "./movement";
import { People, type Person } from "./people";
import { PixelView } from "./pixelView";
import { DECK_Y, STOPS, stepHeight, type StopId } from "./rail";
import { buildWorld } from "./world";

const KEYS: Record<string, [number, number]> = {
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};

export type GameHud = { fps(value: number): void; moved(): void; near(place: Place | null): void; open(place: Place): void; stick(s: { x: number; y: number; dx: number; dy: number } | null): void; sprint(on: boolean): void; view(low: boolean): void; ride(news: string | null): void; cover(on: boolean): void; dial(): void; keys(): void };

type Walker = { who: Person; route: Vec[]; next: number; pace: number };

/** A train trip: waiting on the platform, stepping aboard, then riding. */
type Ride = { id: StopId; name: string; phase: "wait" | "board" | "go"; t: number; zoom: number; low: boolean };

const LAND_FROM = 26, LAND_TIME = 3.2;

export class CityGame {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private view: PixelView;
  private lights: CityLights;
  private world: ReturnType<typeof buildWorld>;
  private obstacles: Obstacles;
  /** Seconds into the landing, or null once the visitor has stepped out. */
  private landing: number | null = 0;
  private ride: Ride | null = null;
  private sprint = true;
  private calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  private player = new Character(PLAYER);
  private pos: Vec = { ...SPAWN };
  private vel: Vec = { x: 0, z: 0 };
  private face = Math.PI * 0.95;
  private look = new THREE.Vector3(SPAWN.x, 0.9, SPAWN.z);
  private ahead = new THREE.Vector3();
  private middle = new THREE.Vector3();
  private people: People;
  private walkers: Walker[];
  private play: ReturnType<typeof games>;
  private live: ReturnType<typeof life>;
  /** Whoever is in the old quarter, and puts an umbrella up when it rains there. */
  private drenched: Person[];
  private time = 0;
  /** The time of day in the city, and the one picked on the dial, if any. */
  private hour = hourNow();
  private chosen: number | null = null;
  private leaving = 0;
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

    this.lights = new CityLights(this.scene, this.hour);
    const ship = pickShip(), hull = SHIP_OBSTACLES[ship];
    this.world = buildWorld(this.scene, this.lights, ship, this.calm);
    this.obstacles = { boxes: [...OBSTACLES.boxes, ...hull.boxes], circles: [...OBSTACLES.circles, ...hull.circles] };
    this.world.tell(this.hour);
    this.scene.add(this.player.root);
    this.people = new People(this.scene);
    this.walkers = WALKERS.map(({ outfit, route, pace, height }) => ({ who: this.people.add(outfit, height).at(route[0].x, route[0].z), route, pace, next: 1 }));
    for (const { outfit, at, face } of STANDING) this.people.add(outfit).at(at.x, at.z, face);
    this.play = games(this.scene, this.lights.lamps, this.people, () => this.world.park.blaze());
    this.live = life(this.scene, this.lights.lamps, this.people);
    this.drenched = this.people.all.filter((p) => p.x > QUARTER.x0 && p.x < QUARTER.x1 && p.z > QUARTER.z0 && p.z < QUARTER.z1);
    this.marker = new THREE.Mesh(
      new THREE.RingGeometry(0.2, 0.3, 20).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xfff2d8, transparent: true, depthWrite: false }),
    );
    this.marker.position.y = 0.04;
    this.marker.visible = false;
    this.scene.add(this.marker);

    this.view = new PixelView(this.renderer, box, this.lights.haze, this.lights.stars);
    this.view.sun = this.lights.from;
    if (this.calm) this.landing = null;
    else {
      this.world.fly(LAND_FROM);
      this.player.root.visible = false;
      this.view.zoom = 21;
      this.look.set(SHIP.x, 0.9 + LAND_FROM * 0.6, SHIP.z);
    }
    this.resizer = new ResizeObserver(() => this.view.resize());
    this.resizer.observe(box);
    this.listen();
    this.raf = requestAnimationFrame(this.frame);
  }

  zoom(by: number) {
    this.view.zoom = Math.min(23, Math.max(6, this.view.zoom * by));
  }

  /** Swaps between the overhead view and the lower one that looks out over the city. */
  switchView() {
    const low = (this.view.low = !this.view.low);
    this.lights.reach(low ? 42 : 27);
    this.hud.view(low);
  }

  /** Turns the view a step, one way or the other. */
  turn(by: 1 | -1) {
    this.view.turn(by, this.calm);
  }

  /** Sets the time of day, or goes back to following the visitor's clock. */
  setHour(hour: number | null) {
    this.chosen = hour;
  }

  private moveTime(dt: number) {
    const to = this.chosen ?? hourNow(), left = hoursTo(this.hour, to);
    if (!left) return;
    // A minute at a time is too small to notice; anything more sweeps the short way round.
    this.hour = this.calm || Math.abs(left) < 0.02 ? to : wrapHour(this.hour + left * ease(3.5, dt));
    this.lights.apply(this.hour);
    this.world.tell(this.hour);
  }

  /** Stops the visitor while they read a panel; the city keeps moving behind it. */
  pause(on: boolean, beside = on) {
    this.paused = on;
    // Keep the visitor in view beside the sign, where there's room for both.
    this.view.aside = beside && this.box.clientWidth > 1000 ? 0.18 : 0;
    this.keys.clear();
    this.goal = null;
    this.mouseDown = false;
    if (this.stick) this.setStick(null);
  }

  /** Goes straight to a district, or to a place whose sign then opens. */
  visit(id: string) {
    const place = PLACES.find((p) => p.id === id), spot = place?.spot ?? DISTRICTS.find((d) => d.id === id)?.spot;
    if (!spot) return;
    if (this.landing !== null) this.touchDown();
    if (place && this.near === place && !this.ride) { this.hud.open(place); return; }
    this.pause(false);
    const arrive = () => {
      this.endRide();
      this.arrive(spot, place ? Math.atan2(place.icon.x - spot.x, place.icon.z - spot.z) : Math.PI / 4);
      this.look.set(spot.x, heightAt(spot) + 0.9, spot.z);
      // Every place was laid out to be seen from this side first.
      this.view.straighten();
      if (place) this.hud.open(place);
    };
    window.clearTimeout(this.leaving);
    if (this.calm) { arrive(); return; }
    this.paused = true;
    this.hud.cover(true);
    this.leaving = window.setTimeout(() => { this.paused = false; arrive(); this.hud.cover(false); }, 360);
  }

  /** Calls a train to this platform, to ride to another stop. */
  travel(id: StopId) {
    const stop = STOPS.find((s) => s.id === id), here = placeNear(this.pos);
    if (!stop || (this.ride && this.ride.phase !== "wait") || here?.kind !== "train") return;
    this.pause(false);
    if (this.calm) { this.arrive(stop.spot, Math.PI / 4); this.look.set(stop.spot.x, DECK_Y + 0.9, stop.spot.z); return; }
    this.world.trains.summon(here.id);
    this.ride = { id, name: stop.name, phase: "wait", t: 0, zoom: this.view.zoom, low: this.view.low };
    this.hud.ride(`Your train to ${stop.name} is on its way`);
  }

  private arrive(at: Vec, face: number) {
    this.pos = { ...at };
    this.vel = { x: 0, z: 0 };
    this.face = face;
    this.player.root.visible = true;
    this.player.root.position.set(at.x, heightAt(at), at.z);
  }

  private endRide() {
    if (!this.ride) return;
    // The ride is seen from the lower view, for the skyline. Afterwards it goes back to how it was.
    if (this.ride.phase === "go") { this.view.zoom = this.ride.zoom; if (this.view.low !== this.ride.low) this.switchView(); }
    this.ride = null;
    this.world.trains.release();
    this.hud.ride(null);
  }

  private moveRide(dt: number) {
    const r = this.ride!, { trains } = this.world;
    r.t += dt;
    if (r.phase === "wait") {
      // Walking off the platform calls the trip off.
      if (stepHeight(this.pos) < DECK_Y) { this.endRide(); return; }
      if (trains.here) { r.phase = "board"; r.t = 0; this.goal = null; this.near = null; this.hud.near(null); this.hud.ride(`Next stop: ${r.name}`); }
      return;
    }
    const spot = trains.spot!;
    if (r.phase === "board") {
      // A couple of steps to the doors.
      const x = spot.x - this.pos.x, z = spot.z - this.pos.z, across = Math.abs(spot.dx) > 0.5, d = Math.abs(across ? z : x), going = d > 1.15 && r.t < 1.4;
      if (going) this.pos = across ? { x: this.pos.x, z: this.pos.z + Math.sign(z) * 2.2 * dt } : { x: this.pos.x + Math.sign(x) * 2.2 * dt, z: this.pos.z };
      this.face = turn(this.face, across ? Math.atan2(0, z) : Math.atan2(x, 0), ease(12, dt));
      this.player.root.position.set(this.pos.x, DECK_Y, this.pos.z);
      this.player.root.rotation.y = this.face;
      this.player.update(dt, going ? 2.2 : 0);
      if (!going) { this.player.root.visible = false; trains.summon(r.id); r.zoom = this.view.zoom; r.low = this.view.low; this.view.zoom = 21; if (!r.low) this.switchView(); r.phase = "go"; r.t = 0; }
      return;
    }
    const k = ease(5, dt);
    this.look.x += (spot.x + spot.dx * spot.v * 0.35 - this.look.x) * k;
    this.look.z += (spot.z + spot.dz * spot.v * 0.35 - this.look.z) * k;
    this.look.y += (DECK_Y + 0.9 - this.look.y) * k;
    if (r.t > 0.6 && trains.here) { this.arrive(STOPS.find((s) => s.id === r.id)!.spot, Math.PI / 4); this.endRide(); }
  }

  /** Brings the ship down onto the pad, then lets the visitor out. Any key or click skips it. */
  private land(dt: number) {
    this.landing! += dt;
    const f = Math.min(1, this.landing! / LAND_TIME);
    const height = LAND_FROM * Math.pow(1 - f, 2.4);
    this.world.fly(height);
    // Watch it come down, staying a little below it so the pad comes into view first.
    this.look.set(SHIP.x + 2, 0.9 + height * 0.6, SHIP.z + 2);
    if (f === 1) this.touchDown();
  }

  private touchDown() {
    this.landing = null;
    this.look.y = 0.9;
    this.view.zoom = 15;
    this.world.fly(0);
    this.player.root.visible = true;
  }

  /** For checks: where the player is and what the graphics card is asked to draw. */
  get stats() {
    return { pos: { ...this.pos }, speed: Math.hypot(this.vel.x, this.vel.z), draws: this.draws };
  }
  private draws = 0;

  private listen() {
    const o = { signal: this.stop.signal }, release = () => { this.keys.clear(); this.mouseDown = false; this.setStick(null); };
    window.addEventListener("keydown", (e) => {
      if (this.landing !== null && !e.metaKey) this.touchDown();
      if (this.paused || e.metaKey || e.ctrlKey || e.altKey) return;
      if (KEYS[e.code]) { e.preventDefault(); this.keys.add(e.code); this.goal = null; }
      if (e.code.startsWith("Shift") && !e.repeat) { this.sprint = !this.sprint; this.hud.sprint(this.sprint); }
      if (e.code === "KeyE" && this.near && !e.repeat) { e.preventDefault(); this.hud.open(this.near); return; }
      if (e.code === "KeyQ" && !e.repeat) this.turn(1);
      if (e.code === "KeyR" && !e.repeat) this.turn(-1);
      if (e.code === "KeyV" && !e.repeat) this.switchView();
      if (e.code === "KeyT" && !e.repeat) { this.hud.dial(); return; }
      if (e.code === "KeyH" && !e.repeat) this.hud.keys();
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
      if (this.landing !== null) this.touchDown();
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
    // Platforms are above the ground, so a click on one means that height.
    const high = this.view.ground(e.clientX, e.clientY, DECK_Y), p = stepHeight(high) === DECK_Y ? high : this.view.ground(e.clientX, e.clientY, stepHeight(this.pos) === DECK_Y ? DECK_Y : 0);
    this.goal = { x: p.x, z: p.z };
    this.stuck = 0;
  }

  /** The velocity the visitor is asking for, from keys, touch stick or a clicked spot. */
  private wish(): Vec {
    let sx = 0, sy = 0, speed = this.sprint ? RUN_SPEED : WALK_SPEED;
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
    const r = this.view.right;
    return { x: ((r.x * sx + r.z * sy) / n) * speed, z: ((r.z * sx - r.x * sy) / n) * speed };
  }

  private movePlayer(dt: number) {
    const wish = this.wish(), before = this.pos;
    this.vel = steer(this.vel, wish, dt);
    const obstacles = { boxes: this.obstacles.boxes, circles: [...this.obstacles.circles] }, y = this.player.root.position.y;
    for (const o of this.people.all) if (Math.abs(o.x - before.x) < 3 && Math.abs(o.z - before.z) < 3 && Math.abs(o.y - y) < 1.2) obstacles.circles.push({ x: o.x, z: o.z, r: 0.3 });
    for (const v of this.world.vans) obstacles.circles.push({ x: v.x, z: v.z, r: 1.35 });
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
    if (this.goal) this.marker.position.set(this.goal.x, heightAt(this.goal) + 0.04, this.goal.z);
  }

  private moveWalkers(dt: number) {
    for (const walk of this.walkers) {
      const w = walk.who;
      // Nobody can see people this far away, so they wait.
      if (Math.abs(w.x - this.look.x) + Math.abs(w.z - this.look.z) > (this.view.low ? 120 : 70)) continue;
      const to = walk.route[walk.next], x = to.x - w.x, z = to.z - w.z, d = Math.hypot(x, z);
      if (d < 0.15) walk.next = (walk.next + 1) % walk.route.length;
      const px = this.pos.x - w.x, pz = this.pos.z - w.z, near = Math.hypot(px, pz);
      const blocked = near < 1.3 && (px * x + pz * z) / (near * d || 1) > 0.3;
      w.speed += ((blocked ? 0 : walk.pace) - w.speed) * ease(7, dt);
      if (d > 0.01) {
        w.x += (x / d) * w.speed * dt;
        w.z += (z / d) * w.speed * dt;
        w.face = turn(w.face, blocked ? Math.atan2(px, pz) : Math.atan2(x, z), ease(6, dt));
      }
    }
    const wet = this.world.rain.value > 0.12;
    for (const p of this.drenched) p.umbrella = wet;
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const real = this.last ? (now - this.last) / 1000 : 1 / 60;
    this.last = now;
    const dt = Math.min(Math.max(real, 0.001), 0.05);
    this.time += dt;
    this.moveTime(dt);
    this.moveWalkers(dt);
    if (this.ride) this.moveRide(dt);
    const aboard = !!this.ride && this.ride.phase !== "wait";
    if (this.landing !== null) this.land(dt);
    else if (!aboard) this.movePlayer(dt);
    this.world.update(dt, this.pos, this.vel, [this.pos, ...this.walkers.map((w) => w.who)]);
    this.play(this.time, dt, this.look);
    this.live(this.time, dt, this.pos, this.look);
    this.people.update(dt, this.look, this.view.low ? 115 : 44);

    // The camera trails slightly and looks a little ahead of where you're going.
    const k = ease(7, dt);
    if (!aboard && this.landing === null) {
      this.look.x += (this.pos.x + this.vel.x * 0.22 - this.look.x) * k;
      this.look.z += (this.pos.z + this.vel.z * 0.22 - this.look.z) * k;
      // The project board is taller than the overhead view, so lift the camera to fit it in.
      const board = this.near?.kind === "board" && !this.view.low && this.view.forward.z < -0.1;
      this.view.least = board ? 21 : 0;
      this.look.y += (stepHeight(this.pos) + (board ? 4.6 : 0.9) - this.look.y) * ease(5, dt);
    }
    // The lower view sees much further ahead than behind, so its shadows sit further forward.
    this.lights.follow(this.view.low ? this.ahead.set(this.look.x + this.view.right.z * 20, this.look.y, this.look.z - this.view.right.x * 20) : this.look);
    this.renderer.info.autoReset = false;
    this.renderer.info.reset();
    this.world.far.visible = this.view.horizon;
    const out = this.player.root;
    this.view.render(this.scene, this.look, ease(10, dt), this.calm ? 1 : dt / 0.9, dt, out.visible ? this.middle.set(out.position.x, out.position.y + 0.9, out.position.z) : null);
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
    window.clearTimeout(this.leaving);
    this.stop.abort();
    this.resizer.disconnect();
    this.view.dispose();
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.Line)) return;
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
