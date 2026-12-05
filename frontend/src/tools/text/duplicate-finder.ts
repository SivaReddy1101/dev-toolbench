import type { CustomToolDefinition } from '../types';
import { splitValues, type SplitMode } from '../../utils/list-format';

export interface DuplicateEntry {
  value: string;
  count: number;
  /** 1-based positions where the value appears */
  positions: number[];
}

export interface DuplicateReport {
  total: number;
  unique: string[];
  duplicates: DuplicateEntry[];
  /** copies that would be removed (sum of count - 1) */
  extraCopies: number;
  empties: number;
}

export interface DuplicateOptions {
  split: SplitMode;
  caseSensitive: boolean;
  trim: boolean;
  ignoreEmpty: boolean;
  order: 'original' | 'asc' | 'count';
}

/** Splits the input and reports unique values plus every duplicated value with its count. */
export function analyseDuplicates(input: string, opts: DuplicateOptions): DuplicateReport {
  if (!input) return { total: 0, unique: [], duplicates: [], extraCopies: 0, empties: 0 };
  let raw = splitValues(input, opts.split);
  if (raw.length > 0 && raw[raw.length - 1].trim() === '') raw = raw.slice(0, -1); // final newline
  const groups = new Map<string, DuplicateEntry>();
  let total = 0;
  let empties = 0;
  raw.forEach((r) => {
    const v = opts.trim ? r.trim() : r;
    if (opts.ignoreEmpty && v.trim() === '') {
      empties++;
      return;
    }
    total++;
    const key = opts.caseSensitive ? v : v.toLowerCase();
    const g = groups.get(key);
    if (g) {
      g.count++;
      g.positions.push(total);
    } else {
      groups.set(key, { value: v, count: 1, positions: [total] });
    }
  });

  const entries = [...groups.values()];
  const byName = (a: DuplicateEntry, b: DuplicateEntry) =>
    a.value.localeCompare(b.value, undefined, { numeric: true, sensitivity: 'base' });
  if (opts.order === 'asc') entries.sort(byName);
  else if (opts.order === 'count') entries.sort((a, b) => b.count - a.count || byName(a, b));

  const duplicates = entries.filter((e) => e.count > 1);
  return {
    total,
    unique: entries.map((e) => e.value),
    duplicates,
    extraCopies: duplicates.reduce((n, d) => n + d.count - 1, 0),
    empties,
  };
}

const duplicateFinderTool: CustomToolDefinition = {
  id: 'duplicate-finder',
  name: 'Duplicate Finder & Remover',
  category: 'Text Analysis & Compare',
  description:
    'Paste a list once: get the list without duplicates AND a list of the duplicated values with how many times each appears, side by side.',
  keywords: ['Find & Remove Duplicates (with Counts)', 'duplicate finder & remover', 
    'duplicate', 'duplicates', 'dedupe', 'unique', 'distinct', 'count', 'frequency', 'occurrences',
    'repeated', 'remove duplicates', 'find duplicates', 'list',
  ],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/DuplicateFinderView'),
};

export default duplicateFinderTool;
