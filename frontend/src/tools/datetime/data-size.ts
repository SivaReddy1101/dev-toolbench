import type { CustomToolDefinition } from '../types';

export type SizeSystem = 'decimal' | 'binary' | 'bits';

export interface SizeUnit {
  id: string;
  symbol: string;
  name: string;
  system: SizeSystem;
  /** Size of one unit in bytes. */
  bytes: number;
  /** How the unit is built, e.g. "1000³ bytes". */
  formula: string;
}

export const SIZE_UNITS: SizeUnit[] = [
  { id: 'B', symbol: 'B', name: 'Bytes', system: 'decimal', bytes: 1, formula: '1 byte (8 bits)' },
  { id: 'KB', symbol: 'KB', name: 'Kilobytes', system: 'decimal', bytes: 1e3, formula: '1000 bytes' },
  { id: 'MB', symbol: 'MB', name: 'Megabytes', system: 'decimal', bytes: 1e6, formula: '1000² bytes' },
  { id: 'GB', symbol: 'GB', name: 'Gigabytes', system: 'decimal', bytes: 1e9, formula: '1000³ bytes' },
  { id: 'TB', symbol: 'TB', name: 'Terabytes', system: 'decimal', bytes: 1e12, formula: '1000⁴ bytes' },
  { id: 'PB', symbol: 'PB', name: 'Petabytes', system: 'decimal', bytes: 1e15, formula: '1000⁵ bytes' },
  { id: 'KiB', symbol: 'KiB', name: 'Kibibytes', system: 'binary', bytes: 1024, formula: '1024 bytes' },
  { id: 'MiB', symbol: 'MiB', name: 'Mebibytes', system: 'binary', bytes: 1024 ** 2, formula: '1024² bytes' },
  { id: 'GiB', symbol: 'GiB', name: 'Gibibytes', system: 'binary', bytes: 1024 ** 3, formula: '1024³ bytes' },
  { id: 'TiB', symbol: 'TiB', name: 'Tebibytes', system: 'binary', bytes: 1024 ** 4, formula: '1024⁴ bytes' },
  { id: 'PiB', symbol: 'PiB', name: 'Pebibytes', system: 'binary', bytes: 1024 ** 5, formula: '1024⁵ bytes' },
  { id: 'bit', symbol: 'bit', name: 'Bits', system: 'bits', bytes: 1 / 8, formula: '⅛ byte' },
  { id: 'Kbit', symbol: 'Kbit', name: 'Kilobits', system: 'bits', bytes: 1e3 / 8, formula: '1000 bits' },
  { id: 'Mbit', symbol: 'Mbit', name: 'Megabits', system: 'bits', bytes: 1e6 / 8, formula: '1000² bits' },
  { id: 'Gbit', symbol: 'Gbit', name: 'Gigabits', system: 'bits', bytes: 1e9 / 8, formula: '1000³ bits' },
];

export const UNIT_BY_ID = new Map(SIZE_UNITS.map((u) => [u.id, u]));

/**
 * Lenient unit reading: "g", "gb", "GB", "gigabytes" → GB; "gi", "gib" → GiB;
 * "gbit", "gbps", "Gb" (capital letter + lowercase b) → Gbit; "b"/"bit" → bit; "" → bytes.
 */
export function resolveUnit(raw: string): SizeUnit | null {
  const s = raw.trim().replace(/\.$/, '');
  if (!s) return UNIT_BY_ID.get('B') ?? null;
  if (s === 'b' || /^bits?$/i.test(s) || /^bps$/i.test(s)) return UNIT_BY_ID.get('bit') ?? null;
  if (/^(B|bytes?)$/i.test(s)) return UNIT_BY_ID.get('B') ?? null;
  const prefixes: Record<string, string> = { k: 'K', m: 'M', g: 'G', t: 'T', p: 'P' };
  const lower = s.toLowerCase();
  const p = prefixes[lower[0]];
  if (!p) return null;
  const rest = s.slice(1);
  const restLower = rest.toLowerCase();
  // bits: Kbit, Mbps, "Mb" written with a capital prefix and a lowercase b
  if (/^(bits?|bps|b\/s)$/i.test(rest) || (rest === 'b' && s[0] === s[0].toUpperCase() && p !== 'P')) {
    return UNIT_BY_ID.get(`${p}bit`) ?? null;
  }
  if (/^(i|ib|ibytes?)$/.test(restLower) || /^(ebi|ibi)bytes?$/.test(restLower)) {
    return UNIT_BY_ID.get(`${p === 'K' ? 'Ki' : `${p}i`}B`) ?? null;
  }
  if (restLower === '' || restLower === 'b' || /^(ilo|ega|iga|era|eta)?bytes?$/.test(restLower)) {
    return UNIT_BY_ID.get(`${p}B`) ?? null;
  }
  return null;
}

export type ParseResult =
  | { ok: true; value: number; unit: SizeUnit }
  | { ok: false; error: string };

export function parseSize(input: string, forcedUnit?: string): ParseResult {
  const trimmed = input.trim().replace(/,/g, '');
  if (!trimmed) return { ok: false, error: '' };
  const m = /^(\d+(?:\.\d*)?|\.\d+)(?:e([+-]?\d+))?\s*([a-zA-Z/ ]*)$/.exec(trimmed);
  if (!m) {
    if (/^-/.test(trimmed)) return { ok: false, error: 'A size cannot be negative.' };
    return { ok: false, error: 'Type a number, optionally followed by a unit, e.g. 512 MB, 10g, 1.5 TiB or 100 Mbit.' };
  }
  const value = Number(m[1]) * (m[2] ? 10 ** Number(m[2]) : 1);
  const unit = forcedUnit && forcedUnit !== 'auto' ? UNIT_BY_ID.get(forcedUnit) ?? null : resolveUnit(m[3]);
  if (!unit) return { ok: false, error: `"${m[3].trim()}" is not a unit I know. Try B, KB, MB, GB, TB, KiB, MiB, GiB, bit or Mbit.` };
  if (!Number.isFinite(value)) return { ok: false, error: 'That number is too large.' };
  return { ok: true, value, unit };
}

/** Readable number: grouping, up to 6 significant decimals, no exponent below 1e21. */
export function formatSize(n: number): string {
  if (n === 0) return '0';
  if (!Number.isFinite(n)) return '∞';
  const abs = Math.abs(n);
  if (abs >= 1e21 || abs < 1e-9) return n.toExponential(4);
  if (Number.isInteger(n)) return n.toLocaleString('en-US');
  const digits = abs >= 1 ? Math.max(0, 6 - Math.floor(Math.log10(abs)) - 1) : 6 - Math.floor(Math.log10(abs)) - 1;
  return n.toLocaleString('en-US', { maximumFractionDigits: Math.min(12, Math.max(2, digits)) });
}

export function convertSize(value: number, unit: SizeUnit) {
  const bytes = value * unit.bytes;
  return { bytes, rows: SIZE_UNITS.map((u) => ({ unit: u, value: bytes / u.bytes })) };
}

/** Best unit to describe a byte count in one system (largest unit with a value ≥ 1). */
export function bestUnit(bytes: number, system: SizeSystem): SizeUnit {
  const units = SIZE_UNITS.filter((u) => u.system === system || (system !== 'bits' && u.id === 'B'));
  let best = units[0];
  for (const u of units) if (bytes / u.bytes >= 1) best = u;
  return best;
}

const tool: CustomToolDefinition = {
  id: 'data-size',
  name: 'File Size Converter (KB, MB, GB)',
  category: 'Numbers & Maths',
  description:
    'Convert file and data sizes between bytes, KB/MB/GB (×1000), KiB/MiB/GiB (×1024) and bits, with the working shown step by step.',
  keywords: ['File Size Converter (KB, MB, GB, GiB)', 'data size converter', 'data', 'size', 'bytes', 'kb', 'mb', 'gb', 'tb', 'kib', 'mib', 'gib', 'bits', 'mbps', 'storage', '1024', '1000', 'disk'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/DataSizeView'),
};

export default tool;
