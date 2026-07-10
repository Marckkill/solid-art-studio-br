// Detecção binário vs ASCII. O teste de TAMANHO é autoritativo (a palavra "solid" não é confiável:
// alguns arquivos binários começam com "solid" no header de 80 bytes).

/**
 * Layout binário: 80 bytes header | uint32 LE contagem | contagem × 50 bytes.
 * Tamanho esperado = 84 + n*50. Se bater exatamente → binário (definitivo).
 * Senão, fallback: se começa com "solid" e contém "facet" → ASCII; caso contrário, binário.
 */
export function detectStlFormat(buffer: ArrayBuffer): 'binary' | 'ascii' {
  if (buffer.byteLength < 84) return 'ascii'; // pequeno demais para binário válido

  const view = new DataView(buffer);
  const nTri = view.getUint32(80, true);
  const expected = 84 + nTri * 50;
  if (expected === buffer.byteLength) return 'binary';

  const head = new TextDecoder('utf-8', { fatal: false })
    .decode(new Uint8Array(buffer, 0, Math.min(buffer.byteLength, 512)))
    .trimStart()
    .toLowerCase();

  if (head.startsWith('solid') && head.includes('facet')) return 'ascii';
  return 'binary'; // confia na estrutura de bytes sobre a keyword
}
