import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'image-crop',
  name: 'Image Cropper & Rotator',
  category: 'Images',
  description: 'Drag to crop an image to a free or fixed ratio (1:1, 16:9, 4:3…), rotate by 90°, flip, and save as PNG, JPEG, WebP or BMP.',
  keywords: ['Crop, Rotate & Flip Image', 'crop image', 'rotate image', 'flip image', 'aspect ratio', 'trim picture'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/ImageCropView'),
};

export default tool;
