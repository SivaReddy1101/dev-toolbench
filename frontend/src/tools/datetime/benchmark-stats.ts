import type { TextToolDefinition } from '../types';

export interface SuiteStats {
  name: string;
  n: number;
  mean: number;
  median: number;
  min: number;
  max: number;
  stddev: number;
  p95: number;
}

function quantile(sorted: number[], q: number): number {
  if (!sorted.length) return NaN;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

export function stats(name: string, values: number[]): SuiteStats {
  const sorted = [...values].sort((a, b) => a - b);
  const n = values.length;
  const mean = values.reduce((a, b) => a + b, 0) / n;
  const variance = n > 1 ? values.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1) : 0;
  return { name, n, mean, median: quantile(sorted, 0.5), min: sorted[0], max: sorted[n - 1], stddev: Math.sqrt(variance), p95: quantile(sorted, 0.95) };
}

/** Suites: "name: 1, 2, 3" per line, or blocks of numbers separated by blank lines (optionally headed by a name). */
export function parseSuites(input: string): { name: string; values: number[] }[] {
  const suites: { name: string; values: number[] }[] = [];
  const blocks = input.split(/\n\s*\n/);
  for (const block of blocks) {
    const lines = block.split(/\r?\n/).filter((l) => l.trim());
    if (!lines.length) continue;
    if (lines.every((l) => /^[^:]+:\s*[-\d.,\s]+$/.test(l))) {
      for (const l of lines) {
        const [name, rest] = l.split(/:(.*)/s);
        suites.push({ name: name.trim(), values: (rest.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number) });
      }
      continue;
    }
    let name = `Suite ${suites.length + 1}`;
    if (!/\d/.test(lines[0]) || /^[A-Za-z]/.test(lines[0].trim())) name = lines.shift()!.replace(/:$/, '').trim();
    suites.push({ name, values: lines.join(' ').match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [] });
  }
  return suites.filter((s) => s.values.length);
}

const f = (n: number) => (Math.abs(n) >= 100 ? n.toFixed(1) : n.toPrecision(4));

const tool: TextToolDefinition = {
  id: 'benchmark-stats',
  name: 'Benchmark Statistics Calculator',
  category: 'Numbers & Maths',
  description:
    'Paste timings from several runs of two or more versions and get mean, median, min, max, standard deviation and p95 for each, ranked fastest first with how much slower the others are.',
  keywords: ['Compare Benchmark Timings (Mean, Median, p95)', 'benchmark builder', 'benchmark', 'timings', 'performance', 'mean', 'median', 'p95', 'standard deviation', 'compare'],
  kind: 'text',
  resultView: { kind: 'table' },
  inputPlaceholder: 'old: 120, 118, 131, 125\nnew: 98, 101, 97, 110',
  examples: [{ label: 'Two versions', input: 'old version: 120, 118, 131, 125, 122\nnew version: 98, 101, 97, 110, 99' }],
  options: [],
  run(input) {
    if (!input.trim()) return { output: '' };
    const suites = parseSuites(input).map((s) => stats(s.name, s.values));
    if (!suites.length) return { output: '', error: 'No numbers found. Use "name: 1, 2, 3" per line or blocks separated by a blank line.' };
    suites.sort((a, b) => a.mean - b.mean);
    const best = suites[0].mean;
    const w = Math.max(5, ...suites.map((s) => s.name.length));
    const head = `${'Suite'.padEnd(w)}  ${['runs', 'mean', 'median', 'min', 'max', 'stddev', 'p95', 'vs best'].map((h) => h.padStart(8)).join('  ')}`;
    const rows = suites.map((s, i) =>
      `${s.name.padEnd(w)}  ${[String(s.n), f(s.mean), f(s.median), f(s.min), f(s.max), f(s.stddev), f(s.p95), i === 0 ? 'fastest' : `+${(((s.mean - best) / best) * 100).toFixed(1)}%`].map((v) => v.padStart(8)).join('  ')}`,
    );
    return { output: [head, '-'.repeat(head.length), ...rows].join('\n'), info: `${suites[0].name} is fastest` };
  },
};

export default tool;
