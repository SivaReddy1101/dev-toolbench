import { format, type SqlLanguage } from 'sql-formatter';
import type { TextToolDefinition, ToolOptionValues } from '../types';

const VALID_LANGUAGES = new Set<SqlLanguage>([
  'sql',
  'postgresql',
  'mysql',
  'sqlite',
  'tsql',
]);

function minifySql(sql: string): string {
  let out = '';
  let i = 0;
  let inSingle = false;
  let inDouble = false;
  let pendingSpace = false;

  while (i < sql.length) {
    const ch = sql[i];
    const next = sql[i + 1];

    if (inSingle) {
      out += ch;
      if (ch === "'" && next === "'") {
        out += next;
        i += 2;
        continue;
      }
      if (ch === "'") {
        inSingle = false;
      }
      i++;
      continue;
    }

    if (inDouble) {
      out += ch;
      if (ch === '"' && next === '"') {
        out += next;
        i += 2;
        continue;
      }
      if (ch === '"') {
        inDouble = false;
      }
      i++;
      continue;
    }

    if (ch === '-' && next === '-') {
      const nl = sql.indexOf('\n', i + 2);
      i = nl === -1 ? sql.length : nl + 1;
      pendingSpace = true;
      continue;
    }

    if (ch === '/' && next === '*') {
      const end = sql.indexOf('*/', i + 2);
      i = end === -1 ? sql.length : end + 2;
      pendingSpace = true;
      continue;
    }

    if (/\s/.test(ch)) {
      pendingSpace = true;
      i++;
      continue;
    }

    if (pendingSpace && out.length > 0 && !/[(,;.]/.test(out[out.length - 1]) && !/[),;.]/.test(ch)) {
      out += ' ';
    }
    pendingSpace = false;

    if (ch === "'") {
      inSingle = true;
    } else if (ch === '"') {
      inDouble = true;
    }
    out += ch;
    i++;
  }

  return out.trim();
}

const sqlFormatterTool: TextToolDefinition = {
  id: 'sql-formatter',
  name: 'SQL Formatter & Minifier',
  category: 'Code Formatters',
  description: 'Format or minify SQL queries across multiple SQL dialects.',
  keywords: ['SQL Pretty Print / Beautify & Minify', 'sql formatter', 'sql', 'pretty', 'beautify', 'format', 'minify', 'postgresql', 'mysql', 'sqlite', 'tsql', 'query'],
  kind: 'text',
  inputPlaceholder: 'Paste SQL here, e.g. select id, name from users where active = 1',
  outputPlaceholder: 'Formatted SQL will appear here...',
  options: [
    {
      id: 'language',
      label: 'Dialect',
      type: 'select',
      defaultValue: 'sql',
      choices: [
        { value: 'sql', label: 'Standard SQL' },
        { value: 'postgresql', label: 'PostgreSQL' },
        { value: 'mysql', label: 'MySQL' },
        { value: 'sqlite', label: 'SQLite' },
        { value: 'tsql', label: 'T-SQL (SQL Server)' },
      ],
    },
    {
      id: 'uppercase',
      label: 'Uppercase keywords',
      type: 'boolean',
      defaultValue: true,
    },
    {
      id: 'mode',
      label: 'Mode',
      type: 'select',
      defaultValue: 'format',
      choices: [
        { value: 'format', label: 'Format (pretty)' },
        { value: 'minify', label: 'Minify' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    try {
      const langOption = String(options.language ?? 'sql') as SqlLanguage;
      const language: SqlLanguage = VALID_LANGUAGES.has(langOption)
        ? langOption
        : 'sql';
      const uppercase = options.uppercase !== false;

      if (options.mode === 'minify') {
        const formatted = format(trimmed, {
          language,
          keywordCase: uppercase ? 'upper' : 'preserve',
        });
        const output = minifySql(formatted);
        return {
          output,
          info: `Minified SQL (${output.length} chars)`,
        };
      }

      const output = format(trimmed, {
        language,
        keywordCase: uppercase ? 'upper' : 'preserve',
      });

      return {
        output,
        info: `Formatted SQL (${output.split('\n').length} lines)`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Invalid SQL syntax.';
      return {
        output: '',
        error: `Could not format SQL: ${detail}`,
      };
    }
  },
};

export default sqlFormatterTool;
