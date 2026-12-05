import type { TextToolDefinition, ToolOptionValues, ToolRunResult } from '../types';

const boxShadow: TextToolDefinition = {
  id: 'box-shadow',
  name: 'CSS Box Shadow Generator',
  category: 'CSS & Colour',
  description: 'Generate CSS box-shadow declarations with customizable offset, blur, spread, colour, and inset.',
  keywords: ['CSS Shadow Maker', 'css box shadow generator', 'css', 'box-shadow', 'shadow', 'elevation', 'drop shadow'],
  kind: 'text',
  generatorMode: true,
  allowSwap: false,
  inputLabel: 'Optional Selector',
  inputPlaceholder: '.card (leave empty for property only)',
  outputLabel: 'Generated CSS',
  options: [
    {
      id: 'offsetX',
      label: 'Horizontal Offset (px)',
      type: 'number',
      defaultValue: 0,
      min: -200,
      max: 200,
    },
    {
      id: 'offsetY',
      label: 'Vertical Offset (px)',
      type: 'number',
      defaultValue: 10,
      min: -200,
      max: 200,
    },
    {
      id: 'blur',
      label: 'Blur Radius (px)',
      type: 'number',
      defaultValue: 25,
      min: 0,
      max: 200,
    },
    {
      id: 'spread',
      label: 'Spread Radius (px)',
      type: 'number',
      defaultValue: -5,
      min: -200,
      max: 200,
    },
    {
      id: 'color',
      label: 'Shadow Colour',
      type: 'text',
      defaultValue: 'rgba(0, 0, 0, 0.25)',
      placeholder: 'rgba(0, 0, 0, 0.25)',
    },
    {
      id: 'inset',
      label: 'Inset Shadow',
      type: 'boolean',
      defaultValue: false,
    },
    {
      id: 'layered',
      label: 'Add Soft Ambient Layer',
      type: 'boolean',
      defaultValue: false,
    },
  ],
  run(input: string, options: ToolOptionValues): ToolRunResult {
    try {
      const offsetX = Number(options.offsetX ?? 0);
      const offsetY = Number(options.offsetY ?? 10);
      const blur = Number(options.blur ?? 25);
      const spread = Number(options.spread ?? -5);
      const color = String(options.color ?? '').trim();
      const inset = Boolean(options.inset ?? false);
      const layered = Boolean(options.layered ?? false);

      if ([offsetX, offsetY, blur, spread].some((n) => Number.isNaN(n))) {
        return { output: '', error: 'Offset, blur, and spread values must be valid numbers.' };
      }
      if (blur < 0) {
        return { output: '', error: 'Blur radius must be 0 or greater.' };
      }
      if (!color || /[;{}]/.test(color)) {
        return { output: '', error: 'Please provide a valid shadow colour.' };
      }

      const prefix = inset ? 'inset ' : '';
      const primary = `${prefix}${offsetX}px ${offsetY}px ${blur}px ${spread}px ${color}`;
      const layers = [primary];

      if (layered) {
        const ambientY = Math.round(offsetY * 0.4);
        const ambientBlur = Math.max(2, Math.round(blur * 0.4));
        layers.push(`${prefix}${Math.round(offsetX * 0.4)}px ${ambientY}px ${ambientBlur}px ${spread}px ${color}`);
      }

      const declaration = `box-shadow: ${layers.join(',\n  ')};`;
      const selector = input.trim();
      if (selector) {
        if (/[{}]/.test(selector)) {
          return { output: '', error: 'Selector must not contain braces.' };
        }
        return {
          output: `${selector} {\n  ${declaration.replace(/\n  /g, '\n    ')}\n}`,
          info: `${layers.length} shadow layer${layers.length > 1 ? 's' : ''}`,
          preview: { kind: 'box', style: { boxShadow: layers.join(', ') }, text: 'Preview box' },
        };
      }

      return {
        output: declaration,
        info: `${layers.length} shadow layer${layers.length > 1 ? 's' : ''}`,
        preview: { kind: 'box', style: { boxShadow: layers.join(', ') }, text: 'Preview box' },
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to generate box-shadow CSS.',
      };
    }
  },
};

export default boxShadow;
