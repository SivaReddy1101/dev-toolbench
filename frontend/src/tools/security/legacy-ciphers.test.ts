import { describe, expect, it } from 'vitest';
import legacyCiphersTool from './legacy-ciphers';

describe('legacy-ciphers', () => {
  it('encrypts and decrypts with Vigenère', async () => {
    const enc = await legacyCiphersTool.run('Attack at Dawn!', {
      cipher: 'vigenere',
      mode: 'encrypt',
      key: 'LEMON',
      encoding: 'hex',
    });
    expect(enc.error).toBeUndefined();
    expect(enc.output).toBe('Lxfopv ef Rnhr!');
    expect(enc.info).toMatch(/INSECURE|insecure/i);

    const dec = await legacyCiphersTool.run(enc.output, {
      cipher: 'vigenere',
      mode: 'decrypt',
      key: 'LEMON',
      encoding: 'hex',
    });
    expect(dec.error).toBeUndefined();
    expect(dec.output).toBe('Attack at Dawn!');
  });

  it('encrypts and decrypts with RC4 and XOR', async () => {
    const rc4Enc = await legacyCiphersTool.run('Plaintext', {
      cipher: 'rc4',
      mode: 'encrypt',
      key: 'Key',
      encoding: 'hex',
    });
    expect(rc4Enc.error).toBeUndefined();
    expect(rc4Enc.output).toBe('bbf316e8d940af0ad3');

    const rc4Dec = await legacyCiphersTool.run(rc4Enc.output, {
      cipher: 'rc4',
      mode: 'decrypt',
      key: 'Key',
      encoding: 'hex',
    });
    expect(rc4Dec.error).toBeUndefined();
    expect(rc4Dec.output).toBe('Plaintext');

    const xorEnc = await legacyCiphersTool.run('Hello', {
      cipher: 'xor',
      mode: 'encrypt',
      key: 'secret',
      encoding: 'base64',
    });
    expect(xorEnc.error).toBeUndefined();

    const xorDec = await legacyCiphersTool.run(xorEnc.output, {
      cipher: 'xor',
      mode: 'decrypt',
      key: 'secret',
      encoding: 'base64',
    });
    expect(xorDec.error).toBeUndefined();
    expect(xorDec.output).toBe('Hello');
  });

  it('returns an error when key is missing or Vigenère key has no letters', async () => {
    const noKey = await legacyCiphersTool.run('hello', {
      cipher: 'rc4',
      mode: 'encrypt',
      key: '',
      encoding: 'hex',
    });
    expect(noKey.output).toBe('');
    expect(noKey.error).toMatch(/enter a key/i);

    const badVigKey = await legacyCiphersTool.run('hello', {
      cipher: 'vigenere',
      mode: 'encrypt',
      key: '1234',
      encoding: 'hex',
    });
    expect(badVigKey.output).toBe('');
    expect(badVigKey.error).toMatch(/at least one ASCII letter/);
  });
});
