import type { TextToolDefinition, ToolOptionValues } from '../types';
import { JSONPATH_REFERENCE } from '../../data/references';

type PathSegment =
  | { kind: 'child'; key: string }
  | { kind: 'wildcard' }
  | { kind: 'recursive'; key: string | null }
  | { kind: 'index'; index: number }
  | { kind: 'slice'; start: number | null; end: number | null; step: number | null }
  | { kind: 'union'; items: Array<string | number> };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function parseJsonPath(expr: string): PathSegment[] {
  const path = expr.trim();
  if (!path.startsWith('$')) {
    throw new Error('JSONPath expression must start with "$".');
  }

  const segments: PathSegment[] = [];
  let i = 1;
  const len = path.length;

  while (i < len) {
    if (path[i] === '.') {
      if (path[i + 1] === '.') {
        i += 2;
        if (i >= len) {
          throw new Error('Incomplete recursive descent ".." at end of path.');
        }
        if (path[i] === '*') {
          segments.push({ kind: 'recursive', key: null });
          i++;
        } else if (path[i] === '[') {
          segments.push({ kind: 'recursive', key: null });
        } else {
          let j = i;
          while (j < len && path[j] !== '.' && path[j] !== '[') {
            j++;
          }
          const key = path.slice(i, j);
          if (!key) {
            throw new Error(`Expected property name after ".." at position ${i}.`);
          }
          segments.push({ kind: 'recursive', key });
          i = j;
        }
        continue;
      }

      i++;
      if (i >= len) {
        throw new Error('Unexpected trailing "." in JSONPath.');
      }
      if (path[i] === '*') {
        segments.push({ kind: 'wildcard' });
        i++;
      } else {
        let j = i;
        while (j < len && path[j] !== '.' && path[j] !== '[') {
          j++;
        }
        const key = path.slice(i, j);
        if (!key) {
          throw new Error(`Expected property name after "." at position ${i}.`);
        }
        segments.push({ kind: 'child', key });
        i = j;
      }
      continue;
    }

    if (path[i] === '[') {
      const closeIdx = findClosingBracket(path, i + 1);
      if (closeIdx === -1) {
        throw new Error(`Unclosed "[" at position ${i}.`);
      }
      const inner = path.slice(i + 1, closeIdx).trim();
      segments.push(parseBracketSegment(inner));
      i = closeIdx + 1;
      continue;
    }

    throw new Error(`Unexpected character "${path[i]}" at position ${i}.`);
  }

  return segments;
}

function findClosingBracket(path: string, start: number): number {
  let quote: string | null = null;
  for (let i = start; i < path.length; i++) {
    const ch = path[i];
    if (quote) {
      if (ch === '\\') {
        i++;
      } else if (ch === quote) {
        quote = null;
      }
    } else if (ch === "'" || ch === '"') {
      quote = ch;
    } else if (ch === ']') {
      return i;
    }
  }
  return -1;
}

function unquote(raw: string): string {
  const quote = raw[0];
  let out = '';
  for (let i = 1; i < raw.length - 1; i++) {
    if (raw[i] === '\\' && i + 1 < raw.length - 1) {
      i++;
    }
    out += raw[i];
  }
  if (raw[raw.length - 1] !== quote) {
    throw new Error(`Unterminated string literal ${raw}.`);
  }
  return out;
}

function parseBracketSegment(inner: string): PathSegment {
  if (!inner) {
    throw new Error('Empty bracket expression "[]" is not allowed.');
  }
  if (inner === '*') {
    return { kind: 'wildcard' };
  }

  if (
    (inner.startsWith("'") && inner.endsWith("'")) ||
    (inner.startsWith('"') && inner.endsWith('"'))
  ) {
    return { kind: 'child', key: unquote(inner) };
  }

  if (inner.includes(':')) {
    const parts = inner.split(':').map((p) => p.trim());
    if (parts.length > 3) {
      throw new Error(`Invalid slice expression "[${inner}]".`);
    }
    const parseOptInt = (val: string): number | null => {
      if (val === '') {
        return null;
      }
      if (!/^-?\d+$/.test(val)) {
        throw new Error(`Invalid slice bound "${val}" in "[${inner}]".`);
      }
      return Number.parseInt(val, 10);
    };
    return {
      kind: 'slice',
      start: parseOptInt(parts[0] ?? ''),
      end: parseOptInt(parts[1] ?? ''),
      step: parseOptInt(parts[2] ?? ''),
    };
  }

  if (inner.includes(',')) {
    const parts = inner.split(',').map((p) => p.trim());
    const items: Array<string | number> = parts.map((p) => {
      if (
        (p.startsWith("'") && p.endsWith("'")) ||
        (p.startsWith('"') && p.endsWith('"'))
      ) {
        return unquote(p);
      }
      if (/^-?\d+$/.test(p)) {
        return Number.parseInt(p, 10);
      }
      throw new Error(`Invalid union item "${p}" in "[${inner}]".`);
    });
    return { kind: 'union', items };
  }

  if (/^-?\d+$/.test(inner)) {
    return { kind: 'index', index: Number.parseInt(inner, 10) };
  }

  throw new Error(`Unsupported bracket expression "[${inner}]".`);
}

function collectDescendants(node: unknown, key: string | null, out: unknown[]): void {
  if (Array.isArray(node)) {
    for (const item of node) {
      if (key === null) {
        out.push(item);
      }
      collectDescendants(item, key, out);
    }
  } else if (isPlainObject(node)) {
    for (const [k, v] of Object.entries(node)) {
      if (key === null || k === key) {
        out.push(v);
      }
      collectDescendants(v, key, out);
    }
  }
}

function applySlice(arr: unknown[], start: number | null, end: number | null, step: number | null): unknown[] {
  const len = arr.length;
  const s = step === null ? 1 : step;
  if (s === 0) {
    throw new Error('Slice step cannot be 0.');
  }

  const normalize = (idx: number): number => {
    const resolved = idx < 0 ? len + idx : idx;
    if (resolved < 0) return s > 0 ? 0 : -1;
    if (resolved >= len) return s > 0 ? len : len - 1;
    return resolved;
  };

  const results: unknown[] = [];
  if (s > 0) {
    const from = start === null ? 0 : normalize(start);
    const to = end === null ? len : normalize(end);
    for (let i = from; i < to; i += s) {
      if (i >= 0 && i < len) {
        results.push(arr[i]);
      }
    }
  } else {
    const from = start === null ? len - 1 : normalize(start);
    const to = end === null ? -1 : normalize(end);
    for (let i = from; i > to; i += s) {
      if (i >= 0 && i < len) {
        results.push(arr[i]);
      }
    }
  }
  return results;
}

function evaluateJsonPath(root: unknown, expr: string): unknown[] {
  const segments = parseJsonPath(expr);
  let current: unknown[] = [root];

  for (const seg of segments) {
    const next: unknown[] = [];

    for (const node of current) {
      switch (seg.kind) {
        case 'child': {
          if (isPlainObject(node) && Object.prototype.hasOwnProperty.call(node, seg.key)) {
            next.push(node[seg.key]);
          }
          break;
        }
        case 'wildcard': {
          if (Array.isArray(node)) {
            next.push(...node);
          } else if (isPlainObject(node)) {
            next.push(...Object.values(node));
          }
          break;
        }
        case 'recursive': {
          if (seg.key === null) {
            next.push(node);
          }
          collectDescendants(node, seg.key, next);
          break;
        }
        case 'index': {
          if (Array.isArray(node)) {
            const idx = seg.index < 0 ? node.length + seg.index : seg.index;
            if (idx >= 0 && idx < node.length) {
              next.push(node[idx]);
            }
          }
          break;
        }
        case 'slice': {
          if (Array.isArray(node)) {
            next.push(...applySlice(node, seg.start, seg.end, seg.step));
          }
          break;
        }
        case 'union': {
          for (const item of seg.items) {
            if (typeof item === 'number' && Array.isArray(node)) {
              const idx = item < 0 ? node.length + item : item;
              if (idx >= 0 && idx < node.length) {
                next.push(node[idx]);
              }
            } else if (typeof item === 'string' && isPlainObject(node)) {
              if (Object.prototype.hasOwnProperty.call(node, item)) {
                next.push(node[item]);
              }
            }
          }
          break;
        }
      }
    }

    current = next;
  }

  return current;
}

const jsonpathTesterTool: TextToolDefinition = {
  id: 'jsonpath-tester',
  name: 'JSONPath Query Tester',
  category: 'JSON Tools',
  description: 'Evaluate JSONPath expressions ($, .key, [index], [*], ..key, [start:end]) against JSON.',
  keywords: ['JSONPath Tester (Query JSON)', 'jsonpath tester', 'jsonpath', 'json', 'query', 'path', 'filter', 'extract'],
  kind: 'text',
  reference: JSONPATH_REFERENCE,
  inputPlaceholder: 'Paste JSON here, e.g. {"items":[{"name":"a"},{"name":"b"}]}',
  outputPlaceholder: 'Matched values will appear here...',
  options: [
    {
      id: 'path',
      label: 'JSONPath',
      type: 'text',
      defaultValue: '$',
      placeholder: 'e.g. $.items[*].name',
    },
  ],
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Invalid JSON syntax.';
      return {
        output: '',
        error: `Could not parse JSON: ${detail}`,
      };
    }

    const expr = String(options.path ?? '$').trim() || '$';
    try {
      const matches = evaluateJsonPath(parsed, expr);
      const output = JSON.stringify(matches, null, 2);
      return {
        output,
        info: `${matches.length} ${matches.length === 1 ? 'match' : 'matches'}`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Invalid JSONPath expression.';
      return {
        output: '',
        error: `Invalid JSONPath: ${detail}`,
      };
    }
  },
};

export default jsonpathTesterTool;
