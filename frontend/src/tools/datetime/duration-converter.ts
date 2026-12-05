import type { TextToolDefinition } from '../types';

const UNITS: Record<string, number> = {
  ms: 0.001, millisecond: 0.001, milliseconds: 0.001,
  s: 1, sec: 1, secs: 1, second: 1, seconds: 1,
  m: 60, min: 60, mins: 60, minute: 60, minutes: 60,
  h: 3600, hr: 3600, hrs: 3600, hour: 3600, hours: 3600,
  d: 86400, day: 86400, days: 86400,
  w: 604800, wk: 604800, week: 604800, weeks: 604800,
};

/** Reads "90", "1h 30m", "01:30:00", "2.5 hours" into seconds. */
export function parseDuration(text: string): number {
  const t = text.trim().toLowerCase();
  if (/^\d+(\.\d+)?$/.test(t)) return Number(t);
  const clock = t.match(/^(?:(\d+):)?(\d{1,2}):(\d{1,2}(?:\.\d+)?)$/);
  if (clock) return (Number(clock[1] ?? 0) * 3600) + Number(clock[2]) * 60 + Number(clock[3]);
  const re = /(\d+(?:\.\d+)?)\s*([a-z]+)/g;
  let total = 0;
  let matched = '';
  for (const m of t.matchAll(re)) {
    const unit = UNITS[m[2]];
    if (unit === undefined) throw new Error(`Unknown unit "${m[2]}". Use ms, s, m, h, d or w.`);
    total += Number(m[1]) * unit;
    matched += m[0];
  }
  if (!matched) throw new Error(`Could not read "${text.trim()}". Try 5400, 1h 30m or 01:30:00.`);
  return total;
}

export function describeDuration(sec: number): string[] {
  const whole = Math.floor(sec);
  const d = Math.floor(whole / 86400);
  const h = Math.floor((whole % 86400) / 3600);
  const m = Math.floor((whole % 3600) / 60);
  const s = whole % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  const human = [d && `${d} day${d === 1 ? '' : 's'}`, h && `${h} hour${h === 1 ? '' : 's'}`, m && `${m} minute${m === 1 ? '' : 's'}`, s && `${s} second${s === 1 ? '' : 's'}`]
    .filter(Boolean)
    .join(', ') || '0 seconds';
  const iso = `P${d ? d + 'D' : ''}T${h ? h + 'H' : ''}${m ? m + 'M' : ''}${s || !(h || m) ? s + 'S' : ''}`.replace(/T$/, '');
  return [
    `Readable      ${human}`,
    `hh:mm:ss      ${pad(Math.floor(whole / 3600))}:${pad(m)}:${pad(s)}`,
    `d.hh:mm:ss    ${d}.${pad(h)}:${pad(m)}:${pad(s)}  (.NET TimeSpan)`,
    `Short         ${[d && d + 'd', h && h + 'h', m && m + 'm', s && s + 's'].filter(Boolean).join(' ') || '0s'}`,
    `ISO 8601      ${iso}`,
    '',
    `Milliseconds  ${(sec * 1000).toLocaleString('en-US')}`,
    `Seconds       ${sec.toLocaleString('en-US')}`,
    `Minutes       ${(sec / 60).toLocaleString('en-US', { maximumFractionDigits: 4 })}`,
    `Hours         ${(sec / 3600).toLocaleString('en-US', { maximumFractionDigits: 4 })}`,
    `Days          ${(sec / 86400).toLocaleString('en-US', { maximumFractionDigits: 4 })}`,
    `Weeks         ${(sec / 604800).toLocaleString('en-US', { maximumFractionDigits: 4 })}`,
  ];
}

const tool: TextToolDefinition = {
  id: 'duration-converter',
  name: 'Duration Converter',
  category: 'Date & Time',
  description: 'Convert 5400 seconds, "1h 30m" or 01:30:00 into every other form: hh:mm:ss, readable text, ISO 8601, minutes, hours, days.',
  keywords: ['Seconds ↔ Hours:Minutes:Seconds', 'duration converter (seconds ↔ hh:mm:ss)', 'duration', 'seconds', 'hh:mm:ss', 'time', 'convert', 'minutes', 'hours', 'timespan', 'elapsed'],
  kind: 'text',
  resultView: { kind: 'fields' },
  inputMode: 'line',
  inputPlaceholder: '5400  or  1h 30m  or  01:30:00',
  options: [],
  examples: [
    { label: '86400', input: '86400' },
    { label: '1h 30m', input: '1h 30m' },
    { label: '02:15:30', input: '02:15:30' },
    { label: '2.5 days', input: '2.5 days' },
  ],
  run(input: string) {
    if (!input.trim()) return { output: '' };
    try {
      return { output: describeDuration(parseDuration(input)).join('\n') };
    } catch (e) {
      return { output: '', error: (e as Error).message };
    }
  },
};

export default tool;
