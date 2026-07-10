// Cliente do worker de STL: pool de workers + API baseada em Promise.

import type { SupportParams } from '../engine/support/types';
import type { StlWorkerRequest, StlWorkerResponse, StlWorkerSuccess } from './protocol';

const POOL_SIZE = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1));

interface Job {
  id: string;
  buffer: ArrayBuffer;
  unitScale: number;
  supportParams: SupportParams;
  resolve: (r: StlWorkerSuccess) => void;
  reject: (e: Error) => void;
}

interface Slot {
  worker: Worker;
  currentId: string | null;
}

let idCounter = 0;
const slots: Slot[] = [];
const queue: Job[] = [];
const pending = new Map<string, Job>();

function ensurePool(): void {
  if (slots.length) return;
  for (let i = 0; i < POOL_SIZE; i++) {
    const worker = new Worker(new URL('./stl.worker.ts', import.meta.url), { type: 'module' });
    const slot: Slot = { worker, currentId: null };
    worker.onmessage = (e: MessageEvent<StlWorkerResponse>) => handleMessage(slot, e.data);
    worker.onerror = (e) => handleError(slot, e.message || 'Erro no worker de STL');
    slots.push(slot);
  }
}

function dispatch(slot: Slot, job: Job): void {
  slot.currentId = job.id;
  pending.set(job.id, job);
  const req: StlWorkerRequest = {
    id: job.id,
    buffer: job.buffer,
    unitScale: job.unitScale,
    support: job.supportParams,
  };
  slot.worker.postMessage(req, [job.buffer]);
}

function pumpNext(slot: Slot): void {
  const next = queue.shift();
  if (next) dispatch(slot, next);
}

function handleMessage(slot: Slot, data: StlWorkerResponse): void {
  const job = pending.get(data.id);
  pending.delete(data.id);
  slot.currentId = null;
  if (job) {
    if (data.ok) job.resolve(data);
    else job.reject(new Error(data.error));
  }
  pumpNext(slot);
}

function handleError(slot: Slot, message: string): void {
  if (slot.currentId) {
    const job = pending.get(slot.currentId);
    pending.delete(slot.currentId);
    slot.currentId = null;
    if (job) job.reject(new Error(message));
  }
  pumpNext(slot);
}

/**
 * Parseia + calcula métricas + estima suporte de um STL num worker.
 * `buffer` é transferido (não use após a chamada).
 */
export function parseStlInWorker(
  buffer: ArrayBuffer,
  unitScale: number,
  supportParams: SupportParams,
): Promise<StlWorkerSuccess> {
  return new Promise((resolve, reject) => {
    ensurePool();
    const id = `stl_${++idCounter}`;
    const job: Job = { id, buffer, unitScale, supportParams, resolve, reject };
    const free = slots.find((s) => s.currentId === null);
    if (free) dispatch(free, job);
    else queue.push(job);
  });
}
