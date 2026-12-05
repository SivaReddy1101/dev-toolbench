import { describe, expect, it } from 'vitest';
import sqlQueryBuilderTool from './sql-query-builder';

describe('sql-query-builder', () => {
  it('builds a SELECT query with JOIN, WHERE, ORDER BY, and pagination from options', async () => {
    const result = await sqlQueryBuilderTool.run('', {
      tableName: 'users u',
      columns: 'u.id, u.email',
      join: 'LEFT JOIN profiles p ON p.user_id = u.id',
      where: 'u.active = true',
      orderBy: 'u.id DESC',
      page: 3,
      pageSize: 10,
      dialect: 'postgresql',
      distinct: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe(
      'SELECT DISTINCT u.id, u.email\n' +
        'FROM users u\n' +
        'LEFT JOIN profiles p ON p.user_id = u.id\n' +
        'WHERE u.active = true\n' +
        'ORDER BY u.id DESC\n' +
        'LIMIT 10 OFFSET 20;',
    );
  });

  it('builds from JSON spec and supports SQL Server OFFSET/FETCH', async () => {
    const result = await sqlQueryBuilderTool.run(
      '{"table":"orders","columns":["id","total"],"page":2,"pageSize":5}',
      {
        tableName: 'users',
        columns: '*',
        join: '',
        where: '',
        orderBy: '',
        page: 1,
        pageSize: 20,
        dialect: 'mssql',
        distinct: false,
      },
    );

    expect(result.error).toBeUndefined();
    expect(result.output).toBe(
      'SELECT id, total\n' +
        'FROM orders\n' +
        'ORDER BY (SELECT NULL)\n' +
        'OFFSET 5 ROWS FETCH NEXT 5 ROWS ONLY;',
    );
  });

  it('returns an error on invalid JSON spec', async () => {
    const result = await sqlQueryBuilderTool.run('{bad json', {
      tableName: 'users',
      columns: '*',
      join: '',
      where: '',
      orderBy: '',
      page: 1,
      pageSize: 20,
      dialect: 'postgresql',
      distinct: false,
    });

    expect(result.output).toBe('');
    expect(result.error).toMatch(/^Could not parse JSON query spec:/);
  });
});
