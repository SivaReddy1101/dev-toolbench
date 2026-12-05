import type { TextToolDefinition, ToolOptionValues } from '../types';
import { UNIX_TIME_REFERENCE } from '../../data/references';

function formatDateOutputs(date: Date): string {
  const ms = date.getTime();
  const sec = Math.floor(ms / 1000);
  return [
    `Unix Seconds:      ${sec}`,
    `Unix Milliseconds: ${ms}`,
    `ISO 8601:          ${date.toISOString()}`,
    `UTC:               ${date.toUTCString()}`,
    `Local:             ${date.toLocaleString()}`,
  ].join('\n');
}

const unixTimestampTool: TextToolDefinition = {
  id: 'unix-timestamp',
  name: 'Unix Timestamp Converter',
  category: 'Date & Time',
  description: 'Convert between Unix timestamps (seconds or milliseconds) and ISO/UTC/Local date strings.',
  keywords: ['Unix Timestamp ↔ Date', 'unix timestamp converter', 'unix', 'epoch', 'timestamp', 'date', 'time', 'seconds', 'milliseconds', 'iso'],
  kind: 'text',
  reference: UNIX_TIME_REFERENCE,
  inputMode: 'line',
  resultView: { kind: 'fields' },
  inputPlaceholder: 'Enter a Unix timestamp or date string (leave empty for current time)...',
  outputPlaceholder: 'Converted timestamp and date formats will appear here...',
  options: [
    {
      id: 'unit',
      label: 'Numeric input unit',
      type: 'select',
      defaultValue: 'auto',
      choices: [
        { value: 'auto', label: 'Auto-detect (s vs ms)' },
        { value: 'seconds', label: 'Seconds' },
        { value: 'milliseconds', label: 'Milliseconds' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    try {
      const trimmed = input.trim();
      if (!trimmed) {
        const now = new Date();
        return {
          output: formatDateOutputs(now),
          info: 'Current timestamp',
        };
      }

      const unit =
        options.unit === 'seconds' || options.unit === 'milliseconds'
          ? options.unit
          : 'auto';

      let date: Date;
      if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
        const num = Number(trimmed);
        if (!Number.isFinite(num)) {
          return {
            output: '',
            error: 'Timestamp number is out of range.',
          };
        }
        const isMs =
          unit === 'milliseconds' || (unit === 'auto' && Math.abs(num) >= 1e12);
        const ms = isMs ? num : num * 1000;
        date = new Date(ms);
      } else {
        date = new Date(trimmed);
      }

      if (Number.isNaN(date.getTime())) {
        return {
          output: '',
          error: 'Could not parse input as a Unix timestamp or date string.',
        };
      }

      return {
        output: formatDateOutputs(date),
        info: date.toISOString(),
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to convert timestamp.',
      };
    }
  },
};

export default unixTimestampTool;
