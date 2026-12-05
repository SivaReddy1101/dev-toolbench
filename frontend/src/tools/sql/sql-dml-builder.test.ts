import { describe, expect, it } from 'vitest';
import sqlDmlBuilderTool from './sql-dml-builder';

describe('sql-dml-builder', () => {
  it('generates UPDATE statement from JSON object', async () => {
    const result = await sqlDmlBuilderTool.run(
      '{"id": 42, "name": "Alice", "active": true}',
      {
        operation: 'update',
        tableName: 'users',
        keyColumn: 'id',
        dialect: 'postgresql',
      },
    );

    expect(result.error).toBeUndefined();
    expect(result.output).toBe(
      'UPDATE "users"\n' +
        'SET "name" = \'Alice\',\n' +
        '    "active" = TRUE\n' +
        'WHERE "id" = 42;',
    );
  });

  it('generates PostgreSQL UPSERT with ON CONFLICT DO UPDATE', async () => {
    const result = await sqlDmlBuilderTool.run(
      '{"id": 1, "email": "a@b.com"}',
      {
        operation: 'upsert',
        tableName: 'users',
        keyColumn: 'id',
        dialect: 'postgresql',
      },
    );

    expect(result.error).toBeUndefined();
    expect(result.output).toBe(
      'INSERT INTO "users" ("id", "email")\n' +
        "VALUES (1, 'a@b.com')\n" +
        'ON CONFLICT ("id") DO UPDATE SET\n' +
        '  "email" = EXCLUDED."email";',
    );
  });

  it('generates MySQL UPSERT with ON DUPLICATE KEY UPDATE', async () => {
    const result = await sqlDmlBuilderTool.run(
      '{"id": 1, "email": "a@b.com"}',
      {
        operation: 'upsert',
        tableName: 'users',
        keyColumn: 'id',
        dialect: 'mysql',
      },
    );

    expect(result.error).toBeUndefined();
    expect(result.output).toBe(
      'INSERT INTO `users` (`id`, `email`)\n' +
        "VALUES (1, 'a@b.com')\n" +
        'ON DUPLICATE KEY UPDATE\n' +
        '  `email` = VALUES(`email`);',
    );
  });

  it('returns an error when key column is missing', async () => {
    const result = await sqlDmlBuilderTool.run('{"name": "Alice"}', {
      operation: 'delete',
      tableName: 'users',
      keyColumn: 'id',
      dialect: 'postgresql',
    });

    expect(result.output).toBe('');
    expect(result.error).toMatch(/Key column\(s\) \(id\) not found/);
  });
});
