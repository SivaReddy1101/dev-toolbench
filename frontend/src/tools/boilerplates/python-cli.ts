import { createElement } from 'react';
import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'boilerplate-python-cli',
  name: 'Python CLI / Package Boilerplate',
  category: 'Tech Stack Boilerplates',
  description: 'Multi-file Python pyproject.toml CLI package starter with argparse and pytest.',
  keywords: ['boilerplate', 'starter', 'template', 'python', 'cli', 'pyproject', 'package'],
  kind: 'custom',
  options: [],
  component: async () => {
    const { default: BoilerplateView } = await import('../../components/custom/BoilerplateView');
    return { default: () => createElement(BoilerplateView, { defaultStack: 'python-cli' }) };
  },
};

export default tool;
