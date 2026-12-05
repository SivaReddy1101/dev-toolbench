import type { TextToolDefinition, ToolOptionValues } from '../types';

type SqlDialect = 'postgresql' | 'mysql' | 'sqlite';

function quoteIdentifier(name: string, dialect: SqlDialect): string {
  if (dialect === 'mysql') {
    return `\`${name.replace(/`/g, '``')}\``;
  }
  return `"${name.replace(/"/g, '""')}"`;
}

function formatSqlValue(value: unknown): string {
  if (value === null || value === undefined) {
    return 'NULL';
  }
  if (typeof value === 'boolean') {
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

const sqlDmlBuilderTool: TextToolDefinition = {
  id: 'sql-dml-builder',
  name: 'SQL UPDATE, DELETE & UPSERT Builder',
  category: 'SQL',
  description:
    'Generate UPDATE, DELETE, or UPSERT (ON CONFLICT / ON DUPLICATE KEY) statements from a JSON object.',
  keywords: ['SQL UPDATE / DELETE / UPSERT Builder', 'sql dml builder (update / delete / upsert)', 'sql', 'dml', 'update', 'delete', 'upsert', 'on conflict', 'on duplicate key'],
  kind: 'text',
  inputLabel: 'JSON Row Object',
  outputLabel: 'SQL Statement',
  inputPlaceholder: '{"id": 42, "name": "Alice", "role": "admin"}',
  outputPlaceholder: 'UPDATE "users" SET ...',
  options: [
    {
      id: 'operation',
      label: 'Operation',
      type: 'select',
      defaultValue: 'update',
      choices: [
        { value: 'update', label: 'UPDATE' },
        { value: 'delete', label: 'DELETE' },
        { value: 'upsert', label: 'UPSERT (INSERT ... ON CONFLICT / DUPLICATE KEY)' },
      ],
    },
    {
      id: 'tableName',
      label: 'Table Name',
      type: 'text',
      defaultValue: 'users',
      placeholder: 'users',
    },
    {
      id: 'keyColumn',
      label: 'Key / Conflict Column(s)',
      type: 'text',
      defaultValue: 'id',
      placeholder: 'id (or comma-separated: org_id, user_id)',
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
      ],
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

    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { output: '', error: 'Input must be a JSON object.' };
    }

    const record = parsed as Record<string, unknown>;
    const allKeys = Object.keys(record);
    if (allKeys.length === 0) {
      return { output: '', error: 'JSON object contains no properties.' };
    }

    const operation =
      options.operation === 'delete' || options.operation === 'upsert'
        ? options.operation
        : 'update';
    const rawTable =
      typeof options.tableName === 'string' && options.tableName.trim()
        ? options.tableName.trim()
        : 'users';
    const dialect: SqlDialect =
      options.dialect === 'mysql' || options.dialect === 'sqlite'
        ? options.dialect
        : 'postgresql';

    const keyColsRaw =
      typeof options.keyColumn === 'string'
        ? options.keyColumn
            .split(',')
            .map((k) => k.trim())
            .filter(Boolean)
        : ['id'];
    const keyCols = keyColsRaw.length > 0 ? keyColsRaw : ['id'];
    const keySet = new Set(keyCols);

    const qTable = quoteIdentifier(rawTable, dialect);
    const presentKeys = keyCols.filter((k) => Object.prototype.hasOwnProperty.call(record, k));

    if (operation === 'delete') {
      if (presentKeys.length === 0) {
        return {
          output: '',
          error: `Key column(s) (${keyCols.join(', ')}) not found in JSON object.`,
        };
      }
      const whereParts = presentKeys.map((k) => {
        const val = record[k];
        return val === null || val === undefined
          ? `${quoteIdentifier(k, dialect)} IS NULL`
          : `${quoteIdentifier(k, dialect)} = ${formatSqlValue(val)}`;
      });
      return {
        output: `DELETE FROM ${qTable}\nWHERE ${whereParts.join(' AND ')};`,
        info: 'Generated DELETE statement',
      };
    }

    if (operation === 'update') {
      if (presentKeys.length === 0) {
        return {
          output: '',
          error: `Key column(s) (${keyCols.join(', ')}) not found in JSON object.`,
        };
      }
      const updateCols = allKeys.filter((k) => !keySet.has(k));
      if (updateCols.length === 0) {
        return {
          output: '',
          error: 'No non-key columns to update in JSON object.',
        };
      }
      const setParts = updateCols.map(
        (k) => `${quoteIdentifier(k, dialect)} = ${formatSqlValue(record[k])}`,
      );
      const whereParts = presentKeys.map((k) => {
        const val = record[k];
        return val === null || val === undefined
          ? `${quoteIdentifier(k, dialect)} IS NULL`
          : `${quoteIdentifier(k, dialect)} = ${formatSqlValue(val)}`;
      });
      return {
        output: `UPDATE ${qTable}\nSET ${setParts.join(',\n    ')}\nWHERE ${whereParts.join(' AND ')};`,
        info: `Generated UPDATE for ${updateCols.length} column(s)`,
      };
    }

    // UPSERT
    const quotedCols = allKeys.map((k) => quoteIdentifier(k, dialect)).join(', ');
    const values = allKeys.map((k) => formatSqlValue(record[k])).join(', ');
    const updateCols = allKeys.filter((k) => !keySet.has(k));

    if (dialect === 'mysql') {
      if (updateCols.length === 0) {
        return {
          output: `INSERT IGNORE INTO ${qTable} (${quotedCols})\nVALUES (${values});`,
          info: 'Generated MySQL INSERT IGNORE',
        };
      }
      const dupUpdates = updateCols.map((k) => {
        const qk = quoteIdentifier(k, dialect);
        return `${qk} = VALUES(${qk})`;
      });
      return {
        output: `INSERT INTO ${qTable} (${quotedCols})\nVALUES (${values})\nON DUPLICATE KEY UPDATE\n  ${dupUpdates.join(',\n  ')};`,
        info: 'Generated MySQL UPSERT',
      };
    }

    if (presentKeys.length === 0) {
      return {
        output: '',
        error: `Conflict key column(s) (${keyCols.join(', ')}) not found in JSON object.`,
      };
    }
    const conflictTarget = presentKeys.map((k) => quoteIdentifier(k, dialect)).join(', ');
    if (updateCols.length === 0) {
      return {
        output: `INSERT INTO ${qTable} (${quotedCols})\nVALUES (${values})\nON CONFLICT (${conflictTarget}) DO NOTHING;`,
        info: `Generated ${dialect} UPSERT (DO NOTHING)`,
      };
    }
    const conflictUpdates = updateCols.map((k) => {
      const qk = quoteIdentifier(k, dialect);
      return `${qk} = EXCLUDED.${qk}`;
    });
    return {
      output: `INSERT INTO ${qTable} (${quotedCols})\nVALUES (${values})\nON CONFLICT (${conflictTarget}) DO UPDATE SET\n  ${conflictUpdates.join(',\n  ')};`,
      info: `Generated ${dialect} UPSERT`,
    };
  },
};

export default sqlDmlBuilderTool;
