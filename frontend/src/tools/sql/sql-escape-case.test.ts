import { describe, expect, it } from 'vitest';
import sqlEscapeCaseTool from './sql-escape-case';

describe('sql-escape-case', () => {
  it('escapes and unescapes SQL string literals', async () => {
    const escaped = await sqlEscapeCaseTool.run("O'Reilly", {
      mode: 'escape',
      wrapQuotes: true,
      perLine: true,
    });
    expect(escaped.error).toBeUndefined();
    expect(escaped.output).toBe("'O''Reilly'");

    const unescaped = await sqlEscapeCaseTool.run("'O''Reilly'", {
      mode: 'unescape',
      wrapQuotes: true,
      perLine: true,
    });
    expect(unescaped.error).toBeUndefined();
    expect(unescaped.output).toBe("O'Reilly");
  });

  it('converts identifiers between camelCase and snake_case', async () => {
    const snake = await sqlEscapeCaseTool.run('firstName\nuserID', {
      mode: 'to-snake',
      wrapQuotes: true,
      perLine: true,
    });
    expect(snake.output).toBe('first_name\nuser_id');

    const camel = await sqlEscapeCaseTool.run('first_name\ncreated_at', {
      mode: 'to-camel',
      wrapQuotes: true,
      perLine: true,
    });
    expect(camel.output).toBe('firstName\ncreatedAt');
  });

  it('handles empty input cleanly', async () => {
    const result = await sqlEscapeCaseTool.run('', {
      mode: 'escape',
      wrapQuotes: true,
      perLine: true,
    });
    expect(result.error).toBeUndefined();
    expect(result.output).toBe('');
  });
});
