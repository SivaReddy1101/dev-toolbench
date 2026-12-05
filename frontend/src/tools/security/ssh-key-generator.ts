import type { TextToolDefinition, ToolOptionValues } from '../types';

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function arrayBufferToPem(buffer: ArrayBuffer, label: string): string {
  const b64 = bytesToBase64(new Uint8Array(buffer));
  const lines = b64.match(/.{1,64}/g) ?? [];
  return `-----BEGIN ${label}-----\n${lines.join('\n')}\n-----END ${label}-----`;
}

function encodeSshString(data: Uint8Array | string): Uint8Array {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  const out = new Uint8Array(4 + bytes.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, bytes.length, false);
  out.set(bytes, 4);
  return out;
}

function concatBytes(...chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

const sshKeyGeneratorTool: TextToolDefinition = {
  id: 'ssh-key-generator',
  name: 'SSH Key Generator',
  category: 'Encryption & Keys',
  description:
    'Generate Ed25519 or ECDSA P-256 SSH public keys and PKCS#8 PEM private keys using WebCrypto.',
  keywords: ['ssh', 'ed25519', 'ecdsa', 'nistp256', 'public key', 'keygen', 'pkcs8'],
  kind: 'text',
  random: true,
  generatorMode: true,
  allowSwap: false,
  outputLabel: 'SSH Public Key & PKCS#8 Private Key',
  outputPlaceholder: 'Generated SSH public key and private key will appear here...',
  options: [
    {
      id: 'algorithm',
      label: 'Algorithm',
      type: 'select',
      defaultValue: 'Ed25519',
      choices: [
        { value: 'Ed25519', label: 'Ed25519 (ssh-ed25519)' },
        { value: 'ECDSA-P256', label: 'ECDSA P-256 (ecdsa-sha2-nistp256)' },
      ],
    },
    {
      id: 'comment',
      label: 'Key Comment (optional)',
      type: 'text',
      defaultValue: '',
      placeholder: 'e.g. dev@laptop',
    },
  ],
  async run(_input: string, options: ToolOptionValues) {
    const subtle = globalThis.crypto?.subtle;
    if (!subtle) {
      return {
        output: '',
        error: 'WebCrypto API (crypto.subtle) is not available in this environment.',
      };
    }

    const algorithm = options.algorithm === 'ECDSA-P256' ? 'ECDSA-P256' : 'Ed25519';
    const comment = String(options.comment ?? '').trim();
    const commentSuffix = comment ? ` ${comment}` : '';

    try {
      if (algorithm === 'Ed25519') {
        const keyPair = (await subtle.generateKey(
          { name: 'Ed25519' } as AlgorithmIdentifier,
          true,
          ['sign', 'verify'],
        )) as CryptoKeyPair;

        const rawPub = new Uint8Array(await subtle.exportKey('raw', keyPair.publicKey));
        const sshBlob = concatBytes(
          encodeSshString('ssh-ed25519'),
          encodeSshString(rawPub),
        );
        const sshPub = `ssh-ed25519 ${bytesToBase64(sshBlob)}${commentSuffix}`;
        const pkcs8 = await subtle.exportKey('pkcs8', keyPair.privateKey);
        const privatePem = arrayBufferToPem(pkcs8, 'PRIVATE KEY');

        return {
          output: `# Public Key (authorized_keys)\n${sshPub}\n\n# Private Key (PKCS#8 PEM)\n${privatePem}`,
          info: 'Generated Ed25519 SSH key pair',
        };
      }

      const keyPair = await subtle.generateKey(
        { name: 'ECDSA', namedCurve: 'P-256' },
        true,
        ['sign', 'verify'],
      );
      const rawPub = new Uint8Array(await subtle.exportKey('raw', keyPair.publicKey));
      const sshBlob = concatBytes(
        encodeSshString('ecdsa-sha2-nistp256'),
        encodeSshString('nistp256'),
        encodeSshString(rawPub),
      );
      const sshPub = `ecdsa-sha2-nistp256 ${bytesToBase64(sshBlob)}${commentSuffix}`;
      const pkcs8 = await subtle.exportKey('pkcs8', keyPair.privateKey);
      const privatePem = arrayBufferToPem(pkcs8, 'PRIVATE KEY');

      return {
        output: `# Public Key (authorized_keys)\n${sshPub}\n\n# Private Key (PKCS#8 PEM)\n${privatePem}`,
        info: 'Generated ECDSA P-256 SSH key pair',
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Unexpected WebCrypto error.';
      return {
        output: '',
        error: `Failed to generate ${algorithm} SSH key pair: ${detail}`,
      };
    }
  },
};

export default sshKeyGeneratorTool;
