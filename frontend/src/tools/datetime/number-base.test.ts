import { describe, expect, it } from 'vitest';
import numberBaseTool from './number-base';

describe('number-base', () => {
  it('auto-detects hex and converts to all bases including BigInt', async () => {
    const result = await numberBaseTool.run('0xFFFFFFFFFFFFFFFF', {
      inputBase: 'auto',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('Decimal (10):      18446744073709551615');
    expect(result.output).toContain('Binary (2):        1111111111111111111111111111111111111111111111111111111111111111');
  });

  it('converts binary input when base 2 is selected', async () => {
    const result = await numberBaseTool.run('101010', { inputBase: '2' });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('Decimal (10):      42');
    expect(result.output).toContain('Hex (lowercase):   2a');
  });

  it('returns an error for invalid digits in the selected base', async () => {
    const result = await numberBaseTool.run('102', { inputBase: '2' });

    expect(result.output).toBe('');
    expect(result.error).toBe('Invalid base-2 integer: "102".');
  });
});
