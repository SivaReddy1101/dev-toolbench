import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'symbol-picker',
  name: 'Symbol Picker',
  category: 'Characters & Symbols',
  description:
    'Copy bullets and dots, check marks, arrows, dashes, smart quotes, invisible spaces, currency, maths, fractions, superscripts, box drawing, keyboard keys and Greek letters. Shows each symbol’s HTML, CSS, JS, URL and UTF-8 codes.',
  keywords: ['Special Characters & Symbols (• ✓ → – © ₹)', 'special characters', 'symbols', 'bullet point', 'dot', 'tick', 'check mark', 'arrow', 'em dash', 'en dash', 'copy paste symbols', 'nbsp', 'zero width space', 'superscript', 'degree', 'copyright', 'rupee'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/SymbolPickerView'),
};

export default tool;
