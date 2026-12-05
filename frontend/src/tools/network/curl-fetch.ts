import type { TextToolDefinition } from '../types';
import { parseCurl, type ParsedCurlRequest } from './curl-parser';

function formatFetch(req: ParsedCurlRequest, useAsyncAwait: boolean): string {
  const hasHeaders = Object.keys(req.headers).length > 0;
  const hasBody = req.body !== null;
  const isDefaultGet = req.method === 'GET' && !hasHeaders && !hasBody;

  const urlLiteral = JSON.stringify(req.url);
  let callExpr: string;

  if (isDefaultGet) {
    callExpr = `fetch(${urlLiteral})`;
  } else {
    const optsLines: string[] = [];
    optsLines.push(`  method: ${JSON.stringify(req.method)},`);
    if (hasHeaders) {
      const headerEntries = Object.entries(req.headers)
        .map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)},`)
        .join('\n');
      optsLines.push(`  headers: {\n${headerEntries}\n  },`);
    }
    if (hasBody && req.body !== null) {
      let formattedBody = JSON.stringify(req.body);
      try {
        const parsed = JSON.parse(req.body);
        if (parsed !== null && typeof parsed === 'object') {
          formattedBody = `JSON.stringify(${JSON.stringify(parsed, null, 2).replace(/\n/g, '\n  ')})`;
        }
      } catch {
        // Keep raw string literal
      }
      optsLines.push(`  body: ${formattedBody},`);
    }
    callExpr = `fetch(${urlLiteral}, {\n${optsLines.join('\n')}\n})`;
  }

  if (useAsyncAwait) {
    return `const response = await ${callExpr};\nconst data = await response.json();`;
  }
  return `${callExpr}\n  .then((response) => response.json())\n  .then((data) => console.log(data));`;
}

function shellSingleQuote(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

function extractBalancedBlock(src: string, openIdx: number, openChar: string, closeChar: string): string {
  let depth = 0;
  let quote: string | null = null;
  for (let i = openIdx; i < src.length; i += 1) {
    const ch = src[i];
    if (quote) {
      if (ch === '\\') {
        i += 1;
        continue;
      }
      if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      continue;
    }
    if (ch === openChar) depth += 1;
    else if (ch === closeChar) {
      depth -= 1;
      if (depth === 0) {
        return src.slice(openIdx, i + 1);
      }
    }
  }
  throw new Error('Unbalanced parentheses or braces in fetch() call.');
}

function splitTopLevelArgs(argList: string): string[] {
  const args: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let start = 0;

  for (let i = 0; i < argList.length; i += 1) {
    const ch = argList[i];
    if (quote) {
      if (ch === '\\') {
        i += 1;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      continue;
    }
    if (ch === '(' || ch === '{' || ch === '[') depth += 1;
    else if (ch === ')' || ch === '}' || ch === ']') depth -= 1;
    else if (ch === ',' && depth === 0) {
      const part = argList.slice(start, i).trim();
      if (part) args.push(part);
      start = i + 1;
    }
  }
  const tail = argList.slice(start).trim();
  if (tail) args.push(tail);
  return args;
}

function unquoteJsString(expr: string): string | null {
  const t = expr.trim();
  if (
    (t.startsWith("'") && t.endsWith("'")) ||
    (t.startsWith('"') && t.endsWith('"')) ||
    (t.startsWith('`') && t.endsWith('`'))
  ) {
    return t
      .slice(1, -1)
      .replace(/\\n/g, '\n')
      .replace(/\\t/g, '\t')
      .replace(/\\(["'`\\])/g, '$1');
  }
  return null;
}

function parseKeyValueObject(objLiteral: string): Record<string, string> {
  const inner = objLiteral.trim().slice(1, -1).trim();
  if (!inner) return {};
  const result: Record<string, string> = {};
  const entries = splitTopLevelArgs(inner);
  for (const entry of entries) {
    const colonIdx = entry.indexOf(':');
    if (colonIdx === -1) continue;
    const rawKey = entry.slice(0, colonIdx).trim();
    const rawVal = entry.slice(colonIdx + 1).trim();
    const key = unquoteJsString(rawKey) ?? rawKey;
    const val = unquoteJsString(rawVal) ?? rawVal;
    if (key) result[key] = val;
  }
  return result;
}

function parseFetchToCurl(input: string): string {
  const fetchMatch = /\bfetch\s*\(/.exec(input);
  if (!fetchMatch) {
    throw new Error('Could not find a fetch(...) call in the input.');
  }
  const openParenIdx = input.indexOf('(', fetchMatch.index);
  const fullCall = extractBalancedBlock(input, openParenIdx, '(', ')');
  const argsInner = fullCall.slice(1, -1);
  const args = splitTopLevelArgs(argsInner);
  if (args.length === 0) {
    throw new Error('fetch() call is missing a URL argument.');
  }

  const url = unquoteJsString(args[0]);
  if (!url) {
    throw new Error('The first argument to fetch() must be a string literal URL.');
  }

  let method = 'GET';
  let headers: Record<string, string> = {};
  let body: string | null = null;

  if (args[1] && args[1].trim().startsWith('{')) {
    const optsInner = args[1].trim().slice(1, -1);
    const props = splitTopLevelArgs(optsInner);
    for (const prop of props) {
      const colonIdx = prop.indexOf(':');
      if (colonIdx === -1) continue;
      const rawKey = prop.slice(0, colonIdx).trim();
      const key = (unquoteJsString(rawKey) ?? rawKey).toLowerCase();
      const val = prop.slice(colonIdx + 1).trim();

      if (key === 'method') {
        method = (unquoteJsString(val) ?? val).toUpperCase();
      } else if (key === 'headers' && val.startsWith('{')) {
        headers = parseKeyValueObject(val);
      } else if (key === 'body') {
        if (val.startsWith('JSON.stringify(') && val.endsWith(')')) {
          const innerJson = val.slice('JSON.stringify('.length, -1).trim();
          try {
            // Normalize single quotes/unquoted keys isn't trivial, try direct JSON first
            const parsed = JSON.parse(innerJson);
            body = JSON.stringify(parsed);
          } catch {
            body = innerJson;
          }
        } else {
          body = unquoteJsString(val) ?? val;
        }
      }
    }
  }

  const lines: string[] = [`curl -X ${method} ${shellSingleQuote(url)}`];
  for (const [k, v] of Object.entries(headers)) {
    lines.push(`  -H ${shellSingleQuote(`${k}: ${v}`)}`);
  }
  if (body !== null) {
    lines.push(`  -d ${shellSingleQuote(body)}`);
  }
  return lines.join(' \\\n');
}

const tool: TextToolDefinition = {
  id: 'curl-fetch',
  name: 'cURL to fetch() Converter',
  category: 'HTTP & APIs',
  description: 'Convert between cURL commands and JavaScript fetch() calls.',
  keywords: ['cURL ↔ JavaScript fetch()', 'curl <-> fetch() converter', 'curl', 'fetch', 'http', 'request', 'javascript', 'api'],
  kind: 'text',
  inputLabel: 'Input (cURL or fetch)',
  outputLabel: 'Converted Output',
  inputPlaceholder: "curl -X POST https://api.example.com/users -H 'Content-Type: application/json' -d '{\"name\":\"Ada\"}'",
  outputPlaceholder: 'Converted code will appear here...',
  options: [
    {
      id: 'mode',
      label: 'Direction',
      type: 'select',
      defaultValue: 'curl-to-fetch',
      choices: [
        { value: 'curl-to-fetch', label: 'cURL -> fetch()' },
        { value: 'fetch-to-curl', label: 'fetch() -> cURL' },
      ],
    },
    {
      id: 'awaitStyle',
      label: 'Use async/await',
      type: 'boolean',
      defaultValue: true,
    },
  ],
  run: (input, options) => {
    if (!input.trim()) return { output: '' };
    const mode = String(options.mode ?? 'curl-to-fetch');
    const useAsyncAwait = Boolean(options.awaitStyle ?? true);

    try {
      if (mode === 'curl-to-fetch') {
        const parsed = parseCurl(input);
        return { output: formatFetch(parsed, useAsyncAwait) };
      }
      return { output: parseFetchToCurl(input) };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Could not convert input.',
      };
    }
  },
};

export default tool;
