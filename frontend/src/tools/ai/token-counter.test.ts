import { describe, expect, it } from 'vitest';
import tokenCounterTool from './token-counter';

describe('token-counter', () => {
  it('counts exact OpenAI tokens, estimates Claude/Gemini, and reports stats', async () => {
    const result = await tokenCounterTool.run('Hello world! This is a test prompt.', {
      showTokenIds: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('OpenAI (o200k_base, exact):');
    expect(result.output).toContain('Claude (estimated):');
    expect(result.output).toContain('Gemini (estimated):');
    expect(result.output).toContain('Words:                      7');
    expect(result.output).toContain('=== OpenAI Token IDs ===');
    expect(result.info).toContain('OpenAI tokens');
  });

  it('returns empty output for empty input', async () => {
    const result = await tokenCounterTool.run('', {
      showTokenIds: false,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('');
  });
});
