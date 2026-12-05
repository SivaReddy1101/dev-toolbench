import type { CustomToolDefinition } from '../types';

const jsonDiffTool: CustomToolDefinition = {
  id: 'json-diff',
  name: 'JSON Compare (Diff)',
  category: 'JSON Tools',
  description: 'Compare two JSON documents structurally and highlight differences.',
  keywords: ['Compare Two JSON Documents', 'json compare / diff', 'json', 'diff', 'compare', 'delta'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/JsonDiffView'),
};

export default jsonDiffTool;
