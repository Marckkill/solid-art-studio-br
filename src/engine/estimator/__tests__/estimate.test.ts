import { describe, it, expect } from 'vitest';
import { estimatePart, estimateProject } from '../heuristic';
import type { CostSettings, PartInput, PrintSettings } from '../types';
import type { MeshMetrics, Vec3 } from '../../../geometry/types';
import type { SupportResult } from '../../support/types';
import { DEFAULT_COST_SETTINGS, DEFAULT_PRINT_SETTINGS } from '../../../constants/defaults';

function metrics(volumeCm3: number, surfaceAreaMm2: number, size: Vec3): MeshMetrics {
  return {
    volumeMm3: volumeCm3 * 1000,
    volumeCm3,
    volumeReliable: true,
    boundingBox: { min: [0, 0, 0], max: size, sizeMm: size, sizeCm: [size[0] / 10, size[1] / 10, size[2] / 10], centerMm: [size[0] / 2, size[1] / 2, size[2] / 2] },
    surfaceAreaMm2,
    surfaceAreaCm2: surfaceAreaMm2 / 100,
    triangleCount: 12,
    isWatertight: true,
    openEdgeCount: 0,
    nonManifoldEdgeCount: 0,
    degenerateTriangleCount: 0,
    warnings: [],
  };
}

function support(over: Partial<SupportResult> = {}): SupportResult {
  return {
    needsSupport: false,
    overhangAreaMm2: 0,
    overhangAreaCm2: 0,
    supportVolumeEnvelopeCm3: 0,
    supportVolumeFilamentCm3: 0,
    supportMassG: 0,
    flaggedFaceCount: 0,
    faceMask: new Uint8Array(0),
    projectMode: 'surface',
    confidence: 'medium',
    notes: [],
    ...over,
  };
}

function part(id: string, m: MeshMetrics, quantity = 1, s = support()): PartInput {
  return { id, name: id, quantity, metrics: m, support: s };
}

// cubo sólido 20mm = 8 cm³, área 2400 mm²
const cube20 = () => metrics(8, 2400, [20, 20, 20]);
const print: PrintSettings = { ...DEFAULT_PRINT_SETTINGS };
const cost: CostSettings = { ...DEFAULT_COST_SETTINGS };

describe('peso — cubo 20mm PLA', () => {
  it('100% infill → efetivo = sólido → ~10.08 g', () => {
    const r = estimatePart(part('c', cube20()), { ...print, infillPct: 100 }, cost);
    expect(r.effectiveVolumeCm3).toBeCloseTo(8, 5);
    expect(r.partWeightG).toBeCloseTo(8 * 1.26, 4);
  });

  it('0% infill → só casca + top/bottom', () => {
    const r = estimatePart(part('c', cube20()), { ...print, infillPct: 0 }, cost);
    // shell = 2400*(2*0.45)=2160; topBottom = 400*(8*0.2)=640; eff=2800mm³
    expect(r.effectiveVolumeCm3).toBeCloseTo(2.8, 4);
    expect(r.partWeightG).toBeCloseTo(2.8 * 1.26, 4);
  });
});

describe('teto de shell', () => {
  it('placa fina: shell não excede o volume sólido', () => {
    // placa 50x50x0.4 = 1 cm³, área ~ 2*(2500) + perímetro ~ 5080 mm²; shell teórico enorme → capado
    const m = metrics(1, 5080, [50, 50, 0.4]);
    const r = estimatePart(part('p', m), { ...print, infillPct: 20 }, cost);
    expect(r.effectiveVolumeCm3).toBeLessThanOrEqual(1 + 1e-9);
  });
});

describe('tempo (mini-modelo de fatiamento)', () => {
  it('cubo sólido 20mm cai numa faixa realista e respeita o teto de fluxo (MVS)', () => {
    const r = estimatePart(part('c', cube20()), { ...print, infillPct: 100 }, cost);
    // Recalcula pelo mesmo modelo: parede lenta + infill/sólido rápido + overhead por camada.
    const lineCross = print.layerHeightMm * print.wallLineWidthMm; // 0.09
    const shell = r.shellVolumeCm3 * 1000;
    const solidInfill = (r.topBottomVolumeCm3 + r.infillVolumeCm3) * 1000;
    const extrudeTime = shell / lineCross / print.wallSpeedMms + solidInfill / lineCross / print.infillSpeedMms;
    const layerTime = Math.ceil(20 / print.layerHeightMm) * print.perLayerSeconds;
    const expected = (extrudeTime + layerTime) * print.overheadFactor;
    expect(r.timeS).toBeCloseTo(expected, 2);
    // Muito mais lento que o antigo modelo de fluxo puro (que dava ~380s).
    expect(r.timeS).toBeGreaterThan(1200);
    // Não pode ser mais rápido que o teto de fluxo do filamento.
    expect(r.timeS).toBeGreaterThanOrEqual(8000 / print.maxVolumetricSpeed - 1e-6);
  });

  it('modelo dominado por parede (quase sem interior) leva muito mais tempo que o modelo de fluxo puro', () => {
    // ~toda parede: eff ≈ sólido, superfície grande → tempo alto (caso miniatura).
    const mini = metrics(5.2, 40000, [57, 55, 58]);
    const s = support();
    const r = estimatePart(part('m', mini, 1, s), { ...print, infillPct: 15 }, cost);
    const fluxoPuro = (5.16 * 1000) / (21 * 0.5); // ~491s (modelo antigo)
    expect(r.timeS).toBeGreaterThan(fluxoPuro * 3);
  });
});

describe('margem', () => {
  it('total = subtotal * (1 + margem/100)', () => {
    const r = estimatePart(part('c', cube20()), print, { ...cost, marginPct: 30 });
    expect(r.total).toBeCloseTo(r.subtotal * 1.3, 6);
    expect(r.marginAmount).toBeCloseTo(r.subtotal * 0.3, 6);
  });
});

describe('suporte incluído/excluído', () => {
  // envelope 0.5 cm³; densidade de suporte padrão 17% → filamento 0.085 cm³
  const s = support({ needsSupport: true, supportVolumeEnvelopeCm3: 0.5, overhangAreaMm2: 100 });
  it("'on' inclui peso de suporte; 'off' exclui", () => {
    const on = estimatePart(part('c', cube20(), 1, s), { ...print, supportsEnabled: 'on' }, cost);
    const off = estimatePart(part('c', cube20(), 1, s), { ...print, supportsEnabled: 'off' }, cost);
    expect(on.supportVolumeCm3).toBeCloseTo(0.5 * 0.17, 6);
    expect(on.supportWeightG).toBeCloseTo(0.5 * 0.17 * 1.26, 6);
    expect(off.supportWeightG).toBe(0);
    expect(on.totalWeightG).toBeGreaterThan(off.totalWeightG);
  });
  it("'auto' liga quando needsSupport", () => {
    const r = estimatePart(part('c', cube20(), 1, s), { ...print, supportsEnabled: 'auto' }, cost);
    expect(r.supportIncluded).toBe(true);
  });
});

describe('agregação de projeto', () => {
  it('total do projeto == Σ (total por peça × quantidade)', () => {
    const parts = [
      part('a', cube20(), 2),
      part('b', metrics(4, 1500, [15, 15, 18]), 3),
    ];
    const proj = estimateProject(parts, print, { ...cost, marginPct: 15 });
    const sum = proj.parts.reduce((acc, p) => acc + p.result.total * p.quantity, 0);
    expect(proj.total).toBeCloseTo(sum, 6);
    const wSum = proj.parts.reduce((acc, p) => acc + p.result.totalWeightG * p.quantity, 0);
    expect(proj.totalWeightG).toBeCloseTo(wSum, 6);
  });

  it('geometria inválida (volume 0) não quebra o lote', () => {
    const bad = part('bad', metrics(0, 0, [0, 0, 0]));
    const proj = estimateProject([bad, part('ok', cube20())], print, cost);
    expect(proj.parts[0].result.partWeightG).toBe(0);
    expect(proj.parts[0].result.meta.warnings.length).toBeGreaterThan(0);
    expect(proj.parts[1].result.partWeightG).toBeGreaterThan(0);
  });
});
