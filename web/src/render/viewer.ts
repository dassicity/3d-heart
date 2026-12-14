/**
 * Scene, camera, lighting, controls and the render loop.
 *
 * `root` holds everything anatomical and carries the one fixed rotation from
 * the atlas frame (patient LPS) to three.js display space (y up, camera in
 * front of the patient): (x, y, z)_three = (x_L, z_S, −y_P). See FINDINGS.md §6.
 * Inside it, `heart` carries the heart's own placement in the chest, pivoting
 * on its centre: mirror image (dextrocardia), electrical/anatomical axis
 * rotation, and the pendular swing of a heart in a large effusion.
 */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";
import { ANTERIOR, SUPERIOR, scale, type LvFrame, type Vec3 } from "../geometry/anatomy";

export type ViewName = "anterior" | "posterior" | "leftLateral" | "fromBase" | "fromApex";

const LPS_TO_DISPLAY = new THREE.Matrix4().set(
  1, 0, 0, 0,
  0, 0, 1, 0,
  0, -1, 0, 0,
  0, 0, 0, 1,
);

const FOV_DEG = 35;
// Overlays are excluded via insets, so only a small margin is needed.
const FIT_MARGIN = 1.12;

export class Viewer {
  readonly scene = new THREE.Scene();
  readonly root = new THREE.Group();
  /** The heart's placement in the chest (atlas frame), pivoting on its centre. */
  readonly heart = new THREE.Group();
  private readonly heartLinear = new THREE.Matrix4();
  readonly camera: THREE.PerspectiveCamera;
  readonly controls: OrbitControls;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly labelRenderer = new CSS2DRenderer();
  private readonly frameCallbacks: ((dt: number) => void)[] = [];
  private readonly timer = new THREE.Timer();
  private fitRadius = 100;
  /** The fitting distance the camera was last framed for. */
  private fitted = 0;
  /** Orbit centre in world space. */
  readonly target = new THREE.Vector3();
  /** Screen space (px) covered by overlays at the left and right edges. */
  private insets = { left: 0, right: 0 };

  constructor(private readonly container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x000000, 0); // page background shows through
    this.renderer.toneMapping = THREE.NeutralToneMapping; // keeps hues faithful
    this.renderer.localClippingEnabled = true;
    container.append(this.renderer.domElement);

    this.labelRenderer.domElement.className = "label-layer";
    container.append(this.labelRenderer.domElement);

    this.camera = new THREE.PerspectiveCamera(FOV_DEG, 1, 1, 5000);
    this.scene.add(this.camera);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.45;
    // Lights ride with the camera so shading stays readable from any angle: a
    // key from upper left, and a weak back light to separate the silhouette.
    const key = new THREE.DirectionalLight(0xffffff, 1.1);
    key.position.set(-1.2, 1.5, 1);
    const rim = new THREE.DirectionalLight(0xffffff, 0.35);
    rim.position.set(1, 0.5, -1.5);
    this.camera.add(key, rim);

    this.root.quaternion.setFromRotationMatrix(LPS_TO_DISPLAY);
    this.scene.add(this.root);
    this.heart.matrixAutoUpdate = false;
    this.root.add(this.heart);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.autoRotateSpeed = 1.2;

    new ResizeObserver(() => this.resize()).observe(container);
    this.resize();
  }

  /** Drawing-buffer height in device pixels, and the vertical field of view (deg). */
  get projection(): { heightPx: number; fovDeg: number } {
    return { heightPx: this.renderer.getDrawingBufferSize(new THREE.Vector2()).y, fovDeg: FOV_DEG };
  }

  /**
   * Place the heart in the chest: mirror image (dextrocardia), rotation of its
   * axis in the frontal plane and any extra swing (degrees), about `centre`
   * (atlas frame).
   */
  setHeartTransform(centre: Vec3, mirror: boolean, axisDeg: number): void {
    const c = new THREE.Vector3(...centre);
    // Rotation about the antero-posterior axis (LPS y) turns the heart within the frontal plane.
    const r = new THREE.Matrix4().makeRotationY(THREE.MathUtils.degToRad(axisDeg));
    const m = new THREE.Matrix4().makeScale(mirror ? -1 : 1, 1, 1);
    this.heartLinear.copy(r).multiply(m);
    this.heart.matrix.makeTranslation(c.x, c.y, c.z).multiply(this.heartLinear).multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z));
    this.heart.matrixWorldNeedsUpdate = true;
  }

  /** Map an atlas-frame (LPS) point on the heart into world space. */
  toWorld(v: Vec3): THREE.Vector3 {
    return new THREE.Vector3(...v).applyMatrix4(this.heart.matrix).applyQuaternion(this.root.quaternion);
  }

  /** Map an atlas-frame direction on the heart into world space. */
  dirToWorld(v: Vec3): THREE.Vector3 {
    return new THREE.Vector3(...v).applyMatrix4(this.heartLinear).applyQuaternion(this.root.quaternion);
  }

  /** Orbit around this atlas-frame (LPS) point. */
  setTarget(point: Vec3): void {
    this.target.copy(this.toWorld(point));
    this.controls.target.copy(this.target);
  }

  /**
   * Keep the heart centred in the space left free between side overlays: the
   * projection is shifted, not the scene, so orbiting stays about the target.
   */
  setInsets(left: number, right: number): void {
    this.insets = { left, right };
    this.resize();
  }

  /** Radius (mm) the camera frames; call once the heart is in the scene. */
  setFitRadius(radius: number): void {
    this.fitRadius = radius;
    this.fitted = this.fitDistance();
    this.controls.minDistance = radius * 1.2;
    this.controls.maxDistance = radius * 10;
  }

  /** Move the camera to a named anatomical view, looking at the heart centre. */
  setView(name: ViewName, lv: LvFrame): void {
    const direction: Record<ViewName, Vec3> = {
      anterior: ANTERIOR,
      posterior: scale(ANTERIOR, -1),
      leftLateral: [1, 0, 0],
      fromBase: scale(lv.axis, -1),
      fromApex: lv.axis,
    };
    this.lookFrom(direction[name], SUPERIOR);
  }

  /**
   * Place the camera along an atlas-frame direction from the heart centre,
   * with `up` (atlas frame) as screen-up, framing the whole heart.
   */
  lookFrom(direction: Vec3, up: Vec3): void {
    const distance = this.fitDistance();
    const dir = this.dirToWorld(direction).normalize();
    this.camera.position.copy(this.target).add(dir.multiplyScalar(distance));
    this.camera.up.copy(this.dirToWorld(up));
    this.controls.target.copy(this.target);
    this.camera.lookAt(this.target);
    this.controls.update();
  }

  /**
   * Distance that fits the bounding sphere inside the narrower of the two
   * fields of view, with room to spare for the overlays around the edge.
   */
  private fitDistance(): number {
    const { clientWidth: w, clientHeight: h } = this.container;
    const freeAspect = Math.max(0.3, (w - this.insets.left - this.insets.right) / Math.max(1, h));
    const halfV = THREE.MathUtils.degToRad(FOV_DEG / 2);
    const halfH = Math.atan(Math.tan(halfV) * freeAspect);
    return (this.fitRadius / Math.sin(Math.min(halfV, halfH))) * FIT_MARGIN;
  }

  onFrame(callback: (dt: number) => void): void {
    this.frameCallbacks.push(callback);
  }

  start(): void {
    this.timer.connect(document); // pauses delta accumulation while the tab is hidden
    this.renderer.setAnimationLoop((time) => {
      this.timer.update(time);
      const dt = this.timer.getDelta();
      for (const cb of this.frameCallbacks) cb(dt);
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
      this.labelRenderer.render(this.scene, this.camera);
    });
  }

  private resize(): void {
    const { clientWidth: w, clientHeight: h } = this.container;
    if (w === 0 || h === 0) return;
    // A free area of another shape (a turned phone, a resized window): keep the heart framed as it was.
    const fit = this.fitDistance();
    if (this.fitted > 0) this.camera.position.sub(this.target).multiplyScalar(fit / this.fitted).add(this.target);
    this.fitted = fit;
    this.camera.aspect = w / h;
    const shift = (this.insets.right - this.insets.left) / 2;
    if (shift !== 0) this.camera.setViewOffset(w, h, shift, 0, w, h);
    else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.labelRenderer.setSize(w, h);
  }
}
