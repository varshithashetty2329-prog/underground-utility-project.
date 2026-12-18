# Real-Time ML-Based Ground-Penetrating Radar System for Underground Utility Detection, Mapping and Strike Prevention in Indian Cities

End-to-end GPR subsurface analysis platform featuring a **Python FastAPI** backend integrated with the restored **`gpr_dataset/`** (10 simulated B-scan PNGs, `.npy` trace matrix, gprMax `.in` configs, and 600 `.h5` trace files) and a **React + TypeScript (Vite + Tailwind)** engineering dashboard.

---

## Project Structure

- `backend/` — Modular FastAPI application:
  - `config.py` — Configurable dataset, model, and CORS paths (`GPR_DATASET_ROOT`, `GPR_MODELS_DIR`, etc.)
  - `dataset_loader.py` — Read-only loader for `metadata.csv`, B-scan PNGs, `.npy` matrices, gprMax `.in` configs, and `.h5` trace assemblies
  - `preprocessing.py` — Mean-trace background removal, time-varying gain enhancement, and reflection energy heatmaps
  - `detection.py` — Honest detection workflow (checks `models/*.pt` and `dataset/` for real YOLO weights/labels; runs transparent signal-energy baseline detection without fabricating ML confidence when weights are absent)
  - `main.py` — FastAPI REST endpoints and structured error handlers
- `frontend/` — React + TypeScript + Vite + Tailwind CSS engineering dashboard (`Dashboard`, `GPR Scanner`, `AI Detection`, `Underground Mapping`, `Dataset Manager`, `Reports`, `Settings`)
- `gpr_dataset/` — Restored gprMax dataset (`metadata.csv`, `images/`, `data/`, `simulations/`) — preserved read-only
- `models/` — Place future trained YOLO `.pt` weights here (e.g. `models/best.pt`)
- `dataset/` — Place future YOLO training splits (`images/`, `labels/`, `data.yaml`) here
- `tests/` — Automated FastAPI integration tests (`tests/test_api.py`)
- `app.py` — Existing Streamlit setup-check script (preserved)

---

## Detection Workflow Status (Honest Baseline + Future YOLO)

- **Current Status:** `gpr_dataset` contains 10 gprMax metal-pipe simulations (with `metadata.csv` depth/radius attributes), 1 `.npy` trace matrix, 5 `.in` input files, and 600 `.h5` trace files. **No YOLO bounding-box `.txt` labels or trained `.pt` weights exist yet.**
- **Baseline Mode:** When no `.pt` weights exist in `models/`, the backend runs **background-removed signal-energy anomaly detection** (`workflow_mode: "baseline_signal_processing"`), reporting `confidence: null` and signal energy z-scores (`σ`) rather than fabricated ML confidence or accuracy metrics.
- **Future YOLO Activation:** Adding annotated YOLO labels in `dataset/` and trained weights at `models/best.pt` automatically enables Ultralytics YOLO inference (`workflow_mode: "yolo_model"`).

---

## Quick Start (Windows PowerShell)

### 1. Start the FastAPI Backend (Terminal 1)

```powershell
cd c:\Projects\Underground_Utility_Project
.\venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```

Verify the API docs at `http://127.0.0.1:8000/docs` or health check at `http://127.0.0.1:8000/health`.

### 2. Start the React + Vite Frontend (Terminal 2)

```powershell
cd c:\Projects\Underground_Utility_Project\frontend
npm run dev
```

Open `http://localhost:5173/` in your browser. The dashboard connects automatically to `http://127.0.0.1:8000`.

### 3. Run Backend Tests & Frontend Build Check

```powershell
cd c:\Projects\Underground_Utility_Project
.\venv\Scripts\python.exe -m unittest tests\test_api.py -v

cd c:\Projects\Underground_Utility_Project\frontend
npm run build
```

---

## Environment Configuration (Optional)

- `GPR_DATASET_ROOT` — Override path to `gpr_dataset` (auto-detects `gpr_dataset/gpr_dataset` or `gpr_dataset`)
- `GPR_MODELS_DIR` — Override path to YOLO weights folder (default: `./models`)
- `GPR_YOLO_DATASET_DIR` — Override path to YOLO training dataset folder (default: `./dataset`)
- `GPR_CORS_ORIGINS` — Comma-separated allowed frontend origins
