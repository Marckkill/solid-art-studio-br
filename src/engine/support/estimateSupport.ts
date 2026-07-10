// Orquestrador da heurística de suportes: drop-to-bed, detecção, volume por coluna, densidade, massa.

import {
  overhangThreshold,
  projectedAreaXY,
  triAreaMm2,
  triCentroidXY,
  triCentroidZ,
  triMaxZ,
} from './detectOverhang';
import { columnVolumeToBase, columnVolumeToSurface } from './supportVolume';
import { BelowSampler, DEFAULT_SUPPORT_PARAMS, SupportParams, SupportResult } from './types';

/**
 * Estima o material de suporte de uma malha.
 * @param positions   9 floats/triângulo (mm), buffer canônico.
 * @param faceNormals 3 floats/triângulo (normais recalculadas).
 * @param params      parâmetros (ângulo, densidade, modo, densidade do material).
 * @param belowSampler necessário no modo 'surface'; ignorado no modo 'base'.
 */
export function estimateSupport(
  positions: Float32Array,
  faceNormals: Float32Array,
  params: SupportParams,
  belowSampler?: BelowSampler,
): SupportResult {
  const overhangAngleDeg = params.overhangAngleDeg;
  const supportDensityPct = params.supportDensityPct;
  const minOverhangArea = params.minOverhangAreaMm2 ?? DEFAULT_SUPPORT_PARAMS.minOverhangAreaMm2!;
  const plateEps = params.plateEpsilonMm ?? DEFAULT_SUPPORT_PARAMS.plateEpsilonMm!;
  const threshold = overhangThreshold(overhangAngleDeg);

  const n = positions.length / 9;
  const faceMask = new Uint8Array(n);
  const notes: string[] = [];

  // 1. minZ para drop-to-bed (não mutamos o buffer compartilhado; usamos z relativo).
  let minZ = Infinity;
  for (let i = 2; i < positions.length; i += 3) {
    if (positions[i] < minZ) minZ = positions[i];
  }
  if (!isFinite(minZ)) minZ = 0;

  const useSurface = params.projectMode === 'surface' && !!belowSampler;
  if (params.projectMode === 'surface' && !belowSampler) {
    notes.push("Modo 'surface' sem amostrador — usando projeção até a base.");
  }

  let overhangAreaMm2 = 0;
  let envelopeMm3 = 0;
  let flagged = 0;

  for (let t = 0; t < n; t++) {
    const nz = faceNormals[t * 3 + 2];
    if (!(nz < threshold)) continue; // não aponta para baixo o suficiente

    const maxZrel = triMaxZ(positions, t) - minZ;
    if (maxZrel <= plateEps) continue; // face apoiada na mesa

    faceMask[t] = 1;
    flagged++;
    overhangAreaMm2 += triAreaMm2(positions, t);

    const aXY = projectedAreaXY(positions, t);
    const meanZraw = triCentroidZ(positions, t);

    if (useSurface) {
      const [cx, cy] = triCentroidXY(positions, t);
      const sampled = belowSampler!(cx, cy, meanZraw);
      const zBelow = Math.max(sampled, minZ); // piso na mesa
      envelopeMm3 += columnVolumeToSurface(aXY, meanZraw, zBelow);
    } else {
      envelopeMm3 += columnVolumeToBase(aXY, meanZraw - minZ);
    }
  }

  const supportVolumeEnvelopeCm3 = envelopeMm3 / 1000;
  const supportVolumeFilamentCm3 = supportVolumeEnvelopeCm3 * (supportDensityPct / 100);
  const supportMassG = supportVolumeFilamentCm3 * params.materialDensityGcm3;
  const needsSupport = overhangAreaMm2 > minOverhangArea && supportVolumeFilamentCm3 > 1e-9;

  notes.push(
    `Heurística: ${flagged} face(s) em balanço além de ${overhangAngleDeg}° da vertical` +
      ` (== ${90 - overhangAngleDeg}° da horizontal, padrão Bambu).`,
  );
  if (params.projectMode === 'base') {
    notes.push("Modo 'base' pode superestimar suportes empilhados/internos.");
  }

  return {
    needsSupport,
    overhangAreaMm2,
    overhangAreaCm2: overhangAreaMm2 / 100,
    supportVolumeEnvelopeCm3,
    supportVolumeFilamentCm3,
    supportMassG,
    flaggedFaceCount: flagged,
    faceMask,
    projectMode: params.projectMode,
    confidence: useSurface ? 'medium' : 'low',
    notes,
  };
}
