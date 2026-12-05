import type { TextToolDefinition, ToolOptionValues } from '../types';

interface SqlColumn {
  name: string;
  sqlType: string;
  nullable: boolean;
  defaultValue?: string;
}

interface SqlTable {
  name: string;
  columns: SqlColumn[];
}

function stripSqlComments(sql: string): string {
  return sql
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/--[^\r\n]*/g, ' ');
}

function unquoteIdentifier(id: string): string {
  const trimmed = id.trim();
  if (
    (trimmed.startsWith('`') && trimmed.endsWith('`')) ||
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith('[') && trimmed.endsWith(']'))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function splitTopLevelCommas(body: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let inBacktick = false;
  let start = 0;

  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    const prev = i > 0 ? body[i - 1] : '';

    if (ch === "'" && !inDouble && !inBacktick && prev !== '\\') {
      inSingle = !inSingle;
    } else if (ch === '"' && !inSingle && !inBacktick && prev !== '\\') {
      inDouble = !inDouble;
    } else if (ch === '`' && !inSingle && !inDouble) {
      inBacktick = !inBacktick;
    } else if (!inSingle && !inDouble && !inBacktick) {
      if (ch === '(') depth++;
      else if (ch === ')' && depth > 0) depth--;
      else if (ch === ',' && depth === 0) {
        const piece = body.slice(start, i).trim();
        if (piece) parts.push(piece);
        start = i + 1;
      }
    }
  }

  const tail = body.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
}

function findMatchingParen(str: string, openIndex: number): number {
  let depth = 0;
  let inSingle = false;
  let inDouble = false;

  for (let i = openIndex; i < str.length; i++) {
    const ch = str[i];
    const prev = i > 0 ? str[i - 1] : '';
    if (ch === "'" && !inDouble && prev !== '\\') inSingle = !inSingle;
    else if (ch === '"' && !inSingle && prev !== '\\') inDouble = !inDouble;
    else if (!inSingle && !inDouble) {
      if (ch === '(') depth++;
      else if (ch === ')') {
        depth--;
        if (depth === 0) return i;
      }
    }
  }
  return -1;
}

const TABLE_CONSTRAINT_PREFIXES = [
  'PRIMARY KEY',
  'FOREIGN KEY',
  'UNIQUE',
  'CONSTRAINT',
  'CHECK',
  'INDEX',
  'KEY',
  'FULLTEXT',
  'SPATIAL',
  'EXCLUDE',
];

function parseCreateTables(sql: string): SqlTable[] {
  const cleaned = stripSqlComments(sql);
  const tables: SqlTable[] = [];
  const createRegex = /CREATE\s+(?:TEMPORARY\s+)?TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([^\s(]+)/gi;

  let match: RegExpExecArray | null;
  while ((match = createRegex.exec(cleaned)) !== null) {
    const rawTableName = match[1];
    const afterNameIdx = match.index + match[0].length;
    const openParenIdx = cleaned.indexOf('(', afterNameIdx);
    if (openParenIdx === -1) continue;

    const closeParenIdx = findMatchingParen(cleaned, openParenIdx);
    if (closeParenIdx === -1) continue;

    const tableNameParts = rawTableName.split('.');
    const tableName = unquoteIdentifier(tableNameParts[tableNameParts.length - 1]);
    const body = cleaned.slice(openParenIdx + 1, closeParenIdx);
    const items = splitTopLevelCommas(body);
    const columns: SqlColumn[] = [];

    for (const item of items) {
      const upper = item.trim().toUpperCase();
      if (TABLE_CONSTRAINT_PREFIXES.some((prefix) => upper.startsWith(prefix))) {
        continue;
      }

      const colMatch = item.match(/^\s*(`[^`]+`|"[^"]+"|\[[^\]]+\]|[a-zA-Z_][a-zA-Z0-9_$]*)\s+([a-zA-Z][a-zA-Z0-9_ ]*(?:\([^)]*\))?)(.*)$/is);
      if (!colMatch) continue;

      const colName = unquoteIdentifier(colMatch[1]);
      const typeAndRest = `${colMatch[2]} ${colMatch[3]}`.trim();
      const restUpper = typeAndRest.toUpperCase();

      const typeTokenMatch = colMatch[2].match(/^([a-zA-Z]+(?:\s+(?:PRECISION|VARYING))?)(?:\([^)]*\))?/i);
      const sqlType = typeTokenMatch ? typeTokenMatch[1].toUpperCase() : colMatch[2].toUpperCase();
      const nullable = !/\bNOT\s+NULL\b/i.test(restUpper) && !/\bPRIMARY\s+KEY\b/i.test(restUpper);

      const defaultMatch = typeAndRest.match(/\bDEFAULT\s+('[^']*'|"[^"]*"|[^\s,]+)/i);
      columns.push({
        name: colName,
        sqlType,
        nullable,
        defaultValue: defaultMatch ? defaultMatch[1] : undefined,
      });
    }

    if (columns.length > 0) {
      tables.push({ name: tableName, columns });
    }
    createRegex.lastIndex = closeParenIdx + 1;
  }

  return tables;
}

function sqlTypeToJsonSchema(col: SqlColumn): Record<string, unknown> {
  const t = col.sqlType.toUpperCase();
  let schema: Record<string, unknown>;

  if (
    t.includes('INT') ||
    t === 'SERIAL' ||
    t === 'BIGSERIAL' ||
    t === 'SMALLSERIAL'
  ) {
    schema = { type: 'integer' };
  } else if (
    t === 'FLOAT' ||
    t === 'DOUBLE' ||
    t === 'DOUBLE PRECISION' ||
    t === 'REAL' ||
    t === 'DECIMAL' ||
    t === 'NUMERIC' ||
    t === 'NUMBER' ||
    t === 'MONEY'
  ) {
    schema = { type: 'number' };
  } else if (t === 'BOOLEAN' || t === 'BOOL' || t === 'BIT') {
    schema = { type: 'boolean' };
  } else if (t === 'JSON' || t === 'JSONB') {
    schema = { type: 'object' };
  } else if (t === 'UUID') {
    schema = { type: 'string', format: 'uuid' };
  } else if (t === 'DATE') {
    schema = { type: 'string', format: 'date' };
  } else if (t.includes('TIMESTAMP') || t === 'DATETIME') {
    schema = { type: 'string', format: 'date-time' };
  } else {
    schema = { type: 'string' };
  }

  if (col.nullable) {
    return {
      ...schema,
      type: [schema.type, 'null'],
    };
  }
  return schema;
}

function sqlTypeToSampleValue(col: SqlColumn): unknown {
  const t = col.sqlType.toUpperCase();
  if (col.defaultValue) {
    const dv = col.defaultValue;
    if (/^true$/i.test(dv)) return true;
    if (/^false$/i.test(dv)) return false;
    if (/^-?\d+$/.test(dv)) return Number.parseInt(dv, 10);
    if (/^-?\d+\.\d+$/.test(dv)) return Number.parseFloat(dv);
    if ((dv.startsWith("'") && dv.endsWith("'")) || (dv.startsWith('"') && dv.endsWith('"'))) {
      return dv.slice(1, -1);
    }
  }

  if (t.includes('INT') || t === 'SERIAL' || t === 'BIGSERIAL' || t === 'SMALLSERIAL') {
    return col.name.toLowerCase().includes('id') ? 1 : 0;
  }
  if (
    t === 'FLOAT' ||
    t === 'DOUBLE' ||
    t === 'DOUBLE PRECISION' ||
    t === 'REAL' ||
    t === 'DECIMAL' ||
    t === 'NUMERIC' ||
    t === 'NUMBER' ||
    t === 'MONEY'
  ) {
    return 0.0;
  }
  if (t === 'BOOLEAN' || t === 'BOOL' || t === 'BIT') {
    return false;
  }
  if (t === 'JSON' || t === 'JSONB') {
    return {};
  }
  if (t === 'UUID') {
    return '00000000-0000-0000-0000-000000000000';
  }
  if (t === 'DATE') {
    return '2025-01-01';
  }
  if (t.includes('TIMESTAMP') || t === 'DATETIME') {
    return '2025-01-01T00:00:00Z';
  }
  return col.name.toLowerCase().includes('email') ? 'user@example.com' : 'example';
}

function tableToJsonSchema(table: SqlTable): Record<string, unknown> {
  const properties: Record<string, unknown> = {};
  const required: string[] = [];

  for (const col of table.columns) {
    properties[col.name] = sqlTypeToJsonSchema(col);
    if (!col.nullable) {
      required.push(col.name);
    }
  }

  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    title: table.name,
    type: 'object',
    properties,
    required,
    additionalProperties: false,
  };
}

function tableToSampleJson(table: SqlTable): Record<string, unknown> {
  const obj: Record<string, unknown> = {};
  for (const col of table.columns) {
    obj[col.name] = sqlTypeToSampleValue(col);
  }
  return obj;
}

const sqlSchemaToJsonTool: TextToolDefinition = {
  id: 'sql-schema-to-json',
  name: 'SQL Table to JSON Schema',
  category: 'Code Generation',
  description: 'Parse CREATE TABLE SQL DDL statements into JSON Schema or sample JSON objects.',
  keywords: ['SQL CREATE TABLE → JSON Schema', 'sql ddl to json schema', 'sql', 'ddl', 'create table', 'json schema', 'sample json', 'database', 'codegen'],
  kind: 'text',
  inputLabel: 'SQL CREATE TABLE DDL',
  outputLabel: 'JSON Output',
  inputPlaceholder:
    'CREATE TABLE users (\n  id BIGINT PRIMARY KEY,\n  email VARCHAR(255) NOT NULL,\n  created_at TIMESTAMP\n);',
  outputPlaceholder: 'JSON Schema or sample JSON will appear here...',
  options: [
    {
      id: 'outputFormat',
      label: 'Output Format',
      type: 'select',
      defaultValue: 'json-schema',
      choices: [
        { value: 'json-schema', label: 'JSON Schema' },
        { value: 'sample-json', label: 'Sample JSON Object' },
        { value: 'both', label: 'Both (Schema + Sample)' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    try {
      const tables = parseCreateTables(trimmed);
      if (tables.length === 0) {
        return {
          output: '',
          error: 'Could not find a valid CREATE TABLE statement with columns.',
        };
      }

      const format = typeof options.outputFormat === 'string' ? options.outputFormat : 'json-schema';

      const buildEntry = (t: SqlTable) => {
        if (format === 'sample-json') return tableToSampleJson(t);
        if (format === 'both') {
          return {
            schema: tableToJsonSchema(t),
            sample: tableToSampleJson(t),
          };
        }
        return tableToJsonSchema(t);
      };

      const result = tables.length === 1 ? buildEntry(tables[0]) : tables.map(buildEntry);
      return {
        output: JSON.stringify(result, null, 2),
        info: `Parsed ${tables.length} table${tables.length === 1 ? '' : 's'}`,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Unexpected parse error.';
      return { output: '', error: `Could not parse SQL DDL: ${detail}` };
    }
  },
};

export default sqlSchemaToJsonTool;
