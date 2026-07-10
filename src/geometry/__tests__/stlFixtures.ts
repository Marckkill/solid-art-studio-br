// Geradores de STL de referência para testes (respostas exatas conhecidas).

import { Vec3 } from '../types';

/**
 * Cubo alinhado aos eixos, aresta `s`, canto mínimo em `origin`. 12 triângulos com winding
 * CCW/outward correto. Volume exato = s³. Se `omitTop`, remove a face de cima (malha aberta).
 */
export function makeCubeTriangles(s: number, origin: Vec3 = [0, 0, 0], omitTop = false): Float32Array {
  const [ox, oy, oz] = origin;
  // 8 cantos
  const c: Vec3[] = [
    [ox, oy, oz], // 0
    [ox + s, oy, oz], // 1
    [ox + s, oy + s, oz], // 2
    [ox, oy + s, oz], // 3
    [ox, oy, oz + s], // 4
    [ox + s, oy, oz + s], // 5
    [ox + s, oy + s, oz + s], // 6
    [ox, oy + s, oz + s], // 7
  ];
  const tris: number[][] = [
    // bottom (-z)
    [0, 3, 2], [0, 2, 1],
    // front (-y)
    [0, 1, 5], [0, 5, 4],
    // back (+y)
    [3, 7, 6], [3, 6, 2],
    // left (-x)
    [0, 4, 7], [0, 7, 3],
    // right (+x)
    [1, 2, 6], [1, 6, 5],
  ];
  if (!omitTop) {
    // top (+z)
    tris.push([4, 5, 6], [4, 6, 7]);
  }

  const out = new Float32Array(tris.length * 9);
  let k = 0;
  for (const [a, b, d] of tris) {
    out.set(c[a], k); k += 3;
    out.set(c[b], k); k += 3;
    out.set(c[d], k); k += 3;
  }
  return out;
}

/** Serializa positions (9 floats/tri) num STL BINÁRIO. Normais gravadas como 0 (parser recalcula). */
export function buildBinaryStl(positions: Float32Array): ArrayBuffer {
  const n = positions.length / 9;
  const buffer = new ArrayBuffer(84 + n * 50);
  const view = new DataView(buffer);
  view.setUint32(80, n, true);
  let off = 84;
  for (let t = 0; t < n; t++) {
    off += 12; // normal 0,0,0
    for (let v = 0; v < 3; v++) {
      const base = t * 9 + v * 3;
      view.setFloat32(off, positions[base], true);
      view.setFloat32(off + 4, positions[base + 1], true);
      view.setFloat32(off + 8, positions[base + 2], true);
      off += 12;
    }
    off += 2; // attribute byte count
  }
  return buffer;
}

/** Serializa positions num STL ASCII. */
export function buildAsciiStl(positions: Float32Array, name = 'test'): string {
  const n = positions.length / 9;
  const lines: string[] = [`solid ${name}`];
  for (let t = 0; t < n; t++) {
    lines.push('  facet normal 0 0 0');
    lines.push('    outer loop');
    for (let v = 0; v < 3; v++) {
      const base = t * 9 + v * 3;
      lines.push(`      vertex ${positions[base]} ${positions[base + 1]} ${positions[base + 2]}`);
    }
    lines.push('    endloop');
    lines.push('  endfacet');
  }
  lines.push(`endsolid ${name}`);
  return lines.join('\n');
}

/** Converte string ASCII para ArrayBuffer (UTF-8). */
export function asciiToBuffer(text: string): ArrayBuffer {
  const bytes = new TextEncoder().encode(text);
  // Copia para um ArrayBuffer novo (evita SharedArrayBuffer / offsets).
  const buf = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buf).set(bytes);
  return buf;
}
