export type NavTab =
  | 'dashboard'
  | 'scanner'
  | 'ai-detection'
  | 'mapping'
  | 'dataset'
  | 'reports'
  | 'settings';

export type UtilityCategory =
  | 'power_cable'
  | 'water_pipe'
  | 'gas_line'
  | 'telecom_fiber'
  | 'sewer_drain'
  | 'rebar_void';

export type PredictionSource = 'sample' | 'fastapi_yolo';

export interface NormalizedBBox {
  x1: number; // 0..1 from left
  y1: number; // 0..1 from top
  x2: number; // 0..1 from left
  y2: number; // 0..1 from top
}

export interface UtilityDetection {
  id: string;
  category: UtilityCategory;
  label: string;
  /** Real confidence from YOLO (0..1), or null when showing unverified sample placeholder */
  confidence: number | null;
  bbox: NormalizedBBox;
  estimatedDepthM: number;
  twoWayTravelTimeNs: number;
  lateralPositionM: number;
  source: PredictionSource;
  notes?: string;
}

export interface UploadedScan {
  id: string;
  name: string;
  imageUrl: string;
  width: number;
  height: number;
  uploadedAt: string;
  fileSizeBytes: number;
  dielectricConstant: number;
  timeWindowNs: number;
  scanLengthM: number;
  isSampleAsset: boolean;
  fileObject?: File;
}

export interface InferenceResult {
  scanId: string;
  status: 'awaiting_backend' | 'completed' | 'sample_preview' | 'error';
  source: PredictionSource;
  modelName: string;
  inferenceTimeMs: number | null;
  timestamp: string;
  detections: UtilityDetection[];
  errorMessage?: string;
  rawResponse?: unknown;
}

export interface SampleScanHistoryItem {
  id: string;
  scanCode: string;
  corridorName: string;
  capturedAt: string;
  antennaMhz: number;
  lengthM: number;
  maxDepthM: number;
  sampleTargetsCount: number;
  primaryCategories: UtilityCategory[];
  status: 'Sample Reference' | 'Queued for Inference';
  isSample: true;
}

export interface MappedUtilitySegment {
  id: string;
  label: string;
  category: UtilityCategory;
  depthM: number;
  diameterMm: number;
  material: string;
  corridorSide: string;
  points: Array<{ x: number; y: number }>; // SVG map coordinates 0..1000 x 0..560
  source: PredictionSource;
  confidence: number | null;
  notes: string;
}

export interface MappedScanTransect {
  id: string;
  name: string;
  start: { x: number; y: number };
  end: { x: number; y: number };
  lengthM: number;
  antennaMhz: number;
  isSample: boolean;
}

export interface DatasetEntry {
  id: string;
  filename: string;
  split: 'train' | 'val' | 'test';
  resolution: string;
  antennaMhz: number;
  annotatedBoxes: number;
  categories: UtilityCategory[];
  source: 'Sample Catalog' | 'User Uploaded';
  yoloLabelPreview: string;
}

export interface PlatformSettings {
  backendUrl: string;
  modelWeightsPath: string;
  confidenceThreshold: number;
  iouThreshold: number;
  inputSize: 640 | 1280;
  dielectricConstant: number;
  timeWindowNs: number;
  scanLengthM: number;
  depthUnit: 'm' | 'ft';
  antennaFreqMhz: number;
}

export interface BackendHealthStatus {
  state: 'unknown' | 'checking' | 'connected' | 'offline';
  checkedAt: string | null;
  latencyMs: number | null;
  modelLoaded: boolean;
  modelPath: string | null;
  message: string;
}

export interface CategoryMeta {
  id: UtilityCategory;
  name: string;
  shortName: string;
  colorHex: string;
  badgeClass: string;
  strokeClass: string;
  apwaCode: string;
}
