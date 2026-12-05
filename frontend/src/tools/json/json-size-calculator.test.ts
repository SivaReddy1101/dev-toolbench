import { describe, expect, it } from 'vitest';
import jsonSizeCalculatorTool from './json-size-calculator';

describe('json-size-calculator', () => {
  it('reports raw bytes, minified bytes, key count, array count, and max depth', async () => {
    const input = '{\n  "user": {\n    "name": "Alice"\n  },\n  "items": [1, 2, 3]\n}';
    const result = await jsonSizeCalculatorTool.run(input, {});

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('Raw size:');
    expect(result.output).toContain('Minified size:');
    expect(result.output).toContain('Key count:     3');
    expect(result.output).toContain('Array count:   1');
    expect(result.output).toContain('Max depth:     3');
  });

  it('returns an error on invalid JSON', async () => {
    const result = await jsonSizeCalculatorTool.run('{invalid', {});
    expect(result.output).toBe('');
    expect(result.error).toMatch(/^Could not parse JSON:/);
  });
});
