"""Visual inspection of the atlas mean point cloud (verification item Atlas.md 9.5).

Renders the ED and ES mean point clouds from several angles, coloured by vertex
index, so that any block structure in the ordering shows up as contiguous colour
regions. No connectivity is assumed here -- this is a point cloud, deliberately.
"""
import h5py
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

ATLAS_DIR = "/Users/nil/lhai/viz-hvc/heart-imaging/3d-heart/atlas"
OUT_DIR = "/Users/nil/lhai/viz-hvc/heart-imaging/3d-heart/out"


def load_mean(name):
    """Return (ED, ES) mean point clouds, each (N,3), in the atlas's own units."""
    with h5py.File(f"{ATLAS_DIR}/{name}", "r") as f:
        mu = f["MU"][:].ravel()
    half = mu.size // 2
    return mu[:half].reshape(-1, 3), mu[half:].reshape(-1, 3)


def render(points, title, path, colour_by_index=True):
    views = [(20, -60), (20, 30), (90, -90), (0, 0)]
    labels = ["oblique A", "oblique B", "from apex", "front"]
    fig = plt.figure(figsize=(16, 4.2))
    c = np.arange(len(points)) if colour_by_index else None
    for i, ((elev, azim), lab) in enumerate(zip(views, labels)):
        ax = fig.add_subplot(1, 4, i + 1, projection="3d")
        ax.scatter(points[:, 0], points[:, 1], points[:, 2],
                   c=c, cmap="turbo", s=1.4, linewidths=0)
        ax.view_init(elev=elev, azim=azim)
        ax.set_title(lab, fontsize=9)
        ax.set_box_aspect([np.ptp(points[:, k]) for k in range(3)])
        ax.set_axis_off()
    fig.suptitle(title, fontsize=11)
    fig.tight_layout()
    fig.savefig(path, dpi=130, bbox_inches="tight")
    plt.close(fig)
    print(f"wrote {path}")


if __name__ == "__main__":
    for name, tag in [("UKBRVLV.h5", "healthy630"), ("UKBRVLV_All.h5", "all4329")]:
        ed, es = load_mean(name)
        render(ed, f"{name} mean ED ({len(ed)} pts, coloured by vertex index)",
               f"{OUT_DIR}/cloud_{tag}_ED.png")
        render(es, f"{name} mean ES ({len(es)} pts, coloured by vertex index)",
               f"{OUT_DIR}/cloud_{tag}_ES.png")
