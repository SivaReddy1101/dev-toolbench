import type { TextToolDefinition, ToolOptionValues } from '../types';

const PATTERNS: Record<string, { label: string; re: RegExp }> = {
  email: { label: 'Email addresses', re: /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g },
  url: { label: 'URLs', re: /\bhttps?:\/\/[^\s<>"'()]+[^\s<>"'().,;:!?]/g },
  ipv4: { label: 'IPv4 addresses', re: /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g },
  number: { label: 'Numbers', re: /-?\b\d+(?:[.,]\d+)*\b/g },
  phone: { label: 'Phone numbers', re: /\+?\d[\d\s().-]{7,}\d/g },
  uuid: { label: 'UUIDs', re: /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi },
  hashtag: { label: '#hashtags', re: /(?<![\w#])#[\p{L}\d_]+/gu },
  mention: { label: '@mentions', re: /(?<![\w@])@[\w.]+/g },
  date: { label: 'Dates (YYYY-MM-DD, DD/MM/YYYY)', re: /\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4})\b/g },
  hexcolor: { label: 'Hex colours', re: /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3})\b/gi },
};

const tool: TextToolDefinition = {
  id: 'text-extractor',
  name: 'Email, Link & IP Extractor',
  category: 'Text Analysis & Compare',
  description:
    'Pull every email, URL, IP address, number, phone, UUID, date, hashtag or a custom regex / text-between-markers out of any text.',
  keywords: ['Extract Emails, Links, IPs & More', 'extract emails, urls, ips & more', 'extract', 'email', 'url', 'link', 'ip', 'scrape', 'between', 'substring', 'regex', 'harvest'],
  kind: 'text',
  inputPlaceholder: 'Paste text, HTML, a log or a document...',
  options: [
    {
      id: 'what',
      label: 'Extract',
      type: 'select',
      defaultValue: 'email',
      choices: [
        ...Object.entries(PATTERNS).map(([value, p]) => ({ value, label: p.label })),
        { value: 'between', label: 'Text between two markers' },
        { value: 'custom', label: 'Custom regex' },
      ],
    },
    { id: 'start', showWhen: { option: 'what', is: ['between', 'custom'] }, label: 'Start marker / regex', type: 'text', defaultValue: '', placeholder: 'e.g. id=" or \\d+' },
    { id: 'end', showWhen: { option: 'what', is: ['between'] }, label: 'End marker', type: 'text', defaultValue: '', placeholder: 'e.g. "' },
    { id: 'unique', label: 'Remove duplicates', type: 'boolean', defaultValue: true },
    { id: 'sort', label: 'Sort A → Z', type: 'boolean', defaultValue: false },
    {
      id: 'join',
      label: 'Join with',
      type: 'select',
      defaultValue: 'newline',
      choices: [
        { value: 'newline', label: 'New lines' },
        { value: 'comma', label: 'a, b' },
        { value: 'semicolon', label: 'a; b (Outlook)' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) return { output: '' };
    const what = String(options.what ?? 'email');
    let found: string[] = [];
    if (what === 'between') {
      const start = String(options.start ?? '');
      const end = String(options.end ?? '');
      if (!start || !end) return { output: '', info: 'Enter a start and an end marker' };
      let i = 0;
      while ((i = input.indexOf(start, i)) >= 0) {
        const from = i + start.length;
        const to = input.indexOf(end, from);
        if (to < 0) break;
        found.push(input.slice(from, to));
        i = to + end.length;
      }
    } else if (what === 'custom') {
      const src = String(options.start ?? '');
      if (!src) return { output: '', info: 'Enter a regex in "Start marker / regex"' };
      try {
        const re = new RegExp(src, 'g');
        for (const m of input.matchAll(re)) found.push(m[1] ?? m[0]);
      } catch (e) {
        return { output: '', error: `Invalid regex: ${(e as Error).message}` };
      }
    } else {
      found = input.match(PATTERNS[what]?.re ?? PATTERNS.email.re) ?? [];
      if (what === 'phone') found = found.map((p) => p.trim());
    }
    const total = found.length;
    if (options.unique !== false) found = [...new Set(found)];
    if (options.sort) found.sort((a, b) => a.localeCompare(b));
    const sep = options.join === 'comma' ? ', ' : options.join === 'semicolon' ? '; ' : '\n';
    return { output: found.join(sep), info: `${found.length} found${total !== found.length ? ` (${total} with repeats)` : ''}` };
  },
};

export default tool;
