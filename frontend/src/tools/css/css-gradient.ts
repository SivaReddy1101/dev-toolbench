import type { TextToolDefinition, ToolOptionValues, ToolRunResult } from '../types';

function isValidCssColor(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || /[;{}]/.test(trimmed)) return false;
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(trimmed)) {
    return true;
  }
  if (/^(rgb|rgba|hsl|hsla)\([^)]+\)$/i.test(trimmed)) {
    return true;
  }
  if (/^[a-zA-Z]{2,30}$/.test(trimmed)) {
    return true;
  }
  return false;
}

const cssGradient: TextToolDefinition = {
  id: 'css-gradient',
  name: 'CSS Gradient Generator',
  category: 'CSS & Colour',
  description: 'Generate linear and radial CSS gradients with customizable colour stops and fallback.',
  keywords: ['CSS Gradient Maker', 'css gradient generator', 'css', 'gradient', 'linear', 'radial', 'background', 'colour', 'color'],
  kind: 'text',
  generatorMode: true,
  allowSwap: false,
  inputLabel: 'Optional Colour List (one per line or comma-separated)',
  inputPlaceholder: 'Leave empty to use options, or enter colours e.g. #6366f1, #ec4899, #f59e0b',
  outputLabel: 'Generated CSS',
  options: [
    {
      id: 'type',
      label: 'Gradient Type',
      type: 'select',
      defaultValue: 'linear',
      choices: [
        { value: 'linear', label: 'Linear' },
        { value: 'radial', label: 'Radial' },
      ],
    },
    {
      id: 'angle',
      label: 'Angle (deg)',
      type: 'number',
      defaultValue: 135,
      min: 0,
      max: 360,
      step: 1,
    },
    {
      id: 'shape',
      label: 'Radial Shape',
      type: 'select',
      defaultValue: 'circle',
      choices: [
        { value: 'circle', label: 'Circle' },
        { value: 'ellipse', label: 'Ellipse' },
      ],
    },
    {
      id: 'color1',
      label: 'Colour 1',
      type: 'text',
      defaultValue: '#6366f1',
      placeholder: '#6366f1',
    },
    {
      id: 'stop1',
      label: 'Stop 1 (%)',
      type: 'number',
      defaultValue: 0,
      min: 0,
      max: 100,
    },
    {
      id: 'color2',
      label: 'Colour 2',
      type: 'text',
      defaultValue: '#ec4899',
      placeholder: '#ec4899',
    },
    {
      id: 'stop2',
      label: 'Stop 2 (%)',
      type: 'number',
      defaultValue: 100,
      min: 0,
      max: 100,
    },
    {
      id: 'color3',
      label: 'Colour 3 (optional)',
      type: 'text',
      defaultValue: '',
      placeholder: '#f59e0b',
    },
    {
      id: 'stop3',
      label: 'Stop 3 (%)',
      type: 'number',
      defaultValue: 50,
      min: 0,
      max: 100,
    },
    {
      id: 'includeFallback',
      label: 'Include background-color fallback',
      type: 'boolean',
      defaultValue: true,
    },
  ],
  run(input: string, options: ToolOptionValues): ToolRunResult {
    try {
      const type = String(options.type ?? 'linear');
      const angle = Number(options.angle ?? 135);
      const shape = String(options.shape ?? 'circle');
      const includeFallback = Boolean(options.includeFallback ?? true);

      if (Number.isNaN(angle) || angle < 0 || angle > 360) {
        return { output: '', error: 'Angle must be a number between 0 and 360.' };
      }

      const stops: string[] = [];
      let fallbackColor = '';

      const trimmedInput = input.trim();
      if (trimmedInput) {
        const rawColors = trimmedInput
          .split(/[\n,]+/)
          .map((c) => c.trim())
          .filter(Boolean);

        if (rawColors.length < 2) {
          return { output: '', error: 'Please provide at least two colours when using the input box.' };
        }

        for (const color of rawColors) {
          if (!isValidCssColor(color)) {
            return { output: '', error: `Invalid CSS colour: "${color}".` };
          }
        }

        fallbackColor = rawColors[0];
        rawColors.forEach((color, idx) => {
          const pct = Math.round((idx / (rawColors.length - 1)) * 100);
          stops.push(`${color} ${pct}%`);
        });
      } else {
        const color1 = String(options.color1 ?? '').trim();
        const color2 = String(options.color2 ?? '').trim();
        const color3 = String(options.color3 ?? '').trim();
        const stop1 = Number(options.stop1 ?? 0);
        const stop2 = Number(options.stop2 ?? 100);
        const stop3 = Number(options.stop3 ?? 50);

        if (!isValidCssColor(color1)) {
          return { output: '', error: `Invalid Colour 1: "${color1}".` };
        }
        if (!isValidCssColor(color2)) {
          return { output: '', error: `Invalid Colour 2: "${color2}".` };
        }
        if (color3 && !isValidCssColor(color3)) {
          return { output: '', error: `Invalid Colour 3: "${color3}".` };
        }

        const stopEntries: Array<{ color: string; stop: number }> = [
          { color: color1, stop: stop1 },
          { color: color2, stop: stop2 },
        ];
        if (color3) {
          stopEntries.push({ color: color3, stop: stop3 });
        }
        stopEntries.sort((a, b) => a.stop - b.stop);

        for (const entry of stopEntries) {
          if (Number.isNaN(entry.stop) || entry.stop < 0 || entry.stop > 100) {
            return { output: '', error: 'Colour stop percentages must be between 0 and 100.' };
          }
          stops.push(`${entry.color} ${entry.stop}%`);
        }
        fallbackColor = color1;
      }

      const gradientFn =
        type === 'radial'
          ? `radial-gradient(${shape}, ${stops.join(', ')})`
          : `linear-gradient(${angle}deg, ${stops.join(', ')})`;

      const lines: string[] = [];
      if (includeFallback) {
        lines.push(`background-color: ${fallbackColor};`);
      }
      lines.push(`background: ${gradientFn};`);

      return {
        output: lines.join('\n'),
        info: `${type === 'radial' ? 'Radial' : 'Linear'} gradient with ${stops.length} colour stops`,
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to generate CSS gradient.',
      };
    }
  },
};

export default cssGradient;
