// Web Worker: parse próprio + métricas + estimativa de suporte (com BVH no modo 'surface').
// Roda fora da thread principal para não travar a UI com STLs grandes.

import { parseStl } from '../geometry/stlParser';
import { computeMetrics } from '../geometry/metrics';
import { estimateSupportSmart } from '../engine/support/estimateSupportSmart';
import type { StlWorkerRequest, StlWorkerResponse } from './protocol';

self.onmessage = (e: MessageEvent<StlWorkerRequest>) => {
  const { id, buffer, unitScale, support: supportParams } = e.data;
  try {
    const geo = parseStl(buffer, { unitScale });
    const metrics = computeMetrics(geo);
    const support = estimateSupportSmart(geo.positions, geo.faceNormals, supportParams);

    const response: StlWorkerResponse = {
      id,
      ok: true,
      positions: geo.positions,
      faceNormals: geo.faceNormals,
      triangleCount: geo.triangleCount,
      format: geo.format,
      metrics,
      support,
    };
    // Transfere os buffers grandes (zero-copy).
    self.postMessage(response, [geo.positions.buffer, geo.faceNormals.buffer, support.faceMask.buffer]);
  } catch (err) {
    const response: StlWorkerResponse = {
      id,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
    self.postMessage(response);
  }
};
