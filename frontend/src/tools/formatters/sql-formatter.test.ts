import { describe, expect, it } from 'vitest';
import sqlFormatterTool from './sql-formatter';

describe('sql-formatter', () => {
  it('formats SQL with uppercase keywords', async () => {
    const result = await sqlFormatterTool.run(
      'select id, name from users where active = 1 order by name;',
      { language: 'postgresql', uppercase: true, mode: 'format' },
    );

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('SELECT');
    expect(result.output).toContain('FROM');
    expect(result.output).toContain('WHERE');
  });

  it('minifies SQL while preserving string literals', async () => {
    const result = await sqlFormatterTool.run(
      "SELECT id, 'hello   world' FROM users\nWHERE id = 1;",
      { language: 'sql', uppercase: true, mode: 'minify' },
    );

    expect(result.error).toBeUndefined();
    expect(result.output).toBe("SELECT id,'hello   world' FROM users WHERE id = 1;");
  });

  it('handles empty input', async () => {
    const result = await sqlFormatterTool.run('   ', {
      language: 'sql',
      uppercase: true,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('');
  });
});
