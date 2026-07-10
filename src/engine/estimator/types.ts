// Contratos do motor de estimativa (interface plugável — heurística agora, slicer na Fase 2).

import type { MeshMetrics } from '../../geometry/types';
import type { SupportResult } from '../support/types';
import type { BambuPrinterKey } from '../../constants/printers';
import type { BambuQualityKey } from '../../constants/qualityPresets';
import type { BambuFilamentKey } from '../../constants/filaments';

export type MaterialSelection = BambuFilamentKey | 'CUSTOM';

/** Configurações de impressão (compartilhadas; podem ser sobrescritas por peça). */
export interface PrintSettings {
  printer: BambuPrinterKey;
  quality: BambuQualityKey;
  material: MaterialSelection;
  densityGcm3: number;
  infillPct: number;
  walls: number;
  wallLineWidthMm: number;
  layerHeightMm: number;
  topLayers: number;
  bottomLayers: number;
  /** Teto de fluxo do filamento (mm³/s) — limite físico do tempo mínimo. */
  maxVolumetricSpeed: number;
  /** Velocidade efetiva de PAREDE (mm/s) — média real incluindo aceleração/curvas. Domina peças detalhadas. */
  wallSpeedMms: number;
  /** Velocidade efetiva de INFILL/sólido (mm/s). */
  infillSpeedMms: number;
  /** Overhead de tempo por camada (s) — troca de features, tempo mínimo de camada/resfriamento. */
  perLayerSeconds: number;
  /** Multiplicador de calibração final do tempo (ajuste contra seu slicer). */
  overheadFactor: number;
  overhangAngleDeg: number;
  supportsEnabled: 'auto' | 'on' | 'off';
  supportDensityPct: number;
  projectMode: 'base' | 'surface';
}

/** Configurações financeiras/energia. */
export interface CostSettings {
  filamentPricePerKg: number;
  powerDrawW: number;
  energyTariffPerKwh: number;
  machineCostPerHour: number;
  marginPct: number;
}

export interface HourMin {
  hours: number;
  minutes: number;
}

export interface EstimateResult {
  // volumes (cm³)
  shellVolumeCm3: number;
  topBottomVolumeCm3: number;
  infillVolumeCm3: number;
  effectiveVolumeCm3: number;
  supportVolumeCm3: number; // volume de filamento de suporte efetivamente incluído
  // pesos (g)
  partWeightG: number;
  supportWeightG: number;
  totalWeightG: number;
  // tempo
  timeS: number;
  timeH: number;
  time: HourMin;
  // energia
  energyKwh: number;
  // custos (por unidade)
  materialCost: number;
  energyCost: number;
  machineCost: number;
  subtotal: number;
  marginAmount: number;
  total: number;
  // meta
  supportIncluded: boolean;
  meta: { estimator: 'heuristic'; confidence: 'low' | 'medium'; warnings: string[] };
}

/** Entrada de uma peça para o motor (geometria já processada + quantidade). */
export interface PartInput {
  id: string;
  name: string;
  quantity: number;
  metrics: MeshMetrics;
  support: SupportResult;
}

export interface ProjectEstimate {
  parts: Array<{ id: string; name: string; quantity: number; result: EstimateResult }>;
  totalPartWeightG: number;
  totalSupportWeightG: number;
  totalWeightG: number;
  totalTimeS: number;
  totalTime: HourMin;
  totalEnergyKwh: number;
  materialCost: number;
  energyCost: number;
  machineCost: number;
  subtotal: number;
  marginPct: number;
  marginAmount: number;
  total: number;
}

export interface Estimator {
  readonly kind: 'heuristic' | 'slicer';
  estimatePart(part: PartInput, print: PrintSettings, cost: CostSettings): EstimateResult;
  estimateProject(parts: PartInput[], print: PrintSettings, cost: CostSettings): ProjectEstimate;
}
