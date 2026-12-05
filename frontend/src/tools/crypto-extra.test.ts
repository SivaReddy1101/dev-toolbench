import { describe, expect, it } from 'vitest';
import des from './security/des-rabbit-cipher';
import sm from './security/sm-crypto';
import bip39 from './security/bip39';
import { getDefaultOptions } from './types';
import { generateRsaPem, publicFromPrivate, rsaDecrypt, rsaEncrypt, rsaSign, rsaVerify } from '../utils/rsa';
import { pgpDecrypt, pgpEncrypt, pgpGenerate, pgpInspect, pgpSign, pgpVerify } from '../utils/pgp';

const opts = (tool: typeof des, extra: Record<string, unknown>) => ({ ...getDefaultOptions(tool), ...extra }) as never;

describe('DES / 3DES / Rabbit / RC4', () => {
  for (const algo of ['DES', 'TripleDES', 'Rabbit', 'RC4', 'RC4Drop', 'AES']) {
    it(`round-trips ${algo} with a passphrase`, async () => {
      const enc = await des.run('Hello legacy', opts(des, { algo, key: 'secret' }));
      expect(enc.output.startsWith('U2FsdGVkX1')).toBe(true);
      const dec = await des.run(enc.output, opts(des, { algo, key: 'secret', direction: 'decrypt' }));
      expect(dec.output).toBe('Hello legacy');
      const wrong = await des.run(enc.output, opts(des, { algo, key: 'nope', direction: 'decrypt' }));
      expect(wrong.output).not.toBe('Hello legacy');
    });
  }
  it('matches the classic DES test vector (raw key, ECB, no padding)', async () => {
    // FIPS 81 / Stinson example: key 133457799BBCDFF1, plaintext 0123456789ABCDEF -> 85E813540F0AB405
    const CryptoJS = (await import('crypto-js')).default;
    const enc = CryptoJS.DES.encrypt(CryptoJS.enc.Hex.parse('0123456789abcdef'), CryptoJS.enc.Hex.parse('133457799bbcdff1'), {
      mode: CryptoJS.mode.ECB,
      padding: CryptoJS.pad.NoPadding,
    });
    expect(enc.ciphertext.toString().toUpperCase()).toBe('85E813540F0AB405');
  });
  it('round-trips with a raw hex key in CBC', async () => {
    const o = { algo: 'TripleDES', keyMode: 'hex', key: '0123456789abcdeffedcba98765432100123456789abcdef', iv: '0001020304050607', encoding: 'hex' };
    const enc = await des.run('abc', opts(des, o));
    expect(enc.output).toMatch(/^[0-9a-f]{16}$/);
    expect((await des.run(enc.output, opts(des, { ...o, direction: 'decrypt' }))).output).toBe('abc');
  });
});

describe('SM2 / SM3 / SM4', () => {
  it('SM3 matches the standard test vector', async () => {
    const r = await sm.run('abc', opts(sm, { action: 'sm3' }));
    expect(r.output).toBe('66c7f0f462eeedd9d1f2d46bdc10e4e24167c4875cf2f7a2297da02b8f4ba8e0');
  });
  it('SM4 matches the standard vector and round-trips CBC', async () => {
    const key = '0123456789abcdeffedcba9876543210';
    const mod = (await import('sm-crypto')) as { default?: { sm4: { encrypt: (a: number[], k: string, o: object) => string } }; sm4?: { encrypt: (a: number[], k: string, o: object) => string } };
    const sm4 = (mod.default ?? mod).sm4!;
    const bytes = key.match(/../g)!.map((h) => parseInt(h, 16));
    expect(sm4.encrypt(bytes, key, { padding: 'none' })).toBe('681edf34d206965e86b3e94f536e4246');
    const o = { action: 'sm4-encrypt', key, iv: 'fedcba98765432100123456789abcdef' };
    const enc = await sm.run('hello', opts(sm, o));
    expect((await sm.run(enc.output, opts(sm, { ...o, action: 'sm4-decrypt' }))).output).toBe('hello');
  });
  it('SM2 keys, encrypt/decrypt, sign/verify', async () => {
    const keys = (await sm.run('', opts(sm, { action: 'sm2-keys' }))).output.split('\n');
    const pub = keys[1];
    const priv = keys[4];
    const enc = await sm.run('secret', opts(sm, { action: 'sm2-encrypt', key: pub }));
    expect((await sm.run(enc.output, opts(sm, { action: 'sm2-decrypt', key: priv }))).output).toBe('secret');
    const sig = await sm.run('msg', opts(sm, { action: 'sm2-sign', key: priv }));
    expect((await sm.run('msg', opts(sm, { action: 'sm2-verify', key: pub, signature: sig.output }))).output).toContain('✓');
    expect((await sm.run('msg2', opts(sm, { action: 'sm2-verify', key: pub, signature: sig.output }))).output).toContain('✗');
  });
});

describe('BIP39', () => {
  it('checks the standard test phrase', async () => {
    const r = await bip39.run('abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about', opts(bip39, { action: 'check', passphrase: 'TREZOR' }));
    expect(r.output).toContain('✓ Valid');
    expect(r.output).toContain('00000000000000000000000000000000');
    // official BIP39 vector seed with passphrase "TREZOR"
    expect(r.output).toContain('c55257c360c07c72029aebc1b53c05ed0362ada38ead3e3e9efa3708e53495531f09a6987599d18264c1e1c92f2cf141630c7a3c4ab7c81b2f001698e7463b04');
  });
  it('rejects a bad checksum and generates valid phrases', async () => {
    const bad = await bip39.run('abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon', opts(bip39, { action: 'check' }));
    expect(bad.output).toContain('✗');
    const gen = await bip39.run('', opts(bip39, { action: 'generate', words: '24' }));
    const phrase = gen.output.split('\n')[0];
    expect(phrase.split(' ')).toHaveLength(24);
    expect((await bip39.run(phrase, opts(bip39, { action: 'check' }))).output).toContain('✓');
  });
});

describe('RSA', () => {
  it('generates, encrypts, decrypts, signs, verifies and derives the public key', async () => {
    const kp = await generateRsaPem(2048);
    for (const pad of ['oaep-sha256', 'oaep-sha1', 'pkcs1'] as const) {
      const enc = await rsaEncrypt(kp.publicPem, 'héllo', pad);
      expect(await rsaDecrypt(kp.privatePem, '', enc, pad)).toBe('héllo');
    }
    const sig = await rsaSign(kp.privatePem, '', 'doc');
    expect(await rsaVerify(kp.publicPem, 'doc', sig)).toBe(true);
    expect(await rsaVerify(kp.publicPem, 'doc!', sig)).toBe(false);
    const pub = await publicFromPrivate(kp.privatePem, '');
    expect(pub.pem.replace(/\r/g, '').trim()).toBe(kp.publicPem.trim());
    expect(pub.bits).toBe(2048);
    await expect(rsaEncrypt(kp.publicPem, 'x'.repeat(300), 'oaep-sha256')).rejects.toThrow(/Too long/);
  }, 30000);
});

describe('PGP', () => {
  it('makes keys, encrypts+signs, decrypts+verifies, clear-signs', async () => {
    const k = await pgpGenerate('Test', 'test@example.com', 'pw', 'ecc');
    const enc = await pgpEncrypt(k.publicKey, 'top secret', { key: k.privateKey, passphrase: 'pw' });
    expect(enc).toContain('BEGIN PGP MESSAGE');
    const dec = await pgpDecrypt(k.privateKey, 'pw', enc, k.publicKey);
    expect(dec.text).toBe('top secret');
    expect(dec.signed).toContain('✓');
    await expect(pgpDecrypt(k.privateKey, 'wrong', enc)).rejects.toThrow(/passphrase/);
    const signed = await pgpSign(k.privateKey, 'pw', 'I agree');
    expect((await pgpVerify(k.publicKey, signed)).ok).toBe(true);
    expect((await pgpVerify(k.publicKey, signed.replace('I agree', 'I disagree'))).ok).toBe(false);
    expect(await pgpInspect(k.publicKey)).toContain('test@example.com');
  }, 30000);
});
