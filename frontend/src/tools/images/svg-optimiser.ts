import { optimize, type Config, type PluginConfig } from 'svgo/browser';
import type { TextToolDefinition, ToolOptionValues, ToolRunResult } from '../types';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(2)} KB`;
}

const tool: TextToolDefinition = {
  id: 'svg-optimiser',
  name: 'SVG Optimiser',
  category: 'Images',
  description: 'Minify and optimise SVG markup locally using SVGO.',
  keywords: ['Shrink SVG Files', 'svg optimiser', 'svg', 'svgo', 'optimise', 'optimize', 'minify', 'vector', 'compress'],
  kind: 'text',
  inputLabel: 'SVG Input',
  outputLabel: 'Optimised SVG',
  inputPlaceholder: 'Paste SVG markup here (<svg ...>...</svg>)',
  outputPlaceholder: 'Optimised SVG will appear here...',
  options: [
    {
      id: 'multipass',
      label: 'Multipass',
      type: 'boolean',
      defaultValue: true,
    },
    {
      id: 'removeViewBox',
      label: 'Remove viewBox',
      type: 'boolean',
      defaultValue: false,
    },
    {
      id: 'removeDimensions',
      label: 'Remove width/height',
      type: 'boolean',
      defaultValue: false,
    },
    {
      id: 'pretty',
      label: 'Pretty-print',
      type: 'boolean',
      defaultValue: false,
    },
    {
      id: 'floatPrecision',
      label: 'Float precision',
      type: 'number',
      defaultValue: 3,
      min: 0,
      max: 8,
      step: 1,
    },
  ],
  run(input: string, options: ToolOptionValues): ToolRunResult {
    const trimmed = input.trim();
    if (!trimmed) {
      return { output: '' };
    }

    if (!/<svg[\s>]/i.test(trimmed)) {
      return {
        output: '',
        error: 'Input must contain a valid <svg> root element.',
      };
    }

    try {
      const floatPrecision =
        typeof options.floatPrecision === 'number' && Number.isFinite(options.floatPrecision)
          ? Math.max(0, Math.min(8, Math.round(options.floatPrecision)))
          : 3;

      const plugins: PluginConfig[] = [
        {
          name: 'preset-default',
          params: {
            floatPrecision,
          },
        },
      ];

      if (Boolean(options.removeViewBox)) {
        plugins.push('removeViewBox');
      }
      if (Boolean(options.removeDimensions)) {
        plugins.push('removeDimensions');
      }

      const config: Config = {
        multipass: Boolean(options.multipass ?? true),
        plugins,
        js2svg: {
          pretty: Boolean(options.pretty),
          indent: 2,
        },
      };

      const result = optimize(trimmed, config);
      const output = result.data;

      const encoder = new TextEncoder();
      const inputBytes = encoder.encode(trimmed).length;
      const outputBytes = encoder.encode(output).length;
      const savedBytes = inputBytes - outputBytes;
      const pct = inputBytes > 0 ? ((savedBytes / inputBytes) * 100).toFixed(1) : '0.0';

      return {
        output,
        info: `${formatBytes(inputBytes)} -> ${formatBytes(outputBytes)} (${pct}% saved)`,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to optimise SVG.';
      return {
        output: '',
        error: `Could not optimise SVG: ${message}`,
      };
    }
  },
};

export default tool;
