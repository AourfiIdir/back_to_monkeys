/**
 * Lighting of the 3D museum:
 *  - a soft "sky" (hemisphere) and a studio environment map for reflections;
 *  - a sun-like key light with soft shadows that follows the player (the museum has
 *    no ceilings: it is a cutaway diorama);
 *  - the map's light points (Tiled "light" objects: radius, intensity, color), drawn
 *    with a small pool of real point lights given to the lights nearest to the camera
 *    (a fixed number of lights keeps the shaders compiled once).
 * Key L switches to an evenly lit museum (accessibility).
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { LightDef } from '@museum/shared';

const SUN_OFFSET = new THREE.Vector3(-7, 15, -6);
/** Half-size of the area covered by the sun's shadow map, in tiles. */
const SHADOW_HALF = 17;
/** Height of the map's light points above the floor. */
const LAMP_Y = 2.3;

export class LightRig {
  readonly sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private pool: THREE.PointLight[] = [];
  private lamps: { pos: THREE.Vector3; color: THREE.Color; intensity: number; distance: number }[];
  private bright = false;
  private nextAssign = 0;

  constructor(
    private scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
    lights: LightDef[],
    poolSize: number,
    shadowSize: number,
  ) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const studio = new RoomEnvironment();
    scene.environment = pmrem.fromScene(studio, 0.04).texture;
    scene.environmentIntensity = 0.22;
    studio.dispose();
    pmrem.dispose();

    this.hemi = new THREE.HemisphereLight(0xc4d4ff, 0x4a3a2c, 0.32);
    scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xfff0dc, 0.95);
    this.sun.castShadow = shadowSize > 0;
    const sc = this.sun.shadow;
    sc.mapSize.set(Math.max(shadowSize, 256), Math.max(shadowSize, 256));
    sc.camera.left = -SHADOW_HALF;
    sc.camera.right = SHADOW_HALF;
    sc.camera.top = SHADOW_HALF;
    sc.camera.bottom = -SHADOW_HALF;
    sc.camera.near = 1;
    sc.camera.far = 60;
    sc.bias = -0.0004;
    sc.normalBias = 0.025;
    sc.radius = 3;
    scene.add(this.sun, this.sun.target);

    this.lamps = lights.map((l) => ({
      pos: new THREE.Vector3(l.x / 32, LAMP_Y, l.y / 32),
      color: new THREE.Color(l.color),
      intensity: l.intensity,
      distance: (l.radius / 32) * 1.7,
    }));
    for (let i = 0; i < poolSize; i++) {
      const p = new THREE.PointLight(0xffffff, 0, 8, 1.6);
      this.pool.push(p);
      scene.add(p);
    }
  }

  /** Keep the shadowed area and the nearest lamps around `focus` (world units). */
  update(focus: THREE.Vector3, nowMs: number): void {
    const texel = (SHADOW_HALF * 2) / this.sun.shadow.mapSize.x;
    // snap to shadow texels: no shimmering while walking
    const fx = Math.round(focus.x / texel) * texel;
    const fz = Math.round(focus.z / texel) * texel;
    this.sun.target.position.set(fx, 0, fz);
    this.sun.position.set(fx + SUN_OFFSET.x, SUN_OFFSET.y, fz + SUN_OFFSET.z);

    if (nowMs < this.nextAssign) return;
    this.nextAssign = nowMs + 33; // ~30 times a second: fades stay smooth (42 lamps, cheap)
    const sorted = this.lamps
      .map((l) => ({ l, d: Math.hypot(l.pos.x - focus.x, l.pos.z - focus.z) }))
      .sort((a, b) => a.d - b.d);
    // In busy rooms (the Tech labs) more lamps are near than the pool holds: the first lamp
    // left out sets a cut-off, and pool lamps fade out before it, so the lamp that swaps in
    // or out of the pool is already dark (no popping while walking).
    const cut = Math.min(21, sorted[this.pool.length]?.d ?? Infinity);
    this.pool.forEach((p, i) => {
      const s = sorted[i];
      if (!s) {
        p.intensity = 0;
        return;
      }
      // lamps far from the view fade out, so changing the pool never pops
      const fade = (1 - THREE.MathUtils.smoothstep(s.d, 13, 21)) * (1 - THREE.MathUtils.smoothstep(s.d, cut - 3, cut));
      p.position.copy(s.l.pos);
      p.color.copy(s.l.color);
      p.distance = s.l.distance;
      p.intensity = s.l.intensity * 2.4 * fade * (this.bright ? 0.5 : 1);
    });
  }

  /** Number of point lights and shadow map size (graphics quality). */
  setBudget(lamps: number, shadowSize: number): void {
    while (this.pool.length > lamps) this.scene.remove(this.pool.pop()!);
    while (this.pool.length < lamps) {
      const p = new THREE.PointLight(0xffffff, 0, 8, 1.6);
      this.pool.push(p);
      this.scene.add(p);
    }
    const s = Math.max(shadowSize, 256);
    if (this.sun.shadow.mapSize.x !== s) {
      this.sun.shadow.mapSize.set(s, s);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    }
    this.nextAssign = 0;
  }

  /** Evenly lit museum (accessibility): stronger sky, softer accents. */
  setBright(on: boolean): void {
    this.bright = on;
    this.hemi.intensity = on ? 1.1 : 0.32;
    this.sun.intensity = on ? 1.3 : 0.95;
    this.scene.environmentIntensity = on ? 0.45 : 0.22;
    this.nextAssign = 0;
  }
}
