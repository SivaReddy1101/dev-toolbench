import { createElement } from 'react';
import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'boilerplate-nextjs',
  name: 'Next.js (App Router) Boilerplate',
  category: 'Tech Stack Boilerplates',
  description: 'Multi-file Next.js App Router + TypeScript + API route starter project with ZIP download.',
  keywords: ['boilerplate', 'starter', 'template', 'nextjs', 'next', 'react', 'app router', 'scaffold'],
  kind: 'custom',
  options: [],
  component: async () => {
    const { default: BoilerplateView } = await import('../../components/custom/BoilerplateView');
    return { default: () => createElement(BoilerplateView, { defaultStack: 'nextjs' }) };
  },
};

export default tool;
