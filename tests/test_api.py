"""Automated integration tests for the GPR FastAPI backend and dataset loader."""

from __future__ import annotations

import unittest
from pathlib import Path

from fastapi.testclient import TestClient

from backend.config import settings
from backend.main import app


class TestGprBackendApi(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.client = TestClient(app)

    def test_health_endpoint(self) -> None:
        resp = self.client.get("/health")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["status"], "ok")
        self.assertTrue(data["dataset_available"])
        self.assertEqual(data["scan_count"], 10)
        self.assertFalse(data["model_loaded"])
        self.assertEqual(data["workflow_mode"], "baseline_signal_processing")

    def test_dataset_summary_endpoint(self) -> None:
        resp = self.client.get("/api/v1/dataset/summary")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["scan_count"], 10)
        self.assertEqual(data["png_count"], 10)
        self.assertEqual(data["npy_count"], 1)
        self.assertEqual(data["h5_trace_count"], 600)
        self.assertEqual(data["gprmax_in_count"], 5)
        self.assertFalse(data["yolo_readiness"]["trained_weights_found"])

    def test_list_and_detail_scans(self) -> None:
        resp = self.client.get("/api/v1/scans")
        self.assertEqual(resp.status_code, 200)
        scans = resp.json()["scans"]
        self.assertEqual(len(scans), 10)
        self.assertEqual(scans[0]["scan_id"], "metal_pipe_001")

        detail = self.client.get("/api/v1/scans/metal_pipe_001")
        self.assertEqual(detail.status_code, 200)
        d_json = detail.json()
        self.assertEqual(d_json["num_traces"], 60)
        self.assertEqual(d_json["samples"], 637)
        self.assertIn("relative_permittivity", d_json["simulation_config"])

    def test_scan_image_and_h5_inspection(self) -> None:
        img_resp = self.client.get("/api/v1/scans/metal_pipe_006/image")
        self.assertEqual(img_resp.status_code, 200)
        self.assertEqual(img_resp.headers["content-type"], "image/png")

        h5_resp = self.client.get("/api/v1/simulations/h5/metal_pipe_006")
        self.assertEqual(h5_resp.status_code, 200)
        h5_json = h5_resp.json()
        self.assertEqual(h5_json["trace_count"], 60)
        self.assertEqual(h5_json["iterations"], 637)
        self.assertIn("Ez", h5_json["available_field_components"])

    def test_process_npy_and_h5_scans(self) -> None:
        for scan_id, expected_source in [
            ("metal_pipe_001", "h5_traces"),
            ("metal_pipe_008", "h5_traces"),
        ]:
            resp = self.client.post(f"/api/v1/scans/{scan_id}/process")
            self.assertEqual(resp.status_code, 200)
            payload = resp.json()
            self.assertEqual(payload["data_source"], expected_source)
            self.assertEqual(payload["signal_stats"]["samples"], 637)
            self.assertEqual(payload["signal_stats"]["traces"], 60)
            self.assertIn("background_removed_data_url", payload["visualizations"])
            self.assertIn("energy_heatmap_data_url", payload["visualizations"])
            for det in payload["detections"]:
                self.assertIsNone(det["confidence"])
                self.assertEqual(det["source"], "baseline_signal_processing")

    def test_predict_uploaded_image_baseline(self) -> None:
        sample_png = Path(settings.images_dir) / "metal_pipe_001.png"
        with sample_png.open("rb") as fh:
            resp = self.client.post(
                "/api/v1/predict",
                files={"file": ("metal_pipe_001.png", fh, "image/png")},
                data={"dielectric_constant": "6.0", "time_window_ns": "3.0"},
            )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["workflow_mode"], "baseline_signal_processing")
        for pred in data["predictions"]:
            self.assertIsNone(pred["confidence"])

    def test_annotations_listing_and_preview(self) -> None:
        resp = self.client.get("/api/v1/annotations")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["count"], 10)
        self.assertEqual(data["class_names"], ["underground_pipe"])

        prev_resp = self.client.get("/api/v1/annotations/metal_pipe_002/preview")
        self.assertEqual(prev_resp.status_code, 200)
        self.assertEqual(prev_resp.headers["content-type"], "image/png")

    def test_missing_scan_returns_404(self) -> None:
        resp = self.client.get("/api/v1/scans/nonexistent_scan")
        self.assertEqual(resp.status_code, 404)


if __name__ == "__main__":
    unittest.main()
