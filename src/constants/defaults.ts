// Composição dos presets Bambu em PrintSettings + CostSettings padrão, e helpers para trocar preset.

import { DEFAULT_PRINTER, PRINTERS, type BambuPrinterKey } from './printers';
import { DEFAULT_FILAMENT, FILAMENTS, type BambuFilamentKey } from './filaments';
import { DEFAULT_QUALITY, QUALITY_PRESETS, type BambuQualityKey } from './qualityPresets';
import { SUPPORT_DEFAULTS } from './supportDefaults';
import type { CostSettings, PrintSettings } from '../engine/estimator/types';

export const WALL_SPEED_DEFAULT = 25; // mm/s efetivos (média real, bem abaixo do nominal)
export const INFILL_SPEED_DEFAULT = 120; // mm/s efetivos
export const PER_LAYER_SECONDS_DEFAULT = 2; // s por camada (troca de features / tempo mínimo)
export const OVERHEAD_FACTOR_DEFAULT = 1.0; // calibração final
export const FILAMENT_PRICE_DEFAULT = 130; // R$/kg (default do usuário; BRL)
export const ENERGY_TARIFF_DEFAULT = 0.9; // moeda/kWh
export const MACHINE_COST_PER_HOUR_DEFAULT = 2; // moeda/h (desgaste + amortização)
export const MARGIN_DEFAULT = 100; // % de lucro

/** Aplica um preset de qualidade sobre PrintSettings. */
export function applyQuality(s: PrintSettings, key: BambuQualityKey): PrintSettings {
  const q = QUALITY_PRESETS[key];
  return {
    ...s,
    quality: key,
    layerHeightMm: q.layerHeightMm,
    walls: q.walls,
    wallLineWidthMm: q.wallLineWidthMm,
    topLayers: q.topLayers,
    bottomLayers: q.bottomLayers,
    infillPct: q.infillPct,
  };
}

/** Aplica um preset de filamento sobre PrintSettings + CostSettings. */
export function applyFilament(
  s: PrintSettings,
  c: CostSettings,
  key: BambuFilamentKey,
): { print: PrintSettings; cost: CostSettings } {
  const f = FILAMENTS[key];
  return {
    print: { ...s, material: key, densityGcm3: f.densityGcm3, maxVolumetricSpeed: f.maxVolumetricSpeed },
    cost: c, // preço/kg é do usuário (não sobrescreve com o hint em USD do perfil)
  };
}

/** Aplica um preset de impressora sobre CostSettings (potência). */
export function applyPrinter(
  s: PrintSettings,
  c: CostSettings,
  key: BambuPrinterKey,
): { print: PrintSettings; cost: CostSettings } {
  const p = PRINTERS[key];
  return { print: { ...s, printer: key }, cost: { ...c, powerDrawW: p.powerW } };
}

function baseSettings(): { print: PrintSettings; cost: CostSettings } {
  const q = QUALITY_PRESETS[DEFAULT_QUALITY];
  const f = FILAMENTS[DEFAULT_FILAMENT];
  const p = PRINTERS[DEFAULT_PRINTER];
  const print: PrintSettings = {
    printer: DEFAULT_PRINTER,
    quality: DEFAULT_QUALITY,
    material: DEFAULT_FILAMENT,
    densityGcm3: f.densityGcm3,
    infillPct: q.infillPct,
    walls: q.walls,
    wallLineWidthMm: q.wallLineWidthMm,
    layerHeightMm: q.layerHeightMm,
    topLayers: q.topLayers,
    bottomLayers: q.bottomLayers,
    maxVolumetricSpeed: f.maxVolumetricSpeed,
    wallSpeedMms: WALL_SPEED_DEFAULT,
    infillSpeedMms: INFILL_SPEED_DEFAULT,
    perLayerSeconds: PER_LAYER_SECONDS_DEFAULT,
    overheadFactor: OVERHEAD_FACTOR_DEFAULT,
    overhangAngleDeg: SUPPORT_DEFAULTS.overhangAngleDeg,
    supportsEnabled: SUPPORT_DEFAULTS.supportsEnabled,
    supportDensityPct: SUPPORT_DEFAULTS.supportDensityPct,
    projectMode: SUPPORT_DEFAULTS.projectMode,
  };
  const cost: CostSettings = {
    filamentPricePerKg: FILAMENT_PRICE_DEFAULT,
    powerDrawW: p.powerW,
    energyTariffPerKwh: ENERGY_TARIFF_DEFAULT,
    machineCostPerHour: MACHINE_COST_PER_HOUR_DEFAULT,
    marginPct: MARGIN_DEFAULT,
  };
  return { print, cost };
}

const composed = baseSettings();
export const DEFAULT_PRINT_SETTINGS: PrintSettings = composed.print;
export const DEFAULT_COST_SETTINGS: CostSettings = composed.cost;
