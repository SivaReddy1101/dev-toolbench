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

interface ParsedColumn {
  name: string;
  type: string;
  notNull: boolean;
  primaryKey: boolean;
}

function parseColumnLines(
  input: string,
  requireType: boolean,
): { columns: ParsedColumn[]; error?: string } {
  const lines = input.split(/\r?\n/);
  const columns: ParsedColumn[] = [];

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i].trim();
    if (!raw || raw.startsWith('--') || raw.startsWith('#')) {
      continue;
    }

    const parts = raw.split(':').map((p) => p.trim());
    const name = parts[0];
    if (!name) {
      return {
        columns: [],
        error: `Missing column name on line ${i + 1}.`,
      };
    }

    if (requireType && (parts.length < 2 || !parts[1])) {
      return {
        columns: [],
        error: `Invalid column definition on line ${i + 1}: expected "name:type" or "name:type:nullable".`,
      };
    }

    const type = parts[1] ?? '';
    const flags = parts.slice(2).map((f) => f.toLowerCase());

    let notNull = false;
    let primaryKey = false;

    for (const flag of flags) {
      if (!flag) continue;
      if (
        flag === 'not null' ||
        flag === 'notnull' ||
        flag === 'nn' ||
        flag === 'false' ||
        flag === 'no' ||
        flag === 'required'
      ) {
        notNull = true;
      } else if (flag === 'pk' || flag === 'primary' || flag === 'primary key') {
        primaryKey = true;
        notNull = true;
      } else if (
        flag === 'null' ||
        flag === 'nullable' ||
        flag === 'true' ||
        flag === 'yes'
      ) {
        notNull = false;
      } else {
        return {
          columns: [],
          error: `Unknown column modifier "${flag}" on line ${i + 1}. Use "null", "not null", or "pk".`,
        };
      }
    }

    columns.push({ name, type, notNull, primaryKey });
  }

  return { columns };
}

const sqlDdlBuilderTool: TextToolDefinition = {
  id: 'sql-ddl-builder',
  name: 'SQL CREATE & ALTER TABLE Builder',
  category: 'SQL',
  description:
    'Generate CREATE TABLE or ALTER TABLE statements from a list of columns (name:type:nullable per line).',
  keywords: ['SQL Table Builder (CREATE / ALTER)', 'sql ddl builder', 'sql', 'ddl', 'create table', 'alter table', 'schema', 'column'],
  kind: 'text',
  inputLabel: 'Column Definitions (name:type:nullable)',
  outputLabel: 'SQL DDL',
  inputPlaceholder:
    'id:BIGINT:pk\nemail:VARCHAR(255):not null\nbio:TEXT:null\ncreated_at:TIMESTAMP:not null',
  outputPlaceholder: 'CREATE TABLE ...',
  options: [
    {
      id: 'statementType',
      label: 'Statement Type',
      type: 'select',
      defaultValue: 'create',
      choices: [
        { value: 'create', label: 'CREATE TABLE' },
        { value: 'alter-add', label: 'ALTER TABLE ADD COLUMN' },
        { value: 'alter-drop', label: 'ALTER TABLE DROP COLUMN' },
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
      id: 'ifNotExists',
      label: 'IF NOT EXISTS (CREATE)',
      type: 'boolean',
      defaultValue: true,
    },
  ],
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    const statementType =
      options.statementType === 'alter-add' || options.statementType === 'alter-drop'
        ? options.statementType
        : 'create';
    const rawTable =
      typeof options.tableName === 'string' && options.tableName.trim()
        ? options.tableName.trim()
        : 'users';
    const dialect: SqlDialect =
      options.dialect === 'mysql' ||
      options.dialect === 'sqlite' ||
      options.dialect === 'mssql'
        ? options.dialect
        : 'postgresql';
    const ifNotExists = Boolean(options.ifNotExists);

    const parsed = parseColumnLines(trimmed, statementType !== 'alter-drop');
    if (parsed.error) {
      return { output: '', error: parsed.error };
    }
    if (parsed.columns.length === 0) {
      return { output: '', error: 'No column definitions found.' };
    }

    const qTable = quoteIdentifier(rawTable, dialect);

    if (statementType === 'alter-drop') {
      const stmts = parsed.columns.map(
        (col) => `ALTER TABLE ${qTable} DROP COLUMN ${quoteIdentifier(col.name, dialect)};`,
      );
      return {
        output: stmts.join('\n'),
        info: `${parsed.columns.length} DROP COLUMN statement(s)`,
      };
    }

    if (statementType === 'alter-add') {
      const stmts = parsed.columns.map((col) => {
        const nullPart = col.notNull ? ' NOT NULL' : '';
        const pkPart = col.primaryKey ? ' PRIMARY KEY' : '';
        const addKeyword = dialect === 'mssql' ? 'ADD' : 'ADD COLUMN';
        return `ALTER TABLE ${qTable} ${addKeyword} ${quoteIdentifier(col.name, dialect)} ${col.type}${nullPart}${pkPart};`;
      });
      return {
        output: stmts.join('\n'),
        info: `${parsed.columns.length} ADD COLUMN statement(s)`,
      };
    }

    const colDefs = parsed.columns.map((col) => {
      const nullPart = col.notNull ? ' NOT NULL' : '';
      const pkPart = col.primaryKey ? ' PRIMARY KEY' : '';
      return `  ${quoteIdentifier(col.name, dialect)} ${col.type}${nullPart}${pkPart}`;
    });

    const header =
      ifNotExists && dialect !== 'mssql'
        ? `CREATE TABLE IF NOT EXISTS ${qTable} (`
        : `CREATE TABLE ${qTable} (`;

    return {
      output: `${header}\n${colDefs.join(',\n')}\n);`,
      info: `CREATE TABLE with ${parsed.columns.length} column(s)`,
    };
  },
};

export default sqlDdlBuilderTool;
