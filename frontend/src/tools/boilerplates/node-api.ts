import { createElement } from 'react';
import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'boilerplate-node-api',
  name: 'Node.js + Express + TS API Boilerplate',
  category: 'Tech Stack Boilerplates',
  description: 'Multi-file Node.js + Express + TypeScript REST API starter with Vitest and Dockerfile.',
  keywords: ['boilerplate', 'starter', 'template', 'node', 'express', 'typescript', 'api', 'backend'],
  kind: 'custom',
  options: [],
  component: async () => {
    const { default: BoilerplateView } = await import('../../components/custom/BoilerplateView');
    return { default: () => createElement(BoilerplateView, { defaultStack: 'node-api' }) };
  },
};

export default tool;
