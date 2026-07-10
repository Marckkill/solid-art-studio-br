// Contratos geométricos — buffer canônico compartilhado entre parser, visualizador e motor de suportes.
// Unidades: STL é assumido em MILÍMETROS. Volume em cm³ (÷1000), área em cm² (÷100), dimensões mm/cm.

export type Vec3 = [number, number, number];

/**
 * Geometria já parseada: triângulos não-indexados (9 floats/triângulo) + normais de face
 * RECALCULADAS do winding (as normais do arquivo não são confiáveis). Fonte única de verdade.
 */
export interface ParsedGeometry {
  /** XYZ plano, 9 floats por triângulo (3 vértices × 3 coords). length = triangleCount*9. Unidade: mm. */
  positions: Float32Array;
  /** Normal de face unitária recalculada, 3 floats por triângulo. length = triangleCount*3. */
  faceNormals: Float32Array;
  triangleCount: number;
  format: 'binary' | 'ascii';
}

export interface BBox {
  min: Vec3;
  max: Vec3;
  sizeMm: Vec3; // max - min
  sizeCm: Vec3; // sizeMm / 10
  centerMm: Vec3;
}

export interface MeshMetrics {
  volumeMm3: number;
  volumeCm3: number; // volumeMm3 / 1000 (valor absoluto)
  /** false quando a malha não é estanque (watertight) — o peso então é aproximado. */
  volumeReliable: boolean;
  boundingBox: BBox;
  surfaceAreaMm2: number;
  surfaceAreaCm2: number; // surfaceAreaMm2 / 100
  triangleCount: number;
  isWatertight: boolean;
  openEdgeCount: number;
  nonManifoldEdgeCount: number;
  degenerateTriangleCount: number;
  warnings: string[];
}

/** Erro tipado para falhas de parsing — permite mostrar o erro por arquivo sem abortar o lote. */
export class StlParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StlParseError';
  }
}
