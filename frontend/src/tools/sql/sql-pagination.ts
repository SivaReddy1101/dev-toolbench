import type { TextToolDefinition, ToolOptionValues } from '../types';

export function paginate(query: string, o: { dialect: string; style: string; page: number; size: number; orderBy: string; keyColumn: string }): string {
  const base = query.trim().replace(/;\s*$/, '');
  const offset = (o.page - 1) * o.size;
  const order = o.orderBy.trim() || o.keyColumn || 'id';
  const hasOrder = /\border\s+by\b/i.test(base);
  const withOrder = hasOrder ? base : `${base}\nORDER BY ${order}`;

  if (o.style === 'keyset') {
    const key = o.keyColumn || 'id';
    const where = /\bwhere\b/i.test(base) ? `${base}\n  AND ${key} > :last_seen_${key}` : `${base}\nWHERE ${key} > :last_seen_${key}`;
    const lim = o.dialect === 'mssql' ? '' : o.dialect === 'oracle' ? `\nFETCH FIRST ${o.size} ROWS ONLY` : `\nLIMIT ${o.size}`;
    const top = o.dialect === 'mssql' ? where.replace(/^\s*select\s+/i, `SELECT TOP (${o.size}) `) : where;
    return `-- Keyset ("seek") pagination: pass the last ${key} of the previous page.\n-- Faster than OFFSET on big tables because it never skips rows.\n${top}\nORDER BY ${key}${lim};`;
  }
  if (o.style === 'row_number') {
    return `SELECT *\nFROM (\n  SELECT q.*, ROW_NUMBER() OVER (ORDER BY ${order}) AS rn\n  FROM (\n    ${base.replace(/\n/g, '\n    ')}\n  ) q\n) t\nWHERE rn BETWEEN ${offset + 1} AND ${offset + o.size};`;
  }
  switch (o.dialect) {
    case 'mssql':
    case 'oracle':
      return `${withOrder}\nOFFSET ${offset} ROWS FETCH NEXT ${o.size} ROWS ONLY;`;
    case 'mysql':
      return `${withOrder}\nLIMIT ${offset}, ${o.size};`;
    default:
      return `${withOrder}\nLIMIT ${o.size} OFFSET ${offset};`;
  }
}

const tool: TextToolDefinition = {
  id: 'sql-pagination',
  name: 'SQL Pagination Helper',
  category: 'SQL',
  description: 'Add paging to a SELECT for PostgreSQL, MySQL, SQLite, SQL Server or Oracle: LIMIT/OFFSET, OFFSET…FETCH, ROW_NUMBER() or fast keyset paging.',
  keywords: ['Add Paging to a SQL Query', 'sql pagination generator', 'sql', 'pagination', 'paging', 'limit', 'offset', 'fetch', 'row_number', 'keyset', 'seek', 'top'],
  kind: 'text',
  inputMode: 'compact',
  inputPlaceholder: 'SELECT id, name FROM customers WHERE active = 1',
  options: [
    {
      id: 'dialect',
      label: 'Database',
      type: 'select',
      defaultValue: 'postgresql',
      choices: [
        { value: 'postgresql', label: 'PostgreSQL' },
        { value: 'mysql', label: 'MySQL / MariaDB' },
        { value: 'sqlite', label: 'SQLite' },
        { value: 'mssql', label: 'SQL Server 2012+' },
        { value: 'oracle', label: 'Oracle 12c+' },
      ],
    },
    {
      id: 'style',
      label: 'Style',
      type: 'select',
      defaultValue: 'offset',
      choices: [
        { value: 'offset', label: 'Offset (page number)' },
        { value: 'keyset', label: 'Keyset / seek (fast)' },
        { value: 'row_number', label: 'ROW_NUMBER() window' },
      ],
    },
    { id: 'page', label: 'Page', type: 'number', defaultValue: 1, min: 1 },
    { id: 'size', label: 'Rows per page', type: 'number', defaultValue: 25, min: 1, max: 100000 },
    { id: 'orderBy', label: 'ORDER BY', type: 'text', defaultValue: '', placeholder: 'created_at DESC, id' },
    { id: 'keyColumn', label: 'Key column', type: 'text', defaultValue: 'id' },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input.trim()) return { output: '' };
    if (!/^\s*(with|select)\b/i.test(input)) return { output: '', error: 'Paste a SELECT (or WITH … SELECT) query.' };
    const page = Math.max(1, Math.trunc(Number(options.page) || 1));
    const size = Math.max(1, Math.trunc(Number(options.size) || 25));
    return {
      output: paginate(input, {
        dialect: String(options.dialect ?? 'postgresql'),
        style: String(options.style ?? 'offset'),
        page,
        size,
        orderBy: String(options.orderBy ?? ''),
        keyColumn: String(options.keyColumn ?? 'id').trim(),
      }),
      info: `Rows ${(page - 1) * size + 1}–${page * size}`,
    };
  },
};

export default tool;
