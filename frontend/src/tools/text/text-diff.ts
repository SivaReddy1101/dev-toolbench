import type { CustomToolDefinition } from '../types';

const textDiffTool: CustomToolDefinition = {
  id: 'text-diff',
  name: 'Compare Two Texts',
  category: 'Text Utilities',
  description: 'Compare two texts line by line and highlight additions and removals.',
  keywords: ['text diff checker', 'diff', 'compare', 'text', 'patch', 'changes'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/TextDiffView'),
};

export default textDiffTool;
