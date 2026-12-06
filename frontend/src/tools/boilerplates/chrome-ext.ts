import { createElement } from 'react';
import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'boilerplate-chrome-ext',
  name: 'Chrome Extension (MV3) Boilerplate',
  category: 'Tech Stack Boilerplates',
  description: 'Multi-file Chrome Extension Manifest V3 starter with popup, service worker, and ZIP download.',
  keywords: ['boilerplate', 'starter', 'template', 'chrome', 'extension', 'mv3', 'manifest'],
  kind: 'custom',
  options: [],
  component: async () => {
    const { default: BoilerplateView } = await import('../../components/custom/BoilerplateView');
    return { default: () => createElement(BoilerplateView, { defaultStack: 'chrome-ext' }) };
  },
};

export default tool;
