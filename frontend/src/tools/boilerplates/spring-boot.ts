import { createElement } from 'react';
import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'boilerplate-spring-boot',
  name: 'Java Spring Boot Boilerplate',
  category: 'Tech Stack Boilerplates',
  description: 'Multi-file Spring Boot 3 + Maven (pom.xml) REST controller starter with ZIP download.',
  keywords: ['boilerplate', 'starter', 'template', 'java', 'spring', 'spring boot', 'maven'],
  kind: 'custom',
  options: [],
  component: async () => {
    const { default: BoilerplateView } = await import('../../components/custom/BoilerplateView');
    return { default: () => createElement(BoilerplateView, { defaultStack: 'spring-boot' }) };
  },
};

export default tool;
