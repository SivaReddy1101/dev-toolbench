import type { TextToolDefinition, ToolOptionValues } from '../types';

function toUtcMidnight(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

const workingDaysTool: TextToolDefinition = {
  id: 'working-days',
  name: 'Working Days Calculator',
  category: 'Date & Time',
  description: 'Count business/working days (Monday–Friday) between two dates (one per line).',
  keywords: ['Working Days Between Dates', 'working days counter', 'working', 'business', 'days', 'weekdays', 'date', 'schedule', 'mon-fri'],
  kind: 'text',
  inputMode: 'compact',
  inputPlaceholder: 'Enter start and end dates, one per line:\n2025-01-01\n2025-01-31',
  outputPlaceholder: 'Working days count will appear here...',
  options: [
    {
      id: 'includeStart',
      label: 'Include start date',
      type: 'boolean',
      defaultValue: true,
    },
    {
      id: 'includeEnd',
      label: 'Include end date',
      type: 'boolean',
      defaultValue: true,
    },
  ],
  run(input: string, options: ToolOptionValues) {
    try {
      if (!input.trim()) {
        return { output: '' };
      }

      const lines = input
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0);

      if (lines.length !== 2) {
        return {
          output: '',
          error: 'Enter exactly two dates, one per line.',
        };
      }

      const d1 = new Date(lines[0]);
      if (Number.isNaN(d1.getTime())) {
        return {
          output: '',
          error: `Could not parse the start date: "${lines[0]}".`,
        };
      }

      const d2 = new Date(lines[1]);
      if (Number.isNaN(d2.getTime())) {
        return {
          output: '',
          error: `Could not parse the end date: "${lines[1]}".`,
        };
      }

      const u1 = toUtcMidnight(d1);
      const u2 = toUtcMidnight(d2);
      const start = u1.getTime() <= u2.getTime() ? u1 : u2;
      const end = u1.getTime() <= u2.getTime() ? u2 : u1;

      const includeStart = options.includeStart !== false;
      const includeEnd = options.includeEnd !== false;

      const msPerDay = 86_400_000;
      const startMs = start.getTime() + (includeStart ? 0 : msPerDay);
      const endMs = end.getTime() - (includeEnd ? 0 : msPerDay);

      let workingDays = 0;
      let weekendDays = 0;
      let totalDays = 0;

      if (startMs <= endMs) {
        totalDays = Math.round((endMs - startMs) / msPerDay) + 1;
        const fullWeeks = Math.floor(totalDays / 7);
        workingDays = fullWeeks * 5;
        weekendDays = fullWeeks * 2;

        const remainder = totalDays % 7;
        const startDayOfWeek = new Date(startMs).getUTCDay();
        for (let i = 0; i < remainder; i++) {
          const dow = (startDayOfWeek + i) % 7;
          if (dow === 0 || dow === 6) {
            weekendDays += 1;
          } else {
            workingDays += 1;
          }
        }
      }

      const output = [
        `Working Days (Mon–Fri): ${workingDays}`,
        `Weekend Days (Sat–Sun): ${weekendDays}`,
        `Total Calendar Days:    ${totalDays}`,
      ].join('\n');

      return {
        output,
        info: `${workingDays} working day${workingDays === 1 ? '' : 's'}`,
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to count working days.',
      };
    }
  },
};

export default workingDaysTool;
