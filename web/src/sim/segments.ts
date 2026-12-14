/**
 * Wall segments and electrical source sites shared by the simulation and the
 * geometry. The simulation never touches the mesh: segment weights and
 * source→segment conduction distances are precomputed from the atlas into
 * segmentTable.generated.ts (`npm run gen:segments`; a test keeps it in sync).
 *
 * Segments 1–17 are the AHA 17-segment LV model (Cerqueira et al., 2002);
 * 18–21 divide the RV free wall. The septum belongs to the LV segments.
 */

export interface SegmentInfo {
  id: number;
  name: string;
  ventricle: "LV" | "RV";
}

export const SEGMENTS: readonly SegmentInfo[] = [
  { id: 1, name: "basal anterior", ventricle: "LV" },
  { id: 2, name: "basal anteroseptal", ventricle: "LV" },
  { id: 3, name: "basal inferoseptal", ventricle: "LV" },
  { id: 4, name: "basal inferior", ventricle: "LV" },
  { id: 5, name: "basal inferolateral", ventricle: "LV" },
  { id: 6, name: "basal anterolateral", ventricle: "LV" },
  { id: 7, name: "mid anterior", ventricle: "LV" },
  { id: 8, name: "mid anteroseptal", ventricle: "LV" },
  { id: 9, name: "mid inferoseptal", ventricle: "LV" },
  { id: 10, name: "mid inferior", ventricle: "LV" },
  { id: 11, name: "mid inferolateral", ventricle: "LV" },
  { id: 12, name: "mid anterolateral", ventricle: "LV" },
  { id: 13, name: "apical anterior", ventricle: "LV" },
  { id: 14, name: "apical septal", ventricle: "LV" },
  { id: 15, name: "apical inferior", ventricle: "LV" },
  { id: 16, name: "apical lateral", ventricle: "LV" },
  { id: 17, name: "apex", ventricle: "LV" },
  { id: 18, name: "RV basal free wall", ventricle: "RV" },
  { id: 19, name: "RV mid free wall", ventricle: "RV" },
  { id: 20, name: "RV apical free wall", ventricle: "RV" },
  { id: 21, name: "RV outflow tract", ventricle: "RV" },
];

/** Septal LV segments: they also contribute to RV contraction. */
export const SEPTAL_SEGMENTS: readonly number[] = [2, 3, 8, 9, 14];

/**
 * Named sites where ventricular activation can begin: the endpoints of the
 * normal conduction system, pacing lead positions, ectopic foci and accessory
 * pathways. Positions are defined anatomically in geometry/conduction.ts.
 */
export const SOURCE_SITES = [
  "lv-septum-mid", // left bundle: septal fascicle
  "lv-anterior-papillary", // left anterior fascicle
  "lv-posterior-papillary", // left posterior fascicle
  "rv-septal-apical", // right bundle / moderator band
  "rv-apex", // RV apical pacing lead, apical ectopy
  "rvot", // RV outflow tract ectopy
  "lv-lateral", // CRT coronary-sinus lead, lateral ectopy
  "lv-apex",
  "lvot", // LV outflow tract ectopy
  "ap-left-lateral", // accessory pathways
  "ap-posteroseptal",
  "ap-right-free-wall",
] as const;

export type SourceSite = (typeof SOURCE_SITES)[number];

export const SOURCE_LABEL: Record<SourceSite, string> = {
  "lv-septum-mid": "LV septum",
  "lv-anterior-papillary": "LV anterior wall",
  "lv-posterior-papillary": "LV inferior wall",
  "rv-septal-apical": "RV septum (moderator band)",
  "rv-apex": "RV apex",
  rvot: "RV outflow tract",
  "lv-lateral": "LV lateral wall",
  "lv-apex": "LV apex",
  lvot: "LV outflow tract",
  "ap-left-lateral": "Left lateral pathway",
  "ap-posteroseptal": "Posteroseptal pathway",
  "ap-right-free-wall": "Right free-wall pathway",
};

export interface SegmentTable {
  /** Wall area fraction of each segment within its ventricle, index = id − 1. */
  weight: number[];
  /** Area-weighted mean myocardial path length (mm) from each source site to each segment. */
  distance: Record<SourceSite, number[]>;
}
