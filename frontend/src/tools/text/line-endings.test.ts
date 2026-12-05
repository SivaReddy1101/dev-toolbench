import { describe, expect, it } from 'vitest';
import lineEndingsTool from './line-endings';

describe('line-endings', () => {
  it('converts CRLF to LF and reports detected endings', async () => {
    const result = await lineEndingsTool.run('a\r\nb\nc', { target: 'lf' });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('a\nb\nc');
    expect(result.info).toContain('1 CRLF, 1 LF');
    expect(result.info).toContain('LF');
  });

  it('converts LF to CRLF', async () => {
    const result = await lineEndingsTool.run('a\nb\nc', { target: 'crlf' });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('a\r\nb\r\nc');
    expect(result.info).toContain('CRLF');
  });

  it('handles empty input', async () => {
    const result = await lineEndingsTool.run('', { target: 'lf' });

    expect(result.output).toBe('');
  });
});
