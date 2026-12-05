import { describe, expect, it } from 'vitest';
import sqlDdlBuilderTool from './sql-ddl-builder';

describe('sql-ddl-builder', () => {
  it('generates CREATE TABLE from name:type:nullable lines', async () => {
    const input = 'id:BIGINT:pk\nemail:VARCHAR(255):not null\nbio:TEXT:null';
    const result = await sqlDdlBuilderTool.run(input, {
      statementType: 'create',
      tableName: 'users',
      dialect: 'postgresql',
      ifNotExists: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe(
      'CREATE TABLE IF NOT EXISTS "users" (\n' +
        '  "id" BIGINT NOT NULL PRIMARY KEY,\n' +
        '  "email" VARCHAR(255) NOT NULL,\n' +
        '  "bio" TEXT\n' +
        ');',
    );
  });

  it('generates ALTER TABLE ADD COLUMN statements for MySQL', async () => {
    const result = await sqlDdlBuilderTool.run('age:INT:not null', {
      statementType: 'alter-add',
      tableName: 'users',
      dialect: 'mysql',
      ifNotExists: false,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe(
      'ALTER TABLE `users` ADD COLUMN `age` INT NOT NULL;',
    );
  });

  it('returns an error when type is missing in CREATE mode', async () => {
    const result = await sqlDdlBuilderTool.run('bad_line_without_type', {
      statementType: 'create',
      tableName: 'users',
      dialect: 'postgresql',
      ifNotExists: true,
    });

    expect(result.output).toBe('');
    expect(result.error).toMatch(/Invalid column definition on line 1/);
  });
});
