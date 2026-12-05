import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'label-designer',
  name: 'Label Designer',
  category: 'Barcodes, QR & Labels',
  description:
    'Design a label by dragging text, barcodes, QR and Data Matrix codes, boxes, lines, circles and images onto it, and get ZPL, EPL2 or TSPL code. Open existing label code to edit it visually, and send the result to the label previewer to fill values and print.',
  keywords: ['Label Designer (drag & drop → ZPL, EPL, TSPL)', 'label designer', 'label maker', 'zpl designer', 'drag and drop', 'zebra designer', 'bartender', 'shipping label', 'barcode label', 'epl', 'tspl', 'tsc'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/LabelDesignerView'),
};

export default tool;
