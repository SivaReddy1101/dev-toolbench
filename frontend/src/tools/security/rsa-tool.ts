import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'rsa-tool',
  name: 'RSA Encryption & Signing',
  category: 'Encryption & Keys',
  description: 'Encrypt with an RSA public key (OAEP or PKCS#1 v1.5), decrypt with the private key, sign and verify (SHA-256), get the public key from a private key, or make a new key pair. PKCS#1, PKCS#8, encrypted keys and certificates are accepted.',
  keywords: ['RSA Encrypt / Decrypt / Sign & Private → Public Key', 'rsa encrypt', 'rsa decrypt', 'rsa oaep', 'pkcs1', 'public key from private key', 'rsa sign', 'rsa verify', 'pem', 'openssl rsautl'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/RsaToolView'),
};

export default tool;
