import cronstrue from 'cronstrue';
import type { TextToolDefinition, ToolOptionValues } from '../types';

const DAY_CODES: Record<string, string> = { mon: '1', tue: '2', wed: '3', thu: '4', fri: '5', sat: '6', sun: '0' };

export function buildCron(o: ToolOptionValues): string {
  const minute = Math.min(59, Math.max(0, Number(o.minute) || 0));
  const hour = Math.min(23, Math.max(0, Number(o.hour) || 0));
  const n = Math.max(1, Number(o.every) || 1);
  const days = String(o.days ?? '').toLowerCase().split(/[\s,]+/).map((d) => DAY_CODES[d.slice(0, 3)]).filter(Boolean);
  const dom = Math.min(31, Math.max(1, Number(o.dayOfMonth) || 1));
  switch (o.frequency) {
    case 'minutes':
      return `*/${n} * * * *`;
    case 'hours':
      return `${minute} */${n} * * *`;
    case 'daily':
      return `${minute} ${hour} * * *`;
    case 'weekdays':
      return `${minute} ${hour} * * 1-5`;
    case 'weekly':
      return `${minute} ${hour} * * ${days.length ? days.join(',') : '1'}`;
    case 'monthly':
      return `${minute} ${hour} ${dom} * *`;
    case 'last-day':
      return `${minute} ${hour} L * *`;
    case 'yearly':
      return `${minute} ${hour} ${dom} ${Math.min(12, Math.max(1, Number(o.month) || 1))} *`;
    default:
      return '* * * * *';
  }
}

const tool: TextToolDefinition = {
  id: 'cron-builder',
  name: 'Make a Cron Schedule',
  category: 'DevOps',
  description: 'Pick "every N minutes", "weekdays at 9:00", "monthly on the 1st"… and get the cron expression, its meaning, and the crontab / Kubernetes / GitHub Actions lines.',
  keywords: ['cron expression builder', 'cron', 'builder', 'generator', 'schedule', 'crontab', 'every', 'weekly', 'monthly'],
  kind: 'text',
  generatorMode: true,
  outputLabel: 'Cron expression',
  options: [
    {
      id: 'frequency',
      label: 'Run',
      type: 'select',
      defaultValue: 'daily',
      choices: [
        { value: 'minutes', label: 'Every N minutes' },
        { value: 'hours', label: 'Every N hours' },
        { value: 'daily', label: 'Every day' },
        { value: 'weekdays', label: 'Monday–Friday' },
        { value: 'weekly', label: 'On chosen weekdays' },
        { value: 'monthly', label: 'Monthly on a day' },
        { value: 'last-day', label: 'Last day of month' },
        { value: 'yearly', label: 'Once a year' },
      ],
    },
    { id: 'every', label: 'N (every…)', type: 'number', defaultValue: 15, min: 1, max: 59 },
    { id: 'hour', label: 'Hour (0-23)', type: 'number', defaultValue: 9, min: 0, max: 23 },
    { id: 'minute', label: 'Minute', type: 'number', defaultValue: 0, min: 0, max: 59 },
    { id: 'days', label: 'Weekdays', type: 'text', defaultValue: 'Mon, Wed, Fri', placeholder: 'Mon, Thu' },
    { id: 'dayOfMonth', label: 'Day of month', type: 'number', defaultValue: 1, min: 1, max: 31 },
    { id: 'month', label: 'Month (1-12)', type: 'number', defaultValue: 1, min: 1, max: 12 },
    { id: 'command', label: 'Command', type: 'text', defaultValue: '/usr/local/bin/backup.sh', placeholder: 'command for crontab line' },
  ],
  run(_input: string, options: ToolOptionValues) {
    const expr = buildCron(options);
    let meaning = '';
    try {
      meaning = cronstrue.toString(expr, { use24HourTimeFormat: true });
    } catch {
      meaning = '';
    }
    const cmd = String(options.command || '/path/to/command');
    const output = [
      expr,
      '',
      `Meaning:          ${meaning}`,
      '',
      `crontab line:     ${expr} ${cmd}`,
      `Kubernetes:       schedule: "${expr}"`,
      `GitHub Actions:   on:\n                    schedule:\n                      - cron: '${expr}'   # always UTC`,
      `systemd timer:    see the systemd generator (OnCalendar uses a different syntax)`,
    ].join('\n');
    return { output, info: meaning };
  },
};

export default tool;
