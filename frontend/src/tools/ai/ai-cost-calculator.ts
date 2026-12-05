import type { TextToolDefinition, ToolOptionValues } from '../types';

interface PricingModel {
  name: string;
  inputPer1M: number;
  outputPer1M: number;
}

const DEFAULT_MODELS: PricingModel[] = [
  { name: 'GPT-4o', inputPer1M: 2.5, outputPer1M: 10.0 },
  { name: 'GPT-4o mini', inputPer1M: 0.15, outputPer1M: 0.6 },
  { name: 'GPT-4.1', inputPer1M: 2.0, outputPer1M: 8.0 },
  { name: 'Claude Sonnet 4', inputPer1M: 3.0, outputPer1M: 15.0 },
  { name: 'Claude Haiku 3.5', inputPer1M: 0.8, outputPer1M: 4.0 },
  { name: 'Gemini 2.5 Pro', inputPer1M: 1.25, outputPer1M: 10.0 },
  { name: 'Gemini 2.5 Flash', inputPer1M: 0.15, outputPer1M: 0.6 },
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
  if (amount < 100) return `$${amount.toFixed(4)}`;
  return `$${amount.toFixed(2)}`;
}

const aiCostCalculatorTool: TextToolDefinition = {
  id: 'ai-cost-calculator',
  name: 'AI Cost Calculator',
  category: 'AI Helpers',
  description: 'Compare API costs across major LLMs and a custom editable pricing model.',
  keywords: ['AI Usage Cost Calculator', 'ai cost calculator', 'ai', 'cost', 'pricing', 'calculator', 'openai', 'claude', 'gemini', 'tokens', 'budget'],
  kind: 'text',
  resultView: { kind: 'table' },
  generatorMode: true,
  allowSwap: false,
  outputPlaceholder: 'Cost comparison table will appear here...',
  options: [
    {
      id: 'inputTokens',
      label: 'Input tokens / req',
      type: 'number',
      defaultValue: 10000,
      min: 0,
      max: 100_000_000,
      step: 1000,
    },
    {
      id: 'outputTokens',
      label: 'Output tokens / req',
      type: 'number',
      defaultValue: 2000,
      min: 0,
      max: 100_000_000,
      step: 500,
    },
    {
      id: 'requests',
      label: 'Requests',
      type: 'number',
      defaultValue: 1000,
      min: 1,
      max: 100_000_000,
      step: 100,
    },
    {
      id: 'customModelName',
      label: 'Custom model',
      type: 'text',
      defaultValue: 'Custom Model',
      placeholder: 'Model name',
    },
    {
      id: 'customInputPer1M',
      label: 'Custom $/1M in',
      type: 'number',
      defaultValue: 1.0,
      min: 0,
      max: 1000,
      step: 0.1,
    },
    {
      id: 'customOutputPer1M',
      label: 'Custom $/1M out',
      type: 'number',
      defaultValue: 4.0,
      min: 0,
      max: 1000,
      step: 0.1,
    },
  ],
  run(_input: string, options: ToolOptionValues) {
    try {
      const inputTokens = Number(options.inputTokens ?? 10000);
      const outputTokens = Number(options.outputTokens ?? 2000);
      const requests = Number(options.requests ?? 1000);
      const customName =
        typeof options.customModelName === 'string' && options.customModelName.trim()
          ? options.customModelName.trim()
          : 'Custom Model';
      const customIn = Number(options.customInputPer1M ?? 1.0);
      const customOut = Number(options.customOutputPer1M ?? 4.0);

      if (
        !Number.isFinite(inputTokens) ||
        inputTokens < 0 ||
        !Number.isFinite(outputTokens) ||
        outputTokens < 0 ||
        !Number.isFinite(requests) ||
        requests < 1 ||
        !Number.isFinite(customIn) ||
        customIn < 0 ||
        !Number.isFinite(customOut) ||
        customOut < 0
      ) {
        return {
          output: '',
          error: 'Token counts and prices must be non-negative, and requests must be at least 1.',
        };
      }

      const models: PricingModel[] = [
        ...DEFAULT_MODELS,
        { name: customName, inputPer1M: customIn, outputPer1M: customOut },
      ];

      const header = [
        padRight('Model', 20),
        padLeft('$/1M In', 9),
        padLeft('$/1M Out', 10),
        padLeft('Per Req', 12),
        padLeft(`Total (${requests.toLocaleString()})`, 16),
      ].join(' ');

      const divider = '-'.repeat(header.length);

      const rows = models.map((m) => {
        const perReq =
          (inputTokens / 1_000_000) * m.inputPer1M +
          (outputTokens / 1_000_000) * m.outputPer1M;
        const total = perReq * requests;

        return [
          padRight(m.name.slice(0, 20), 20),
          padLeft(`$${m.inputPer1M.toFixed(2)}`, 9),
          padLeft(`$${m.outputPer1M.toFixed(2)}`, 10),
          padLeft(formatUsd(perReq), 12),
          padLeft(formatUsd(total), 16),
        ].join(' ');
      });

      const totalInput = inputTokens * requests;
      const totalOutput = outputTokens * requests;

      const output = [
        `Workload: ${inputTokens.toLocaleString()} in + ${outputTokens.toLocaleString()} out tokens x ${requests.toLocaleString()} requests`,
        `Volume:   ${totalInput.toLocaleString()} input tokens | ${totalOutput.toLocaleString()} output tokens`,
        '',
        header,
        divider,
        ...rows,
      ].join('\n');

      return {
        output,
        info: `Compared ${models.length} models for ${requests.toLocaleString()} requests`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Failed to calculate AI costs.';
      return {
        output: '',
        error: `Could not calculate AI costs: ${detail}`,
      };
    }
  },
};

export default aiCostCalculatorTool;
