"""Write patients' records for verifying the simulator against.

Reads every row for the patient from the clinical workbook (all 8 sheets),
adds the echo structured-report values from patients/<id>.sr.json when that
file exists, and writes patients/<id>.json:

  workbook  every non-empty cell of the patient's rows, exactly as stored
  fields    the measurements the verification uses, each with its unit, its
            value and where it came from (sheet and column, or SR field).
            A value present in both sources is checked for agreement.

Only the standard library is used (the workbook is read as its XML parts).

With --all, every participant in the workbook goes into one file,
patients/cohort.json, from the workbook alone (the transcribed SR belongs to
000034's own record), for the cohort validation (M9).

Run:  python prep/extract_patient.py 000034      (from 3d-heart/)
      python prep/extract_patient.py 000034 --workbook ../ecrf.xlsx
      python prep/extract_patient.py --all
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
import xml.etree.ElementTree as ET
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
PATIENTS = os.path.join(ROOT, "patients")
DEFAULT_WORKBOOK = os.path.join(ROOT, "..", "ecrf.xlsx")

NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
REL = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"

# Workbook columns the verification uses: (sheet, column) -> (field id, unit, label).
# Field ids follow the echo report's row ids where one exists (web/src/echo/report.ts).
NUMERIC = {
    ("Participant_Info", "Age (years)"): ("age", "years", "Age"),
    ("Clinical_Measurements", "Height (cm)"): ("height", "cm", "Height"),
    ("Clinical_Measurements", "Weight (kg)"): ("weight", "kg", "Weight"),
    ("Clinical_Measurements", "BMI"): ("bmi", "kg/m²", "BMI"),
    ("Clinical_Measurements", "Average Pluse Rate"): ("heartRate", "bpm", "Pulse rate, mean of three readings"),
    ("Clinical_Measurements", "Systolic Avg"): ("bpSys", "mmHg", "Systolic pressure, mean of readings 2 and 3"),
    ("Clinical_Measurements", "Diastolic Avg"): ("bpDia", "mmHg", "Diastolic pressure, mean of readings 2 and 3"),
    ("Clinical_Measurements", "SPO2 (%)"): ("spo2", "%", "SpO₂"),
    ("ECG", "Heart Rate (bpm)"): ("ecgHeartRate", "bpm", "Heart rate on the 12-lead ECG"),
    ("Echocardiogram", "Ejection Fraction (%)"): ("efTeichholz", "%", "EF (the workbook's is Teichholz, Data.md C-5)"),
    ("Echocardiogram", "Stroke Volume (mL)"): ("svTeichholz", "mL", "Stroke volume (Teichholz EDV − ESV, Data.md C-5)"),
    ("Echocardiogram", "LVEDD (mm)"): ("lvidd", "mm", "LVIDd"),
    ("Echocardiogram", "LVESD (mm)"): ("lvids", "mm", "LVIDs"),
    ("Echocardiogram", "LV Wall Thickness (mm)"): ("lvWall", "mm", "LV wall thickness (the posterior wall, Data.md C-5)"),
    ("Echocardiogram", "Aortic Root (mm)"): ("aorticRoot", "mm", "Aortic root"),
    ("Echocardiogram", "Left Atrial Diameter (mm)"): ("laAp", "mm", "LA diameter"),
    ("Echocardiogram", "LA Aorta Ratio"): ("laAo", "", "LA/Ao ratio"),
    ("Echocardiogram", "Mitral Valve_Area (cm²)"): ("mva", "cm²", "Mitral valve area"),
    ("Echocardiogram", "Peak Velocity__Mitral (m/s)"): ("mitralPeakVelocity", "m/s", "Mitral peak velocity"),
    ("Echocardiogram", "Peak Gradient__Mitral (mmHg)"): ("mitralPeakGradient", "mmHg", "Mitral peak gradient"),
    ("Echocardiogram", "Mean Gradient__Mitral (mmHg)"): ("mitralMeanGradient", "mmHg", "Mitral mean gradient"),
    ("Echocardiogram", "Aortic Valve_Area (cm²)"): ("ava", "cm²", "Aortic valve area"),
    ("Echocardiogram", "Peak Velocity__Aortic (m/s)"): ("aorticPeakVelocity", "m/s", "Aortic peak velocity"),
    ("Echocardiogram", "Peak Gradient__Aortic (mmHg)"): ("aorticPeakGradient", "mmHg", "Aortic peak gradient"),
    ("Echocardiogram", "Mean Gradient__Aortic (mmHg)"): ("aorticMeanGradient", "mmHg", "Aortic mean gradient"),
    ("Echocardiogram", "Peak Velocity__Tricuspid (m/s)"): ("trVelocity", "m/s", "TR peak velocity"),
    ("Echocardiogram", "Peak Gradient__Tricuspid (mmHg)"): ("trGradient", "mmHg", "TR peak gradient (4V²)"),
    ("Echocardiogram", "Right Ventricular Systolic Pressure (mmHg)"): ("rvspRecorded", "mmHg", "RVSP as recorded"),
    ("Echocardiogram", "PASP (mmHg)"): ("paspRecorded", "mmHg", "PA systolic pressure as recorded"),
    ("Echocardiogram", "Mean Gradient__Tricuspid (mmHg)"): ("tricuspidMeanGradient", "mmHg", "Tricuspid mean gradient"),
    ("Echocardiogram", "E/A Ratio"): ("eOverA", "", "Mitral E/A"),
    ("Echocardiogram", "E/e' Ratio"): ("eOverEPrime", "", "E/e′"),
}
TEXT = {
    ("Participant_Info", "Sex"): ("sex", "Sex"),
    ("General_Check_up", "Jugular Venous Pressure (JVP)"): ("jvp", "Jugular venous pressure"),
    ("General_Check_up", "Ankle Oedema_Left"): ("ankleOedemaLeft", "Ankle oedema, left"),
    ("General_Check_up", "Ankle Oedema_Right"): ("ankleOedemaRight", "Ankle oedema, right"),
    ("Echocardiogram", "Stenosis Grade__Mitral"): ("msGrade", "Mitral stenosis grade"),
    ("Echocardiogram", "Regurgitation Grade_Mitral"): ("mrGrade", "Mitral regurgitation grade"),
    ("Echocardiogram", "Stenosis Grade__Aortic"): ("asGrade", "Aortic stenosis grade"),
    ("Echocardiogram", "Regurgitation Grade_Aortic"): ("arGrade", "Aortic regurgitation grade"),
    ("Echocardiogram", "Stenosis Grade__Tricuspid"): ("tsGrade", "Tricuspid stenosis grade"),
    ("Echocardiogram", "Regurgitation Grade_Tricuspid"): ("trGrade", "Tricuspid regurgitation grade"),
    ("Echocardiogram", "Stenosis Grade__Pulmonary"): ("psGrade", "Pulmonary stenosis grade"),
    ("Echocardiogram", "Regurgitation Grade_Pulmonary"): ("prGrade", "Pulmonary regurgitation grade"),
    ("Echocardiogram", "Additional_Remarks"): ("echoRemarks", "Echo remarks"),
    ("Clinical_Assessment", "Healthy Participant"): ("healthy", "Healthy participant"),
}
# Values the workbook keeps only in free text, and how to read them.
REMARKS = [
    (re.compile(r"MV Mean Gradient\s*-\s*([\d.]+)", re.I), "mitralMeanGradient", "mmHg", "Mitral mean gradient"),
]
# Two sources may round differently; beyond this they disagree.
AGREE = 0.01


def col(ref: str) -> str:
    return re.match(r"[A-Z]+", ref).group()


def read_workbook(path: str) -> dict[str, list[dict[str, str]]]:
    """Every sheet as a list of rows ({header: cell text}), header row excluded."""
    z = zipfile.ZipFile(path)
    names = z.namelist()
    strings = []
    if "xl/sharedStrings.xml" in names:
        for si in ET.fromstring(z.read("xl/sharedStrings.xml")).findall(NS + "si"):
            strings.append("".join(t.text or "" for t in si.iter(NS + "t")))
    rels = {r.get("Id"): r.get("Target") for r in ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))}
    out: dict[str, list[dict[str, str]]] = {}
    for sheet in ET.fromstring(z.read("xl/workbook.xml")).find(NS + "sheets"):
        target = rels[sheet.get(REL)].lstrip("/")
        part = target if target.startswith("xl/") else f"xl/{target}"
        rows = []
        for r in ET.fromstring(z.read(part)).iter(NS + "row"):
            cells = {}
            for c in r.findall(NS + "c"):
                v = c.find(NS + "v")
                if v is not None:
                    cells[col(c.get("r"))] = strings[int(v.text)] if c.get("t") == "s" else v.text
                else:
                    inline = c.find(NS + "is")
                    if inline is not None:
                        cells[col(c.get("r"))] = "".join(t.text or "" for t in inline.iter(NS + "t"))
            rows.append(cells)
        header = {k: " ".join(v.split()) for k, v in rows[0].items()} if rows else {}
        out[sheet.get("name")] = [{header[k]: v for k, v in row.items() if k in header} for row in rows[1:]]
    return out


def number(text: str) -> float | None:
    try:
        return float(text)
    except (TypeError, ValueError):
        return None


def participant_rows(sheets: dict[str, list[dict[str, str]]], pid: str) -> dict[str, list[dict[str, str]]]:
    """The participant's rows on every sheet, non-empty cells only."""
    out: dict[str, list[dict[str, str]]] = {}
    for name, rows in sheets.items():
        mine = [r for r in rows if r.get("Participant_ID", "").strip() == pid]
        out[name] = [{k: v.strip() for k, v in r.items() if k != "Participant_ID" and v is not None and v.strip()} for r in mine]
    return out


def build_record(workbook: dict[str, list[dict[str, str]]], pid: str, workbook_name: str, sr: dict | None) -> dict:
    fields: dict[str, dict] = {}
    conflicts: list[str] = []

    def put(fid: str, value, unit: str | None, label: str, source: str, where: str, derived: str | None = None) -> None:
        entry = {"source": source, "where": where, "value": value}
        f = fields.setdefault(fid, {"label": label, "unit": unit, "value": value, "sources": []})
        if f["sources"]:
            old = f["value"]
            same = isinstance(old, (int, float)) and isinstance(value, (int, float)) and abs(old - value) <= AGREE * max(1, abs(old))
            if not same and old != value:
                conflicts.append(f"{fid}: {old} ({f['sources'][0]['where']}) vs {value} ({where})")
                f["conflict"] = True
        if derived:
            f["derived"] = derived
        f["sources"].append(entry)

    for name, rows in workbook.items():
        for row in rows:
            for column, text in row.items():
                if (name, column) in NUMERIC:
                    fid, unit, label = NUMERIC[(name, column)]
                    v = number(text)
                    if v is not None:
                        put(fid, v, unit, label, "workbook", f"{name} · {column}")
                elif (name, column) in TEXT:
                    fid, label = TEXT[(name, column)]
                    put(fid, text, None, label, "workbook", f"{name} · {column}")
                if column == "Additional_Remarks":
                    for pattern, fid, unit, label in REMARKS:
                        m = pattern.search(text)
                        if m:
                            put(fid, float(m.group(1)), unit, label, "workbook", f"{name} · {column} (free text)")

    # Lists: the valve labels, recorded conditions, diagnoses and medications.
    put("vhdLabels", [f"{r['VHD Valve (Echo Label)']} {r.get('VHD Severity (Echo Label)', '')}".strip() for r in workbook.get("Clinical_Assessment", []) if "VHD Valve (Echo Label)" in r],
        None, "Valve disease labels", "workbook", "Clinical_Assessment · VHD Valve / VHD Severity (Echo Label)")
    put("conditions", [r["Condition"] for r in workbook.get("Past_Medical_History", []) if r.get("Condition") and r["Condition"] != "Other Relevant Conditions"],
        None, "Recorded conditions", "workbook", "Past_Medical_History · Condition")
    put("diagnoses", [r["Details"] for r in workbook.get("Past_Medical_History", []) if "Details" in r],
        None, "Diagnoses", "workbook", "Past_Medical_History · Details")
    meds = [m.strip() for r in workbook.get("Past_Medical_History", []) for m in r.get("Medications", "").split(";") if m.strip()]
    put("medications", meds, None, "Medications", "workbook", "Past_Medical_History · Medications")

    if sr:
        for fid, v in sr["values"].items():
            put(fid, v["value"], v["unit"], v["label"], "sr", f"SR · {v['label']}", v.get("derived"))

    record = {
        "id": pid,
        "generatedBy": "prep/extract_patient.py — do not edit by hand",
        "sources": {
            "workbook": f"{workbook_name}: the clinical workbook, read directly",
            **({"sr": f"{sr['source']}. {sr['status']}"} if sr else {}),
        },
        "fields": dict(sorted(fields.items())),
        "workbook": workbook,
    }
    if conflicts:
        record["conflicts"] = conflicts
    return record


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("patient", nargs="?", help="zero-padded participant id, e.g. 000034")
    ap.add_argument("--all", action="store_true", help="every participant, into patients/cohort.json (workbook only)")
    ap.add_argument("--workbook", default=DEFAULT_WORKBOOK)
    args = ap.parse_args()
    if not args.all and not args.patient:
        ap.error("give a participant id, or --all")

    sheets = read_workbook(args.workbook)
    name = os.path.basename(args.workbook)
    os.makedirs(PATIENTS, exist_ok=True)

    if args.all:
        ids = sorted({r.get("Participant_ID", "").strip() for rows in sheets.values() for r in rows} - {""})
        records = [build_record(participant_rows(sheets, pid), pid, name, None) for pid in ids]
        out = os.path.join(PATIENTS, "cohort.json")
        with open(out, "w") as fh:
            json.dump({"generatedBy": "prep/extract_patient.py --all — do not edit by hand", "source": name, "records": records}, fh, ensure_ascii=False)
            fh.write("\n")
        conflicted = sum(1 for r in records if "conflicts" in r)
        print(f"wrote {os.path.relpath(out, ROOT)}: {len(records)} participants{f', {conflicted} with conflicting values' if conflicted else ''}")
        return

    pid = args.patient
    workbook = participant_rows(sheets, pid)
    if not any(workbook.values()):
        sys.exit(f"no rows for participant {pid} in {args.workbook}")
    sr_path = os.path.join(PATIENTS, f"{pid}.sr.json")
    sr = json.load(open(sr_path)) if os.path.exists(sr_path) else None
    record = build_record(workbook, pid, name, sr)
    out = os.path.join(PATIENTS, f"{pid}.json")
    with open(out, "w") as fh:
        json.dump(record, fh, indent=2, ensure_ascii=False)
        fh.write("\n")
    print(f"wrote {os.path.relpath(out, ROOT)}: {len(record['fields'])} fields, {sum(len(r) for r in workbook.values())} workbook rows")
    for c in record.get("conflicts", []):
        print(f"  sources disagree — {c}")


if __name__ == "__main__":
    main()
