// Primitivas puras de detecção de overhang e geometria por triângulo.

/** Limiar sobre normal.z: face é overhang quando nz < -sin(ângulo de-vertical). */
export function overhangThreshold(overhangAngleDeg: number): number {
  return -Math.sin((overhangAngleDeg * Math.PI) / 180);
}

/** true se a face (com normal.z = nz) precisa de suporte para o dado ângulo (de-vertical). */
export function isOverhang(nz: number, overhangAngleDeg: number): boolean {
  return nz < overhangThreshold(overhangAngleDeg);
}

/** Área verdadeira do triângulo t (mm²). positions = 9 floats/triângulo. */
export function triAreaMm2(positions: Float32Array, t: number): number {
  const p = t * 9;
  const e1x = positions[p + 3] - positions[p], e1y = positions[p + 4] - positions[p + 1], e1z = positions[p + 5] - positions[p + 2];
  const e2x = positions[p + 6] - positions[p], e2y = positions[p + 7] - positions[p + 1], e2z = positions[p + 8] - positions[p + 2];
  const crx = e1y * e2z - e1z * e2y;
  const cry = e1z * e2x - e1x * e2z;
  const crz = e1x * e2y - e1y * e2x;
  return 0.5 * Math.hypot(crx, cry, crz);
}

/** Área projetada no plano XY (sombra) do triângulo t (mm²) = 0.5·|cross 2D|. */
export function projectedAreaXY(positions: Float32Array, t: number): number {
  const p = t * 9;
  const x0 = positions[p], y0 = positions[p + 1];
  const x1 = positions[p + 3], y1 = positions[p + 4];
  const x2 = positions[p + 6], y2 = positions[p + 7];
  return 0.5 * Math.abs((x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0));
}

export function triCentroidZ(positions: Float32Array, t: number): number {
  const p = t * 9;
  return (positions[p + 2] + positions[p + 5] + positions[p + 8]) / 3;
}

export function triCentroidXY(positions: Float32Array, t: number): [number, number] {
  const p = t * 9;
  return [
    (positions[p] + positions[p + 3] + positions[p + 6]) / 3,
    (positions[p + 1] + positions[p + 4] + positions[p + 7]) / 3,
  ];
}

export function triMaxZ(positions: Float32Array, t: number): number {
  const p = t * 9;
  return Math.max(positions[p + 2], positions[p + 5], positions[p + 8]);
}
