import type { CustomToolDefinition } from '../types';

const jsonDiffTool: CustomToolDefinition = {
  id: 'json-diff',
  name: 'Compare Two JSON Documents',
  category: 'JSON Tools',
  description: 'Compare two JSON documents structurally and highlight differences.',
  keywords: ['json compare / diff', 'json', 'diff', 'compare', 'delta'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/JsonDiffView'),
};

export default jsonDiffTool;
