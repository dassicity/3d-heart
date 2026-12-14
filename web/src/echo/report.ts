/**
 * The virtual echo report: the fields of an echo structured report and the
 * clinical workbook (Stage2_Brief.md §4), from the simulated heart, derived
 * the way the scanner derives them (Data.md §6.2):
 *
 *   Cube volume V = D³ · Teichholz V = 7D³ / (2.4 + D)   (D = LVID, cm)
 *   fractional shortening = (LVIDd − LVIDs) / LVIDd
 *   LV mass (ASE) = 0.8 · 1.04 · [(LVIDd + PWTd + IVSd)³ − LVIDd³] + 0.6 g
 *   mitral valve area (Hatle) = 220 / pressure half-time
 *   gradients = 4V² · RVSP = 4 V_TR² + RA pressure
 *
 * Normal ranges are adult ASE/EACVI references (male where they differ).
 */
import type { EchoGeometry } from "../geometry/echoMeasure";
import type { BeatMetrics } from "../sim/metrics";

export interface EchoRow {
  /** Stable key (also the key of a patient's measured value). */
  id: string;
  group: string;
  label: string;
  unit: string;
  value: number;
  digits: number;
  /** Adult normal range, where one applies. */
  normal?: readonly [number, number];
  /** How it is obtained. */
  method: "2D" | "M-mode" | "Doppler" | "derived" | "model";
}

const cube = (mm: number) => (mm / 10) ** 3;
const teichholz = (mm: number) => (7 * (mm / 10) ** 3) / (2.4 + mm / 10);

export function echoReport(g: EchoGeometry, m: BeatMetrics): EchoRow[] {
  const edvCube = cube(g.lvidd), esvCube = cube(g.lvids);
  const edvT = teichholz(g.lvidd), esvT = teichholz(g.lvids);
  const mass = 0.8 * 1.04 * (((g.lvidd + g.pwtd + g.ivsd) / 10) ** 3 - (g.lvidd / 10) ** 3) + 0.6;
  const mitral = m.valves.mitral, aortic = m.valves.aortic;
  const VT = "Vitals", LV = "LV · PLAX M-mode", LA = "LA & aortic root", MV = "Mitral inflow", AV = "Aortic valve", RH = "Right heart";
  const row = (id: string, group: string, label: string, value: number, unit: string, digits: number, method: EchoRow["method"], normal?: readonly [number, number]): EchoRow => ({
    id, group, label, value, unit, digits, method, normal,
  });
  return [
    row("heartRate", VT, "Heart rate", m.heartRate, "bpm", 0, "model", [60, 100]),
    row("bpSys", VT, "Systolic pressure", m.aoSys, "mmHg", 0, "model", [90, 130]),
    row("bpDia", VT, "Diastolic pressure", m.aoDia, "mmHg", 0, "model", [60, 85]),
    row("ivsd", LV, "IVSd", g.ivsd, "mm", 1, "M-mode", [6, 10]),
    row("lvidd", LV, "LVIDd", g.lvidd, "mm", 1, "M-mode", [42, 58]),
    row("pwtd", LV, "PWTd", g.pwtd, "mm", 1, "M-mode", [6, 10]),
    row("lvids", LV, "LVIDs", g.lvids, "mm", 1, "M-mode", [25, 40]),
    row("fs", LV, "Fractional shortening", ((g.lvidd - g.lvids) / g.lvidd) * 100, "%", 1, "derived", [25, 43]),
    row("efCube", LV, "EF (Cube)", ((edvCube - esvCube) / edvCube) * 100, "%", 1, "derived", [52, 80]),
    row("efTeichholz", LV, "EF (Teichholz)", ((edvT - esvT) / edvT) * 100, "%", 1, "derived", [52, 72]),
    row("svTeichholz", LV, "SV (Teichholz)", edvT - esvT, "mL", 0, "derived"),
    row("lvMass", LV, "LV mass (ASE)", mass, "g", 0, "derived", [88, 224]),
    row("rwt", LV, "Relative wall thickness", (2 * g.pwtd) / g.lvidd, "", 2, "derived", [0.22, 0.42]),
    row("efVolumetric", LV, "EF (true volumes)", m.lvEf * 100, "%", 1, "model", [52, 72]),
    row("laAp", LA, "LA AP diameter", g.laAp, "mm", 1, "2D", [30, 40]),
    row("aorticRoot", LA, "Aortic root", g.aorticRoot, "mm", 1, "2D", [29, 37]),
    row("laAo", LA, "LA/Ao ratio", g.laAp / g.aorticRoot, "", 2, "derived", [0.8, 1.3]),
    row("mitralE", MV, "E velocity", m.mitralE, "m/s", 2, "Doppler", [0.6, 1.3]),
    // No A wave (AF, atrial standstill) is "not measurable", not a low value.
    row("mitralA", MV, "A velocity", m.mitralA < 0.01 ? NaN : m.mitralA, "m/s", 2, "Doppler", [0.3, 0.9]),
    row("eOverA", MV, "E/A", m.eOverA, "", 2, "derived", [0.8, 2]),
    row("dt", MV, "Deceleration time", m.decelerationTime, "ms", 0, "Doppler", [160, 240]),
    row("pht", MV, "Pressure half-time", m.mitralPressureHalfTime, "ms", 0, "Doppler", [30, 80]),
    row("mva", MV, "MVA (PHT, Hatle)", 220 / m.mitralPressureHalfTime, "cm²", 2, "derived", [3, 6]),
    row("mitralPeakVelocity", MV, "Peak velocity", mitral.peakVelocity, "m/s", 2, "Doppler", [0.6, 1.3]),
    row("mitralPeakGradient", MV, "Peak gradient", 4 * mitral.peakVelocity ** 2, "mmHg", 1, "derived", [0, 7]),
    row("mitralMeanGradient", MV, "Mean gradient", mitral.meanGradient, "mmHg", 1, "Doppler", [0, 5]),
    row("ePrime", MV, "e′ (from relaxation)", m.ePrime / 100, "m/s", 3, "model", [0.1, 0.2]),
    row("eOverEPrime", MV, "E/e′ (e′ from relaxation)", m.eOverEPrime, "", 1, "model", [4, 14]),
    row("aorticPeakVelocity", AV, "Peak velocity", aortic.peakVelocity, "m/s", 2, "Doppler", [0.9, 2.5]),
    row("aorticPeakGradient", AV, "Peak gradient", 4 * aortic.peakVelocity ** 2, "mmHg", 1, "derived", [0, 25]),
    row("aorticMeanGradient", AV, "Mean gradient", aortic.meanGradient, "mmHg", 1, "Doppler", [0, 10]),
    row("trVelocity", RH, "TR peak velocity", m.trVelocity, "m/s", 2, "Doppler", [1.5, 2.8]),
    row("trGradient", RH, "TR peak gradient (4V²)", 4 * m.trVelocity ** 2, "mmHg", 0, "derived", [0, 31]),
    row("rvsp", RH, "RVSP (4V² + RA)", 4 * m.trVelocity ** 2 + m.raMean, "mmHg", 0, "derived", [15, 35]),
    row("tapse", RH, "TAPSE", g.tapse, "mm", 1, "M-mode", [17, 30]),
    row("mapse", LV, "MAPSE (lateral)", g.mapse, "mm", 1, "M-mode", [10, 20]),
  ];
}

/** Rows in display order, grouped. */
export function groupRows(rows: readonly EchoRow[]): [string, EchoRow[]][] {
  const out = new Map<string, EchoRow[]>();
  for (const r of rows) {
    if (!out.has(r.group)) out.set(r.group, []);
    out.get(r.group)!.push(r);
  }
  return [...out];
}

/** Outside its normal range: "↑" above, "↓" below, "" within (or no range / not measurable). */
export function flag(r: EchoRow): "↑" | "↓" | "" {
  if (!r.normal || !Number.isFinite(r.value)) return "";
  return r.value > r.normal[1] ? "↑" : r.value < r.normal[0] ? "↓" : "";
}
