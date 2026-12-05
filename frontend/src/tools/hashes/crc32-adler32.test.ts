import { describe, expect, it } from 'vitest';
import crc32Adler32Tool from './crc32-adler32';

describe('crc32-adler32', () => {
  it('computes standard CRC32 and Adler-32 for "123456789"', async () => {
    const crc = await crc32Adler32Tool.run('123456789', {
      algorithm: 'crc32',
      uppercase: false,
    });
    expect(crc.error).toBeUndefined();
    expect(crc.output).toBe('cbf43926');

    const adler = await crc32Adler32Tool.run('Wikipedia', {
      algorithm: 'adler32',
      uppercase: false,
    });
    expect(adler.error).toBeUndefined();
    expect(adler.output).toBe('11e60398');
  });

  it('handles empty input and uppercase formatting', async () => {
    const res = await crc32Adler32Tool.run('', {
      algorithm: 'both',
      uppercase: true,
    });

    expect(res.error).toBeUndefined();
    expect(res.output).toContain('CRC32:    00000000 (0)');
    expect(res.output).toContain('Adler-32: 00000001 (1)');
  });
});
