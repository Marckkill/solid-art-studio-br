// Store global (zustand): arquivos, configurações globais + overrides, UI. Geometrias pesadas ficam
// no geometryRegistry (não reativo). Resultados de custo são derivados via seletor (motor puro).

import { create } from 'zustand';
import { parseStlInWorker } from '../workers/stlClient';
import { disposeAll, disposeGeometry, getGeometry, setGeometry } from './geometryRegistry';
import { estimateSupportSmart } from '../engine/support/estimateSupportSmart';
import type { SupportParams } from '../engine/support/types';
import type { CostSettings, PrintSettings } from '../engine/estimator/types';
import {
  DEFAULT_COST_SETTINGS,
  DEFAULT_PRINT_SETTINGS,
  applyFilament,
  applyPrinter,
  applyQuality,
} from '../constants/defaults';
import type { BambuPrinterKey } from '../constants/printers';
import type { BambuQualityKey } from '../constants/qualityPresets';
import type { BambuFilamentKey } from '../constants/filaments';
import { effectivePrint, type StlFile } from '../types';

let idCounter = 0;
const uid = () => `f${++idCounter}`;

/** Params de suporte a partir das configurações efetivas. */
function buildSupportParams(print: PrintSettings): SupportParams {
  return {
    overhangAngleDeg: print.overhangAngleDeg,
    supportDensityPct: print.supportDensityPct,
    projectMode: print.projectMode,
    materialDensityGcm3: print.densityGcm3,
  };
}

/** Chaves que exigem recomputar a geometria de suporte (BVH/overhang). */
const SUPPORT_GEOM_KEYS: (keyof PrintSettings)[] = ['overhangAngleDeg', 'projectMode'];
const touchesSupportGeom = (patch: Partial<PrintSettings>) =>
  SUPPORT_GEOM_KEYS.some((k) => k in patch);

interface AppState {
  files: Record<string, StlFile>;
  order: string[];
  selectedId: string | null;
  print: PrintSettings;
  cost: CostSettings;
  showOverhang: boolean;
  unitScale: number;
  currency: string;
  setCurrency: (currency: string) => void;
  mode: 'simple' | 'advanced';
  setMode: (mode: 'simple' | 'advanced') => void;

  addFiles: (files: File[]) => void;
  processFile: (id: string, file: File) => Promise<void>;
  removeFile: (id: string) => void;
  clearAll: () => void;
  select: (id: string | null) => void;
  setQuantity: (id: string, quantity: number) => void;

  setPrint: (patch: Partial<PrintSettings>) => void;
  setCost: (patch: Partial<CostSettings>) => void;
  applyPrinterPreset: (key: BambuPrinterKey) => void;
  applyQualityPreset: (key: BambuQualityKey) => void;
  applyFilamentPreset: (key: BambuFilamentKey) => void;

  setOverride: (id: string, patch: Partial<PrintSettings>) => void;
  resetOverride: (id: string) => void;

  toggleOverhang: () => void;
  reprocessSupport: () => void;
  reprocessSupportForFile: (id: string) => void;
}

function patchFile(state: AppState, id: string, patch: Partial<StlFile>): Partial<AppState> {
  const f = state.files[id];
  if (!f) return {};
  return { files: { ...state.files, [id]: { ...f, ...patch } } };
}

export const useAppStore = create<AppState>((set, get) => ({
  files: {},
  order: [],
  selectedId: null,
  print: { ...DEFAULT_PRINT_SETTINGS },
  cost: { ...DEFAULT_COST_SETTINGS },
  showOverhang: true,
  unitScale: 1,
  currency: 'BRL',
  setCurrency: (currency) => set({ currency }),
  mode: 'simple',
  setMode: (mode) => set({ mode }),

  addFiles: (fileList) => {
    const items = fileList
      .filter((f) => /\.stl$/i.test(f.name))
      .map((file) => ({ id: uid(), file }));
    if (items.length === 0) return;

    set((state) => {
      const files = { ...state.files };
      const order = [...state.order];
      for (const { id, file } of items) {
        files[id] = {
          id,
          name: file.name,
          sizeBytes: file.size,
          status: 'queued',
          quantity: 1,
          overrides: {},
        };
        order.push(id);
      }
      return { files, order, selectedId: state.selectedId ?? items[0].id };
    });

    for (const { id, file } of items) void get().processFile(id, file);
  },

  processFile: async (id, file) => {
    set((state) => patchFile(state, id, { status: 'parsing' }));
    try {
      const buffer = await file.arrayBuffer();
      const print = get().print;
      const res = await parseStlInWorker(buffer, get().unitScale, buildSupportParams(print));
      setGeometry(id, res.positions, res.faceNormals, res.triangleCount);
      set((state) =>
        patchFile(state, id, {
          status: 'ready',
          metrics: res.metrics,
          support: res.support,
          error: undefined,
        }),
      );
    } catch (e) {
      set((state) =>
        patchFile(state, id, { status: 'error', error: e instanceof Error ? e.message : String(e) }),
      );
    }
  },

  removeFile: (id) => {
    disposeGeometry(id);
    set((state) => {
      const files = { ...state.files };
      delete files[id];
      const order = state.order.filter((x) => x !== id);
      const selectedId = state.selectedId === id ? (order[0] ?? null) : state.selectedId;
      return { files, order, selectedId };
    });
  },

  clearAll: () => {
    disposeAll();
    set({ files: {}, order: [], selectedId: null });
  },

  select: (id) => set({ selectedId: id }),

  setQuantity: (id, quantity) =>
    set((state) => patchFile(state, id, { quantity: Math.max(1, Math.round(quantity) || 1) })),

  setPrint: (patch) => {
    set((state) => ({ print: { ...state.print, ...patch } }));
    if (touchesSupportGeom(patch)) get().reprocessSupport();
  },

  setCost: (patch) => set((state) => ({ cost: { ...state.cost, ...patch } })),

  applyPrinterPreset: (key) =>
    set((state) => applyPrinter(state.print, state.cost, key)),

  applyQualityPreset: (key) =>
    set((state) => ({ print: applyQuality(state.print, key) })),

  applyFilamentPreset: (key) =>
    set((state) => applyFilament(state.print, state.cost, key)),

  setOverride: (id, patch) => {
    set((state) => {
      const f = state.files[id];
      if (!f) return {};
      return patchFile(state, id, { overrides: { ...f.overrides, ...patch } });
    });
    if (touchesSupportGeom(patch)) get().reprocessSupportForFile(id);
  },

  resetOverride: (id) => {
    set((state) => patchFile(state, id, { overrides: {} }));
    get().reprocessSupportForFile(id);
  },

  toggleOverhang: () => set((state) => ({ showOverhang: !state.showOverhang })),

  reprocessSupport: () => {
    for (const id of get().order) get().reprocessSupportForFile(id);
  },

  reprocessSupportForFile: (id) => {
    const state = get();
    const file = state.files[id];
    if (!file || file.status !== 'ready') return;
    const entry = getGeometry(id);
    if (!entry) return;
    const print = effectivePrint(state.print, file.overrides);
    const support = estimateSupportSmart(entry.positions, entry.faceNormals, buildSupportParams(print));
    set((s) => patchFile(s, id, { support }));
  },
}));
