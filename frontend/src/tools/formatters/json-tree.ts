import type { CustomToolDefinition } from '../types';

const jsonTreeTool: CustomToolDefinition = {
  id: 'json-tree-viewer',
  name: 'JSON Tree Viewer',
  category: 'JSON Tools',
  description: 'Inspect JSON interactively as a collapsible tree.',
  keywords: ['json', 'tree', 'viewer', 'inspect', 'collapse', 'expand'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/JsonTreeView'),
};

export default jsonTreeTool;
