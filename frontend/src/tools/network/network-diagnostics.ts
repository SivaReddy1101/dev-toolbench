import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'network-diagnostics',
  name: 'DNS, Port, SSL & Header Checks',
  category: 'Network & API',
  description: 'Run DNS lookups, TCP port checks, TLS certificate inspection, and HTTP security header audits.',
  keywords: ['network diagnostics', 'dns', 'port', 'tcp', 'tls', 'ssl', 'certificate', 'security headers', 'diagnostics'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/NetworkDiagnosticsView'),
};

export default tool;
