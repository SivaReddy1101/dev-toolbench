import { encode } from 'gpt-tokenizer';
import type { TextToolDefinition, ToolOptionValues } from '../types';

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

const tokenCounterTool: TextToolDefinition = {
  id: 'token-counter',
  name: 'AI Token Counter',
  category: 'AI Helpers',
  description:
    'Count exact OpenAI tokens (o200k_base via gpt-tokenizer), estimated Claude/Gemini tokens, and text stats.',
  keywords: ['token counter', 'token', 'tokenizer', 'openai', 'gpt', 'claude', 'gemini', 'llm', 'count', 'bpe'],
  kind: 'text',
  resultView: { kind: 'fields' },
  inputPlaceholder: 'Paste prompt or text here to count tokens...',
  outputPlaceholder: 'Token counts and text statistics will appear here...',
  options: [
    {
      id: 'showTokenIds',
      label: 'Show token IDs',
      type: 'boolean',
      defaultValue: false,
      description: 'Include the encoded BPE token ID array in the output.',
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    try {
      const tokens = encode(input);
      const openaiTokens = tokens.length;
      const chars = input.length;
      const charsNoSpaces = input.replace(/\s+/g, '').length;
      const words = countWords(input);
      const lines = input.split(/\r?\n/).length;
      const bytes = new TextEncoder().encode(input).length;

      // Claude and Gemini tokenizers are not public, so scale the exact o200k count instead of
      // dividing characters: that follows code, whitespace and non-English text (where a
      // chars-per-token guess can be off several times). Claude usually needs more tokens than
      // o200k for the same text; Gemini about the same.
      const estimate = (mid: number, low: number, high: number) => {
        const n = (f: number) => Math.max(1, Math.round(openaiTokens * f)).toLocaleString();
        return `~${n(mid)} (likely ${n(low)}–${n(high)})`;
      };

      const report = [
        '=== Token Counts ===',
        `OpenAI (o200k_base, exact): ${openaiTokens.toLocaleString()}`,
        `Claude (estimated):         ${estimate(1.2, 1.1, 1.35)}`,
        `Gemini (estimated):         ${estimate(1.0, 0.9, 1.1)}`,
        "Note: Claude/Gemini are estimated from the OpenAI count; exact numbers need the provider's count-tokens API.",
        '',
        '=== Text Statistics ===',
        `Characters (with spaces):   ${chars.toLocaleString()}`,
        `Characters (no spaces):     ${charsNoSpaces.toLocaleString()}`,
        `Words:                      ${words.toLocaleString()}`,
        `Lines:                      ${lines.toLocaleString()}`,
        `UTF-8 Bytes:                ${bytes.toLocaleString()}`,
        `Avg chars / OpenAI token:   ${openaiTokens > 0 ? (chars / openaiTokens).toFixed(2) : '0.00'}`,
      ];

      if (options.showTokenIds) {
        report.push('', '=== OpenAI Token IDs ===', JSON.stringify(tokens));
      }

      return {
        output: report.join('\n'),
        info: `${openaiTokens.toLocaleString()} OpenAI tokens | ${words.toLocaleString()} words | ${chars.toLocaleString()} chars`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Failed to count tokens.';
      return {
        output: '',
        error: `Could not count tokens: ${detail}`,
      };
    }
  },
};

export default tokenCounterTool;
