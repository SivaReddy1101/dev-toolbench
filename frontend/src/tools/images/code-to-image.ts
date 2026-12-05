import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'code-to-image',
  name: 'Code Screenshot Generator',
  category: 'Images',
  description: 'Render code snippets in a styled macOS window card and export as PNG.',
  keywords: ['Code Screenshot Maker', 'code to image', 'code', 'image', 'screenshot', 'carbon', 'macos', 'snippet', 'png'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/CodeToImageView'),
};

export default tool;
