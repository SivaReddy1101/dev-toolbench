export interface ParsedCurlRequest {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: string | null;
}

const HTTP_METHODS = new Set([
  'GET',
  'POST',
  'PUT',
  'PATCH',
  'DELETE',
  'HEAD',
  'OPTIONS',
  'TRACE',
  'CONNECT',
]);

/**
 * Tokenize a shell-like cURL command string, handling line continuations,
 * single quotes, double quotes, and backslash escapes.
 */
function tokenizeShell(raw: string): string[] {
  const normalized = raw.replace(/\\\r?\n/g, ' ').trim();
  const tokens: string[] = [];
  let current = '';
  let inToken = false;
  let quote: "'" | '"' | null = null;

  for (let i = 0; i < normalized.length; i += 1) {
    const ch = normalized[i];

    if (quote === "'") {
      if (ch === "'") {
        quote = null;
      } else {
        current += ch;
      }
      inToken = true;
      continue;
    }

    if (quote === '"') {
      if (ch === '\\' && i + 1 < normalized.length) {
        const next = normalized[i + 1];
        if (next === '"' || next === '\\' || next === '$' || next === '`') {
          current += next;
          i += 1;
          inToken = true;
          continue;
        }
        if (next === 'n') {
          current += '\n';
          i += 1;
          inToken = true;
          continue;
        }
        if (next === 't') {
          current += '\t';
          i += 1;
          inToken = true;
          continue;
        }
      }
      if (ch === '"') {
        quote = null;
      } else {
        current += ch;
      }
      inToken = true;
      continue;
    }

    // Outside quotes
    if (ch === '$' && normalized[i + 1] === "'") {
      quote = "'";
      inToken = true;
      i += 1;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      inToken = true;
      continue;
    }
    if (ch === '\\' && i + 1 < normalized.length) {
      current += normalized[i + 1];
      i += 1;
      inToken = true;
      continue;
    }
    if (/\s/.test(ch)) {
      if (inToken) {
        tokens.push(current);
        current = '';
        inToken = false;
      }
      continue;
    }
    current += ch;
    inToken = true;
  }

  if (quote !== null) {
    throw new Error('Unterminated quote in cURL command.');
  }
  if (inToken) {
    tokens.push(current);
  }
  return tokens;
}

function encodeBase64Utf8(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  for (const b of bytes) {
    binary += String.fromCharCode(b);
  }
  return btoa(binary);
}

/**
 * Parse a cURL command into method, url, headers, and optional body.
 */
export function parseCurl(input: string): ParsedCurlRequest {
  const trimmed = input.trim();
  if (!trimmed) {
    throw new Error('Enter a cURL command to parse.');
  }

  const tokens = tokenizeShell(trimmed);
  if (tokens.length === 0) {
    throw new Error('Enter a cURL command to parse.');
  }

  let startIndex = 0;
  if (tokens[0].toLowerCase() === 'curl') {
    startIndex = 1;
  }

  let explicitMethod: string | null = null;
  let forceGet = false;
  let url: string | null = null;
  const headers: Record<string, string> = {};
  const dataParts: string[] = [];

  for (let i = startIndex; i < tokens.length; i += 1) {
    const token = tokens[i];

    const consumeValue = (flag: string): string => {
      if (i + 1 >= tokens.length) {
        throw new Error(`Missing value after ${flag}.`);
      }
      i += 1;
      return tokens[i];
    };

    if (token === '-X' || token === '--request') {
      explicitMethod = consumeValue(token).toUpperCase();
    } else if (token.startsWith('--request=')) {
      explicitMethod = token.slice('--request='.length).toUpperCase();
    } else if (token.startsWith('-X') && token.length > 2) {
      explicitMethod = token.slice(2).toUpperCase();
    } else if (token === '-I' || token === '--head') {
      if (!explicitMethod) explicitMethod = 'HEAD';
    } else if (token === '-G' || token === '--get') {
      forceGet = true;
    } else if (token === '-H' || token === '--header') {
      const headerLine = consumeValue(token);
      const colonIdx = headerLine.indexOf(':');
      if (colonIdx !== -1) {
        const name = headerLine.slice(0, colonIdx).trim();
        const val = headerLine.slice(colonIdx + 1).trim();
        if (name) headers[name] = val;
      }
    } else if (token.startsWith('--header=')) {
      const headerLine = token.slice('--header='.length);
      const colonIdx = headerLine.indexOf(':');
      if (colonIdx !== -1) {
        const name = headerLine.slice(0, colonIdx).trim();
        const val = headerLine.slice(colonIdx + 1).trim();
        if (name) headers[name] = val;
      }
    } else if (
      token === '-d' ||
      token === '--data' ||
      token === '--data-raw' ||
      token === '--data-binary' ||
      token === '--data-ascii' ||
      token === '--data-urlencode'
    ) {
      dataParts.push(consumeValue(token));
    } else if (
      token.startsWith('--data=') ||
      token.startsWith('--data-raw=') ||
      token.startsWith('--data-binary=')
    ) {
      const eqIdx = token.indexOf('=');
      dataParts.push(token.slice(eqIdx + 1));
    } else if (token === '-u' || token === '--user') {
      const creds = consumeValue(token);
      if (!Object.keys(headers).some((k) => k.toLowerCase() === 'authorization')) {
        headers['Authorization'] = `Basic ${encodeBase64Utf8(creds)}`;
      }
    } else if (token === '-A' || token === '--user-agent') {
      headers['User-Agent'] = consumeValue(token);
    } else if (token === '-b' || token === '--cookie') {
      headers['Cookie'] = consumeValue(token);
    } else if (token === '-e' || token === '--referer') {
      headers['Referer'] = consumeValue(token);
    } else if (token === '--url') {
      url = consumeValue(token);
    } else if (token.startsWith('--url=')) {
      url = token.slice('--url='.length);
    } else if (
      token === '-L' ||
      token === '--location' ||
      token === '-k' ||
      token === '--insecure' ||
      token === '-s' ||
      token === '--silent' ||
      token === '-S' ||
      token === '--show-error' ||
      token === '-v' ||
      token === '--verbose' ||
      token === '-i' ||
      token === '--include' ||
      token === '--compressed'
    ) {
      // Known boolean flags without arguments
    } else if (token.startsWith('-')) {
      // Unknown flag: skip single-dash flags; if next token is not a URL and not a flag, leave it
    } else if (!url) {
      url = token;
    }
  }

  if (!url) {
    throw new Error('Could not find a URL in the cURL command.');
  }

  let finalUrl = url;
  let body: string | null = dataParts.length > 0 ? dataParts.join('&') : null;

  if (forceGet && body) {
    const sep = finalUrl.includes('?') ? '&' : '?';
    finalUrl = `${finalUrl}${sep}${body}`;
    body = null;
  }

  let method = explicitMethod ?? (body !== null ? 'POST' : 'GET');
  if (forceGet) {
    method = 'GET';
  }
  if (!HTTP_METHODS.has(method)) {
    method = method.toUpperCase();
  }

  return { method, url: finalUrl, headers, body };
}
