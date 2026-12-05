/**
 * Starting data for the model comparison table. Prices and limits change often:
 * edit this file (or the table in the app, which saves your own copy) and update LAST_CHECKED.
 * Prices are US dollars per 1 million tokens.
 */
export interface AiModel {
  provider: string;
  name: string;
  context: number;
  maxOutput: number;
  inputPer1M: number;
  outputPer1M: number;
  vision: boolean;
  notes: string;
}

export const LAST_CHECKED = '2025-06';

export const AI_MODELS: AiModel[] = [
  { provider: 'OpenAI', name: 'GPT-4o', context: 128_000, maxOutput: 16_384, inputPer1M: 2.5, outputPer1M: 10, vision: true, notes: '' },
  { provider: 'OpenAI', name: 'GPT-4o mini', context: 128_000, maxOutput: 16_384, inputPer1M: 0.15, outputPer1M: 0.6, vision: true, notes: '' },
  { provider: 'OpenAI', name: 'GPT-4.1', context: 1_000_000, maxOutput: 32_768, inputPer1M: 2, outputPer1M: 8, vision: true, notes: '' },
  { provider: 'Anthropic', name: 'Claude Sonnet 4', context: 200_000, maxOutput: 64_000, inputPer1M: 3, outputPer1M: 15, vision: true, notes: '' },
  { provider: 'Anthropic', name: 'Claude Haiku 3.5', context: 200_000, maxOutput: 8_192, inputPer1M: 0.8, outputPer1M: 4, vision: true, notes: '' },
  { provider: 'Google', name: 'Gemini 2.5 Pro', context: 1_000_000, maxOutput: 65_536, inputPer1M: 1.25, outputPer1M: 10, vision: true, notes: 'Higher price above 200k input' },
  { provider: 'Google', name: 'Gemini 2.5 Flash', context: 1_000_000, maxOutput: 65_536, inputPer1M: 0.15, outputPer1M: 0.6, vision: true, notes: '' },
];
