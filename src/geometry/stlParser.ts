// Parser STL próprio (binário + ASCII) -> ParsedGeometry.
// Normais SEMPRE recalculadas do winding (STL define CCW/outward); as do arquivo são ignoradas.

import { detectStlFormat } from './detectFormat';
import { ParsedGeometry, StlParseError } from './types';

export interface ParseOptions {
  /** Fator de escala aplicado às coordenadas (1 = mm; 25.4 = arquivo em polegadas). */
  unitScale?: number;
}

export function parseStl(buffer: ArrayBuffer, opts: ParseOptions = {}): ParsedGeometry {
  const unitScale = opts.unitScale ?? 1;
  const format = detectStlFormat(buffer);
  if (format === 'binary') return parseBinaryStl(buffer, unitScale);
  const text = new TextDecoder('utf-8', { fatal: false }).decode(buffer);
  return parseAsciiStl(text, unitScale);
}

export function parseBinaryStl(buffer: ArrayBuffer, unitScale = 1): ParsedGeometry {
  if (buffer.byteLength < 84) {
    throw new StlParseError('Arquivo STL binário truncado (menor que 84 bytes).');
  }
  const view = new DataView(buffer);
  const n = view.getUint32(80, true);
  const expected = 84 + n * 50;
  if (buffer.byteLength < expected) {
    throw new StlParseError(
      `STL binário truncado: esperado ${expected} bytes para ${n} triângulos, tem ${buffer.byteLength}.`,
    );
  }

  const positions = new Float32Array(n * 9);
  let off = 84;
  for (let t = 0; t < n; t++) {
    off += 12; // pula a normal armazenada (3 floats) — recalculamos
    for (let v = 0; v < 3; v++) {
      const base = t * 9 + v * 3;
      positions[base] = view.getFloat32(off, true) * unitScale;
      positions[base + 1] = view.getFloat32(off + 4, true) * unitScale;
      positions[base + 2] = view.getFloat32(off + 8, true) * unitScale;
      off += 12;
    }
    off += 2; // pula uint16 attribute byte count
  }

  return { positions, faceNormals: computeFaceNormals(positions), triangleCount: n, format: 'binary' };
}

const VERTEX_RE = /vertex\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)/g;

export function parseAsciiStl(text: string, unitScale = 1): ParsedGeometry {
  const coords: number[] = [];
  let m: RegExpExecArray | null;
  VERTEX_RE.lastIndex = 0;
  while ((m = VERTEX_RE.exec(text)) !== null) {
    coords.push(parseFloat(m[1]) * unitScale, parseFloat(m[2]) * unitScale, parseFloat(m[3]) * unitScale);
  }

  if (coords.length === 0) {
    throw new StlParseError('STL ASCII sem vértices reconhecíveis.');
  }
  if (coords.length % 9 !== 0) {
    throw new StlParseError(
      `STL ASCII com contagem de vértices inconsistente (${coords.length / 3} vértices, não múltiplo de 3).`,
    );
  }

  const positions = new Float32Array(coords);
  const n = positions.length / 9;
  return { positions, faceNormals: computeFaceNormals(positions), triangleCount: n, format: 'ascii' };
}

/** Normal unitária de cada triângulo via cross((v1-v0),(v2-v0)), normalizada. */
export function computeFaceNormals(positions: Float32Array): Float32Array {
  const n = positions.length / 9;
  const normals = new Float32Array(n * 3);
  for (let t = 0; t < n; t++) {
    const p = t * 9;
    const ax = positions[p], ay = positions[p + 1], az = positions[p + 2];
    const bx = positions[p + 3], by = positions[p + 4], bz = positions[p + 5];
    const cx = positions[p + 6], cy = positions[p + 7], cz = positions[p + 8];

    const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
    const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;

    let nx = e1y * e2z - e1z * e2y;
    let ny = e1z * e2x - e1x * e2z;
    let nz = e1x * e2y - e1y * e2x;

    const len = Math.hypot(nx, ny, nz);
    if (len > 0) {
      nx /= len;
      ny /= len;
      nz /= len;
    }
    const o = t * 3;
    normals[o] = nx;
    normals[o + 1] = ny;
    normals[o + 2] = nz;
  }
  return normals;
}
