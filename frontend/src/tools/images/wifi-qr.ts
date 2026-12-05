import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'wifi-qr',
  name: 'Wi-Fi QR Code Generator',
  category: 'Barcodes, QR & Labels',
  description: 'Make a QR code that joins a Wi-Fi network when scanned with a phone camera (WPA/WPA2/WPA3, WEP, open or hidden networks). Print it for guests.',
  keywords: ['Wi-Fi QR Code Maker', 'wifi qr code generator', 'wifi', 'wi-fi', 'qr', 'wpa', 'guest network', 'password'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/WifiQrView'),
};

export default tool;
