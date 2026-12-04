/**
 * A museum visitor in 3D: an original round "mochi" with a soft, slightly velvety
 * body in the player's colour, a face, little feet and one of six accessories
 * (same set as the 2D sheets: boater, beret, top hat, scarf, glasses + bow tie, sprout).
 * Walks with a small hop, squash and stretch, and turns smoothly to where it goes.
 * Position (x, y) = map pixels of the feet, like the server.
 */
import * as THREE from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import type { Facing } from '@museum/shared';
import { radialTexture } from './textures';

const R = 0.46;
const SY = 0.9;
const TOP = R * SY;

const FACING_ANGLE: Record<Facing, number> = { down: 0, up: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 };

const PAL = {
  mid: 0x142635,
  green: 0x28605c,
  greenD: 0x1c4744,
  greenL: 0x3b827c,
  gold: 0xc5a05b,
  goldL: 0xe4c98d,
  burg: 0x793d49,
  burgD: 0x56262f,
  straw: 0xd8b57a,
};

// shared geometries and materials (created on first use)
let G: ReturnType<typeof makeShared> | null = null;
function makeShared() {
  const std = (color: number, roughness = 0.6, extra: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  return {
    body: new THREE.SphereGeometry(R, 40, 28),
    sphere: new THREE.SphereGeometry(1, 20, 14),
    cyl: new THREE.CylinderGeometry(1, 1, 1, 32),
    blob: new THREE.PlaneGeometry(1, 1),
    ring: new THREE.RingGeometry(0.5, 0.58, 48),
    smile: new THREE.TorusGeometry(0.05, 0.013, 8, 18, Math.PI),
    lens: new THREE.TorusGeometry(0.085, 0.014, 8, 28),
    torusScarf: new THREE.TorusGeometry(0.38, 0.065, 12, 40),
    torusStripe: new THREE.TorusGeometry(0.385, 0.02, 8, 40),
    cone: new THREE.ConeGeometry(0.075, 0.13, 4),
    blobTex: radialTexture(128, 0, [[0, 0.95], [0.45, 0.55], [1, 0]]),
    eye: std(0x15151f, 0.25),
    white: std(0xffffff, 0.2, { emissive: 0xffffff, emissiveIntensity: 0.4 }),
    cheek: std(0xff8098, 0.8, { transparent: true, opacity: 0.7 }),
    mouth: std(0x3a1c22, 0.5),
    m: {
      straw: std(PAL.straw, 0.8),
      burg: std(PAL.burg, 0.65),
      burgD: std(PAL.burgD, 0.6),
      mid: std(PAL.mid, 0.45),
      gold: std(PAL.gold, 0.3, { metalness: 0.85 }),
      green: std(PAL.green, 0.75),
      greenD: std(PAL.greenD, 0.7),
      greenL: std(PAL.greenL, 0.6),
      goldL: std(PAL.goldL, 0.5),
    },
  };
}

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, pos: [number, number, number], scale: [number, number, number] | number = 1): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos);
  if (typeof scale === 'number') m.scale.setScalar(scale);
  else m.scale.set(...scale);
  m.castShadow = true;
  return m;
}

/** z of the body surface in front, at height hy above the body centre and x offset ex. */
const surfZ = (ex: number, hy: number) => Math.sqrt(Math.max(0, R * R - ex * ex - (hy / SY) ** 2));

function accessory(look: number): THREE.Object3D {
  const g = G!;
  const m = g.m;
  const o = new THREE.Group();
  switch (((look % 6) + 6) % 6) {
    case 0: // straw boater
      o.add(mesh(g.cyl, m.straw, [0, TOP - 0.02, 0], [0.34, 0.025, 0.34]));
      o.add(mesh(g.cyl, m.straw, [0, TOP + 0.07, 0], [0.21, 0.15, 0.21]));
      o.add(mesh(g.cyl, m.burg, [0, TOP + 0.03, 0], [0.215, 0.05, 0.215]));
      o.rotation.z = 0.08;
      break;
    case 1: // beret
      o.add(mesh(g.sphere, m.burg, [0, TOP - 0.01, 0], [0.28, 0.09, 0.28]));
      o.add(mesh(g.cyl, m.burgD, [0, TOP + 0.08, 0], [0.02, 0.05, 0.02]));
      o.rotation.z = 0.28;
      o.position.x = -0.03;
      break;
    case 2: // top hat
      o.add(mesh(g.cyl, m.mid, [0, TOP - 0.02, 0], [0.3, 0.025, 0.3]));
      o.add(mesh(g.cyl, m.mid, [0, TOP + 0.16, 0], [0.185, 0.34, 0.185]));
      o.add(mesh(g.cyl, m.gold, [0, TOP + 0.04, 0], [0.19, 0.06, 0.19]));
      break;
    case 3: { // scarf with a tail
      const s = mesh(g.torusScarf, m.green, [0, -0.17, 0]);
      s.rotation.x = Math.PI / 2;
      const st = mesh(g.torusStripe, m.gold, [0, -0.13, 0]);
      st.rotation.x = Math.PI / 2;
      const tail = mesh(g.cyl, m.green, [0.2, -0.33, surfZ(0.2, -0.3) + 0.03], [0.07, 0.3, 0.025]);
      tail.rotation.z = 0.25;
      o.add(s, st, tail);
      break;
    }
    case 4: { // round glasses + bow tie
      const ez = surfZ(0.14, 0.07) + 0.035;
      for (const sx of [-1, 1]) o.add(mesh(g.lens, m.gold, [sx * 0.14, 0.07, ez]));
      const bridge = mesh(g.cyl, m.gold, [0, 0.08, ez + 0.01], [0.01, 0.06, 0.01]);
      bridge.rotation.z = Math.PI / 2;
      o.add(bridge);
      const bz = surfZ(0, -0.25) + 0.02;
      for (const sx of [-1, 1]) {
        const c = mesh(g.cone, m.burg, [sx * 0.065, -0.25, bz]);
        c.rotation.z = (sx * Math.PI) / 2;
        o.add(c);
      }
      o.add(mesh(g.sphere, m.burgD, [0, -0.25, bz + 0.01], 0.03));
      break;
    }
    default: { // little sprout with a flower
      o.add(mesh(g.cyl, m.greenD, [0, TOP + 0.09, 0], [0.018, 0.2, 0.018]));
      for (const sx of [-1, 1]) {
        const leaf = mesh(g.sphere, m.greenL, [sx * 0.08, TOP + 0.12, 0], [0.09, 0.025, 0.05]);
        leaf.rotation.z = sx * -0.45;
        o.add(leaf);
      }
      o.add(mesh(g.sphere, m.goldL, [0.01, TOP + 0.22, 0], 0.06));
      o.add(mesh(g.sphere, m.burg, [0.01, TOP + 0.22, 0.05], 0.025));
    }
  }
  return o;
}

export class Mochi {
  readonly root = new THREE.Group();
  private pivot = new THREE.Group();
  private bodyGroup = new THREE.Group();
  private feet: THREE.Mesh[] = [];
  private blob: THREE.Mesh;
  private ring?: THREE.Mesh;
  private label?: CSS2DObject;
  private bodyMat: THREE.MeshPhysicalMaterial;
  private footMat: THREE.MeshStandardMaterial;
  private heading = 0;
  private targetHeading = 0;
  private walk = 0;
  private phase = 0;
  private t = Math.random() * 10;
  private moving = false;
  private lastX = NaN;
  private lastY = NaN;
  x = 0;
  y = 0;

  constructor(opts: { color?: number; look?: number; nickname?: string; isLocal?: boolean; facing?: Facing }) {
    G ??= makeShared();
    const g = G;
    const color = new THREE.Color(opts.color ?? 0xe9dec8);
    this.bodyMat = new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.45,
      sheen: 0.7,
      sheenRoughness: 0.45,
      sheenColor: new THREE.Color(0xffffff),
      clearcoat: 0.25,
      clearcoatRoughness: 0.35,
    });
    this.footMat = new THREE.MeshStandardMaterial({ color: color.clone().multiplyScalar(0.62), roughness: 0.6 });

    // body + face (squashes together)
    const body = mesh(g.body, this.bodyMat, [0, 0, 0], [1, SY, 1]);
    this.bodyGroup.add(body);
    const face = new THREE.Group();
    for (const sx of [-1, 1]) {
      const ez = surfZ(0.14, 0.07);
      face.add(mesh(g.sphere, g.eye, [sx * 0.14, 0.07, ez - 0.012], [0.056, 0.064, 0.03]));
      face.add(mesh(g.sphere, g.white, [sx * 0.14 + 0.018, 0.092, ez + 0.012], 0.016));
      face.add(mesh(g.sphere, g.cheek, [sx * 0.25, -0.03, surfZ(0.25, -0.03) - 0.012], [0.07, 0.04, 0.025]));
    }
    const smile = mesh(g.smile, g.mouth, [0, -0.015, surfZ(0, -0.02) - 0.004]);
    smile.rotation.z = Math.PI;
    face.add(smile);
    this.bodyGroup.add(face, accessory(opts.look ?? 0));
    this.bodyGroup.position.y = R * SY;
    this.pivot.add(this.bodyGroup);

    for (const sx of [-1, 1]) {
      const f = mesh(g.sphere, this.footMat, [sx * 0.17, 0.045, 0.08], [0.11, 0.06, 0.14]);
      this.feet.push(f);
      this.pivot.add(f);
    }
    this.root.add(this.pivot);

    // soft contact shadow (the sun adds the real one)
    this.blob = new THREE.Mesh(
      g.blob,
      new THREE.MeshBasicMaterial({ map: g.blobTex, color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false }),
    );
    this.blob.rotation.x = -Math.PI / 2;
    this.blob.position.y = 0.012;
    this.blob.scale.setScalar(0.95);
    this.blob.renderOrder = 1;
    this.root.add(this.blob);

    if (opts.isLocal) {
      // golden ring: you always find yourself in a crowd
      this.ring = new THREE.Mesh(
        g.ring,
        new THREE.MeshBasicMaterial({ color: 0xf1d89a, transparent: true, opacity: 0.8, depthWrite: false }),
      );
      this.ring.rotation.x = -Math.PI / 2;
      this.ring.position.y = 0.016;
      this.ring.renderOrder = 2;
      this.root.add(this.ring);
    }

    if (opts.nickname) {
      const el = document.createElement('div');
      el.className = opts.isLocal ? 'label3d me' : 'label3d';
      el.textContent = opts.nickname;
      this.label = new CSS2DObject(el);
      this.label.position.set(0, 1.42, 0);
      this.root.add(this.label);
    }

    this.heading = this.targetHeading = FACING_ANGLE[opts.facing ?? 'down'];
    this.pivot.rotation.y = this.heading;
  }

  /** Position in map pixels + pose. Call every frame. */
  setState(x: number, y: number, facing: Facing, moving: boolean): void {
    if (Number.isNaN(this.lastX)) {
      this.targetHeading = FACING_ANGLE[facing];
    } else {
      // face where we actually go (8 directions and everything between); keep it when stopping
      const dx = x - this.lastX;
      const dy = y - this.lastY;
      if (dx * dx + dy * dy > 0.0025) this.targetHeading = Math.atan2(dx, dy);
    }
    this.lastX = x;
    this.lastY = y;
    this.x = x;
    this.y = y;
    this.moving = moving;
    this.root.position.set(x / 32, 0, y / 32);
  }

  update(dtMs: number): void {
    const dt = Math.min(dtMs, 100) / 1000;
    this.t += dt;
    this.walk += ((this.moving ? 1 : 0) - this.walk) * (1 - Math.exp(-dt * 12));
    if (this.moving) this.phase += dt * 11;

    let d = this.targetHeading - this.heading;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    this.heading += d * (1 - Math.exp(-dt * 14));
    this.pivot.rotation.y = this.heading;

    const w = this.walk;
    const hop = Math.abs(Math.sin(this.phase)) * 0.085 * w;
    const breathe = Math.sin(this.t * 2.3) * 0.02 * (1 - w);
    const squash = Math.cos(this.phase * 2) * 0.055 * w + breathe;
    this.pivot.position.y = hop;
    this.bodyGroup.scale.set(1 - squash * 0.5, 1 + squash, 1 - squash * 0.5);
    this.bodyGroup.rotation.x = 0.12 * w;
    const step = Math.sin(this.phase) * 0.1 * w;
    this.feet[0].position.z = 0.08 + step;
    this.feet[1].position.z = 0.08 - step;
    this.feet[0].position.y = 0.045 + Math.max(0, Math.sin(this.phase)) * 0.04 * w;
    this.feet[1].position.y = 0.045 + Math.max(0, -Math.sin(this.phase)) * 0.04 * w;
    this.blob.scale.setScalar(0.95 - hop * 1.5);
    if (this.ring) (this.ring.material as THREE.MeshBasicMaterial).opacity = 0.55 + Math.sin(this.t * 3) * 0.25;
  }

  dispose(): void {
    this.root.removeFromParent();
    if (this.label) this.label.element.remove();
    this.bodyMat.dispose();
    this.footMat.dispose();
    (this.blob.material as THREE.Material).dispose();
    if (this.ring) (this.ring.material as THREE.Material).dispose();
  }
}
