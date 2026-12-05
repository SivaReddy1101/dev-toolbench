import type { TextToolDefinition, ToolOptionValues } from '../types';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toRfc2822Utc(date: Date): string {
  const dayName = DAYS[date.getUTCDay()];
  const day = pad2(date.getUTCDate());
  const month = MONTHS[date.getUTCMonth()];
  const year = date.getUTCFullYear();
  const hh = pad2(date.getUTCHours());
  const mm = pad2(date.getUTCMinutes());
  const ss = pad2(date.getUTCSeconds());
  return `${dayName}, ${day} ${month} ${year} ${hh}:${mm}:${ss} +0000`;
}

const isoDateTool: TextToolDefinition = {
  id: 'iso-date',
  name: 'Date Format Converter (ISO, RFC)',
  category: 'Date & Time',
  description: 'Parse any date string and output ISO 8601, RFC 2822, UTC, Unix seconds, and Unix milliseconds.',
  keywords: ['Date in Every Format (ISO, RFC, Local)', 'iso / rfc date formatter', 'iso', '8601', 'rfc', '2822', 'date', 'utc', 'unix', 'format'],
  kind: 'text',
  inputMode: 'line',
  inputPlaceholder: 'Enter a date string (e.g. 2025-03-15 14:30:00Z or Mar 15, 2025)...',
  outputPlaceholder: 'Formatted date representations will appear here...',
  options: [],
  run(input: string, _options: ToolOptionValues) {
    try {
      const trimmed = input.trim();
      if (!trimmed) {
        return { output: '' };
      }

      const date = new Date(trimmed);
      if (Number.isNaN(date.getTime())) {
        return {
          output: '',
          error: 'Could not parse date string.',
        };
      }

      const ms = date.getTime();
      const sec = Math.floor(ms / 1000);

      const output = [
        `ISO 8601:          ${date.toISOString()}`,
        `RFC 2822:          ${toRfc2822Utc(date)}`,
        `UTC:               ${date.toUTCString()}`,
        `Unix Seconds:      ${sec}`,
        `Unix Milliseconds: ${ms}`,
      ].join('\n');

      return {
        output,
        info: date.toISOString(),
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to format date.',
      };
    }
  },
};

export default isoDateTool;
