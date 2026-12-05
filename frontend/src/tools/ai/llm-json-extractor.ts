import type { TextToolDefinition, ToolOptionValues } from '../types';

function extractBalancedJsonCandidates(text: string): string[] {
  const candidates: string[] = [];
  let i = 0;

  while (i < text.length) {
    const ch = text[i];
    if (ch !== '{' && ch !== '[') {
      i++;
      continue;
    }

    const openChar = ch;
    const closeChar = ch === '{' ? '}' : ']';
    let depth = 0;
    let inString = false;
    let escaped = false;
    let endIdx = -1;

    for (let j = i; j < text.length; j++) {
      const c = text[j];
      if (escaped) {
        escaped = false;
        continue;
      }
      if (c === '\\' && inString) {
        escaped = true;
        continue;
      }
      if (c === '"') {
        inString = !inString;
        continue;
      }
      if (inString) continue;

      if (c === openChar) {
        depth++;
      } else if (c === closeChar) {
        depth--;
        if (depth === 0) {
          endIdx = j;
          break;
        }
      }
    }

    if (endIdx !== -1) {
      candidates.push(text.slice(i, endIdx + 1));
      i = endIdx + 1;
    } else {
      i++;
    }
  }

  return candidates;
}

function extractAllValidJson(input: string): unknown[] {
  const trimmed = input.trim();
  if (!trimmed) return [];

  // 1. Direct parse
  try {
    return [JSON.parse(trimmed)];
  } catch {
    // Continue to fence and prose extraction
  }

  const results: unknown[] = [];

  // 2. Markdown code fences (```json ... ``` or ``` ... ```)
  const fenceRegex = /```(?:json|JSON)?\s*([\s\S]*?)```/g;
  let match: RegExpExecArray | null;

  while ((match = fenceRegex.exec(input)) !== null) {
    const inner = match[1].trim();
    if (!inner) continue;
    try {
      const parsed = JSON.parse(inner);
      results.push(parsed);
    } catch {
      // Try balanced candidates inside the fence
      const innerCandidates = extractBalancedJsonCandidates(inner);
      for (const cand of innerCandidates) {
        try {
          results.push(JSON.parse(cand));
        } catch {
          // ignore
        }
      }
    }
  }

  if (results.length > 0) {
    return results;
  }

  // 3. Scan surrounding prose for balanced {...} or [...] blocks
  const candidates = extractBalancedJsonCandidates(input);
  for (const cand of candidates) {
    try {
      results.push(JSON.parse(cand));
    } catch {
      // ignore non-JSON braces/brackets in prose
    }
  }

  return results;
}

const llmJsonExtractorTool: TextToolDefinition = {
  id: 'llm-json-extractor',
  name: 'JSON Extractor for AI Replies',
  category: 'AI Helpers',
  description: 'Extract and parse valid JSON from markdown code fences or surrounding LLM prose.',
  keywords: ['Pull JSON Out of an AI Reply', 'llm json extractor', 'llm', 'json', 'extract', 'markdown', 'fence', 'parse', 'cleanup', 'ai'],
  kind: 'text',
  inputPlaceholder: 'Paste LLM response containing ```json ... ``` or inline JSON...',
  outputPlaceholder: 'Extracted JSON will appear here...',
  options: [
    {
      id: 'format',
      label: 'Format',
      type: 'select',
      defaultValue: 'pretty',
      choices: [
        { value: 'pretty', label: 'Pretty (2 spaces)' },
        { value: 'minify', label: 'Minify' },
      ],
    },
    {
      id: 'extractAll',
      label: 'Extract all blocks',
      type: 'boolean',
      defaultValue: false,
      description: 'When multiple JSON blocks exist, return all of them in a JSON array.',
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input.trim()) {
      return { output: '' };
    }

    try {
      const extracted = extractAllValidJson(input);
      if (extracted.length === 0) {
        return {
          output: '',
          error: 'No valid JSON object or array found in the input text.',
        };
      }

      const indent = options.format === 'minify' ? undefined : 2;
      const value =
        options.extractAll && extracted.length > 1 ? extracted : extracted[0];
      const output = JSON.stringify(value, null, indent);

      return {
        output,
        info:
          extracted.length === 1
            ? 'Extracted 1 JSON value'
            : options.extractAll
              ? `Extracted ${extracted.length} JSON values`
              : `Extracted first of ${extracted.length} JSON values`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Failed to extract JSON.';
      return {
        output: '',
        error: `Could not extract JSON: ${detail}`,
      };
    }
  },
};

export default llmJsonExtractorTool;
