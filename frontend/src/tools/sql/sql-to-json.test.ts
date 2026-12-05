import { describe, expect, it } from 'vitest';
import sqlToJsonTool from './sql-to-json';

describe('sql-to-json', () => {
  it('parses multi-row SQL INSERT statements into JSON', async () => {
    const sql =
      'INSERT INTO "users" ("id", "name", "active", "notes") VALUES\n' +
      "  (1, 'O''Reilly', TRUE, NULL),\n" +
      "  (2, 'Bob, Jr.', FALSE, 'ok');";

    const result = await sqlToJsonTool.run(sql, {
      pretty: true,
      indent: '2',
    });

    expect(result.error).toBeUndefined();
    expect(JSON.parse(result.output)).toEqual([
      { id: 1, name: "O'Reilly", active: true, notes: null },
      { id: 2, name: 'Bob, Jr.', active: false, notes: 'ok' },
    ]);
  });

  it('returns an error when no INSERT statements exist or counts mismatch', async () => {
    const noInsert = await sqlToJsonTool.run('SELECT * FROM users;', {
      pretty: true,
      indent: '2',
    });
    expect(noInsert.output).toBe('');
    expect(noInsert.error).toMatch(/No valid SQL INSERT/);

    const mismatch = await sqlToJsonTool.run(
      'INSERT INTO users (id, name) VALUES (1);',
      { pretty: true, indent: '2' },
    );
    expect(mismatch.output).toBe('');
    expect(mismatch.error).toMatch(/does not match column count/);
  });
});
