"""Configurable paths and runtime settings for the GPR FastAPI backend."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent


def _resolve_dataset_root() -> Path:
    """Resolve the restored gpr_dataset root, supporting nested or flat layouts."""
    env_path = os.getenv("GPR_DATASET_ROOT")
    if env_path:
        return Path(env_path).expanduser().resolve()

    nested = PROJECT_ROOT / "gpr_dataset" / "gpr_dataset"
    if (nested / "metadata.csv").exists():
        return nested

    flat = PROJECT_ROOT / "gpr_dataset"
    return flat


@dataclass(frozen=True)
class Settings:
    project_root: Path = PROJECT_ROOT
    dataset_root: Path = _resolve_dataset_root()
    models_dir: Path = Path(os.getenv("GPR_MODELS_DIR", str(PROJECT_ROOT / "models"))).resolve()
    yolo_dataset_dir: Path = Path(
        os.getenv("GPR_YOLO_DATASET_DIR", str(PROJECT_ROOT / "dataset"))
    ).resolve()
    uploads_dir: Path = Path(
        os.getenv("GPR_UPLOADS_DIR", str(PROJECT_ROOT / "uploads"))
    ).resolve()
    cors_origins: tuple[str, ...] = tuple(
        origin.strip()
        for origin in os.getenv(
            "GPR_CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174,http://localhost:4173,http://127.0.0.1:4173",
        ).split(",")
        if origin.strip()
    )

    @property
    def metadata_csv_path(self) -> Path:
        return self.dataset_root / "metadata.csv"

    @property
    def images_dir(self) -> Path:
        return self.dataset_root / "images"

    @property
    def data_dir(self) -> Path:
        return self.dataset_root / "data"

    @property
    def simulations_dir(self) -> Path:
        return self.dataset_root / "simulations"


settings = Settings()
