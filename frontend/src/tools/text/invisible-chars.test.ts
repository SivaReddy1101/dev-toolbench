import { describe, expect, it } from 'vitest';
import invisibleCharsTool from './invisible-chars';

describe('invisible-chars', () => {
  it('reveals spaces, tabs, CRLF, and zero-width characters', async () => {
    const input = 'a b\tc\u200B\r\nd';
    const result = await invisibleCharsTool.run(input, {});

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('a·b→c[U+200B]␍↵\nd');
    expect(result.info).toContain('Total invisible: 5');
  });

  it('handles empty input', async () => {
    const result = await invisibleCharsTool.run('', {});

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('');
  });
});
