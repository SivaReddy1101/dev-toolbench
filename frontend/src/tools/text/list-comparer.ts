import type { CustomToolDefinition } from '../types';

const listComparerTool: CustomToolDefinition = {
  id: 'list-comparer',
  name: 'Compare Two Lists',
  category: 'Text Utilities',
  description: 'Find items only in A, only in B, or in both lists.',
  keywords: ['list comparer', 'list', 'compare', 'set', 'intersection', 'difference', 'unique'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/ListComparerView'),
};

export default listComparerTool;
