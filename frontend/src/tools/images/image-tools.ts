import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'image-tools',
  name: 'Resize / Convert Images (PNG, JPG, WebP)',
  category: 'Images & Visuals',
  description:
    'Resize images, convert PNG/JPEG/WebP, extract dominant colours, and preview colour-blindness filters.',
  keywords: ['image resize, convert & palette', 
    'image',
    'resize',
    'convert',
    'png',
    'jpeg',
    'webp',
    'palette',
    'colors',
    'colours',
    'colorblind',
    'protanopia',
    'deuteranopia',
    'tritanopia',
  ],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/ImageToolsView'),
};

export default tool;
