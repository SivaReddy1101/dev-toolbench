import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'barcode-scanner',
  name: 'QR & Barcode Scanner',
  category: 'Barcodes, QR & Labels',
  description: 'Read QR codes and barcodes (Data Matrix, PDF417, Aztec, Code 128, EAN/UPC…) from an image, a pasted screenshot or the camera. Works offline.',
  keywords: ['QR & Barcode Scanner (image, paste or camera)', 'qr reader', 'qr scanner', 'barcode reader', 'decode qr', 'scan barcode', 'data matrix'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/BarcodeScannerView'),
};

export default tool;
