import type { CustomToolDefinition } from '../types';

const fileHashTool: CustomToolDefinition = {
  id: 'file-hash',
  name: 'File Checksum Calculator',
  category: 'Hashes',
  description: 'Compute MD5, SHA-1, SHA-256, and SHA-512 checksums for any local file.',
  keywords: ['File Checksum (MD5, SHA-256…)', 'file hash calculator', 'file', 'hash', 'checksum', 'md5', 'sha256', 'sha512', 'verify'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/FileHashView'),
};

export default fileHashTool;
