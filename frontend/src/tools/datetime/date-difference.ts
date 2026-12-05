import type { TextToolDefinition, ToolOptionValues } from '../types';

interface CalendarDiff {
  years: number;
  months: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function computeCalendarDiff(start: Date, end: Date): CalendarDiff {
  let years = end.getUTCFullYear() - start.getUTCFullYear();
  let months = end.getUTCMonth() - start.getUTCMonth();
  let days = end.getUTCDate() - start.getUTCDate();
  let hours = end.getUTCHours() - start.getUTCHours();
  let minutes = end.getUTCMinutes() - start.getUTCMinutes();
  let seconds = end.getUTCSeconds() - start.getUTCSeconds();

  if (seconds < 0) {
    seconds += 60;
    minutes -= 1;
  }
  if (minutes < 0) {
    minutes += 60;
    hours -= 1;
  }
  if (hours < 0) {
    hours += 24;
    days -= 1;
  }
  if (days < 0) {
    // Days in the previous month relative to `end`
    const prevMonthEnd = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 0));
    days += prevMonthEnd.getUTCDate();
    months -= 1;
  }
  if (months < 0) {
    months += 12;
    years -= 1;
  }

  return { years, months, days, hours, minutes, seconds };
}

const dateDifferenceTool: TextToolDefinition = {
  id: 'date-difference',
  name: 'Date Difference Calculator',
  category: 'Date & Time',
  description: 'Calculate the difference between two dates (one per line) in years, months, days, hours, minutes, and seconds.',
  keywords: ['Days Between Two Dates', 'date difference calculator', 'date', 'difference', 'duration', 'interval', 'age', 'days', 'between'],
  kind: 'text',
  inputMode: 'compact',
  inputPlaceholder: 'Enter two dates, one per line:\n2024-01-01\n2025-06-15T12:30:00Z',
  outputPlaceholder: 'Date difference breakdown will appear here...',
  options: [],
  run(input: string, _options: ToolOptionValues) {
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
          error: `Could not parse the first date: "${lines[0]}".`,
        };
      }

      const d2 = new Date(lines[1]);
      if (Number.isNaN(d2.getTime())) {
        return {
          output: '',
          error: `Could not parse the second date: "${lines[1]}".`,
        };
      }

      const isNegative = d2.getTime() < d1.getTime();
      const start = isNegative ? d2 : d1;
      const end = isNegative ? d1 : d2;

      const diff = computeCalendarDiff(start, end);
      const totalMs = end.getTime() - start.getTime();
      const totalSeconds = Math.floor(totalMs / 1000);
      const totalMinutes = Math.floor(totalSeconds / 60);
      const totalHours = Math.floor(totalMinutes / 60);
      const totalDays = (totalMs / (1000 * 60 * 60 * 24)).toFixed(2);

      const parts = [
        `${diff.years} year${diff.years === 1 ? '' : 's'}`,
        `${diff.months} month${diff.months === 1 ? '' : 's'}`,
        `${diff.days} day${diff.days === 1 ? '' : 's'}`,
        `${diff.hours} hour${diff.hours === 1 ? '' : 's'}`,
        `${diff.minutes} minute${diff.minutes === 1 ? '' : 's'}`,
        `${diff.seconds} second${diff.seconds === 1 ? '' : 's'}`,
      ].join(', ');

      const linesOut = [
        `Breakdown:     ${isNegative ? '-' : ''}${parts}`,
        `Total Days:    ${totalDays}`,
        `Total Hours:   ${totalHours.toLocaleString()}`,
        `Total Minutes: ${totalMinutes.toLocaleString()}`,
        `Total Seconds: ${totalSeconds.toLocaleString()}`,
      ];

      return {
        output: linesOut.join('\n'),
        info: `${totalDays} days`,
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to calculate date difference.',
      };
    }
  },
};

export default dateDifferenceTool;
