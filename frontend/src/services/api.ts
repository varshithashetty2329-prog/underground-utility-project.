import type {
  BackendHealthStatus,
  DatasetScanMetadata,
  DatasetSummaryResponse,
  H5InspectionResponse,
  InferenceResult,
  PlatformSettings,
  PreprocessingVisualizations,
  ScanAnnotationRecord,
  SignalStats,
  UploadedScan,
  UtilityCategory,
  UtilityDetection,
  YoloAnnotationBox,
  YoloReadinessInfo,
} from '../types/gpr';
import { computeDepthMeters, UTILITY_CATEGORIES } from '../utils/physics';

export interface FastApiPredictResponseItem {
  id?: string;
  class_id?: number | null;
  class_name: string;
  label?: string;
  confidence: number | null;
  bbox: [number, number, number, number];
  bbox_format?: 'normalized' | 'xyxy_px';
  estimated_depth_m?: number;
  twtt_ns?: number;
  lateral_position_m?: number;
  signal_energy_zscore?: number;
  source?: 'fastapi_yolo' | 'baseline_signal_processing';
  notes?: string;
}

export interface FastApiPredictResponse {
  model_name?: string;
  workflow_mode?: 'yolo_model' | 'baseline_signal_processing';
  inference_time_ms?: number;
  image_width?: number;
  image_height?: number;
  visualizations?: PreprocessingVisualizations;
  yolo_readiness?: YoloReadinessInfo;
  predictions: FastApiPredictResponseItem[];
}

export interface ProcessDatasetScanResponse {
  scan_id: string;
  scan_metadata: DatasetScanMetadata;
  data_source: string;
  data_source_info: Record<string, unknown>;
  processing_time_ms: number;
  signal_stats: SignalStats;
  visualizations: PreprocessingVisualizations;
  workflow_mode: 'yolo_model' | 'baseline_signal_processing';
  yolo_readiness: YoloReadinessInfo;
  detections: Array<{
    id: string;
    category: UtilityCategory;
    label: string;
    source: 'baseline_signal_processing' | 'fastapi_yolo';
    confidence: number | null;
    bbox: [number, number, number, number];
    peak_trace?: number;
    peak_sample?: number;
    twtt_ns?: number | null;
    signal_energy_zscore?: number;
    notes?: string;
  }>;
}

const CLASS_ALIAS_MAP: Record<string, UtilityCategory> = {
  power: 'power_cable',
  power_cable: 'power_cable',
  electric: 'power_cable',
  cable: 'power_cable',
  water: 'water_pipe',
  water_pipe: 'water_pipe',
  pipe: 'water_pipe',
  metal_pipe: 'water_pipe',
  gas: 'gas_line',
  gas_line: 'gas_line',
  telecom: 'telecom_fiber',
  telecom_fiber: 'telecom_fiber',
  fiber: 'telecom_fiber',
  sewer: 'sewer_drain',
  sewer_drain: 'sewer_drain',
  drain: 'sewer_drain',
  rebar: 'rebar_void',
  rebar_void: 'rebar_void',
  void: 'rebar_void',
  hyperbola: 'rebar_void',
  reflection_anomaly_baseline: 'rebar_void',
};

function mapCategoryName(rawName: string): UtilityCategory {
  const key = rawName.trim().toLowerCase().replace(/[\s-]+/g, '_');
  return CLASS_ALIAS_MAP[key] ?? 'rebar_void';
}

function cleanBaseUrl(backendUrl: string): string {
  return backendUrl.replace(/\/+$/, '');
}

export function getDatasetScanImageUrl(backendUrl: string, scanId: string): string {
  return `${cleanBaseUrl(backendUrl)}/api/v1/scans/${encodeURIComponent(scanId)}/image`;
}

export async function checkFastApiHealth(backendUrl: string): Promise<BackendHealthStatus> {
  const base = cleanBaseUrl(backendUrl);
  const startedAt = performance.now();
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`${base}/health`, {
      method: 'GET',
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    const latencyMs = Math.round(performance.now() - startedAt);
    if (!res.ok) {
      return {
        state: 'offline',
        checkedAt: new Date().toISOString(),
        latencyMs,
        modelLoaded: false,
        modelPath: null,
        message: `Backend responded with HTTP ${res.status}.`,
      };
    }
    const payload = (await res.json().catch(() => ({}))) as {
      status?: string;
      model_loaded?: boolean;
      model_path?: string | null;
      dataset_available?: boolean;
      scan_count?: number;
      workflow_mode?: 'yolo_model' | 'baseline_signal_processing';
      yolo_readiness?: YoloReadinessInfo;
    };
    return {
      state: 'connected',
      checkedAt: new Date().toISOString(),
      latencyMs,
      modelLoaded: Boolean(payload.model_loaded),
      modelPath: payload.model_path ?? null,
      datasetAvailable: payload.dataset_available,
      scanCount: payload.scan_count,
      workflowMode: payload.workflow_mode,
      yoloReadiness: payload.yolo_readiness,
      message: payload.dataset_available
        ? `FastAPI online (${payload.scan_count ?? 0} dataset scans, mode: ${payload.workflow_mode ?? 'baseline'})`
        : 'FastAPI online',
    };
  } catch (err) {
    const reason =
      err instanceof Error && err.name === 'AbortError'
        ? 'Connection timed out after 3.5s.'
        : 'FastAPI server unreachable. Start Python FastAPI backend or verify URL.';
    return {
      state: 'offline',
      checkedAt: new Date().toISOString(),
      latencyMs: null,
      modelLoaded: false,
      modelPath: null,
      message: reason,
    };
  }
}

export async function fetchDatasetScans(backendUrl: string): Promise<DatasetScanMetadata[]> {
  const base = cleanBaseUrl(backendUrl);
  const res = await fetch(`${base}/api/v1/scans`);
  if (!res.ok) {
    throw new Error(`Failed to load scans (HTTP ${res.status})`);
  }
  const data = (await res.json()) as { scans: DatasetScanMetadata[] };
  return data.scans ?? [];
}

export async function fetchScanDetail(
  backendUrl: string,
  scanId: string
): Promise<DatasetScanMetadata> {
  const base = cleanBaseUrl(backendUrl);
  const res = await fetch(`${base}/api/v1/scans/${encodeURIComponent(scanId)}`);
  if (!res.ok) {
    throw new Error(`Failed to load scan details (HTTP ${res.status})`);
  }
  return (await res.json()) as DatasetScanMetadata;
}

export async function fetchDatasetSummary(backendUrl: string): Promise<DatasetSummaryResponse> {
  const base = cleanBaseUrl(backendUrl);
  const res = await fetch(`${base}/api/v1/dataset/summary`);
  if (!res.ok) {
    throw new Error(`Failed to load dataset summary (HTTP ${res.status})`);
  }
  return (await res.json()) as DatasetSummaryResponse;
}

export async function fetchH5Inspection(
  backendUrl: string,
  scanId: string
): Promise<H5InspectionResponse> {
  const base = cleanBaseUrl(backendUrl);
  const res = await fetch(`${base}/api/v1/simulations/h5/${encodeURIComponent(scanId)}`);
  if (!res.ok) {
    throw new Error(`Failed to inspect HDF5 simulation traces (HTTP ${res.status})`);
  }
  return (await res.json()) as H5InspectionResponse;
}

export async function fetchAnnotations(backendUrl: string): Promise<ScanAnnotationRecord[]> {
  const base = cleanBaseUrl(backendUrl);
  const res = await fetch(`${base}/api/v1/annotations`);
  if (!res.ok) {
    throw new Error(`Failed to load annotations (HTTP ${res.status})`);
  }
  const payload = (await res.json()) as { annotations: ScanAnnotationRecord[] };
  return payload.annotations ?? [];
}

export async function saveScanAnnotation(
  backendUrl: string,
  scanId: string,
  status: 'unlabeled' | 'draft' | 'verified' | 'uncertain',
  notes: string,
  boxes: YoloAnnotationBox[]
): Promise<ScanAnnotationRecord> {
  const base = cleanBaseUrl(backendUrl);
  const res = await fetch(`${base}/api/v1/annotations/${encodeURIComponent(scanId)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, notes, boxes }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Failed to save annotation (HTTP ${res.status})${errText ? `: ${errText}` : ''}`);
  }
  return (await res.json()) as ScanAnnotationRecord;
}

export function getAnnotationPreviewUrl(backendUrl: string, scanId: string, cacheKey?: number): string {
  const base = cleanBaseUrl(backendUrl);
  const suffix = cacheKey ? `?t=${cacheKey}` : '';
  return `${base}/api/v1/annotations/${encodeURIComponent(scanId)}/preview${suffix}`;
}

export async function processDatasetScan(
  backendUrl: string,
  scanId: string,
  scanMeta: DatasetScanMetadata
): Promise<InferenceResult> {
  const base = cleanBaseUrl(backendUrl);
  try {
    const res = await fetch(`${base}/api/v1/scans/${encodeURIComponent(scanId)}/process`, {
      method: 'POST',
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      return {
        scanId,
        status: 'error',
        source: 'baseline_signal_processing',
        modelName: 'Baseline Signal-Energy Detector',
        inferenceTimeMs: null,
        timestamp: new Date().toISOString(),
        detections: [],
        errorMessage: `Scan processing failed (HTTP ${res.status})${text ? `: ${text}` : ''}`,
      };
    }

    const payload = (await res.json()) as ProcessDatasetScanResponse;
    const simCfg = (scanMeta.simulation_config ?? {}) as Record<string, unknown>;
    const epsR = Number(simCfg.relative_permittivity ?? 6.0);
    const domainX = Number(simCfg.domain_x_m ?? 0.24);

    const detections: UtilityDetection[] = (payload.detections ?? []).map((det) => {
      const [x1, y1, x2, y2] = det.bbox;
      const apexY = y1 + (y2 - y1) * 0.2;
      const apexX = (x1 + x2) / 2;
      const twttNs = det.twtt_ns ?? Number((apexY * scanMeta.time_window_ns).toFixed(3));
      const depthM = Number(computeDepthMeters(twttNs, epsR).toFixed(3));
      return {
        id: det.id,
        category: det.category,
        label: det.label,
        confidence: det.confidence,
        bbox: { x1, y1, x2, y2 },
        estimatedDepthM: depthM,
        twoWayTravelTimeNs: twttNs,
        lateralPositionM: Number((apexX * domainX).toFixed(3)),
        source: det.source,
        signalEnergyZscore: det.signal_energy_zscore,
        notes: det.notes,
      };
    });

    return {
      scanId,
      status: 'completed',
      source:
        payload.workflow_mode === 'yolo_model'
          ? 'fastapi_yolo'
          : 'baseline_signal_processing',
      modelName:
        payload.workflow_mode === 'yolo_model'
          ? payload.yolo_readiness.active_weight_path ?? 'YOLO Model'
          : 'Baseline Signal-Energy Detector (No YOLO Weights Loaded)',
      inferenceTimeMs: payload.processing_time_ms,
      timestamp: new Date().toISOString(),
      detections,
      visualizations: payload.visualizations,
      signalStats: payload.signal_stats,
      dataSource: payload.data_source,
      yoloReadiness: payload.yolo_readiness,
      rawResponse: payload,
    };
  } catch (err) {
    return {
      scanId,
      status: 'error',
      source: 'baseline_signal_processing',
      modelName: 'Baseline Signal-Energy Detector',
      inferenceTimeMs: null,
      timestamp: new Date().toISOString(),
      detections: [],
      errorMessage:
        err instanceof Error ? err.message : 'Unable to reach FastAPI processing endpoint.',
    };
  }
}

export async function runYoloInference(
  scan: UploadedScan,
  settings: PlatformSettings
): Promise<InferenceResult> {
  const base = cleanBaseUrl(settings.backendUrl);

  let fileToSend: File | Blob | undefined = scan.fileObject;
  if (!fileToSend && scan.imageUrl) {
    const blobRes = await fetch(scan.imageUrl);
    fileToSend = await blobRes.blob();
  }

  if (!fileToSend) {
    return {
      scanId: scan.id,
      status: 'error',
      source: 'fastapi_yolo',
      modelName: settings.modelWeightsPath,
      inferenceTimeMs: null,
      timestamp: new Date().toISOString(),
      detections: [],
      errorMessage: 'No image payload available for upload.',
    };
  }

  const formData = new FormData();
  formData.append('file', fileToSend, scan.name);
  formData.append('conf_threshold', String(settings.confidenceThreshold));
  formData.append('iou_threshold', String(settings.iouThreshold));
  formData.append('img_size', String(settings.inputSize));
  formData.append('dielectric_constant', String(scan.dielectricConstant));
  formData.append('time_window_ns', String(scan.timeWindowNs));
  formData.append('scan_length_m', String(scan.scanLengthM));

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 15000);

    const response = await fetch(`${base}/api/v1/predict`, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    window.clearTimeout(timer);

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      return {
        scanId: scan.id,
        status: 'error',
        source: 'fastapi_yolo',
        modelName: settings.modelWeightsPath,
        inferenceTimeMs: null,
        timestamp: new Date().toISOString(),
        detections: [],
        errorMessage: `FastAPI returned HTTP ${response.status}${text ? `: ${text}` : ''}`,
      };
    }

    const data = (await response.json()) as FastApiPredictResponse;
    const imgW = data.image_width || scan.width || 1;
    const imgH = data.image_height || scan.height || 1;
    const isBaseline = data.workflow_mode === 'baseline_signal_processing';

    const detections: UtilityDetection[] = (data.predictions ?? []).map((item, idx) => {
      const [rx1, ry1, rx2, ry2] = item.bbox;
      const isPixel =
        item.bbox_format === 'xyxy_px' || rx1 > 1 || ry1 > 1 || rx2 > 1 || ry2 > 1;
      const x1 = Math.max(0, Math.min(1, isPixel ? rx1 / imgW : rx1));
      const y1 = Math.max(0, Math.min(1, isPixel ? ry1 / imgH : ry1));
      const x2 = Math.max(0, Math.min(1, isPixel ? rx2 / imgW : rx2));
      const y2 = Math.max(0, Math.min(1, isPixel ? ry2 / imgH : ry2));

      const apexYNorm = y1 + (y2 - y1) * 0.18;
      const apexXNorm = (x1 + x2) / 2;
      const twttNs = item.twtt_ns ?? Number((apexYNorm * scan.timeWindowNs).toFixed(2));
      const depthM =
        item.estimated_depth_m ??
        Number(computeDepthMeters(twttNs, scan.dielectricConstant).toFixed(3));
      const lateralM =
        item.lateral_position_m ?? Number((apexXNorm * scan.scanLengthM).toFixed(3));

      const category = mapCategoryName(item.class_name);

      return {
        id: item.id ?? `det-${idx + 1}`,
        category,
        label: item.label || item.class_name || UTILITY_CATEGORIES[category].name,
        confidence: item.confidence,
        bbox: { x1, y1, x2, y2 },
        estimatedDepthM: depthM,
        twoWayTravelTimeNs: twttNs,
        lateralPositionM: lateralM,
        source:
          item.source ?? (isBaseline ? 'baseline_signal_processing' : 'fastapi_yolo'),
        signalEnergyZscore: item.signal_energy_zscore,
        notes: item.notes,
      };
    });

    return {
      scanId: scan.id,
      status: 'completed',
      source: isBaseline ? 'baseline_signal_processing' : 'fastapi_yolo',
      modelName: data.model_name ?? settings.modelWeightsPath,
      inferenceTimeMs: data.inference_time_ms ?? null,
      timestamp: new Date().toISOString(),
      detections,
      visualizations: data.visualizations,
      yoloReadiness: data.yolo_readiness,
      rawResponse: data,
    };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      scanId: scan.id,
      status: 'awaiting_backend',
      source: 'fastapi_yolo',
      modelName: settings.modelWeightsPath,
      inferenceTimeMs: null,
      timestamp: new Date().toISOString(),
      detections: [],
      errorMessage: isAbort
        ? 'Inference request timed out. Ensure FastAPI backend is responding.'
        : 'FastAPI backend is not running or unreachable at ' + base,
    };
  }
}
