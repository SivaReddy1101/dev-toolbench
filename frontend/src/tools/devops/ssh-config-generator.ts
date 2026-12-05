import type { TextToolDefinition, ToolOptionValues } from '../types';

const tool: TextToolDefinition = {
  id: 'ssh-config-generator',
  name: 'SSH Config Generator',
  category: 'Config File Generators',
  description: 'Generate ~/.ssh/config host blocks with identity file, port, agent forwarding, and bastion jump host.',
  keywords: ['SSH Config File Maker', 'ssh config generator', 'ssh', 'config', 'host', 'identityfile', 'proxyjump', 'bastion'],
  kind: 'text',
  generatorMode: true,
  allowSwap: false,
  options: [
    {
      id: 'alias',
      label: 'Host Alias',
      type: 'text',
      defaultValue: 'prod-web',
    },
    {
      id: 'hostName',
      label: 'HostName (IP or Domain)',
      type: 'text',
      defaultValue: '203.0.113.10',
    },
    {
      id: 'user',
      label: 'User',
      type: 'text',
      defaultValue: 'ubuntu',
    },
    {
      id: 'port',
      label: 'Port',
      type: 'number',
      defaultValue: 22,
      min: 1,
      max: 65535,
    },
    {
      id: 'identityFile',
      label: 'IdentityFile Path',
      type: 'text',
      defaultValue: '~/.ssh/id_ed25519',
    },
    {
      id: 'proxyJump',
      label: 'ProxyJump (optional bastion)',
      type: 'text',
      defaultValue: '',
      placeholder: 'bastion-host',
    },
    {
      id: 'forwardAgent',
      label: 'ForwardAgent',
      type: 'boolean',
      defaultValue: false,
    },
  ],
  outputLabel: 'Generated ~/.ssh/config Entry',
  run(_input: string, options: ToolOptionValues) {
    const alias = String(options.alias || '').trim();
    const hostName = String(options.hostName || '').trim();
    const user = String(options.user || '').trim();
    const port = Number(options.port ?? 22);
    const identityFile = String(options.identityFile || '').trim();
    const proxyJump = String(options.proxyJump || '').trim();
    const forwardAgent = Boolean(options.forwardAgent ?? false);

    if (!alias) {
      return { output: '', error: 'Host Alias is required.' };
    }
    if (!hostName) {
      return { output: '', error: 'HostName is required.' };
    }
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      return { output: '', error: 'Port must be an integer between 1 and 65535.' };
    }

    const lines = [`Host ${alias}`, `    HostName ${hostName}`];
    if (user) lines.push(`    User ${user}`);
    if (port !== 22) lines.push(`    Port ${port}`);
    if (identityFile) {
      lines.push(`    IdentityFile ${identityFile}`);
      lines.push('    IdentitiesOnly yes');
    }
    if (proxyJump) lines.push(`    ProxyJump ${proxyJump}`);
    if (forwardAgent) lines.push('    ForwardAgent yes');
    lines.push('    ServerAliveInterval 60');

    return { output: lines.join('\n') + '\n' };
  },
};

export default tool;
