"""
Honest GPR subsurface anomaly detection workflow.

Checks whether real YOLO annotations and trained `.pt` weights exist.
When no trained YOLO model exists, runs a transparent signal-energy baseline
detector (without fabricating ML confidence scores or accuracy metrics).
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

import cv2
import numpy as np

from .config import Settings, settings
from .preprocessing import preprocess_uploaded_image

SPEED_OF_LIGHT_M_PER_NS = 0.299792458


def inspect_yolo_readiness(cfg: Settings = settings) -> dict[str, Any]:
    """Inspect models/ and dataset/ to verify whether trained YOLO weights and labels exist."""
    pt_files = sorted(cfg.models_dir.glob("*.pt")) if cfg.models_dir.exists() else []
    prepared_labels_dir = cfg.yolo_dataset_dir / "labels"
    label_files = (
        sorted(prepared_labels_dir.rglob("*.txt"))
        if prepared_labels_dir.exists()
        else []
    )
    raw_labels_dir = cfg.yolo_dataset_dir / "labels_raw"
    draft_label_files = (
        sorted(raw_labels_dir.glob("*.txt"))
        if raw_labels_dir.exists()
        else []
    )
    yaml_files = (
        sorted(cfg.yolo_dataset_dir.glob("*.yaml")) + sorted(cfg.yolo_dataset_dir.glob("*.yml"))
        if cfg.yolo_dataset_dir.exists()
        else []
    )

    trained_weights_found = len(pt_files) > 0
    return {
        "trained_weights_found": trained_weights_found,
        "weight_files": [p.name for p in pt_files],
        "active_weight_path": str(pt_files[0]) if pt_files else None,
        "yolo_annotations_found": len(label_files) > 0,
        "annotation_file_count": len(label_files),
        "draft_annotation_count": len(draft_label_files),
        "data_yaml_found": len(yaml_files) > 0,
        "workflow_mode": "yolo_model" if trained_weights_found else "baseline_signal_processing",
        "status_message": (
            f"Trained YOLO weights loaded from {pt_files[0].name}."
            if trained_weights_found
            else "No trained YOLO weights (.pt) or YOLO bounding-box labels (.txt) exist yet. "
            "Running transparent signal-energy baseline detection (no ML confidence fabricated)."
        ),
        "future_training_structure": {
            "images_dir": str(cfg.yolo_dataset_dir / "images" / "train"),
            "labels_dir": str(cfg.yolo_dataset_dir / "labels" / "train"),
            "data_yaml": str(cfg.yolo_dataset_dir / "data.yaml"),
            "expected_weights": str(cfg.models_dir / "best.pt"),
        },
    }


def detect_baseline_from_energy_matrix(
    energy: np.ndarray,
    time_step_s: float | None = None,
    relative_permittivity: float = 6.0,
    z_threshold: float = 2.0,
    min_area_fraction: float = 0.004,
) -> list[dict[str, Any]]:
    """
    Baseline signal-energy anomaly region detector on a 2D (samples, traces) energy matrix.
    Returns regions clearly labeled as baseline signal processing with confidence=None.
    """
    h, w = energy.shape[:2]
    mean_val = float(energy.mean())
    std_val = float(energy.std())
    if std_val < 1e-8:
        return []

    thresh = mean_val + z_threshold * std_val
    mask = (energy > thresh).astype(np.uint8)

    # Merge nearby hyperbolic limbs into coherent anomaly regions
    kernel_h = max(5, int(h * 0.04))
    kernel_w = max(3, int(w * 0.18))
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((kernel_h, kernel_w), np.uint8))

    num_labels, _, stats, _ = cv2.connectedComponentsWithStats(mask)
    min_pixels = max(12, int(h * w * min_area_fraction))

    regions: list[dict[str, Any]] = []
    velocity_m_per_ns = SPEED_OF_LIGHT_M_PER_NS / max(1.0, float(np.sqrt(relative_permittivity)))

    for comp_idx in range(1, num_labels):
        x, y, bw, bh, area = [int(v) for v in stats[comp_idx]]
        if area < min_pixels:
            continue

        patch = energy[y : y + bh, x : x + bw]
        local_peak_flat = int(np.argmax(patch))
        py_local, px_local = divmod(local_peak_flat, bw)
        peak_sample = y + py_local
        peak_trace = x + px_local
        peak_energy = float(patch.max())
        snr_sigma = (peak_energy - mean_val) / std_val

        twtt_ns = (
            round(peak_sample * time_step_s * 1e9, 3) if time_step_s and time_step_s > 0 else None
        )
        # Note: estimated optical path depth from TWTT=0; actual direct-wave t0 offset depends on setup
        regions.append(
            {
                "id": f"baseline-reg-{len(regions) + 1}",
                "category": "rebar_void",
                "label": "High-Energy Reflection Region (Baseline)",
                "source": "baseline_signal_processing",
                "confidence": None,
                "bbox": [
                    round(x / w, 4),
                    round(y / h, 4),
                    round((x + bw) / w, 4),
                    round((y + bh) / h, 4),
                ],
                "bbox_format": "normalized",
                "peak_trace": peak_trace,
                "peak_sample": peak_sample,
                "twtt_ns": twtt_ns,
                "wave_velocity_m_per_ns": round(velocity_m_per_ns, 4),
                "signal_energy_zscore": round(snr_sigma, 2),
                "notes": (
                    f"Detected via background-removed signal energy (> {z_threshold:.1f}σ). "
                    "Not a trained YOLO classification."
                ),
            }
        )

    regions.sort(key=lambda r: r["signal_energy_zscore"], reverse=True)
    return regions[:8]


def run_detection_on_uploaded_image(
    image_bytes: bytes,
    conf_threshold: float = 0.45,
    iou_threshold: float = 0.45,
    img_size: int = 640,
    time_window_ns: float = 3.0,
    dielectric_constant: float = 6.0,
    scan_length_m: float = 0.24,
    cfg: Settings = settings,
) -> dict[str, Any]:
    """
    Run YOLO inference if trained weights exist in models/, otherwise run the honest
    OpenCV signal-energy baseline region detector on the uploaded radargram image.
    """
    readiness = inspect_yolo_readiness(cfg)
    prep = preprocess_uploaded_image(image_bytes)
    img_h, img_w = prep["image_shape"]

    if readiness["trained_weights_found"] and readiness["active_weight_path"]:
        # Real Ultralytics YOLO path when user supplies trained weights in models/*.pt
        from ultralytics import YOLO  # imported lazily to keep startup fast

        np_buf = np.frombuffer(image_bytes, dtype=np.uint8)
        bgr = cv2.imdecode(np_buf, cv2.IMREAD_COLOR)
        model = YOLO(readiness["active_weight_path"])
        results = model.predict(
            source=bgr,
            conf=conf_threshold,
            iou=iou_threshold,
            imgsz=img_size,
            verbose=False,
        )
        predictions: list[dict[str, Any]] = []
        if results:
            res = results[0]
            names = res.names or {}
            for box in res.boxes:
                xyxyn = box.xyxyn[0].tolist()
                cls_id = int(box.cls[0].item())
                conf = float(box.conf[0].item())
                predictions.append(
                    {
                        "id": f"yolo-{len(predictions) + 1}",
                        "class_id": cls_id,
                        "class_name": str(names.get(cls_id, f"class_{cls_id}")),
                        "confidence": round(conf, 4),
                        "bbox": [round(float(v), 4) for v in xyxyn],
                        "bbox_format": "normalized",
                        "source": "fastapi_yolo",
                    }
                )
        return {
            "model_name": Path(readiness["active_weight_path"]).name,
            "workflow_mode": "yolo_model",
            "yolo_readiness": readiness,
            "image_width": img_w,
            "image_height": img_h,
            "visualizations": prep["visualizations"],
            "predictions": predictions,
        }

    # Honest baseline path when no trained YOLO weights exist
    energy = prep["energy"].astype(np.float32)
    # Use a gentle threshold on uploaded images and report energy z-score (confidence=None)
    time_step_s = (time_window_ns * 1e-9) / max(1, img_h)
    regions = detect_baseline_from_energy_matrix(
        energy=energy,
        time_step_s=time_step_s,
        relative_permittivity=dielectric_constant,
        z_threshold=2.0,
        min_area_fraction=0.006,
    )

    # Map baseline regions to the API prediction format cleanly while keeping confidence=None
    predictions = []
    for reg in regions:
        x1, y1, x2, y2 = reg["bbox"]
        apex_x = (x1 + x2) / 2.0
        apex_y = y1 + (y2 - y1) * 0.25
        twtt_ns = round(apex_y * time_window_ns, 3)
        velocity = SPEED_OF_LIGHT_M_PER_NS / max(1.0, float(np.sqrt(dielectric_constant)))
        est_depth_m = round((velocity * twtt_ns) / 2.0, 4)

        predictions.append(
            {
                "id": reg["id"],
                "class_id": None,
                "class_name": "reflection_anomaly_baseline",
                "label": reg["label"],
                "confidence": None,
                "bbox": reg["bbox"],
                "bbox_format": "normalized",
                "estimated_depth_m": est_depth_m,
                "twtt_ns": twtt_ns,
                "lateral_position_m": round(apex_x * scan_length_m, 4),
                "signal_energy_zscore": reg["signal_energy_zscore"],
                "source": "baseline_signal_processing",
                "notes": reg["notes"],
            }
        )

    return {
        "model_name": "Baseline Signal-Energy Detector (No YOLO Weights Loaded)",
        "workflow_mode": "baseline_signal_processing",
        "yolo_readiness": readiness,
        "image_width": img_w,
        "image_height": img_h,
        "visualizations": prep["visualizations"],
        "predictions": predictions,
    }
