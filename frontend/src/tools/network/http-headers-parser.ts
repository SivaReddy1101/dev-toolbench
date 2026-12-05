import type { TextToolDefinition, ToolOptionValues } from '../types';

const SECURITY = ['strict-transport-security', 'content-security-policy', 'x-content-type-options', 'x-frame-options', 'referrer-policy', 'permissions-policy'];

export function parseHeaders(text: string): { start?: string; headers: [string, string][] } {
  const lines = text.replace(/\r/g, '').split('\n');
  let start: string | undefined;
  const headers: [string, string][] = [];
  for (const line of lines) {
    if (!line.trim()) continue;
    if (/^(HTTP\/[\d.]+\s+\d{3}|[A-Z]+\s+\S+\s+HTTP\/[\d.]+)/.test(line)) {
      start = line.trim();
      continue;
    }
    if (/^\s/.test(line) && headers.length) {
      headers[headers.length - 1][1] += ' ' + line.trim();
      continue;
    }
    const i = line.indexOf(':');
    if (i > 0) headers.push([line.slice(0, i).trim(), line.slice(i + 1).trim()]);
  }
  return { start, headers };
}

const tool: TextToolDefinition = {
  id: 'http-headers-parser',
  name: 'HTTP Header Parser',
  category: 'HTTP & APIs',
  description: 'Paste raw request/response headers (from DevTools or curl -i) to get JSON, a tidy table, and a check of missing security headers.',
  keywords: ['Read HTTP Headers (→ JSON)', 'http headers parser', 'http', 'headers', 'parse', 'raw', 'json', 'curl -i', 'security headers', 'response'],
  kind: 'text',
  inputPlaceholder: 'HTTP/2 200\ncontent-type: text/html; charset=utf-8\ncache-control: max-age=600\nset-cookie: id=1; Secure; HttpOnly',
  options: [
    {
      id: 'format',
      label: 'Output',
      type: 'select',
      defaultValue: 'json',
      choices: [
        { value: 'json', label: 'JSON object' },
        { value: 'table', label: 'Aligned table' },
        { value: 'fetch', label: 'fetch() headers' },
        { value: 'curl', label: 'curl -H flags' },
      ],
    },
    { id: 'lowercase', label: 'Lower-case names', type: 'boolean', defaultValue: true },
    { id: 'audit', label: 'Check security headers', type: 'boolean', defaultValue: true },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input.trim()) return { output: '' };
    const { start, headers } = parseHeaders(input);
    if (!headers.length) return { output: '', error: 'No "Name: value" header lines found.' };
    const named = headers.map(([k, v]) => [options.lowercase !== false ? k.toLowerCase() : k, v] as [string, string]);
    let out: string;
    switch (options.format) {
      case 'table': {
        const w = Math.max(...named.map(([k]) => k.length));
        out = named.map(([k, v]) => `${k.padEnd(w)}  ${v}`).join('\n');
        break;
      }
      case 'fetch':
        out = `headers: {\n${named.map(([k, v]) => `  '${k}': ${JSON.stringify(v)},`).join('\n')}\n}`;
        break;
      case 'curl':
        out = named.map(([k, v]) => `-H ${JSON.stringify(`${k}: ${v}`)}`).join(' \\\n');
        break;
      default: {
        const obj: Record<string, string | string[]> = {};
        for (const [k, v] of named) {
          const prev = obj[k];
          obj[k] = prev === undefined ? v : Array.isArray(prev) ? [...prev, v] : [prev, v];
        }
        out = JSON.stringify(start ? { _start_line: start, ...obj } : obj, null, 2);
      }
    }
    if (options.audit !== false && start?.startsWith('HTTP')) {
      const have = new Set(named.map(([k]) => k.toLowerCase()));
      const missing = SECURITY.filter((h) => !have.has(h));
      out += `\n\n# Security headers: ${missing.length ? 'missing ' + missing.join(', ') : 'all common ones present'}`;
    }
    return { output: out, info: `${headers.length} headers` };
  },
};

export default tool;
