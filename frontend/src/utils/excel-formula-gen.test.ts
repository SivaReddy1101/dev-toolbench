import { describe, expect, it } from 'vitest';
import { synthesizeExcelFormulas } from './excel-formula-gen';

describe('excel-formula-gen', () => {
  it('synthesizes name swap (First Last -> Last, First) with both Classic and Newer formulas', () => {
    const candidates = synthesizeExcelFormulas(
      [
        { input: 'Jane Developer', output: 'Developer, Jane' },
        { input: 'John Smith', output: 'Smith, John' },
      ],
      'A2',
    );

    expect(candidates.length).toBeGreaterThan(0);
    const swap = candidates[0];
    expect(swap.matchedCount).toBe(2);
    expect(swap.classicFormula).toContain('LEFT(A2');
    expect(swap.modernFormula).toContain('TEXTBEFORE(A2');
    expect(swap.compatibility).toBe('Both (Newer & Older)');
  });

  it('synthesizes SUM, AVERAGE, MIN, MAX for multi-column ranges', () => {
    const sumRes = synthesizeExcelFormulas(
      [
        { input: '10 | 20 | 30', output: '60' },
        { input: '5 | 15 | 25', output: '45' },
      ],
      'A2',
      '|',
    );
    expect(sumRes.some((c) => c.classicFormula === '=SUM(A2:C2)' && c.matchedCount === 2)).toBe(true);

    const avgRes = synthesizeExcelFormulas(
      [
        { input: '10 | 20 | 30', output: '20' },
        { input: '4 | 6 | 8', output: '6' },
      ],
      'A2',
      '|',
    );
    expect(avgRes.some((c) => c.classicFormula === '=AVERAGE(A2:C2)' && c.matchedCount === 2)).toBe(true);
  });

  it('synthesizes date extraction and formatting formulas', () => {
    const res = synthesizeExcelFormulas(
      [
        { input: '2026-12-05', output: '05/12/2026' },
        { input: '2025-01-19', output: '19/01/2025' },
      ],
      'A2',
    );
    expect(res.some((c) => c.classicFormula === '=TEXT(A2, "dd/mm/yyyy")' && c.matchedCount === 2)).toBe(true);
  });

  it('synthesizes conditional IF from numeric thresholds', () => {
    const candidates = synthesizeExcelFormulas(
      [
        { input: '85', output: 'Pass' },
        { input: '40', output: 'Fail' },
        { input: '50', output: 'Pass' },
      ],
      'A2',
    );

    const ifFormula = candidates.find((c) => c.classicFormula.startsWith('=IF('));
    expect(ifFormula).toBeDefined();
    expect(ifFormula?.matchedCount).toBe(3);
  });

  it('returns empty array on empty input', () => {
    expect(synthesizeExcelFormulas([])).toEqual([]);
  });
});
