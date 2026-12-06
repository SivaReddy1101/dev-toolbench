import { createElement } from 'react';
import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'boilerplate-rust',
  name: 'Rust Cargo Boilerplate',
  category: 'Tech Stack Boilerplates',
  description: 'Multi-file Rust Cargo starter with Cargo.toml, src/main.rs, unit tests, and Dockerfile.',
  keywords: ['boilerplate', 'starter', 'template', 'rust', 'cargo', 'cli'],
  kind: 'custom',
  options: [],
  component: async () => {
    const { default: BoilerplateView } = await import('../../components/custom/BoilerplateView');
    return { default: () => createElement(BoilerplateView, { defaultStack: 'rust' }) };
  },
};

export default tool;
