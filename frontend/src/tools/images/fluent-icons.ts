import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'fluent-icons',
  name: 'Windows Fluent Icon Browser',
  category: 'Images',
  description: 'Browse the Windows icon fonts (Segoe Fluent Icons, Segoe MDL2 Assets) installed on this computer and copy each glyph as XAML, C#, HTML or CSS code.',
  keywords: ['Segoe Fluent / MDL2 Icon Browser', 'segoe mdl2', 'fluent icons', 'xaml glyph', 'fonticon', 'winui icons', 'windows icons', 'e700'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/FluentIconsView'),
};

export default tool;
