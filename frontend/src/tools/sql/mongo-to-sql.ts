import type { TextToolDefinition, ToolOptionValues } from '../types';

type SqlDialect = 'postgresql' | 'mysql' | 'sqlite';

function quoteIdentifier(name: string, dialect: SqlDialect, shouldQuote: boolean): string {
  if (!shouldQuote) return name;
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

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return val !== null && typeof val === 'object' && !Array.isArray(val);
}

function compileFieldOperators(
  fieldExpr: string,
  ops: Record<string, unknown>,
  dialect: SqlDialect,
): string[] {
  const parts: string[] = [];

  for (const [op, val] of Object.entries(ops)) {
    switch (op) {
      case '$eq':
        parts.push(val === null ? `${fieldExpr} IS NULL` : `${fieldExpr} = ${formatSqlValue(val)}`);
        break;
      case '$ne':
        parts.push(
          val === null ? `${fieldExpr} IS NOT NULL` : `${fieldExpr} <> ${formatSqlValue(val)}`,
        );
        break;
      case '$gt':
        parts.push(`${fieldExpr} > ${formatSqlValue(val)}`);
        break;
      case '$gte':
        parts.push(`${fieldExpr} >= ${formatSqlValue(val)}`);
        break;
      case '$lt':
        parts.push(`${fieldExpr} < ${formatSqlValue(val)}`);
        break;
      case '$lte':
        parts.push(`${fieldExpr} <= ${formatSqlValue(val)}`);
        break;
      case '$in': {
        if (!Array.isArray(val)) {
          throw new Error(`Operator $in on "${fieldExpr}" requires an array.`);
        }
        if (val.length === 0) {
          parts.push('1 = 0');
        } else {
          parts.push(`${fieldExpr} IN (${val.map(formatSqlValue).join(', ')})`);
        }
        break;
      }
      case '$regex': {
        if (typeof val !== 'string') {
          throw new Error(`Operator $regex on "${fieldExpr}" requires a string pattern.`);
        }
        const regexOp = dialect === 'postgresql' ? '~' : 'REGEXP';
        parts.push(`${fieldExpr} ${regexOp} ${formatSqlValue(val)}`);
        break;
      }
      default:
        throw new Error(`Unsupported MongoDB operator "${op}".`);
    }
  }

  return parts;
}

function compileFilter(
  node: Record<string, unknown>,
  dialect: SqlDialect,
  quoteIds: boolean,
): string {
  const clauses: string[] = [];

  for (const [key, val] of Object.entries(node)) {
    if (key === '$and') {
      if (!Array.isArray(val)) {
        throw new Error('"$and" must be an array of filter objects.');
      }
      const subClauses = val.map((item) => {
        if (!isPlainObject(item)) {
          throw new Error('Each element of "$and" must be a JSON object.');
        }
        return compileFilter(item, dialect, quoteIds);
      });
      if (subClauses.length > 0) {
        clauses.push(subClauses.join(' AND '));
      }
      continue;
    }

    if (key === '$or') {
      if (!Array.isArray(val)) {
        throw new Error('"$or" must be an array of filter objects.');
      }
      const subClauses = val.map((item) => {
        if (!isPlainObject(item)) {
          throw new Error('Each element of "$or" must be a JSON object.');
        }
        return compileFilter(item, dialect, quoteIds);
      });
      if (subClauses.length > 0) {
        clauses.push(`(${subClauses.join(' OR ')})`);
      }
      continue;
    }

    if (key.startsWith('$')) {
      throw new Error(`Unsupported top-level MongoDB operator "${key}".`);
    }

    const fieldExpr = quoteIdentifier(key, dialect, quoteIds);

    if (isPlainObject(val)) {
      const opKeys = Object.keys(val);
      if (opKeys.length === 0) {
        throw new Error(`Empty operator object for field "${key}".`);
      }
      clauses.push(...compileFieldOperators(fieldExpr, val, dialect));
    } else if (val === null) {
      clauses.push(`${fieldExpr} IS NULL`);
    } else {
      clauses.push(`${fieldExpr} = ${formatSqlValue(val)}`);
    }
  }

  return clauses.length > 0 ? clauses.join(' AND ') : '1 = 1';
}

const mongoToSqlTool: TextToolDefinition = {
  id: 'mongo-to-sql',
  name: 'MongoDB Query to SQL Converter',
  category: 'SQL',
  description:
    'Convert MongoDB find() filter JSON ($eq, $ne, $gt, $gte, $lt, $lte, $in, $and, $or, $regex) into a SQL WHERE clause.',
  keywords: ['MongoDB Query → SQL WHERE', 'mongodb filter to sql where', 'sql', 'mongodb', 'mongo', 'where', 'filter', 'query', 'convert'],
  kind: 'text',
  inputLabel: 'MongoDB Filter JSON',
  outputLabel: 'SQL WHERE Clause',
  inputPlaceholder:
    '{\n  "status": "active",\n  "age": { "$gte": 18, "$lt": 65 },\n  "$or": [{ "role": "admin" }, { "score": { "$gt": 90 } }]\n}',
  outputPlaceholder: "WHERE status = 'active' AND age >= 18 ...",
  options: [
    {
      id: 'includeWhere',
      label: 'Prefix with WHERE',
      type: 'boolean',
      defaultValue: true,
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
    {
      id: 'quoteIdentifiers',
      label: 'Quote column names',
      type: 'boolean',
      defaultValue: false,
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

    if (!isPlainObject(parsed)) {
      return {
        output: '',
        error: 'MongoDB filter must be a JSON object.',
      };
    }

    const dialect: SqlDialect =
      options.dialect === 'mysql' || options.dialect === 'sqlite'
        ? options.dialect
        : 'postgresql';
    const includeWhere = Boolean(options.includeWhere);
    const quoteIds = Boolean(options.quoteIdentifiers);

    try {
      const condition = compileFilter(parsed, dialect, quoteIds);
      const output = includeWhere ? `WHERE ${condition}` : condition;
      return { output };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to convert filter.';
      return { output: '', error: msg };
    }
  },
};

export default mongoToSqlTool;
