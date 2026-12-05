import type { TextToolDefinition, ToolOptionValues } from '../types';

const TIMEZONES: Array<{ zone: string; label: string }> = [
  { zone: 'UTC', label: 'UTC' },
  { zone: 'America/New_York', label: 'New York (ET)' },
  { zone: 'America/Chicago', label: 'Chicago (CT)' },
  { zone: 'America/Denver', label: 'Denver (MT)' },
  { zone: 'America/Los_Angeles', label: 'Los Angeles (PT)' },
  { zone: 'Europe/London', label: 'London (GMT/BST)' },
  { zone: 'Europe/Paris', label: 'Paris (CET/CEST)' },
  { zone: 'Europe/Berlin', label: 'Berlin (CET/CEST)' },
  { zone: 'Asia/Dubai', label: 'Dubai (GST)' },
  { zone: 'Asia/Kolkata', label: 'India (IST)' },
  { zone: 'Asia/Singapore', label: 'Singapore (SGT)' },
  { zone: 'Asia/Tokyo', label: 'Tokyo (JST)' },
  { zone: 'Australia/Sydney', label: 'Sydney (AEST/AEDT)' },
];

function formatInTimezone(date: Date, timeZone: string): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZoneName: 'shortOffset',
  });
  return formatter.format(date);
}

const timezoneConverterTool: TextToolDefinition = {
  id: 'timezone-converter',
  name: 'Time Zone Converter',
  category: 'Date & Numbers',
  description: 'Convert a date/time string across major IANA timezones using Intl.DateTimeFormat.',
  keywords: ['timezone converter', 'timezone', 'time', 'zone', 'utc', 'ist', 'est', 'pst', 'iana', 'intl'],
  kind: 'text',
  inputMode: 'line',
  inputPlaceholder: 'Enter a date/time (e.g. 2025-03-15T14:30:00Z) or leave empty for now...',
  outputPlaceholder: 'Converted times across timezones will appear here...',
  options: [
    {
      id: 'targetZone',
      label: 'Target timezone',
      type: 'select',
      defaultValue: 'all',
      choices: [
        { value: 'all', label: 'All major timezones' },
        ...TIMEZONES.map((tz) => ({ value: tz.zone, label: `${tz.label} — ${tz.zone}` })),
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    try {
      const trimmed = input.trim();
      const date = trimmed ? new Date(trimmed) : new Date();

      if (Number.isNaN(date.getTime())) {
        return {
          output: '',
          error: 'Could not parse date/time string. Try ISO 8601 format like 2025-03-15T14:30:00Z.',
        };
      }

      const targetZone = String(options.targetZone ?? 'all');
      const selected =
        targetZone === 'all'
          ? TIMEZONES
          : TIMEZONES.filter((tz) => tz.zone === targetZone);

      const list = selected.length > 0 ? selected : TIMEZONES;
      const padWidth = Math.max(...list.map((tz) => tz.zone.length)) + 2;

      const lines = list.map(
        (tz) => `${tz.zone.padEnd(padWidth)}${formatInTimezone(date, tz.zone)}`,
      );

      return {
        output: lines.join('\n'),
        info: trimmed ? date.toISOString() : `Current time (${date.toISOString()})`,
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to convert timezone.',
      };
    }
  },
};

export default timezoneConverterTool;
