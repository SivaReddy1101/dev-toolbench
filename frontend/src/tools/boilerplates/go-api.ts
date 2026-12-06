import { createElement } from 'react';
import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'boilerplate-go-api',
  name: 'Go REST API Boilerplate',
  category: 'Tech Stack Boilerplates',
  description: 'Multi-file Go net/http REST API starter with go.mod, unit test, and Dockerfile.',
  keywords: ['boilerplate', 'starter', 'template', 'go', 'golang', 'api', 'http'],
  kind: 'custom',
  options: [],
  component: async () => {
    const { default: BoilerplateView } = await import('../../components/custom/BoilerplateView');
    return { default: () => createElement(BoilerplateView, { defaultStack: 'go-api' }) };
  },
};

export default tool;
