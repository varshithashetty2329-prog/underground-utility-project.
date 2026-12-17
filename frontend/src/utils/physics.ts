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
    colorHex: '#ef4444',
    badgeClass: 'bg-red-500/15 text-red-300 border-red-500/35',
    strokeClass: 'stroke-red-400',
    apwaCode: 'APWA Red',
  },
  water_pipe: {
    id: 'water_pipe',
    name: 'Potable Water Pipe',
    shortName: 'Water',
    colorHex: '#3b82f6',
    badgeClass: 'bg-blue-500/15 text-blue-300 border-blue-500/35',
    strokeClass: 'stroke-blue-400',
    apwaCode: 'APWA Blue',
  },
  gas_line: {
    id: 'gas_line',
    name: 'Gas / Fuel Line',
    shortName: 'Gas',
    colorHex: '#eab308',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    strokeClass: 'stroke-amber-400',
    apwaCode: 'APWA Yellow',
  },
  telecom_fiber: {
    id: 'telecom_fiber',
    name: 'Telecom / Fiber Conduit',
    shortName: 'Telecom',
    colorHex: '#f97316',
    badgeClass: 'bg-orange-500/15 text-orange-300 border-orange-500/35',
    strokeClass: 'stroke-orange-400',
    apwaCode: 'APWA Orange',
  },
  sewer_drain: {
    id: 'sewer_drain',
    name: 'Sewer / Storm Drain',
    shortName: 'Sewer',
    colorHex: '#10b981',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    strokeClass: 'stroke-emerald-400',
    apwaCode: 'APWA Green',
  },
  rebar_void: {
    id: 'rebar_void',
    name: 'Rebar / Subsurface Void',
    shortName: 'Rebar/Void',
    colorHex: '#22d3ee',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
    strokeClass: 'stroke-cyan-400',
    apwaCode: 'Structural',
  },
};

export const UTILITY_CATEGORY_LIST = Object.values(UTILITY_CATEGORIES);
