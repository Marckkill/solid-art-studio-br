import { describe, it, expect } from 'vitest';
import { parseStl, computeFaceNormals } from '../stlParser';
import { detectStlFormat } from '../detectFormat';
import { computeMetrics, computeSignedVolumeMm3 } from '../metrics';
import { makeCubeTriangles, buildBinaryStl, buildAsciiStl, asciiToBuffer } from './stlFixtures';

describe('detectStlFormat', () => {
  it('detecta binário pelo tamanho exato 84 + n*50', () => {
    const buf = buildBinaryStl(makeCubeTriangles(10));
    expect(detectStlFormat(buf)).toBe('binary');
  });

  it('detecta ASCII', () => {
    const buf = asciiToBuffer(buildAsciiStl(makeCubeTriangles(10)));
    expect(detectStlFormat(buf)).toBe('ascii');
  });
});

describe('volume — cubo com resposta exata', () => {
  it('cubo 10mm → volume exatamente 1 cm³ (1000 mm³)', () => {
    const geo = parseStl(buildBinaryStl(makeCubeTriangles(10)));
    const m = computeMetrics(geo);
    expect(m.volumeMm3).toBeCloseTo(1000, 3);
    expect(m.volumeCm3).toBeCloseTo(1, 6);
    expect(m.boundingBox.sizeMm).toEqual([10, 10, 10]);
    expect(m.isWatertight).toBe(true);
    expect(m.volumeReliable).toBe(true);
    expect(m.surfaceAreaMm2).toBeCloseTo(600, 3); // 6 faces * 100 mm²
  });

  it('cubo 20mm → 8 cm³', () => {
    const geo = parseStl(buildBinaryStl(makeCubeTriangles(20)));
    expect(computeMetrics(geo).volumeCm3).toBeCloseTo(8, 6);
  });
});

describe('paridade ASCII vs binário', () => {
  it('mesmo cubo em ASCII e binário → métricas idênticas', () => {
    const tris = makeCubeTriangles(15, [3, -4, 2]);
    const bin = computeMetrics(parseStl(buildBinaryStl(tris)));
    const asc = computeMetrics(parseStl(asciiToBuffer(buildAsciiStl(tris))));
    expect(asc.volumeCm3).toBeCloseTo(bin.volumeCm3, 5);
    expect(asc.surfaceAreaMm2).toBeCloseTo(bin.surfaceAreaMm2, 3);
    expect(asc.triangleCount).toBe(bin.triangleCount);
    expect(asc.isWatertight).toBe(bin.isWatertight);
  });
});

describe('invariância de winding', () => {
  it('inverter a ordem dos vértices não muda |volume|', () => {
    const tris = makeCubeTriangles(10);
    // inverte o winding de cada triângulo (troca v1 e v2)
    const flipped = new Float32Array(tris.length);
    const n = tris.length / 9;
    for (let t = 0; t < n; t++) {
      const p = t * 9;
      for (let i = 0; i < 3; i++) flipped[p + i] = tris[p + i]; // v0
      for (let i = 0; i < 3; i++) flipped[p + 3 + i] = tris[p + 6 + i]; // v2 -> v1
      for (let i = 0; i < 3; i++) flipped[p + 6 + i] = tris[p + 3 + i]; // v1 -> v2
    }
    expect(computeSignedVolumeMm3(flipped)).toBeCloseTo(1000, 3);
  });
});

describe('malha aberta', () => {
  it('cubo sem a tampa → não estanque, arestas abertas, volume não confiável', () => {
    const geo = parseStl(buildBinaryStl(makeCubeTriangles(10, [0, 0, 0], true)));
    const m = computeMetrics(geo);
    expect(m.triangleCount).toBe(10);
    expect(m.isWatertight).toBe(false);
    expect(m.volumeReliable).toBe(false);
    expect(m.openEdgeCount).toBeGreaterThan(0);
    expect(m.warnings.length).toBeGreaterThan(0);
  });
});

describe('normais recalculadas', () => {
  it('face de baixo do cubo (z=0) aponta para -Z', () => {
    const tris = makeCubeTriangles(10);
    const normals = computeFaceNormals(tris);
    // triângulo 0 é a face de baixo (bottom, -z)
    expect(normals[0]).toBeCloseTo(0, 6);
    expect(normals[1]).toBeCloseTo(0, 6);
    expect(normals[2]).toBeCloseTo(-1, 6);
  });
});
