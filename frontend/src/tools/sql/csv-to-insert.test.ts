import { describe, expect, it } from 'vitest';
import csvToInsertTool from './csv-to-insert';

describe('csv-to-insert', () => {
  it('converts CSV with quoted fields into SQL INSERT', async () => {
    const csv = 'id,name,active\n1,"Alice, PhD",true\n2,,false';
    const result = await csvToInsertTool.run(csv, {
      tableName: 'users',
      dialect: 'postgresql',
      delimiter: ',',
      hasHeader: true,
      batchInsert: true,
      emptyAsNull: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe(
      'INSERT INTO "users" ("id", "name", "active") VALUES\n' +
        "  (1, 'Alice, PhD', TRUE),\n" +
        '  (2, NULL, FALSE);',
    );
  });

  it('returns an error when CSV has only a header row or unterminated quote', async () => {
    const headerOnly = await csvToInsertTool.run('id,name', {
      tableName: 'users',
      dialect: 'postgresql',
      delimiter: ',',
      hasHeader: true,
      batchInsert: true,
      emptyAsNull: true,
    });
    expect(headerOnly.output).toBe('');
    expect(headerOnly.error).toBe('CSV must contain at least one data row.');

    const badQuote = await csvToInsertTool.run('id,name\n1,"unterminated', {
      tableName: 'users',
      dialect: 'postgresql',
      delimiter: ',',
      hasHeader: true,
      batchInsert: true,
      emptyAsNull: true,
    });
    expect(badQuote.output).toBe('');
    expect(badQuote.error).toMatch(/Unterminated quoted field/);
  });
});
