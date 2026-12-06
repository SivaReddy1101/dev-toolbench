import { createElement } from 'react';
import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'boilerplate-java-cli',
  name: 'Java 21 (Maven) Boilerplate',
  category: 'Tech Stack Boilerplates',
  description: 'Multi-file plain Java 21 + Maven (pom.xml) + JUnit 5 starter project with ZIP download.',
  keywords: ['boilerplate', 'starter', 'template', 'java', 'maven', 'junit', 'cli'],
  kind: 'custom',
  options: [],
  component: async () => {
    const { default: BoilerplateView } = await import('../../components/custom/BoilerplateView');
    return { default: () => createElement(BoilerplateView, { defaultStack: 'java-cli' }) };
  },
};

export default tool;
