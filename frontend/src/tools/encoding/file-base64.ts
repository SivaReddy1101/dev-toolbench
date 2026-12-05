import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'file-base64',
  name: 'File to Base64 Converter',
  category: 'Encoding & Decoding',
  description: 'Turn any file (PDF, ZIP, font, audio…) into Base64 or a data: URL, or paste Base64 to get the file back with its type detected and a preview.',
  keywords: ['File ⇄ Base64 / Data URL (any file)', 'base64 file', 'file to base64', 'base64 to file', 'data url', 'base64 pdf', 'base64 decode file'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/FileBase64View'),
};

export default tool;
