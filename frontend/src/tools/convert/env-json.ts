import type { TextToolDefinition, ToolOptionValues } from '../types';

function unescapeDoubleQuoted(val: string): string {
  return val
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, '\\');
}

function parseEnv(input: string): Record<string, string> {
  const result: Record<string, string> = {};
  const lines = input.split(/\r?\n/);

  for (const rawLine of lines) {
    let line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    if (line.startsWith('export ') || line.startsWith('export\t')) {
      line = line.slice(6).trim();
    }

    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;

    const key = line.slice(0, eqIdx).trim();
    if (!key) continue;

    let value = line.slice(eqIdx + 1).trim();

    if (value.startsWith('"') && value.endsWith('"') && value.length >= 2) {
      value = unescapeDoubleQuoted(value.slice(1, -1));
    } else if (value.startsWith("'") && value.endsWith("'") && value.length >= 2) {
      value = value.slice(1, -1);
    } else {
      const commentMatch = value.match(/\s+#/);
      if (commentMatch && commentMatch.index !== undefined) {
        value = value.slice(0, commentMatch.index).trimEnd();
      }
    }

    result[key] = value;
  }

  return result;
}

function formatEnvValue(val: unknown, quoteStyle: string): string {
  const str =
    val === null || val === undefined
      ? ''
      : typeof val === 'object'
        ? JSON.stringify(val)
        : String(val);

  if (quoteStyle === 'none') {
    return str.replace(/\r?\n/g, '\\n');
  }

  const needsQuote =
    quoteStyle === 'double' ||
    /[\s#"'\\]/.test(str) ||
    str !== str.trim();

  if (!needsQuote) {
    return str;
  }

  const escaped = str
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n')
    .replace(/\t/g, '\\t');
  return `"${escaped}"`;
}

const envJsonTool: TextToolDefinition = {
  id: 'env-json',
  name: '.env to JSON Converter',
  category: 'Data Conversion',
  description: 'Convert between .env environment files and JSON objects.',
  keywords: ['.env File ↔ JSON', '.env ↔ json', 'env', 'dotenv', 'json', 'environment', 'variables', 'config'],
  kind: 'text',
  options: [
    {
      id: 'mode',
      label: 'Direction',
      type: 'select',
      defaultValue: 'env-to-json',
      choices: [
        { value: 'env-to-json', label: '.env → JSON' },
        { value: 'json-to-env', label: 'JSON → .env' },
      ],
    },
    {
      id: 'indent', showWhen: { option: 'mode', is: ['env-to-json'] },
      label: 'JSON Indent',
      type: 'number',
      defaultValue: 2,
      min: 0,
      max: 8,
      step: 1,
    },
    {
      id: 'quoteStyle', showWhen: { option: 'mode', is: ['json-to-env'] },
      label: 'Quote values',
      type: 'select',
      defaultValue: 'auto',
      choices: [
        { value: 'auto', label: 'Auto (quote when needed)' },
        { value: 'double', label: 'Always double-quote' },
        { value: 'none', label: 'Never quote' },
      ],
    },
  ],
  inputLabel: 'Input',
  outputLabel: 'Output',
  inputPlaceholder: 'PORT=3000\nDATABASE_URL="postgres://localhost/app"\n# Comment',
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '', error: 'Please enter .env or JSON input.' };
    }

    const mode = String(options.mode ?? 'env-to-json');
    const indent = Number(options.indent ?? 2);
    const quoteStyle = String(options.quoteStyle ?? 'auto');

    try {
      if (mode === 'env-to-json') {
        const parsed = parseEnv(input);
        return { output: JSON.stringify(parsed, null, indent) };
      } else {
        const parsed: unknown = JSON.parse(trimmed);
        if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return { output: '', error: 'JSON input must be an object of key-value pairs.' };
        }
        const lines = Object.entries(parsed as Record<string, unknown>).map(
          ([key, val]) => `${key}=${formatEnvValue(val, quoteStyle)}`
        );
        return { output: lines.join('\n') };
      }
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to convert between .env and JSON.',
      };
    }
  },
};

export default envJsonTool;
