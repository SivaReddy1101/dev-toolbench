import { createElement } from 'react';
import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'boilerplate-c-cmake',
  name: 'C (CMake + Makefile) Boilerplate',
  category: 'Tech Stack Boilerplates',
  description: 'Multi-file C17 starter project with CMakeLists.txt, Makefile, src/main.c, and assert test.',
  keywords: ['boilerplate', 'starter', 'template', 'c', '.c', 'main.c', 'c program', 'c17', 'cmake', 'makefile', 'gcc'],
  kind: 'custom',
  options: [],
  component: async () => {
    const { default: BoilerplateView } = await import('../../components/custom/BoilerplateView');
    return { default: () => createElement(BoilerplateView, { defaultStack: 'c-cmake' }) };
  },
};

export default tool;
