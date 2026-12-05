import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'api-tester',
  name: 'API Request Tester (like Postman)',
  category: 'Network & API',
  description: 'Send HTTP requests via the local backend, import cURL, and inspect status, timing, headers, and body.',
  keywords: ['api', 'http', 'rest', 'postman', 'curl', 'request', 'response', 'headers'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/ApiTesterView'),
};

export default tool;
