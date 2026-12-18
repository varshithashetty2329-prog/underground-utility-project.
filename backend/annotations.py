"""
YOLO bounding-box annotation storage, validation, and preview rendering utilities.

Annotations are stored in standard YOLO format (`<class_id> <xc> <yc> <w> <h>`)
inside `dataset/labels_raw/` alongside verification metadata in
`dataset/annotations_meta.json`, keeping the original `gpr_dataset/` untouched.
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import cv2

from .config import Settings, settings
from .dataset_loader import GPRDatasetLoader

CLASS_NAMES = ["underground_pipe"]


def _raw_labels_dir(cfg: Settings = settings) -> Path:
    return cfg.yolo_dataset_dir / "labels_raw"


def _meta_json_path(cfg: Settings = settings) -> Path:
    return cfg.yolo_dataset_dir / "annotations_meta.json"


def _previews_dir(cfg: Settings = settings) -> Path:
    return cfg.project_root / "outputs" / "annotation_previews"


def _load_meta_store(cfg: Settings = settings) -> dict[str, Any]:
    path = _meta_json_path(cfg)
    if not path.exists():
        return {}
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return {}


def _save_meta_store(store: dict[str, Any], cfg: Settings = settings) -> None:
    path = _meta_json_path(cfg)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(store, indent=2), encoding="utf-8")


def parse_yolo_txt(txt_path: Path) -> list[dict[str, Any]]:
    """Read standard YOLO .txt label file into validated box dicts."""
    if not txt_path.exists():
        return []
    boxes: list[dict[str, Any]] = []
    for line in txt_path.read_text(encoding="utf-8").splitlines():
        parts = line.strip().split()
        if len(parts) != 5:
            continue
        cls_id = int(float(parts[0]))
        xc, yc, w, h = [float(v) for v in parts[1:]]
        boxes.append(
            {
                "class_id": cls_id,
                "class_name": CLASS_NAMES[cls_id]
                if 0 <= cls_id < len(CLASS_NAMES)
                else f"class_{cls_id}",
                "xc": round(xc, 6),
                "yc": round(yc, 6),
                "w": round(w, 6),
                "h": round(h, 6),
            }
        )
    return boxes


def write_yolo_txt(txt_path: Path, boxes: list[dict[str, Any]]) -> None:
    """Validate normalized YOLO coordinates and write standard .txt label file."""
    txt_path.parent.mkdir(parents=True, exist_ok=True)
    lines: list[str] = []
    for box in boxes:
        cls_id = int(box.get("class_id", 0))
        xc = float(box["xc"])
        yc = float(box["yc"])
        w = float(box["w"])
        h = float(box["h"])
        if not (0.0 <= xc <= 1.0 and 0.0 <= yc <= 1.0 and 0.0 < w <= 1.0 and 0.0 < h <= 1.0):
            raise ValueError(
                f"Invalid normalized YOLO box coordinates: xc={xc}, yc={yc}, w={w}, h={h}"
            )
        lines.append(f"{cls_id} {xc:.6f} {yc:.6f} {w:.6f} {h:.6f}")
    txt_path.write_text("\n".join(lines) + ("\n" if lines else ""), encoding="utf-8")


def render_verification_preview(
    scan_id: str,
    image_path: Path,
    boxes: list[dict[str, Any]],
    status: str,
    notes: str = "",
    cfg: Settings = settings,
) -> Path:
    """Draw YOLO bounding boxes + verification status directly over the original B-scan PNG."""
    bgr = cv2.imread(str(image_path))
    if bgr is None:
        raise FileNotFoundError(f"Cannot read B-scan image: {image_path}")

    img_h, img_w = bgr.shape[:2]

    color_map = {
        "verified": (80, 220, 100),   # green
        "uncertain": (0, 190, 255),   # amber/orange
        "draft": (235, 200, 30),      # cyan-yellow
        "unlabeled": (160, 160, 160),
    }
    box_color = color_map.get(status, (235, 200, 30))

    for idx, box in enumerate(boxes):
        xc = float(box["xc"]) * img_w
        yc = float(box["yc"]) * img_h
        bw = float(box["w"]) * img_w
        bh = float(box["h"]) * img_h

        x1 = max(0, int(round(xc - bw / 2)))
        y1 = max(0, int(round(yc - bh / 2)))
        x2 = min(img_w - 1, int(round(xc + bw / 2)))
        y2 = min(img_h - 1, int(round(yc + bh / 2)))

        cv2.rectangle(bgr, (x1, y1), (x2, y2), box_color, 3)

        cls_name = box.get("class_name", "underground_pipe")
        label = f"#{idx + 1} {cls_name} [{status.upper()}]"
        (tw, th), _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.58, 2)
        tag_y1 = max(0, y1 - th - 10)
        cv2.rectangle(bgr, (x1, tag_y1), (x1 + tw + 12, tag_y1 + th + 10), box_color, -1)
        cv2.putText(
            bgr,
            label,
            (x1 + 6, tag_y1 + th + 4),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.58,
            (10, 15, 25),
            2,
            cv2.LINE_AA,
        )

    footer = f"{scan_id} | status={status.upper()} | boxes={len(boxes)}"
    if notes:
        footer += f" | {notes[:75]}"
    cv2.rectangle(bgr, (0, img_h - 26), (img_w, img_h), (12, 20, 36), -1)
    cv2.putText(
        bgr,
        footer,
        (12, img_h - 8),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.5,
        (220, 240, 255),
        1,
        cv2.LINE_AA,
    )

    out_dir = _previews_dir(cfg)
    out_dir.mkdir(parents=True, exist_ok=True)
    out_path = out_dir / f"{scan_id}_preview.png"
    cv2.imwrite(str(out_path), bgr)
    return out_path


def list_annotations(loader: GPRDatasetLoader, cfg: Settings = settings) -> list[dict[str, Any]]:
    """List annotation state and boxes for all 10 scans."""
    scans = loader.list_scans()
    meta_store = _load_meta_store(cfg)
    labels_dir = _raw_labels_dir(cfg)
    results: list[dict[str, Any]] = []

    for scan in scans:
        sid = scan["scan_id"]
        txt_path = labels_dir / f"{sid}.txt"
        boxes = parse_yolo_txt(txt_path)
        meta = meta_store.get(sid, {})
        status = meta.get("status") or ("draft" if boxes else "unlabeled")
        results.append(
            {
                "scan_id": sid,
                "filename": scan["filename"],
                "top_depth_m": scan["top_depth_m"],
                "depth_center_m": scan["depth_center_m"],
                "status": status,
                "notes": meta.get("notes", ""),
                "updated_at": meta.get("updated_at"),
                "boxes": boxes,
                "yolo_txt": txt_path.read_text(encoding="utf-8") if txt_path.exists() else "",
            }
        )
    return results


def get_annotation(
    scan_id: str, loader: GPRDatasetLoader, cfg: Settings = settings
) -> dict[str, Any]:
    loader.get_scan(scan_id)  # validates scan_id
    all_items = list_annotations(loader, cfg)
    return next(item for item in all_items if item["scan_id"] == scan_id)


def save_annotation(
    scan_id: str,
    boxes: list[dict[str, Any]],
    status: str,
    notes: str,
    loader: GPRDatasetLoader,
    cfg: Settings = settings,
) -> dict[str, Any]:
    """Save YOLO annotation boxes + verification status and render preview PNG."""
    allowed_statuses = {"unlabeled", "draft", "verified", "uncertain"}
    if status not in allowed_statuses:
        raise ValueError(f"Invalid status '{status}'. Must be one of {sorted(allowed_statuses)}.")

    img_path = loader.get_image_path(scan_id)
    txt_path = _raw_labels_dir(cfg) / f"{scan_id}.txt"
    write_yolo_txt(txt_path, boxes)

    meta_store = _load_meta_store(cfg)
    meta_store[scan_id] = {
        "status": status,
        "notes": notes,
        "box_count": len(boxes),
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    _save_meta_store(meta_store, cfg)

    preview_path = render_verification_preview(
        scan_id=scan_id,
        image_path=img_path,
        boxes=boxes,
        status=status,
        notes=notes,
        cfg=cfg,
    )
    record = get_annotation(scan_id, loader, cfg)
    record["preview_path"] = str(preview_path)
    return record
