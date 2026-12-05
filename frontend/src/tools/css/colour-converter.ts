import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'colour-converter',
  name: 'Colour Converter & Contrast Checker',
  category: 'CSS & Colour',
  description:
    'Paste or pick any colour and get HEX, HEX with alpha, RGB, RGBA, HSL, HSLA, HWB, HSV, CMYK, the nearest CSS name and code for Android, Swift and .NET. Set opacity, see it on light and dark, and check WCAG contrast against a background.',
  keywords: ['Colour Converter (HEX, RGB, HSL) & Contrast Check', 'colour converter & wcag contrast', 'hex to rgb', 'rgb to hex', 'rgba', 'hsla', 'hsv', 'hsb', 'hwb', 'cmyk', 'colour', 'color', 'hex', 'rgb', 'hsl', 'wcag', 'contrast', 'accessibility', 'opacity', 'alpha', 'colour name'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/ColourConverterView'),
};

export default tool;
