import type { TextToolDefinition, ToolOptionValues } from '../types';

type Kind = 'int' | 'bigint' | 'decimal' | 'bool' | 'date' | 'datetime' | 'text' | 'json' | 'null';

function kindOf(v: unknown): Kind {
  if (v === null || v === undefined || v === '') return 'null';
  if (typeof v === 'boolean') return 'bool';
  if (typeof v === 'number') return Number.isInteger(v) ? (Math.abs(v) > 2147483647 ? 'bigint' : 'int') : 'decimal';
  if (typeof v === 'object') return 'json';
  const s = String(v).trim();
  if (/^-?\d+$/.test(s) && !/^-?0\d/.test(s)) return Math.abs(Number(s)) > 2147483647 ? 'bigint' : 'int';
  if (/^-?\d+\.\d+$/.test(s)) return 'decimal';
  if (/^(true|false)$/i.test(s)) return 'bool';
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return 'date';
  if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(s)) return 'datetime';
  return 'text';
}

const RANK: Kind[] = ['null', 'bool', 'int', 'bigint', 'decimal', 'date', 'datetime', 'json', 'text'];
function merge(a: Kind, b: Kind): Kind {
  if (a === 'null') return b;
  if (b === 'null' || a === b) return a;
  if ((a === 'int' && b === 'bigint') || (a === 'bigint' && b === 'int')) return 'bigint';
  if (['int', 'bigint', 'decimal'].includes(a) && ['int', 'bigint', 'decimal'].includes(b)) return 'decimal';
  if ((a === 'date' && b === 'datetime') || (a === 'datetime' && b === 'date')) return 'datetime';
  return RANK.indexOf(a) > RANK.indexOf(b) ? a : 'text';
}

const TYPES: Record<string, Record<Kind, string>> = {
  postgresql: { int: 'INTEGER', bigint: 'BIGINT', decimal: 'NUMERIC', bool: 'BOOLEAN', date: 'DATE', datetime: 'TIMESTAMPTZ', text: 'TEXT', json: 'JSONB', null: 'TEXT' },
  mysql: { int: 'INT', bigint: 'BIGINT', decimal: 'DECIMAL(18,4)', bool: 'BOOLEAN', date: 'DATE', datetime: 'DATETIME', text: 'VARCHAR(255)', json: 'JSON', null: 'VARCHAR(255)' },
  sqlite: { int: 'INTEGER', bigint: 'INTEGER', decimal: 'REAL', bool: 'INTEGER', date: 'TEXT', datetime: 'TEXT', text: 'TEXT', json: 'TEXT', null: 'TEXT' },
  mssql: { int: 'INT', bigint: 'BIGINT', decimal: 'DECIMAL(18,4)', bool: 'BIT', date: 'DATE', datetime: 'DATETIME2', text: 'NVARCHAR(255)', json: 'NVARCHAR(MAX)', null: 'NVARCHAR(255)' },
  oracle: { int: 'NUMBER(10)', bigint: 'NUMBER(19)', decimal: 'NUMBER', bool: 'NUMBER(1)', date: 'DATE', datetime: 'TIMESTAMP', text: 'VARCHAR2(255)', json: 'CLOB', null: 'VARCHAR2(255)' },
  bigquery: { int: 'INT64', bigint: 'INT64', decimal: 'NUMERIC', bool: 'BOOL', date: 'DATE', datetime: 'TIMESTAMP', text: 'STRING', json: 'JSON', null: 'STRING' },
};

function parseCsv(text: string): Record<string, string>[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const delim = lines[0].includes('\t') ? '\t' : lines[0].includes(';') && !lines[0].includes(',') ? ';' : ',';
  const split = (line: string) => {
    const out: string[] = [];
    let cur = '';
    let q = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (q) {
        if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
        else if (c === '"') q = false;
        else cur += c;
      } else if (c === '"') q = true;
      else if (c === delim) { out.push(cur); cur = ''; }
      else cur += c;
    }
    out.push(cur);
    return out;
  };
  const header = split(lines[0]).map((h) => h.trim());
  return lines.slice(1).map((l) => {
    const cells = split(l);
    return Object.fromEntries(header.map((h, i) => [h, cells[i] ?? '']));
  });
}

export function inferColumns(rows: Record<string, unknown>[]) {
  const cols = new Map<string, { kind: Kind; nullable: boolean }>();
  for (const row of rows) {
    for (const [k, v] of Object.entries(row)) {
      const kind = kindOf(v);
      const prev = cols.get(k);
      cols.set(k, { kind: prev ? merge(prev.kind, kind) : kind, nullable: (prev?.nullable ?? false) || kind === 'null' });
    }
  }
  for (const [k, c] of cols) if (rows.some((r) => !(k in r))) c.nullable = true;
  return cols;
}

const snake = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/[^A-Za-z0-9_]+/g, '_').replace(/^_|_$/g, '').toLowerCase() || 'col';

const tool: TextToolDefinition = {
  id: 'data-to-create-table',
  name: 'CREATE TABLE Generator (from JSON or CSV)',
  category: 'SQL',
  description: 'Infer column names, types and NULLs from sample JSON or CSV and write CREATE TABLE for PostgreSQL, MySQL, SQLite, SQL Server, Oracle or a BigQuery schema.',
  keywords: ['JSON / CSV → SQL CREATE TABLE', 'json / csv → create table', 'create table', 'ddl', 'schema', 'json', 'csv', 'infer', 'bigquery', 'table', 'columns', 'types'],
  kind: 'text',
  inputPlaceholder: '[{"id": 1, "name": "Ann", "price": 9.5, "active": true, "created": "2025-01-02T10:00:00Z"}]\n\nor CSV with a header row',
  options: [
    { id: 'table', label: 'Table name', type: 'text', defaultValue: 'my_table' },
    {
      id: 'dialect',
      label: 'Database',
      type: 'select',
      defaultValue: 'postgresql',
      choices: [
        { value: 'postgresql', label: 'PostgreSQL' },
        { value: 'mysql', label: 'MySQL' },
        { value: 'sqlite', label: 'SQLite' },
        { value: 'mssql', label: 'SQL Server' },
        { value: 'oracle', label: 'Oracle' },
        { value: 'bigquery', label: 'BigQuery (DDL)' },
        { value: 'bigquery-json', label: 'BigQuery schema JSON' },
      ],
    },
    { id: 'snakeCase', label: 'snake_case column names', type: 'boolean', defaultValue: true },
    { id: 'primaryKey', label: 'Primary key column', type: 'text', defaultValue: 'id', placeholder: 'id (blank for none)' },
  ],
  run(input: string, options: ToolOptionValues) {
    const t = input.trim();
    if (!t) return { output: '' };
    let rows: Record<string, unknown>[];
    try {
      if (/^[[{]/.test(t)) {
        const data = JSON.parse(t);
        rows = (Array.isArray(data) ? data : [data]).filter((r) => r && typeof r === 'object' && !Array.isArray(r));
      } else {
        rows = parseCsv(t);
      }
    } catch (e) {
      return { output: '', error: `Could not read the sample: ${(e as Error).message}` };
    }
    if (!rows.length) return { output: '', error: 'Give at least one JSON object or one CSV data row under a header.' };
    const cols = inferColumns(rows);
    const dialect = String(options.dialect ?? 'postgresql');
    const name = (k: string) => (options.snakeCase !== false ? snake(k) : k);
    const pk = String(options.primaryKey ?? '').trim();

    if (dialect === 'bigquery-json') {
      const schema = [...cols].map(([k, c]) => ({ name: name(k), type: TYPES.bigquery[c.kind], mode: c.nullable ? 'NULLABLE' : 'REQUIRED' }));
      return { output: JSON.stringify(schema, null, 2), info: `${cols.size} columns from ${rows.length} rows` };
    }
    const types = TYPES[dialect === 'bigquery' ? 'bigquery' : dialect];
    const q = (s: string) => (dialect === 'mysql' || dialect === 'bigquery' ? `\`${s}\`` : dialect === 'mssql' ? `[${s}]` : `"${s}"`);
    const lines = [...cols].map(([k, c]) => {
      const n = name(k);
      const isPk = pk && (n === pk || k === pk);
      return `  ${q(n)} ${types[c.kind]}${isPk || !c.nullable ? ' NOT NULL' : ''}`;
    });
    if (pk && dialect !== 'bigquery' && [...cols.keys()].some((k) => name(k) === pk || k === pk)) lines.push(`  PRIMARY KEY (${q(pk)})`);
    const table = String(options.table || 'my_table');
    return { output: `CREATE TABLE ${q(table)} (\n${lines.join(',\n')}\n);`, info: `${cols.size} columns inferred from ${rows.length} row${rows.length === 1 ? '' : 's'}` };
  },
};

export default tool;
