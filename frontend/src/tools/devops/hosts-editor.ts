import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'hosts-editor',
  name: 'Hosts File Editor',
  category: 'Shell, Git & Scheduling',
  description: 'View and edit the hosts file as a table: add, turn off or remove entries, check IPs and host names, then save (with a backup; Windows asks for permission) or download it.',
  keywords: ['hosts file', 'etc hosts', 'drivers etc hosts', 'local domain', 'block site', 'dns override', '127.0.0.1'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/HostsEditorView'),
};

export default tool;
