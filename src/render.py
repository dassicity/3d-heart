"""Offline shaded rendering of atlas meshes, for verification figures.

Matplotlib only -- deliberately dependency-light. This is for checking that a
mesh is what we think it is, not for the deliverable viewer (that is three.js).
"""
from __future__ import annotations

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from mpl_toolkits.mplot3d.art3d import Poly3DCollection

SURFACE_COLOURS = {
    "LV_ENDOCARDIAL": "#c0392b",
    "LV_EPICARDIAL": "#e8a598",
    "RV_SEPTUM": "#2471a3",
    "RV_FREEWALL": "#5499c7",
    "RV_EPICARDIAL": "#aed6f1",
    "MITRAL_VALVE": "#f1c40f",
    "AORTA_VALVE": "#e67e22",
    "TRICUSPID_VALVE": "#27ae60",
    "PULMONARY_VALVE": "#16a085",
}
DEFAULT_COLOUR = "#bdc3c7"

VIEWS = [(18, -65, "anterior oblique"), (18, 115, "posterior oblique"),
         (8, 180, "septal / 4-chamber"), (72, -90, "basal (from above)")]


def _shade(points, faces, colours, light=np.array([0.4, 0.5, 0.75])):
    """Per-face Lambertian shading, returned as an RGBA array."""
    tri = points[faces]
    n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    norm = np.linalg.norm(n, axis=1, keepdims=True)
    n = n / np.where(norm == 0, 1, norm)
    light = light / np.linalg.norm(light)
    intensity = 0.45 + 0.55 * np.abs(n @ light)
    rgba = np.array([matplotlib.colors.to_rgba(c) for c in colours])
    rgba[:, :3] *= intensity[:, None]
    return np.clip(rgba, 0, 1)


def render_mesh(points, faces, face_labels=None, title="", path="out.png",
                views=VIEWS, face_colours=None):
    """Render a triangulated surface from several viewpoints to a PNG."""
    if face_colours is None:
        if face_labels is None:
            face_colours = [DEFAULT_COLOUR] * len(faces)
        else:
            face_colours = [SURFACE_COLOURS.get(l, DEFAULT_COLOUR)
                            for l in face_labels]

    fig = plt.figure(figsize=(4.1 * len(views), 4.6))
    centre = points.mean(0)
    reach = np.abs(points - centre).max() * 0.62

    for i, (elev, azim, label) in enumerate(views):
        ax = fig.add_subplot(1, len(views), i + 1, projection="3d")
        # Painter's algorithm: sort triangles back-to-front for this camera.
        el, az = np.radians(elev), np.radians(azim)
        cam = np.array([np.cos(el) * np.cos(az), np.cos(el) * np.sin(az), np.sin(el)])
        depth = (points[faces].mean(1) - centre) @ cam
        order = np.argsort(depth)

        coll = Poly3DCollection(points[faces][order], linewidths=0)
        coll.set_facecolor(_shade(points, faces, face_colours)[order])
        ax.add_collection3d(coll)

        ax.view_init(elev=elev, azim=azim)
        for lim, c in zip("xyz", centre):
            getattr(ax, f"set_{lim}lim")(c - reach, c + reach)
        ax.set_box_aspect([1, 1, 1])
        ax.set_axis_off()
        ax.set_title(label, fontsize=9)

    fig.suptitle(title, fontsize=11)
    fig.tight_layout()
    fig.savefig(path, dpi=125, bbox_inches="tight", facecolor="white")
    plt.close(fig)
    return path
