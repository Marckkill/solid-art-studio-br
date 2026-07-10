// HeuristicEstimator — motor puro e determinístico. Sem I/O, sem Date, sem aleatoriedade.

import type {
  CostSettings,
  EstimateResult,
  Estimator,
  HourMin,
  PartInput,
  PrintSettings,
  ProjectEstimate,
} from './types';

function toHourMin(timeS: number): HourMin {
  const totalMin = Math.round(timeS / 60);
  return { hours: Math.floor(totalMin / 60), minutes: totalMin % 60 };
}

function isSupportIncluded(mode: PrintSettings['supportsEnabled'], needs: boolean): boolean {
  if (mode === 'on') return true;
  if (mode === 'off') return false;
  return needs; // 'auto'
}

export function estimatePart(part: PartInput, print: PrintSettings, cost: CostSettings): EstimateResult {
  const { metrics, support } = part;
  const warnings = [...metrics.warnings];

  const solidMm3 = metrics.volumeCm3 * 1000;

  // Geometria inválida → resultado zerado com aviso (não trava o lote).
  if (!(solidMm3 > 0) || !isFinite(solidMm3)) {
    return zeroResult(support.projectMode, [...warnings, 'Volume inválido — peça ignorada no cálculo.']);
  }

  // ---- Material efetivo (shell + top/bottom + infill, com teto) ----
  const surfaceAreaMm2 = metrics.surfaceAreaMm2;
  const wallThicknessMm = Math.max(0, print.walls) * Math.max(0, print.wallLineWidthMm);
  const shellMm3 = Math.min(surfaceAreaMm2 * wallThicknessMm, solidMm3);

  const footprintMm2 = metrics.boundingBox.sizeMm[0] * metrics.boundingBox.sizeMm[1];
  const solidSkinThickMm = (Math.max(0, print.topLayers) + Math.max(0, print.bottomLayers)) * print.layerHeightMm;
  const topBottomMm3 = Math.min(footprintMm2 * solidSkinThickMm, Math.max(0, solidMm3 - shellMm3));

  const interiorMm3 = Math.max(0, solidMm3 - shellMm3 - topBottomMm3);
  const infillFrac = clamp(print.infillPct, 0, 100) / 100;
  const infillMm3 = interiorMm3 * infillFrac;

  const effectiveMm3 = Math.min(shellMm3 + topBottomMm3 + infillMm3, solidMm3);
  const partWeightG = (effectiveMm3 / 1000) * print.densityGcm3;

  // ---- Suporte ----
  // A densidade de suporte é aplicada AQUI (sobre o volume-envelope, que é geométrico), para que
  // mudar a % de suporte não exija reprocessar a geometria/BVH.
  const supportIncluded = isSupportIncluded(print.supportsEnabled, support.needsSupport);
  const supportVolumeCm3 = supportIncluded
    ? support.supportVolumeEnvelopeCm3 * (clamp(print.supportDensityPct, 0, 100) / 100)
    : 0;
  const supportWeightG = supportVolumeCm3 * print.densityGcm3;

  // ---- Tempo (mini-modelo de fatiamento: caminho de parede + infill/sólido + overhead por camada) ----
  // Comprimento de caminho = volume / seção-transversal-da-linha (largura × altura de camada).
  const lineCross = Math.max(1e-4, print.layerHeightMm * print.wallLineWidthMm);
  const supportMm3 = supportVolumeCm3 * 1000;
  const wallLen = shellMm3 / lineCross; // paredes: lentas
  const solidInfillLen = (topBottomMm3 + infillMm3) / lineCross; // sólido/infill: rápidos
  const supportLen = supportMm3 / lineCross; // suporte: lento
  const wallSpeed = Math.max(1, print.wallSpeedMms);
  const infillSpeed = Math.max(1, print.infillSpeedMms);
  const extrudeTime = (wallLen + supportLen) / wallSpeed + solidInfillLen / infillSpeed;

  const layerCount = Math.max(1, Math.ceil(metrics.boundingBox.sizeMm[2] / print.layerHeightMm));
  const layerTime = layerCount * Math.max(0, print.perLayerSeconds);

  const extrudedMm3 = effectiveMm3 + supportMm3;
  let timeS = (extrudeTime + layerTime) * Math.max(0.1, print.overheadFactor);
  // Teto de fluxo do filamento: o tempo não pode ser menor que o que o MVS permite.
  const minTimeByFlow = extrudedMm3 / Math.max(1e-6, print.maxVolumetricSpeed);
  timeS = Math.max(timeS, minTimeByFlow);
  const timeH = timeS / 3600;

  // ---- Custos ----
  const energyKwh = (cost.powerDrawW / 1000) * timeH;
  const energyCost = energyKwh * cost.energyTariffPerKwh;
  const materialCost = ((partWeightG + supportWeightG) / 1000) * cost.filamentPricePerKg;
  const machineCost = cost.machineCostPerHour * timeH;
  const subtotal = materialCost + energyCost + machineCost;
  const marginAmount = subtotal * (clamp(cost.marginPct, 0, 100000) / 100);
  const total = subtotal + marginAmount;

  const notes = supportIncluded ? support.notes : [];

  return {
    shellVolumeCm3: shellMm3 / 1000,
    topBottomVolumeCm3: topBottomMm3 / 1000,
    infillVolumeCm3: infillMm3 / 1000,
    effectiveVolumeCm3: effectiveMm3 / 1000,
    supportVolumeCm3,
    partWeightG,
    supportWeightG,
    totalWeightG: partWeightG + supportWeightG,
    timeS,
    timeH,
    time: toHourMin(timeS),
    energyKwh,
    materialCost,
    energyCost,
    machineCost,
    subtotal,
    marginAmount,
    total,
    supportIncluded,
    meta: { estimator: 'heuristic', confidence: support.confidence, warnings: [...warnings, ...notes] },
  };
}

export function estimateProject(parts: PartInput[], print: PrintSettings, cost: CostSettings): ProjectEstimate {
  const rows = parts.map((p) => ({
    id: p.id,
    name: p.name,
    quantity: Math.max(0, p.quantity),
    result: estimatePart(p, print, cost),
  }));

  let totalPartWeightG = 0;
  let totalSupportWeightG = 0;
  let totalTimeS = 0;
  let totalEnergyKwh = 0;
  let materialCost = 0;
  let energyCost = 0;
  let machineCost = 0;

  for (const r of rows) {
    const q = r.quantity;
    totalPartWeightG += r.result.partWeightG * q;
    totalSupportWeightG += r.result.supportWeightG * q;
    totalTimeS += r.result.timeS * q;
    totalEnergyKwh += r.result.energyKwh * q;
    materialCost += r.result.materialCost * q;
    energyCost += r.result.energyCost * q;
    machineCost += r.result.machineCost * q;
  }

  const subtotal = materialCost + energyCost + machineCost;
  const marginAmount = subtotal * (clamp(cost.marginPct, 0, 100000) / 100);

  return {
    parts: rows,
    totalPartWeightG,
    totalSupportWeightG,
    totalWeightG: totalPartWeightG + totalSupportWeightG,
    totalTimeS,
    totalTime: toHourMin(totalTimeS),
    totalEnergyKwh,
    materialCost,
    energyCost,
    machineCost,
    subtotal,
    marginPct: cost.marginPct,
    marginAmount,
    total: subtotal + marginAmount,
  };
}

function zeroResult(projectMode: 'base' | 'surface', warnings: string[]): EstimateResult {
  return {
    shellVolumeCm3: 0,
    topBottomVolumeCm3: 0,
    infillVolumeCm3: 0,
    effectiveVolumeCm3: 0,
    supportVolumeCm3: 0,
    partWeightG: 0,
    supportWeightG: 0,
    totalWeightG: 0,
    timeS: 0,
    timeH: 0,
    time: { hours: 0, minutes: 0 },
    energyKwh: 0,
    materialCost: 0,
    energyCost: 0,
    machineCost: 0,
    subtotal: 0,
    marginAmount: 0,
    total: 0,
    supportIncluded: false,
    meta: { estimator: 'heuristic', confidence: projectMode === 'surface' ? 'medium' : 'low', warnings },
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

export const HeuristicEstimator: Estimator = {
  kind: 'heuristic',
  estimatePart,
  estimateProject,
};
