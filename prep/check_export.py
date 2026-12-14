"""Round-trip check: the exported browser atlas reproduces src/atlas.py.

Reads web/public/atlas/ukb_biv.{json,bin} exactly as the browser will (offsets,
dtypes and shapes from the manifest), rebuilds shapes with the browser's
formula, and compares against the float64 reference implementation.

Run:  python prep/check_export.py      (from 3d-heart/)
"""
from __future__ import annotations

import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
sys.path.insert(0, os.path.join(ROOT, "src"))

import atlas as A  # noqa: E402

ATLAS_OUT = os.path.join(ROOT, "web", "public", "atlas")

# float32 storage of ~60 mm coordinates plus a 10-term mode sum.
TOL_MM = 1e-3


def read_export():
    with open(os.path.join(ATLAS_OUT, "ukb_biv.json")) as fh:
        manifest = json.load(fh)
    raw = open(os.path.join(ATLAS_OUT, "ukb_biv.bin"), "rb").read()
    arrays = {}
    for name, b in manifest["buffers"].items():
        chunk = raw[b["offset"]:b["offset"] + b["byteLength"]]
        arrays[name] = np.frombuffer(chunk, dtype=np.dtype(b["dtype"]).newbyteorder("<")) \
                         .reshape(b["shape"])
    return manifest, arrays


def browser_generate(arrays, b):
    """The formula the TypeScript loader uses: MU + sum_i b_i * MODE_i."""
    ed = arrays["muED"].astype(np.float64).copy()
    es = arrays["muES"].astype(np.float64).copy()
    for i, bi in enumerate(b):
        ed += bi * arrays["modes"][i, 0]
        es += bi * arrays["modes"][i, 1]
    return ed, es


def main() -> None:
    atlas = A.load()
    manifest, arrays = read_export()
    k = manifest["nModes"]
    rng = np.random.default_rng(0)

    cases = {"mean": np.zeros(k), "testB": np.array(manifest["reference"]["testB"])}
    cases.update({f"random{i}": rng.normal(0, 1.5, k) for i in range(3)})

    worst = 0.0
    for label, b in cases.items():
        ref_ed, ref_es = A.generate(atlas, b)
        got_ed, got_es = browser_generate(arrays, b)
        err = max(np.abs(ref_ed - got_ed).max(), np.abs(ref_es - got_es).max())
        worst = max(worst, err)
        print(f"  {label:8s} max vertex error {err:.2e} mm")
    assert worst < TOL_MM, f"export does not reproduce atlas.generate ({worst} mm)"

    faces = arrays["faces"].astype(np.int64)
    assert np.array_equal(faces, atlas.faces), "faces differ"
    labels = np.array(manifest["surfaces"])[arrays["faceSurface"]]
    assert np.array_equal(labels, atlas.face_labels), "surface labels differ"

    # FINDINGS.md §5 reports LV 141.4 / 61.8 mL on the mean shape.
    ed, es = browser_generate(arrays, np.zeros(k))
    lv = atlas.faces_for(*A.LV_CAVITY_SURFACES)
    edv, esv = A.enclosed_volume(ed, lv), A.enclosed_volume(es, lv)
    print(f"  LV EDV {edv:.1f} mL, ESV {esv:.1f} mL (FINDINGS: 141.4 / 61.8)")
    assert abs(edv - 141.4) < 0.1 and abs(esv - 61.8) < 0.1, "volumes drifted"

    print("export OK")


if __name__ == "__main__":
    main()
