"""UK Biobank biventricular PCA atlas: load, generate, mesh.

This module is the geometry layer only. It knows nothing about patients,
features or bindings -- it turns a shape-weight vector `b` into a surface mesh.

Provenance
----------
Atlas   : UKBRVLV.h5, Cardiac Atlas Project (630 healthy UK Biobank reference
          subjects). Cite Mauger et al., JCMR 2019; Petersen et al., 2017.
Topology: ETIndicesSorted.txt / ETIndicesMaterials.txt from
          github.com/UOA-Heart-Mechanics-Research/biv-me (Apache-2.0).
          The .h5 ships coordinates only -- no connectivity -- so the faces
          come from the companion template that defines the same 5810-point
          subdivision surface. See atlas/template/PROVENANCE_commit.txt.

Conventions verified against the Cardiac Atlas Project's own example code:
  * MU is a flat vector, ED first then ES: split at len//2.
  * Each half reshapes as (-1, 3), i.e. coordinates are interleaved x,y,z.
  * COEFF ships TRANSPOSED relative to the usual convention: (200, 3N), so
    component i is COEFF[i, :]. (Atlas.md predicted (3N, 200).)
  * Units are millimetres.
"""
from __future__ import annotations

import os
from dataclasses import dataclass

import h5py
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ATLAS_DIR = os.path.join(HERE, "..", "atlas")
TEMPLATE_DIR = os.path.join(ATLAS_DIR, "template")

# Surfaces that bound the LV blood pool / the RV blood pool. Used for volumes.
LV_CAVITY_SURFACES = ("LV_ENDOCARDIAL", "MITRAL_VALVE", "AORTA_VALVE")
RV_CAVITY_SURFACES = ("RV_SEPTUM", "RV_FREEWALL", "TRICUSPID_VALVE",
                      "PULMONARY_VALVE")


@dataclass
class Atlas:
    """Mean shape, principal components, eigenvalues and fixed connectivity."""

    mu_ed: np.ndarray          # (N, 3) mean end-diastolic point cloud, mm
    mu_es: np.ndarray          # (N, 3) mean end-systolic point cloud, mm
    components: np.ndarray     # (M, 6N) principal components, atlas units
    latent: np.ndarray         # (M,) eigenvalues
    explained: np.ndarray      # (M,) percent variance explained
    faces: np.ndarray          # (F, 3) 0-based triangle indices into N
    face_labels: np.ndarray    # (F,) anatomical surface name per face

    @property
    def n_vertices(self) -> int:
        return self.mu_ed.shape[0]

    @property
    def n_modes(self) -> int:
        return self.components.shape[0]

    def faces_for(self, *surfaces: str) -> np.ndarray:
        """Triangles belonging to the named anatomical surfaces."""
        mask = np.isin(self.face_labels, surfaces)
        return self.faces[mask]

    def surface_names(self) -> list[str]:
        return sorted(set(self.face_labels.tolist()))


def load(atlas_file: str = "UKBRVLV.h5") -> Atlas:
    path = os.path.join(ATLAS_DIR, atlas_file)
    with h5py.File(path, "r") as f:
        mu = f["MU"][:].ravel()
        components = f["COEFF"][:]
        latent = f["LATENT"][:].ravel()
        explained = f["EXPLAINED"][:].ravel()

    half = mu.size // 2
    mu_ed = mu[:half].reshape(-1, 3)
    mu_es = mu[half:].reshape(-1, 3)

    faces = np.loadtxt(os.path.join(TEMPLATE_DIR, "ETIndicesSorted.txt"),
                       dtype=int) - 1  # file is 1-based
    labels = np.genfromtxt(os.path.join(TEMPLATE_DIR, "ETIndicesMaterials.txt"),
                           dtype=str)[:, 1]

    n = mu_ed.shape[0]
    if faces.max() + 1 != n:
        raise ValueError(
            f"Template topology indexes {faces.max() + 1} vertices but atlas "
            f"'{atlas_file}' has {n} per phase. The two are incompatible -- "
            "only UKBRVLV.h5 (5810 points) matches this template."
        )

    return Atlas(mu_ed=mu_ed, mu_es=mu_es, components=components,
                 latent=latent, explained=explained,
                 faces=faces, face_labels=labels)


def generate(atlas: Atlas, b=None) -> tuple[np.ndarray, np.ndarray]:
    """Generate an (ED, ES) shape pair from shape weights `b`.

    `b` is in units of standard deviations; b = 0 is the population mean.
    Returns two (N, 3) arrays in millimetres. Connectivity is unchanged --
    PCA only ever moves vertices.
    """
    mu = np.concatenate([atlas.mu_ed.ravel(), atlas.mu_es.ravel()])
    if b is None or len(np.atleast_1d(b)) == 0:
        s = mu
    else:
        b = np.asarray(b, dtype=float)
        k = len(b)
        s = mu + (b * np.sqrt(atlas.latent[:k])) @ atlas.components[:k, :]

    half = s.size // 2
    return s[:half].reshape(-1, 3), s[half:].reshape(-1, 3)


def enclosed_volume(points: np.ndarray, faces: np.ndarray) -> float:
    """Signed volume enclosed by a triangulated surface, in millilitres.

    Uses the divergence theorem (sum of signed tetrahedron volumes). The
    surface must be closed for this to be meaningful; returns the absolute
    value so winding order does not matter.
    """
    a, bb, c = points[faces[:, 0]], points[faces[:, 1]], points[faces[:, 2]]
    vol = np.einsum("ij,ij->i", a, np.cross(bb, c)).sum() / 6.0
    return abs(vol) / 1000.0  # mm^3 -> mL


def write_obj(path: str, points: np.ndarray, faces: np.ndarray) -> None:
    """Minimal OBJ writer, for eyeballing a mesh in any viewer."""
    with open(path, "w") as fh:
        for p in points:
            fh.write(f"v {p[0]:.4f} {p[1]:.4f} {p[2]:.4f}\n")
        for t in faces + 1:  # OBJ is 1-based
            fh.write(f"f {t[0]} {t[1]} {t[2]}\n")
