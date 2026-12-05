import type { TextToolDefinition, ToolOptionValues } from '../types';

type SqlDialect = 'postgresql' | 'mysql' | 'sqlite' | 'mssql';

function parseCsv(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      currentRow.push(currentField);
      currentField = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  if (inQuotes) {
    throw new Error('Unterminated quoted field in CSV.');
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  return rows.filter((row) => !(row.length === 1 && row[0].trim() === ''));
}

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

function formatCellValue(
  raw: string,
  dialect: SqlDialect,
  emptyAsNull: boolean,
): string {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return emptyAsNull ? 'NULL' : "''";
  }
  const lower = trimmed.toLowerCase();
  if (lower === 'null') {
    return 'NULL';
  }
  if (lower === 'true' || lower === 'false') {
    if (dialect === 'mssql') {
      return lower === 'true' ? '1' : '0';
    }
    return lower.toUpperCase();
  }
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    return trimmed;
  }
  return `'${raw.replace(/'/g, "''")}'`;
}

const csvToInsertTool: TextToolDefinition = {
  id: 'csv-to-insert',
  name: 'CSV to SQL INSERT Converter',
  category: 'SQL',
  description: 'Convert CSV data into SQL INSERT INTO statements.',
  keywords: ['CSV → SQL INSERT', 'csv to sql insert', 'sql', 'csv', 'insert', 'table', 'import', 'values'],
  kind: 'text',
  inputLabel: 'CSV Input',
  outputLabel: 'SQL INSERT',
  inputPlaceholder: 'id,name,active\n1,Alice,true\n2,"Bob, Jr.",false',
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
      id: 'delimiter',
      label: 'Delimiter',
      type: 'select',
      defaultValue: ',',
      choices: [
        { value: ',', label: 'Comma (,)' },
        { value: ';', label: 'Semicolon (;)' },
        { value: '\t', label: 'Tab' },
      ],
    },
    {
      id: 'hasHeader',
      label: 'First row is header',
      type: 'boolean',
      defaultValue: true,
    },
    {
      id: 'batchInsert',
      label: 'Multi-row INSERT',
      type: 'boolean',
      defaultValue: true,
    },
    {
      id: 'emptyAsNull',
      label: 'Empty cells as NULL',
      type: 'boolean',
      defaultValue: true,
    },
  ],
  run(input: string, options: ToolOptionValues) {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    const delimiter =
      options.delimiter === ';' || options.delimiter === '\t'
        ? options.delimiter
        : ',';

    let rows: string[][];
    try {
      rows = parseCsv(trimmed, delimiter);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid CSV format.';
      return { output: '', error: msg };
    }

    if (rows.length === 0) {
      return { output: '', error: 'CSV input contains no rows.' };
    }

    const hasHeader = Boolean(options.hasHeader);
    const headers = hasHeader
      ? rows[0].map((h, idx) => h.trim() || `col_${idx + 1}`)
      : rows[0].map((_, idx) => `col_${idx + 1}`);
    const dataRows = hasHeader ? rows.slice(1) : rows;

    if (dataRows.length === 0) {
      return { output: '', error: 'CSV must contain at least one data row.' };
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
    const emptyAsNull = Boolean(options.emptyAsNull);

    const quotedTable = quoteIdentifier(rawTable, dialect);
    const quotedCols = headers.map((h) => quoteIdentifier(h, dialect)).join(', ');

    const valueTuples = dataRows.map((row) => {
      const vals = headers.map((_, idx) =>
        formatCellValue(row[idx] ?? '', dialect, emptyAsNull),
      );
      return `(${vals.join(', ')})`;
    });

    const output = batchInsert
      ? `INSERT INTO ${quotedTable} (${quotedCols}) VALUES\n  ${valueTuples.join(',\n  ')};`
      : valueTuples
          .map((t) => `INSERT INTO ${quotedTable} (${quotedCols}) VALUES ${t};`)
          .join('\n');

    return {
      output,
      info: `Generated ${dataRows.length} row${dataRows.length === 1 ? '' : 's'}`,
    };
  },
};

export default csvToInsertTool;
