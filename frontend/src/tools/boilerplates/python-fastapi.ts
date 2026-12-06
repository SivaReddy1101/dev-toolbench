import { createElement } from 'react';
import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'boilerplate-python-fastapi',
  name: 'Python FastAPI Boilerplate',
  category: 'Tech Stack Boilerplates',
  description: 'Multi-file Python FastAPI + Pydantic + Pytest + Dockerfile starter project with ZIP download.',
  keywords: ['boilerplate', 'starter', 'template', 'python', 'fastapi', 'uvicorn', 'pytest', 'api'],
  kind: 'custom',
  options: [],
  component: async () => {
    const { default: BoilerplateView } = await import('../../components/custom/BoilerplateView');
    return { default: () => createElement(BoilerplateView, { defaultStack: 'python-fastapi' }) };
  },
};

export default tool;
