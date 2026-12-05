import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'colour-picker',
  name: 'Colour Picker & Eyedropper',
  category: 'CSS & Colour',
  description: 'Pick a colour from anywhere on screen (eyedropper) or from an image, see it as HEX, RGB, HSL and CMYK, and extract the main colours of a picture with their percentages.',
  keywords: ['Colour Picker, Eyedropper & Image Palette', 'eyedropper', 'color picker', 'colour picker', 'palette from image', 'dominant colors', 'extract colours', 'hex'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/ColourPickerView'),
};

export default tool;
