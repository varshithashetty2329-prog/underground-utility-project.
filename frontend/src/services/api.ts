import type {
  BackendHealthStatus,
  InferenceResult,
  PlatformSettings,
  UploadedScan,
  UtilityCategory,
  UtilityDetection,
} from '../types/gpr';
import { computeDepthMeters, UTILITY_CATEGORIES } from '../utils/physics';

export interface FastApiPredictResponseItem {
  id?: string;
  class_id?: number;
  class_name: string;
  confidence: number;
  /** Normalized [x1, y1, x2, y2] (0..1) or pixel coordinates */
  bbox: [number, number, number, number];
  bbox_format?: 'normalized' | 'xyxy_px';
  estimated_depth_m?: number;
  twtt_ns?: number;
  lateral_position_m?: number;
  notes?: string;
}

export interface FastApiPredictResponse {
  model_name?: string;
  inference_time_ms?: number;
  image_width?: number;
  image_height?: number;
  predictions: FastApiPredictResponseItem[];
}

const CLASS_ALIAS_MAP: Record<string, UtilityCategory> = {
  power: 'power_cable',
  power_cable: 'power_cable',
  electric: 'power_cable',
  cable: 'power_cable',
  water: 'water_pipe',
  water_pipe: 'water_pipe',
  pipe: 'water_pipe',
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
};

function mapCategoryName(rawName: string): UtilityCategory {
  const key = rawName.trim().toLowerCase().replace(/[\s-]+/g, '_');
  return CLASS_ALIAS_MAP[key] ?? 'rebar_void';
}

export async function checkFastApiHealth(backendUrl: string): Promise<BackendHealthStatus> {
  const base = backendUrl.replace(/\/+$/, '');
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
      model_path?: string;
    };
    return {
      state: 'connected',
      checkedAt: new Date().toISOString(),
      latencyMs,
      modelLoaded: Boolean(payload.model_loaded ?? true),
      modelPath: payload.model_path ?? null,
      message: payload.status ? `FastAPI online (${payload.status})` : 'FastAPI online',
    };
  } catch (err) {
    const reason =
      err instanceof Error && err.name === 'AbortError'
        ? 'Connection timed out after 3.5s.'
        : 'FastAPI server unreachable. Start your Python backend or verify URL & CORS.';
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

export async function runYoloInference(
  scan: UploadedScan,
  settings: PlatformSettings
): Promise<InferenceResult> {
  const base = settings.backendUrl.replace(/\/+$/, '');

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
        Number(computeDepthMeters(twttNs, scan.dielectricConstant).toFixed(2));
      const lateralM =
        item.lateral_position_m ?? Number((apexXNorm * scan.scanLengthM).toFixed(2));

      const category = mapCategoryName(item.class_name);

      return {
        id: item.id ?? `yolo-det-${idx + 1}`,
        category,
        label: item.class_name || UTILITY_CATEGORIES[category].name,
        confidence: item.confidence,
        bbox: { x1, y1, x2, y2 },
        estimatedDepthM: depthM,
        twoWayTravelTimeNs: twttNs,
        lateralPositionM: lateralM,
        source: 'fastapi_yolo',
        notes: item.notes,
      };
    });

    return {
      scanId: scan.id,
      status: 'completed',
      source: 'fastapi_yolo',
      modelName: data.model_name ?? settings.modelWeightsPath,
      inferenceTimeMs: data.inference_time_ms ?? null,
      timestamp: new Date().toISOString(),
      detections,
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
