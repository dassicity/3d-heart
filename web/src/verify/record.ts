/**
 * A patient's record, as written by prep/extract_patient.py into
 * 3d-heart/patients/<id>.json: the measurements the simulator is verified
 * against, each with its unit and where it came from.
 *
 * Verification only: nothing in the app imports this.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export type FieldValue = number | string | number[] | string[];

export interface PatientField {
  label: string;
  unit: string | null;
  value: FieldValue;
  /** Every source that reported it (workbook, SR), with the sheet and column or SR field. */
  sources: { source: string; where: string; value: FieldValue }[];
  /** Set when the scanner computed it from other fields (e.g. EF from LVIDd and LVIDs). */
  derived?: string;
  conflict?: boolean;
}

export interface PatientRecord {
  id: string;
  sources: Record<string, string>;
  fields: Record<string, PatientField>;
  /** The patient's workbook rows, every non-empty cell as stored, by sheet. */
  workbook: Record<string, Record<string, string>[]>;
}

const PATIENTS = resolve(import.meta.dirname, "../../../patients");

export function loadPatient(id: string): PatientRecord {
  return JSON.parse(readFileSync(resolve(PATIENTS, `${id}.json`), "utf8")) as PatientRecord;
}

export function num(r: PatientRecord, id: string): number | undefined {
  const v = r.fields[id]?.value;
  return typeof v === "number" ? v : undefined;
}

export function text(r: PatientRecord, id: string): string | undefined {
  const v = r.fields[id]?.value;
  return typeof v === "string" ? v : undefined;
}

export function list(r: PatientRecord, id: string): string[] {
  const v = r.fields[id]?.value;
  return Array.isArray(v) ? v.map(String) : [];
}

/** Where a field came from, for the report: "workbook: Echocardiogram · LVEDD (mm); SR: LVIDd". */
export function provenance(r: PatientRecord, id: string): string {
  return (r.fields[id]?.sources ?? []).map((s) => (s.source === "sr" ? s.where : `${s.source}: ${s.where}`)).join("; ");
}
