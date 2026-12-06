import { createElement } from 'react';
import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'boilerplate-html',
  name: 'HTML Boilerplate',
  category: 'Tech Stack Boilerplates',
  description: 'Minimal clean HTML starter template (index.html + README) with ZIP download.',
  keywords: ['boilerplate', 'starter', 'template', 'html', 'webpage', 'minimal'],
  kind: 'custom',
  options: [],
  component: async () => {
    const { default: BoilerplateView } = await import('../../components/custom/BoilerplateView');
    return { default: () => createElement(BoilerplateView, { defaultStack: 'html-plain' }) };
  },
};

export default tool;
