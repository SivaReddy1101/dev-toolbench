import type { TextToolDefinition, ToolOptionValues } from '../types';

const SECRET_KEY_PATTERN = /(SECRET|TOKEN|PASSWORD|PASS|PWD|KEY|API_KEY|AUTH|PRIVATE|CREDENTIAL|DSN|DATABASE_URL)/i;

function formatEnvValue(value: string, quoteValues: boolean): string {
  if (!quoteValues) return value;
  const escaped = value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  return `"${escaped}"`;
}

const tool: TextToolDefinition = {
  id: 'env-generator',
  name: '.env File Generator',
  category: 'Config File Generators',
  description: 'Generate clean .env and redacted .env.example files from KEY=VALUE pairs.',
  keywords: ['.env File Maker', '.env & .env.example generator', 'env', 'dotenv', 'secrets', 'config', 'environment', 'redact'],
  kind: 'text',
  options: [
    {
      id: 'mode',
      label: 'Output Mode',
      type: 'select',
      defaultValue: 'both',
      choices: [
        { value: 'both', label: 'Both .env and .env.example' },
        { value: 'example', label: '.env.example only (Redacted)' },
        { value: 'env', label: '.env only (Sorted/Formatted)' },
      ],
    },
    {
      id: 'sortKeys',
      label: 'Sort Keys Alphabetically',
      type: 'boolean',
      defaultValue: false,
    },
    {
      id: 'quoteValues',
      label: 'Quote Values',
      type: 'boolean',
      defaultValue: false,
    },
    {
      id: 'redactAll',
      label: 'Redact All Values in .env.example',
      type: 'boolean',
      defaultValue: false,
      description: 'When off, only secret-looking keys (KEY, SECRET, TOKEN, PASSWORD, URL) are redacted.',
    },
  ],
  inputLabel: 'Environment Variables (KEY=VALUE)',
  outputLabel: 'Generated .env / .env.example',
  inputPlaceholder: 'PORT=3000\nDATABASE_URL=postgres://user:pass@localhost:5432/app\nJWT_SECRET=supersecret123',
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '', error: 'Please enter at least one KEY=VALUE pair.' };
    }

    const entries: Array<{ key: string; value: string }> = [];
    const lines = trimmed.split(/\r?\n/);

    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i].trim();
      if (!raw || raw.startsWith('#')) continue;

      const cleaned = raw.startsWith('export ') ? raw.slice(7).trim() : raw;
      const eqIdx = cleaned.indexOf('=');
      if (eqIdx <= 0) {
        return { output: '', error: `Line ${i + 1} is not a valid KEY=VALUE pair: "${raw}"` };
      }

      const key = cleaned.slice(0, eqIdx).trim();
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) {
        return { output: '', error: `Invalid environment variable name "${key}" on line ${i + 1}.` };
      }

      let value = cleaned.slice(eqIdx + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
        (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
      ) {
        value = value.slice(1, -1);
      }

      entries.push({ key, value });
    }

    if (entries.length === 0) {
      return { output: '', error: 'No KEY=VALUE entries found.' };
    }

    if (options.sortKeys) {
      entries.sort((a, b) => a.key.localeCompare(b.key));
    }

    const quoteValues = Boolean(options.quoteValues);
    const redactAll = Boolean(options.redactAll);
    const mode = String(options.mode || 'both');

    const envLines = entries.map((e) => `${e.key}=${formatEnvValue(e.value, quoteValues)}`);
    const exampleLines = entries.map((e) => {
      const shouldRedact = redactAll || SECRET_KEY_PATTERN.test(e.key);
      const val = shouldRedact ? `your_${e.key.toLowerCase()}_here` : e.value;
      return `${e.key}=${formatEnvValue(val, quoteValues)}`;
    });

    if (mode === 'env') {
      return { output: envLines.join('\n') + '\n' };
    }
    if (mode === 'example') {
      return { output: exampleLines.join('\n') + '\n' };
    }

    return {
      output: [
        '# .env',
        ...envLines,
        '',
        '# .env.example',
        ...exampleLines,
      ].join('\n') + '\n',
    };
  },
};

export default tool;
