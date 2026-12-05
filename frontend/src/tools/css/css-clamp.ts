import type { TextToolDefinition, ToolOptionValues, ToolRunResult } from '../types';

function roundTo(val: number, decimals = 4): string {
  const factor = Math.pow(10, decimals);
  const rounded = Math.round(val * factor) / factor;
  return String(rounded);
}

const cssClamp: TextToolDefinition = {
  id: 'css-clamp',
  name: 'CSS Clamp Calculator',
  category: 'CSS & Colour',
  description: 'Calculate fluid CSS clamp() values from min/max font sizes and viewport widths.',
  keywords: ['Responsive Font Size (CSS clamp)', 'css clamp() fluid typography', 'css', 'clamp', 'fluid', 'typography', 'responsive', 'viewport', 'rem', 'vw'],
  kind: 'text',
  inputMode: 'line',
  generatorMode: true,
  allowSwap: false,
  inputLabel: 'Optional CSS Property',
  inputPlaceholder: 'font-size (default)',
  outputLabel: 'Generated clamp() CSS',
  options: [
    {
      id: 'minFontPx',
      label: 'Min Font Size (px)',
      type: 'number',
      defaultValue: 16,
      min: 1,
      max: 500,
    },
    {
      id: 'maxFontPx',
      label: 'Max Font Size (px)',
      type: 'number',
      defaultValue: 32,
      min: 1,
      max: 500,
    },
    {
      id: 'minViewportPx',
      label: 'Min Viewport Width (px)',
      type: 'number',
      defaultValue: 320,
      min: 1,
      max: 10000,
    },
    {
      id: 'maxViewportPx',
      label: 'Max Viewport Width (px)',
      type: 'number',
      defaultValue: 1280,
      min: 1,
      max: 10000,
    },
    {
      id: 'rootFontPx',
      label: 'Root Font Size (px)',
      type: 'number',
      defaultValue: 16,
      min: 1,
      max: 100,
    },
    {
      id: 'unit',
      label: 'Output Unit',
      type: 'select',
      defaultValue: 'rem',
      choices: [
        { value: 'rem', label: 'rem + vw' },
        { value: 'px', label: 'px + vw' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues): ToolRunResult {
    try {
      const minFontPx = Number(options.minFontPx ?? 16);
      const maxFontPx = Number(options.maxFontPx ?? 32);
      const minViewportPx = Number(options.minViewportPx ?? 320);
      const maxViewportPx = Number(options.maxViewportPx ?? 1280);
      const rootFontPx = Number(options.rootFontPx ?? 16);
      const unit = String(options.unit ?? 'rem');

      if ([minFontPx, maxFontPx, minViewportPx, maxViewportPx, rootFontPx].some((n) => Number.isNaN(n) || n <= 0)) {
        return { output: '', error: 'All font sizes, viewport widths, and root font size must be positive numbers.' };
      }
      if (minViewportPx >= maxViewportPx) {
        return { output: '', error: 'Max viewport width must be greater than min viewport width.' };
      }
      if (minFontPx > maxFontPx) {
        return { output: '', error: 'Max font size must be greater than or equal to min font size.' };
      }

      const property = input.trim() || 'font-size';
      if (/[;{}]/.test(property)) {
        return { output: '', error: 'CSS property name contains invalid characters.' };
      }

      const slope = (maxFontPx - minFontPx) / (maxViewportPx - minViewportPx);
      const yAxisIntersectionPx = -minViewportPx * slope + minFontPx;
      const vwPart = `${roundTo(slope * 100)}vw`;

      let minStr: string;
      let maxStr: string;
      let interceptStr: string;

      if (unit === 'px') {
        minStr = `${roundTo(minFontPx)}px`;
        maxStr = `${roundTo(maxFontPx)}px`;
        interceptStr = `${roundTo(yAxisIntersectionPx)}px`;
      } else {
        minStr = `${roundTo(minFontPx / rootFontPx)}rem`;
        maxStr = `${roundTo(maxFontPx / rootFontPx)}rem`;
        interceptStr = `${roundTo(yAxisIntersectionPx / rootFontPx)}rem`;
      }

      const preferred =
        yAxisIntersectionPx === 0
          ? vwPart
          : `${interceptStr} + ${vwPart}`;

      const clampExpr = `clamp(${minStr}, ${preferred}, ${maxStr})`;
      const outputLines = [
        `${property}: ${clampExpr};`,
        '',
        `/* Scales linearly from ${minFontPx}px @ ${minViewportPx}px to ${maxFontPx}px @ ${maxViewportPx}px */`,
      ];

      return {
        output: outputLines.join('\n'),
        info: clampExpr,
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to calculate clamp() expression.',
      };
    }
  },
};

export default cssClamp;
