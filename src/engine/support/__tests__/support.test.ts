import { describe, it, expect } from 'vitest';
import { computeFaceNormals } from '../../../geometry/stlParser';
import { estimateSupport } from '../estimateSupport';
import { makeBruteForceBelowSampler } from '../supportVolume';
import { isOverhang } from '../detectOverhang';
import { SupportParams } from '../types';

// ---- helpers de malha sintética ----
function quad(z: number, facing: 'up' | 'down', x0 = 0, y0 = 0, x1 = 10, y1 = 10): number[] {
  const A = [x0, y0, z], B = [x1, y0, z], C = [x1, y1, z], D = [x0, y1, z];
  const tris = facing === 'up' ? [A, B, C, A, C, D] : [A, C, B, A, D, C];
  return tris.flat();
}
function mesh(...parts: number[][]): { positions: Float32Array; normals: Float32Array } {
  const positions = new Float32Array(parts.flat());
  return { positions, normals: computeFaceNormals(positions) };
}
const params = (over: Partial<SupportParams> = {}): SupportParams => ({
  overhangAngleDeg: 60,
  supportDensityPct: 17,
  projectMode: 'base',
  materialDensityGcm3: 1.26,
  ...over,
});

describe('isOverhang — convenção de-vertical', () => {
  it('teto plano (nz=-1) é overhang; parede vertical (nz=0) não', () => {
    expect(isOverhang(-1, 60)).toBe(true);
    expect(isOverhang(0, 60)).toBe(false);
  });
  it('face a ~45° da vertical (nz≈-0.707): flagada a 40°, não a 50°', () => {
    const nz = -Math.SQRT1_2; // -0.7071
    expect(isOverhang(nz, 40)).toBe(true); // threshold -sin40=-0.643
    expect(isOverhang(nz, 50)).toBe(false); // threshold -sin50=-0.766
  });
});

describe('estimateSupport — teto plano com piso abaixo', () => {
  it('marca o teto, calcula volume/filamento/massa e needsSupport', () => {
    const { positions, normals } = mesh(quad(0, 'up'), quad(10, 'down'));
    const r = estimateSupport(positions, normals, params());
    expect(r.flaggedFaceCount).toBe(2); // as 2 tris do teto
    expect(r.overhangAreaMm2).toBeCloseTo(100, 3);
    expect(r.supportVolumeEnvelopeCm3).toBeCloseTo(1.0, 4); // 100mm² * 10mm = 1000mm³
    expect(r.supportVolumeFilamentCm3).toBeCloseTo(0.17, 4);
    expect(r.supportMassG).toBeCloseTo(0.17 * 1.26, 4);
    expect(r.needsSupport).toBe(true);
  });
});

describe('estimateSupport — parede vertical não gera suporte', () => {
  it('parede vertical (nz≈0) não é flagada', () => {
    // quad vertical no plano x=0, de z=0 a z=10
    const A = [0, 0, 0], B = [0, 10, 0], C = [0, 10, 10], D = [0, 0, 10];
    const positions = new Float32Array([...A, ...B, ...C, ...A, ...C, ...D]);
    const normals = computeFaceNormals(positions);
    const r = estimateSupport(positions, normals, params());
    expect(r.flaggedFaceCount).toBe(0);
    expect(r.needsSupport).toBe(false);
  });
});

describe('estimateSupport — exclusão da mesa', () => {
  it('teto plano na própria base (z=0) não é flagado', () => {
    const { positions, normals } = mesh(quad(0, 'down'));
    const r = estimateSupport(positions, normals, params());
    expect(r.flaggedFaceCount).toBe(0);
    expect(r.needsSupport).toBe(false);
  });
});

describe('estimateSupport — overhangs empilhados: base superestima vs surface', () => {
  it("modo 'base' conta ambas as prateleiras até a mesa; 'surface' conta a de cima só até a de baixo", () => {
    const geo = mesh(
      quad(0, 'up'), // piso -> minZ=0
      quad(5, 'down'), // prateleira baixa
      quad(15, 'down'), // prateleira alta
    );
    const base = estimateSupport(geo.positions, geo.normals, params({ projectMode: 'base' }));
    const sampler = makeBruteForceBelowSampler(geo.positions);
    const surface = estimateSupport(
      geo.positions,
      geo.normals,
      params({ projectMode: 'surface' }),
      sampler,
    );

    // base: 100*5 + 100*15 = 2000 mm³ = 2.0 cm³
    expect(base.supportVolumeEnvelopeCm3).toBeCloseTo(2.0, 4);
    // surface: 100*(5-0) + 100*(15-5) = 500 + 1000 = 1500 mm³ = 1.5 cm³
    expect(surface.supportVolumeEnvelopeCm3).toBeCloseTo(1.5, 4);
    expect(surface.supportVolumeEnvelopeCm3).toBeLessThan(base.supportVolumeEnvelopeCm3);
    expect(surface.confidence).toBe('medium');
    expect(base.confidence).toBe('low');
  });
});
