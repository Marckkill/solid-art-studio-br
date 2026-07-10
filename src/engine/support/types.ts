// Tipos e defaults do motor de suportes (heurística de overhang).

export interface SupportParams {
  /** Ângulo de overhang medido a partir da VERTICAL. Default 60° == threshold 30° do Bambu (horizontal). */
  overhangAngleDeg: number;
  /** Densidade do corpo de suporte (fração do envelope vira filamento). Default 17%. */
  supportDensityPct: number;
  /** 'base' = projeta até z=0 (rápido, superestima); 'surface' = até a superfície mais próxima abaixo (BVH). */
  projectMode: 'base' | 'surface';
  /** Densidade do material (g/cm³) para converter volume de filamento em massa. */
  materialDensityGcm3: number;
  /** Área mínima de overhang (mm²) para considerar que precisa de suporte. Default 5. */
  minOverhangAreaMm2?: number;
  /** Faces cujo topo está a ≤ este valor da base são consideradas "apoiadas na mesa". Default 0.05 mm. */
  plateEpsilonMm?: number;
}

export interface SupportResult {
  needsSupport: boolean;
  overhangAreaMm2: number;
  overhangAreaCm2: number;
  /** Volume geométrico sob os overhangs (antes da densidade). */
  supportVolumeEnvelopeCm3: number;
  /** Volume real de filamento (após supportDensityPct) — é o que o motor de custo consome. */
  supportVolumeFilamentCm3: number;
  supportMassG: number;
  flaggedFaceCount: number;
  /** Máscara por triângulo (1 = overhang) para o realce no visualizador. */
  faceMask: Uint8Array;
  projectMode: 'base' | 'surface';
  confidence: 'low' | 'medium';
  notes: string[];
}

/**
 * Amostrador de "superfície abaixo": dado um ponto (x,y) e um z de partida, retorna o maior z de
 * superfície da malha estritamente abaixo de zFrom, ou -Infinity se não houver nenhuma.
 * Implementações: força-bruta (testes) ou three-mesh-bvh (worker).
 */
export type BelowSampler = (x: number, y: number, zFrom: number) => number;

export const DEFAULT_SUPPORT_PARAMS: Omit<SupportParams, 'materialDensityGcm3'> = {
  overhangAngleDeg: 60,
  supportDensityPct: 17,
  projectMode: 'surface',
  minOverhangAreaMm2: 5,
  plateEpsilonMm: 0.05,
};
