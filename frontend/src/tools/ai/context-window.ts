import { encode } from 'gpt-tokenizer';
import type { TextToolDefinition, ToolOptionValues } from '../types';

interface ModelWindowSpec {
  name: string;
  provider: string;
  contextWindow: number;
  windowLabel: string;
  inputPer1M: number;
  outputPer1M: number;
}

const MODELS: ModelWindowSpec[] = [
  {
    name: 'GPT-4o',
    provider: 'OpenAI',
    contextWindow: 128_000,
    windowLabel: '128k',
    inputPer1M: 2.5,
    outputPer1M: 10.0,
  },
  {
    name: 'GPT-4o mini',
    provider: 'OpenAI',
    contextWindow: 128_000,
    windowLabel: '128k',
    inputPer1M: 0.15,
    outputPer1M: 0.6,
  },
  {
    name: 'Claude Sonnet 4',
    provider: 'Anthropic',
    contextWindow: 200_000,
    windowLabel: '200k',
    inputPer1M: 3.0,
    outputPer1M: 15.0,
  },
  {
    name: 'Claude Haiku 3.5',
    provider: 'Anthropic',
    contextWindow: 200_000,
    windowLabel: '200k',
    inputPer1M: 0.8,
    outputPer1M: 4.0,
  },
  {
    name: 'GPT-4.1',
    provider: 'OpenAI',
    contextWindow: 1_000_000,
    windowLabel: '1M',
    inputPer1M: 2.0,
    outputPer1M: 8.0,
  },
  {
    name: 'Gemini 2.5 Pro',
    provider: 'Google',
    contextWindow: 1_000_000,
    windowLabel: '1M',
    inputPer1M: 1.25,
    outputPer1M: 10.0,
  },
  {
    name: 'Gemini 1.5 Pro',
    provider: 'Google',
    contextWindow: 2_000_000,
    windowLabel: '2M',
    inputPer1M: 1.25,
    outputPer1M: 5.0,
  },
];

function padRight(str: string, len: number): string {
  return str.length >= len ? str : str + ' '.repeat(len - str.length);
}

function padLeft(str: string, len: number): string {
  return str.length >= len ? str : ' '.repeat(len - str.length) + str;
}

function formatUsd(amount: number): string {
  if (amount === 0) return '$0.0000';
  if (amount < 0.01) return `$${amount.toFixed(6)}`;
  return `$${amount.toFixed(4)}`;
}

const contextWindowTool: TextToolDefinition = {
  id: 'context-window',
  name: 'Context Window Checker',
  category: 'AI Helpers',
  description:
    'Compare input token count against major LLM context windows (128k, 200k, 1M, 2M) and estimate API cost.',
  keywords: ['Will My Text Fit? (Context Window & Cost)', 'context window & cost checker', 'context', 'window', '128k', '200k', '1m', '2m', 'tokens', 'cost', 'llm', 'budget'],
  kind: 'text',
  resultView: { kind: 'table' },
  inputPlaceholder: 'Paste prompt or context text here...',
  outputPlaceholder: 'Context window fit and estimated API cost will appear here...',
  options: [
    {
      id: 'expectedOutputTokens',
      label: 'Expected output tokens',
      type: 'number',
      defaultValue: 1000,
      min: 0,
      max: 1_000_000,
      step: 100,
      description: 'Estimated completion tokens used for total request cost.',
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    try {
      const expectedOutput = Number(options.expectedOutputTokens ?? 1000);
      if (!Number.isFinite(expectedOutput) || expectedOutput < 0) {
        return {
          output: '',
          error: 'Expected output tokens must be a non-negative number.',
        };
      }

      const inputTokens = encode(input).length;
      const totalTokens = inputTokens + Math.floor(expectedOutput);

      const header = [
        padRight('Model', 19),
        padRight('Window', 8),
        padLeft('Usage %', 9),
        padLeft('Remaining', 12),
        padRight('  Status', 12),
        padLeft('Est. Cost', 12),
      ].join(' ');

      const separator = '-'.repeat(header.length);

      const rows = MODELS.map((m) => {
        const usagePct = (totalTokens / m.contextWindow) * 100;
        const remaining = m.contextWindow - totalTokens;
        const fits = remaining >= 0;
        const status = fits ? '  FITS' : '  EXCEEDS';
        const cost =
          (inputTokens / 1_000_000) * m.inputPer1M +
          (Math.floor(expectedOutput) / 1_000_000) * m.outputPer1M;

        return [
          padRight(`${m.name}`, 19),
          padRight(m.windowLabel, 8),
          padLeft(`${usagePct.toFixed(2)}%`, 9),
          padLeft(remaining.toLocaleString(), 12),
          padRight(status, 12),
          padLeft(formatUsd(cost), 12),
        ].join(' ');
      });

      const lines = [
        `Input tokens (o200k_base): ${inputTokens.toLocaleString()}`,
        `Expected output tokens:    ${Math.floor(expectedOutput).toLocaleString()}`,
        `Total context needed:      ${totalTokens.toLocaleString()}`,
        '',
        header,
        separator,
        ...rows,
      ];

      return {
        output: lines.join('\n'),
        info: `${inputTokens.toLocaleString()} input tokens (${totalTokens.toLocaleString()} total with output)`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Failed to evaluate context windows.';
      return {
        output: '',
        error: `Could not evaluate context windows: ${detail}`,
      };
    }
  },
};

export default contextWindowTool;
