// Métricas de malha: volume assinado (teorema da divergência), bounding box, área, watertight.
// Acumulação sempre em double (JS number), mesmo lendo Float32Array.

import { BBox, MeshMetrics, ParsedGeometry, Vec3 } from './types';

/** Volume assinado em mm³ = |Σ (v0 · (v1 × v2)) / 6|. Exato para malhas fechadas. */
export function computeSignedVolumeMm3(positions: Float32Array): number {
  const n = positions.length / 9;
  let vol = 0;
  for (let t = 0; t < n; t++) {
    const p = t * 9;
    const ax = positions[p], ay = positions[p + 1], az = positions[p + 2];
    const bx = positions[p + 3], by = positions[p + 4], bz = positions[p + 5];
    const cx = positions[p + 6], cy = positions[p + 7], cz = positions[p + 8];
    // v0 · (v1 × v2)
    vol +=
      ax * (by * cz - bz * cy) +
      ay * (bz * cx - bx * cz) +
      az * (bx * cy - by * cx);
  }
  return Math.abs(vol / 6);
}

export function computeBoundingBox(positions: Float32Array): BBox {
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i], y = positions[i + 1], z = positions[i + 2];
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
  }
  const min: Vec3 = [minX, minY, minZ];
  const max: Vec3 = [maxX, maxY, maxZ];
  const sizeMm: Vec3 = [maxX - minX, maxY - minY, maxZ - minZ];
  return {
    min,
    max,
    sizeMm,
    sizeCm: [sizeMm[0] / 10, sizeMm[1] / 10, sizeMm[2] / 10],
    centerMm: [(minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2],
  };
}

/** Área de superfície em mm² = Σ 0.5·|(v1-v0) × (v2-v0)|. */
export function computeSurfaceAreaMm2(positions: Float32Array): number {
  const n = positions.length / 9;
  let area = 0;
  for (let t = 0; t < n; t++) {
    const p = t * 9;
    const ax = positions[p], ay = positions[p + 1], az = positions[p + 2];
    const bx = positions[p + 3], by = positions[p + 4], bz = positions[p + 5];
    const cx = positions[p + 6], cy = positions[p + 7], cz = positions[p + 8];
    const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
    const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
    const crx = e1y * e2z - e1z * e2y;
    const cry = e1z * e2x - e1x * e2z;
    const crz = e1x * e2y - e1y * e2x;
    area += 0.5 * Math.hypot(crx, cry, crz);
  }
  return area;
}

export interface WatertightResult {
  isWatertight: boolean;
  openEdgeCount: number;
  nonManifoldEdgeCount: number;
  degenerateTriangleCount: number;
}

/**
 * Solda vértices por quantização (STL não compartilha vértices) e verifica paridade de arestas:
 * malha fechada 2-manifold ⇒ toda aresta é usada por exatamente 2 triângulos.
 */
export function checkWatertight(positions: Float32Array, maxDimMm: number): WatertightResult {
  const n = positions.length / 9;
  const q = Math.max(1e-4, maxDimMm * 1e-6);

  const vertexIds = new Map<string, number>();
  let nextId = 0;
  const idOf = (x: number, y: number, z: number): number => {
    const key = `${Math.round(x / q)}_${Math.round(y / q)}_${Math.round(z / q)}`;
    let id = vertexIds.get(key);
    if (id === undefined) {
      id = nextId++;
      vertexIds.set(key, id);
    }
    return id;
  };

  const edgeCounts = new Map<string, number>();
  const bumpEdge = (a: number, b: number) => {
    const key = a < b ? `${a}_${b}` : `${b}_${a}`;
    edgeCounts.set(key, (edgeCounts.get(key) ?? 0) + 1);
  };

  let degenerate = 0;
  for (let t = 0; t < n; t++) {
    const p = t * 9;
    const ia = idOf(positions[p], positions[p + 1], positions[p + 2]);
    const ib = idOf(positions[p + 3], positions[p + 4], positions[p + 5]);
    const ic = idOf(positions[p + 6], positions[p + 7], positions[p + 8]);
    if (ia === ib || ib === ic || ia === ic) {
      degenerate++;
      continue; // triângulo degenerado — não contribui para a topologia
    }
    bumpEdge(ia, ib);
    bumpEdge(ib, ic);
    bumpEdge(ic, ia);
  }

  let openEdges = 0;
  let nonManifold = 0;
  for (const count of edgeCounts.values()) {
    if (count === 1) openEdges++;
    else if (count > 2) nonManifold++;
  }

  return {
    isWatertight: openEdges === 0 && nonManifold === 0,
    openEdgeCount: openEdges,
    nonManifoldEdgeCount: nonManifold,
    degenerateTriangleCount: degenerate,
  };
}

export function computeMetrics(geo: ParsedGeometry): MeshMetrics {
  const { positions } = geo;
  const boundingBox = computeBoundingBox(positions);
  const maxDim = Math.max(boundingBox.sizeMm[0], boundingBox.sizeMm[1], boundingBox.sizeMm[2]);

  const volumeMm3 = computeSignedVolumeMm3(positions);
  const surfaceAreaMm2 = computeSurfaceAreaMm2(positions);
  const wt = checkWatertight(positions, maxDim);

  const warnings: string[] = [];
  if (!wt.isWatertight) {
    warnings.push(
      `Malha não estanque (${wt.openEdgeCount} arestas abertas` +
        (wt.nonManifoldEdgeCount ? `, ${wt.nonManifoldEdgeCount} não-manifold` : '') +
        ') — volume e peso são aproximados.',
    );
  }
  if (wt.degenerateTriangleCount > 0) {
    warnings.push(`${wt.degenerateTriangleCount} triângulo(s) degenerado(s) ignorado(s).`);
  }
  if (maxDim > 0 && maxDim < 1) {
    warnings.push('Peça muito pequena (<1 mm) — verifique se a unidade do STL é milímetros.');
  }
  if (maxDim > 1000) {
    warnings.push('Peça muito grande (>1 m) — verifique se a unidade do STL é milímetros.');
  }

  return {
    volumeMm3,
    volumeCm3: volumeMm3 / 1000,
    volumeReliable: wt.isWatertight,
    boundingBox,
    surfaceAreaMm2,
    surfaceAreaCm2: surfaceAreaMm2 / 100,
    triangleCount: geo.triangleCount,
    isWatertight: wt.isWatertight,
    openEdgeCount: wt.openEdgeCount,
    nonManifoldEdgeCount: wt.nonManifoldEdgeCount,
    degenerateTriangleCount: wt.degenerateTriangleCount,
    warnings,
  };
}
