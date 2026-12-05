import type { TextToolDefinition, ToolOptionValues, ToolRunResult } from '../types';

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

const aspectRatio: TextToolDefinition = {
  id: 'aspect-ratio',
  name: 'Aspect Ratio Calculator',
  category: 'CSS & Colour',
  description: 'Simplify aspect ratios using GCD and compute target width or height.',
  keywords: ['Aspect Ratio Calculator (16:9…)', 'aspect ratio calculator', 'aspect', 'ratio', 'gcd', 'width', 'height', 'resolution', 'css', '16:9'],
  kind: 'text',
  resultView: { kind: 'fields' },
  inputMode: 'line',
  inputLabel: 'Dimensions or Ratio (e.g. 1920x1080 or 16:9)',
  inputPlaceholder: '1920x1080',
  outputLabel: 'Aspect Ratio & Target Dimensions',
  options: [
    {
      id: 'targetWidth',
      label: 'Target Width (0 to skip)',
      type: 'number',
      defaultValue: 0,
      min: 0,
      max: 100000,
    },
    {
      id: 'targetHeight',
      label: 'Target Height (0 to skip)',
      type: 'number',
      defaultValue: 0,
      min: 0,
      max: 100000,
    },
  ],
  run(input: string, options: ToolOptionValues): ToolRunResult {
    try {
      const trimmed = input.trim();
      if (!trimmed) {
        return { output: '', error: 'Please enter dimensions or a ratio (e.g. 1920x1080 or 16:9).' };
      }

      const match = trimmed.match(/^(\d+(?:\.\d+)?)\s*(?:x|:|\/|,|\s)\s*(\d+(?:\.\d+)?)$/i);
      if (!match) {
        return {
          output: '',
          error: 'Invalid format. Enter two positive numbers separated by x, :, /, comma, or space (e.g. 1920x1080).',
        };
      }

      const w = Number(match[1]);
      const h = Number(match[2]);

      if (Number.isNaN(w) || Number.isNaN(h) || w <= 0 || h <= 0) {
        return { output: '', error: 'Both width and height must be greater than 0.' };
      }

      const scale = Number.isInteger(w) && Number.isInteger(h) ? 1 : 1000;
      const intW = Math.round(w * scale);
      const intH = Math.round(h * scale);
      const divisor = gcd(intW, intH);
      const simpW = intW / divisor;
      const simpH = intH / divisor;

      const decimalRatio = Math.round((w / h) * 10000) / 10000;
      const lines: string[] = [
        `Simplified Ratio: ${simpW}:${simpH}`,
        `Decimal Ratio: ${decimalRatio}`,
        `CSS: aspect-ratio: ${simpW} / ${simpH};`,
      ];

      const targetWidth = Number(options.targetWidth ?? 0);
      const targetHeight = Number(options.targetHeight ?? 0);

      if (Number.isNaN(targetWidth) || targetWidth < 0 || Number.isNaN(targetHeight) || targetHeight < 0) {
        return { output: '', error: 'Target width and height must be 0 or greater.' };
      }

      if (targetWidth > 0) {
        const computedH = (targetWidth * h) / w;
        const roundedH = Math.round(computedH);
        lines.push(`At width ${targetWidth}: ${targetWidth} x ${roundedH} (exact height: ${Math.round(computedH * 100) / 100})`);
      }

      if (targetHeight > 0) {
        const computedW = (targetHeight * w) / h;
        const roundedW = Math.round(computedW);
        lines.push(`At height ${targetHeight}: ${roundedW} x ${targetHeight} (exact width: ${Math.round(computedW * 100) / 100})`);
      }

      return {
        output: lines.join('\n'),
        info: `${simpW}:${simpH}`,
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to calculate aspect ratio.',
      };
    }
  },
};

export default aspectRatio;
