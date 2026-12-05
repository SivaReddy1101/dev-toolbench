import { describe, expect, it } from 'vitest';
import asciiTableTool from './ascii-table';

describe('ascii-table', () => {
  it('displays printable ASCII characters (32-126) by default', async () => {
    const result = await asciiTableTool.run('', {
      filter: '',
      includeControl: false,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('0x41');
    expect(result.output).toContain('Uppercase A');
    expect(result.output).not.toContain('NUL (Null)');
    expect(result.info).toBe('95 characters');
  });

  it('filters ASCII rows by query', async () => {
    const result = await asciiTableTool.run('', {
      filter: 'Backslash',
      includeControl: false,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('92');
    expect(result.output).toContain('0x5C');
    expect(result.info).toBe('1 character');
  });

  it('handles filter with no matches gracefully', async () => {
    const result = await asciiTableTool.run('', {
      filter: 'nonexistent-xyz-token',
      includeControl: false,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('No ASCII characters matched your filter.');
  });
});
