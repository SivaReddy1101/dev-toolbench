import type { TextToolDefinition, ToolOptionValues, ToolRunResult } from '../types';

const flexboxGrid: TextToolDefinition = {
  id: 'flexbox-grid',
  name: 'CSS Flexbox & Grid Layout Maker',
  category: 'CSS & Colour',
  description: 'Generate Flexbox or CSS Grid container and item CSS rules.',
  keywords: ['flexbox & grid css generator', 'css', 'flexbox', 'flex', 'grid', 'layout', 'container'],
  kind: 'text',
  generatorMode: true,
  allowSwap: false,
  inputLabel: 'Optional Container Selector',
  inputPlaceholder: '.container (default)',
  outputLabel: 'Generated CSS',
  options: [
    {
      id: 'layout',
      label: 'Layout Mode',
      type: 'select',
      defaultValue: 'flex',
      choices: [
        { value: 'flex', label: 'Flexbox' },
        { value: 'grid', label: 'CSS Grid' },
      ],
    },
    {
      id: 'flexDirection',
      label: 'Flex Direction',
      type: 'select',
      defaultValue: 'row',
      choices: [
        { value: 'row', label: 'row' },
        { value: 'row-reverse', label: 'row-reverse' },
        { value: 'column', label: 'column' },
        { value: 'column-reverse', label: 'column-reverse' },
      ],
    },
    {
      id: 'justifyContent',
      label: 'Justify Content',
      type: 'select',
      defaultValue: 'center',
      choices: [
        { value: 'flex-start', label: 'flex-start' },
        { value: 'center', label: 'center' },
        { value: 'flex-end', label: 'flex-end' },
        { value: 'space-between', label: 'space-between' },
        { value: 'space-around', label: 'space-around' },
        { value: 'space-evenly', label: 'space-evenly' },
      ],
    },
    {
      id: 'alignItems',
      label: 'Align Items',
      type: 'select',
      defaultValue: 'center',
      choices: [
        { value: 'stretch', label: 'stretch' },
        { value: 'flex-start', label: 'flex-start' },
        { value: 'center', label: 'center' },
        { value: 'flex-end', label: 'flex-end' },
        { value: 'baseline', label: 'baseline' },
      ],
    },
    {
      id: 'flexWrap',
      label: 'Flex Wrap',
      type: 'select',
      defaultValue: 'wrap',
      choices: [
        { value: 'nowrap', label: 'nowrap' },
        { value: 'wrap', label: 'wrap' },
        { value: 'wrap-reverse', label: 'wrap-reverse' },
      ],
    },
    {
      id: 'gridColumns',
      label: 'Grid Template Columns',
      type: 'text',
      defaultValue: 'repeat(3, minmax(0, 1fr))',
      placeholder: 'repeat(3, minmax(0, 1fr))',
    },
    {
      id: 'gridRows',
      label: 'Grid Template Rows',
      type: 'text',
      defaultValue: 'auto',
      placeholder: 'auto',
    },
    {
      id: 'gap',
      label: 'Gap',
      type: 'text',
      defaultValue: '16px',
      placeholder: '16px',
    },
    {
      id: 'includeItem',
      label: 'Include Child Item Rule',
      type: 'boolean',
      defaultValue: true,
    },
  ],
  run(input: string, options: ToolOptionValues): ToolRunResult {
    try {
      const selector = input.trim() || '.container';
      if (/[{}]/.test(selector)) {
        return { output: '', error: 'Container selector must not contain braces.' };
      }

      const layout = String(options.layout ?? 'flex');
      const gap = String(options.gap ?? '16px').trim();
      const includeItem = Boolean(options.includeItem ?? true);

      if (/[;{}]/.test(gap)) {
        return { output: '', error: 'Gap value contains invalid characters.' };
      }

      const containerProps: string[] = [];

      if (layout === 'grid') {
        const gridColumns = String(options.gridColumns ?? 'repeat(3, minmax(0, 1fr))').trim();
        const gridRows = String(options.gridRows ?? 'auto').trim();
        if (!gridColumns || /[;{}]/.test(gridColumns)) {
          return { output: '', error: 'Please provide a valid grid-template-columns value.' };
        }
        if (/[;{}]/.test(gridRows)) {
          return { output: '', error: 'grid-template-rows contains invalid characters.' };
        }
        containerProps.push('display: grid;');
        containerProps.push(`grid-template-columns: ${gridColumns};`);
        if (gridRows && gridRows !== 'auto') {
          containerProps.push(`grid-template-rows: ${gridRows};`);
        }
        containerProps.push(`justify-items: ${String(options.justifyContent ?? 'center')};`);
        containerProps.push(`align-items: ${String(options.alignItems ?? 'center')};`);
      } else {
        containerProps.push('display: flex;');
        containerProps.push(`flex-direction: ${String(options.flexDirection ?? 'row')};`);
        containerProps.push(`flex-wrap: ${String(options.flexWrap ?? 'wrap')};`);
        containerProps.push(`justify-content: ${String(options.justifyContent ?? 'center')};`);
        containerProps.push(`align-items: ${String(options.alignItems ?? 'center')};`);
      }

      if (gap) {
        containerProps.push(`gap: ${gap};`);
      }

      const blocks: string[] = [
        `${selector} {\n  ${containerProps.join('\n  ')}\n}`,
      ];

      if (includeItem) {
        const itemProps =
          layout === 'grid'
            ? ['grid-column: span 1;', 'grid-row: span 1;']
            : ['flex: 1 1 0%;'];
        blocks.push(`${selector} > .item {\n  ${itemProps.join('\n  ')}\n}`);
      }

      return {
        output: blocks.join('\n\n'),
        info: `${layout === 'grid' ? 'CSS Grid' : 'Flexbox'} layout generated`,
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to generate layout CSS.',
      };
    }
  },
};

export default flexboxGrid;
