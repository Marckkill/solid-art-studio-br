// Presets de filamento Bambu (dos perfis oficiais do Bambu Studio).
// ATENÇÃO: maxVolumetricSpeed é o TETO de fluxo, não a média — o motor escala por flowEfficiency.
// Preços em USD (hint do perfil); o usuário pode trocar por BRL na UI.

export type BambuFilamentKey = 'PLA_BASIC' | 'PETG_BASIC' | 'PETG_HF' | 'ABS' | 'TPU_95A';

export interface FilamentPreset {
  key: BambuFilamentKey;
  label: string;
  densityGcm3: number;
  /** Max volumetric speed (mm³/s) — TETO de fluxo do perfil. */
  maxVolumetricSpeed: number;
  priceUsdPerKg: number;
  nozzleC: number;
  bedC: number;
}

export const FILAMENTS: Record<BambuFilamentKey, FilamentPreset> = {
  PLA_BASIC: { key: 'PLA_BASIC', label: 'Bambu PLA Basic', densityGcm3: 1.26, maxVolumetricSpeed: 21, priceUsdPerKg: 19.99, nozzleC: 220, bedC: 55 },
  PETG_BASIC: { key: 'PETG_BASIC', label: 'Bambu PETG Basic', densityGcm3: 1.25, maxVolumetricSpeed: 8, priceUsdPerKg: 19.99, nozzleC: 255, bedC: 70 },
  PETG_HF: { key: 'PETG_HF', label: 'Bambu PETG HF', densityGcm3: 1.28, maxVolumetricSpeed: 21, priceUsdPerKg: 19.99, nozzleC: 245, bedC: 70 },
  ABS: { key: 'ABS', label: 'Bambu ABS', densityGcm3: 1.04, maxVolumetricSpeed: 25, priceUsdPerKg: 19.99, nozzleC: 270, bedC: 90 },
  TPU_95A: { key: 'TPU_95A', label: 'Bambu TPU 95A', densityGcm3: 1.22, maxVolumetricSpeed: 12, priceUsdPerKg: 41.99, nozzleC: 235, bedC: 35 },
};

export const DEFAULT_FILAMENT: BambuFilamentKey = 'PLA_BASIC';
export const FILAMENT_LIST: FilamentPreset[] = Object.values(FILAMENTS);
