import { CurrencyCode } from '../types/crm';

const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  CAD: 'CA$',
  AUD: 'A$',
  INR: '₹',
};

export function formatCurrency(value: number, currency: CurrencyCode = 'USD'): string {
  const sym = CURRENCY_SYMBOLS[currency] || '$';
  const num = Number.isFinite(value) ? value : 0;
  return `${sym}${Math.round(num).toLocaleString('en-US')}`;
}

export function formatCompactNumber(value: number): string {
  const num = Number.isFinite(value) ? value : 0;
  return Math.round(num).toLocaleString('en-US');
}

export function formatPercent(value: number, decimals = 1): string {
  const num = Number.isFinite(value) ? value : 0;
  return `${num.toFixed(decimals)}%`;
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number | boolean | undefined)[][]): void {
  const escape = (val: string | number | boolean | undefined) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
