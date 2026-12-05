import { describe, expect, it } from 'vitest';
import unitConverterTool from './unit-converter';

describe('unit-converter', () => {
  it('converts temperature units accurately', async () => {
    const result = await unitConverterTool.run('100 C', { category: 'auto' });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('Fahrenheit (°F): 212 °F');
    expect(result.output).toContain('Kelvin (K):      373.15 K');
  });

  it('converts length units accurately', async () => {
    const result = await unitConverterTool.run('1 km', { category: 'length' });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('1000 m');
    expect(result.output).toContain('100000 cm');
  });

  it('returns an error for unknown units', async () => {
    const result = await unitConverterTool.run('10 parsecs', { category: 'auto' });

    expect(result.output).toBe('');
    expect(result.error).toMatch(/^Unknown unit "parsecs"/);
  });
});
