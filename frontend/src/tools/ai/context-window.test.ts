import { describe, expect, it } from 'vitest';
import contextWindowTool from './context-window';

describe('context-window', () => {
  it('compares token count against 128k, 200k, 1M, and 2M context windows', async () => {
    const result = await contextWindowTool.run('Explain how attention mechanisms work in transformers.', {
      expectedOutputTokens: 500,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('128k');
    expect(result.output).toContain('200k');
    expect(result.output).toContain('1M');
    expect(result.output).toContain('2M');
    expect(result.output).toContain('FITS');
    expect(result.output).toContain('$');
  });

  it('returns an error when expectedOutputTokens is negative', async () => {
    const result = await contextWindowTool.run('Hello world', {
      expectedOutputTokens: -10,
    });

    expect(result.output).toBe('');
    expect(result.error).toContain('non-negative');
  });
});
