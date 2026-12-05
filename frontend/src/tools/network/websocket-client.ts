import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'websocket-client',
  name: 'WebSocket Tester',
  category: 'Network & API',
  description: 'Connect to ws:// or wss:// endpoints, send messages, and inspect a timestamped message log.',
  keywords: ['websocket client', 'websocket', 'ws', 'wss', 'socket', 'realtime', 'network', 'client'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/WebSocketClientView'),
};

export default tool;
