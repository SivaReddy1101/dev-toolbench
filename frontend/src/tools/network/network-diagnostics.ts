import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'network-diagnostics',
  name: 'DNS, Port & SSL Checker',
  category: 'IP & Network',
  description: 'Run DNS lookups, TCP port checks, TLS certificate inspection, and HTTP security header audits.',
  keywords: ['DNS, Port, SSL & Header Checks', 'network diagnostics', 'dns', 'port', 'tcp', 'tls', 'ssl', 'certificate', 'security headers', 'diagnostics'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/NetworkDiagnosticsView'),
};

export default tool;
