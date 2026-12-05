import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'pgp-tool',
  name: 'PGP Encryption & Signing',
  category: 'Encryption & Keys',
  description: 'OpenPGP in the browser: make a key pair (Curve25519 or RSA 4096), encrypt for recipients, decrypt, clear-sign, verify signatures and inspect a key’s fingerprint. Compatible with GnuPG.',
  keywords: ['PGP / GPG Encrypt, Decrypt, Sign & Make Keys', 'pgp', 'gpg', 'gnupg', 'openpgp', 'pgp encrypt', 'pgp decrypt', 'pgp key generator', 'clearsign', 'verify signature', 'fingerprint'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/PgpToolView'),
};

export default tool;
