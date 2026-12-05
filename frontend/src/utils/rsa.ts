/**
 * RSA helpers on node-forge (works with PKCS#1 "BEGIN RSA PRIVATE KEY", PKCS#8 "BEGIN PRIVATE KEY",
 * encrypted PKCS#8 and "BEGIN PUBLIC KEY" / "BEGIN RSA PUBLIC KEY").
 */
import type * as Forge from 'node-forge';

let forgeP: Promise<typeof Forge> | null = null;
export function loadForge(): Promise<typeof Forge> {
  forgeP ??= import('node-forge').then((m) => ((m as { default?: typeof Forge }).default ?? m) as typeof Forge);
  return forgeP;
}

export type RsaPadding = 'oaep-sha256' | 'oaep-sha1' | 'pkcs1';

export async function readPrivateKey(pem: string, passphrase = ''): Promise<Forge.pki.rsa.PrivateKey> {
  const forge = await loadForge();
  const text = pem.trim();
  if (/ENCRYPTED PRIVATE KEY/.test(text)) {
    const key = forge.pki.decryptRsaPrivateKey(text, passphrase);
    if (!key) throw new Error('Wrong passphrase for this encrypted private key.');
    return key;
  }
  if (/PRIVATE KEY/.test(text)) return forge.pki.privateKeyFromPem(text);
  throw new Error('Paste a private key in PEM format (-----BEGIN … PRIVATE KEY-----).');
}

export async function readPublicKey(pem: string): Promise<Forge.pki.rsa.PublicKey> {
  const forge = await loadForge();
  const text = pem.trim();
  if (/BEGIN CERTIFICATE/.test(text)) return forge.pki.certificateFromPem(text).publicKey as Forge.pki.rsa.PublicKey;
  if (/BEGIN RSA PUBLIC KEY/.test(text)) return forge.pki.publicKeyFromAsn1(forge.asn1.fromDer(forge.util.decode64(text.replace(/-----[^-]+-----|\s/g, ''))));
  if (/BEGIN PUBLIC KEY/.test(text)) return forge.pki.publicKeyFromPem(text);
  if (/PRIVATE KEY/.test(text)) throw new Error('This is a private key. Use “Private → public key” to get the public key first.');
  throw new Error('Paste a public key in PEM format (-----BEGIN PUBLIC KEY-----) or a certificate.');
}

function scheme(forge: typeof Forge, padding: RsaPadding) {
  if (padding === 'pkcs1') return { scheme: 'RSAES-PKCS1-V1_5' as const, opts: undefined };
  const md = padding === 'oaep-sha256' ? forge.md.sha256.create() : forge.md.sha1.create();
  return { scheme: 'RSA-OAEP' as const, opts: { md, mgf1: { md: padding === 'oaep-sha256' ? forge.md.sha256.create() : forge.md.sha1.create() } } };
}

export async function rsaEncrypt(publicPem: string, text: string, padding: RsaPadding): Promise<string> {
  const forge = await loadForge();
  const key = await readPublicKey(publicPem);
  const bytes = forge.util.encodeUtf8(text);
  const max = Math.ceil(key.n.bitLength() / 8) - (padding === 'pkcs1' ? 11 : padding === 'oaep-sha256' ? 66 : 42);
  if (bytes.length > max) throw new Error(`Too long for RSA: at most ${max} bytes with this key and padding (this is ${bytes.length}). RSA is for short secrets; encrypt big data with AES and the AES key with RSA.`);
  const { scheme: s, opts } = scheme(forge, padding);
  return forge.util.encode64(key.encrypt(bytes, s, opts));
}

export async function rsaDecrypt(privatePem: string, passphrase: string, b64: string, padding: RsaPadding): Promise<string> {
  const forge = await loadForge();
  const key = await readPrivateKey(privatePem, passphrase);
  const { scheme: s, opts } = scheme(forge, padding);
  let raw: string;
  try {
    raw = forge.util.decode64(b64.replace(/\s+/g, ''));
  } catch {
    throw new Error('The encrypted text must be Base64.');
  }
  try {
    return forge.util.decodeUtf8(key.decrypt(raw, s, opts));
  } catch {
    throw new Error('Could not decrypt: wrong private key or padding, or the text was changed.');
  }
}

export async function publicFromPrivate(privatePem: string, passphrase: string): Promise<{ pem: string; pkcs1: string; bits: number; fingerprint: string }> {
  const forge = await loadForge();
  const key = await readPrivateKey(privatePem, passphrase);
  const pub = forge.pki.setRsaPublicKey(key.n, key.e);
  const fingerprint = forge.pki.getPublicKeyFingerprint(pub, { md: forge.md.sha256.create(), encoding: 'hex', delimiter: ':' }) as string;
  return { pem: forge.pki.publicKeyToPem(pub), pkcs1: forge.pki.publicKeyToRSAPublicKeyPem(pub), bits: key.n.bitLength(), fingerprint };
}

export async function rsaSign(privatePem: string, passphrase: string, text: string): Promise<string> {
  const forge = await loadForge();
  const key = await readPrivateKey(privatePem, passphrase);
  const md = forge.md.sha256.create();
  md.update(text, 'utf8');
  return forge.util.encode64(key.sign(md));
}

export async function rsaVerify(publicPem: string, text: string, sigB64: string): Promise<boolean> {
  const forge = await loadForge();
  const key = await readPublicKey(publicPem);
  const md = forge.md.sha256.create();
  md.update(text, 'utf8');
  try {
    return key.verify(md.digest().bytes(), forge.util.decode64(sigB64.replace(/\s+/g, '')));
  } catch {
    return false;
  }
}

/** Generate with WebCrypto (fast) and export as PEM. */
export async function generateRsaPem(bits: 2048 | 3072 | 4096): Promise<{ privatePem: string; publicPem: string }> {
  const kp = await crypto.subtle.generateKey(
    { name: 'RSA-OAEP', modulusLength: bits, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['encrypt', 'decrypt'],
  );
  const pem = (der: ArrayBuffer, label: string) => {
    const b64 = btoa(String.fromCharCode(...new Uint8Array(der)));
    return `-----BEGIN ${label}-----\n${b64.match(/.{1,64}/g)!.join('\n')}\n-----END ${label}-----\n`;
  };
  return {
    privatePem: pem(await crypto.subtle.exportKey('pkcs8', kp.privateKey), 'PRIVATE KEY'),
    publicPem: pem(await crypto.subtle.exportKey('spki', kp.publicKey), 'PUBLIC KEY'),
  };
}
