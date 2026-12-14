/** A short, clinical name for the current rhythm, for the vitals panel. */
import type { RhythmParams } from "../sim/rhythm";

export function rhythmLabel(r: RhythmParams): string {
  const ventricular: Partial<Record<RhythmParams["ventricular"], string>> = {
    vf: "VF",
    vt: "VT",
    svt: "SVT",
    junctional: "Junctional",
    "paced-rv": "Paced (RV)",
    crt: "Paced (CRT)",
  };
  let base = ventricular[r.ventricular];
  if (!base) {
    if (r.atrial === "af") base = r.av === "complete" ? "AF, complete block" : "AF";
    else if (r.atrial === "flutter") base = r.flutterRatio > 0 ? `Flutter ${r.flutterRatio}:1` : "Flutter, variable";
    else if (r.av === "complete") base = "Complete block";
    else if (r.av === "mobitz-1") base = "Mobitz I";
    else if (r.av === "mobitz-2") base = "Mobitz II";
    else base = "Sinus";
  }
  const extras: string[] = [];
  if (r.pvcRate > 0) extras.push(r.pvcPattern === "bigeminy" ? "bigeminy" : "PVCs");
  if (r.pacRate > 0) extras.push("PACs");
  if (r.conduction !== "normal") extras.push(r.conduction.toUpperCase());
  if (r.wpw) extras.push("WPW");
  return [base, ...extras].join(" · ");
}
