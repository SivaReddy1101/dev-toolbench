import type { TextToolDefinition, ToolOptionValues } from '../types';

const r = (x: number) => Number(x.toPrecision(12)).toString();

const tool: TextToolDefinition = {
  id: 'percentage-calculator',
  name: 'Percentage Calculator',
  category: 'Numbers & Maths',
  description: 'X% of Y, X is what % of Y, % change from X to Y, and adding/removing a percentage (tax, discount, margin).',
  keywords: ['percent', 'percentage', 'change', 'increase', 'decrease', 'discount', 'tax', 'gst', 'vat', 'margin'],
  kind: 'text',
  resultView: { kind: 'fields' },
  generatorMode: true,
  outputLabel: 'Results',
  options: [
    { id: 'x', label: 'X', type: 'number', defaultValue: 18, step: 0.01 },
    { id: 'y', label: 'Y', type: 'number', defaultValue: 2500, step: 0.01 },
  ],
  run(_input: string, options: ToolOptionValues) {
    const x = Number(options.x);
    const y = Number(options.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return { output: '', error: 'Enter two numbers.' };
    const lines = [
      `${r(x)}% of ${r(y)}               = ${r((x / 100) * y)}`,
      `${r(x)} is what % of ${r(y)}       = ${y === 0 ? '—' : r((x / y) * 100) + '%'}`,
      `Change from ${r(x)} to ${r(y)}      = ${x === 0 ? '—' : (y >= x ? '+' : '') + r(((y - x) / Math.abs(x)) * 100) + '%'}`,
      `${r(y)} + ${r(x)}% (add tax)        = ${r(y * (1 + x / 100))}`,
      `${r(y)} − ${r(x)}% (discount)       = ${r(y * (1 - x / 100))}`,
      `${r(y)} incl. ${r(x)}% → before     = ${r(y / (1 + x / 100))}  (tax part ${r(y - y / (1 + x / 100))})`,
      `Margin if cost ${r(x)}, price ${r(y)} = ${y === 0 ? '—' : r(((y - x) / y) * 100) + '%'}  (markup ${x === 0 ? '—' : r(((y - x) / x) * 100) + '%'})`,
    ];
    return { output: lines.join('\n') };
  },
};

export default tool;
