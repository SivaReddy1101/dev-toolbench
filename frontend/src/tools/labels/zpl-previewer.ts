import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'zpl-previewer',
  name: 'Label Printer Preview (ZPL)',
  category: 'Labels & ZPL',
  description:
    'Offline Zebra ZPL label previewer with 6/8/12/24 dpmm scaling, templates, and {var} substitution.',
  keywords: ['zpl label previewer', 'zpl', 'zebra', 'label', 'shipping', 'barcode', 'printer', 'dpmm', 'thermal'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/ZplPreviewerView'),
};

export default tool;
