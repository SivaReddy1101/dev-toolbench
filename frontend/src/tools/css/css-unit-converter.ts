import type { TextToolDefinition, ToolOptionValues, ToolRunResult } from '../types';

type CssUnit = 'px' | 'rem' | 'em' | 'pt';

const PT_TO_PX = 96 / 72;

function formatNumber(value: number, precision: number): string {
  const factor = Math.pow(10, precision);
  const rounded = Math.round(value * factor) / factor;
  return String(rounded);
}

function parseUnitValue(token: string, defaultUnit: CssUnit): { value: number; unit: CssUnit } | null {
  const match = token.trim().match(/^(-?\d+(?:\.\d+)?)\s*(px|rem|em|pt)?$/i);
  if (!match) return null;
  const num = Number(match[1]);
  if (Number.isNaN(num)) return null;
  const unit = (match[2]?.toLowerCase() as CssUnit | undefined) ?? defaultUnit;
  return { value: num, unit };
}

const cssUnitConverter: TextToolDefinition = {
  id: 'css-unit-converter',
  name: 'CSS Unit Converter',
  category: 'CSS & Colour',
  description: 'Convert between px, rem, em, and pt with a configurable root font size.',
  keywords: ['CSS Units Converter (px, rem, em, pt)', 'css unit converter', 'css', 'unit', 'px', 'rem', 'em', 'pt', 'converter', 'font-size'],
  kind: 'text',
  inputMode: 'compact',
  inputLabel: 'CSS Values (one per line or comma-separated)',
  inputPlaceholder: '16px\n1.5rem\n12pt',
  outputLabel: 'Converted Units',
  options: [
    {
      id: 'rootFontSize',
      label: 'Root / Parent Font Size (px)',
      type: 'number',
      defaultValue: 16,
      min: 1,
      max: 200,
    },
    {
      id: 'defaultUnit',
      label: 'Default Unit (when omitted)',
      type: 'select',
      defaultValue: 'px',
      choices: [
        { value: 'px', label: 'px' },
        { value: 'rem', label: 'rem' },
        { value: 'em', label: 'em' },
        { value: 'pt', label: 'pt' },
      ],
    },
    {
      id: 'precision',
      label: 'Decimal Precision',
      type: 'number',
      defaultValue: 4,
      min: 0,
      max: 8,
    },
  ],
  run(input: string, options: ToolOptionValues): ToolRunResult {
    try {
      const trimmed = input.trim();
      if (!trimmed) {
        return { output: '', error: 'Please enter one or more CSS values (e.g. 24px, 1.5rem, 12pt).' };
      }

      const rootFontSize = Number(options.rootFontSize ?? 16);
      const defaultUnit = (String(options.defaultUnit ?? 'px') as CssUnit);
      const precision = Math.min(8, Math.max(0, Math.floor(Number(options.precision ?? 4))));

      if (Number.isNaN(rootFontSize) || rootFontSize <= 0) {
        return { output: '', error: 'Root font size must be a positive number.' };
      }

      const tokens = trimmed
        .split(/[\n,]+/)
        .map((t) => t.trim())
        .filter(Boolean);

      const results: string[] = [];

      for (const token of tokens) {
        const parsed = parseUnitValue(token, defaultUnit);
        if (!parsed) {
          return {
            output: '',
            error: `Invalid CSS value "${token}". Expected a number with optional unit (px, rem, em, pt).`,
          };
        }

        let px: number;
        switch (parsed.unit) {
          case 'px':
            px = parsed.value;
            break;
          case 'rem':
          case 'em':
            px = parsed.value * rootFontSize;
            break;
          case 'pt':
            px = parsed.value * PT_TO_PX;
            break;
        }

        const rem = px / rootFontSize;
        const em = px / rootFontSize;
        const pt = px / PT_TO_PX;

        results.push(
          `${parsed.value}${parsed.unit}  =>  ${formatNumber(px, precision)}px | ${formatNumber(rem, precision)}rem | ${formatNumber(em, precision)}em | ${formatNumber(pt, precision)}pt`
        );
      }

      return {
        output: results.join('\n'),
        info: `Converted ${results.length} value${results.length === 1 ? '' : 's'} (base ${rootFontSize}px)`,
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to convert CSS units.',
      };
    }
  },
};

export default cssUnitConverter;
