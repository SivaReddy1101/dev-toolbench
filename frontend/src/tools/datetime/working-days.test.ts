import { describe, expect, it } from 'vitest';
import workingDaysTool from './working-days';

describe('working-days', () => {
  it('counts Mon-Fri working days between two dates inclusively', async () => {
    // 2025-01-06 (Mon) to 2025-01-12 (Sun) = 5 working days, 2 weekend days
    const result = await workingDaysTool.run('2025-01-06\n2025-01-12', {
      includeStart: true,
      includeEnd: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('Working Days (Mon–Fri): 5');
    expect(result.output).toContain('Weekend Days (Sat–Sun): 2');
    expect(result.output).toContain('Total Calendar Days:    7');
  });

  it('respects includeStart and includeEnd options', async () => {
    const result = await workingDaysTool.run('2025-01-06\n2025-01-10', {
      includeStart: false,
      includeEnd: false,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('Working Days (Mon–Fri): 3');
  });

  it('returns an error when input does not have two dates', async () => {
    const result = await workingDaysTool.run('2025-01-06', {});

    expect(result.output).toBe('');
    expect(result.error).toBe('Enter exactly two dates, one per line.');
  });
});
