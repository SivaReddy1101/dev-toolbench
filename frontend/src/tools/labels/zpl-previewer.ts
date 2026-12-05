import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'zpl-previewer',
  name: 'Label Code Editor (ZPL, EPL, TSPL)',
  category: 'Barcodes, QR & Labels',
  description:
    'Write or paste Zebra ZPL, EPL2 or TSC TSPL label code and see it as it will print. Each language has its own examples, command help and reference. Convert between them only when you choose to, fill {variables} from CSV, and print.',
  keywords: ['Label Code Editor & Preview (ZPL, EPL, TSPL): convert, batch, print', 'zpl label previewer', 'zpl', 'epl', 'epl2', 'tspl', 'tsc', 'zebra', 'eltron', 'label', 'shipping', 'barcode', 'printer', 'dpmm', 'thermal', 'labelary', 'convert zpl to tspl', 'convert epl to zpl'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/ZplPreviewerView'),
};

export default tool;
