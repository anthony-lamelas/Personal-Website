import * as THREE from "three";

/** How much each of the four camera angles counts, shared by anything that changes with the angle. */
export const facing = { value: new THREE.Vector4(1, 0, 0, 0) };

/** Which way the camera stands from the middle of the picture at each angle, in the order Q goes through them. */
export const SIDES: [number, number][] = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
