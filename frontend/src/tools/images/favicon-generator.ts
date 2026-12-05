import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'favicon-generator',
  name: 'Favicon Generator',
  category: 'SEO & Website',
  description: 'Make favicon.ico (16/32/48), PNG icons up to 512, apple-touch-icon and site.webmanifest from an image or a letter or emoji, with the HTML tags to paste. Download all as ZIP.',
  keywords: ['Favicon Generator (ICO, PNG, Apple, manifest)', 'favicon', 'ico', 'apple touch icon', 'web manifest', 'site icon', 'pwa icon'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/FaviconView'),
};

export default tool;
