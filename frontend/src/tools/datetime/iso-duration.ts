import type { TextToolDefinition, ToolOptionValues } from '../types';
import { ISO_DURATION_REFERENCE } from '../../data/references';

const ISO_DURATION_RE =
  /^([+-])?P(?:(\d+(?:\.\d+)?)Y)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)W)?(?:(\d+(?:\.\d+)?)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$/;

const isoDurationTool: TextToolDefinition = {
  id: 'iso-duration',
  name: 'ISO Duration Parser',
  category: 'Date & Time',
  description: 'Parse ISO 8601 duration strings (e.g. P1Y2M3DT4H5M6S) into a human-readable breakdown and total seconds.',
  keywords: ['Read ISO Durations (PT30M, P1D…)', 'iso 8601 duration parser', 'iso', '8601', 'duration', 'period', 'time', 'seconds', 'parse'],
  kind: 'text',
  reference: ISO_DURATION_REFERENCE,
  inputMode: 'line',
  inputPlaceholder: 'Enter an ISO 8601 duration (e.g. P1Y2M3DT4H5M6S or PT30M)...',
  outputPlaceholder: 'Duration breakdown will appear here...',
  options: [],
  run(input: string, _options: ToolOptionValues) {
    try {
      const trimmed = input.trim();
      if (!trimmed) {
        return { output: '' };
      }

      const match = ISO_DURATION_RE.exec(trimmed);
      if (!match) {
        return {
          output: '',
          error: 'Invalid ISO 8601 duration. Expected format like P1Y2M3DT4H5M6S or PT15M.',
        };
      }

      const [, sign, rawY, rawMo, rawW, rawD, rawH, rawMi, rawS] = match;
      const hasAnyComponent = [rawY, rawMo, rawW, rawD, rawH, rawMi, rawS].some(
        (v) => v !== undefined,
      );
      if (!hasAnyComponent) {
        return {
          output: '',
          error: 'ISO 8601 duration must contain at least one time or date component.',
        };
      }

      const years = Number(rawY ?? 0);
      const months = Number(rawMo ?? 0);
      const weeks = Number(rawW ?? 0);
      const days = Number(rawD ?? 0);
      const hours = Number(rawH ?? 0);
      const minutes = Number(rawMi ?? 0);
      const seconds = Number(rawS ?? 0);

      const signFactor = sign === '-' ? -1 : 1;

      const totalSeconds =
        signFactor *
        (years * 365 * 86400 +
          months * 30 * 86400 +
          weeks * 7 * 86400 +
          days * 86400 +
          hours * 3600 +
          minutes * 60 +
          seconds);

      const parts: string[] = [];
      if (years) parts.push(`${years} year${years === 1 ? '' : 's'}`);
      if (months) parts.push(`${months} month${months === 1 ? '' : 's'}`);
      if (weeks) parts.push(`${weeks} week${weeks === 1 ? '' : 's'}`);
      if (days) parts.push(`${days} day${days === 1 ? '' : 's'}`);
      if (hours) parts.push(`${hours} hour${hours === 1 ? '' : 's'}`);
      if (minutes) parts.push(`${minutes} minute${minutes === 1 ? '' : 's'}`);
      if (seconds) parts.push(`${seconds} second${seconds === 1 ? '' : 's'}`);

      const human =
        parts.length > 0
          ? `${sign === '-' ? 'Negative: ' : ''}${parts.join(', ')}`
          : '0 seconds';

      const isApprox = years > 0 || months > 0;
      const secondsLabel = isApprox
        ? 'Approx. Total Seconds (1Y=365d, 1M=30d)'
        : 'Total Seconds';

      const lines = [
        `Human Readable: ${human}`,
        `${secondsLabel}: ${totalSeconds}`,
        `Total Minutes:  ${(totalSeconds / 60).toFixed(4).replace(/\.?0+$/, '')}`,
        `Total Hours:    ${(totalSeconds / 3600).toFixed(4).replace(/\.?0+$/, '')}`,
        `Total Days:     ${(totalSeconds / 86400).toFixed(4).replace(/\.?0+$/, '')}`,
      ];

      return {
        output: lines.join('\n'),
        info: `${totalSeconds}s`,
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to parse ISO 8601 duration.',
      };
    }
  },
};

export default isoDurationTool;
