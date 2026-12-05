import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'pdf-signature',
  name: 'PDF Signature Checker',
  category: 'Encryption & Keys',
  description: 'Open a signed PDF to see every signature: who signed, when and why, whether the document was changed after signing, whether the signature matches the certificate, and the certificate chain. Runs on this computer.',
  keywords: ['PDF Digital Signature Checker', 'pdf signature', 'verify signed pdf', 'digital signature', 'pkcs7', 'cms', 'pades', 'esign', 'dsc'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/PdfSignatureView'),
};

export default tool;
