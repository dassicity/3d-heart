"""Export the UK Biobank biventricular atlas to a compact browser format.

Writes two files to web/public/atlas/:

  ukb_biv.bin   raw little-endian arrays, back to back
  ukb_biv.json  manifest: array offsets/shapes, surface names, landmarks,
                provenance, and reference values for cross-language tests

Shape modes are exported pre-scaled by sqrt(LATENT), so the browser generates a
shape with plain  S = MU + sum_i b_i * MODE_i  where b is in standard
deviations -- the same convention as src/atlas.py:generate().

Coordinates stay in the atlas frame: patient LPS, millimetres (FINDINGS.md §6).
The viewer applies the display rotation; the data never changes frame.

Run:  python prep/export_atlas.py      (from 3d-heart/)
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
import landmarks as L  # noqa: E402

OUT_DIR = os.path.join(ROOT, "web", "public", "atlas")
STEM = "ukb_biv"

# Ten modes: enough for the shape sliders (M4). Adding more later only grows
# the file; nothing downstream assumes K = 10.
N_MODES = 10

# Indices frozen in FINDINGS.md §5. Re-deriving them here and comparing guards
# against the export silently drifting from the validated landmark set.
FROZEN_LANDMARKS = {"LV_ENDO_SEPTAL": 97, "LV_ENDO_LATERAL": 711,
                    "SEPTUM_RV_SIDE": 1596, "LV_EPI_LATERAL": 4976, "APEX": 365}

# A fixed, non-trivial weight vector for the cross-language generate() test.
TEST_B = np.array([1.5, -1.0, 0.5, 0.0, -0.75, 0.25, 0.0, 0.0, 1.0, -0.5])


def cavity_volumes(atlas: A.Atlas, ed: np.ndarray, es: np.ndarray) -> dict:
    lv = atlas.faces_for(*A.LV_CAVITY_SURFACES)
    rv = atlas.faces_for(*A.RV_CAVITY_SURFACES)
    return {"LV_EDV": A.enclosed_volume(ed, lv), "LV_ESV": A.enclosed_volume(es, lv),
            "RV_EDV": A.enclosed_volume(ed, rv), "RV_ESV": A.enclosed_volume(es, rv)}


def main() -> None:
    atlas = A.load()
    n, f = atlas.n_vertices, len(atlas.faces)
    if n >= 65536:
        raise ValueError("faces are exported as uint16; vertex count too large")

    landmarks = L.derive(atlas, atlas.mu_ed)
    if landmarks != FROZEN_LANDMARKS:
        raise ValueError(f"landmarks drifted from FINDINGS.md §5: {landmarks}")

    surfaces = atlas.surface_names()
    face_surface = np.array([surfaces.index(s) for s in atlas.face_labels], np.uint8)

    # (K, 6N): ED block then ES block, each interleaved x,y,z -- same layout as MU.
    modes = np.sqrt(atlas.latent[:N_MODES])[:, None] * atlas.components[:N_MODES]

    arrays = [  # float32 first, then uint16, then uint8: offsets stay aligned
        ("muED", atlas.mu_ed.astype("<f4"), [n, 3]),
        ("muES", atlas.mu_es.astype("<f4"), [n, 3]),
        ("modes", modes.astype("<f4"), [N_MODES, 2, n, 3]),
        ("faces", atlas.faces.astype("<u2"), [f, 3]),
        ("faceSurface", face_surface, [f]),
    ]

    os.makedirs(OUT_DIR, exist_ok=True)
    buffers, offset = {}, 0
    with open(os.path.join(OUT_DIR, f"{STEM}.bin"), "wb") as fh:
        for name, arr, shape in arrays:
            data = np.ascontiguousarray(arr).tobytes()
            buffers[name] = {"offset": offset, "byteLength": len(data),
                             "dtype": arr.dtype.name, "shape": shape}
            fh.write(data)
            offset += len(data)

    mean_ed, mean_es = A.generate(atlas)
    test_ed, test_es = A.generate(atlas, TEST_B)
    manifest = {
        "format": "ukb-biv-atlas/1",
        "units": "mm",
        "frame": "LPS",
        "nVertices": n,
        "nFaces": f,
        "nModes": N_MODES,
        "surfaces": surfaces,
        "cavities": {"LV": list(A.LV_CAVITY_SURFACES), "RV": list(A.RV_CAVITY_SURFACES)},
        "landmarks": landmarks,
        "explainedPercent": np.round(atlas.explained[:N_MODES], 3).tolist(),
        "buffers": buffers,
        "reference": {
            "note": "Computed in Python (float64) for cross-language tests.",
            "meanVolumesMl": {k: round(v, 3) for k, v in
                              cavity_volumes(atlas, mean_ed, mean_es).items()},
            "testB": TEST_B.tolist(),
            "testVolumesMl": {k: round(v, 3) for k, v in
                              cavity_volumes(atlas, test_ed, test_es).items()},
            "testApexED": np.round(test_ed[landmarks["APEX"]], 4).tolist(),
        },
        "provenance": {
            "atlas": "UKBRVLV.h5 — Cardiac Atlas Project, 630 healthy UK Biobank "
                     "reference subjects. Cite Mauger et al., JCMR 2019; "
                     "Petersen et al., 2017.",
            "topology": "ETIndicesSorted.txt / ETIndicesMaterials.txt from "
                        "github.com/UOA-Heart-Mechanics-Research/biv-me (Apache-2.0).",
            "description": "Population-template heart. Shapes generated from this "
                           "file are simulated, not patient anatomy.",
        },
    }
    with open(os.path.join(OUT_DIR, f"{STEM}.json"), "w") as fh:
        json.dump(manifest, fh, indent=2)

    print(f"wrote {STEM}.bin ({offset / 1e6:.2f} MB) and {STEM}.json to {OUT_DIR}")


if __name__ == "__main__":
    main()
