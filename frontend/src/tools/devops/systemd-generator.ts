import type { TextToolDefinition, ToolOptionValues } from '../types';

const tool: TextToolDefinition = {
  id: 'systemd-generator',
  name: 'systemd Service File Generator',
  category: 'Config File Generators',
  description: 'Generate Linux systemd .service unit files for background daemons and web services.',
  keywords: ['Linux Service File Maker (systemd)', 'systemd service generator', 'systemd', 'service', 'unit', 'linux', 'daemon', 'systemctl'],
  kind: 'text',
  generatorMode: true,
  allowSwap: false,
  options: [
    {
      id: 'serviceName',
      label: 'Description / Service Label',
      type: 'text',
      defaultValue: 'My Web Application',
    },
    {
      id: 'user',
      label: 'Run As User',
      type: 'text',
      defaultValue: 'www-data',
    },
    {
      id: 'workingDir',
      label: 'Working Directory',
      type: 'text',
      defaultValue: '/opt/my-app',
    },
    {
      id: 'execStart',
      label: 'ExecStart Command',
      type: 'text',
      defaultValue: '/usr/bin/node /opt/my-app/dist/index.js',
    },
    {
      id: 'restart',
      label: 'Restart Policy',
      type: 'select',
      defaultValue: 'on-failure',
      choices: [
        { value: 'always', label: 'always' },
        { value: 'on-failure', label: 'on-failure' },
        { value: 'no', label: 'no' },
      ],
    },
    {
      id: 'restartSec',
      label: 'RestartSec (seconds)',
      type: 'number',
      defaultValue: 5,
      min: 0,
      max: 3600,
    },
    {
      id: 'envFile',
      label: 'EnvironmentFile (optional)',
      type: 'text',
      defaultValue: '/opt/my-app/.env',
    },
  ],
  outputLabel: 'Generated .service Unit',
  run(_input: string, options: ToolOptionValues) {
    const description = String(options.serviceName || '').trim();
    const user = String(options.user || '').trim();
    const workingDir = String(options.workingDir || '').trim();
    const execStart = String(options.execStart || '').trim();
    const restart = String(options.restart || 'on-failure');
    const restartSec = Number(options.restartSec ?? 5);
    const envFile = String(options.envFile || '').trim();

    if (!execStart) {
      return { output: '', error: 'ExecStart command is required.' };
    }
    if (!Number.isFinite(restartSec) || restartSec < 0) {
      return { output: '', error: 'RestartSec must be a non-negative number.' };
    }

    const lines = [
      '[Unit]',
      `Description=${description || 'Custom Application Service'}`,
      'After=network.target',
      '',
      '[Service]',
      'Type=simple',
    ];

    if (user) lines.push(`User=${user}`);
    if (workingDir) lines.push(`WorkingDirectory=${workingDir}`);
    if (envFile) lines.push(`EnvironmentFile=${envFile}`);

    lines.push(
      `ExecStart=${execStart}`,
      `Restart=${restart}`,
      `RestartSec=${Math.trunc(restartSec)}`,
      'StandardOutput=journal',
      'StandardError=journal',
      '',
      '[Install]',
      'WantedBy=multi-user.target',
    );

    return { output: lines.join('\n') + '\n' };
  },
};

export default tool;
