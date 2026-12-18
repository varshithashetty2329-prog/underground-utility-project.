"""
Analyze the restored gpr_dataset (PNG plot coordinates, metadata.csv, and NPY/H5 traces)
to understand physical pipe depths vs. visible B-scan reflections prior to annotation.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import cv2
import numpy as np

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from backend.dataset_loader import GPRDatasetLoader


def detect_plot_box_pixels(img_path: Path) -> tuple[int, int, int, int]:
    """Locate the inner matplotlib B-scan plot rectangle inside a rendered PNG."""
    bgr = cv2.imread(str(img_path))
    if bgr is None:
        raise FileNotFoundError(f"Could not read image: {img_path}")
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    h, w = gray.shape[:2]

    row_dark = (gray < 45).mean(axis=1)
    col_dark = (gray < 45).mean(axis=0)
    y_spines = np.where(row_dark > 0.55)[0]
    x_spines = np.where(col_dark > 0.55)[0]

    if len(y_spines) < 2 or len(x_spines) < 2:
        return (0, 0, w - 1, h - 1)

    y_top, y_bot = int(y_spines[0]), int(y_spines[-1])
    x_left = int(x_spines[0])

    # Follow the top horizontal spine from x_left until it breaks (separating plot from colorbar)
    top_row = gray[y_top, :]
    x_right = int(x_spines[-1])
    for x in range(x_left + 10, w):
        if top_row[x] > 120:
            x_right = x - 1
            break

    return x_left, y_top, x_right, y_bot


def analyze_all_scans() -> list[dict]:
    loader = GPRDatasetLoader()
    scans = loader.list_scans()
    results = []

    for scan in scans:
        sid = scan["scan_id"]
        img_path = loader.get_image_path(sid)
        bgr = cv2.imread(str(img_path))
        img_h, img_w = bgr.shape[:2]
        x_left, y_top, x_right, y_bot = detect_plot_box_pixels(img_path)

        mat, src, _ = loader.load_bscan_matrix(sid)
        bg = mat - np.mean(mat, axis=1, keepdims=True)
        env = cv2.GaussianBlur(np.abs(bg), (5, 11), 0)

        # Evaluate center-trace apex & hyperbola span in sample coordinates (0..636)
        center_env = env[:, 24:36].mean(axis=1)
        apex_sample = int(np.argmax(center_env))

        # Mean-trace of raw signal shows where the strong horizontal direct wave sits
        raw_mean_profile = np.abs(np.mean(mat, axis=1))
        direct_wave_peak = int(np.argmax(raw_mean_profile))

        thresh = float(env.mean() + 1.5 * env.std())
        active_rows = np.where(env.max(axis=1) > thresh)[0]
        s_min = int(active_rows[0]) if len(active_rows) else apex_sample
        s_max = int(active_rows[-1]) if len(active_rows) else apex_sample

        # Check visibility / direct-wave overlap / bottom-edge truncation
        direct_overlap = s_min <= direct_wave_peak + 35
        bottom_clipped = s_max >= (scan["samples"] - 10)
        visibility_flag = "VERIFIABLE"
        notes = []
        if direct_overlap:
            visibility_flag = "UNCERTAIN_OVERLAP"
            notes.append("Shallow hyperbola overlaps direct air-ground wave (~samples 180-320)")
        if bottom_clipped:
            notes.append("Lower hyperbola limbs extend to bottom of 3ns window")
        if not notes:
            notes.append("Clear separated hyperbola reflection")

        results.append(
            {
                "scan_id": sid,
                "filename": scan["filename"],
                "image_size": [img_w, img_h],
                "plot_box_px": [x_left, y_top, x_right, y_bot],
                "data_source": src,
                "top_depth_m": scan["top_depth_m"],
                "depth_center_m": scan["depth_center_m"],
                "direct_wave_peak_sample": direct_wave_peak,
                "bg_removed_apex_sample": apex_sample,
                "active_sample_range": [s_min, s_max],
                "visibility_flag": visibility_flag,
                "notes": "; ".join(notes),
            }
        )

    return results


if __name__ == "__main__":
    report = analyze_all_scans()
    print(json.dumps(report, indent=2))
