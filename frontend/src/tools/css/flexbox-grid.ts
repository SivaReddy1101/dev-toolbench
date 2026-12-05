import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'flexbox-grid',
  name: 'Flexbox & Grid Playground',
  category: 'CSS & Colour',
  description:
    'Build a Flexbox or CSS Grid layout with a live preview: change direction, wrapping, alignment, columns, rows and gaps, click a box to change just that item, start from common layouts, and copy the CSS and HTML.',
  keywords: ['CSS Flexbox & Grid Layout Maker', 'flexbox & grid css generator', 'css', 'flexbox', 'flex', 'grid', 'layout', 'container', 'justify-content', 'align-items', 'grid-template-columns', 'playground'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/FlexGridView'),
};

export default tool;
