import { createElement } from 'react';
import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'boilerplate-cpp-cmake',
  name: 'C++20 (CMake) Boilerplate',
  category: 'Tech Stack Boilerplates',
  description: 'Multi-file C++20 starter project with CMakeLists.txt, include/app.hpp, src/main.cpp, and tests.',
  keywords: ['boilerplate', 'starter', 'template', 'cpp', '.cpp', 'main.cpp', 'c++', 'c++20', 'cmake', 'g++'],
  kind: 'custom',
  options: [],
  component: async () => {
    const { default: BoilerplateView } = await import('../../components/custom/BoilerplateView');
    return { default: () => createElement(BoilerplateView, { defaultStack: 'cpp-cmake' }) };
  },
};

export default tool;
