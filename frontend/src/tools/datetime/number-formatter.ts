import type { TextToolDefinition, ToolOptionValues } from '../types';

const LOCALES: [string, string][] = [
  ['en-US', 'US / UK'],
  ['en-IN', 'India (lakh)'],
  ['de-DE', 'Germany'],
  ['fr-FR', 'France'],
  ['ja-JP', 'Japan'],
];

export function formatNumber(value: number, currency: string, decimals: number): string[] {
  const out: string[] = [];
  const opts = { maximumFractionDigits: decimals, minimumFractionDigits: 0 };
  for (const [loc, label] of LOCALES) out.push(`${label.padEnd(14)} ${value.toLocaleString(loc, opts)}`);
  out.push('');
  out.push(`${'Compact'.padEnd(14)} ${new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(value)}`);
  out.push(`${'Compact (IN)'.padEnd(14)} ${new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 2 }).format(value)}`);
  out.push(`${'Scientific'.padEnd(14)} ${value.toExponential(Math.min(decimals, 20))}`);
  out.push(`${'Engineering'.padEnd(14)} ${new Intl.NumberFormat('en-US', { notation: 'engineering', maximumFractionDigits: decimals }).format(value)}`);
  out.push(`${'Plain'.padEnd(14)} ${value.toFixed(Math.min(decimals, 100))}`);
  out.push(`${'Percent'.padEnd(14)} ${new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: decimals }).format(value)}`);
  if (currency) {
    try {
      out.push('');
      for (const [loc, label] of LOCALES) {
        out.push(`${(label + ' ' + currency).padEnd(14)} ${new Intl.NumberFormat(loc, { style: 'currency', currency }).format(value)}`);
      }
    } catch {
      out.push(`"${currency}" is not a currency code (use USD, EUR, INR…).`);
    }
  }
  return out;
}

const tool: TextToolDefinition = {
  id: 'number-formatter',
  name: 'Number Formatter by Country',
  category: 'Numbers & Maths',
  description: 'Show a number with thousands separators for different countries (1,234,567 / 12,34,567 / 1.234.567), compact, scientific and as currency.',
  keywords: ['Number Formatting by Country (1,234,567)', 'number formatter', 'number', 'format', 'thousands', 'separator', 'comma', 'lakh', 'currency', 'locale', 'compact'],
  kind: 'text',
  resultView: { kind: 'fields' },
  inputMode: 'line',
  inputPlaceholder: '1234567.891',
  options: [
    { id: 'decimals', label: 'Max decimals', type: 'number', defaultValue: 2, min: 0, max: 20 },
    { id: 'currency', label: 'Currency code', type: 'text', defaultValue: 'USD', placeholder: 'USD, EUR, INR' },
  ],
  run(input: string, options: ToolOptionValues) {
    const t = input.trim().replace(/[,_\s]/g, '');
    if (!t) return { output: '' };
    const v = Number(t);
    if (!Number.isFinite(v)) return { output: '', error: `"${input.trim()}" is not a number.` };
    return { output: formatNumber(v, String(options.currency ?? '').trim().toUpperCase(), Number(options.decimals) || 0).join('\n') };
  },
};

export default tool;
