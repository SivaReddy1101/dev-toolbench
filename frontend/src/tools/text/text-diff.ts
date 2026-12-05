import type { CustomToolDefinition } from '../types';

const textDiffTool: CustomToolDefinition = {
  id: 'text-diff',
  name: 'Text Compare (Diff)',
  category: 'Text Analysis & Compare',
  description: 'Compare two texts line by line and highlight additions and removals.',
  keywords: ['Compare Two Texts', 'text diff checker', 'diff', 'compare', 'text', 'patch', 'changes'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/TextDiffView'),
};

export default textDiffTool;
