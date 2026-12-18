"""Read-only data loader for the restored gpr_dataset (CSV, PNG, NPY, gprMax .in, and .h5)."""

from __future__ import annotations

import re
from pathlib import Path
from typing import Any

import h5py
import numpy as np
import pandas as pd

from .config import Settings, settings


def _scan_index_from_filename(filename: str) -> int | None:
    match = re.search(r"(\d+)", filename)
    return int(match.group(1)) if match else None


def _scan_id_from_filename(filename: str) -> str:
    return Path(filename).stem


def parse_gprmax_input(in_path: Path) -> dict[str, Any]:
    """Parse key parameters from a gprMax .in simulation input file without rerunning it."""
    if not in_path.exists():
        return {}

    parsed: dict[str, Any] = {"file": in_path.name}
    for raw_line in in_path.read_text(encoding="utf-8", errors="replace").splitlines():
        line = raw_line.strip()
        if not line.startswith("#") or ":" not in line:
            continue
        key, val = [part.strip() for part in line[1:].split(":", 1)]
        if key == "title":
            parsed["title"] = val
        elif key == "domain":
            parts = val.split()
            if len(parts) >= 2:
                parsed["domain_x_m"] = float(parts[0])
                parsed["domain_y_m"] = float(parts[1])
        elif key == "dx_dy_dz":
            parsed["spatial_step_m"] = [float(p) for p in val.split()[:3]]
        elif key == "time_window":
            parsed["time_window_s"] = float(val.split()[0])
        elif key == "material":
            parts = val.split()
            if parts:
                parsed["relative_permittivity"] = float(parts[0])
                parsed["material_name"] = parts[-1]
        elif key == "waveform":
            parts = val.split()
            if len(parts) >= 3:
                parsed["waveform_type"] = parts[0]
                parsed["center_freq_hz"] = float(parts[2])
        elif key == "cylinder":
            parts = val.split()
            if len(parts) >= 7:
                parsed["cylinder_x_m"] = float(parts[0])
                parsed["cylinder_y_m"] = float(parts[1])
                parsed["cylinder_radius_m"] = float(parts[6])
                parsed["cylinder_material"] = parts[7] if len(parts) > 7 else "pec"
    return parsed


def _group_h5_files_by_scan(simulations_dir: Path) -> dict[int, list[Path]]:
    """Map scan index (1..10) to sorted list of gprMax A-scan .h5 files."""
    grouped: dict[int, list[tuple[int, Path]]] = {i: [] for i in range(1, 11)}
    if not simulations_dir.exists():
        return {}

    for h5_path in simulations_dir.glob("*.h5"):
        match = re.match(r"^pipe_(\d+)\.h5$", h5_path.name)
        if not match:
            continue
        digits = match.group(1)

        # Variations 6..9 start with 6..9; variation 10 starts with 10 and has Title "Metal pipe variation 10";
        # variation 1 starts with 1 and has Title "B-scan from a metal cylinder...".
        scan_idx: int | None = None
        trace_idx: int | None = None

        if digits.startswith("10") and len(digits) in (3, 4):
            # Could be variation 10 (pipe_101..pipe_109, pipe_1010..pipe_1060)
            # OR variation 1 trace 10..60? No: variation 1 trace 10..60 is 110..160.
            # pipe_101..pipe_109 is length 3 (10 + 1..9), pipe_1010..1060 is length 4 (10 + 10..60).
            scan_idx = 10
            trace_idx = int(digits[2:])
        elif digits[0] in {"2", "3", "4", "5", "6", "7", "8", "9"} and len(digits) >= 2:
            scan_idx = int(digits[0])
            trace_idx = int(digits[1:])
        elif digits[0] == "1" and len(digits) >= 2:
            scan_idx = 1
            trace_idx = int(digits[1:])

        if scan_idx in grouped and trace_idx is not None:
            grouped[scan_idx].append((trace_idx, h5_path))

    return {
        idx: [p for _, p in sorted(items, key=lambda pair: pair[0])]
        for idx, items in grouped.items()
        if items
    }


class GPRDatasetLoader:
    """Reusable loader for gpr_dataset metadata, PNG B-scans, NPY matrices, and H5 traces."""

    def __init__(self, cfg: Settings = settings) -> None:
        self.cfg = cfg
        self._h5_index_cache: dict[int, list[Path]] | None = None

    def _get_h5_index(self) -> dict[int, list[Path]]:
        if self._h5_index_cache is None:
            self._h5_index_cache = _group_h5_files_by_scan(self.cfg.simulations_dir)
        return self._h5_index_cache

    def list_scans(self) -> list[dict[str, Any]]:
        """Load all scans listed in metadata.csv along with verified asset presence."""
        csv_path = self.cfg.metadata_csv_path
        if not csv_path.exists():
            raise FileNotFoundError(f"Dataset metadata.csv not found at: {csv_path}")

        df = pd.read_csv(csv_path)
        h5_index = self._get_h5_index()
        records: list[dict[str, Any]] = []

        for _, row in df.iterrows():
            filename = str(row["filename"])
            scan_id = _scan_id_from_filename(filename)
            scan_num = _scan_index_from_filename(filename)

            image_path = self.cfg.images_dir / filename
            npy_path = self.cfg.data_dir / f"{scan_id}.npy"
            in_path = (
                self.cfg.simulations_dir / f"pipe_{scan_num}.in"
                if scan_num is not None
                else Path("")
            )
            h5_files = h5_index.get(scan_num, []) if scan_num is not None else []

            records.append(
                {
                    "scan_id": scan_id,
                    "scan_number": scan_num,
                    "filename": filename,
                    "object_type": str(row["object_type"]),
                    "num_traces": int(row["num_traces"]),
                    "samples": int(row["samples"]),
                    "time_step_s": float(row["time_step"]),
                    "time_window_ns": round(int(row["samples"]) * float(row["time_step"]) * 1e9, 4),
                    "center_y_m": float(row["center_y_m"]),
                    "radius_m": float(row["radius_m"]),
                    "status": str(row["status"]),
                    "depth_center_m": float(row["depth_center_m"]),
                    "top_depth_m": float(row["top_depth_m"]),
                    "assets": {
                        "image_available": image_path.exists(),
                        "npy_available": npy_path.exists(),
                        "h5_trace_count": len(h5_files),
                        "gprmax_in_available": bool(scan_num and in_path.exists()),
                    },
                }
            )
        return records

    def get_scan(self, scan_id: str) -> dict[str, Any]:
        """Return detailed metadata and simulation config for a single scan."""
        scans = self.list_scans()
        target = next((s for s in scans if s["scan_id"] == scan_id), None)
        if target is None:
            raise KeyError(f"Scan '{scan_id}' not found in metadata.csv")

        scan_num = target["scan_number"]
        sim_config = {}
        if scan_num is not None:
            sim_config = parse_gprmax_input(self.cfg.simulations_dir / f"pipe_{scan_num}.in")

        target["simulation_config"] = sim_config
        target["image_path"] = str(self.cfg.images_dir / target["filename"])
        return target

    def get_image_path(self, scan_id: str) -> Path:
        scan = self.get_scan(scan_id)
        path = self.cfg.images_dir / scan["filename"]
        if not path.exists():
            raise FileNotFoundError(f"B-scan PNG not found: {path}")
        return path

    def load_bscan_matrix(self, scan_id: str) -> tuple[np.ndarray, str, dict[str, Any]]:
        """
        Load raw 2D B-scan matrix (samples x num_traces) from the authoritative gprMax
        .h5 trace files (rxs/rx1/Ez) when available, falling back to .npy if needed.
        """
        scan = self.get_scan(scan_id)
        scan_num = scan["scan_number"]
        h5_files = self._get_h5_index().get(scan_num, []) if scan_num is not None else []
        npy_path = self.cfg.data_dir / f"{scan_id}.npy"

        if not h5_files:
            if npy_path.exists():
                arr = np.load(npy_path).astype(np.float32)
                return arr, "npy", {"npy_file": npy_path.name, "shape": list(arr.shape)}
            raise FileNotFoundError(
                f"Neither .h5 trace files nor .npy found for scan '{scan_id}'"
            )

        traces: list[np.ndarray] = []
        rx_positions: list[float] = []
        attrs_summary: dict[str, Any] = {}

        for idx, h5_path in enumerate(h5_files):
            with h5py.File(h5_path, "r") as f:
                ez = np.asarray(f["rxs/rx1/Ez"], dtype=np.float32)
                traces.append(ez)
                rx_pos = f["rxs/rx1"].attrs.get("Position")
                if rx_pos is not None:
                    rx_positions.append(float(rx_pos[0]))
                if idx == 0:
                    attrs_summary = {
                        "title": str(f.attrs.get("Title", "")),
                        "gprmax_version": str(f.attrs.get("gprMax", "")),
                        "dt_s": float(f.attrs.get("dt", 0.0)),
                        "iterations": int(f.attrs.get("Iterations", len(ez))),
                        "field_component": "rxs/rx1/Ez",
                        "trace_count": len(h5_files),
                    }

        matrix = np.stack(traces, axis=1)
        if rx_positions:
            attrs_summary["rx_x_start_m"] = rx_positions[0]
            attrs_summary["rx_x_end_m"] = rx_positions[-1]
        attrs_summary["shape"] = list(matrix.shape)
        return matrix, "h5_traces", attrs_summary

    def inspect_h5_scan(self, scan_id: str) -> dict[str, Any]:
        """Inspect HDF5 metadata and field statistics for a scan without modifying files."""
        scan = self.get_scan(scan_id)
        scan_num = scan["scan_number"]
        h5_files = self._get_h5_index().get(scan_num, []) if scan_num is not None else []
        if not h5_files:
            raise FileNotFoundError(f"No .h5 files found for scan '{scan_id}'")

        first_path = h5_files[0]
        last_path = h5_files[-1]
        with h5py.File(first_path, "r") as f0, h5py.File(last_path, "r") as f_last:
            datasets = list(f0["rxs/rx1"].keys())
            rx_start = f0["rxs/rx1"].attrs.get("Position")
            rx_end = f_last["rxs/rx1"].attrs.get("Position")
            ez0 = np.asarray(f0["rxs/rx1/Ez"], dtype=np.float32)

            return {
                "scan_id": scan_id,
                "trace_count": len(h5_files),
                "first_file": first_path.name,
                "last_file": last_path.name,
                "title": str(f0.attrs.get("Title", "")),
                "gprmax_version": str(f0.attrs.get("gprMax", "")),
                "iterations": int(f0.attrs.get("Iterations", len(ez0))),
                "dt_s": float(f0.attrs.get("dt", 0.0)),
                "dx_dy_dz_m": [float(v) for v in f0.attrs.get("dx_dy_dz", [])],
                "available_field_components": datasets,
                "rx_x_range_m": [
                    float(rx_start[0]) if rx_start is not None else None,
                    float(rx_end[0]) if rx_end is not None else None,
                ],
                "sample_trace_ez_stats": {
                    "min": float(ez0.min()),
                    "max": float(ez0.max()),
                    "std": float(ez0.std()),
                },
            }

    def get_dataset_summary(self) -> dict[str, Any]:
        """Summarize real gpr_dataset contents and YOLO training readiness."""
        scans = self.list_scans()
        png_count = len(list(self.cfg.images_dir.glob("*.png"))) if self.cfg.images_dir.exists() else 0
        npy_count = len(list(self.cfg.data_dir.glob("*.npy"))) if self.cfg.data_dir.exists() else 0
        h5_count = (
            len(list(self.cfg.simulations_dir.glob("*.h5")))
            if self.cfg.simulations_dir.exists()
            else 0
        )
        in_count = (
            len(list(self.cfg.simulations_dir.glob("*.in")))
            if self.cfg.simulations_dir.exists()
            else 0
        )

        yolo_labels = (
            list(self.cfg.yolo_dataset_dir.rglob("*.txt"))
            if self.cfg.yolo_dataset_dir.exists()
            else []
        )
        pt_weights = (
            list(self.cfg.models_dir.glob("*.pt")) if self.cfg.models_dir.exists() else []
        )

        return {
            "dataset_root": str(self.cfg.dataset_root),
            "metadata_csv_present": self.cfg.metadata_csv_path.exists(),
            "scan_count": len(scans),
            "png_count": png_count,
            "npy_count": npy_count,
            "h5_trace_count": h5_count,
            "gprmax_in_count": in_count,
            "yolo_readiness": {
                "annotation_files_found": len(yolo_labels),
                "trained_weights_found": len(pt_weights) > 0,
                "weight_files": [p.name for p in pt_weights],
                "ready_for_yolo_inference": len(pt_weights) > 0,
            },
            "scans": scans,
        }
