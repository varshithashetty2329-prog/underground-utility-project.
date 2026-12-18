export type NavTab =
  | 'home'
  | 'scan'
  | 'gallery'
  | 'find-pipes'
  | 'underground-view'
  | 'my-results'
  | 'developer-info';

export type UtilityCategory =
  | 'power_cable'
  | 'water_pipe'
  | 'gas_line'
  | 'telecom_fiber'
  | 'sewer_drain'
  | 'rebar_void';

export type PredictionSource = 'sample' | 'fastapi_yolo' | 'baseline_signal_processing';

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
  /** Real confidence from YOLO (0..1), or null when baseline/sample */
  confidence: number | null;
  bbox: NormalizedBBox;
  estimatedDepthM: number;
  twoWayTravelTimeNs: number;
  lateralPositionM: number;
  source: PredictionSource;
  signalEnergyZscore?: number;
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
  isDatasetAsset?: boolean;
  datasetScanId?: string;
  fileObject?: File;
}

export interface PreprocessingVisualizations {
  raw_bscan_data_url?: string;
  background_removed_data_url?: string;
  gain_enhanced_data_url?: string;
  energy_heatmap_data_url?: string;
  contrast_enhanced_data_url?: string;
}

export interface SignalStats {
  samples: number;
  traces: number;
  raw_min: number;
  raw_max: number;
  raw_rms: number;
  bg_removed_rms: number;
}

export interface YoloAnnotationBox {
  class_id: number;
  class_name: string;
  xc: number;
  yc: number;
  w: number;
  h: number;
}

export interface ScanAnnotationRecord {
  scan_id: string;
  filename: string;
  top_depth_m: number;
  depth_center_m: number;
  status: 'unlabeled' | 'draft' | 'verified' | 'uncertain';
  notes: string;
  updated_at: string | null;
  boxes: YoloAnnotationBox[];
  yolo_txt: string;
}

export interface YoloReadinessInfo {
  trained_weights_found: boolean;
  weight_files: string[];
  active_weight_path: string | null;
  yolo_annotations_found: boolean;
  annotation_file_count: number;
  draft_annotation_count?: number;
  data_yaml_found: boolean;
  workflow_mode: 'yolo_model' | 'baseline_signal_processing';
  status_message: string;
  future_training_structure: {
    images_dir: string;
    labels_dir: string;
    data_yaml: string;
    expected_weights: string;
  };
}

export interface DatasetScanAssets {
  image_available: boolean;
  npy_available: boolean;
  h5_trace_count: number;
  gprmax_in_available: boolean;
}

export interface DatasetScanMetadata {
  scan_id: string;
  scan_number: number | null;
  filename: string;
  object_type: string;
  num_traces: number;
  samples: number;
  time_step_s: number;
  time_window_ns: number;
  center_y_m: number;
  radius_m: number;
  status: string;
  depth_center_m: number;
  top_depth_m: number;
  assets: DatasetScanAssets;
  simulation_config?: Record<string, unknown>;
}

export interface DatasetSummaryResponse {
  dataset_root: string;
  metadata_csv_present: boolean;
  scan_count: number;
  png_count: number;
  npy_count: number;
  h5_trace_count: number;
  gprmax_in_count: number;
  yolo_readiness: YoloReadinessInfo;
  scans: DatasetScanMetadata[];
}

export interface H5InspectionResponse {
  scan_id: string;
  trace_count: number;
  first_file: string;
  last_file: string;
  title: string;
  gprmax_version: string;
  iterations: number;
  dt_s: number;
  dx_dy_dz_m: number[];
  available_field_components: string[];
  rx_x_range_m: [number | null, number | null];
  sample_trace_ez_stats: {
    min: number;
    max: number;
    std: number;
  };
}

export interface InferenceResult {
  scanId: string;
  status: 'awaiting_backend' | 'completed' | 'sample_preview' | 'error';
  source: PredictionSource;
  modelName: string;
  inferenceTimeMs: number | null;
  timestamp: string;
  detections: UtilityDetection[];
  visualizations?: PreprocessingVisualizations;
  signalStats?: SignalStats;
  dataSource?: string;
  yoloReadiness?: YoloReadinessInfo;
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
  points: Array<{ x: number; y: number }>;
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
  datasetAvailable?: boolean;
  scanCount?: number;
  workflowMode?: 'yolo_model' | 'baseline_signal_processing';
  yoloReadiness?: YoloReadinessInfo;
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
