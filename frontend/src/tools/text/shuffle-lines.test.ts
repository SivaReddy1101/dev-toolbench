import { describe, expect, it } from 'vitest';
import shuffleLinesTool from './shuffle-lines';

describe('shuffle-lines', () => {
  it('preserves all lines after shuffling', async () => {
    const input = 'alpha\nbeta\ngamma\ndelta';
    const result = await shuffleLinesTool.run(input, {});

    expect(result.error).toBeUndefined();
    const outLines = result.output.split('\n').sort();
    expect(outLines).toEqual(['alpha', 'beta', 'delta', 'gamma']);
    expect(result.info).toBe('Shuffled 4 lines');
  });

  it('handles empty input', async () => {
    const result = await shuffleLinesTool.run('', {});

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('');
  });
});
