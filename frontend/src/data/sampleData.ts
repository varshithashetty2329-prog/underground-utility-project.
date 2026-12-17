import type {
  DatasetEntry,
  MappedScanTransect,
  MappedUtilitySegment,
  PlatformSettings,
  SampleScanHistoryItem,
  UtilityCategory,
  UtilityDetection,
} from '../types/gpr';
import { computeDepthMeters } from '../utils/physics';

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  backendUrl: 'http://127.0.0.1:8000',
  modelWeightsPath: 'models/best.pt',
  confidenceThreshold: 0.45,
  iouThreshold: 0.45,
  inputSize: 640,
  dielectricConstant: 9.0,
  timeWindowNs: 50,
  scanLengthM: 12,
  depthUnit: 'm',
  antennaFreqMhz: 400,
};

export interface SamplePresetScan {
  id: string;
  name: string;
  description: string;
  dielectricConstant: number;
  timeWindowNs: number;
  scanLengthM: number;
  targets: Array<{
    apexXNorm: number;
    apexYNorm: number;
    spread: number;
    amplitude: number;
    category: UtilityCategory;
    label: string;
    notes: string;
  }>;
}

export const SAMPLE_PRESET_SCANS: SamplePresetScan[] = [
  {
    id: 'sample-corridor-a',
    name: 'sample_corridor_A_400MHz.png',
    description: 'Synthetic 12 m urban utility trench cross-section (3 reference hyperbolas)',
    dielectricConstant: 9.0,
    timeWindowNs: 50,
    scanLengthM: 12,
    targets: [
      {
        apexXNorm: 0.24,
        apexYNorm: 0.34,
        spread: 0.14,
        amplitude: 0.92,
        category: 'power_cable',
        label: 'Sample Reference: Power Conduit',
        notes: 'Illustrative hyperbola geometry — not an AI model prediction',
      },
      {
        apexXNorm: 0.56,
        apexYNorm: 0.52,
        spread: 0.18,
        amplitude: 0.85,
        category: 'water_pipe',
        label: 'Sample Reference: Water Main',
        notes: 'Illustrative hyperbola geometry — not an AI model prediction',
      },
      {
        apexXNorm: 0.79,
        apexYNorm: 0.41,
        spread: 0.12,
        amplitude: 0.78,
        category: 'telecom_fiber',
        label: 'Sample Reference: Fiber Duct',
        notes: 'Illustrative hyperbola geometry — not an AI model prediction',
      },
    ],
  },
  {
    id: 'sample-corridor-b',
    name: 'sample_intersection_B_400MHz.png',
    description: 'Synthetic 15 m road crossing profile (2 reference hyperbolas)',
    dielectricConstant: 11.5,
    timeWindowNs: 60,
    scanLengthM: 15,
    targets: [
      {
        apexXNorm: 0.35,
        apexYNorm: 0.45,
        spread: 0.15,
        amplitude: 0.88,
        category: 'gas_line',
        label: 'Sample Reference: Gas Distribution Line',
        notes: 'Illustrative hyperbola geometry — not an AI model prediction',
      },
      {
        apexXNorm: 0.68,
        apexYNorm: 0.62,
        spread: 0.2,
        amplitude: 0.82,
        category: 'sewer_drain',
        label: 'Sample Reference: Storm Sewer',
        notes: 'Illustrative hyperbola geometry — not an AI model prediction',
      },
    ],
  },
];

export function buildSamplePreviewDetections(preset: SamplePresetScan): UtilityDetection[] {
  return preset.targets.map((t, index) => {
    const halfW = t.spread * 0.75;
    const x1 = Math.max(0.02, t.apexXNorm - halfW);
    const x2 = Math.min(0.98, t.apexXNorm + halfW);
    const y1 = Math.max(0.05, t.apexYNorm - 0.05);
    const y2 = Math.min(0.96, t.apexYNorm + 0.18);
    const twtt = Number((t.apexYNorm * preset.timeWindowNs).toFixed(2));
    const depth = Number(computeDepthMeters(twtt, preset.dielectricConstant).toFixed(2));
    const lateral = Number((t.apexXNorm * preset.scanLengthM).toFixed(2));

    return {
      id: `${preset.id}-ref-${index + 1}`,
      category: t.category,
      label: t.label,
      confidence: null, // Explicitly null so sample data never displays fabricated YOLO confidence
      bbox: { x1, y1, x2, y2 },
      estimatedDepthM: depth,
      twoWayTravelTimeNs: twtt,
      lateralPositionM: lateral,
      source: 'sample',
      notes: t.notes,
    };
  });
}

export const SAMPLE_SCAN_HISTORY: SampleScanHistoryItem[] = [
  {
    id: 'hist-01',
    scanCode: 'DEMO-SCN-001',
    corridorName: 'Sector 4 — North Utility Trench (Sample)',
    capturedAt: 'Sample Dataset',
    antennaMhz: 400,
    lengthM: 12.0,
    maxDepthM: 2.5,
    sampleTargetsCount: 3,
    primaryCategories: ['power_cable', 'water_pipe', 'telecom_fiber'],
    status: 'Sample Reference',
    isSample: true,
  },
  {
    id: 'hist-02',
    scanCode: 'DEMO-SCN-002',
    corridorName: 'Oak Ave & 5th Crossing (Sample)',
    capturedAt: 'Sample Dataset',
    antennaMhz: 400,
    lengthM: 15.0,
    maxDepthM: 2.7,
    sampleTargetsCount: 2,
    primaryCategories: ['gas_line', 'sewer_drain'],
    status: 'Sample Reference',
    isSample: true,
  },
  {
    id: 'hist-03',
    scanCode: 'DEMO-SCN-003',
    corridorName: 'Substation East Apron Slab (Sample)',
    capturedAt: 'Sample Dataset',
    antennaMhz: 900,
    lengthM: 6.5,
    maxDepthM: 1.1,
    sampleTargetsCount: 4,
    primaryCategories: ['rebar_void', 'power_cable'],
    status: 'Sample Reference',
    isSample: true,
  },
  {
    id: 'hist-04',
    scanCode: 'DEMO-SCN-004',
    corridorName: 'Municipal Conduit Corridor West (Sample)',
    capturedAt: 'Sample Dataset',
    antennaMhz: 250,
    lengthM: 24.0,
    maxDepthM: 4.2,
    sampleTargetsCount: 3,
    primaryCategories: ['water_pipe', 'sewer_drain', 'telecom_fiber'],
    status: 'Sample Reference',
    isSample: true,
  },
];

export const SAMPLE_CATEGORY_BREAKDOWN: Array<{
  category: UtilityCategory;
  sampleCount: number;
  typicalDepthRange: string;
}> = [
  { category: 'water_pipe', sampleCount: 14, typicalDepthRange: '1.1 – 2.1 m' },
  { category: 'power_cable', sampleCount: 11, typicalDepthRange: '0.6 – 1.2 m' },
  { category: 'telecom_fiber', sampleCount: 9, typicalDepthRange: '0.5 – 1.0 m' },
  { category: 'gas_line', sampleCount: 7, typicalDepthRange: '0.8 – 1.4 m' },
  { category: 'sewer_drain', sampleCount: 6, typicalDepthRange: '1.8 – 3.4 m' },
  { category: 'rebar_void', sampleCount: 12, typicalDepthRange: '0.1 – 0.4 m' },
];

export const SAMPLE_MAPPED_UTILITIES: MappedUtilitySegment[] = [
  {
    id: 'map-u1',
    label: 'Sample 200mm Ductile Iron Water Main',
    category: 'water_pipe',
    depthM: 1.45,
    diameterMm: 200,
    material: 'Ductile Iron',
    corridorSide: 'Northbound Lane (Sample)',
    points: [
      { x: 60, y: 185 },
      { x: 420, y: 185 },
      { x: 660, y: 200 },
      { x: 940, y: 200 },
    ],
    source: 'sample',
    confidence: null,
    notes: 'Sample GIS overlay corridor for interface demonstration only.',
  },
  {
    id: 'map-u2',
    label: 'Sample 11kV HV Power Duct Bank',
    category: 'power_cable',
    depthM: 0.85,
    diameterMm: 110,
    material: 'HDPE Conduit',
    corridorSide: 'West Shoulder (Sample)',
    points: [
      { x: 60, y: 120 },
      { x: 520, y: 120 },
      { x: 560, y: 310 },
      { x: 940, y: 310 },
    ],
    source: 'sample',
    confidence: null,
    notes: 'Sample GIS overlay corridor for interface demonstration only.',
  },
  {
    id: 'map-u3',
    label: 'Sample PE Medium-Pressure Gas Line',
    category: 'gas_line',
    depthM: 1.05,
    diameterMm: 90,
    material: 'Yellow MDPE',
    corridorSide: 'South Curb (Sample)',
    points: [
      { x: 60, y: 380 },
      { x: 940, y: 380 },
    ],
    source: 'sample',
    confidence: null,
    notes: 'Sample GIS overlay corridor for interface demonstration only.',
  },
  {
    id: 'map-u4',
    label: 'Sample Multi-Way Fiber Optic Duct',
    category: 'telecom_fiber',
    depthM: 0.68,
    diameterMm: 75,
    material: 'PVC Conduit',
    corridorSide: 'Cross-Corridor Lateral (Sample)',
    points: [
      { x: 310, y: 50 },
      { x: 310, y: 270 },
      { x: 345, y: 510 },
    ],
    source: 'sample',
    confidence: null,
    notes: 'Sample GIS overlay corridor for interface demonstration only.',
  },
  {
    id: 'map-u5',
    label: 'Sample 450mm Concrete Storm Sewer',
    category: 'sewer_drain',
    depthM: 2.35,
    diameterMm: 450,
    material: 'Reinforced Concrete',
    corridorSide: 'Centerline Trunk (Sample)',
    points: [
      { x: 60, y: 270 },
      { x: 940, y: 270 },
    ],
    source: 'sample',
    confidence: null,
    notes: 'Sample GIS overlay corridor for interface demonstration only.',
  },
];

export const SAMPLE_TRANSECTS: MappedScanTransect[] = [
  {
    id: 'tr-1',
    name: 'Transect T-01 (12m @ 400MHz)',
    start: { x: 220, y: 90 },
    end: { x: 220, y: 440 },
    lengthM: 12,
    antennaMhz: 400,
    isSample: true,
  },
  {
    id: 'tr-2',
    name: 'Transect T-02 (15m @ 400MHz)',
    start: { x: 520, y: 80 },
    end: { x: 520, y: 460 },
    lengthM: 15,
    antennaMhz: 400,
    isSample: true,
  },
  {
    id: 'tr-3',
    name: 'Transect T-03 (10m @ 900MHz)',
    start: { x: 780, y: 110 },
    end: { x: 780, y: 430 },
    lengthM: 10,
    antennaMhz: 900,
    isSample: true,
  },
];

export const SAMPLE_DATASET_CATALOG: DatasetEntry[] = [
  {
    id: 'ds-001',
    filename: 'sample_bscan_001.png',
    split: 'train',
    resolution: '640x640',
    antennaMhz: 400,
    annotatedBoxes: 3,
    categories: ['power_cable', 'water_pipe', 'telecom_fiber'],
    source: 'Sample Catalog',
    yoloLabelPreview: '0 0.241 0.405 0.210 0.230\n1 0.560 0.585 0.270 0.230',
  },
  {
    id: 'ds-002',
    filename: 'sample_bscan_002.png',
    split: 'train',
    resolution: '640x640',
    antennaMhz: 400,
    annotatedBoxes: 2,
    categories: ['gas_line', 'sewer_drain'],
    source: 'Sample Catalog',
    yoloLabelPreview: '2 0.350 0.515 0.225 0.230\n4 0.680 0.685 0.300 0.230',
  },
  {
    id: 'ds-003',
    filename: 'sample_bscan_003.png',
    split: 'val',
    resolution: '640x640',
    antennaMhz: 900,
    annotatedBoxes: 4,
    categories: ['rebar_void', 'power_cable'],
    source: 'Sample Catalog',
    yoloLabelPreview: '5 0.190 0.240 0.120 0.140\n5 0.420 0.245 0.120 0.140',
  },
  {
    id: 'ds-004',
    filename: 'sample_bscan_004.png',
    split: 'test',
    resolution: '1280x720',
    antennaMhz: 250,
    annotatedBoxes: 2,
    categories: ['water_pipe', 'sewer_drain'],
    source: 'Sample Catalog',
    yoloLabelPreview: '1 0.440 0.490 0.240 0.210\n4 0.720 0.710 0.280 0.220',
  },
];
