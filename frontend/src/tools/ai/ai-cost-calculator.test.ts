import { describe, expect, it } from 'vitest';
import aiCostCalculatorTool from './ai-cost-calculator';

describe('ai-cost-calculator', () => {
  it('generates a cost comparison table including the custom model', async () => {
    const result = await aiCostCalculatorTool.run('', {
      inputTokens: 1_000_000,
      outputTokens: 500_000,
      requests: 2,
      customModelName: 'Local Llama',
      customInputPer1M: 0.5,
      customOutputPer1M: 1.0,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('GPT-4o');
    expect(result.output).toContain('Claude Sonnet 4');
    expect(result.output).toContain('Local Llama');
    // 1M * 0.5 + 0.5M * 1.0 = $1.00 per req, $2.00 total
    expect(result.output).toContain('$1.0000');
    expect(result.output).toContain('$2.0000');
  });

  it('returns an error when requests is less than 1', async () => {
    const result = await aiCostCalculatorTool.run('', {
      inputTokens: 1000,
      outputTokens: 500,
      requests: 0,
      customModelName: 'Custom',
      customInputPer1M: 1,
      customOutputPer1M: 2,
    });

    expect(result.output).toBe('');
    expect(result.error).toContain('requests must be at least 1');
  });
});
