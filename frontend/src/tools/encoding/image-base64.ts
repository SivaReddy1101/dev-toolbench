import type { CustomToolDefinition } from '../types';

const imageBase64Tool: CustomToolDefinition = {
  id: 'image-base64',
  name: 'Image ↔ Base64',
  category: 'Encoding & Decoding',
  description: 'Convert images to Base64 data URLs or preview Base64 strings as images.',
  keywords: ['image', 'base64', 'dataurl', 'png', 'svg', 'preview'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/ImageBase64View'),
};

export default imageBase64Tool;
