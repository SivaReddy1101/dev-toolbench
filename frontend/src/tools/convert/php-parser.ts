import type { TextToolDefinition, ToolOptionValues } from '../types';

function toArrayOrObject(entries: Array<[string | number, unknown]>, isObject: boolean): unknown {
  if (!isObject && entries.length === 0) {
    return [];
  }
  if (
    !isObject &&
    entries.every(([k], idx) => typeof k === 'number' && k === idx)
  ) {
    return entries.map(([, v]) => v);
  }
  const obj: Record<string, unknown> = {};
  for (const [k, v] of entries) {
    obj[String(k)] = v;
  }
  return obj;
}

class VarDumpParser {
  private pos = 0;
  private readonly src: string;

  constructor(src: string) {
    this.src = src;
  }

  private skipWs(): void {
    while (this.pos < this.src.length && /\s/.test(this.src[this.pos])) {
      this.pos++;
    }
  }

  private match(prefix: string): boolean {
    return this.src.startsWith(prefix, this.pos);
  }

  parseValue(): unknown {
    this.skipWs();
    if (this.pos >= this.src.length) {
      throw new Error('Unexpected end of var_dump input.');
    }

    if (this.match('NULL')) {
      this.pos += 4;
      return null;
    }

    const boolMatch = this.src.slice(this.pos).match(/^bool\((true|false)\)/);
    if (boolMatch) {
      this.pos += boolMatch[0].length;
      return boolMatch[1] === 'true';
    }

    const intMatch = this.src.slice(this.pos).match(/^int\((-?\d+)\)/);
    if (intMatch) {
      this.pos += intMatch[0].length;
      return Number(intMatch[1]);
    }

    const floatMatch = this.src.slice(this.pos).match(/^float\((-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\)/);
    if (floatMatch) {
      this.pos += floatMatch[0].length;
      return Number(floatMatch[1]);
    }

    const strHeader = this.src.slice(this.pos).match(/^string\((\d+)\)\s*"/);
    if (strHeader) {
      const byteLen = Number(strHeader[1]);
      this.pos += strHeader[0].length;
      if (this.pos + byteLen <= this.src.length && this.src[this.pos + byteLen] === '"') {
        const val = this.src.slice(this.pos, this.pos + byteLen);
        this.pos += byteLen + 1;
        return val;
      }
      const closeIdx = this.src.indexOf('"', this.pos);
      if (closeIdx === -1) {
        throw new Error('Unterminated string in var_dump output.');
      }
      const val = this.src.slice(this.pos, closeIdx);
      this.pos = closeIdx + 1;
      return val;
    }

    const arrHeader = this.src.slice(this.pos).match(/^array\(\d+\)\s*\{/);
    if (arrHeader) {
      this.pos += arrHeader[0].length;
      return this.parseBlock(false);
    }

    const objHeader = this.src
      .slice(this.pos)
      .match(/^object\([^)]+\)(?:#\d+)?\s*\(\d+\)\s*\{/);
    if (objHeader) {
      this.pos += objHeader[0].length;
      return this.parseBlock(true);
    }

    throw new Error(`Unexpected token near "${this.src.slice(this.pos, this.pos + 20)}".`);
  }

  private parseBlock(isObject: boolean): unknown {
    const entries: Array<[string | number, unknown]> = [];
    while (true) {
      this.skipWs();
      if (this.pos >= this.src.length) {
        throw new Error('Unterminated block in var_dump output.');
      }
      if (this.src[this.pos] === '}') {
        this.pos++;
        break;
      }
      if (this.src[this.pos] !== '[') {
        throw new Error(`Expected '[' key in var_dump block near "${this.src.slice(this.pos, this.pos + 20)}".`);
      }
      this.pos++;
      let key: string | number;
      if (this.src[this.pos] === '"') {
        this.pos++;
        const endKey = this.src.indexOf('"]', this.pos);
        if (endKey === -1) {
          throw new Error('Unterminated string key in var_dump output.');
        }
        key = this.src.slice(this.pos, endKey);
        this.pos = endKey + 2;
      } else {
        const endBracket = this.src.indexOf(']', this.pos);
        if (endBracket === -1) {
          throw new Error('Unterminated numeric key in var_dump output.');
        }
        const rawKey = this.src.slice(this.pos, endBracket).trim();
        key = /^-?\d+$/.test(rawKey) ? Number(rawKey) : rawKey;
        this.pos = endBracket + 1;
      }

      this.skipWs();
      if (!this.match('=>')) {
        throw new Error(`Expected '=>' after key [${String(key)}] in var_dump output.`);
      }
      this.pos += 2;
      const value = this.parseValue();
      entries.push([key, value]);
    }
    return toArrayOrObject(entries, isObject);
  }
}

function parsePrintR(input: string): unknown {
  const lines = input.split(/\r?\n/);
  let idx = 0;

  while (idx < lines.length && !lines[idx].trim()) {
    idx++;
  }
  if (idx >= lines.length) {
    throw new Error('Empty print_r output.');
  }

  const first = lines[idx].trim();
  if (!/^Array$/i.test(first) && !/Object$/i.test(first)) {
    throw new Error('Unrecognized print_r format. Expected "Array" or "... Object".');
  }

  function parseBlock(isObject: boolean): unknown {
    idx++;
    while (idx < lines.length && !lines[idx].trim()) {
      idx++;
    }
    if (idx >= lines.length || lines[idx].trim() !== '(') {
      throw new Error('Expected "(" in print_r output.');
    }
    idx++;

    const entries: Array<[string | number, unknown]> = [];
    while (idx < lines.length) {
      const line = lines[idx];
      const trimmed = line.trim();
      if (trimmed === ')') {
        idx++;
        return toArrayOrObject(entries, isObject);
      }
      if (!trimmed) {
        idx++;
        continue;
      }

      const keyMatch = line.match(/^\s*\[([^\]]+)\]\s*=>\s*(.*)$/);
      if (!keyMatch) {
        idx++;
        continue;
      }

      const rawKey = keyMatch[1];
      const key: string | number = /^\d+$/.test(rawKey) ? Number(rawKey) : rawKey;
      const rest = keyMatch[2].trim();

      if (/^Array$/i.test(rest) || /Object$/i.test(rest)) {
        const nestedIsObj = /Object$/i.test(rest);
        entries.push([key, parseBlock(nestedIsObj)]);
      } else {
        const valueLines = [rest];
        idx++;
        while (idx < lines.length) {
          const nextTrimmed = lines[idx].trim();
          if (nextTrimmed === ')' || /^\s*\[[^\]]+\]\s*=>/.test(lines[idx])) {
            break;
          }
          valueLines.push(lines[idx]);
          idx++;
        }
        entries.push([key, valueLines.join('\n').trim()]);
      }
    }

    throw new Error('Unterminated "(" block in print_r output.');
  }

  return parseBlock(/Object$/i.test(first));
}

const phpParserTool: TextToolDefinition = {
  id: 'php-parser',
  name: 'PHP print_r & var_dump to JSON',
  category: 'Data Conversion',
  description: 'Parse PHP print_r() or var_dump() output into formatted JSON.',
  keywords: ['PHP print_r / var_dump → JSON', 'php', 'print_r', 'var_dump', 'json', 'array', 'object', 'parse'],
  kind: 'text',
  allowSwap: false,
  options: [
    {
      id: 'indent',
      label: 'JSON Indent',
      type: 'number',
      defaultValue: 2,
      min: 0,
      max: 8,
      step: 1,
    },
  ],
  inputLabel: 'PHP print_r() or var_dump() Output',
  outputLabel: 'JSON Output',
  inputPlaceholder:
    'Array\n(\n    [name] => Alice\n    [roles] => Array\n        (\n            [0] => admin\n        )\n)',
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '', error: 'Please enter PHP print_r() or var_dump() output.' };
    }

    const indent = Number(options.indent ?? 2);

    try {
      const isVarDump =
        /^(?:array\(\d+\)|object\(|string\(\d+\)|int\(|float\(|bool\(|NULL)/.test(trimmed);

      const parsed = isVarDump
        ? new VarDumpParser(trimmed).parseValue()
        : parsePrintR(trimmed);

      return { output: JSON.stringify(parsed, null, indent) };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to parse PHP output.',
      };
    }
  },
};

export default phpParserTool;
