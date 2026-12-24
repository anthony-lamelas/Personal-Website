import * as THREE from "three";
import { galactic, type Folk } from "./folk";
import { LEVELS, Pace } from "./pace";
import { Character, PLAYER } from "./character";
import { pickShip } from "./arrivals";
import { STANDING, WALKERS } from "./crowd";
import { AWAY, COME, HOP, airTime, arc } from "./flight";
import { games } from "./games";
import { DISTRICTS, DOORS, LIDO, LIFT, MONUMENT, OBSTACLES, PLACES, QUARTER, RAMP_SLOPE, RIDES, SHIP, SHIP_OBSTACLES, SPAWN, WALKABLE, heightAt, onTerrace, placeNear, rampFoot, upSteps, type Place } from "./layout";
import { life } from "./life";
import { CityLights, hourNow, hoursTo, wrapHour } from "./lighting";
import { PLAYER_RADIUS, RUN_SPEED, WALK_SPEED, ease, resolve, steer, turn, type Obstacles, type Vec } from "./movement";
import { People, type Person } from "./people";
import { PixelView } from "./pixelView";
import { DECK_Y, STOPS, stepHeight, type StopId } from "./rail";
import type { RideId, Ridable } from "./rides";
import { speeder } from "./speeder";
import { HALL, LANDING, BALCONY, floorAt, UNDER_OBSTACLES, UNDER_WALK } from "./under/plan";
import type { Under } from "./under";
import { buildWorld } from "./world";
import type { Mark } from "./marks";

/** Who works behind the counters. */
const KEEPERS: Folk[] = ["twilek", "human", "rodian", "togruta", "ithorian"];
const KEYS: Record<string, [number, number]> = {
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};

export type GameHud = { /** The first pictures are up. */ ready(): void; /** The ship is down and the visitor is out. */ landed(): void; fps(value: number): void; moved(): void; near(place: Place | null): void; open(place: Place): void; stick(s: { x: number; y: number; dx: number; dy: number } | null): void; sprint(on: boolean): void; view(low: boolean): void; ride(news: string | null): void; aboard(on: boolean): void; /** The lift is moving: which level it has reached, and whether to black out the picture. Null when it's over. */ lift(at: { level: number | null; dark: boolean } | null): void; iris(shut: boolean): void; dial(): void; keys(): void };

type Walker = { who: Person; route: Vec[]; next: number; pace: number };

/** A train trip: waiting on the platform, stepping aboard, then riding. */
type Ride = { id: StopId; name: string; phase: "wait" | "board" | "go"; t: number; zoom: number; low: boolean };

/** A trip in the speeder: it flies in, you jump in, it flies there, you jump out, and it leaves. */
type Hop = { to: Vec; face: number; place?: Place; phase: "come" | "in" | "go" | "out" | "away"; t: number; from: THREE.Vector3; over: THREE.Vector3; metres: number; lag: THREE.Vector3 };

/** A go on a fairground ride: up the steps, wait for a seat, climb in, go round, climb out and walk back. */
type Trip = { id: RideId; ride: Ridable; phase: "walk" | "wait" | "in" | "go" | "out" | "back"; t: number; next: number; zoom: number; low: boolean };

/** A trip in the freight lift: walk in, doors shut, ride, doors open, walk out. */
type Drop = { down: boolean; phase: "in" | "shut" | "ride" | "open" | "out"; t: number; low: boolean; zoom: number; dark: boolean };
/** Walking through the club's door of water: it closes over the picture, and opens on the other side. */
type Tunnel = { into: boolean; t: number };
const TUNNEL_TIME = 0.62, REVEAL = 3.2;
const SURFACE = 5127, BOTTOM = 718, DROP_TIME = 5.4;

/** The room an easter egg's sign takes up. Matches .sign-egg in city.css. */
const EGG_SIGN = { beside: "(min-aspect-ratio: 6/5) and (min-width: 700px)", width: 560, share: 0.46, gap: 40, below: 0.46 };
const LAND_FROM = 20, LAND_BACK = 46, LAND_TIME = 4.4, OPEN_TIME = 0.9, STROLL = 2.5, SEAT_Y = 0.2;

export class CityGame {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private view: PixelView;
  lights: CityLights;
  private world: ReturnType<typeof buildWorld>;
  private obstacles: Obstacles;
  /** Seconds into the landing, or null once the visitor has stepped out. */
  private landing: number | null = -0.3;
  /** The visitor is on their way out of the ship. */
  private strolling = false;
  private arrival = pickShip();
  /** Pictures drawn so far. The first few are slow, so the landing waits for them. */
  private pictures = 0;
  private ride: Ride | null = null;
  private hop: Hop | null = null;
  private trip: Trip | null = null;
  private drop: Drop | null = null;
  private tunnel: Tunnel | null = null;
  /** Seconds since arriving in the club, while the camera is still taking it in. */
  private awe = REVEAL;
  /** The underworld, once it has been fetched and built. */
  private under: Under | null = null;
  private fetching: Promise<typeof import("./under")> | null = null;
  private below = false;
  /** How far open the doors are, up here and down there. */
  private doors = { up: 0, down: 0 };
  /** Whether everything has stopped because the visitor is busy with something that fills the screen. */
  private resting = false;
  private speeder: ReturnType<typeof speeder>;
  private sprint = true;
  private calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  private player = new Character(PLAYER);
  private pos: Vec = { ...SPAWN };
  private vel: Vec = { x: 0, z: 0 };
  private face = Math.PI * 0.95;
  private look = new THREE.Vector3(SPAWN.x, 0.9, SPAWN.z);
  /** The easter egg being shown off, and how far through its glide the camera is. */
  private shown: Place | null = null;
  private glide = 0;
  /** Where the camera really looks: `look`, or part of the way over to an easter egg. */
  private eye = new THREE.Vector3();
  private ahead = new THREE.Vector3();
  private middle = new THREE.Vector3();
  private spin = new THREE.Quaternion();
  people: People;
  private walkers: Walker[];
  private play: ReturnType<typeof games>;
  private live: ReturnType<typeof life>;
  /** Whoever is in the old quarter, and puts an umbrella up when it rains there. */
  private drenched: Person[];
  private time = 0;
  /** The time of day in the city, and the one picked on the dial, if any. */
  private hour = hourNow();
  private chosen: number | null = null;
  private near: Place | null = null;
  private paused = false;
  private reading = false;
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
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.lights = new CityLights(this.scene, this.hour);
    const ship = this.arrival, hull = SHIP_OBSTACLES[ship];
    this.world = buildWorld(this.scene, this.lights, ship, this.calm);
    this.obstacles = { boxes: [...OBSTACLES.boxes, ...hull.boxes], circles: [...OBSTACLES.circles, ...hull.circles] };
    this.world.tell(this.hour);
    this.scene.add(this.player.root);
    this.speeder = speeder(this.scene, this.lights.lamps);
    this.people = new People(this.scene);
    this.walkers = WALKERS.map(({ outfit, route, pace, height }) => ({ who: this.people.add(outfit.coat ? galactic(outfit) : outfit, height).at(route[0].x, route[0].z), route, pace, next: 1 }));
    for (const { outfit, at, face } of STANDING) this.people.add(galactic({ ...outfit, coat: false }, KEEPERS)).at(at.x, at.z, face);
    for (const [top, x, z, face] of this.world.staff) this.people.add({ ...galactic({ top, legs: 0x33394a, shoes: 0x2a2228, hair: 0x2a2024, skin: 0xc98d63, coat: false }, KEEPERS), top }).at(x, z, face);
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
    if (this.calm) { this.landing = null; this.world.open(1); hud.landed(); }
    else {
      this.world.fly(LAND_FROM, LAND_BACK);
      this.world.open(0);
      this.player.root.visible = false;
      this.view.zoom = 21;
    }
    this.resizer = new ResizeObserver(() => this.view.resize());
    this.resizer.observe(box);
    this.listen();
    this.warm(this.scene).catch(console.error).then(() => { if (!this.stop.signal.aborted) this.raf = requestAnimationFrame(this.frame); });
  }

  /**
   * Gets a scene's shaders built and its pictures onto the graphics card before it's shown, so that nothing
   * hitches the first time it comes into view. Done when it's ready, or after a wait nobody should sit through.
   */
  private async warm(scene: THREE.Scene) {
    const maps = new Set<THREE.Texture>(), plain: number[] = [THREE.NearestFilter, THREE.LinearFilter];
    const keep = (t: unknown) => { if (t instanceof THREE.Texture && !t.isRenderTargetTexture && t.image) maps.add(t); };
    scene.traverse((o) => {
      for (const m of [(o as THREE.Mesh).material ?? []].flat() as (THREE.MeshToonMaterial & Partial<THREE.ShaderMaterial>)[]) {
        keep(m.map); keep(m.emissiveMap); keep(m.alphaMap);
        for (const u of Object.values(m.uniforms ?? {})) keep(u.value);
      }
    });
    const built = Promise.race([this.view.compile(scene), new Promise((done) => setTimeout(done, 8000))]);
    let since = performance.now();
    for (const t of maps) {
      if (this.stop.signal.aborted || this.lost) return;
      // Smaller copies are only any use to pictures that blend between them.
      if (plain.includes(t.minFilter)) t.generateMipmaps = false;
      this.renderer.initTexture(t);
      if (performance.now() - since > 12) { await new Promise((next) => setTimeout(next)); since = performance.now(); }
    }
    await built;
  }

  zoom(by: number) {
    this.view.zoom = Math.min(23, Math.max(6, this.view.zoom * by));
  }

  /** Swaps between the overhead view and the lower one that looks out over the city. */
  switchView() {
    const low = (this.view.low = !this.view.low);
    this.lights.reach(low ? 42 : 27);
    this.under?.lights.reach(low ? 42 : 27);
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
  /** Holds the visitor still while a sign is up, or while they pick a time. */
  pause(place: Place | null, held = !!place) {
    const on = (this.reading = !!place);
    this.paused = held;
    if (place?.shot) this.shown = place;
    // Keep the visitor in view beside the sign, where there's room for both.
    this.view.aside = on && !place?.shot && this.box.clientWidth > 1000 ? 0.18 : 0;
    this.keys.clear();
    this.goal = null;
    this.mouseDown = false;
    if (this.stick) this.setStick(null);
  }

  /** Opens whatever the visitor is standing by, gets them on a ride, or lets them off one. */
  use() {
    if (this.trip) this.getOff();
    else if (this.near?.kind === "lift") this.takeLift();
    else if (this.near?.kind === "ride") this.getOn(this.near.id as RideId);
    else if (this.near) this.hud.open(this.near);
  }

  private getOn(id: RideId) {
    const ride = this.world.rides[id];
    ride.call();
    this.trip = { id, ride, phase: "walk", t: 0, next: 0, zoom: this.view.zoom, low: this.view.low };
    this.world.signs.aboard = true;
    this.near = null;
    this.goal = null;
    this.marker.visible = false;
    this.vel = { x: 0, z: 0 };
    this.mouseDown = false;
    if (this.stick) this.setStick(null);
    this.hud.near(null);
    this.hud.aboard(true);
    this.hud.ride(RIDES[id].news);
  }

  /** Off the ride early. In mid-air that means straight back to where they got on. */
  private getOff() {
    const r = this.trip!;
    if (r.phase === "walk" || r.phase === "wait") { r.ride.free(); r.phase = "back"; r.next = Math.max(0, r.next - 1); this.hud.ride(null); this.hud.aboard(false); }
    else if (r.phase === "go") this.endTrip();
  }

  private endTrip() {
    const r = this.trip!;
    r.ride.free();
    this.sitBack(r);
    this.world.signs.aboard = false;
    this.trip = null;
    this.player.seated = this.player.whoop = false;
    this.player.root.rotation.set(0, Math.PI / 4, 0);
    this.arrive(RIDES[r.id].spot, Math.PI / 4);
    this.hud.ride(null);
    this.hud.aboard(false);
  }

  /** The view goes back to how it was before the ride. */
  private sitBack(r: Trip) {
    if (r.phase !== "go") return;
    this.view.zoom = r.zoom;
    if (this.view.low !== r.low) this.switchView();
  }

  private moveTrip(dt: number) {
    const r = this.trip!, who = this.player.root, { steps, spot, zoom } = RIDES[r.id], seat = r.ride.seat, top = steps[steps.length - 1];
    r.t += dt;
    let rate = 7;
    // The coaster is seen from its far side, where the big wheel isn't in the way.
    if (!this.calm && r.id === "coaster" && ["walk", "wait", "in"].includes(r.phase)) this.view.orbit = turn(this.view.orbit, Math.PI / 4 + 0.6, ease(2.2, dt));
    if (r.phase === "walk" || r.phase === "back") {
      const to = r.phase === "walk" ? steps[r.next] : r.next < 0 ? { ...spot, y: 0 } : steps[r.next], way = this.ahead.set(to.x, to.y, to.z).sub(who.position), d = way.length(), by = 2.6 * dt;
      if (Math.hypot(way.x, way.z) > 0.02) this.face = turn(this.face, Math.atan2(way.x, way.z), ease(11, dt));
      if (d > by) who.position.addScaledVector(way, by / d);
      else {
        who.position.set(to.x, to.y, to.z);
        if (r.phase === "walk") { if (++r.next === steps.length) { r.phase = "wait"; r.next--; } }
        else if (--r.next < -1) { const face = this.face; this.endTrip(); this.face = face; who.rotation.y = face; return; }
      }
      who.rotation.set(0, this.face, 0);
      this.player.update(dt, 2.6);
    } else if (r.phase === "wait") {
      const at = seat.getWorldPosition(this.ahead);
      this.face = turn(this.face, Math.atan2(at.x - who.position.x, at.z - who.position.z), ease(6, dt));
      who.rotation.set(0, this.face, 0);
      this.player.update(dt, 0);
      if (r.ride.state === "ready") { r.phase = "in"; r.t = 0; }
    } else if (r.phase === "in" || r.phase === "out") {
      const f = Math.min(1, r.t / (HOP * 1.4)), e = r.phase === "in" ? f : 1 - f;
      seat.getWorldPosition(this.ahead);
      who.position.set(top.x, top.y, top.z).lerp(this.ahead, e);
      who.position.y += Math.sin(f * Math.PI) * 0.45;
      seat.getWorldQuaternion(this.spin);
      who.quaternion.setFromAxisAngle(this.ahead.set(0, 1, 0), this.face).slerp(this.spin, e);
      this.player.seated = e > 0.55;
      this.player.update(dt, 0);
      if (f === 1 && r.phase === "in") {
        r.phase = "go";
        r.ride.go();
        r.zoom = this.view.zoom;
        r.low = this.view.low;
        this.view.zoom = zoom;
        // The lower view is the one with the skyline in it.
        if (!r.low) this.switchView();
        this.hud.ride(null);
      } else if (f === 1) { r.phase = "back"; r.next = steps.length - 2; r.ride.free(); this.hud.aboard(false); }
    } else {
      const was = who.position.y;
      seat.getWorldPosition(who.position);
      seat.getWorldQuaternion(who.quaternion);
      this.player.whoop = r.id !== "wheel" && (who.position.y - was) / dt < -2.2;
      this.player.update(dt, 0);
      rate = r.id === "tower" ? 26 : 9;
      if (!this.calm && r.id === "wheel") this.view.orbit = THREE.MathUtils.smootherstep(r.ride.progress, 0.04, 0.96) * Math.PI * 2;
      // Round to the side of the tower they're sitting on.
      if (!this.calm && r.id === "tower") this.view.orbit += (-0.6 - this.view.orbit) * ease(1.4, dt);
      // Follows the coaster from behind and a little to one side.
      if (!this.calm && r.id === "coaster" && r.ride.progress > 0.02 && r.ride.progress < 0.93) {
        const on = this.ahead.set(0, 0, 1).applyQuaternion(who.quaternion);
        this.view.orbit = turn(this.view.orbit, Math.atan2(-on.x, -on.z) + 0.6 - Math.PI / 4, ease(1.7, dt));
      }
      if (r.ride.state === "back") { this.sitBack(r); this.player.whoop = false; this.face = Math.atan2(spot.x - top.x, spot.z - top.z) || Math.PI / 4; r.phase = "out"; r.t = 0; }
    }
    this.look.lerp(this.ahead.set(who.position.x, who.position.y + 0.9, who.position.z), ease(rate, dt));
  }

  /** Sends the speeder to take the visitor to a district, or to a place whose sign then opens. */
  visit(id: string) {
    const place = PLACES.find((p) => p.id === id), district = DISTRICTS.find((d) => d.id === id), spot = place?.drop ?? place?.spot ?? district?.spot;
    if (!spot) return;
    if (this.landing !== null) this.touchDown();
    if (this.below || this.drop) this.comeUp();
    if (place && this.near === place && !this.ride && !this.flying) { this.hud.open(place); return; }
    this.pause(null);
    const to = { ...spot }, face = place ? Math.atan2(place.icon.x - spot.x, place.icon.z - spot.z) : Math.PI / 4, metres = Math.hypot(to.x - this.pos.x, to.z - this.pos.z);
    // Already in the air, or on a train: the speeder turns off from wherever that is.
    const aloft = this.flying && this.hop!.phase !== "come", train = !!this.ride && this.ride.phase !== "wait", perch = this.trip && ["in", "go", "out"].includes(this.trip.phase) ? this.player.root.position.clone() : null, riding = train || !!perch;
    this.endRide();
    if (this.trip) this.endTrip();
    if (this.calm || (!aloft && !riding && metres < 3)) { this.setDown({ to, face, place }); return; }
    const car = this.speeder.group;
    this.near = null;
    this.goal = null;
    this.hud.near(null);
    this.hud.ride(`Flying to ${place?.name ?? district?.name ?? "Experience"}`);
    // It pulls up beside the visitor, on the side with a clear way in.
    const r = this.view.right, beside = (p: Vec) => new THREE.Vector3(p.x + r.x * 1.7, heightAt(p) + 0.25, p.z + r.z * 1.7);
    this.hop = { to, face, place, phase: "come", t: 0, from: new THREE.Vector3(), over: beside(this.pos), metres, lag: new THREE.Vector3() };
    if (aloft || riding) {
      if (perch) car.position.copy(perch);
      else if (riding) car.position.set(this.look.x, DECK_Y + 2.5, this.look.z);
      this.takeOff();
    } else {
      this.hop.from.copy(this.hop.over).addScaledVector(r, -26).add(new THREE.Vector3(r.z * 9, 9, -r.x * 9));
      car.position.copy(this.hop.from);
      car.rotation.set(0, Math.atan2(r.x, r.z), 0);
    }
    car.visible = true;
  }

  /** Stops the picture while something else fills the screen, so a game has the computer to itself. */
  rest(on: boolean) { this.resting = on; }

  /** The dealer sees sense, and the visitor backs a droid. */
  rethink() { this.under?.rethink(); }
  back(side: 0 | 1) {
    const names = ["Redline", "Bolts"];
    this.under?.back(side, (won, winner) => { this.say(`${names[winner]} wins. ${won ? "You called it" : "Better luck next time"}`, 5); });
    this.say(`Your money's on ${names[side]}`, 4);
  }
  private said = 0;
  /** Puts up a line of news for a few seconds. */
  private say(news: string, seconds: number) { this.hud.ride(news); this.said = seconds; }

  private fetchUnder() { return (this.fetching ??= import("./under")); }

  /** Into the tunnel at the club door, or back out of it. */
  private stepIn(into: boolean) {
    this.tunnel = { into, t: 0 };
    this.near = null; this.goal = null; this.marker.visible = false; this.mouseDown = false;
    if (this.stick) this.setStick(null);
    this.hud.near(null);
    if (this.calm) this.through(); else this.hud.iris(true);
  }

  /** Out at the other end. */
  private through() {
    const { into } = this.tunnel!, down = this.under!, to = down.landing(into);
    this.tunnel = null;
    down.swap(into);
    this.standAt(to.x, to.z);
    this.face = to.face;
    this.player.root.rotation.y = to.face;
    this.vel = { x: 0, z: 0 };
    this.awe = into && !this.calm ? 0 : REVEAL;
    this.hud.iris(false);
  }

  private moveTunnel(dt: number) {
    const w = this.tunnel!, z = w.into ? -1 : 1;
    w.t += dt;
    this.pos = { x: this.pos.x, z: this.pos.z + z * 1.5 * dt };
    this.face = turn(this.face, w.into ? Math.PI : 0, ease(11, dt));
    this.player.root.position.set(this.pos.x, 0, this.pos.z);
    this.player.root.rotation.y = this.face;
    this.player.update(dt, 1.5);
    if (w.t > TUNNEL_TIME) this.through();
  }

  private takeLift() {
    if (this.drop) return;
    this.near = null;
    this.goal = null;
    this.marker.visible = false;
    this.vel = { x: 0, z: 0 };
    this.mouseDown = false;
    if (this.stick) this.setStick(null);
    this.hud.near(null);
    const drop = (this.drop = { down: !this.below, phase: "in", t: 0, low: this.view.low, zoom: this.view.zoom, dark: false } as Drop);
    if (drop.down) this.fetchUnder().then((m) => { if (!this.stop.signal.aborted) this.make = m.buildUnder; }).catch((e) => { console.error(e); this.fetching = null; if (this.drop === drop) this.drop = null; this.hud.lift(null); this.say("The lift is stuck. Try again in a moment", 4); });
  }
  private make: (() => Under) | null = null;

  /** Moves the visitor, the camera and the light over to the city or the underworld. */
  private enter(below: boolean) {
    const to = below ? this.under!.scene : this.scene, lights = below ? this.under!.lights : this.lights;
    this.below = below;
    to.add(this.player.root, this.marker);
    this.view.wear(lights.haze, lights.stars, lights.from);
    lights.reach(this.view.low ? 42 : 27);
  }

  private standAt(x: number, z: number) {
    this.pos = { x, z };
    this.face = Math.PI / 2;
    this.player.root.position.set(x, 0, z);
    this.player.root.rotation.set(0, this.face, 0);
    this.look.set(x, 0.9, z);
  }

  /** Straight back to the city, for someone who has picked a place from the menu. */
  private comeUp() {
    if (this.drop) this.lookAsBefore(this.drop);
    this.drop = this.tunnel = null;
    this.awe = REVEAL;
    this.under?.swap(false);
    this.hud.iris(false);
    this.doors.up = this.doors.down = 0;
    this.hud.lift(null);
    this.enter(false);
    this.standAt(LIFT.x + 2.7, LIFT.z);
  }

  private dim(dark: boolean, level: number | null = null) { this.drop!.dark = dark; this.hud.lift({ level, dark }); }

  /** Any key or click jumps to the end of the lift ride. */
  private skipLift() {
    const d = this.drop!;
    if (d.t < 0.3 && d.phase === "in") return;
    if (d.phase === "in" || d.phase === "shut" || d.phase === "ride") { if (!this.under && !this.make) return; this.dig(); this.lookAsBefore(d); this.arriveBy(d); d.t = 9; }
    this.leaveLift();
  }

  /** The ride is watched from overhead and close in. Leaving it early puts the view back the way the visitor had it. */
  private lookAsBefore(d: Drop) {
    if (d.phase !== "ride") return;
    this.view.zoom = d.zoom;
    if (d.low && !this.view.low) this.switchView();
  }

  /** Builds the underworld the first time it's needed, and starts getting it ready to be seen. */
  private dig() {
    if (this.under) return;
    this.under = this.make!();
    this.warm(this.under.scene).catch(console.error);
  }

  private arriveBy(d: Drop) {
    this.enter(d.down);
    this.standAt((d.down ? LANDING : LIFT).x, (d.down ? LANDING : LIFT).z);
    d.phase = "open";
    d.t = 0;
  }

  private leaveLift() {
    const d = this.drop!, home = d.down ? LANDING : LIFT;
    this.standAt(home.x + 2.8, home.z);
    this.view.zoom = d.zoom;
    this.drop = null;
    this.hud.lift(null);
  }

  private moveLift(dt: number) {
    const d = this.drop!, who = this.player.root, side = d.phase === "in" || d.phase === "shut" ? !d.down : d.down, home = side ? LANDING : LIFT;
    d.t += dt;
    const walk = (x: number) => {
      const dx = x - this.pos.x, dz = home.z - this.pos.z, far = Math.hypot(dx, dz), by = Math.min(far, 2.4 * dt);
      if (far > 0.06) { this.face = turn(this.face, Math.atan2(dx, dz), ease(11, dt)); this.pos = { x: this.pos.x + (dx / far) * by, z: this.pos.z + (dz / far) * by }; }
      who.position.set(this.pos.x, Math.abs(this.pos.x - home.x) < 1.35 ? 0.14 : 0, this.pos.z);
      who.rotation.y = this.face;
      this.player.update(dt, far > 0.06 ? 2.4 : 0);
      return far < 0.06;
    };
    if (d.phase === "in") {
      if (walk(home.x + 0.1) || d.t > 3) { d.phase = "shut"; d.t = 0; }
    } else if (d.phase === "shut") {
      this.face = turn(this.face, Math.PI / 2, ease(7, dt));
      who.rotation.y = this.face;
      this.player.update(dt, 0);
      if (d.t > 0.9 && !d.dark) this.dim(true);
      // Building the place takes a moment, so it's done in the dark.
      if (d.t > 1.25 && (this.under || this.make)) {
        this.dig();
        if (this.calm) { this.arriveBy(d); this.leaveLift(); return; }
        this.enter(true);
        d.phase = "ride";
        d.t = 0;
        if (this.view.low) this.switchView();
        this.view.straighten();
        this.view.zoom = 9.5;
        who.rotation.set(0, Math.PI / 4, 0);
      }
    } else if (d.phase === "ride") {
      const { shaft } = this.under!, f = Math.min(1, d.t / DROP_TIME), e = THREE.MathUtils.smootherstep(f, 0, 1), level = Math.round(d.down ? SURFACE + (BOTTOM - SURFACE) * e : BOTTOM + (SURFACE - BOTTOM) * e), at = shaft.group.position;
      shaft.slide((d.down ? 1 : -1) * e * 118);
      who.position.set(at.x + 0.2, 0.02 + Math.sin(d.t * 31) * 0.012 * Math.sin(f * Math.PI), at.z + 0.2);
      this.player.update(dt, 0);
      this.look.set(at.x, 1.25, at.z);
      this.dim(d.t < 0.2 || f > 0.94, level);
      if (f === 1 && d.t > DROP_TIME + 0.15) {
        this.arriveBy(d);
        this.view.zoom = d.zoom;
        if (d.low) this.switchView();
      }
    } else if (d.phase === "open") {
      if (d.t > 0.15 && d.dark) this.dim(false);
      this.player.update(dt, 0);
      if (d.t > 1) { d.phase = "out"; d.t = 0; }
    } else if (walk(home.x + 2.8) || d.t > 3) { this.leaveLift(); return; }
    if (d.phase !== "ride") this.look.lerp(this.ahead.set(this.pos.x + 0.5, 1.2, this.pos.z), ease(5, dt));
  }

  /** The doors open for anyone who comes near, and shut behind them. */
  private moveDoors(dt: number) {
    const d = this.drop, near = (home: Vec) => Math.hypot(this.pos.x - home.x - 1, this.pos.z - home.z) < 3.4;
    const want = d ? d.phase === "in" || d.phase === "out" || d.phase === "open" : near(this.below ? LANDING : LIFT), key = this.below ? "down" : "up";
    this.doors[key] += (Number(want) - this.doors[key]) * ease(want ? 5 : 7, dt);
    const house = this.below ? this.under!.lift : this.world.lift;
    house.open(this.doors[key]);
    house.level(this.below ? BOTTOM : SURFACE);
  }

  /** True until the visitor is back on their feet; after that the speeder is only flying away. */
  private get flying() { return !!this.hop && this.hop.phase !== "away"; }

  private takeOff() {
    const h = this.hop!, r = this.view.right;
    h.phase = "go";
    h.t = 0;
    h.from = this.speeder.group.position.clone();
    h.over = new THREE.Vector3(h.to.x + r.x * 1.7, heightAt(h.to) + 0.25, h.to.z + r.z * 1.7);
    h.metres = Math.hypot(h.over.x - h.from.x, h.over.z - h.from.z);
    h.lag = this.look.clone().sub(h.from);
    this.player.seated = true;
    this.player.root.visible = true;
    // Every place was laid out to be seen from this side first.
    this.view.straighten();
  }

  /** Puts the visitor on the ground where they asked to go. */
  private setDown({ to, face, place }: Pick<Hop, "to" | "face" | "place">) {
    this.player.seated = false;
    this.player.root.rotation.set(0, face, 0);
    this.arrive(to, face);
    // After a full trip the camera is already on its way here.
    if (this.hop?.phase !== "out") this.look.set(to.x, heightAt(to) + 0.9, to.z);
    this.view.straighten();
    this.hud.ride(null);
    if (this.hop) { this.hop.phase = "away"; this.hop.t = 0; this.hop.from = this.speeder.group.position.clone(); }
    if (place) this.hud.open(place);
  }

  /** Any key or click jumps to the end of the trip. */
  private skip() {
    const h = this.hop!;
    // The press that chose the place doesn't count.
    if (h.phase === "come" && h.t < 0.25) return;
    this.setDown(h);
    this.speeder.group.visible = false;
    this.hop = null;
  }

  private fly(dt: number) {
    const h = this.hop!, car = this.speeder.group, was = car.position.clone(), who = this.player.root;
    h.t += dt;
    if (h.phase === "come") {
      const f = Math.min(1, h.t / COME), e = 1 - Math.pow(1 - f, 3);
      car.position.lerpVectors(h.from, h.over, e);
      this.face = turn(this.face, Math.atan2(car.position.x - this.pos.x, car.position.z - this.pos.z), ease(8, dt));
      who.rotation.y = this.face;
      this.player.update(dt, 0);
      if (f === 1) { h.phase = "in"; h.t = 0; }
    } else if (h.phase === "in" || h.phase === "out") {
      // A jump over the side, in or out.
      const f = Math.min(1, h.t / HOP), e = h.phase === "in" ? f : 1 - f, foot = h.phase === "in" ? this.pos : h.to, y = heightAt(foot);
      who.position.set(foot.x + (car.position.x - foot.x) * e, y + (car.position.y + SEAT_Y - y) * e + Math.sin(f * Math.PI) * 0.7, foot.z + (car.position.z - foot.z) * e);
      this.player.seated = e > 0.6;
      who.rotation.set(0, h.phase === "in" ? car.rotation.y : turn(car.rotation.y, h.face, f), 0);
      this.player.update(dt, 0);
      if (h.phase === "out") this.look.lerp(this.ahead.set(foot.x, y + 0.9, foot.z), ease(9, dt));
      if (f === 1) { if (h.phase === "in") this.takeOff(); else { this.setDown(h); return; } }
    } else if (h.phase === "go") {
      const f = Math.min(1, h.t / airTime(h.metres)), { along, up } = arc(f, h.metres);
      car.position.lerpVectors(h.from, h.over, along);
      car.position.y += up;
      if (f === 1) { h.phase = "out"; h.t = 0; }
    } else {
      const f = Math.min(1, h.t / AWAY), r = this.view.right;
      car.position.copy(h.from).addScaledVector(r, 34 * f * f);
      car.position.x += r.z * 14 * f * f;
      car.position.z -= r.x * 14 * f * f;
      car.position.y += 15 * f * f;
      if (f === 1) { car.visible = false; this.hop = null; return; }
    }
    // Nose into the turn, lifting as it climbs.
    const v = car.position.clone().sub(was).divideScalar(dt), flat = Math.hypot(v.x, v.z);
    const yaw = flat > 1.5 ? turn(car.rotation.y, Math.atan2(v.x, v.z), ease(7, dt)) : car.rotation.y, bank = flat > 1.5 ? Math.sin(Math.atan2(v.x, v.z) - car.rotation.y) : 0;
    car.rotation.y = yaw;
    car.rotation.x += (Math.max(-0.5, Math.min(0.4, -Math.atan2(v.y, flat + 6))) - car.rotation.x) * ease(8, dt);
    car.rotation.z += (-bank * 0.7 - car.rotation.z) * ease(8, dt);
    car.position.y += h.phase === "go" || h.phase === "away" ? 0 : Math.sin(this.time * 5) * 0.012;
    this.speeder.burn(v.length(), this.time);
    if (h.phase !== "go") return;
    who.position.copy(car.position).add(this.ahead.set(0, SEAT_Y, 0).applyEuler(car.rotation));
    who.rotation.copy(car.rotation);
    this.player.update(dt, 0);
    // The camera closes in on the speeder and then keeps up with it exactly, so it can't leave a narrow screen.
    this.look.copy(car.position).add(h.lag.multiplyScalar(1 - ease(5, dt)));
  }

  /** Glides the camera over to an easter egg while its sign is up, and back again after. */
  private present(dt: number) {
    const place = this.shown, shot = place?.shot;
    this.eye.copy(this.look);
    if (!place || !shot) return;
    this.glide = this.calm ? Number(this.reading) : THREE.MathUtils.clamp(this.glide + (this.reading ? dt / 1.1 : -dt / 0.8), 0, 1);
    const on = (this.view.shot.on = THREE.MathUtils.smootherstep(this.glide, 0, 1));
    this.world.signs.frame(place.id, on, Math.min(1, this.view.shot.zoom / 15));
    if (!this.glide) { this.shown = null; return; }
    this.eye.lerp(place.id === "dragon" && !this.calm ? this.world.dragon : this.ahead.set(shot.x, shot.y, shot.z), on);
    // Fits it into the space the sign leaves free, which is to its left or above it.
    const { clientWidth: W, clientHeight: H } = this.box, side = window.matchMedia(EGG_SIGN.beside).matches;
    const sign = Math.min(EGG_SIGN.width, W * EGG_SIGN.share) + EGG_SIGN.gap, top = 76;
    const w = side ? W - sign : W, h = side ? H : H * (shot.above ?? EGG_SIGN.below) - top;
    // The lower view takes in more at the same zoom, so it moves closer.
    this.view.shot.zoom = Math.min(shot.far ?? 32, shot.w * Math.max(H / w, (0.7 * H) / h)) * (this.view.low ? 0.78 : 1);
    this.view.shot.aside = side ? sign / W / 2 : 0;
    this.view.shot.raise = side ? 0 : 0.5 - (top + h / 2) / H;
  }

  /** Marks these easter eggs as found, with a cheer for a new one. */
  found(ids: string[], fresh?: string) {
    this.world.signs.mark(ids);
    if (fresh && !this.calm) this.world.signs.cheer(fresh);
  }

  /** Shows how many visitors there have been, over the fountain. */
  visitors(count: number) {
    this.world.counted.count(count);
  }

  /** What's on the painted wall. A mark still being made goes over whatever is in its spot. */
  marks(all: Mark[], draft: Mark | null = null) {
    this.world.spray(draft ? [...all.filter((m) => m.spot !== draft.spot), draft] : all);
  }

  /** Calls a train to this platform, to ride to another stop. */
  travel(id: StopId) {
    const stop = STOPS.find((s) => s.id === id), here = placeNear(this.pos);
    if (!stop || this.flying || (this.ride && this.ride.phase !== "wait") || here?.kind !== "train") return;
    this.pause(null);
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

  /** On the train, or stepping onto it. */
  private get riding() { return !!this.ride && this.ride.phase !== "wait"; }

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
      if (!going) { this.player.root.visible = false; trains.summon(r.id, true); r.zoom = this.view.zoom; r.low = this.view.low; this.view.zoom = 21; if (!r.low) this.switchView(); r.phase = "go"; r.t = 0; }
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
    if (this.pictures >= 3) this.landing! += dt;
    const f = THREE.MathUtils.clamp(this.landing! / LAND_TIME, 0, 1);
    // It glides in, slows to a hover over the pad, then settles.
    const height = LAND_FROM * Math.pow(1 - f, 1.7), back = LAND_BACK * Math.pow(1 - f, 3);
    this.world.fly(height, back);
    if (f === 1) { this.stepOut(dt, this.landing! - LAND_TIME); return; }
    // Watch it come in, staying between it and the pad so both are in view. A narrow screen only has room for the ship.
    const wide = this.box.clientWidth > this.box.clientHeight;
    this.look.set(SHIP.x + (wide ? 2 : 1), 0.9 + height * (wide ? 0.7 : 0.9), SHIP.z + 2 + back * (wide ? 0.6 : 0.96));
  }

  /** The door opens, the ramp runs out, and the visitor walks down it and onto the pad. */
  private stepOut(dt: number, t: number) {
    const door = DOORS[this.arrival], foot = rampFoot(this.arrival), body = this.player.root, sill = SHIP.x + door.x;
    this.world.open(Math.min(1, t / OPEN_TIME));
    this.view.zoom = 12;
    if (!this.strolling) {
      if (t < OPEN_TIME * 0.8) { this.watch(sill, 1.4, foot.z, dt); return; }
      this.strolling = true;
      this.pos = { x: sill - 0.45, z: foot.z };
      this.face = Math.PI / 2;
      body.visible = true;
    }
    // Straight down the ramp, then round toward the middle of the pad.
    const x = SPAWN.x - this.pos.x, z = SPAWN.z - this.pos.z;
    if (this.pos.x > foot.x + 0.1) this.face = turn(this.face, Math.atan2(x, z), ease(5, dt));
    this.vel = { x: Math.sin(this.face) * STROLL, z: Math.cos(this.face) * STROLL };
    this.pos = { x: this.pos.x + this.vel.x * dt, z: this.pos.z + this.vel.z * dt };
    body.position.set(this.pos.x, this.rampHeight(), this.pos.z);
    body.rotation.y = this.face;
    this.player.update(dt, STROLL);
    this.watch(this.pos.x, body.position.y + 0.9, this.pos.z, dt);
    if (Math.hypot(x, z) < 0.5 || t > 8) this.touchDown();
  }

  private rampHeight() {
    const { x, floor } = DOORS[this.arrival];
    return THREE.MathUtils.clamp(floor - (this.pos.x - SHIP.x - x) * Math.tan(RAMP_SLOPE), 0, floor);
  }

  private watch(x: number, y: number, z: number, dt: number) {
    this.look.lerp(this.ahead.set(x, y, z), ease(4, dt));
  }

  /** The visitor takes over. Skipping early puts them at the foot of the ramp, or out on the pad if they weren't walking yet. */
  private touchDown() {
    if (this.strolling && this.rampHeight() > 0) { const foot = rampFoot(this.arrival); this.pos = { x: foot.x + 0.5, z: foot.z }; }
    this.strolling = false;
    this.landing = null;
    this.hud.landed();
    this.view.zoom = 15;
    this.world.fly(0);
    this.world.open(1);
    this.player.root.visible = true;
  }

  /** For checks: where the player is and what the graphics card is asked to draw. */
  get stats() {
    return { pos: { ...this.pos }, speed: Math.hypot(this.vel.x, this.vel.z), draws: this.draws };
  }
  private draws = 0;

  private listen() {
    const o = { signal: this.stop.signal }, release = () => { this.keys.clear(); this.mouseDown = false; this.setStick(null); };
    // The graphics card can be taken away, on a phone that's short of memory or a laptop that swaps cards. Nothing is
    // drawn until it's back, and what was on it is gone by then, so the city is fetched and built afresh.
    this.renderer.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.lost = true; }, o);
    this.renderer.domElement.addEventListener("webglcontextrestored", () => window.location.reload(), o);
    window.addEventListener("keydown", (e) => {
      if (this.landing !== null && !e.metaKey && !e.repeat) this.touchDown();
      if (this.paused || e.metaKey || e.ctrlKey || e.altKey) return;
      if (this.flying) { if (!e.repeat) this.skip(); return; }
      if (this.drop) { if (!e.repeat) this.skipLift(); return; }
      if (this.tunnel && !KEYS[e.code]) return;
      if (this.trip && (e.code === "KeyE" || e.code === "Escape")) { e.preventDefault(); if (!e.repeat) this.getOff(); return; }
      if (KEYS[e.code]) { e.preventDefault(); this.keys.add(e.code); this.goal = null; }
      if (e.code.startsWith("Shift") && !e.repeat) { this.sprint = !this.sprint; this.hud.sprint(this.sprint); }
      if (e.code === "KeyE" && this.near && !e.repeat) { e.preventDefault(); this.use(); return; }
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
      if (this.flying) { this.skip(); return; }
      if (this.drop) { this.skipLift(); return; }
      if (this.trip || this.tunnel || this.riding) return;
      this.box.setPointerCapture(e.pointerId);
      if (e.pointerType === "touch") this.setStick({ id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
      else { this.mouseDown = true; this.aim(e); }
    }, o);
    this.box.addEventListener("pointermove", (e) => {
      if (this.stick?.id === e.pointerId) {
        const dx = e.clientX - this.stick.x, dy = e.clientY - this.stick.y, k = Math.min(1, 56 / (Math.hypot(dx, dy) || 1));
        this.setStick({ ...this.stick, dx: dx * k, dy: dy * k });
      } else if (this.mouseDown && !this.riding) this.aim(e);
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
    this.stuck = 0;
    if (this.below) { const up = this.view.ground(e.clientX, e.clientY, BALCONY.y), q = floorAt(up) > BALCONY.y / 2 ? up : this.view.ground(e.clientX, e.clientY); this.goal = { x: q.x, z: q.z }; return; }
    // Platforms are above the ground, so a click on one means that height.
    const high = this.view.ground(e.clientX, e.clientY, DECK_Y), step = this.view.ground(e.clientX, e.clientY, MONUMENT.h), p = stepHeight(high) === DECK_Y ? high : onTerrace(step) === MONUMENT.h ? step : this.view.ground(e.clientX, e.clientY, stepHeight(this.pos) === DECK_Y ? DECK_Y : 0);
    this.goal = { x: p.x, z: p.z };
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
    const wish = this.wish(), before = this.pos, down = this.below ? this.under : null, height = down ? floorAt : heightAt, solid = down ? UNDER_OBSTACLES : this.obstacles;
    this.vel = steer(this.vel, wish, dt);
    const obstacles = { boxes: solid.boxes, circles: [...solid.circles] }, y = this.player.root.position.y;
    for (const o of (down ? down.people : this.people).all) if (Math.abs(o.x - before.x) < 3 && Math.abs(o.z - before.z) < 3 && Math.abs(o.y - y) < 1.2) obstacles.circles.push({ x: o.x, z: o.z, r: 0.3 });
    if (!down) for (const v of this.world.vans) obstacles.circles.push({ x: v.x, z: v.z, r: 1.35 });
    // Small steps, so a slow frame can't carry you through something thin.
    const steps = Math.max(1, Math.ceil((Math.hypot(this.vel.x, this.vel.z) * dt) / 0.15));
    let p = this.pos;
    for (let i = 0; i < steps; i++) {
      p = resolve({ x: p.x + (this.vel.x * dt) / steps, z: p.z + (this.vel.z * dt) / steps }, PLAYER_RADIUS, down ? UNDER_WALK : WALKABLE, obstacles);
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
    this.player.root.position.y += (height(p) - this.player.root.position.y) * ease(22, dt);
    const near = down ? placeNear(p, down.places) : placeNear(p);
    // Fetch the underworld as soon as someone comes near the way in.
    if (!down && !this.fetching && Math.hypot(p.x - LIFT.x, p.z - LIFT.z) < 14) this.fetchUnder().catch(() => { this.fetching = null; });
    if (near !== this.near) { this.near = near; this.hud.near(near); }
    if (down?.leaves(p)) this.stepIn(!down.within);
    this.player.root.rotation.y = this.face;
    this.player.update(dt, speed);
    this.marker.visible = !!this.goal;
    if (this.goal) this.marker.position.set(this.goal.x, height(this.goal) + 0.04, this.goal.z);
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
        if (w.x < LIDO.x1) w.y = heightAt(w);
        w.face = turn(w.face, blocked ? Math.atan2(px, pz) : Math.atan2(x, z), ease(6, dt));
      }
    }
    const wet = this.world.rain.value > 0.12;
    for (const p of this.drenched) p.umbrella = wet;
  }

  private pace = new Pace();
  private ticks = 0;
  private lost = false;

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    if (this.resting || this.lost) { this.last = 0; return; }
    const real = this.last ? (now - this.last) / 1000 : 1 / 60;
    if (this.last) this.pace.tick(real);
    this.last = now;
    const dt = Math.min(Math.max(real, 0.001), 0.05);
    this.time += dt;
    this.moveTime(dt);
    if (this.said > 0 && (this.said -= dt) <= 0) this.hud.ride(null);
    if (!this.below) this.moveWalkers(dt);
    if (this.ride) this.moveRide(dt);
    if (this.hop) this.fly(dt);
    // Also true for the whole of a speeder trip: the visitor isn't the one steering.
    const aboard = this.flying || !!this.trip || !!this.drop || !!this.tunnel || this.riding;
    this.view.least = this.hop?.phase === "go" ? 24 : 0;
    if (this.landing !== null) this.land(dt);
    else if (!aboard) this.movePlayer(dt);
    if (this.drop) this.moveLift(dt);
    if (this.tunnel) this.moveTunnel(dt);
    this.moveDoors(dt);
    const down = this.below ? this.under : null;
    if (down) down.update(dt, this.pos, this.lights);
    else this.world.update(dt, this.pos, this.vel, [this.pos, ...this.walkers.map((w) => w.who)], this.look);
    // After the rides have moved, so the visitor stays in their seat.
    if (this.trip) this.moveTrip(dt);
    if (this.view.orbit && (!this.trip || this.trip.phase === "out" || this.trip.phase === "back")) { const o = turn(0, this.view.orbit, 1) * (1 - ease(3.5, dt)); this.view.orbit = Math.abs(o) < 0.002 ? 0 : o; }
    if (!down) { this.play(this.time, dt, this.look); this.live(this.time, dt, this.pos, this.look); }
    const draw = LEVELS[this.pace.level];
    const reach = draw.crowd[this.view.low ? 1 : 0];
    (down ?? this).people.update(dt, this.look, reach, this.view.low ? 30 : reach, this.view.forward);

    // The camera trails slightly and looks a little ahead of where you're going.
    const k = ease(7, dt);
    if (!aboard && this.landing === null) {
      // Coming into the club, the camera starts on the whole of it and drifts back to you.
      const ax = HALL.x - 3.4, az = HALL.z - 3.4, awe = 1 - THREE.MathUtils.smootherstep((this.awe += this.awe < REVEAL ? dt : 0), REVEAL * 0.3, REVEAL), slow = awe ? 1 : k;
      // It leans towards the middle of the room, so nobody by the door is mostly looking at the dark outside it.
      const lean = down?.within && !this.view.low ? 0.3 : 0, x = THREE.MathUtils.lerp(this.pos.x + this.vel.x * 0.22, HALL.x, lean), z = THREE.MathUtils.lerp(this.pos.z + this.vel.z * 0.22, HALL.z, lean);
      if (down?.within) this.view.least = 17 + awe * 13;
      this.look.x += (THREE.MathUtils.lerp(x, ax, awe) - this.look.x) * slow;
      this.look.z += (THREE.MathUtils.lerp(z, az, awe) - this.look.z) * slow;
      // Some places are taller than the overhead view, so lift the camera to fit them in.
      const at = this.near, rise = at && !this.view.low && this.view.forward.z < -0.1 && Math.hypot(at.spot.x - this.pos.x, at.spot.z - this.pos.z) < at.r ? at.rise ?? 0 : 0;
      if (rise) this.view.least = at?.wide ?? 21;
      this.look.y += ((down ? floorAt(this.pos) : upSteps(this.pos)) + (rise || 0.9) - this.look.y) * ease(5, dt);
    }
    this.present(dt);
    // The lower view sees much further ahead than behind, so its shadows sit further forward.
    const { lights } = down ?? this;
    lights.follow(this.view.low ? this.ahead.set(this.eye.x + this.view.right.z * 20, this.eye.y, this.eye.z - this.view.right.x * 20) : this.eye);
    this.renderer.shadowMap.needsUpdate = !!draw.shadows && this.ticks++ % draw.shadows === 0;
    lights.sun.castShadow = !!draw.shadows;
    this.renderer.info.autoReset = false;
    this.renderer.info.reset();
    this.world.far.visible = this.view.horizon;
    const out = this.player.root;
    this.view.render(down ? down.scene : this.scene, this.eye, ease(10, dt), this.calm ? 1 : dt / 0.9, dt, out.visible && !this.strolling ? this.middle.set(out.position.x, out.position.y + 0.9, out.position.z) : null);
    this.draws = this.renderer.info.render.calls;
    if (++this.pictures === 3) this.hud.ready();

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
    for (const scene of [this.scene, this.under?.scene]) scene?.traverse((o) => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.Line)) return;
      o.geometry.dispose();
      const m = o.material as THREE.MeshToonMaterial;
      m.map?.dispose();
      m.emissiveMap?.dispose();
      m.dispose();
    });
    this.lights.sun.dispose();
    this.under?.lights.sun.dispose();
    // Browsers only allow a few of these at once, and can be slow to notice that one is finished with.
    this.renderer.forceContextLoss();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
