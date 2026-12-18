"""
FastAPI backend for the GPR Underground Utility Detection platform.

Provides endpoints to:
- Check system health, dataset availability, and YOLO training readiness
- List restored gpr_dataset scans, inspect metadata, and serve B-scan PNGs
- Inspect gprMax .h5 simulation traces without modifying original data
- Preprocess B-scans (background removal, gain, energy heatmap) & run honest baseline detection
- Support future Colab-trained YOLO weights placed in models/*.pt
"""

from __future__ import annotations

import time
from typing import Any

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel, Field

from .annotations import get_annotation, list_annotations, save_annotation
from .config import settings
from .dataset_loader import GPRDatasetLoader
from .detection import (
    detect_baseline_from_energy_matrix,
    inspect_yolo_readiness,
    run_detection_on_uploaded_image,
)
from .preprocessing import preprocess_bscan_matrix

app = FastAPI(
    title="GPR Underground Utility Detection API",
    description=(
        "FastAPI backend for Real-Time ML-Based Ground-Penetrating Radar System for "
        "Underground Utility Detection, Mapping and Strike Prevention in Indian Cities."
    ),
    version="0.2.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.cors_origins) or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

loader = GPRDatasetLoader(settings)


@app.exception_handler(FileNotFoundError)
async def file_not_found_handler(_request: Request, exc: FileNotFoundError) -> JSONResponse:
    return JSONResponse(status_code=404, content={"detail": str(exc)})


@app.exception_handler(KeyError)
async def key_error_handler(_request: Request, exc: KeyError) -> JSONResponse:
    return JSONResponse(status_code=404, content={"detail": str(exc).strip("'")})


@app.exception_handler(ValueError)
async def value_error_handler(_request: Request, exc: ValueError) -> JSONResponse:
    return JSONResponse(status_code=400, content={"detail": str(exc)})


@app.get("/health")
def health_check() -> dict[str, Any]:
    """Return API health, restored dataset availability, and YOLO readiness."""
    readiness = inspect_yolo_readiness(settings)
    dataset_ok = settings.metadata_csv_path.exists()
    scan_count = len(loader.list_scans()) if dataset_ok else 0

    return {
        "status": "ok",
        "dataset_available": dataset_ok,
        "dataset_root": str(settings.dataset_root),
        "scan_count": scan_count,
        "model_loaded": readiness["trained_weights_found"],
        "model_path": readiness["active_weight_path"],
        "workflow_mode": readiness["workflow_mode"],
        "yolo_readiness": readiness,
    }


@app.get("/api/v1/dataset/summary")
def get_dataset_summary() -> dict[str, Any]:
    """Return verified inventory of gpr_dataset and YOLO annotation/weight readiness."""
    return loader.get_dataset_summary()


@app.get("/api/v1/scans")
def list_scans() -> dict[str, Any]:
    """List all 10 B-scan entries from gpr_dataset/metadata.csv."""
    scans = loader.list_scans()
    return {
        "count": len(scans),
        "dataset_root": str(settings.dataset_root),
        "scans": scans,
    }


@app.get("/api/v1/scans/{scan_id}")
def get_scan_detail(scan_id: str) -> dict[str, Any]:
    """Retrieve metadata and gprMax simulation configuration for a selected scan."""
    return loader.get_scan(scan_id)


@app.get("/api/v1/scans/{scan_id}/image")
def get_scan_image(scan_id: str) -> FileResponse:
    """Serve the original B-scan PNG image for a selected scan."""
    img_path = loader.get_image_path(scan_id)
    return FileResponse(path=str(img_path), media_type="image/png", filename=img_path.name)


@app.get("/api/v1/simulations/h5/{scan_id}")
def get_h5_inspection(scan_id: str) -> dict[str, Any]:
    """Inspect gprMax HDF5 trace metadata for a scan without modifying original files."""
    return loader.inspect_h5_scan(scan_id)


@app.post("/api/v1/scans/{scan_id}/process")
def process_dataset_scan(scan_id: str) -> dict[str, Any]:
    """
    Load the selected scan's 2D trace matrix (.npy or assembled from 60 .h5 traces),
    generate GPR preprocessing visualizations, and run honest baseline anomaly detection.
    """
    started = time.perf_counter()
    scan = loader.get_scan(scan_id)
    matrix, source_format, source_info = loader.load_bscan_matrix(scan_id)
    prep = preprocess_bscan_matrix(matrix)

    sim_cfg = scan.get("simulation_config") or {}
    eps_r = float(sim_cfg.get("relative_permittivity", 6.0))

    readiness = inspect_yolo_readiness(settings)
    regions = detect_baseline_from_energy_matrix(
        energy=prep["matrices"]["energy"],
        time_step_s=scan["time_step_s"],
        relative_permittivity=eps_r,
        z_threshold=2.0,
        min_area_fraction=0.005,
    )

    elapsed_ms = round((time.perf_counter() - started) * 1000.0, 2)

    return {
        "scan_id": scan_id,
        "scan_metadata": scan,
        "data_source": source_format,
        "data_source_info": source_info,
        "processing_time_ms": elapsed_ms,
        "signal_stats": prep["signal_stats"],
        "visualizations": prep["visualizations"],
        "workflow_mode": readiness["workflow_mode"],
        "yolo_readiness": readiness,
        "detections": regions,
    }


@app.post("/api/v1/predict")
async def predict_uploaded_bscan(
    file: UploadFile = File(...),
    conf_threshold: float = Form(0.45),
    iou_threshold: float = Form(0.45),
    img_size: int = Form(640),
    dielectric_constant: float = Form(6.0),
    time_window_ns: float = Form(3.0),
    scan_length_m: float = Form(0.24),
) -> dict[str, Any]:
    """
    Process an uploaded GPR B-scan image.
    Uses trained YOLO weights if present in models/*.pt; otherwise runs the honest
    OpenCV signal-energy baseline detector with confidence=None.
    """
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Uploaded file must be an image.")

    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Uploaded image file is empty.")

    started = time.perf_counter()
    result = run_detection_on_uploaded_image(
        image_bytes=image_bytes,
        conf_threshold=conf_threshold,
        iou_threshold=iou_threshold,
        img_size=img_size,
        time_window_ns=time_window_ns,
        dielectric_constant=dielectric_constant,
        scan_length_m=scan_length_m,
        cfg=settings,
    )
    result["inference_time_ms"] = round((time.perf_counter() - started) * 1000.0, 2)
    return result


class AnnotationBoxPayload(BaseModel):
    class_id: int = 0
    class_name: str = "underground_pipe"
    xc: float = Field(..., ge=0.0, le=1.0)
    yc: float = Field(..., ge=0.0, le=1.0)
    w: float = Field(..., gt=0.0, le=1.0)
    h: float = Field(..., gt=0.0, le=1.0)


class SaveAnnotationRequest(BaseModel):
    status: str = "verified"
    notes: str = ""
    boxes: list[AnnotationBoxPayload]


@app.get("/api/v1/annotations")
def api_list_annotations() -> dict[str, Any]:
    """List YOLO annotation status and boxes for all scans."""
    items = list_annotations(loader, settings)
    return {
        "class_names": ["underground_pipe"],
        "count": len(items),
        "annotations": items,
    }


@app.get("/api/v1/annotations/{scan_id}")
def api_get_annotation(scan_id: str) -> dict[str, Any]:
    """Retrieve saved YOLO annotations and verification status for a scan."""
    return get_annotation(scan_id, loader, settings)


@app.put("/api/v1/annotations/{scan_id}")
def api_save_annotation(scan_id: str, payload: SaveAnnotationRequest) -> dict[str, Any]:
    """Save verified or draft YOLO annotations for a scan and render preview PNG."""
    boxes_dicts = [b.model_dump() for b in payload.boxes]
    return save_annotation(
        scan_id=scan_id,
        boxes=boxes_dicts,
        status=payload.status,
        notes=payload.notes,
        loader=loader,
        cfg=settings,
    )


@app.get("/api/v1/annotations/{scan_id}/preview")
def api_get_annotation_preview(scan_id: str) -> FileResponse:
    """Serve the rendered visual verification PNG with boxes overlaid on the original scan."""
    loader.get_scan(scan_id)
    preview_path = settings.project_root / "outputs" / "annotation_previews" / f"{scan_id}_preview.png"
    if not preview_path.exists():
        raise FileNotFoundError(f"Preview image not generated yet for '{scan_id}'.")
    return FileResponse(path=str(preview_path), media_type="image/png", filename=preview_path.name)

