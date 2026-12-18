"""
Visual annotation verification tool.

Reads YOLO annotations from `dataset/labels_raw/` and verification metadata from
`dataset/annotations_meta.json`, draws boxes over all original `gpr_dataset` B-scan PNGs,
and saves verification previews into `outputs/annotation_previews/`.
"""

from __future__ import annotations

import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from backend.annotations import list_annotations, render_verification_preview
from backend.config import settings
from backend.dataset_loader import GPRDatasetLoader


def main() -> None:
    loader = GPRDatasetLoader(settings)
    items = list_annotations(loader, settings)
    print(f"Rendering visual verification previews for {len(items)} B-scan images...")
    for item in items:
        sid = item["scan_id"]
        img_path = loader.get_image_path(sid)
        out_path = render_verification_preview(
            scan_id=sid,
            image_path=img_path,
            boxes=item["boxes"],
            status=item["status"],
            notes=item["notes"],
            cfg=settings,
        )
        print(
            f"  - {sid}: status={item['status']}, boxes={len(item['boxes'])}, preview={out_path.name}"
        )


if __name__ == "__main__":
    main()
