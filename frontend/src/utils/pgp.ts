/** OpenPGP (openpgp.js) wrappers: generate, encrypt, decrypt, sign and verify with armored keys. */
type OpenPgp = typeof import('openpgp');
let pgpP: Promise<OpenPgp> | null = null;
const load = () => (pgpP ??= import('openpgp'));

async function unlock(armoredPrivate: string, passphrase: string) {
  const pgp = await load();
  const key = await pgp.readPrivateKey({ armoredKey: armoredPrivate.trim() });
  if (key.isDecrypted()) return key;
  if (!passphrase) throw new Error('This private key is protected: enter its passphrase.');
  try {
    return await pgp.decryptKey({ privateKey: key, passphrase });
  } catch {
    throw new Error('Wrong passphrase for this private key.');
  }
}

export async function pgpGenerate(name: string, email: string, passphrase: string, kind: 'ecc' | 'rsa4096') {
  const pgp = await load();
  const r = await pgp.generateKey({
    type: kind === 'ecc' ? 'ecc' : 'rsa',
    ...(kind === 'ecc' ? { curve: 'curve25519Legacy' as const } : { rsaBits: 4096 }),
    userIDs: [{ name: name || undefined, email: email || undefined }],
    passphrase: passphrase || undefined,
    format: 'armored',
  });
  return r;
}

export async function pgpEncrypt(armoredPublic: string, text: string, signWith?: { key: string; passphrase: string }) {
  const pgp = await load();
  const keys = await Promise.all(
    armoredPublic
      .split(/(?=-----BEGIN PGP PUBLIC KEY BLOCK-----)/)
      .filter((k) => k.trim())
      .map((k) => pgp.readKey({ armoredKey: k.trim() })),
  );
  const message = await pgp.createMessage({ text });
  const signingKeys = signWith?.key.trim() ? await unlock(signWith.key, signWith.passphrase) : undefined;
  return (await pgp.encrypt({ message, encryptionKeys: keys, signingKeys })) as string;
}

export async function pgpDecrypt(armoredPrivate: string, passphrase: string, armoredMessage: string, verifyWith?: string) {
  const pgp = await load();
  const key = await unlock(armoredPrivate, passphrase);
  const message = await pgp.readMessage({ armoredMessage: armoredMessage.trim() });
  const verificationKeys = verifyWith?.trim() ? await pgp.readKey({ armoredKey: verifyWith.trim() }) : undefined;
  const { data, signatures } = await pgp.decrypt({ message, decryptionKeys: key, verificationKeys });
  let signed = '';
  if (verificationKeys && signatures.length) {
    try {
      await signatures[0].verified;
      signed = '✓ Signature valid';
    } catch {
      signed = '✗ Signature NOT valid';
    }
  }
  return { text: String(data), signed };
}

export async function pgpSign(armoredPrivate: string, passphrase: string, text: string) {
  const pgp = await load();
  const key = await unlock(armoredPrivate, passphrase);
  const message = await pgp.createCleartextMessage({ text });
  return (await pgp.sign({ message, signingKeys: key })) as string;
}

export async function pgpVerify(armoredPublic: string, signedText: string) {
  const pgp = await load();
  const key = await pgp.readKey({ armoredKey: armoredPublic.trim() });
  const message = await pgp.readCleartextMessage({ cleartextMessage: signedText.trim() });
  const result = await pgp.verify({ message, verificationKeys: key });
  try {
    await result.signatures[0].verified;
    return { ok: true, text: String(result.data) };
  } catch (e) {
    return { ok: false, text: String(result.data), reason: e instanceof Error ? e.message : '' };
  }
}

export async function pgpInspect(armored: string) {
  const pgp = await load();
  const key = await pgp.readKey({ armoredKey: armored.trim() });
  const users = key.getUserIDs();
  const created = key.getCreationTime();
  const expires = await key.getExpirationTime();
  const algo = key.getAlgorithmInfo();
  return [
    `Fingerprint  ${key.getFingerprint().toUpperCase().replace(/(.{4})/g, '$1 ').trim()}`,
    `Key ID       ${key.getKeyID().toHex().toUpperCase()}`,
    `Type         ${key.isPrivate() ? 'Private' : 'Public'} · ${algo.algorithm}${algo.bits ? ` ${algo.bits}-bit` : ''}${algo.curve ? ` (${algo.curve})` : ''}`,
    `Created      ${created.toISOString().slice(0, 10)}`,
    `Expires      ${expires === Infinity ? 'never' : expires instanceof Date ? expires.toISOString().slice(0, 10) : 'unknown'}`,
    `User IDs     ${users.join('\n             ') || '(none)'}`,
  ].join('\n');
}
