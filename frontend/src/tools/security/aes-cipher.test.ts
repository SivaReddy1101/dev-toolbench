import { describe, expect, it } from 'vitest';
import aesCipherTool from './aes-cipher';

describe('aes-cipher', () => {
  it('encrypts and decrypts round-trip with AES-GCM', async () => {
    const plaintext = 'Sensitive secret message 🔐';
    const encrypted = await aesCipherTool.run(plaintext, {
      mode: 'encrypt',
      algorithm: 'AES-GCM',
      passphrase: 'correct-horse-battery-staple',
    });

    expect(encrypted.error).toBeUndefined();
    expect(encrypted.output.split(':')).toHaveLength(3);

    const decrypted = await aesCipherTool.run(encrypted.output, {
      mode: 'decrypt',
      algorithm: 'AES-GCM',
      passphrase: 'correct-horse-battery-staple',
    });

    expect(decrypted.error).toBeUndefined();
    expect(decrypted.output).toBe(plaintext);
  });

  it('encrypts and decrypts round-trip with AES-CBC', async () => {
    const plaintext = 'AES-CBC test payload';
    const encrypted = await aesCipherTool.run(plaintext, {
      mode: 'encrypt',
      algorithm: 'AES-CBC',
      passphrase: 'my-passphrase',
    });

    expect(encrypted.error).toBeUndefined();

    const decrypted = await aesCipherTool.run(encrypted.output, {
      mode: 'decrypt',
      algorithm: 'AES-CBC',
      passphrase: 'my-passphrase',
    });

    expect(decrypted.error).toBeUndefined();
    expect(decrypted.output).toBe(plaintext);
  });

  it('returns an error when passphrase is missing or wrong', async () => {
    const noPass = await aesCipherTool.run('hello', {
      mode: 'encrypt',
      algorithm: 'AES-GCM',
      passphrase: '',
    });
    expect(noPass.output).toBe('');
    expect(noPass.error).toMatch(/passphrase/i);

    const encrypted = await aesCipherTool.run('hello', {
      mode: 'encrypt',
      algorithm: 'AES-GCM',
      passphrase: 'right-password',
    });

    const wrongPass = await aesCipherTool.run(encrypted.output, {
      mode: 'decrypt',
      algorithm: 'AES-GCM',
      passphrase: 'wrong-password',
    });
    expect(wrongPass.output).toBe('');
    expect(wrongPass.error).toMatch(/Decryption failed/);
  });

  it('returns an error on malformed ciphertext', async () => {
    const res = await aesCipherTool.run('not:valid', {
      mode: 'decrypt',
      algorithm: 'AES-GCM',
      passphrase: 'secret',
    });
    expect(res.output).toBe('');
    expect(res.error).toMatch(/Invalid ciphertext format/);
  });
});
