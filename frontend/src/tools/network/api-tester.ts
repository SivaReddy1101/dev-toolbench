import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'api-tester',
  name: 'API Tester',
  category: 'HTTP & APIs',
  description: 'Send HTTP requests, import a cURL command, and see the status, timing, headers and body (JSON as a table too). Works in the browser for APIs that allow it; the desktop app can reach any server.',
  keywords: ['API Request Tester (like Postman)', 'api', 'http', 'rest', 'postman', 'curl', 'request', 'response', 'headers'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/ApiTesterView'),
};

export default tool;
