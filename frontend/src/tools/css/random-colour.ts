import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'random-colour',
  name: 'Random Colour Generator',
  category: 'CSS & Colour',
  description:
    'Random colours that go together: choose how many, how they relate (neighbours, opposites, one hue…) and the tone (vibrant, pastel, muted, dark). Press Space for a new set; click any value to copy HEX, RGB, HSL, HSV or CMYK.',
  keywords: ['Random Colour Picker', 'random harmonious colour generator', 'random', 'colour', 'color', 'harmony', 'hex', 'rgb', 'hsl', 'palette', 'pastel', 'random color'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/RandomColourView'),
};

export default tool;
