// Protocolo tipado de mensagens entre a thread principal e o Web Worker de STL.

import type { MeshMetrics } from '../geometry/types';
import type { SupportParams, SupportResult } from '../engine/support/types';

export interface StlWorkerRequest {
  id: string;
  buffer: ArrayBuffer;
  unitScale: number;
  support: SupportParams;
}

export interface StlWorkerSuccess {
  id: string;
  ok: true;
  positions: Float32Array;
  faceNormals: Float32Array;
  triangleCount: number;
  format: 'binary' | 'ascii';
  metrics: MeshMetrics;
  support: SupportResult;
}

export interface StlWorkerFailure {
  id: string;
  ok: false;
  error: string;
}

export type StlWorkerResponse = StlWorkerSuccess | StlWorkerFailure;
