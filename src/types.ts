// Tipos compartilhados da camada de UI/estado.

import type { MeshMetrics } from './geometry/types';
import type { SupportResult } from './engine/support/types';
import type { PrintSettings } from './engine/estimator/types';

export type FileStatus = 'queued' | 'parsing' | 'ready' | 'error';

export interface StlFile {
  id: string;
  name: string;
  sizeBytes: number;
  status: FileStatus;
  error?: string;
  quantity: number;
  metrics?: MeshMetrics;
  support?: SupportResult;
  /** Overrides de configuração de impressão aplicados sobre as globais. */
  overrides: Partial<PrintSettings>;
  thumbnailDataUrl?: string;
}

/** Configurações efetivas de uma peça = globais + overrides. */
export function effectivePrint(global: PrintSettings, overrides: Partial<PrintSettings>): PrintSettings {
  return { ...global, ...overrides };
}
