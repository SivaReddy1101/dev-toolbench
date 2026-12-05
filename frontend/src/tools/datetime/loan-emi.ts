import type { TextToolDefinition, ToolOptionValues } from '../types';

export function emi(principal: number, annualRate: number, months: number): number {
  const r = annualRate / 12 / 100;
  if (r === 0) return principal / months;
  const f = Math.pow(1 + r, months);
  return (principal * r * f) / (f - 1);
}

const tool: TextToolDefinition = {
  id: 'loan-emi',
  name: 'Loan EMI Calculator',
  category: 'Numbers & Maths',
  description: 'Monthly instalment (EMI), total interest and a month-by-month or yearly repayment schedule.',
  keywords: ['loan / emi calculator', 'loan', 'emi', 'mortgage', 'interest', 'amortization', 'amortisation', 'instalment', 'repayment'],
  kind: 'text',
  resultView: { kind: 'table' },
  generatorMode: true,
  outputLabel: 'Repayment summary',
  options: [
    { id: 'principal', label: 'Loan amount', type: 'number', defaultValue: 1000000, min: 0, step: 1000 },
    { id: 'rate', label: 'Interest % per year', type: 'number', defaultValue: 8.5, min: 0, max: 100, step: 0.05 },
    { id: 'years', label: 'Years', type: 'number', defaultValue: 20, min: 0, max: 50 },
    { id: 'extraMonths', label: '+ Months', type: 'number', defaultValue: 0, min: 0, max: 11 },
    {
      id: 'schedule',
      label: 'Schedule',
      type: 'select',
      defaultValue: 'yearly',
      choices: [
        { value: 'none', label: 'Summary only' },
        { value: 'yearly', label: 'Yearly' },
        { value: 'monthly', label: 'Monthly' },
      ],
    },
  ],
  run(_input: string, options: ToolOptionValues) {
    const P = Number(options.principal) || 0;
    const rate = Number(options.rate) || 0;
    const n = Math.round((Number(options.years) || 0) * 12 + (Number(options.extraMonths) || 0));
    if (P <= 0 || n <= 0) return { output: '', error: 'Enter a loan amount and a term of at least one month.' };
    const pay = emi(P, rate, n);
    const fmt = (x: number) => x.toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
    const lines = [
      `Monthly EMI:      ${fmt(pay)}`,
      `Number of months: ${n}`,
      `Total interest:   ${fmt(pay * n - P)}`,
      `Total paid:       ${fmt(pay * n)}`,
    ];
    if (options.schedule !== 'none') {
      const yearly = options.schedule === 'yearly';
      lines.push('', `${yearly ? 'Year' : 'Month'}      Principal       Interest        Balance`);
      let bal = P;
      let pSum = 0;
      let iSum = 0;
      const r = rate / 12 / 100;
      for (let m = 1; m <= n; m++) {
        const interest = bal * r;
        const princ = Math.min(pay - interest, bal);
        bal = Math.max(0, bal - princ);
        pSum += princ;
        iSum += interest;
        if (!yearly || m % 12 === 0 || m === n) {
          const label = yearly ? Math.ceil(m / 12) : m;
          lines.push(`${String(label).padEnd(6)} ${fmt(pSum).padStart(14)} ${fmt(iSum).padStart(14)} ${fmt(bal).padStart(14)}`);
          pSum = 0;
          iSum = 0;
        }
      }
    }
    return { output: lines.join('\n'), info: `EMI ${fmt(pay)}` };
  },
};

export default tool;
