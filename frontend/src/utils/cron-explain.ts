import { CronExpressionParser } from 'cron-parser';
import cronstrue from 'cronstrue';
import type { TextToolDefinition, ToolOptionValues } from '../tools/types';

interface FieldInfo {
  name: string;
  range: string;
  unit: string;
}

const SECOND: FieldInfo = { name: 'Second', range: '0-59', unit: 'second' };
const MINUTE: FieldInfo = { name: 'Minute', range: '0-59', unit: 'minute' };
const HOUR: FieldInfo = { name: 'Hour', range: '0-23', unit: 'hour' };
const DOM: FieldInfo = { name: 'Day of month', range: '1-31', unit: 'day' };
const MONTH: FieldInfo = { name: 'Month', range: '1-12 or JAN-DEC', unit: 'month' };
const DOW: FieldInfo = { name: 'Day of week', range: '0-7 or SUN-SAT (0 and 7 = Sunday)', unit: 'weekday' };

const MACROS: Record<string, string> = {
  '@yearly': '0 0 1 1 *',
  '@annually': '0 0 1 1 *',
  '@monthly': '0 0 1 * *',
  '@weekly': '0 0 * * 0',
  '@daily': '0 0 * * *',
  '@midnight': '0 0 * * *',
  '@hourly': '0 * * * *',
};

/** Field map in the style of `man 5 crontab`. */
const FIELD_DIAGRAM = [
  '┌──────────── [optional] seconds (0 - 59)',
  '| ┌────────── minute (0 - 59)',
  '| | ┌──────── hour (0 - 23)',
  '| | | ┌────── day of month (1 - 31)',
  '| | | | ┌──── month (1 - 12) OR jan,feb,mar,apr …',
  '| | | | | ┌── day of week (0 - 6, sunday=0) OR sun,mon …',
  '| | | | | |',
  '* * * * * * command',
].join('\n');

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTH_NAMES = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function nameOf(value: string, field: FieldInfo): string {
  const n = Number(value);
  if (field === DOW && Number.isInteger(n) && n >= 0 && n <= 7) return DAY_NAMES[n];
  if (field === MONTH && Number.isInteger(n) && n >= 1 && n <= 12) return MONTH_NAMES[n];
  const abbr = value.slice(0, 3).toLowerCase();
  if (field === DOW) {
    const i = DAY_NAMES.findIndex((d) => d.slice(0, 3).toLowerCase() === abbr);
    if (i >= 0) return DAY_NAMES[i];
  }
  if (field === MONTH) {
    const i = MONTH_NAMES.findIndex((m) => m.slice(0, 3).toLowerCase() === abbr);
    if (i > 0) return MONTH_NAMES[i];
  }
  return value;
}

/** Describes one field of a cron expression in plain words. */
export function explainField(token: string, field: FieldInfo): string {
  if (token === '*') return `every ${field.unit}`;
  if (token === '?') return `any ${field.unit} (no specific value)`;
  return token
    .split(',')
    .map((part) => {
      let m: RegExpMatchArray | null;
      if ((m = part.match(/^\*\/(\d+)$/))) return `every ${m[1]} ${field.unit}s`;
      if ((m = part.match(/^(\w+)-(\w+)\/(\d+)$/)))
        return `every ${m[3]} ${field.unit}s from ${nameOf(m[1], field)} to ${nameOf(m[2], field)}`;
      if ((m = part.match(/^(\w+)\/(\d+)$/))) return `every ${m[2]} ${field.unit}s starting at ${nameOf(m[1], field)}`;
      if ((m = part.match(/^(\w+)-(\w+)$/))) return `${nameOf(m[1], field)} through ${nameOf(m[2], field)}`;
      if (part === 'L') return field === DOW ? 'Saturday (last day of week)' : 'the last day of the month';
      if ((m = part.match(/^L-(\d+)$/))) return `${m[1]} days before the last day of the month`;
      if (part === 'LW') return 'the last weekday of the month';
      if ((m = part.match(/^(\d+)W$/))) return `the weekday nearest day ${m[1]}`;
      if ((m = part.match(/^(\w+)L$/))) return `the last ${nameOf(m[1], field)} of the month`;
      if ((m = part.match(/^(\w+)#(\d)$/))) {
        const nth = ['', 'first', 'second', 'third', 'fourth', 'fifth'][Number(m[2])] ?? `#${m[2]}`;
        return `the ${nth} ${nameOf(m[1], field)} of the month`;
      }
      if (field === MONTH || field === DOW) return nameOf(part, field);
      return `${field.unit} ${part}`;
    })
    .join(', ');
}

function formatInZone(date: Date, tz: string, hour12: boolean): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: tz,
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12,
      timeZoneName: 'short',
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

const tool: TextToolDefinition = {
  id: 'cron-tool',
  name: 'Explain a Cron Schedule & Next Run Times',
  category: 'Shell, Git & Scheduling',
  description:
    'Explain a cron expression field by field in plain words and list the next run times in any time zone. Supports 5, 6 (seconds) and Quartz-style fields.',
  keywords: ['cron expression parser', 'cron', 'crontab', 'schedule', 'cronstrue', 'timer', 'job', 'quartz', 'every', 'next run'],
  kind: 'text',
  inputMode: 'line',
  options: [
    {
      id: 'tz',
      label: 'Time zone',
      type: 'text',
      defaultValue: 'UTC',
      placeholder: 'UTC',
      description: 'IANA time zone name (e.g. UTC, Asia/Kolkata, America/New_York, Europe/London)',
    },
    {
      id: 'count',
      label: 'Upcoming runs',
      type: 'number',
      defaultValue: 10,
      min: 1,
      max: 50,
    },
    {
      id: 'use24Hour',
      label: '24-hour clock',
      type: 'boolean',
      defaultValue: true,
    },
    {
      id: 'verbose',
      label: 'Verbose description',
      type: 'boolean',
      defaultValue: false,
      description: 'Spell out every part, e.g. "every minute, every hour, every day" instead of "every minute"',
    },
    {
      id: 'dowZero',
      label: 'Days of week start at 0 (Sunday = 0)',
      type: 'boolean',
      defaultValue: true,
      description: 'Turn off for Quartz / Spring style, where Sunday = 1 and Saturday = 7',
    },
  ],
  inputLabel: 'Cron',
  outputLabel: 'Meaning & next runs',
  inputPlaceholder: '*/15 * * * *',
  outputPlaceholder: 'Type a cron expression above, or click an example.',
  examples: [
    { label: 'Every 15 min', input: '*/15 * * * *' },
    { label: 'Hourly', input: '0 * * * *' },
    { label: 'Daily 2:30', input: '30 2 * * *' },
    { label: 'Weekdays 9:00', input: '0 9 * * MON-FRI' },
    { label: 'Every Sunday', input: '0 0 * * 0' },
    { label: '1st of month', input: '0 0 1 * *' },
    { label: 'Last day of month', input: '0 18 L * *' },
    { label: '3rd Friday', input: '0 10 * * 5#3' },
    { label: 'Every 30 s (6 fields)', input: '*/30 * * * * *' },
    { label: 'Quartz with ?', input: '0 0 12 ? * MON-FRI' },
    { label: '@daily', input: '@daily' },
    { label: '@reboot', input: '@reboot' },
  ],
  reference: [
    {
      title: 'Fields (left to right)',
      columns: ['Field', 'Allowed values', 'Notes'],
      rows: [
        ['Second', '0-59', 'Only in 6-field (Quartz, Spring, node-cron) expressions, where it comes first. In standard 5-field cron the first field is Minute'],
        ['Minute', '0-59', 'First field in standard 5-field cron'],
        ['Hour', '0-23', '0 = midnight, 13 = 1 PM'],
        ['Day of month', '1-31', 'Also L, L-n, nW, LW'],
        ['Month', '1-12 or JAN-DEC', ''],
        ['Day of week', '0-7 or SUN-SAT', '0 and 7 are Sunday (Quartz: 1 = Sunday). Also nL, n#k'],
        ['Year', '1970-2099', 'Optional 7th Quartz field; ignored here'],
      ],
      note: 'Standard Linux crontab has 5 fields: minute hour day-of-month month day-of-week.',
    },
    {
      title: 'Special characters',
      columns: ['Symbol', 'Meaning', 'Example', 'Equivalent'],
      rows: [
        ['*', 'Any value', '* * * * *', 'Every minute'],
        ['-', 'Range of values', '1-10 * * * *', 'Minutes 1 through 10'],
        [',', 'List of values', '1,10 * * * *', 'At minutes 1 and 10'],
        ['/', 'Step values', '*/10 * * * *', 'Every 10 minutes (0, 10, 20…)'],
        ['a/n', 'Step starting at a', '5/15 * * * *', 'Minutes 5, 20, 35, 50'],
        ['?', 'No specific value (Quartz; day-of-month or day-of-week)', '0 0 12 ? * MON', 'Noon every Monday'],
        ['L', 'Last day of month, or last given weekday', '0 0 L * *  /  0 0 * * 5L', 'Last day of month / last Friday'],
        ['W', 'Nearest weekday (Mon–Fri) to a day', '0 9 15W * *', 'Weekday nearest the 15th'],
        ['#', 'n-th weekday of the month', '0 10 * * 5#3', 'Third Friday'],
        ['JAN-DEC', 'Month names', '0 0 1 JAN,JUL *', '1 January and 1 July'],
        ['SUN-SAT', 'Day names', '0 9 * * MON-FRI', '09:00 on weekdays'],
      ],
    },
    {
      title: 'Shortcuts',
      columns: ['Macro', 'Meaning', 'Same as'],
      rows: [
        ['@yearly', 'Once a year at midnight on 1 January', '0 0 1 1 *'],
        ['@annually', 'Same as @yearly', '0 0 1 1 *'],
        ['@monthly', 'Once a month at midnight on the 1st', '0 0 1 * *'],
        ['@weekly', 'Once a week at midnight on Sunday', '0 0 * * 0'],
        ['@daily', 'Once a day at midnight', '0 0 * * *'],
        ['@midnight', 'Same as @daily', '0 0 * * *'],
        ['@hourly', 'Once an hour, at minute 0', '0 * * * *'],
        ['@reboot', 'Once, when the machine starts', '(no time fields)'],
      ],
      note: 'When both day-of-month and day-of-week are set (not *), classic cron runs when EITHER matches.',
    },
    {
      title: 'Common examples',
      columns: ['Cron expression', 'Schedule'],
      rows: [
        ['* * * * *', 'Every minute'],
        ['*/5 * * * *', 'Every 5 minutes'],
        ['0 * * * *', 'Every hour'],
        ['0 */2 * * *', 'Every 2 hours'],
        ['0 0 * * *', 'Every day at 00:00'],
        ['30 18 * * *', 'Every day at 18:30'],
        ['0 9 * * 1-5', '09:00 Monday to Friday'],
        ['0 0 * * FRI', '00:00, only on Friday'],
        ['0 0 1 * *', '00:00 on day 1 of the month'],
        ['0 0 1 1 *', '00:00 on 1 January'],
        ['0 0 1 */3 *', 'First day of every quarter'],
        ['0 8-17 * * MON-FRI', 'Every hour from 08:00 to 17:00 on weekdays'],
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    const original = input.trim().replace(/\s+/g, ' ');
    if (!original) {
      return { output: '', error: 'Please enter a cron expression (e.g. "*/15 * * * *").' };
    }

    const tz = String(options.tz || 'UTC').trim() || 'UTC';
    const rawCount = Number(options.count ?? 10);
    const count = Number.isFinite(rawCount) ? Math.min(Math.max(Math.trunc(rawCount), 1), 50) : 10;
    const use24Hour = Boolean(options.use24Hour ?? true);
    const verbose = Boolean(options.verbose);
    const dowZero = options.dowZero !== false;

    if (original.toLowerCase() === '@reboot') {
      return {
        output: [FIELD_DIAGRAM, '', 'Schedule:  Once, every time the machine (or the cron service) starts.', '', 'There are no next run times: it depends on when the system boots.'].join('\n'),
        info: 'At system startup',
      };
    }

    const notes: string[] = [];
    let expr = MACROS[original.toLowerCase()] ?? original;
    if (expr !== original) notes.push(`${original} is short for "${expr}".`);
    let parts = expr.split(' ');
    if (parts.length === 7) {
      notes.push(`7th field (year "${parts[6]}") ignored for next-run times.`);
      parts = parts.slice(0, 6);
      expr = parts.join(' ');
    }
    if (parts.length < 5 || parts.length > 6) {
      return {
        output: '',
        error: `A cron expression has 5 fields (minute hour day month weekday) or 6 with seconds first; this one has ${parts.length}.`,
      };
    }

    const fields = parts.length === 6 ? [SECOND, MINUTE, HOUR, DOM, MONTH, DOW] : [MINUTE, HOUR, DOM, MONTH, DOW];

    let description: string;
    try {
      description = cronstrue.toString(expr, {
        use24HourTimeFormat: use24Hour,
        verbose,
        dayOfWeekStartIndexZero: dowZero,
        throwExceptionOnParseError: true,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return { output: '', error: `Could not read this cron expression: ${message}` };
    }

    const width = Math.max(...fields.map((f) => f.name.length));
    const breakdown = parts.map(
      (p, i) => `  ${fields[i].name.padEnd(width)}  ${p.padEnd(12)} ${explainField(p, fields[i])}`,
    );

    let runs: string[];
    try {
      // Quartz-style weekdays (1 = Sunday … 7 = Saturday) are shifted to cron's 0-based numbers.
      let runExpr = expr;
      if (!dowZero) {
        const p = expr.split(' ');
        const i = p.length - 1;
        p[i] = p[i].replace(/(^|[,\-/#])([1-7])(?=$|[,\-/#L])/g, (_m, sep: string, d: string) =>
          sep === '#' || sep === '/' ? `${sep}${d}` : `${sep}${Number(d) - 1}`,
        );
        runExpr = p.join(' ');
      }
      const interval = CronExpressionParser.parse(runExpr, { tz });
      runs = [];
      for (let i = 0; i < count; i++) {
        const next = interval.next().toDate();
        runs.push(`  ${String(i + 1).padStart(2)}. ${formatInZone(next, tz, !use24Hour)}   (${next.toISOString()})`);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      runs = [`  Next run times are not available: ${message}`];
    }

    const output = [
      parts.length === 6
        ? FIELD_DIAGRAM
        : FIELD_DIAGRAM.replace(/^.*seconds.*\n/, '').replace(/^\| /gm, '').replace('* * * * * * command', '* * * * * command'),
      '',
      `Schedule:  ${description}`,
      ...notes.map((n) => `Note:      ${n}`),
      '',
      'Field by field:',
      ...breakdown,
      '',
      `Next ${count} runs (${tz}):`,
      ...runs,
    ].join('\n');

    return { output, info: description };
  },
};

export default tool;
