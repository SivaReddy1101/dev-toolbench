import type { TextToolDefinition, ToolOptionValues } from '../types';
import { DATE_FORMAT_REFERENCE } from '../../data/references';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const pad = (n: number, w = 2) => String(n).padStart(w, '0');

/** Formats a date with Unicode/date-fns style tokens: yyyy MM dd HH mm ss SSS EEEE MMM a hh xxx. Text in 'quotes' is literal. */
export function formatDate(d: Date, pattern: string, utc: boolean): string {
  const get = {
    y: utc ? d.getUTCFullYear() : d.getFullYear(),
    M: (utc ? d.getUTCMonth() : d.getMonth()) + 1,
    d: utc ? d.getUTCDate() : d.getDate(),
    H: utc ? d.getUTCHours() : d.getHours(),
    m: utc ? d.getUTCMinutes() : d.getMinutes(),
    s: utc ? d.getUTCSeconds() : d.getSeconds(),
    S: utc ? d.getUTCMilliseconds() : d.getMilliseconds(),
    E: utc ? d.getUTCDay() : d.getDay(),
  };
  const off = utc ? 0 : -d.getTimezoneOffset();
  const offStr = (colon: boolean) =>
    off === 0 && utc ? 'Z' : `${off >= 0 ? '+' : '-'}${pad(Math.floor(Math.abs(off) / 60))}${colon ? ':' : ''}${pad(Math.abs(off) % 60)}`;
  const tokens: Record<string, () => string> = {
    yyyy: () => String(get.y),
    yy: () => pad(get.y % 100),
    MMMM: () => MONTHS[get.M - 1],
    MMM: () => MONTHS[get.M - 1].slice(0, 3),
    MM: () => pad(get.M),
    M: () => String(get.M),
    dd: () => pad(get.d),
    d: () => String(get.d),
    EEEE: () => DAYS[get.E],
    EEE: () => DAYS[get.E].slice(0, 3),
    HH: () => pad(get.H),
    H: () => String(get.H),
    hh: () => pad(get.H % 12 || 12),
    h: () => String(get.H % 12 || 12),
    mm: () => pad(get.m),
    ss: () => pad(get.s),
    SSS: () => pad(get.S, 3),
    a: () => (get.H < 12 ? 'AM' : 'PM'),
    xxx: () => offStr(true),
    xx: () => offStr(false),
  };
  const re = /'([^']*)'|yyyy|yy|MMMM|MMM|MM|M|dd|d|EEEE|EEE|HH|H|hh|h|mm|ss|SSS|a|xxx|xx/g;
  return pattern.replace(re, (tok, literal) => (literal !== undefined ? literal : tokens[tok]()));
}

const COMMON: [string, string, string][] = [
  ['ISO 8601', "yyyy-MM-dd'T'HH:mm:ss.SSSxxx", 'JS: d.toISOString() · Python: d.isoformat()'],
  ['Date only', 'yyyy-MM-dd', 'SQL DATE, HTML <input type=date>'],
  ['SQL DATETIME', 'yyyy-MM-dd HH:mm:ss', 'MySQL / SQL Server / PostgreSQL'],
  ['US', 'MM/dd/yyyy', ''],
  ['Europe / India', 'dd/MM/yyyy', ''],
  ['German', 'dd.MM.yyyy', ''],
  ['Long', 'EEEE, d MMMM yyyy', ''],
  ['12-hour', 'hh:mm a', ''],
  ['File-safe', 'yyyyMMdd_HHmmss', 'Backups, log file names'],
  ['RFC 2822 (e-mail)', 'EEE, dd MMM yyyy HH:mm:ss xx', 'HTTP Date header uses GMT'],
];

const tool: TextToolDefinition = {
  id: 'date-format',
  name: 'Date Format Builder',
  category: 'Date & Time',
  description:
    'Format a date with a pattern (yyyy-MM-dd HH:mm…), see common formats, and get the matching format codes for strftime, Java/.NET and JavaScript libraries.',
  keywords: ['Date Format Builder (yyyy-MM-dd…)', 'date format builder', 'date', 'format', 'strftime', 'pattern', 'moment', 'date-fns', 'simpledateformat', 'tostring', 'datetime'],
  kind: 'text',
  inputMode: 'line',
  inputLabel: 'Date',
  inputPlaceholder: 'Leave empty for now, or e.g. 2025-03-15T14:30:00Z',
  reference: DATE_FORMAT_REFERENCE,
  options: [
    { id: 'pattern', label: 'Pattern', type: 'text', defaultValue: 'yyyy-MM-dd HH:mm:ss', placeholder: "dd MMM yyyy 'at' HH:mm" },
    { id: 'utc', label: 'Use UTC', type: 'boolean', defaultValue: false },
  ],
  run(input: string, options: ToolOptionValues) {
    const d = input.trim() ? new Date(/^\d{10}$/.test(input.trim()) ? Number(input.trim()) * 1000 : /^\d{13}$/.test(input.trim()) ? Number(input.trim()) : input.trim()) : new Date();
    if (Number.isNaN(d.getTime())) return { output: '', error: `Could not read "${input.trim()}" as a date.` };
    const utc = Boolean(options.utc);
    const pattern = String(options.pattern || 'yyyy-MM-dd');
    const lines = [`Your pattern  ${pattern}`, `Result        ${formatDate(d, pattern, utc)}`, '', 'Common formats:'];
    for (const [name, p, note] of COMMON) {
      lines.push(`  ${name.padEnd(18)} ${formatDate(d, p, utc).padEnd(32)} ${p}${note ? `   (${note})` : ''}`);
    }
    return { output: lines.join('\n'), info: utc ? 'UTC' : 'Local time' };
  },
};

export default tool;
