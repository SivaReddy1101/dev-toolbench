import { describe, expect, it } from 'vitest';
import base64Tool from './base64';

describe('base64', () => {
  it('encodes UTF-8 text to Base64', async () => {
    const result = await base64Tool.run('Hello, 世界!', {
      direction: 'encode',
      urlSafe: false,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('SGVsbG8sIOS4lueVjCE=');
  });

  it('decodes Base64 back to UTF-8 text', async () => {
    const result = await base64Tool.run('SGVsbG8sIOS4lueVjCE=', {
      direction: 'decode',
      urlSafe: false,
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('Hello, 世界!');
  });

  it('returns an error for invalid Base64 input', async () => {
    const result = await base64Tool.run('!!!not-base64!!!', {
      direction: 'decode',
      urlSafe: false,
    });

    expect(result.output).toBe('');
    expect(result.error).toBe(
      'Input is not valid Base64 or does not decode to valid UTF-8 text.',
    );
  });
});
