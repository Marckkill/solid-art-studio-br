// Registro NÃO reativo de geometrias pesadas (BufferGeometry + faceMask). Fora do estado zustand
// para não serializar/clonar buffers grandes. Deve ser limpo manualmente ao remover um arquivo.

import * as THREE from 'three';

export interface GeometryEntry {
  geometry: THREE.BufferGeometry;
  triangleCount: number;
  /** Buffers crus mantidos para recalcular suportes quando ângulo/modo mudam. */
  positions: Float32Array;
  faceNormals: Float32Array;
}

const registry = new Map<string, GeometryEntry>();

/** Cria a BufferGeometry a partir dos buffers do worker (sem re-parse) e registra. */
export function setGeometry(
  id: string,
  positions: Float32Array,
  faceNormals: Float32Array,
  triangleCount: number,
): void {
  disposeGeometry(id);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  // Normais por-face expandidas para por-vértice (mesma normal nos 3 vértices do triângulo).
  geometry.setAttribute('normal', expandFaceNormals(faceNormals, triangleCount));
  geometry.computeBoundingSphere();
  registry.set(id, { geometry, triangleCount, positions, faceNormals });
}

export function getGeometry(id: string): GeometryEntry | undefined {
  return registry.get(id);
}

export function disposeGeometry(id: string): void {
  const entry = registry.get(id);
  if (entry) {
    entry.geometry.dispose();
    registry.delete(id);
  }
}

export function disposeAll(): void {
  for (const id of [...registry.keys()]) disposeGeometry(id);
}

function expandFaceNormals(faceNormals: Float32Array, triangleCount: number): THREE.BufferAttribute {
  const out = new Float32Array(triangleCount * 9);
  for (let t = 0; t < triangleCount; t++) {
    const nx = faceNormals[t * 3];
    const ny = faceNormals[t * 3 + 1];
    const nz = faceNormals[t * 3 + 2];
    for (let v = 0; v < 3; v++) {
      const o = t * 9 + v * 3;
      out[o] = nx;
      out[o + 1] = ny;
      out[o + 2] = nz;
    }
  }
  return new THREE.BufferAttribute(out, 3);
}
