import { describe, expect, it } from 'vitest';
import bomDetectorTool from './bom-detector';

describe('bom-detector', () => {
  it('detects UTF-8 BOM in hex bytes', async () => {
    const result = await bomDetectorTool.run('EF BB BF 48 69', { inputMode: 'auto' });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('BOM: UTF-8 (EF BB BF)');
    expect(result.output).toContain('Total bytes: 5');
  });

  it('detects U+FEFF BOM, non-ASCII chars, and line endings in text', async () => {
    const result = await bomDetectorTool.run('\uFEFFHello\r\n世界\n', {
      inputMode: 'text',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('BOM: Present (U+FEFF');
    expect(result.output).toContain('Non-ASCII chars: 3');
    expect(result.output).toContain('CRLF (1), LF (1)');
  });

  it('returns an error for invalid hex in hex mode', async () => {
    const result = await bomDetectorTool.run('EF BB G', { inputMode: 'hex' });

    expect(result.output).toBe('');
    expect(result.error).toBe(
      'Hex mode requires an even number of valid hexadecimal characters.',
    );
  });
});
