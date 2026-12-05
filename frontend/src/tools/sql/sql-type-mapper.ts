import type { TextToolDefinition, ToolOptionValues } from '../types';

type SqlDialect = 'postgresql' | 'mysql' | 'sqlite' | 'mssql';

type CanonicalType =
  | 'serial'
  | 'bigserial'
  | 'smallint'
  | 'integer'
  | 'bigint'
  | 'decimal'
  | 'float'
  | 'double'
  | 'boolean'
  | 'char'
  | 'varchar'
  | 'text'
  | 'date'
  | 'time'
  | 'timestamp'
  | 'timestamptz'
  | 'bytea'
  | 'json'
  | 'uuid';

const TYPE_MAP: Record<CanonicalType, Record<SqlDialect, string>> = {
  serial: {
    postgresql: 'SERIAL',
    mysql: 'INT AUTO_INCREMENT',
    sqlite: 'INTEGER PRIMARY KEY AUTOINCREMENT',
    mssql: 'INT IDENTITY(1,1)',
  },
  bigserial: {
    postgresql: 'BIGSERIAL',
    mysql: 'BIGINT AUTO_INCREMENT',
    sqlite: 'INTEGER PRIMARY KEY AUTOINCREMENT',
    mssql: 'BIGINT IDENTITY(1,1)',
  },
  smallint: {
    postgresql: 'SMALLINT',
    mysql: 'SMALLINT',
    sqlite: 'INTEGER',
    mssql: 'SMALLINT',
  },
  integer: {
    postgresql: 'INTEGER',
    mysql: 'INT',
    sqlite: 'INTEGER',
    mssql: 'INT',
  },
  bigint: {
    postgresql: 'BIGINT',
    mysql: 'BIGINT',
    sqlite: 'INTEGER',
    mssql: 'BIGINT',
  },
  decimal: {
    postgresql: 'NUMERIC',
    mysql: 'DECIMAL',
    sqlite: 'REAL',
    mssql: 'DECIMAL',
  },
  float: {
    postgresql: 'REAL',
    mysql: 'FLOAT',
    sqlite: 'REAL',
    mssql: 'REAL',
  },
  double: {
    postgresql: 'DOUBLE PRECISION',
    mysql: 'DOUBLE',
    sqlite: 'REAL',
    mssql: 'FLOAT',
  },
  boolean: {
    postgresql: 'BOOLEAN',
    mysql: 'TINYINT(1)',
    sqlite: 'INTEGER',
    mssql: 'BIT',
  },
  char: {
    postgresql: 'CHAR',
    mysql: 'CHAR',
    sqlite: 'TEXT',
    mssql: 'NCHAR',
  },
  varchar: {
    postgresql: 'VARCHAR',
    mysql: 'VARCHAR',
    sqlite: 'TEXT',
    mssql: 'NVARCHAR',
  },
  text: {
    postgresql: 'TEXT',
    mysql: 'LONGTEXT',
    sqlite: 'TEXT',
    mssql: 'NVARCHAR(MAX)',
  },
  date: {
    postgresql: 'DATE',
    mysql: 'DATE',
    sqlite: 'TEXT',
    mssql: 'DATE',
  },
  time: {
    postgresql: 'TIME',
    mysql: 'TIME',
    sqlite: 'TEXT',
    mssql: 'TIME',
  },
  timestamp: {
    postgresql: 'TIMESTAMP',
    mysql: 'DATETIME',
    sqlite: 'TEXT',
    mssql: 'DATETIME2',
  },
  timestamptz: {
    postgresql: 'TIMESTAMPTZ',
    mysql: 'DATETIME',
    sqlite: 'TEXT',
    mssql: 'DATETIMEOFFSET',
  },
  bytea: {
    postgresql: 'BYTEA',
    mysql: 'LONGBLOB',
    sqlite: 'BLOB',
    mssql: 'VARBINARY(MAX)',
  },
  json: {
    postgresql: 'JSONB',
    mysql: 'JSON',
    sqlite: 'TEXT',
    mssql: 'NVARCHAR(MAX)',
  },
  uuid: {
    postgresql: 'UUID',
    mysql: 'CHAR(36)',
    sqlite: 'TEXT',
    mssql: 'UNIQUEIDENTIFIER',
  },
};

function detectCanonical(baseType: string, params: string): CanonicalType | null {
  const upper = baseType.toUpperCase();

  if (upper === 'SERIAL') return 'serial';
  if (upper === 'BIGSERIAL') return 'bigserial';
  if (upper === 'SMALLINT' || upper === 'TINYINT') {
    if (upper === 'TINYINT' && params === '(1)') return 'boolean';
    return 'smallint';
  }
  if (upper === 'INT' || upper === 'INTEGER' || upper === 'MEDIUMINT') return 'integer';
  if (upper === 'BIGINT') return 'bigint';
  if (upper === 'DECIMAL' || upper === 'NUMERIC') return 'decimal';
  if (upper === 'REAL' || upper === 'FLOAT') return 'float';
  if (upper === 'DOUBLE' || upper === 'DOUBLE PRECISION') return 'double';
  if (upper === 'BOOLEAN' || upper === 'BOOL' || upper === 'BIT') return 'boolean';
  if (upper === 'CHAR' || upper === 'NCHAR') return 'char';
  if (upper === 'VARCHAR' || upper === 'NVARCHAR' || upper === 'VARCHAR2') {
    if (params.toUpperCase() === '(MAX)') return 'text';
    return 'varchar';
  }
  if (
    upper === 'TEXT' ||
    upper === 'LONGTEXT' ||
    upper === 'MEDIUMTEXT' ||
    upper === 'CLOB'
  ) {
    return 'text';
  }
  if (upper === 'DATE') return 'date';
  if (upper === 'TIME') return 'time';
  if (upper === 'TIMESTAMP' || upper === 'DATETIME' || upper === 'DATETIME2') {
    return 'timestamp';
  }
  if (upper === 'TIMESTAMPTZ' || upper === 'DATETIMEOFFSET') return 'timestamptz';
  if (upper === 'BYTEA' || upper === 'BLOB' || upper === 'LONGBLOB' || upper === 'VARBINARY') {
    return 'bytea';
  }
  if (upper === 'JSON' || upper === 'JSONB') return 'json';
  if (upper === 'UUID' || upper === 'UNIQUEIDENTIFIER') return 'uuid';

  return null;
}

function mapTypeString(
  rawType: string,
  target: SqlDialect,
): { mapped: string; recognized: boolean } {
  const match = /^([A-Za-z0-9_ ]+?)(\([^)]*\))?$/.exec(rawType.trim());
  if (!match) {
    return { mapped: rawType, recognized: false };
  }

  const base = match[1].trim();
  const params = match[2] ?? '';
  const canonical = detectCanonical(base, params);

  if (!canonical) {
    return { mapped: `${rawType} /* unmapped */`, recognized: false };
  }

  const targetBase = TYPE_MAP[canonical][target];
  if (
    params &&
    (canonical === 'varchar' || canonical === 'char' || canonical === 'decimal') &&
    target !== 'sqlite'
  ) {
    return { mapped: `${targetBase}${params}`, recognized: true };
  }

  return { mapped: targetBase, recognized: true };
}

const sqlTypeMapperTool: TextToolDefinition = {
  id: 'sql-type-mapper',
  name: 'SQL Data Type Mapper',
  category: 'SQL',
  description:
    'Map SQL data types across PostgreSQL, MySQL, SQLite, and SQL Server.',
  keywords: ['SQL Data Types Between Databases', 'sql data type mapper', 'sql', 'types', 'mapper', 'postgresql', 'mysql', 'sqlite', 'mssql', 'ddl'],
  kind: 'text',
  inputLabel: 'SQL Types (one per line)',
  outputLabel: 'Mapped SQL Types',
  inputPlaceholder: 'SERIAL\nVARCHAR(255)\nBOOLEAN\nJSONB\nTIMESTAMPTZ',
  outputPlaceholder: 'INT AUTO_INCREMENT\nVARCHAR(255)\nTINYINT(1)...',
  options: [
    {
      id: 'sourceDialect',
      label: 'Source Dialect',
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
      id: 'targetDialect',
      label: 'Target Dialect',
      type: 'select',
      defaultValue: 'mysql',
      choices: [
        { value: 'postgresql', label: 'PostgreSQL' },
        { value: 'mysql', label: 'MySQL' },
        { value: 'sqlite', label: 'SQLite' },
        { value: 'mssql', label: 'SQL Server' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    const sourceDialect: SqlDialect =
      options.sourceDialect === 'mysql' ||
      options.sourceDialect === 'sqlite' ||
      options.sourceDialect === 'mssql'
        ? options.sourceDialect
        : 'postgresql';
    const targetDialect: SqlDialect =
      options.targetDialect === 'postgresql' ||
      options.targetDialect === 'sqlite' ||
      options.targetDialect === 'mssql'
        ? options.targetDialect
        : 'mysql';

    const lines = input.split(/\r?\n/);
    let mappedCount = 0;
    let unmappedCount = 0;

    const outLines = lines.map((line) => {
      const t = line.trim();
      if (!t || t.startsWith('--')) return line;
      const res = mapTypeString(t, targetDialect);
      if (res.recognized) mappedCount++;
      else unmappedCount++;
      return res.mapped;
    });

    const infoParts = [`${sourceDialect} -> ${targetDialect}`, `${mappedCount} mapped`];
    if (unmappedCount > 0) {
      infoParts.push(`${unmappedCount} unmapped`);
    }

    return {
      output: outLines.join('\n'),
      info: infoParts.join(' • '),
    };
  },
};

export default sqlTypeMapperTool;
