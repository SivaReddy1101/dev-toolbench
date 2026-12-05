import type { CustomToolDefinition } from '../types';

const qrGeneratorTool: CustomToolDefinition = {
  id: 'qr-generator',
  name: 'QR Code Generator',
  category: 'Barcodes, QR & Labels',
  description: 'Generate and download QR codes as PNG offline.',
  keywords: ['QR Code Maker', 'qr code generator', 'qr', 'qrcode', 'barcode', 'png', 'url'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/QrGeneratorView'),
};

export default qrGeneratorTool;
