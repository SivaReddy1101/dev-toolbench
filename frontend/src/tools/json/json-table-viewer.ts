import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'json-table-viewer',
  name: 'JSON Table Viewer',
  category: 'JSON Tools',
  description: 'Paste JSON or JSON Lines and see it as a sortable, filterable table. Nested objects become columns (address.city) or open as their own table with one click. Copy any view as CSV.',
  keywords: ['JSON Table Viewer (see JSON as a spreadsheet)', 'json to table', 'json viewer', 'json grid', 'table view', 'json spreadsheet', 'visualize json', 'jsonl', 'api response table'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/JsonTableView'),
};

export default tool;
