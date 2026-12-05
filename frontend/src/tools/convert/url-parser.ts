import type { TextToolDefinition, ToolOptionValues } from '../types';

function extractQueryParams(searchParams: URLSearchParams): Record<string, string | string[]> {
  const params: Record<string, string | string[]> = {};
  for (const [key, value] of searchParams.entries()) {
    const existing = params[key];
    if (existing === undefined) {
      params[key] = value;
    } else if (Array.isArray(existing)) {
      existing.push(value);
    } else {
      params[key] = [existing, value];
    }
  }
  return params;
}

const urlParserTool: TextToolDefinition = {
  id: 'url-parser',
  name: 'URL Parser & Builder',
  category: 'HTTP & APIs',
  description: 'Parse a URL into protocol, host, port, pathname, hash, and query parameters JSON.',
  keywords: ['Break a URL into Parts', 'url parser', 'url', 'uri', 'parse', 'query', 'protocol', 'host', 'pathname', 'hash'],
  kind: 'text',
  inputMode: 'line',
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
    {
      id: 'includeOrigin',
      label: 'Include Origin & Auth Details',
      type: 'boolean',
      defaultValue: true,
    },
  ],
  inputLabel: 'URL',
  outputLabel: 'Parsed URL (JSON)',
  inputPlaceholder: 'https://user:pass@example.com:8080/api/users?role=admin&tag=a&tag=b#top',
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '', error: 'Please enter a URL to parse.' };
    }

    const indent = Number(options.indent ?? 2);
    const includeOrigin = Boolean(options.includeOrigin ?? true);

    try {
      const parsed = new URL(trimmed);
      const queryParams = extractQueryParams(parsed.searchParams);

      const base: Record<string, unknown> = {
        href: parsed.href,
        protocol: parsed.protocol,
        host: parsed.host,
        hostname: parsed.hostname,
        port: parsed.port,
        pathname: parsed.pathname,
        search: parsed.search,
        hash: parsed.hash,
        queryParams,
      };

      if (includeOrigin) {
        base.origin = parsed.origin;
        if (parsed.username) base.username = parsed.username;
        if (parsed.password) base.password = parsed.password;
      }

      return { output: JSON.stringify(base, null, indent) };
    } catch {
      return {
        output: '',
        error: 'Invalid URL. Include a valid scheme such as https:// or http://.',
      };
    }
  },
};

export default urlParserTool;
