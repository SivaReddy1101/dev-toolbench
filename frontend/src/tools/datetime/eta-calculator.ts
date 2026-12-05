import type { TextToolDefinition, ToolOptionValues } from '../types';

function human(ms: number): string {
  const s = Math.round(ms / 1000);
  const parts: string[] = [];
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d) parts.push(`${d} day${d === 1 ? '' : 's'}`);
  if (h) parts.push(`${h} hour${h === 1 ? '' : 's'}`);
  if (m) parts.push(`${m} minute${m === 1 ? '' : 's'}`);
  if (sec || !parts.length) parts.push(`${sec} second${sec === 1 ? '' : 's'}`);
  return parts.join(' ');
}

const tool: TextToolDefinition = {
  id: 'eta-calculator',
  name: 'ETA Calculator',
  category: 'Date & Time',
  description:
    'Work out when a job will finish: total items, how many are already done, and the speed (items per minute, hour…). Gives time remaining and the finish time.',
  keywords: ['Finish Time (ETA) Calculator', 'eta calculator', 'eta', 'estimated time', 'finish time', 'progress', 'remaining time', 'throughput'],
  kind: 'text',
  resultView: { kind: 'fields' },
  generatorMode: true,
  allowSwap: false,
  options: [
    { id: 'total', label: 'Total items', type: 'number', defaultValue: 1000, min: 0 },
    { id: 'done', label: 'Already done', type: 'number', defaultValue: 0, min: 0 },
    { id: 'rate', label: 'Items processed', type: 'number', defaultValue: 25, min: 0 },
    {
      id: 'per',
      label: 'per',
      type: 'select',
      defaultValue: '60',
      choices: [
        { value: '1', label: 'second' },
        { value: '60', label: 'minute' },
        { value: '3600', label: 'hour' },
        { value: '86400', label: 'day' },
      ],
    },
    { id: 'start', label: 'Start time (blank = now)', type: 'text', defaultValue: '', placeholder: '2026-12-05 09:00' },
  ],
  run(_input: string, options: ToolOptionValues) {
    const total = Math.max(0, Number(options.total) || 0);
    const done = Math.min(total, Math.max(0, Number(options.done) || 0));
    const rate = Math.max(0, Number(options.rate) || 0);
    const per = Number(options.per) || 60;
    if (!rate) return { output: '', error: 'Enter how many items are processed per time unit.' };
    const startText = String(options.start ?? '').trim();
    const start = startText ? new Date(startText.replace(' ', 'T')) : new Date();
    if (Number.isNaN(start.getTime())) return { output: '', error: 'Start time is not a date, e.g. 2026-12-05 09:00.' };
    const remainingItems = total - done;
    const msPerItem = (per * 1000) / rate;
    const totalMs = total * msPerItem;
    const remainingMs = remainingItems * msPerItem;
    const finish = new Date(start.getTime() + remainingMs);
    const fmt = (d: Date) => d.toLocaleString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    return {
      output: [
        `Progress           ${done.toLocaleString()} of ${total.toLocaleString()} (${total ? ((done / total) * 100).toFixed(1) : '0'}%)`,
        `Remaining items    ${remainingItems.toLocaleString()}`,
        `Speed              ${rate} per ${options.per === '1' ? 'second' : options.per === '3600' ? 'hour' : options.per === '86400' ? 'day' : 'minute'} (${human(msPerItem)} each)`,
        '',
        `Time remaining     ${human(remainingMs)}`,
        `Whole job takes    ${human(totalMs)}`,
        `Counting from      ${fmt(start)}`,
        `Finishes at        ${fmt(finish)}`,
      ].join('\n'),
      info: `Done at ${fmt(finish)}`,
    };
  },
};

export default tool;
