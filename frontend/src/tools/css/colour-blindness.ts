import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'colour-blindness',
  name: 'Colour Blindness Simulator',
  category: 'CSS & Colour',
  description:
    'See your palette as people with protanopia, deuteranopia, tritanopia and achromatopsia see it, as swatches and as a chart, and find out which colours become hard to tell apart.',
  keywords: ['Check Colours for Colour-Blind Users', 'colour-blindness simulator (colours)', 'colour blind', 'color blind', 'color blindness', 'accessibility', 'a11y', 'protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia', 'palette', 'chart colours'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/ColourBlindnessView'),
};

export default tool;
