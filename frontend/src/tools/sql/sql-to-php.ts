import type { TextToolDefinition, ToolOptionValues } from '../types';

function unquoteIdentifier(raw: string): string {
  const s = raw.trim();
  if (
    (s.startsWith('"') && s.endsWith('"')) ||
    (s.startsWith('`') && s.endsWith('`'))
  ) {
    return s.slice(1, -1);
  }
  if (s.startsWith('[') && s.endsWith(']')) {
    return s.slice(1, -1);
  }
  return s;
}

function splitTopLevel(input: string): string[] {
  const items: string[] = [];
  let current = '';
  let inSingleQuote = false;
  let inDoubleQuote = false;
  let inBacktick = false;
  let depth = 0;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const next = input[i + 1];

    if (inSingleQuote) {
      current += ch;
      if (ch === "'" && next === "'") {
        current += next;
        i++;
      } else if (ch === '\\' && next === "'") {
        current += next;
        i++;
      } else if (ch === "'") {
        inSingleQuote = false;
      }
      continue;
    }
    if (inDoubleQuote) {
      current += ch;
      if (ch === '"') inDoubleQuote = false;
      continue;
    }
    if (inBacktick) {
      current += ch;
      if (ch === '`') inBacktick = false;
      continue;
    }

    if (ch === "'") {
      inSingleQuote = true;
      current += ch;
    } else if (ch === '"') {
      inDoubleQuote = true;
      current += ch;
    } else if (ch === '`') {
      inBacktick = true;
      current += ch;
    } else if (ch === '(') {
      depth++;
      current += ch;
    } else if (ch === ')') {
      depth = Math.max(0, depth - 1);
      current += ch;
    } else if (ch === ',' && depth === 0) {
      items.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }

  if (current.trim()) {
    items.push(current.trim());
  }
  return items;
}

function parseSqlLiteral(raw: string): unknown {
  const s = raw.trim();
  if (s.toUpperCase() === 'NULL') return null;
  if (s.toUpperCase() === 'TRUE') return true;
  if (s.toUpperCase() === 'FALSE') return false;
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
  if (s.startsWith("'") && s.endsWith("'") && s.length >= 2) {
    return s.slice(1, -1).replace(/''/g, "'").replace(/\\'/g, "'");
  }
  if (s.startsWith('"') && s.endsWith('"') && s.length >= 2) {
    return s.slice(1, -1).replace(/""/g, '"');
  }
  return s;
}

function extractBalancedParen(
  str: string,
  openIndex: number,
): { content: string; endIndex: number } | null {
  if (str[openIndex] !== '(') return null;
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let inBacktick = false;

  for (let i = openIndex; i < str.length; i++) {
    const ch = str[i];
    const next = str[i + 1];

    if (inSingle) {
      if (ch === "'" && next === "'") i++;
      else if (ch === '\\' && next === "'") i++;
      else if (ch === "'") inSingle = false;
      continue;
    }
    if (inDouble) {
      if (ch === '"') inDouble = false;
      continue;
    }
    if (inBacktick) {
      if (ch === '`') inBacktick = false;
      continue;
    }

    if (ch === "'") inSingle = true;
    else if (ch === '"') inDouble = true;
    else if (ch === '`') inBacktick = true;
    else if (ch === '(') depth++;
    else if (ch === ')') {
      depth--;
      if (depth === 0) {
        return { content: str.slice(openIndex + 1, i), endIndex: i };
      }
    }
  }
  return null;
}

function parseInsertRows(sql: string): {
  rows: Record<string, unknown>[];
  error?: string;
} {
  const rows: Record<string, unknown>[] = [];
  const insertRegex = /INSERT\s+(?:INTO\s+)?(?:(?:[`"\[]?[\w.-]+[`"\]]?\.)?[`"\[]?[\w.-]+[`"\]]?)\s*/gi;

  let match: RegExpExecArray | null;
  while ((match = insertRegex.exec(sql)) !== null) {
    let cursor = match.index + match[0].length;
    while (cursor < sql.length && /\s/.test(sql[cursor])) cursor++;

    let columns: string[] | null = null;
    if (sql[cursor] === '(') {
      const colParen = extractBalancedParen(sql, cursor);
      if (!colParen) {
        return { rows: [], error: 'Unterminated column list in INSERT statement.' };
      }
      columns = splitTopLevel(colParen.content).map(unquoteIdentifier);
      cursor = colParen.endIndex + 1;
      while (cursor < sql.length && /\s/.test(sql[cursor])) cursor++;
    }

    const valuesMatch = /^VALUES\s*/i.exec(sql.slice(cursor));
    if (!valuesMatch) continue;
    cursor += valuesMatch[0].length;

    while (cursor < sql.length) {
      while (cursor < sql.length && /\s/.test(sql[cursor])) cursor++;
      if (sql[cursor] !== '(') break;

      const valParen = extractBalancedParen(sql, cursor);
      if (!valParen) {
        return { rows: [], error: 'Unterminated VALUES tuple in INSERT statement.' };
      }
      const parsedValues = splitTopLevel(valParen.content).map(parseSqlLiteral);
      const cols = columns ?? parsedValues.map((_, idx) => `col_${idx + 1}`);

      if (cols.length !== parsedValues.length) {
        return {
          rows: [],
          error: `Value count (${parsedValues.length}) does not match column count (${cols.length}).`,
        };
      }

      const row: Record<string, unknown> = {};
      for (let i = 0; i < cols.length; i++) {
        row[cols[i]] = parsedValues[i];
      }
      rows.push(row);

      cursor = valParen.endIndex + 1;
      while (cursor < sql.length && /\s/.test(sql[cursor])) cursor++;
      if (sql[cursor] === ',') cursor++;
      else break;
    }

    insertRegex.lastIndex = cursor;
  }

  return { rows };
}

function escapePhpString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function formatPhpValue(value: unknown): string {
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'number') return String(value);
  return `'${escapePhpString(String(value))}'`;
}

const sqlToPhpTool: TextToolDefinition = {
  id: 'sql-to-php',
  name: 'SQL INSERT to PHP Array Converter',
  category: 'SQL',
  description: 'Convert SQL INSERT INTO ... VALUES statements into PHP associative arrays.',
  keywords: ['SQL INSERT → PHP Array', 'sql insert to php array', 'sql', 'php', 'array', 'insert', 'associative', 'convert'],
  kind: 'text',
  inputLabel: 'SQL INSERT Statements',
  outputLabel: 'PHP Associative Array',
  inputPlaceholder:
    "INSERT INTO users (id, name, active) VALUES\n  (1, 'Alice', TRUE),\n  (2, 'Bob', FALSE);",
  outputPlaceholder: "$rows = [\n  [\n    'id' => 1,\n    ...\n  ],\n];",
  options: [
    {
      id: 'shortSyntax',
      label: 'Use short array syntax [...]',
      type: 'boolean',
      defaultValue: true,
    },
    {
      id: 'variableName',
      label: 'PHP Variable Name (optional)',
      type: 'text',
      defaultValue: '$rows',
      placeholder: '$rows',
    },
    {
      id: 'includePhpTag',
      label: 'Include <?php tag',
      type: 'boolean',
      defaultValue: false,
    },
  ],
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    const parsed = parseInsertRows(trimmed);
    if (parsed.error) {
      return { output: '', error: parsed.error };
    }
    if (parsed.rows.length === 0) {
      return {
        output: '',
        error: 'No valid SQL INSERT INTO ... VALUES statements found.',
      };
    }

    const shortSyntax = Boolean(options.shortSyntax);
    const openArr = shortSyntax ? '[' : 'array(';
    const closeArr = shortSyntax ? ']' : ')';
    const rawVar =
      typeof options.variableName === 'string' ? options.variableName.trim() : '';
    const includePhpTag = Boolean(options.includePhpTag);

    const rowBlocks = parsed.rows.map((row) => {
      const entries = Object.entries(row).map(
        ([k, v]) => `    '${escapePhpString(k)}' => ${formatPhpValue(v)},`,
      );
      return `  ${openArr}\n${entries.join('\n')}\n  ${closeArr},`;
    });

    const arrayBody = `${openArr}\n${rowBlocks.join('\n')}\n${closeArr}`;
    const assignment = rawVar
      ? `${rawVar.startsWith('$') ? rawVar : `$${rawVar}`} = ${arrayBody};`
      : `${arrayBody};`;
    const output = includePhpTag ? `<?php\n\n${assignment}` : assignment;

    return {
      output,
      info: `Converted ${parsed.rows.length} row${parsed.rows.length === 1 ? '' : 's'} to PHP array`,
    };
  },
};

export default sqlToPhpTool;
