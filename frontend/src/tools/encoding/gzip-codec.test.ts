import { describe, expect, it } from 'vitest';
import gzipCodecTool from './gzip-codec';

describe('gzip-codec', () => {
  it('compresses and decompresses UTF-8 text round-trip', async () => {
    const sample = 'Hello GZip! '.repeat(10) + '🚀';
    const compressed = await gzipCodecTool.run(sample, { direction: 'compress' });

    expect(compressed.error).toBeUndefined();
    expect(compressed.output.length).toBeGreaterThan(0);

    const decompressed = await gzipCodecTool.run(compressed.output, {
      direction: 'decompress',
    });

    expect(decompressed.error).toBeUndefined();
    expect(decompressed.output).toBe(sample);
  });

  it('returns an error for invalid Base64 GZip input', async () => {
    const result = await gzipCodecTool.run('not-valid-gzip-data', {
      direction: 'decompress',
    });

    expect(result.output).toBe('');
    expect(result.error).toBe('Input is not valid Base64-encoded GZip data.');
  });
});
