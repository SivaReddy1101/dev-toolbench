import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'palette-generator',
  name: 'Colour Palette Generator',
  category: 'CSS & Colour',
  description:
    'Press Space for new five-colour palettes and lock the colours you like, or start from one colour to see matching colours (complementary, analogous, triadic…) and a 50–950 tint and shade scale. Export as CSS variables, SCSS, Tailwind or JSON.',
  keywords: ['Colour Palette from One Colour', 'colour palette generator', 'palette', 'colour', 'color', 'scheme', 'complementary', 'analogous', 'triadic', 'tints', 'shades', 'tailwind', 'design system'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/PaletteView'),
};

export default tool;
