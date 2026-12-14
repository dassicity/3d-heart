/**
 * UK Biobank biventricular atlas, as exported by prep/export_atlas.py.
 *
 * Geometry only: turns a shape-weight vector `b` (standard deviations; b = 0 is
 * the population mean) into vertex positions. Knows nothing about rendering,
 * physiology or patients. Mirrors src/atlas.py:generate(), and
 * tests/atlas.test.ts holds the two implementations together.
 *
 * Coordinates are the atlas frame: patient LPS (x → left, y → posterior,
 * z → superior), millimetres. The renderer rotates for display; data here
 * never changes frame.
 */

export type Phase = "ED" | "ES";
export type Cavity = "LV" | "RV";

type BufferName = "muED" | "muES" | "modes" | "faces" | "faceSurface";

interface BufferSpec {
  offset: number;
  byteLength: number;
  dtype: "float32" | "uint16" | "uint8";
  shape: number[];
}

export interface AtlasManifest {
  format: string;
  units: "mm";
  frame: "LPS";
  nVertices: number;
  nFaces: number;
  nModes: number;
  surfaces: string[];
  cavities: Record<Cavity, string[]>;
  landmarks: Record<string, number>;
  explainedPercent: number[];
  buffers: Record<BufferName, BufferSpec>;
  reference: {
    meanVolumesMl: Record<string, number>;
    testB: number[];
    testVolumesMl: Record<string, number>;
    testApexED: [number, number, number];
  };
  provenance: Record<string, string>;
}

const FORMAT = "ukb-biv-atlas/1";

// Typed-array views use platform byte order; the file is little-endian, which
// is every platform a browser realistically runs on.
const TYPED = { float32: Float32Array, uint16: Uint16Array, uint8: Uint8Array } as const;

export class Atlas {
  private readonly cavityFaceCache = new Map<Cavity, Uint32Array>();

  private constructor(
    readonly manifest: AtlasManifest,
    readonly muED: Float32Array,
    readonly muES: Float32Array,
    /** Shape modes pre-scaled by sqrt(eigenvalue): layout [mode][phase][vertex][xyz]. */
    readonly modes: Float32Array,
    readonly faces: Uint16Array,
    readonly faceSurface: Uint8Array,
  ) {}

  static fromBuffers(manifest: AtlasManifest, buffer: ArrayBuffer): Atlas {
    if (manifest.format !== FORMAT) {
      throw new Error(`Unsupported atlas format '${manifest.format}', expected '${FORMAT}'`);
    }
    const view = (name: BufferName) => {
      const spec = manifest.buffers[name];
      const T = TYPED[spec.dtype];
      return new T(buffer, spec.offset, spec.byteLength / T.BYTES_PER_ELEMENT);
    };
    return new Atlas(
      manifest,
      view("muED") as Float32Array,
      view("muES") as Float32Array,
      view("modes") as Float32Array,
      view("faces") as Uint16Array,
      view("faceSurface") as Uint8Array,
    );
  }

  static async load(baseUrl: string, stem = "ukb_biv"): Promise<Atlas> {
    const get = async (file: string) => {
      const res = await fetch(`${baseUrl}/${file}`);
      if (!res.ok) throw new Error(`Failed to load ${file}: HTTP ${res.status}`);
      return res;
    };
    const [manifest, buffer] = await Promise.all([
      get(`${stem}.json`).then((r) => r.json() as Promise<AtlasManifest>),
      get(`${stem}.bin`).then((r) => r.arrayBuffer()),
    ]);
    return Atlas.fromBuffers(manifest, buffer);
  }

  get nVertices(): number {
    return this.manifest.nVertices;
  }

  get nModes(): number {
    return this.manifest.nModes;
  }

  get surfaces(): readonly string[] {
    return this.manifest.surfaces;
  }

  get landmarks(): Readonly<Record<string, number>> {
    return this.manifest.landmarks;
  }

  /**
   * Vertex positions (flat xyz, LPS mm) for shape weights `b` at one phase.
   * An empty `b` gives the population mean. Weights beyond the exported modes
   * are an error rather than silently ignored.
   */
  shape(b: ArrayLike<number>, phase: Phase, out = new Float32Array(this.nVertices * 3)): Float32Array {
    if (b.length > this.nModes) {
      throw new Error(`${b.length} shape weights given; atlas exports ${this.nModes} modes`);
    }
    const n3 = this.nVertices * 3;
    const p = phase === "ED" ? 0 : 1;
    out.set(p === 0 ? this.muED : this.muES);
    for (let i = 0; i < b.length; i++) {
      const w = b[i];
      if (w === 0) continue;
      const offset = (i * 2 + p) * n3;
      for (let j = 0; j < n3; j++) out[j] += w * this.modes[offset + j];
    }
    return out;
  }

  /** Triangle vertex indices (flat, 3 per face) belonging to the named surfaces. */
  facesFor(...surfaces: string[]): Uint32Array {
    const wanted = new Set(surfaces.map((s) => this.surfaceIndex(s)));
    let count = 0;
    for (const s of this.faceSurface) if (wanted.has(s)) count++;
    const out = new Uint32Array(count * 3);
    let k = 0;
    for (let f = 0; f < this.faceSurface.length; f++) {
      if (!wanted.has(this.faceSurface[f])) continue;
      out[k++] = this.faces[f * 3];
      out[k++] = this.faces[f * 3 + 1];
      out[k++] = this.faces[f * 3 + 2];
    }
    return out;
  }

  /** Unique vertex indices belonging to the named surfaces. */
  verticesOf(...surfaces: string[]): Uint32Array {
    return Uint32Array.from(new Set(this.facesFor(...surfaces)));
  }

  /** Blood-pool volume of a ventricle, in mL, for the given positions. */
  cavityVolume(positions: ArrayLike<number>, cavity: Cavity): number {
    let faces = this.cavityFaceCache.get(cavity);
    if (!faces) {
      faces = this.facesFor(...this.manifest.cavities[cavity]);
      this.cavityFaceCache.set(cavity, faces);
    }
    return enclosedVolume(positions, faces);
  }

  private surfaceIndex(name: string): number {
    const i = this.manifest.surfaces.indexOf(name);
    if (i < 0) throw new Error(`Unknown atlas surface '${name}'`);
    return i;
  }
}

/**
 * Volume enclosed by a closed triangulated surface, in mL (positions in mm).
 * Divergence theorem: sum of signed tetrahedra against the origin. Absolute
 * value, so winding order does not matter; meaningless if the surface is open.
 */
export function enclosedVolume(positions: ArrayLike<number>, triangles: ArrayLike<number>): number {
  let v = 0;
  for (let k = 0; k < triangles.length; k += 3) {
    const a = triangles[k] * 3, b = triangles[k + 1] * 3, c = triangles[k + 2] * 3;
    const ax = positions[a], ay = positions[a + 1], az = positions[a + 2];
    const bx = positions[b], by = positions[b + 1], bz = positions[b + 2];
    const cx = positions[c], cy = positions[c + 1], cz = positions[c + 2];
    v += ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);
  }
  return Math.abs(v) / 6 / 1000;
}
