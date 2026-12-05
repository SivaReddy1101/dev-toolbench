import type { TextToolDefinition, ToolOptionValues } from '../types';

type SqlDialect = 'postgresql' | 'mysql' | 'sqlite' | 'mssql';

interface QuerySpec {
  table?: string;
  columns?: string | string[];
  distinct?: boolean;
  joins?: string | string[];
  where?: string;
  groupBy?: string | string[];
  having?: string;
  orderBy?: string;
  page?: number;
  pageSize?: number;
  limit?: number;
  offset?: number;
}

function normalizeList(val: string | string[] | undefined): string[] {
  if (!val) return [];
  if (Array.isArray(val)) {
    return val.map((v) => String(v).trim()).filter(Boolean);
  }
  return val
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
}

const sqlQueryBuilderTool: TextToolDefinition = {
  id: 'sql-query-builder',
  name: 'SQL SELECT Builder',
  category: 'SQL',
  description:
    'Build SELECT queries with WHERE, JOIN, ORDER BY, and LIMIT/OFFSET pagination from options or a JSON spec.',
  keywords: ['sql query builder', 'sql', 'select', 'query', 'builder', 'where', 'join', 'pagination', 'limit', 'offset'],
  kind: 'text',
  generatorMode: true,
  inputLabel: 'Optional JSON Query Spec',
  outputLabel: 'SQL SELECT Query',
  inputPlaceholder:
    'Leave empty to use options, or paste JSON:\n{"table":"users","columns":["id","email"],"where":"active = true","page":2,"pageSize":25}',
  outputPlaceholder: 'SELECT ...',
  options: [
    {
      id: 'tableName',
      label: 'Table Name',
      type: 'text',
      defaultValue: 'users',
      placeholder: 'users',
    },
    {
      id: 'columns',
      label: 'Columns (comma-separated)',
      type: 'text',
      defaultValue: '*',
      placeholder: 'id, name, email',
    },
    {
      id: 'join',
      label: 'JOIN Clause (optional)',
      type: 'text',
      defaultValue: '',
      placeholder: 'INNER JOIN orders o ON o.user_id = users.id',
    },
    {
      id: 'where',
      label: 'WHERE Condition (optional)',
      type: 'text',
      defaultValue: '',
      placeholder: "status = 'active'",
    },
    {
      id: 'orderBy',
      label: 'ORDER BY (optional)',
      type: 'text',
      defaultValue: '',
      placeholder: 'created_at DESC',
    },
    {
      id: 'page',
      label: 'Page',
      type: 'number',
      defaultValue: 1,
      min: 1,
    },
    {
      id: 'pageSize',
      label: 'Page Size (LIMIT)',
      type: 'number',
      defaultValue: 20,
      min: 1,
      max: 10000,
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
      id: 'distinct',
      label: 'SELECT DISTINCT',
      type: 'boolean',
      defaultValue: false,
    },
  ],
  run(input: string, options: ToolOptionValues) {
    let spec: QuerySpec = {};
    const trimmed = input.trim();

    if (trimmed) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(trimmed);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Invalid JSON.';
        return {
          output: '',
          error: `Could not parse JSON query spec: ${msg}`,
        };
      }
      if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return {
          output: '',
          error: 'JSON query spec must be a JSON object.',
        };
      }
      spec = parsed as QuerySpec;
    }

    const table =
      (typeof spec.table === 'string' && spec.table.trim()) ||
      (typeof options.tableName === 'string' && options.tableName.trim()) ||
      '';
    if (!table) {
      return { output: '', error: 'Table name is required.' };
    }

    const specCols = normalizeList(spec.columns);
    const optCols = normalizeList(
      typeof options.columns === 'string' ? options.columns : '*',
    );
    const columns = specCols.length > 0 ? specCols : optCols.length > 0 ? optCols : ['*'];

    const distinct =
      typeof spec.distinct === 'boolean' ? spec.distinct : Boolean(options.distinct);

    const joins: string[] = [];
    if (Array.isArray(spec.joins)) {
      for (const j of spec.joins) {
        if (typeof j === 'string' && j.trim()) joins.push(j.trim());
      }
    } else if (typeof spec.joins === 'string' && spec.joins.trim()) {
      joins.push(spec.joins.trim());
    } else if (typeof options.join === 'string' && options.join.trim()) {
      joins.push(options.join.trim());
    }

    const where =
      (typeof spec.where === 'string' && spec.where.trim()) ||
      (typeof options.where === 'string' && options.where.trim()) ||
      '';

    const groupBy = normalizeList(spec.groupBy);
    const having = typeof spec.having === 'string' ? spec.having.trim() : '';
    const orderBy =
      (typeof spec.orderBy === 'string' && spec.orderBy.trim()) ||
      (typeof options.orderBy === 'string' && options.orderBy.trim()) ||
      '';

    const page =
      typeof spec.page === 'number' && spec.page >= 1
        ? Math.floor(spec.page)
        : typeof options.page === 'number' && options.page >= 1
          ? Math.floor(options.page)
          : 1;
    const pageSize =
      typeof spec.limit === 'number' && spec.limit >= 1
        ? Math.floor(spec.limit)
        : typeof spec.pageSize === 'number' && spec.pageSize >= 1
          ? Math.floor(spec.pageSize)
          : typeof options.pageSize === 'number' && options.pageSize >= 1
            ? Math.floor(options.pageSize)
            : 20;
    const offset =
      typeof spec.offset === 'number' && spec.offset >= 0
        ? Math.floor(spec.offset)
        : (page - 1) * pageSize;

    const dialect: SqlDialect =
      options.dialect === 'mysql' ||
      options.dialect === 'sqlite' ||
      options.dialect === 'mssql'
        ? options.dialect
        : 'postgresql';

    const lines: string[] = [];
    lines.push(`SELECT ${distinct ? 'DISTINCT ' : ''}${columns.join(', ')}`);
    lines.push(`FROM ${table}`);
    for (const j of joins) {
      lines.push(j);
    }
    if (where) {
      lines.push(`WHERE ${where}`);
    }
    if (groupBy.length > 0) {
      lines.push(`GROUP BY ${groupBy.join(', ')}`);
    }
    if (having) {
      lines.push(`HAVING ${having}`);
    }

    if (dialect === 'mssql') {
      lines.push(`ORDER BY ${orderBy || '(SELECT NULL)'}`);
      lines.push(`OFFSET ${offset} ROWS FETCH NEXT ${pageSize} ROWS ONLY`);
    } else {
      if (orderBy) {
        lines.push(`ORDER BY ${orderBy}`);
      }
      lines.push(`LIMIT ${pageSize} OFFSET ${offset}`);
    }

    return {
      output: `${lines.join('\n')};`,
      info: `Page ${page} (LIMIT ${pageSize}, OFFSET ${offset})`,
    };
  },
};

export default sqlQueryBuilderTool;
