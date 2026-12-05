import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'troubleshooting-commands',
  name: 'Windows & Linux Troubleshooting Commands',
  category: 'Network & API',
  description:
    'Searchable cheat sheet of everyday network and system commands (ping, ipconfig, nslookup, netstat, ss, tracert, df, top, journalctl…) for Windows and Linux: what each does, how to use it and what to look for. Includes step-by-step fixes for common problems.',
  keywords: [
    'cheat sheet',
    'commands',
    'troubleshooting',
    'windows',
    'linux',
    'cmd',
    'powershell',
    'bash',
    'ping',
    'ipconfig',
    'ifconfig',
    'nslookup',
    'dig',
    'netstat',
    'ss',
    'tracert',
    'traceroute',
    'port in use',
    'no internet',
    'disk full',
    'firewall',
    'journalctl',
    'event viewer',
  ],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/TroubleshootingCommandsView'),
};

export default tool;
