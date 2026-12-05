import type { TextToolDefinition, ToolOptionValues } from '../types';

const GMAIL = new Set(['gmail.com', 'googlemail.com']);
const PLUS_PROVIDERS = new Set(['gmail.com', 'googlemail.com', 'outlook.com', 'hotmail.com', 'live.com', 'icloud.com', 'me.com', 'protonmail.com', 'proton.me', 'fastmail.com', 'yahoo.com']);

export function normalizeEmail(email: string, opts: { plus: boolean; dots: boolean; lower: boolean }): string | null {
  const m = email.trim().match(/^([^@\s]+)@([^@\s]+\.[^@\s]+)$/);
  if (!m) return null;
  let local = m[1];
  let domain = m[2].toLowerCase();
  if (domain === 'googlemail.com') domain = 'gmail.com';
  if (opts.plus && PLUS_PROVIDERS.has(domain)) local = local.split(domain === 'yahoo.com' ? '-' : '+')[0];
  if (opts.dots && GMAIL.has(domain)) local = local.replace(/\./g, '');
  if (opts.lower) local = local.toLowerCase();
  return `${local}@${domain}`;
}

const tool: TextToolDefinition = {
  id: 'email-normalizer',
  name: 'Email Address Normaliser',
  category: 'Text Analysis & Compare',
  description:
    'Reduce email addresses to the inbox they really reach: removes +tags (and Yahoo -tags), Gmail dots, googlemail.com and case. Useful for spotting duplicate sign-ups.',
  keywords: ['Email Address Normaliser (Find Same Inbox)', 'email normalizer', 'email', 'normalize', 'gmail dots', 'plus addressing', 'duplicate accounts', 'canonical'],
  kind: 'text',
  inputPlaceholder: 'One email address per line',
  examples: [{ label: 'Gmail variants', input: 'John.Doe+news@gmail.com\njohndoe@googlemail.com\nJ.O.H.N.D.O.E@Gmail.com\nalice+test@outlook.com' }],
  options: [
    { id: 'plus', label: 'Remove +tags', type: 'boolean', defaultValue: true },
    { id: 'dots', label: 'Remove dots (Gmail)', type: 'boolean', defaultValue: true },
    { id: 'lower', label: 'Lower-case', type: 'boolean', defaultValue: true },
    { id: 'dedupe', label: 'Remove duplicates', type: 'boolean', defaultValue: false },
  ],
  run(input: string, options: ToolOptionValues) {
    const lines = input.split(/\r?\n/).filter((l) => l.trim());
    if (!lines.length) return { output: '' };
    const opts = { plus: options.plus !== false, dots: options.dots !== false, lower: options.lower !== false };
    let out = lines.map((l) => normalizeEmail(l, opts) ?? `# not an email: ${l.trim()}`);
    const before = out.length;
    if (options.dedupe) out = [...new Set(out)];
    return { output: out.join('\n'), info: `${lines.length} addresses${options.dedupe ? ` · ${before - out.length} duplicates removed` : ` · ${new Set(out).size} distinct inboxes`}` };
  },
};

export default tool;
