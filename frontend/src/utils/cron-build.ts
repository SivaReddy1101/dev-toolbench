/** Build a cron expression from simple choices (every N minutes, weekdays at 9:00, …). */
import type { ToolOptionValues } from '../tools/types';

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
