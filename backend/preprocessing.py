"""Reusable GPR B-scan signal preprocessing & visualization utilities."""

from __future__ import annotations

import base64
import io
from typing import Any

import cv2
import numpy as np
from PIL import Image


def _array_to_png_data_url(gray_uint8: np.ndarray, colormap: int | None = None) -> str:
    """Encode a 2D uint8 array into a base64 PNG data URI for frontend display."""
    if colormap is not None:
        bgr = cv2.applyColorMap(gray_uint8, colormap)
        rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
        pil_img = Image.fromarray(rgb)
    else:
        pil_img = Image.fromarray(gray_uint8, mode="L")

    # Upscale narrow 60-trace matrices with clean aspect ratio for UI visualization
    h, w = gray_uint8.shape[:2]
    if w < 300:
        pil_img = pil_img.resize((600, 420), resample=Image.Resampling.BILINEAR)

    buf = io.BytesIO()
    pil_img.save(buf, format="PNG")
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/png;base64,{b64}"


def _robust_normalize_uint8(arr: np.ndarray, clip_percentile: float = 99.0) -> np.ndarray:
    """Normalize bipolar radar array symmetrically into [0, 255] uint8."""
    abs_limit = float(np.percentile(np.abs(arr), clip_percentile))
    if abs_limit < 1e-8:
        return np.full(arr.shape, 127, dtype=np.uint8)
    clipped = np.clip(arr / abs_limit, -1.0, 1.0)
    return ((clipped + 1.0) * 127.5).astype(np.uint8)


def preprocess_bscan_matrix(matrix: np.ndarray) -> dict[str, Any]:
    """
    Apply standard GPR B-scan preprocessing steps to a (samples, traces) matrix:
    1. Normalized raw radargram
    2. Mean-trace background removal (suppresses direct air/ground coupling wave)
    3. Time-varying gain enhancement (compensates geometric spreading & attenuation)
    4. Reflection energy map (squared smoothed envelope of background-removed signal)
    """
    raw = matrix.astype(np.float32)

    # 1. Raw normalized visualization
    raw_u8 = _robust_normalize_uint8(raw, clip_percentile=99.5)

    # 2. Mean-trace subtraction (background removal)
    mean_trace = np.mean(raw, axis=1, keepdims=True)
    bg_removed = raw - mean_trace
    bg_u8 = _robust_normalize_uint8(bg_removed, clip_percentile=99.0)

    # 3. Linear time-varying gain on background-removed data
    num_samples = raw.shape[0]
    depth_gain = np.linspace(1.0, 3.2, num_samples, dtype=np.float32)[:, None]
    gained = bg_removed * depth_gain
    gained_u8 = _robust_normalize_uint8(gained, clip_percentile=98.5)

    # 4. Smoothed reflection energy map
    energy = cv2.GaussianBlur(np.abs(bg_removed), (5, 11), 0)
    energy_max = float(energy.max())
    if energy_max > 1e-8:
        energy_u8 = np.clip((energy / energy_max) * 255.0, 0, 255).astype(np.uint8)
    else:
        energy_u8 = np.zeros_like(bg_u8)

    return {
        "matrices": {
            "raw": raw,
            "background_removed": bg_removed,
            "gained": gained,
            "energy": energy,
        },
        "visualizations": {
            "raw_bscan_data_url": _array_to_png_data_url(raw_u8),
            "background_removed_data_url": _array_to_png_data_url(bg_u8),
            "gain_enhanced_data_url": _array_to_png_data_url(gained_u8),
            "energy_heatmap_data_url": _array_to_png_data_url(
                energy_u8, colormap=cv2.COLORMAP_OCEAN
            ),
        },
        "signal_stats": {
            "samples": int(raw.shape[0]),
            "traces": int(raw.shape[1]),
            "raw_min": float(raw.min()),
            "raw_max": float(raw.max()),
            "raw_rms": float(np.sqrt(np.mean(raw**2))),
            "bg_removed_rms": float(np.sqrt(np.mean(bg_removed**2))),
        },
    }


def preprocess_uploaded_image(image_bytes: bytes) -> dict[str, Any]:
    """Preprocess an uploaded RGB/grayscale B-scan PNG/JPG image for baseline analysis."""
    np_buf = np.frombuffer(image_bytes, dtype=np.uint8)
    bgr = cv2.imdecode(np_buf, cv2.IMREAD_COLOR)
    if bgr is None:
        raise ValueError("Unable to decode uploaded image file.")

    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY).astype(np.float32)
    centered = gray - np.mean(gray, axis=1, keepdims=True)
    clahe = cv2.createCLAHE(clipLimit=2.5, tileGridSize=(8, 8))
    enhanced = clahe.apply(gray.astype(np.uint8))
    energy = cv2.GaussianBlur(np.abs(centered), (9, 9), 0)
    energy_norm = cv2.normalize(energy, None, 0, 255, cv2.NORM_MINMAX).astype(np.uint8)

    return {
        "image_shape": [int(bgr.shape[0]), int(bgr.shape[1])],
        "gray": gray,
        "centered": centered,
        "energy": energy_norm,
        "visualizations": {
            "contrast_enhanced_data_url": _array_to_png_data_url(enhanced),
            "energy_heatmap_data_url": _array_to_png_data_url(
                energy_norm, colormap=cv2.COLORMAP_OCEAN
            ),
        },
    }
