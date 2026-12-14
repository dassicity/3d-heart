/**
 * Flow jets: particles emitted at each valve orifice with the simulated jet
 * velocity, forward or regurgitant.
 *
 * Emission rate follows flow (so a big stroke volume is a big puff), launch
 * speed follows orifice velocity (so a stenotic jet shoots fast and narrow and
 * a leak squirts backwards), and particles live in simulated time — pausing
 * freezes them, slow motion slows them. Eccentric regurgitant jets (primary
 * MR) tilt away from the diseased leaflet. Shunts (VSD, ASD/PFO, PDA) emit the
 * same way from their defect, in whichever direction the blood is going.
 *
 * Colour encodes speed on a stepped ramp from the ink ladder (a navy ramp, so
 * it never collides with the side, pressure or status colours).
 */
import * as THREE from "three";
import { VALVES, add, cross, dot, normalize, scale, sub, type ValveId, type Vec3 } from "../geometry/anatomy";
import type { AnnulusFrame } from "../geometry/annulus";
import type { ValveLook } from "../variabilities/scenario";

const PER_VALVE = 700;
/** Emitters: the four valves, then up to four shunts. */
const SLOTS = 8;
/** Particles per mL of flow. */
const EMIT_PER_ML = 2.2;
/** Display speed: mm per simulated second, per m/s of real jet velocity. */
const SPEED_SCALE = 45;
const LIFE = 0.35;
const SIZE_MM = 2.4;
const FLOW_SIGN: Record<ValveId, 1 | -1> = { mitral: -1, aortic: 1, tricuspid: -1, pulmonary: 1 };

/** Jet-speed bins, m/s: below 1.5 normal flow; 1.5–3 raised; 3 and above a stenotic or regurgitant jet. */
export const JET_EDGES = [1.5, 3] as const;
export const JET_RAMP = ["#8892b0", "#5a6480", "#0b1026"] as const;
export function jetBinLabels(): string[] {
  return [`< ${JET_EDGES[0]} m/s`, `${JET_EDGES[0]}–${JET_EDGES[1]} m/s`, `≥ ${JET_EDGES[1]} m/s`];
}
const RAMP = JET_RAMP.map((c) => new THREE.Color(c));

/** A shunt's jet: where the defect is, which way positive flow goes, and the flow through it. */
export interface ShuntJet {
  origin: Vec3;
  /** Unit direction of positive flow (e.g. LV → RV). */
  axis: Vec3;
  q: number;
  area: number;
}

export interface JetDrive {
  /** Valve flow, mL/s (negative: regurgitant). */
  q: number;
  /** Current effective orifice area, cm². */
  area: number;
}

const vertexShader = /* glsl */ `
  #include <common>
  #include <clipping_planes_pars_vertex>
  attribute float alpha;
  attribute vec3 jetColour;
  uniform float size;
  uniform float projScale;
  varying float vAlpha;
  varying vec3 vColour;
  void main() {
    vAlpha = alpha;
    vColour = jetColour;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = size * projScale / -mvPosition.z;
    gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
  }
`;

const fragmentShader = /* glsl */ `
  #include <clipping_planes_pars_fragment>
  varying float vAlpha;
  varying vec3 vColour;
  void main() {
    #include <clipping_planes_fragment>
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5 || vAlpha <= 0.0) discard;
    gl_FragColor = vec4(vColour, vAlpha * smoothstep(0.5, 0.3, d));
  }
`;

export class JetSystem {
  readonly points: THREE.Points;
  private readonly material: THREE.ShaderMaterial;
  private readonly pos: Float32Array;
  private readonly vel = new Float32Array(PER_VALVE * SLOTS * 3);
  private readonly age = new Float32Array(PER_VALVE * SLOTS).fill(LIFE);
  private readonly colour: Float32Array;
  private readonly alpha: Float32Array;
  private readonly next = new Int32Array(SLOTS);
  private readonly carry = new Float32Array(SLOTS);

  constructor() {
    const n = PER_VALVE * SLOTS;
    const geometry = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 3);
    this.colour = new Float32Array(n * 3);
    this.alpha = new Float32Array(n);
    geometry.setAttribute("position", new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute("jetColour", new THREE.BufferAttribute(this.colour, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute("alpha", new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { size: { value: SIZE_MM }, projScale: { value: 800 } },
      transparent: true,
      depthWrite: false,
      clipping: true,
    });
    this.points = new THREE.Points(geometry, this.material);
    this.points.frustumCulled = false;
    this.points.name = "jets";
  }

  /** Pixels per unit at distance 1, for size attenuation: viewport height / (2 tan(fov/2)). */
  setProjection(viewportHeightPx: number, fovDeg: number): void {
    this.material.uniforms.projScale.value = viewportHeightPx / (2 * Math.tan(THREE.MathUtils.degToRad(fovDeg) / 2));
  }

  setClipPlanes(planes: THREE.Plane[]): void {
    this.material.clippingPlanes = planes;
  }

  setVisible(visible: boolean): void {
    this.points.visible = visible;
  }

  /** Advance by `dt` simulated seconds; emit from each valve according to its flow. */
  update(
    dt: number,
    frames: Record<ValveId, AnnulusFrame>,
    drive: Record<ValveId, JetDrive>,
    looks: Record<ValveId, ValveLook>,
    keys: Record<ValveId, Vec3>,
    shunts: readonly ShuntJet[] = [],
  ): void {
    if (dt <= 0) return;
    VALVES.forEach(({ id }, k) => this.emit(k, dt, frames[id], drive[id], looks[id], keys[id], FLOW_SIGN[id]));
    shunts.slice(0, SLOTS - 4).forEach((j, i) => this.emitShunt(4 + i, dt, j));

    for (let i = 0; i < this.age.length; i++) {
      if (this.age[i] >= LIFE) {
        this.alpha[i] = 0;
        continue;
      }
      this.age[i] += dt;
      const slow = 1 - 0.5 * Math.min(1, this.age[i] / LIFE);
      for (let d = 0; d < 3; d++) this.pos[i * 3 + d] += this.vel[i * 3 + d] * dt * slow;
      this.alpha[i] = 0.85 * Math.max(0, 1 - this.age[i] / LIFE);
    }
    const g = this.points.geometry;
    g.getAttribute("position").needsUpdate = true;
    g.getAttribute("jetColour").needsUpdate = true;
    g.getAttribute("alpha").needsUpdate = true;
  }

  private emitShunt(k: number, dt: number, j: ShuntJet): void {
    if (j.area <= 1e-4 || j.q === 0) return;
    const axis = scale(j.axis, j.q > 0 ? 1 : -1);
    const ref: Vec3 = Math.abs(axis[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    const u = normalize(cross(axis, ref));
    this.spray(k, dt, j.origin, axis, u, j.q, j.area);
  }

  private emit(k: number, dt: number, f: AnnulusFrame, d: JetDrive, look: ValveLook, key: Vec3, sign: 1 | -1): void {
    if (d.area <= 1e-4 || d.q === 0) return;
    const forward = d.q > 0;
    let axis = scale(f.normal, sign * (forward ? 1 : -1));
    // Eccentric jets tilt toward the chosen leaflet side (regurgitant), or off-axis for a bicuspid valve (forward).
    if (look.jetTilt > 0 && (!forward || look.cusps === 2)) {
      const side = look.jetToward === 1 ? scale(key, -1) : key;
      axis = normalize(add(scale(axis, Math.cos(look.jetTilt)), scale(side, Math.sin(look.jetTilt))));
    }
    const u = normalize(sub(f.e1, scale(axis, dot(f.e1, axis))));
    this.spray(k, dt, f.innerCentre, axis, u, d.q, d.area);
  }

  /** Launch this frame's share of particles from a disc of the orifice's area at `origin`, along `axis`. */
  private spray(k: number, dt: number, origin: Vec3, axis: Vec3, u: Vec3, q: number, area: number): void {
    this.carry[k] += Math.abs(q) * dt * EMIT_PER_ML;
    const count = Math.floor(this.carry[k]);
    this.carry[k] -= count;
    if (count === 0) return;
    const w = cross(axis, u);
    const radius = Math.sqrt(area / Math.PI) * 10; // cm² → mm
    const speed = Math.abs(q) / area / 100; // m/s
    const bin = speed < JET_EDGES[0] ? 0 : speed < JET_EDGES[1] ? 1 : 2;

    for (let c = 0; c < count; c++) {
      const i = k * PER_VALVE + this.next[k];
      this.next[k] = (this.next[k] + 1) % PER_VALVE;
      const r = radius * Math.sqrt(Math.random());
      const th = 2 * Math.PI * Math.random();
      const p = add(add(origin, scale(u, r * Math.cos(th))), scale(w, r * Math.sin(th)));
      const spread = add(axis, add(scale(u, (Math.random() - 0.5) * 0.16), scale(w, (Math.random() - 0.5) * 0.16)));
      const v = scale(normalize(spread), speed * SPEED_SCALE);
      this.pos.set(p, i * 3);
      this.vel.set(v, i * 3);
      this.colour.set([RAMP[bin].r, RAMP[bin].g, RAMP[bin].b], i * 3);
      this.age[i] = Math.random() * dt; // stagger within the frame
    }
  }

  dispose(): void {
    this.points.geometry.dispose();
    this.material.dispose();
  }
}
