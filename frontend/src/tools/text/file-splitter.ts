import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'file-splitter',
  name: 'File Splitter & Joiner',
  category: 'Text Editing',
  description: 'Split a big file (CSV, log, SQL dump, any file) into parts by number of lines (keeping the CSV header in each), by size, or into N equal parts; download each or all as ZIP. Join parts back into the original file.',
  keywords: ['File Splitter & Joiner (by Lines, Size or Parts)', 'file splitter', 'split csv', 'split large file', 'split by lines', 'split by size', 'join files', 'merge parts', 'chunk file'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/FileSplitterView'),
};

export default tool;
