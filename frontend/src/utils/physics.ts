import type { CategoryMeta, UtilityCategory } from '../types/gpr';

export const SPEED_OF_LIGHT_M_PER_NS = 0.299792458;

/**
 * Computes EM wave velocity in soil/medium: v = c / sqrt(epsilon_r) in m/ns.
 */
export function computeWaveVelocityMPerNs(dielectricConstant: number): number {
  const safeEps = Math.max(1, dielectricConstant);
  return SPEED_OF_LIGHT_M_PER_NS / Math.sqrt(safeEps);
}

/**
 * Computes subsurface depth (meters) from Two-Way Travel Time (ns): d = (v * t) / 2.
 */
export function computeDepthMeters(twoWayTravelTimeNs: number, dielectricConstant: number): number {
  const velocity = computeWaveVelocityMPerNs(dielectricConstant);
  return (velocity * twoWayTravelTimeNs) / 2;
}

export function formatDepth(depthMeters: number, unit: 'm' | 'ft'): string {
  if (unit === 'ft') {
    return `${(depthMeters * 3.28084).toFixed(2)} ft`;
  }
  return `${depthMeters.toFixed(2)} m`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const UTILITY_CATEGORIES: Record<UtilityCategory, CategoryMeta> = {
  power_cable: {
    id: 'power_cable',
    name: 'Electric Power Cable',
    shortName: 'Power',
    colorHex: '#dc2626',
    badgeClass: 'bg-red-50 text-red-700 border-red-200',
    strokeClass: 'stroke-red-600',
    apwaCode: 'APWA Red',
  },
  water_pipe: {
    id: 'water_pipe',
    name: 'Potable Water Pipe',
    shortName: 'Water',
    colorHex: '#2563eb',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    strokeClass: 'stroke-blue-600',
    apwaCode: 'APWA Blue',
  },
  gas_line: {
    id: 'gas_line',
    name: 'Gas / Fuel Line',
    shortName: 'Gas',
    colorHex: '#d97706',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    strokeClass: 'stroke-amber-600',
    apwaCode: 'APWA Yellow',
  },
  telecom_fiber: {
    id: 'telecom_fiber',
    name: 'Telecom / Fiber Conduit',
    shortName: 'Telecom',
    colorHex: '#ea580c',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
    strokeClass: 'stroke-orange-600',
    apwaCode: 'APWA Orange',
  },
  sewer_drain: {
    id: 'sewer_drain',
    name: 'Sewer / Storm Drain',
    shortName: 'Sewer',
    colorHex: '#059669',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    strokeClass: 'stroke-emerald-600',
    apwaCode: 'APWA Green',
  },
  rebar_void: {
    id: 'rebar_void',
    name: 'Subsurface Target / Pipe',
    shortName: 'Pipe / Target',
    colorHex: '#0d9488',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    strokeClass: 'stroke-teal-600',
    apwaCode: 'GPR Reflection',
  },
};

export const UTILITY_CATEGORY_LIST = Object.values(UTILITY_CATEGORIES);
