// Cálculo de volume de suporte por coluna e o amostrador de "superfície abaixo" (força-bruta).

import { BelowSampler } from './types';

/**
 * Amostrador força-bruta (O(F) por consulta): lança um raio para baixo a partir de (x,y,zFrom)
 * e retorna o maior z de interseção estritamente abaixo de zFrom, ou -Infinity se não houver.
 * Usado em testes e malhas pequenas; o worker usa uma versão acelerada com three-mesh-bvh.
 */
export function makeBruteForceBelowSampler(positions: Float32Array): BelowSampler {
  const n = positions.length / 9;
  const EPS = 1e-4;
  return (x: number, y: number, zFrom: number): number => {
    let best = -Infinity;
    for (let t = 0; t < n; t++) {
      const z = intersectDownZ(positions, t, x, y);
      if (z === null) continue;
      if (z < zFrom - EPS && z > best) best = z;
    }
    return best;
  };
}

/**
 * Se a vertical em (x,y) atravessa a projeção XY do triângulo t, retorna o z da superfície nesse
 * ponto (interpolação baricêntrica). Caso contrário, null. Triângulos verticais (projeção degenerada)
 * são ignorados.
 */
export function intersectDownZ(positions: Float32Array, t: number, x: number, y: number): number | null {
  const p = t * 9;
  const x1 = positions[p], y1 = positions[p + 1], z1 = positions[p + 2];
  const x2 = positions[p + 3], y2 = positions[p + 4], z2 = positions[p + 5];
  const x3 = positions[p + 6], y3 = positions[p + 7], z3 = positions[p + 8];

  const denom = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3);
  if (Math.abs(denom) < 1e-9) return null; // triângulo ~vertical na projeção

  const tol = 1e-7;
  const l1 = ((y2 - y3) * (x - x3) + (x3 - x2) * (y - y3)) / denom;
  const l2 = ((y3 - y1) * (x - x3) + (x1 - x3) * (y - y3)) / denom;
  const l3 = 1 - l1 - l2;
  if (l1 < -tol || l2 < -tol || l3 < -tol) return null;

  return l1 * z1 + l2 * z2 + l3 * z3;
}

/** Volume da coluna vertical do triângulo t até a base z=0 (após drop-to-bed): A_xy · zMédio. */
export function columnVolumeToBase(projectedAreaXYmm2: number, meanZrelMm: number): number {
  return projectedAreaXYmm2 * Math.max(0, meanZrelMm);
}

/** Volume da coluna até a superfície logo abaixo: A_xy · (zMédio − zAbaixo), com piso na base. */
export function columnVolumeToSurface(
  projectedAreaXYmm2: number,
  meanZraw: number,
  zBelow: number,
): number {
  return projectedAreaXYmm2 * Math.max(0, meanZraw - zBelow);
}
