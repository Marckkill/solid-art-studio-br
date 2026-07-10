// Presets de processo/qualidade Bambu Studio (bico 0.4mm). O número é a altura de camada.
// Campos comuns (paredes, larguras, shells, infill) vêm do fdm_process_common.json.

export type BambuQualityKey = '0.08' | '0.12' | '0.16' | '0.20' | '0.24' | '0.28';

export interface QualityPreset {
  key: BambuQualityKey;
  label: string;
  layerHeightMm: number;
  walls: number; // wall_loops
  wallLineWidthMm: number; // parede interna Bambu 0.45
  topLayers: number;
  bottomLayers: number;
  infillPct: number; // sparse_infill_density
  infillPattern: string;
}

const COMMON = {
  walls: 2,
  wallLineWidthMm: 0.45,
  topLayers: 5,
  bottomLayers: 3,
  infillPct: 15,
  infillPattern: 'grid',
};

export const QUALITY_PRESETS: Record<BambuQualityKey, QualityPreset> = {
  '0.08': { key: '0.08', label: '0.08 mm Extra Fine', layerHeightMm: 0.08, ...COMMON },
  '0.12': { key: '0.12', label: '0.12 mm Fine', layerHeightMm: 0.12, ...COMMON },
  '0.16': { key: '0.16', label: '0.16 mm Optimal', layerHeightMm: 0.16, ...COMMON },
  '0.20': { key: '0.20', label: '0.20 mm Standard', layerHeightMm: 0.2, ...COMMON },
  '0.24': { key: '0.24', label: '0.24 mm Draft', layerHeightMm: 0.24, ...COMMON },
  '0.28': { key: '0.28', label: '0.28 mm Extra Draft', layerHeightMm: 0.28, ...COMMON },
};

export const DEFAULT_QUALITY: BambuQualityKey = '0.20';
export const QUALITY_LIST: QualityPreset[] = Object.values(QUALITY_PRESETS);
