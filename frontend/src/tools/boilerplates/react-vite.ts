import { createElement } from 'react';
import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'boilerplate-react-vite',
  name: 'React + Vite + TS Boilerplate',
  category: 'Tech Stack Boilerplates',
  description: 'Multi-file React 19 + Vite + TypeScript + Vitest starter project with ZIP download.',
  keywords: ['boilerplate', 'starter', 'template', 'react', 'vite', 'typescript', 'spa', 'scaffold'],
  kind: 'custom',
  options: [],
  component: async () => {
    const { default: BoilerplateView } = await import('../../components/custom/BoilerplateView');
    return { default: () => createElement(BoilerplateView, { defaultStack: 'react-vite' }) };
  },
};

export default tool;
