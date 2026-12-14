"""Anatomical landmark definition on the atlas template.

Atlas.md 4.1 calls this "the single most delicate manual step in Stage 2".
Rather than hand-picking vertex indices by eye, we derive them geometrically
from the template's own labelled surfaces, then freeze the resulting indices.
That is reproducible, and because every generated shape shares the template's
vertex correspondence, indices derived once stay anatomically valid for every
patient.

The sonographer's LVIDd is the LV internal diameter in the parasternal long-axis
view, measured at the level of the mitral leaflet tips, perpendicular to the LV
long axis. We reproduce that construction:

  1. long axis      = mitral-annulus centroid -> LV apex
  2. measurement    = 1/3 of the way from base to apex (leaflet-tip level)
     plane
  3. septal point   = LV endocardial vertex on the septal side of that plane
  4. lateral point  = LV endocardial vertex diametrically opposite

Wall thickness uses the same plane: IVS is septum endo -> septum epi, and PWT
is lateral endo -> lateral epi, both along the same radial direction.
"""
from __future__ import annotations

import numpy as np

# Fraction of the base->apex distance at which LVIDd is measured. Mitral
# leaflet tips sit roughly a third of the way down the ventricle.
LEAFLET_TIP_FRACTION = 1.0 / 3.0


def _vertices_of(atlas, *surfaces) -> np.ndarray:
    """Unique vertex indices belonging to the named surfaces."""
    return np.unique(atlas.faces_for(*surfaces).ravel())


def lv_axes(atlas, points: np.ndarray) -> dict:
    """Long-axis frame of the LV: base centroid, apex, unit long axis."""
    mitral = _vertices_of(atlas, "MITRAL_VALVE", "MITRAL_VALVE_CUT")
    base = points[mitral].mean(0)

    lv_endo = _vertices_of(atlas, "LV_ENDOCARDIAL")
    # Apex = LV endocardial vertex furthest from the mitral annulus centre.
    d = np.linalg.norm(points[lv_endo] - base, axis=1)
    apex_idx = int(lv_endo[np.argmax(d)])
    apex = points[apex_idx]

    axis = apex - base
    length = float(np.linalg.norm(axis))
    return {"base": base, "apex": apex, "apex_idx": apex_idx,
            "axis": axis / length, "length": length}


def septal_direction(atlas, points: np.ndarray, frame: dict) -> np.ndarray:
    """Unit vector pointing from the LV centre toward the septum.

    The septum is the wall shared with the RV, so the RV septal surface
    centroid gives an unambiguous direction, projected perpendicular to the
    long axis.
    """
    septum = _vertices_of(atlas, "RV_SEPTUM")
    centre = frame["base"] + frame["axis"] * frame["length"] * LEAFLET_TIP_FRACTION
    v = points[septum].mean(0) - centre
    v -= frame["axis"] * (v @ frame["axis"])
    return v / np.linalg.norm(v)


def derive(atlas, points: np.ndarray) -> dict:
    """Derive the landmark vertex index set from a given shape.

    Run once on the mean ED shape; the returned indices are then frozen and
    reused for every generated shape.
    """
    frame = lv_axes(atlas, points)
    septal = septal_direction(atlas, points, frame)
    centre = frame["base"] + frame["axis"] * frame["length"] * LEAFLET_TIP_FRACTION

    def pick(candidates, direction, plane_tol=6.0):
        """Vertex nearest the measurement plane and furthest along `direction`."""
        p = points[candidates]
        rel = p - centre
        along_axis = rel @ frame["axis"]
        in_plane = np.abs(along_axis) < plane_tol
        if not in_plane.any():
            in_plane = np.abs(along_axis) < plane_tol * 3
        radial = rel - np.outer(along_axis, frame["axis"])
        score = np.where(in_plane, radial @ direction, -np.inf)
        return int(candidates[np.argmax(score)])

    lv_endo = _vertices_of(atlas, "LV_ENDOCARDIAL")
    lv_epi = _vertices_of(atlas, "LV_EPICARDIAL")
    rv_septum = _vertices_of(atlas, "RV_SEPTUM")

    idx = {
        "LV_ENDO_SEPTAL": pick(lv_endo, septal),
        "LV_ENDO_LATERAL": pick(lv_endo, -septal),
        "SEPTUM_RV_SIDE": pick(rv_septum, septal),
        "LV_EPI_LATERAL": pick(lv_epi, -septal),
        "APEX": frame["apex_idx"],
    }
    return idx
