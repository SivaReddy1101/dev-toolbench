import type { TextToolDefinition, ToolOptionValues } from '../types';

function extractQueryString(input: string): string {
  const qIdx = input.indexOf('?');
  let raw = input;
  if (/^https?:\/\//i.test(input) && qIdx !== -1) {
    raw = input.slice(qIdx + 1);
  } else if (input.startsWith('?')) {
    raw = input.slice(1);
  }
  const hashIdx = raw.indexOf('#');
  if (hashIdx !== -1) {
    raw = raw.slice(0, hashIdx);
  }
  return raw;
}

const queryStringParserTool: TextToolDefinition = {
  id: 'query-string-parser',
  name: 'Query String to JSON Converter',
  category: 'Data Conversion',
  description: 'Convert between URL query strings and JSON objects.',
  keywords: ['URL Query String ↔ JSON', 'query string ↔ json', 'query', 'querystring', 'url', 'searchparams', 'json', 'params'],
  kind: 'text',
  options: [
    {
      id: 'mode',
      label: 'Direction',
      type: 'select',
      defaultValue: 'qs-to-json',
      choices: [
        { value: 'qs-to-json', label: 'Query String → JSON' },
        { value: 'json-to-qs', label: 'JSON → Query String' },
      ],
    },
    {
      id: 'indent', showWhen: { option: 'mode', is: ['qs-to-json'] },
      label: 'JSON Indent',
      type: 'number',
      defaultValue: 2,
      min: 0,
      max: 8,
      step: 1,
    },
    {
      id: 'includeQuestionMark', showWhen: { option: 'mode', is: ['json-to-qs'] },
      label: 'Start with ?',
      type: 'boolean',
      defaultValue: false,
    },
  ],
  inputLabel: 'Input',
  outputLabel: 'Output',
  inputPlaceholder: '?search=dev+tools&tag=json&tag=yaml&page=1',
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '', error: 'Please enter a query string or JSON object.' };
    }

    const mode = String(options.mode ?? 'qs-to-json');
    const indent = Number(options.indent ?? 2);
    const includeQuestionMark = Boolean(options.includeQuestionMark ?? false);

    try {
      if (mode === 'qs-to-json') {
        const qs = extractQueryString(trimmed);
        const searchParams = new URLSearchParams(qs);
        const result: Record<string, string | string[]> = {};
        for (const [key, value] of searchParams.entries()) {
          const existing = result[key];
          if (existing === undefined) {
            result[key] = value;
          } else if (Array.isArray(existing)) {
            existing.push(value);
          } else {
            result[key] = [existing, value];
          }
        }
        return { output: JSON.stringify(result, null, indent) };
      } else {
        const parsed: unknown = JSON.parse(trimmed);
        if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return { output: '', error: 'JSON input must be an object of key-value pairs.' };
        }
        const searchParams = new URLSearchParams();
        for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
          if (value === undefined || value === null) continue;
          if (Array.isArray(value)) {
            for (const item of value) {
              if (item !== undefined && item !== null) {
                searchParams.append(key, String(item));
              }
            }
          } else if (typeof value === 'object') {
            searchParams.append(key, JSON.stringify(value));
          } else {
            searchParams.append(key, String(value));
          }
        }
        const qs = searchParams.toString();
        return { output: includeQuestionMark && qs ? `?${qs}` : qs };
      }
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to convert query string.',
      };
    }
  },
};

export default queryStringParserTool;
