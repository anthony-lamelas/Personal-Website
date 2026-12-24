import * as THREE from "three";

// A turned or lowered camera can put a building between you and your character. Everything drawn in the city checks
// two shared values and leaves out whatever would be in the way.
export const seeThrough = {
  uniforms: {
    /** Where the character is on screen (pixels), how wide the hole is, and their distance. No hole at width 0. */
    seeAt: { value: new THREE.Vector4() },
    /** Turns a pixel's distance into its height above the ground. */
    seeRay: { value: new THREE.Vector3() },
    /** The overhead view stores depth evenly: where it starts and how far it runs. Runs 0 in the lower view. */
    seeFlat: { value: new THREE.Vector2() },
  },
};

const PARS = "clipping_planes_pars_fragment", MAIN = "clipping_planes_fragment";
if (!THREE.ShaderChunk[PARS].includes("seeAt")) {
  // Materials that aren't given the values see zeros, which switches this off (shadows, for example).
  THREE.ShaderChunk[PARS] += "\nuniform vec4 seeAt; uniform vec3 seeRay; uniform vec2 seeFlat;\n";
  THREE.ShaderChunk[MAIN] += `
    if (seeAt.z > 0.) {
      bool flatView = seeFlat.y > 0.;
      float seeZ = flatView ? seeFlat.x + gl_FragCoord.z * seeFlat.y : 1. / gl_FragCoord.w;
      if (seeRay.x + (flatView ? gl_FragCoord.y * seeRay.y - seeZ * seeRay.z : seeZ * (gl_FragCoord.y * seeRay.y - seeRay.z)) > .3) {
        float check = mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.);
        float ring = length((gl_FragCoord.xy - seeAt.xy) * vec2(1., .72)) / seeAt.z;
        if (seeZ < seeAt.w - 1.1 && (ring < .85 || (ring < 1. && check > .5))) discard;
        // Tall things right in front of the camera would fill the screen, so they go too.
        float close = seeZ / seeAt.w;
        if (!flatView && (close < .54 || (close < .6 && check > .5))) discard;
      }
    }`;
}

/** Lets every material already in the scene be seen through. */
export function letThrough(scene: THREE.Object3D) {
  const done = new Set<THREE.Material>();
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    for (const m of [o.material].flat() as THREE.Material[]) {
      if (done.has(m) || m instanceof THREE.ShaderMaterial || m.userData.solid) continue;
      done.add(m);
      // The key is read first: it can depend on the very function being replaced.
      const key = `${m.customProgramCacheKey()} see`, before = m.onBeforeCompile;
      m.onBeforeCompile = (s, r) => { before.call(m, s, r); Object.assign(s.uniforms, seeThrough.uniforms); };
      m.customProgramCacheKey = () => key;
    }
  });
}
