// Derivação de custos: roda o motor puro por peça (com overrides) e agrega o total do projeto.

import { useMemo } from 'react';
import { estimatePart } from '../engine/estimator/heuristic';
import type { CostSettings, EstimateResult, HourMin, PrintSettings } from '../engine/estimator/types';
import { effectivePrint, type StlFile } from '../types';
import { useAppStore } from './useAppStore';

export interface PartRow {
  id: string;
  name: string;
  quantity: number;
  ready: boolean;
  status: StlFile['status'];
  result?: EstimateResult;
}

export interface ProjectComputed {
  rows: PartRow[];
  readyCount: number;
  totalPartWeightG: number;
  totalSupportWeightG: number;
  totalWeightG: number;
  totalTimeS: number;
  totalTime: HourMin;
  totalEnergyKwh: number;
  materialCost: number;
  energyCost: number;
  machineCost: number;
  subtotal: number;
  marginPct: number;
  marginAmount: number;
  total: number;
}

function toHourMin(timeS: number): HourMin {
  const totalMin = Math.round(timeS / 60);
  return { hours: Math.floor(totalMin / 60), minutes: totalMin % 60 };
}

export function computeProject(
  files: Record<string, StlFile>,
  order: string[],
  print: PrintSettings,
  cost: CostSettings,
): ProjectComputed {
  const rows: PartRow[] = [];
  let partW = 0, supW = 0, timeS = 0, energy = 0, matC = 0, eneC = 0, macC = 0, ready = 0;

  for (const id of order) {
    const file = files[id];
    if (!file) continue;
    if (file.status !== 'ready' || !file.metrics || !file.support) {
      rows.push({ id, name: file?.name ?? id, quantity: file?.quantity ?? 1, ready: false, status: file?.status ?? 'queued' });
      continue;
    }
    const effPrint = effectivePrint(print, file.overrides);
    const result = estimatePart(
      { id, name: file.name, quantity: file.quantity, metrics: file.metrics, support: file.support },
      effPrint,
      cost,
    );
    rows.push({ id, name: file.name, quantity: file.quantity, ready: true, status: 'ready', result });

    const q = file.quantity;
    ready += 1;
    partW += result.partWeightG * q;
    supW += result.supportWeightG * q;
    timeS += result.timeS * q;
    energy += result.energyKwh * q;
    matC += result.materialCost * q;
    eneC += result.energyCost * q;
    macC += result.machineCost * q;
  }

  const subtotal = matC + eneC + macC;
  const marginAmount = subtotal * (cost.marginPct / 100);

  return {
    rows,
    readyCount: ready,
    totalPartWeightG: partW,
    totalSupportWeightG: supW,
    totalWeightG: partW + supW,
    totalTimeS: timeS,
    totalTime: toHourMin(timeS),
    totalEnergyKwh: energy,
    materialCost: matC,
    energyCost: eneC,
    machineCost: macC,
    subtotal,
    marginPct: cost.marginPct,
    marginAmount,
    total: subtotal + marginAmount,
  };
}

/** Hook memoizado: recalcula quando arquivos/ordem/configurações mudam. */
export function useProjectEstimate(): ProjectComputed {
  const files = useAppStore((s) => s.files);
  const order = useAppStore((s) => s.order);
  const print = useAppStore((s) => s.print);
  const cost = useAppStore((s) => s.cost);
  return useMemo(() => computeProject(files, order, print, cost), [files, order, print, cost]);
}
