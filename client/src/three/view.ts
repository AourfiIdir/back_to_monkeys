/**
 * Renderer, camera and post-processing of the 3D view.
 * Fixed elevated three-quarter camera (north stays up, like the map), following the
 * player smoothly; mouse wheel or +/- to zoom.
 * Quality "high": soft shadows, MSAA, ambient occlusion, bloom on screens and lights. "low": no
 * post-processing, smaller shadows, pixel ratio 1 (key G switches; saved per browser).
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';

export type Quality = 'high' | 'low';
const QUALITY_KEY = 'musee.quality';

export function savedQuality(): Quality | null {
  try {
    const q = localStorage.getItem(QUALITY_KEY);
    return q === 'high' || q === 'low' ? q : null;
  } catch {
    return null;
  }
}

export function saveQuality(q: Quality): void {
  try {
    localStorage.setItem(QUALITY_KEY, q);
  } catch {
    /* private mode: not saved */
  }
}

const FOV = 34;
const PITCH = THREE.MathUtils.degToRad(54);
const MIN_DIST = 9;
const MAX_DIST = 28;

export class View3D {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly labels: CSS2DRenderer;
  quality: Quality;
  private composer: EffectComposer | null = null;
  private target = new THREE.Vector3();
  private zoom = 1;
  private baseDist = 17;

  constructor(
    private container: HTMLElement,
    quality: Quality,
  ) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = true;
    // the BioPrint printer reveals its organ layer by layer with a clipping plane
    this.renderer.localClippingEnabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(this.renderer.domElement);

    this.scene.background = new THREE.Color(0x0b1620);
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 220);

    this.labels = new CSS2DRenderer();
    this.labels.domElement.className = 'labels3d';
    container.appendChild(this.labels.domElement);

    this.quality = quality;
    this.applyQuality();
    window.addEventListener('resize', this.resize);
    this.renderer.domElement.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.zoomBy(e.deltaY > 0 ? 1.08 : 1 / 1.08);
    }, { passive: false });
  }

  get maxAnisotropy(): number {
    return Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
  }

  setQuality(q: Quality): void {
    if (q === this.quality) return;
    this.quality = q;
    this.applyQuality();
  }

  private applyQuality(): void {
    const high = this.quality === 'high';
    this.renderer.setPixelRatio(high ? Math.min(window.devicePixelRatio, 1.5) : 1);
    this.composer?.dispose();
    this.composer = null;
    if (high) {
      const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
      const c = new EffectComposer(this.renderer, rt);
      c.addPass(new RenderPass(this.scene, this.camera));
      // soft contact shadows in corners, under furniture and around visitors
      const ao = new GTAOPass(this.scene, this.camera, 256, 256);
      ao.blendIntensity = 0.85;
      ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.4, thickness: 1.2, scale: 1, samples: 12 });
      ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
      c.addPass(ao);
      c.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.45, 0.97));
      c.addPass(new OutputPass());
      this.composer = c;
    }
    this.resize();
  }

  /** Shadow map resolution and number of point lights for the current quality. */
  get budget(): { shadow: number; lamps: number } {
    return this.quality === 'high' ? { shadow: 2048, lamps: 10 } : { shadow: 1024, lamps: 6 };
  }

  zoomBy(f: number): void {
    this.zoom = THREE.MathUtils.clamp(this.zoom * f, MIN_DIST / this.baseDist, MAX_DIST / this.baseDist);
  }

  private resize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const aspect = w / h;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    // at least ~13 tiles across, even on a narrow (portrait) screen
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    this.baseDist = Math.max(18.5, 13 / (2 * tanHalf * aspect));
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setPixelRatio(this.renderer.getPixelRatio());
      this.composer.setSize(w, h);
    }
    this.labels.setSize(w, h);
  };

  /** Smoothly follow (x, z) in world units; snap = jump there. */
  follow(x: number, z: number, dtMs: number, snap = false): void {
    const k = snap ? 1 : 1 - Math.exp(-dtMs / 120);
    this.target.x += (x - this.target.x) * k;
    this.target.z += (z - this.target.z) * k;
    const d = this.baseDist * this.zoom;
    this.camera.position.set(this.target.x, Math.sin(PITCH) * d, this.target.z + Math.cos(PITCH) * d);
    this.camera.lookAt(this.target.x, 0.35, this.target.z);
  }

  get focus(): THREE.Vector3 {
    return this.target;
  }

  render(): void {
    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
    this.labels.render(this.scene, this.camera);
  }
}
