import type { TextToolDefinition, ToolOptionValues } from '../types';

function b64(s: string): string {
  return btoa(String.fromCharCode(...new TextEncoder().encode(s)));
}

function unb64(s: string): string {
  const bin = atob(s);
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

const tool: TextToolDefinition = {
  id: 'basic-auth',
  name: 'Basic Auth Header Generator',
  category: 'Passwords, Tokens & Auth',
  description: 'Build an HTTP "Authorization: Basic …" header from user:password, or decode one back. Runs locally.',
  keywords: ['Basic Auth Header Encode / Decode', 'basic auth header', 'basic auth', 'authorization', 'header', 'http', 'base64', 'credentials', 'decode'],
  kind: 'text',
  resultView: { kind: 'fields' },
  inputMode: 'line',
  inputPlaceholder: 'user:password   or   Basic dXNlcjpwYXNzd29yZA==',
  options: [],
  run(input: string, _o: ToolOptionValues) {
    const t = input.trim();
    if (!t) return { output: '' };
    const m = t.match(/^(?:authorization:\s*)?basic\s+([A-Za-z0-9+/=]+)$/i);
    if (m) {
      try {
        const decoded = unb64(m[1]);
        const i = decoded.indexOf(':');
        return { output: `User:     ${decoded.slice(0, i)}\nPassword: ${decoded.slice(i + 1)}`, info: 'Decoded' };
      } catch {
        return { output: '', error: 'The value after "Basic" is not valid Base64.' };
      }
    }
    if (!t.includes(':')) return { output: '', error: 'Write it as user:password' };
    const token = b64(t);
    const user = t.slice(0, t.indexOf(':'));
    return {
      output: [
        `Authorization: Basic ${token}`,
        '',
        `curl:   curl -u '${user}:…' https://example.com   (or -H "Authorization: Basic ${token}")`,
        `fetch:  headers: { Authorization: 'Basic ${token}' }`,
      ].join('\n'),
      info: 'Base64 is encoding, not encryption: only send over HTTPS',
    };
  },
};

export default tool;
