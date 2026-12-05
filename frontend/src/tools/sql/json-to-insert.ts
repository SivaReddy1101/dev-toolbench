import type { TextToolDefinition, ToolOptionValues } from '../types';

type SqlDialect = 'postgresql' | 'mysql' | 'sqlite' | 'mssql';

function quoteIdentifier(name: string, dialect: SqlDialect): string {
  switch (dialect) {
    case 'mysql':
      return `\`${name.replace(/`/g, '``')}\``;
    case 'mssql':
      return `[${name.replace(/\]/g, ']]')}]`;
    case 'postgresql':
    case 'sqlite':
    default:
      return `"${name.replace(/"/g, '""')}"`;
  }
}

function formatSqlValue(value: unknown, dialect: SqlDialect): string {
  if (value === null || value === undefined) {
    return 'NULL';
  }
  if (typeof value === 'boolean') {
    if (dialect === 'mssql') {
      return value ? '1' : '0';
    }
    return value ? 'TRUE' : 'FALSE';
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : 'NULL';
  }
  if (typeof value === 'string') {
    return `'${value.replace(/'/g, "''")}'`;
  }
  return `'${JSON.stringify(value).replace(/'/g, "''")}'`;
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return val !== null && typeof val === 'object' && !Array.isArray(val);
}

const jsonToInsertTool: TextToolDefinition = {
  id: 'json-to-insert',
  name: 'JSON to SQL INSERT Converter',
  category: 'SQL',
  description:
    'Convert a JSON object or array of objects into SQL INSERT INTO statements.',
  keywords: ['JSON → SQL INSERT', 'json to sql insert', 'sql', 'json', 'insert', 'values', 'postgresql', 'mysql', 'sqlite', 'mssql'],
  kind: 'text',
  inputLabel: 'JSON Input',
  outputLabel: 'SQL INSERT',
  inputPlaceholder: '[{"id": 1, "name": "Alice", "active": true}]',
  outputPlaceholder: 'INSERT INTO "my_table" ("id", "name", "active") VALUES ...',
  options: [
    {
      id: 'tableName',
      label: 'Table Name',
      type: 'text',
      defaultValue: 'my_table',
      placeholder: 'my_table',
    },
    {
      id: 'dialect',
      label: 'SQL Dialect',
      type: 'select',
      defaultValue: 'postgresql',
      choices: [
        { value: 'postgresql', label: 'PostgreSQL' },
        { value: 'mysql', label: 'MySQL' },
        { value: 'sqlite', label: 'SQLite' },
        { value: 'mssql', label: 'SQL Server' },
      ],
    },
    {
      id: 'batchInsert',
      label: 'Multi-row INSERT',
      type: 'boolean',
      defaultValue: true,
    },
  ],
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid JSON syntax.';
      return { output: '', error: `Could not parse JSON: ${msg}` };
    }

    let rows: Record<string, unknown>[];
    if (isPlainObject(parsed)) {
      rows = [parsed];
    } else if (Array.isArray(parsed)) {
      if (parsed.length === 0) {
        return { output: '', error: 'JSON array is empty.' };
      }
      if (!parsed.every(isPlainObject)) {
        return {
          output: '',
          error: 'Every element in the JSON array must be a JSON object.',
        };
      }
      rows = parsed;
    } else {
      return {
        output: '',
        error: 'Input must be a JSON object or an array of JSON objects.',
      };
    }

    const columnSet = new Set<string>();
    for (const row of rows) {
      for (const key of Object.keys(row)) {
        columnSet.add(key);
      }
    }
    const columns = Array.from(columnSet);
    if (columns.length === 0) {
      return { output: '', error: 'JSON objects contain no properties.' };
    }

    const rawTable =
      typeof options.tableName === 'string' && options.tableName.trim()
        ? options.tableName.trim()
        : 'my_table';
    const dialect: SqlDialect =
      options.dialect === 'mysql' ||
      options.dialect === 'sqlite' ||
      options.dialect === 'mssql'
        ? options.dialect
        : 'postgresql';
    const batchInsert = Boolean(options.batchInsert);

    const quotedTable = quoteIdentifier(rawTable, dialect);
    const quotedCols = columns.map((c) => quoteIdentifier(c, dialect)).join(', ');

    const valueTuples = rows.map((row) => {
      const vals = columns.map((col) => formatSqlValue(row[col], dialect));
      return `(${vals.join(', ')})`;
    });

    const output = batchInsert
      ? `INSERT INTO ${quotedTable} (${quotedCols}) VALUES\n  ${valueTuples.join(',\n  ')};`
      : valueTuples
          .map((tuple) => `INSERT INTO ${quotedTable} (${quotedCols}) VALUES ${tuple};`)
          .join('\n');

    return {
      output,
      info: `Generated ${rows.length} row${rows.length === 1 ? '' : 's'} for ${dialect}`,
    };
  },
};

export default jsonToInsertTool;
