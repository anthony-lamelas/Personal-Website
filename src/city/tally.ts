import * as THREE from "three";
import { FOUNTAIN } from "./layout";
import { drawLetters, dotsWide } from "./letters";
import { ALWAYS } from "./lighting";
import type { Vec } from "./movement";
import { canvasTexture, glow } from "./toon";

const SIGN = { w: 144, h: 54 }, JETS = 12, DROPS = 11, FAR = 75;
/** How high the jets go. Every visitor adds a little: quickly at first, then more slowly, up to a height that leaves the total clear. */
export const jetHeight = (count: number) => 0.6 + 2.9 * (1 - Math.exp(-Math.max(0, count) / 350));

/** The market fountain keeps count: the number of visitors floats over the hologram, and the jets round it rise as it grows. */
export function tally(scene: THREE.Scene, lamps: { value: number }) {
  const { x: X, z: Z } = FOUNTAIN;
  const drops = new THREE.InstancedMesh(new THREE.BoxGeometry(0.085, 0.13, 0.085), glow(lamps, 0xc9f6ff), JETS * DROPS);
  drops.frustumCulled = false;
  const map = canvasTexture(SIGN.w, SIGN.h, () => {}), high = 2;
  map.magFilter = THREE.NearestFilter;
  // Always square on to the camera.
  const sign = new THREE.Mesh(new THREE.PlaneGeometry((high * SIGN.w) / SIGN.h, high), glow(ALWAYS, 0xffffff, { map, transparent: true, depthWrite: false }));
  sign.onBeforeRender = (_r, _s, camera) => { sign.quaternion.copy(camera.quaternion); };
  sign.position.set(X, 6.2, Z);
  sign.visible = false;
  scene.add(drops, sign);

  const o = new THREE.Object3D();
  let jets = jetHeight(0);
  return {
    count(count: number) {
      jets = jetHeight(count);
      const c = (map.image as HTMLCanvasElement).getContext("2d")!;
      c.clearRect(0, 0, SIGN.w, SIGN.h);
      // A count too long for the sign is written smaller, and lower so it stays in the middle of its line.
      const number = String(count), big = Math.max(1, Math.min(4, Math.floor((SIGN.w - 4) / dotsWide(number))));
      for (const [text, y, dot, color] of [[number, 2 + (4 - big) * 3.5, big, "#fff3d2"], [count === 1 ? "VISITOR" : "VISITORS", 36, 2, "#8df3ff"]] as const) {
        const x = Math.round((SIGN.w - dotsWide(text) * dot) / 2);
        // A dark edge keeps them readable in daylight.
        for (const dx of [-2, 0, 2]) for (const dy of [-2, 0, 2]) if (dx || dy) drawLetters(c, text, x + dx, y + dy, dot, "#1f2c44");
        drawLetters(c, text, x, y, dot, color);
      }
      map.needsUpdate = true;
      sign.visible = count > 0;
    },
    /** `eye` is where the camera looks; the water rests while it's too far off to be seen. */
    update(t: number, eye: Vec) {
      if (Math.hypot(eye.x - X, eye.z - Z) > FAR) return;
      for (let j = 0; j < JETS; j++) for (let d = 0; d < DROPS; d++) {
        // Up and over from the rim towards the middle.
        const f = (t * 0.7 + d / DROPS + j * 0.13) % 1, a = (j / JETS) * Math.PI * 2 + 0.26, r = 2.4 - f * 0.8;
        o.position.set(X + Math.cos(a) * r, 0.4 + 4 * jets * f * (1 - f), Z + Math.sin(a) * r);
        o.scale.setScalar(1.25 - f * 0.45);
        o.updateMatrix();
        drops.setMatrixAt(j * DROPS + d, o.matrix);
      }
      drops.instanceMatrix.needsUpdate = true;
    },
  };
}
