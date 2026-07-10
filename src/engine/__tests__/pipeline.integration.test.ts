// Integração end-to-end do caminho de runtime do worker: parse -> métricas -> suporte (BVH 'surface')
// -> custo. Cobre o bvhSampler (three-mesh-bvh) real, que os testes unitários (força-bruta) não tocam.

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { parseStl, computeFaceNormals } from '../../geometry/stlParser';
import { computeMetrics } from '../../geometry/metrics';
import { estimateSupportSmart } from '../support/estimateSupportSmart';
import { estimatePart } from '../estimator/heuristic';
import type { PartInput } from '../estimator/types';
import type { ParsedGeometry } from '../../geometry/types';
import type { SupportParams } from '../support/types';
import { DEFAULT_COST_SETTINGS, DEFAULT_PRINT_SETTINGS } from '../../constants/defaults';
import { makeCubeTriangles, buildBinaryStl } from '../../geometry/__tests__/stlFixtures';

const supportParams: SupportParams = {
  overhangAngleDeg: 60,
  supportDensityPct: 17,
  projectMode: 'surface',
  materialDensityGcm3: 1.26,
};

describe('pipeline completo — cubo 20mm (sem overhang)', () => {
  it('parse binário → métricas → suporte → custo coerentes', () => {
    const geo = parseStl(buildBinaryStl(makeCubeTriangles(20)));
    const metrics = computeMetrics(geo);
    const support = estimateSupportSmart(geo.positions, geo.faceNormals, supportParams);

    expect(metrics.volumeCm3).toBeCloseTo(8, 5);
    expect(metrics.isWatertight).toBe(true);
    // cubo: topo aponta pra cima, base na mesa → nenhum overhang
    expect(support.flaggedFaceCount).toBe(0);
    expect(support.needsSupport).toBe(false);

    const part: PartInput = { id: 'c', name: 'cube', quantity: 1, metrics, support };
    const r = estimatePart(part, DEFAULT_PRINT_SETTINGS, { ...DEFAULT_COST_SETTINGS, marginPct: 0 });
    // 15% infill + casca → peso entre casca-só e sólido
    expect(r.partWeightG).toBeGreaterThan(0);
    expect(r.partWeightG).toBeLessThan(8 * 1.26);
    expect(r.supportWeightG).toBe(0);
    expect(r.timeS).toBeGreaterThan(0);
    expect(r.total).toBeGreaterThan(0);
    // margem default 0 → total == subtotal
    expect(r.total).toBeCloseTo(r.subtotal, 6);
  });
});

describe('pipeline completo — esfera (overhang na base, modo surface via BVH)', () => {
  it('detecta suportes e o BVH roda em node', () => {
    const sphere = new THREE.SphereGeometry(15, 48, 32).toNonIndexed();
    const positions = sphere.attributes.position.array as Float32Array;
    const geo: ParsedGeometry = {
      positions,
      faceNormals: computeFaceNormals(positions),
      triangleCount: positions.length / 9,
      format: 'binary',
    };
    const metrics = computeMetrics(geo);
    // volume da esfera ≈ (4/3)πr³ = 14.14 cm³ (tesselação subestima um pouco)
    expect(metrics.volumeCm3).toBeGreaterThan(13);
    expect(metrics.volumeCm3).toBeLessThan(14.2);

    const surface = estimateSupportSmart(geo.positions, geo.faceNormals, supportParams);
    expect(surface.flaggedFaceCount).toBeGreaterThan(0);
    expect(surface.needsSupport).toBe(true);
    expect(surface.supportVolumeEnvelopeCm3).toBeGreaterThan(0);
    expect(surface.confidence).toBe('medium');

    // modo 'base' deve dar envelope >= 'surface' (projeta mais longe, até a mesa)
    const base = estimateSupportSmart(geo.positions, geo.faceNormals, { ...supportParams, projectMode: 'base' });
    expect(base.supportVolumeEnvelopeCm3).toBeGreaterThanOrEqual(surface.supportVolumeEnvelopeCm3 - 1e-6);

    const part: PartInput = { id: 's', name: 'sphere', quantity: 1, metrics, support: surface };
    const r = estimatePart(part, { ...DEFAULT_PRINT_SETTINGS, supportsEnabled: 'auto' }, DEFAULT_COST_SETTINGS);
    expect(r.supportIncluded).toBe(true);
    expect(r.supportWeightG).toBeGreaterThan(0);
  });
});
