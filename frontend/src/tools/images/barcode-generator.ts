import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'barcode-generator',
  name: 'Barcode Generator',
  category: 'Barcodes, QR & Labels',
  description: 'Make 45+ barcode types (Code 128, EAN/UPC, GS1-128, SSCC, ITF-14, QR, Data Matrix, PDF417, Aztec, MaxiCode, postal…) with size, quiet zone, rotation, colour and text options, PNG/SVG download, a fact sheet and ready-to-print ZPL.',
  keywords: ['Barcode Maker', 'barcode generator', 'gs1', 'sscc', 'itf-14', 'upc', 'codabar', 'maxicode', 'micro qr', 'pharmacode', 'postal', 'svg', 'labelary', 'barcode', 'code128', 'ean13', 'code39', 'qr', 'datamatrix', 'pdf417', 'aztec', 'bwip'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/BarcodeGeneratorView'),
};

export default tool;
