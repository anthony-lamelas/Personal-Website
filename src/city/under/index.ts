import * as THREE from "three";
import { H as SCREEN_H, NO_PAD, W as SCREEN_W, type Cabinet } from "@/arcade/cabinet";
import { BrollyBrawl } from "@/arcade/brollyBrawl";
import { ColdSnap } from "@/arcade/coldSnap";
import { DeepLantern } from "@/arcade/deepLantern";
import { ScrapRush } from "@/arcade/scrapRush";
import type { Outfit } from "../character";
import { galactic, revel, shady, type Folk } from "../folk";
import { icons } from "../icons";
import { drawLetters, dotsWide } from "../letters";
import { ALWAYS, CityLights, CLUB, DEEP } from "../lighting";
import { ease, turn, type Vec } from "../movement";
import { letThrough } from "../seeThrough";
import { People, go, type Arm, type Person } from "../people";
import { pieces } from "../parts";
import { kits } from "../stores";
import { Kit, canvasTexture, glow, seeded } from "../toon";
import { DEALS, INSIDE, LOITERERS, RINGSIDE, chase, stutter, walkers, type Act } from "./crowd";
import { fires, marks, mess } from "./grit";
import { slivers, smoke, type Source } from "./haze";
import { liftHouse, liftShaft } from "./lift";
import { front, outlander } from "./outlander";
import { pit } from "./pit";
import { BEAT, CABINETS, CLUB_DOOR, DEALER, DRUMS, HALL, HALL_IN, HALL_OUT, HOARDING, LANDING, SPEAKER, PIT, PIZZA, BIG, ROOMS, TABLES, TAPS, UNDER_PLACES, WRECK } from "./plan";
import { deli, dispensary, lane, slice, wonderville, type Pool } from "./rooms";

/** The lift's own shaft is built well away from the street. */
export const SHAFT = { x: 0, z: 400 };

type Extra = { who: Person; act: Act; x: number; z: number; face: number; beat: number };
const BASE: Outfit = { top: 0x4a4a5e, legs: 0x33394a, shoes: 0x2a2228, hair: 0x2a2024, skin: 0xc98d63, coat: false };
const MIX: Folk[] = ["human", "human", "robed", "human", "cap", "human", "fin", "robed", "human", "lantern"];
const SKINS = [0xc98d63, 0x8a5637, 0xe0ab80, 0x7a4a30, 0xd99a6c], HAIR = [0x17120f, 0x5b3522, 0x2a1d1a, 0xb8472f, 0x3a2418];

export function buildUnder() {
  const scene = new THREE.Scene(), lights = new CityLights(scene, DEEP), { lamps } = lights, u = kits(), pools: Pool[] = [], bad = [0, 1, 2].map(() => new Kit()), b = { u, pools, scene, bad };
  lane(b); slice(b); deli(b); wonderville(b); dispensary(b); mess(b); marks(b);
  front(b);
  { const { x, y, z, w, h } = HOARDING; u.k.box(w + 0.24, h + 0.24, 0.16, 0x1e1a24, { at: [x, y, z - 0.1] }); for (const s of [-1, 1]) u.k.bar([x + s * 1.1, 0, z - 0.25], [x + s * 1.1, y, z - 0.25], 0.07, 0.07, 0x4a4654, 6); pools.push([x, 1.8, 3.6, 2.4, 0xff9ad0, 0.26]); }
  const ring = pit(scene, u.k, u.lit, lamps);
  scene.add(pieces(u.k, u.lit, lamps));
  const sick = bad.map((k) => { const v = { value: 1 }; scene.add(new THREE.Mesh(k.geometry(), glow(v, 0xffffff, { vertexColors: true }))); return v; });

  // Neon lying on the wet ground.
  const shine = canvasTexture(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,.74)"); g.addColorStop(0.55, "rgba(255,255,255,.3)"); g.addColorStop(0.8, "rgba(255,255,255,.08)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const wash = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), glow(lamps, 0xffffff, { map: shine, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), pools.length), m = new THREE.Matrix4(), ink = new THREE.Color();
  pools.forEach(([x, z, w, d, c, a], i) => { wash.setMatrixAt(i, m.makeScale(w * 1.7, 1, d * 1.7).setPosition(x, 0.05, z)); wash.setColorAt(i, ink.set(c).multiplyScalar(a)); });
  wash.frustumCulled = false;
  scene.add(wash);
  // The same six lamps light the street and the club, since nobody can be in both.
  const bulbs: THREE.PointLight[] = [];
  for (const [x, y, z, c, power, far] of [[-3, 4, -6, 0xb46aff, 60, 14], [15.4, 2.6, 2.4, 0xffd890, 34, 10], [33, 3.6, -4, 0x7af0a0, 34, 11], [-19.5, 3.4, -3, 0xfff0b8, 30, 10], [-27.4, 2.8, 1.4, 0xffb45a, 14, 7], [PIT.x, 4.4, PIT.z, 0xffc88a, 60, 14]]) { const p = new THREE.PointLight(c, power, far); p.position.set(x, y, z); scene.add(p); bulbs.push(p); }

  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), new THREE.MeshToonMaterial({ color: 0xd8d0f0, emissive: 0x5a4a8a })); ball.position.set(-1.6, 3.5, -7.4); scene.add(ball);

  // Cabinet screens. The big one shows a real match between computer players; the rest show a moment from their game.
  const show = (g: Cabinet, seconds: number) => { for (let i = 0; i < seconds * 60; i++) g.step(1 / 60, { ...NO_PAD, a: true }); return canvasTexture(SCREEN_W, SCREEN_H, (c) => g.draw(c)); };
  const face = (map: THREE.Texture, w: number, h: number, x: number, y: number, z: number, turned: number, out: number) => { map.magFilter = THREE.NearestFilter; const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glow({ value: 0.8 }, 0xffffff, { map })); s.position.set(x + Math.sin(turned) * out, y, z + Math.cos(turned) * out); s.rotation.y = turned; scene.add(s); };
  const pictures: Record<string, () => THREE.Texture> = { sled: () => show(new ColdSnap(3), 7), deep: () => show(new DeepLantern(4), 3), brolly: () => show(new BrollyBrawl(2), 2.2) };
  const maze = canvasTexture(32, 24, (c) => { const rnd = seeded(3); c.fillStyle = "#0a0a18"; c.fillRect(0, 0, 32, 24); for (let i = 0; i < 40; i++) { c.fillStyle = ["#5af08a", "#ff5aa8", "#ffd36a", "#62e6f2"][i % 4]; c.fillRect(Math.floor(rnd() * 15) * 2 + 1, Math.floor(rnd() * 11) * 2 + 1, 2, 1); } });
  for (const c of CABINETS) face(c.id ? pictures[c.id]() : maze, 0.72, 0.6, c.x, 1.52, c.z, (c.turn * Math.PI) / 2, -0.015);
  let match = new ScrapRush("none", 1), shownAt = 0;
  const demo = canvasTexture(SCREEN_W, SCREEN_H, (c) => match.draw(c)), demoInk = (demo.image as HTMLCanvasElement).getContext("2d")!;
  demo.generateMipmaps = false; demo.minFilter = THREE.LinearFilter;
  for (const s of [-1, 1]) face(demo, 1.96, 1.1, BIG.x + s * 1.16, 1.72, BIG.z, -s * 0.12, 0.02);

  // The hoarding only ever has two things to say, whatever it says in between.
  const PITCH: [string, string, string][] = [["NEW", "#ff5aa8", "#fff3d2"], ["BUY IT", "#fff3d2", "#c8285a"], ["NEWER", "#62e6f2", "#16303c"], ["BUY IT", "#fff3d2", "#c8285a"], ["BORED", "#3a2a66", "#ffe27a"], ["BUY IT", "#fff3d2", "#c8285a"], ["SOLD OUT", "#1c1220", "#ff5a4a"], ["NEWEST", "#ffd36a", "#5a2a12"], ["BUY IT", "#fff3d2", "#c8285a"]];
  const advert = (c: CanvasRenderingContext2D, i: number) => { const [say, back, pen] = PITCH[i % PITCH.length], dot = Math.min(3, Math.floor(108 / dotsWide(say))); c.fillStyle = back; c.fillRect(0, 0, 124, 60); drawLetters(c, say, Math.round((124 - dotsWide(say) * dot) / 2), Math.round(30 - dot * 3.5), dot, pen); };
  const screen = canvasTexture(124, 60, (c) => advert(c, 0)), screenInk = (screen.image as HTMLCanvasElement).getContext("2d")!; screen.generateMipmaps = false; screen.minFilter = THREE.LinearFilter;
  face(screen, HOARDING.w, HOARDING.h, HOARDING.x, HOARDING.y, HOARDING.z, 0, 0);
  let pitched = 0;

  const lift = liftHouse(lamps, "LIFT"), shaft = liftShaft(lamps);
  lift.group.position.set(LANDING.x, 0, LANDING.z);
  lift.level(718);
  shaft.group.position.set(SHAFT.x, 0, SHAFT.z);
  scene.add(lift.group, shaft.group);
  letThrough(scene);

  /** What belongs to the street and the club alike. */
  const both = new Set<THREE.Object3D>(), shared = <T,>(make: () => T) => { const had = new Set(scene.children), made = make(); for (const o of scene.children) if (!had.has(o)) both.add(o); return made; };
  const people = shared(() => new People(scene, 300)), cast: Extra[] = [], rnd = seeded(41);
  let n = 0;
  const add = (act: Act, x: number, z: number, faceTo: number, kinds: Folk[] = MIX, top?: number) => {
    const i = n++, look = shady({ ...BASE, skin: SKINS[i % 5], hair: HAIR[(i * 3) % 5], bun: i % 3 === 0 }, kinds, i), who = people.add(top === undefined ? look : { ...look, top }, 0.96 + rnd() * 0.08).at(x, z, faceTo);
    const e = { who, act, x, z, face: faceTo, beat: rnd() * 6 };
    cast.push(e);
    return e;
  };
  const S = Math.PI, E = Math.PI / 2;
  // Behind the counters.
  add("serve", (PIZZA.x0 + PIZZA.x1) / 2 - 0.5, -0.95, 0, ["human"], 0xf0ece2); add("serve", -23, -3.4, E, ["human"], 0x5a7f5a); add("serve", TAPS.x0 + 3, -11, 0, ["human"], 0x2a2036); add("serve", 31.6, -7.2, 0, ["cap"], 0x4a7a4a);
  // Customers.
  add("stand", -25.9, 1.9, S - 0.2); add("stand", -24.9, 2.9, S - 0.5); add("stand", -17.6, -6.2, S); add("stand", 35, -6.6, S + 0.6); add("stand", 33.8, -4.3, S);
  // Wonderville: one at each spare cabinet, a doubles pair on the big one, and a few at the bar.
  for (const c of CABINETS.slice(3, 5)) add("play", c.x + 0.86, c.z, -E); add("play", BIG.x + 1.7, BIG.z + 1.15, S); add("play", BIG.x + 0.95, BIG.z + 1.1, S);
  add("drink", -0.4, -8, S); add("drink", 2.4, -8, S - 0.2); add("drink", TABLES[0].x + 0.8, TABLES[0].z, -E); add("drink", TABLES[0].x - 0.8, TABLES[0].z + 0.1, E); add("stand", TABLES[1].x, TABLES[1].z + 0.85, S);
  // Out on the street, up to no good.
  for (const [act, x, z, face, kinds] of [...LOITERERS, ...INSIDE, ...RINGSIDE]) add(act, x, z, face, kinds);
  const deals = DEALS.map((pair) => pair.map(([act, x, z, face, kinds]) => add(act, x, z, face, kinds))), smokers = cast.filter((e) => e.act === "smoke");
  // Round the pit.
  for (let i = 0; i < 13; i++) { const a = -0.62 + i * 0.36 + (i % 2) * 0.06, r = PIT.rail + 0.62 + (i % 3 === 2 ? 0.9 : 0); add("watch", PIT.x + Math.cos(a) * r, PIT.z + Math.sin(a) * r, Math.atan2(-Math.cos(a), -Math.sin(a))); }
  const dealer = add("lean", DEALER.x, DEALER.z, 0.9, ["human"], 0x4a5a3a);
  add("lean", SPEAKER.x, SPEAKER.z, 0.15, ["human"], 0x6a6258);
  const beat = [0, 1].map((i) => people.add(galactic(BASE, ["police"], i), 1.04).at(BEAT[0].x + i * 14, BEAT[0].z + i * 0.7, E)), next = [1, 1];

  // Cigarettes: raised for a drag, then the smoke.
  const embers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), glow(ALWAYS, 0xff8a3c), smokers.length), o = new THREE.Object3D();
  embers.frustumCulled = false;
  scene.add(embers);
  const drag = (e: Extra, t: number) => { const s = (t + e.beat * 2) % 7; return s < 0.7 ? s / 0.7 : s < 1.8 ? 1 : s < 2.4 ? 1 - (s - 1.8) / 0.6 : 0; };
  let time = 0;
  const from: Source[] = [
    ...smokers.map((e, i) => ({ x: e.x + Math.sin(e.face) * 0.3, y: 1.62, z: e.z + Math.cos(e.face) * 0.3, size: 0.17, rise: 1.5, c: e.x > 29 && e.z < 2 ? 0xb8e0bc : 0xc4ccc8, on: () => { const s = (time + e.beat * 2) % 7; return s > 1.7 && s < 4.6 ? 1 : 0.12; } })),
    ...[[-24.2, -0.4, 6.9], [-11.8, 0, 7.4], [8, 0, 1.4], [27.4, 0, -1], [36.6, 0, 7.6]].map(([x, y, z]) => ({ x, y, z, size: 0.55, rise: 3.2, c: 0x9ab0a4 })),
    ...DRUMS.map((d) => ({ x: d.x, y: 1.2, z: d.z, size: 0.4, rise: 3.6, c: 0x3a3632 })),
    { x: WRECK.x - 1.3, y: 0.7, z: WRECK.z - 0.5, size: 0.42, rise: 3, c: 0x5a5a5c },
  ];
  const drift = smoke(scene, from), shafts = slivers(scene), signs = shared(() => icons(scene, lamps, UNDER_PLACES, 0.6));
  const burn = fires(scene, glow(ALWAYS, 0xffffff)), sizes = seeded(9);
  const stroll = walkers((i) => people.add(shady({ ...BASE, skin: SKINS[i % 5], hair: HAIR[(i * 2) % 5] }, MIX, i + 200), 0.95 + sizes() * 0.12), 30, () => stood);
  const stood: Vec[] = cast.filter((e) => e.z > 0.4 && e.z < 9).map((e) => e.who);
  const bolt = chase(people.add({ ...shady(BASE, ["human"], 6), hood: 0x2b2a33, hat: undefined, mask: 0x6e2a28, pack: 0xb08a3a }), people.add(galactic(BASE, ["police"], 5), 1.03));
  // What changes hands in a deal, and the sparks off the speeder.
  const packets = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.08, 0.11), glow({ value: 0.6 }, 0xd8c8a0), deals.length), sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), glow(ALWAYS, 0xffe08a), 14);
  packets.frustumCulled = sparks.frustumCulled = false; scene.add(packets, sparks);

  const RAISED: Arm = [-1.25, 0.1, 2.15], DOWN: Arm = [0.04, 0.14, 0.2];
  const pose = (e: Extra, dt: number, visitor: Vec) => {
    const { who, act } = e, t = time * 1 + e.beat;
    if (act === "smoke") { const f = drag(e, time); who.arms = [DOWN, RAISED.map((v, i) => DOWN[i] + (v - DOWN[i]) * f) as Arm]; }
    else if (act === "play") { const j = Math.sin(t * 9) * 0.07; who.arms = [[-0.95 + j, 0.1, 0.75], [-0.95 - j, 0.02, 0.75]]; who.lean = 0.1 + Math.sin(t * 2.3) * 0.04; }
    else if (act === "watch") { const r = Math.max(0, ring.roar - 0.25); who.arms = r > 0.05 && Math.sin(e.beat * 9) > -0.3 ? [[-2.7 + Math.sin(t * 12) * 0.25, 0.2, 0.3], [-2.7 - Math.sin(t * 12) * 0.25, 0.2, 0.3]] : [[-0.75, 0.12, 0.8], [-0.75, 0.12, 0.8]]; who.y = r * Math.abs(Math.sin(t * 9)) * 0.14; }
    else if (act === "warm") { const j = Math.sin(t * 3) * 0.05; who.arms = [[-1.05 + j, -0.05, 0.35], [-1.05 - j, -0.05, 0.35]]; who.lean = 0.1; }
    else if (act === "deal") { const s = t % 7, out = s < 2.2 ? Math.sin((s / 2.2) * Math.PI) : 0; who.arms = [[0.1, 0.05, 0.75], [0.05 - 1.15 * out, 0.02, 0.4 + 0.2 * out]]; who.face = e.face + (out ? 0 : Math.sin(t * 1.3) * 0.7); who.lean = 0.08; }
    else if (act === "scared") { const j = Math.sin(t * 21) * 0.04; who.arms = [[-2.5 + j, 0.35, 0.7], [-2.5 - j, 0.35, 0.7]]; who.lean = -0.08; }
    else if (act === "rob") { const j = Math.sin(t * 5) * 0.12; who.arms = [[0.2, 0.1, 0.5], [-1.4 + j, -0.1, 0.12]]; who.lean = 0.14 + Math.sin(t * 2.4) * 0.05; }
    else if (act === "strip") { const j = Math.sin(t * 8) * 0.2; who.arms = [[-1.2 + j, 0, 0.5], [-1.2 - j, 0, 0.5]]; who.lean = 0.5; }
    else if (act === "dice") { const s = t % 5; who.sit = "ground"; who.arms = [[-0.6, 0.2, 0.5], s < 0.8 ? [-1.3 + Math.sin(s * 22) * 0.35, 0.1, 0.9] : [-0.6, 0.2, 0.5]]; who.lean = 0.12; }
    else if (act === "slump") { who.sit = "ground"; who.arms = [[0.1, 0.12, 0.2], [0.1, 0.12, 0.2]]; who.lean = 0.3 + Math.sin(t * 0.8) * 0.03; }
    else if (act === "serve") { const j = Math.sin(t * 2.1) * 0.16; who.arms = [[-0.8 + j, 0.05, 0.9], [-0.8 - j, 0.05, 0.9]]; }
    else if (act === "drink") who.arms = [DOWN, Math.sin(t * 0.7) > 0.7 ? RAISED : [-0.7, 0.05, 1.3]];
    else if (act === "lean") {
      who.arms = [[-0.55, -0.1, 1.75], [-0.55, -0.1, 1.75]]; who.lean = -0.06;
      const near = Math.hypot(visitor.x - who.x, visitor.z - who.z) < 3.4;
      who.face = turn(who.face, near ? Math.atan2(visitor.x - who.x, visitor.z - who.z) : e.face, ease(4, dt));
    }
  };

  // Once talked round, the dealer heads home by way of the front door.
  const HOME: Vec[] = [{ x: DEALER.x + 1.5, z: DEALER.z + 2.4 }, { x: HALL.x + HALL.door, z: HALL.z + 11.4 }, { x: HALL.x + HALL.door, z: HALL_OUT }];
  const club = outlander(scene, people, (kinds, x, z, face, y = 0) => { const i = n++, w = people.add(revel({ ...BASE, skin: SKINS[i % 5], hair: HAIR[(i * 3) % 5] }, kinds ?? MIX, i), 0.95 + rnd() * 0.1).at(x, z, face, y); return w; });
  const outside = bulbs.map((p) => ({ at: p.position.clone(), c: p.color.clone(), power: p.intensity, far: p.distance })), H = (x: number, y: number, z: number, c: number, power: number, far: number) => ({ at: new THREE.Vector3(HALL.x + x, y, HALL.z + z), c: new THREE.Color(c), power, far });
  const inside = [H(0, 4.9, 1.8, 0xffc08a, 55, 12), H(-9, 5, 3, 0xff4a30, 130, 14), H(-9, 6, -8, 0xff6a4a, 90, 13), H(6, 6, -10, 0xa050ff, 150, 15), H(11, 5, 1, 0xb060ff, 100, 13), H(4, 5, 9, 0xff70b0, 60, 12)];
  let within = false;
  letThrough(club.group);
  // Only one of the two places is ever drawn.
  const street = scene.children.filter((o) => o instanceof THREE.Mesh || o instanceof THREE.Group || o instanceof THREE.Points).filter((o) => !both.has(o) && o !== club.group);
  club.group.visible = false;
  let leaving = -1, backing: 0 | 1 | null = null;
  const goHome = (dt: number) => {
    if (leaving >= HOME.length) return;
    const w = dealer.who, to = HOME[leaving]; w.arms = null; w.lean = 0.08;
    if (go(w, to.x, to.z, 1.9, dt) < 0.4 && ++leaving === HOME.length) w.away = true;
  };
  return {
    scene, lights, people, lift, shaft, signs, ring,
    /** Whether we're in the club, and moving in or out of it. */
    get within() { return within; },
    swap(into: boolean) {
      if (into === within) return;
      within = into;
      lights.settle(into ? CLUB : DEEP);
      bulbs.forEach((p, i) => { const b = (into ? inside : outside)[i]; p.position.copy(b.at); p.color.copy(b.c); p.intensity = b.power; p.distance = b.far; });
      for (const o of street) o.visible = !into;
      club.group.visible = into;
    },
    /** Where you stand and which way you face once you're through. */
    landing: (into: boolean) => (into ? { ...HALL_IN, face: Math.PI } : { x: CLUB_DOOR.x, z: 1.7, face: 0 }),
    /** True once you're far enough into the tunnel, from either end. */
    leaves: (p: Vec) => (within ? p.z > HALL_OUT : p.z < -0.3 && Math.abs(p.x - CLUB_DOOR.x) < CLUB_DOOR.half),
    /** Everything you can open down here. Someone who has gone home can't be talked to. */
    get places() { return leaving < 0 ? UNDER_PLACES : UNDER_PLACES.filter((p) => p.id !== "dealer"); },
    /** The dealer goes home to think. */
    rethink() { if (leaving < 0) { leaving = 0; signs.hide("dealer"); } },
    /** Which droid the visitor's money is on. */
    back(side: 0 | 1, tell: (won: boolean, side: 0 | 1) => void) { backing = side; ring.finished = (won) => { if (backing === null) return; tell(won === backing, won as 0 | 1); backing = null; }; },
    update(dt: number, visitor: Vec, surface: CityLights) {
      time += dt;
      if (within) {
        club.update(dt, visitor);
        if (leaving < 0) pose(dealer, dt, visitor); else goHome(dt);
        signs.update(time, dt, visitor);
        return;
      }
      for (const e of cast) if (e !== dealer || leaving < 0) pose(e, dt, visitor);
      stroll(dt, visitor); bolt(dt, visitor); burn(time);
      sick.forEach((v, i) => { v.value = stutter(time, i); });
      deals.forEach(([a, b], i) => { const s = (time + a.beat) % 7, f = Math.min(1, Math.max(0, (s - 0.7) / 0.7)); o.rotation.set(0, i, 0); o.scale.setScalar(s < 2 ? 1 : 0.001); o.position.set(a.x + (b.x - a.x) * (0.36 + f * 0.28), 1.12, a.z + (b.z - a.z) * (0.36 + f * 0.28)); o.updateMatrix(); packets.setMatrixAt(i, o.matrix); });
      for (let i = 0; i < 14; i++) { const s = (time * 1.9 + i * 0.137) % 1, a = i * 2.4 + Math.floor(time * 1.9 + i * 0.137) * 1.7, on = Math.sin(time * 1.1) > -0.2; o.rotation.set(0, a, 0); o.scale.setScalar(on ? 1 - s : 0.001); o.position.set(WRECK.x - 0.4 + Math.cos(a) * s * 0.7, 0.75 + s * 1.1 - s * s * 1.6, WRECK.z - 0.75 + Math.sin(a) * s * 0.5); o.updateMatrix(); sparks.setMatrixAt(i, o.matrix); }
      o.rotation.set(0, 0, 0); o.scale.setScalar(1); packets.instanceMatrix.needsUpdate = sparks.instanceMatrix.needsUpdate = true;
      beat.forEach((w, i) => {
        const to = BEAT[next[i]], blocked = Math.hypot(visitor.x - w.x, visitor.z - w.z) < 1.2 || (i === 0 ? false : Math.hypot(beat[0].x - w.x, beat[0].z - w.z) < 1);
        if (blocked) { w.speed += (0 - w.speed) * ease(8, dt); return; }
        if (go(w, to.x, to.z, 1.35, dt) < 0.45) next[i] = (next[i] + 1) % BEAT.length;
      });
      const pitch = Math.floor(time / 2.6);
      if (pitch !== pitched) { pitched = pitch; advert(screenInk, pitch); screen.needsUpdate = true; }
      smokers.forEach((e, i) => { const f = drag(e, time), s = Math.sin(e.face), c = Math.cos(e.face); o.position.set(e.x + c * 0.3 * (1 - f) + s * (0.08 + f * 0.2), 0.78 + f * 0.82, e.z - s * 0.3 * (1 - f) + c * (0.08 + f * 0.2)); o.updateMatrix(); embers.setMatrixAt(i, o.matrix); });
      embers.instanceMatrix.needsUpdate = true;
      drift(dt);
      shafts(time, surface.day, surface.sun.color, surface.from);
      if (Math.abs(visitor.x - PIT.x) < 30) ring.update(dt);
      const now = Math.floor(time * 2.42);
      ball.rotation.y = time * 0.7;
      lift.flicker(time);
      // The big cabinet only plays to somebody in the room.
      if (visitor.z < 3 && visitor.x > -13 && visitor.x < 6) {
        match.step(Math.min(dt, 1 / 30), NO_PAD);
        if (match.result) match = new ScrapRush("none", now);
        if (time - shownAt > 0.09) { shownAt = time; match.draw(demoInk); demo.needsUpdate = true; }
      }
      signs.update(time, dt, visitor);
    },
  };
}
export type Under = ReturnType<typeof buildUnder>;
