// Wrapper que escolhe o amostrador (BVH no modo 'surface') e chama estimateSupport.
// Usado tanto no Web Worker quanto na recomputação na thread principal (three disponível em ambos).

import { estimateSupport } from './estimateSupport';
import { makeBvhBelowSampler } from './bvhSampler';
import type { SupportParams, SupportResult } from './types';

export function estimateSupportSmart(
  positions: Float32Array,
  faceNormals: Float32Array,
  params: SupportParams,
): SupportResult {
  const sampler = params.projectMode === 'surface' ? makeBvhBelowSampler(positions) : undefined;
  return estimateSupport(positions, faceNormals, params, sampler);
}
