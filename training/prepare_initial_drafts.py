"""
Generate initial DRAFT / UNCERTAIN YOLO annotation proposals for human review.

Maps the background-removed GPR reflection envelope (from authoritative .h5 traces)
into the exact inner plot-box pixel coordinates of each original 1200x750 B-scan PNG.
Every box is marked `draft` or `uncertain` until manually verified by the user.
"""

from __future__ import annotations

import sys
from pathlib import Path

import cv2
import numpy as np

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from backend.annotations import save_annotation
from backend.config import settings
from backend.dataset_loader import GPRDatasetLoader
from training.analyze_dataset import detect_plot_box_pixels


def compute_initial_reflection_proposal(scan_id: str, loader: GPRDatasetLoader) -> dict:
    """Compute a physics-guided draft bounding box for the visible pipe reflection."""
    scan = loader.get_scan(scan_id)
    img_path = loader.get_image_path(scan_id)
    bgr = cv2.imread(str(img_path))
    img_h, img_w = bgr.shape[:2]
    x_left, y_top, x_right, y_bot = detect_plot_box_pixels(img_path)

    mat, _, _ = loader.load_bscan_matrix(scan_id)
    num_samples, num_traces = mat.shape

    # Background removal isolates the hyperbolic pipe reflection from the horizontal direct wave
    bg = mat - np.mean(mat, axis=1, keepdims=True)
    env = cv2.GaussianBlur(np.abs(bg), (5, 11), 0)

    # Locate the central reflection apex and hyperbola limb span
    center_env = env[:, 24:36].mean(axis=1)
    apex_sample = int(np.argmax(center_env))

    thresh = float(env.mean() + 1.45 * env.std())
    active_mask = env > thresh

    # Keep rows near the main hyperbola cluster around apex_sample
    active_rows = np.where(active_mask.max(axis=1))[0]
    s_min = int(active_rows[0]) if len(active_rows) else max(0, apex_sample - 55)
    s_max = int(active_rows[-1]) if len(active_rows) else min(num_samples - 1, apex_sample + 75)

    # Clamp s_min cleanly below the direct wave center for metal_pipe_006 while preserving visible apex
    s_min = max(0, s_min - 8)
    s_max = min(num_samples - 1, s_max + 8)

    # Active lateral trace range where energy exceeds threshold
    active_cols = np.where(active_mask[s_min : s_max + 1, :].max(axis=0))[0]
    t_min = int(active_cols[0]) if len(active_cols) else 0
    t_max = int(active_cols[-1]) if len(active_cols) else num_traces - 1

    # Convert trace/sample coordinates into original PNG pixel coordinates inside plot_box
    plot_w = x_right - x_left
    plot_h = y_bot - y_top

    px_x1 = x_left + (t_min / max(1, num_traces - 1)) * plot_w
    px_x2 = x_left + (t_max / max(1, num_traces - 1)) * plot_w
    px_y1 = y_top + (s_min / max(1, num_samples - 1)) * plot_h
    px_y2 = y_top + (s_max / max(1, num_samples - 1)) * plot_h

    # Normalized YOLO coordinates relative to full 1200x750 image
    xc = ((px_x1 + px_x2) / 2.0) / img_w
    yc = ((px_y1 + px_y2) / 2.0) / img_h
    w = (px_x2 - px_x1) / img_w
    h = (px_y2 - px_y1) / img_h

    # Flag metal_pipe_006 as uncertain due to direct-wave overlap; others as draft for review
    raw_mean_peak = int(np.argmax(np.abs(np.mean(mat, axis=1))))
    if s_min <= raw_mean_peak + 35:
        status = "uncertain"
        notes = (
            f"Manual verification required: shallow target (top_depth={scan['top_depth_m']:.2f}m) "
            f"overlaps direct air-ground wave (~sample {raw_mean_peak})."
        )
    elif s_max >= num_samples - 12:
        status = "draft"
        notes = (
            f"Draft proposal (top_depth={scan['top_depth_m']:.2f}m): lower hyperbola limbs reach "
            "bottom of 3ns time window."
        )
    else:
        status = "draft"
        notes = (
            f"Draft proposal (top_depth={scan['top_depth_m']:.2f}m, apex_sample={apex_sample}) "
            "awaiting visual confirmation."
        )

    return {
        "scan_id": scan_id,
        "status": status,
        "notes": notes,
        "boxes": [
            {
                "class_id": 0,
                "class_name": "underground_pipe",
                "xc": round(float(xc), 6),
                "yc": round(float(yc), 6),
                "w": round(float(w), 6),
                "h": round(float(h), 6),
            }
        ],
    }


def main() -> None:
    loader = GPRDatasetLoader(settings)
    for scan in loader.list_scans():
        sid = scan["scan_id"]
        proposal = compute_initial_reflection_proposal(sid, loader)
        saved = save_annotation(
            scan_id=sid,
            boxes=proposal["boxes"],
            status=proposal["status"],
            notes=proposal["notes"],
            loader=loader,
            cfg=settings,
        )
        print(
            f"{sid}: status={saved['status']} box={saved['boxes'][0]['xc']:.3f},"
            f"{saved['boxes'][0]['yc']:.3f},{saved['boxes'][0]['w']:.3f},{saved['boxes'][0]['h']:.3f} "
            f"-> {saved['preview_path']}"
        )


if __name__ == "__main__":
    main()
