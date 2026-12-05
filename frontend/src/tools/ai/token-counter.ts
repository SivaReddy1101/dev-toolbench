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

      // Heuristic estimates for Claude (~3.8 chars/token) and Gemini (~4.0 chars/token)
      const estimatedClaude = Math.max(1, Math.ceil(chars / 3.8));
      const estimatedGemini = Math.max(1, Math.ceil(chars / 4.0));

      const report = [
        '=== Token Counts ===',
        `OpenAI (o200k_base, exact): ${openaiTokens.toLocaleString()}`,
        `Claude (estimated):         ~${estimatedClaude.toLocaleString()}`,
        `Gemini (estimated):         ~${estimatedGemini.toLocaleString()}`,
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
