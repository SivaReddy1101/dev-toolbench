import { describe, expect, it } from 'vitest';
import { convertSize, formatSize, parseSize, resolveUnit } from './data-size';

describe('data-size', () => {
  it('reads partial and loose units while typing', () => {
    expect(resolveUnit('g')?.id).toBe('GB');
    expect(resolveUnit('gb')?.id).toBe('GB');
    expect(resolveUnit('GiB')?.id).toBe('GiB');
    expect(resolveUnit('gi')?.id).toBe('GiB');
    expect(resolveUnit('Mbps')?.id).toBe('Mbit');
    expect(resolveUnit('Mb')?.id).toBe('Mbit');
    expect(resolveUnit('mb')?.id).toBe('MB');
    expect(resolveUnit('gigabytes')?.id).toBe('GB');
    expect(resolveUnit('')?.id).toBe('B');
  });

  it('converts 1 GiB to bytes, MiB and GB', () => {
    const p = parseSize('1 GiB');
    expect(p.ok).toBe(true);
    if (!p.ok) return;
    const { bytes, rows } = convertSize(p.value, p.unit);
    expect(bytes).toBe(1073741824);
    expect(rows.find((r) => r.unit.id === 'MiB')?.value).toBe(1024);
    expect(rows.find((r) => r.unit.id === 'GB')?.value).toBeCloseTo(1.073741824);
  });

  it('1 TB is about 931.323 GiB', () => {
    const p = parseSize('1tb');
    if (!p.ok) throw new Error('parse failed');
    expect(formatSize(convertSize(p.value, p.unit).rows.find((r) => r.unit.id === 'GiB')!.value)).toBe('931.323');
  });

  it('explains bad input', () => {
    const neg = parseSize('-5 MB');
    expect(neg.ok).toBe(false);
    const bad = parseSize('10 zz');
    expect(!bad.ok && bad.error).toContain('not a unit');
  });
});
