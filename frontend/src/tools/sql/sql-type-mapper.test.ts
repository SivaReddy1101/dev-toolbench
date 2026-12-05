import { describe, expect, it } from 'vitest';
import sqlTypeMapperTool from './sql-type-mapper';

describe('sql-type-mapper', () => {
  it('maps PostgreSQL types to MySQL and SQL Server', async () => {
    const input = 'SERIAL\nVARCHAR(120)\nBOOLEAN\nJSONB\nUUID';

    const mysqlRes = await sqlTypeMapperTool.run(input, {
      sourceDialect: 'postgresql',
      targetDialect: 'mysql',
    });
    expect(mysqlRes.error).toBeUndefined();
    expect(mysqlRes.output).toBe(
      'INT AUTO_INCREMENT\nVARCHAR(120)\nTINYINT(1)\nJSON\nCHAR(36)',
    );

    const mssqlRes = await sqlTypeMapperTool.run(input, {
      sourceDialect: 'postgresql',
      targetDialect: 'mssql',
    });
    expect(mssqlRes.error).toBeUndefined();
    expect(mssqlRes.output).toBe(
      'INT IDENTITY(1,1)\nNVARCHAR(120)\nBIT\nNVARCHAR(MAX)\nUNIQUEIDENTIFIER',
    );
  });

  it('preserves unrecognized types with an unmapped comment and handles empty input', async () => {
    const unmapped = await sqlTypeMapperTool.run('CUSTOM_GEOMETRY', {
      sourceDialect: 'postgresql',
      targetDialect: 'sqlite',
    });
    expect(unmapped.error).toBeUndefined();
    expect(unmapped.output).toBe('CUSTOM_GEOMETRY /* unmapped */');

    const empty = await sqlTypeMapperTool.run('   ', {
      sourceDialect: 'postgresql',
      targetDialect: 'mysql',
    });
    expect(empty.output).toBe('');
  });
});
