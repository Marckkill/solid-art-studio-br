// Presets de impressora Bambu Lab. Potência = média em impressão de PLA (para custo de energia).
// Fontes: Bambu Wiki de consumo de energia + specs oficiais. Editáveis pelo usuário.

export type BambuPrinterKey = 'A1' | 'A1mini' | 'P1P' | 'P1S' | 'X1C' | 'X1E' | 'H2D';

export interface PrinterPreset {
  key: BambuPrinterKey;
  label: string;
  /** Potência média durante impressão de PLA (W). */
  powerW: number;
  /** Volume de construção (mm). */
  buildVolumeMm: [number, number, number];
  nozzleMm: number;
  confidence: 'high' | 'medium' | 'low';
}

export const PRINTERS: Record<BambuPrinterKey, PrinterPreset> = {
  A1: { key: 'A1', label: 'Bambu Lab A1', powerW: 95, buildVolumeMm: [256, 256, 256], nozzleMm: 0.4, confidence: 'high' },
  A1mini: { key: 'A1mini', label: 'Bambu Lab A1 mini', powerW: 57, buildVolumeMm: [180, 180, 180], nozzleMm: 0.4, confidence: 'high' },
  P1P: { key: 'P1P', label: 'Bambu Lab P1P', powerW: 95, buildVolumeMm: [256, 256, 256], nozzleMm: 0.4, confidence: 'medium' },
  P1S: { key: 'P1S', label: 'Bambu Lab P1S', powerW: 100, buildVolumeMm: [256, 256, 256], nozzleMm: 0.4, confidence: 'medium' },
  X1C: { key: 'X1C', label: 'Bambu Lab X1 Carbon', powerW: 120, buildVolumeMm: [256, 256, 256], nozzleMm: 0.4, confidence: 'medium' },
  X1E: { key: 'X1E', label: 'Bambu Lab X1E', powerW: 170, buildVolumeMm: [256, 256, 256], nozzleMm: 0.4, confidence: 'low' },
  H2D: { key: 'H2D', label: 'Bambu Lab H2D', powerW: 350, buildVolumeMm: [325, 320, 325], nozzleMm: 0.4, confidence: 'low' },
};

export const DEFAULT_PRINTER: BambuPrinterKey = 'A1';
export const PRINTER_LIST: PrinterPreset[] = Object.values(PRINTERS);
