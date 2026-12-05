import { describe, expect, it } from 'vitest';
import rot13Tool from './rot13';

describe('rot13', () => {
  it('applies ROT13 by default', async () => {
    const result = await rot13Tool.run('Hello, World! 123', { shift: 13 });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('Uryyb, Jbeyq! 123');
  });

  it('supports custom positive and negative Caesar shifts', async () => {
    const encoded = await rot13Tool.run('abcXYZ', { shift: 3 });
    expect(encoded.output).toBe('defABC');

    const decoded = await rot13Tool.run('defABC', { shift: -3 });
    expect(decoded.output).toBe('abcXYZ');
  });

  it('returns an error for non-integer shift', async () => {
    const result = await rot13Tool.run('Hello', { shift: 1.5 });

    expect(result.output).toBe('');
    expect(result.error).toBe('Shift must be a whole number.');
  });
});
