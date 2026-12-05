import { describe, expect, it } from 'vitest';
import sqlToPhpTool from './sql-to-php';

describe('sql-to-php', () => {
  it('converts SQL INSERT values into a PHP associative array', async () => {
    const sql =
      "INSERT INTO users (id, name, active, note) VALUES (1, 'O''Reilly', TRUE, NULL);";

    const result = await sqlToPhpTool.run(sql, {
      shortSyntax: true,
      variableName: '$users',
      includePhpTag: false,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe(
      '$users = [\n' +
        '  [\n' +
        "    'id' => 1,\n" +
        "    'name' => 'O\\'Reilly',\n" +
        "    'active' => true,\n" +
        "    'note' => null,\n" +
        '  ],\n' +
        '];',
    );
  });

  it('returns an error when no valid INSERT statement is found', async () => {
    const result = await sqlToPhpTool.run('DELETE FROM users WHERE id = 1;', {
      shortSyntax: true,
      variableName: '$rows',
      includePhpTag: false,
    });

    expect(result.output).toBe('');
    expect(result.error).toMatch(/No valid SQL INSERT/);
  });
});
