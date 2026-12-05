import { describe, expect, it } from 'vitest';
import jsonEscapeTool from './json-escape';

describe('json-escape', () => {
  it('escapes quotes, backslashes, and newlines for JSON', async () => {
    const result = await jsonEscapeTool.run('Line 1\n"quoted" \\ path', {
      mode: 'escape',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('Line 1\\n\\"quoted\\" \\\\ path');
  });

  it('unescapes JSON-escaped strings', async () => {
    const result = await jsonEscapeTool.run('Line 1\\n\\"quoted\\" \\\\ path', {
      mode: 'unescape',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('Line 1\n"quoted" \\ path');
  });

  it('returns an error on invalid JSON escape sequence', async () => {
    const result = await jsonEscapeTool.run('bad \\x escape', {
      mode: 'unescape',
    });

    expect(result.output).toBe('');
    expect(result.error).toMatch(/^Could not unescape JSON string:/);
  });
});
