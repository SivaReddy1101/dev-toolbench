import { describe, expect, it } from 'vitest';
import jsonToInsertTool from './json-to-insert';

describe('json-to-insert', () => {
  it('converts JSON array into multi-row SQL INSERT for PostgreSQL', async () => {
    const input = JSON.stringify([
      { id: 1, name: "O'Connor", active: true },
      { id: 2, name: 'Bob', notes: null },
    ]);

    const result = await jsonToInsertTool.run(input, {
      tableName: 'users',
      dialect: 'postgresql',
      batchInsert: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe(
      'INSERT INTO "users" ("id", "name", "active", "notes") VALUES\n' +
        "  (1, 'O''Connor', TRUE, NULL),\n" +
        "  (2, 'Bob', NULL, NULL);",
    );
  });

  it('supports MySQL backticks and single-row inserts', async () => {
    const result = await jsonToInsertTool.run('{"id":10,"ok":false}', {
      tableName: 'items',
      dialect: 'mysql',
      batchInsert: false,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe(
      'INSERT INTO `items` (`id`, `ok`) VALUES (10, FALSE);',
    );
  });

  it('returns an error on invalid JSON or non-object input', async () => {
    const badJson = await jsonToInsertTool.run('{bad', {
      tableName: 'users',
      dialect: 'postgresql',
      batchInsert: true,
    });
    expect(badJson.output).toBe('');
    expect(badJson.error).toMatch(/^Could not parse JSON:/);

    const emptyArr = await jsonToInsertTool.run('[]', {
      tableName: 'users',
      dialect: 'postgresql',
      batchInsert: true,
    });
    expect(emptyArr.output).toBe('');
    expect(emptyArr.error).toBe('JSON array is empty.');
  });
});
