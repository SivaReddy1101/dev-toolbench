import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'css-gradient',
  name: 'CSS Gradient Generator',
  category: 'CSS & Colour',
  description:
    'Design a linear, radial or conic gradient by eye: pick colours, drag stops along the bar, turn the angle dial or move the centre, start from a preset or a random one, paste an existing gradient, and copy the CSS or Tailwind class.',
  keywords: ['CSS Gradient Maker', 'css gradient generator', 'css', 'gradient', 'linear', 'radial', 'conic', 'background', 'colour', 'color', 'tailwind'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/GradientView'),
};

export default tool;
