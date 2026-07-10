// Utilitários de formatação (moeda, tempo, números). Puros.

import type { HourMin } from '../engine/estimator/types';

const CURRENCY_LOCALE: Record<string, string> = {
  USD: 'en-US',
  BRL: 'pt-BR',
  EUR: 'de-DE',
  GBP: 'en-GB',
};

export function formatMoney(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat(CURRENCY_LOCALE[currency] ?? 'en-US', {
      style: 'currency',
      currency,
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

export function formatHourMin(t: HourMin): string {
  if (t.hours <= 0 && t.minutes <= 0) return '0 min';
  if (t.hours <= 0) return `${t.minutes} min`;
  return `${t.hours} h ${String(t.minutes).padStart(2, '0')} min`;
}

export function fmt(value: number, digits = 2): string {
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: digits, minimumFractionDigits: 0 }).format(value);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDims(sizeMm: [number, number, number]): string {
  return sizeMm.map((v) => v.toFixed(1)).join(' × ') + ' mm';
}
