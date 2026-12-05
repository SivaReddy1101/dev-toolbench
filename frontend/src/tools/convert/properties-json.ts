import type { TextToolDefinition, ToolOptionValues } from '../types';

function unescapeProperties(str: string): string {
  let out = '';
  for (let i = 0; i < str.length; i++) {
    if (str[i] === '\\' && i + 1 < str.length) {
      const next = str[i + 1];
      if (next === 'n') {
        out += '\n';
        i += 1;
      } else if (next === 'r') {
        out += '\r';
        i += 1;
      } else if (next === 't') {
        out += '\t';
        i += 1;
      } else if (next === 'f') {
        out += '\f';
        i += 1;
      } else if (next === 'u' && i + 5 < str.length) {
        const hex = str.slice(i + 2, i + 6);
        if (/^[0-9a-fA-F]{4}$/.test(hex)) {
          out += String.fromCharCode(parseInt(hex, 16));
          i += 5;
        } else {
          out += next;
          i += 1;
        }
      } else {
        out += next;
        i += 1;
      }
    } else {
      out += str[i];
    }
  }
  return out;
}

function hasTrailingOddBackslashes(line: string): boolean {
  let count = 0;
  for (let i = line.length - 1; i >= 0 && line[i] === '\\'; i--) {
    count++;
  }
  return count % 2 === 1;
}

function parseProperties(input: string): Record<string, string> {
  const rawLines = input.split(/\r?\n/);
  const logicalLines: string[] = [];
  let buffer = '';
  let continuing = false;

  for (const rawLine of rawLines) {
    const line = continuing ? rawLine.replace(/^\s+/, '') : rawLine;
    if (!continuing) {
      const trimmed = line.trimStart();
      if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('!')) {
        continue;
      }
    }

    if (hasTrailingOddBackslashes(line)) {
      buffer += line.slice(0, -1);
      continuing = true;
    } else {
      buffer += line;
      logicalLines.push(buffer);
      buffer = '';
      continuing = false;
    }
  }
  if (buffer) {
    logicalLines.push(buffer);
  }

  const result: Record<string, string> = {};
  for (const line of logicalLines) {
    const trimmed = line.trimStart();
    if (!trimmed) continue;

    let sepIndex = -1;
    let i = 0;
    while (i < trimmed.length) {
      const ch = trimmed[i];
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (ch === '=' || ch === ':' || ch === ' ' || ch === '\t') {
        sepIndex = i;
        break;
      }
      i += 1;
    }

    if (sepIndex === -1) {
      result[unescapeProperties(trimmed)] = '';
      continue;
    }

    const key = unescapeProperties(trimmed.slice(0, sepIndex));
    let rest = trimmed.slice(sepIndex);
    rest = rest.replace(/^[ \t]*[:=]?[ \t]*/, '');
    result[key] = unescapeProperties(rest);
  }

  return result;
}

function flattenObject(
  obj: Record<string, unknown>,
  prefix = '',
  out: Array<[string, string]> = []
): Array<[string, string]> {
  for (const [k, v] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      flattenObject(v as Record<string, unknown>, fullKey, out);
    } else {
      const str =
        v === null || v === undefined
          ? ''
          : Array.isArray(v)
            ? JSON.stringify(v)
            : String(v);
      out.push([fullKey, str]);
    }
  }
  return out;
}

function escapePropertyKey(key: string): string {
  return key.replace(/\\/g, '\\\\').replace(/([=:\s])/g, '\\$1');
}

function escapePropertyValue(val: string): string {
  return val
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t');
}

const propertiesJsonTool: TextToolDefinition = {
  id: 'properties-json',
  name: '.properties to JSON Converter',
  category: 'Data Conversion',
  description: 'Convert between Java .properties files and JSON objects.',
  keywords: ['Java .properties ↔ JSON', '.properties ↔ json', 'properties', 'java', 'spring', 'json', 'config', 'convert'],
  kind: 'text',
  options: [
    {
      id: 'mode',
      label: 'Direction',
      type: 'select',
      defaultValue: 'properties-to-json',
      choices: [
        { value: 'properties-to-json', label: '.properties → JSON' },
        { value: 'json-to-properties', label: 'JSON → .properties' },
      ],
    },
    {
      id: 'separator', showWhen: { option: 'mode', is: ['json-to-properties'] },
      label: 'Separator',
      type: 'select',
      defaultValue: '=',
      choices: [
        { value: '=', label: 'Equals (=)' },
        { value: ':', label: 'Colon (:)' },
      ],
    },
    {
      id: 'indent', showWhen: { option: 'mode', is: ['properties-to-json'] },
      label: 'JSON Indent',
      type: 'number',
      defaultValue: 2,
      min: 0,
      max: 8,
      step: 1,
    },
  ],
  inputLabel: 'Input',
  outputLabel: 'Output',
  inputPlaceholder: 'server.port=8080\nspring.application.name=demo',
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '', error: 'Please enter .properties or JSON input.' };
    }

    const mode = String(options.mode ?? 'properties-to-json');
    const separator = String(options.separator ?? '=');
    const indent = Number(options.indent ?? 2);

    try {
      if (mode === 'properties-to-json') {
        const parsed = parseProperties(input);
        return { output: JSON.stringify(parsed, null, indent) };
      } else {
        const parsed: unknown = JSON.parse(trimmed);
        if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return { output: '', error: 'JSON input must be an object.' };
        }
        const entries = flattenObject(parsed as Record<string, unknown>);
        const lines = entries.map(
          ([k, v]) => `${escapePropertyKey(k)}${separator}${escapePropertyValue(v)}`
        );
        return { output: lines.join('\n') };
      }
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to convert between .properties and JSON.',
      };
    }
  },
};

export default propertiesJsonTool;
