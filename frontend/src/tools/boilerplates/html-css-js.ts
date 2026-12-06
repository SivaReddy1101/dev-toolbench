import { createElement } from 'react';
import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'boilerplate-html-css-js',
  name: 'HTML5 + CSS + JS Boilerplate',
  category: 'Tech Stack Boilerplates',
  description: 'Multi-file static web starter with semantic index.html, styles.css, app.js, and Dockerfile.',
  keywords: ['boilerplate', 'starter', 'template', 'html', 'html5', 'css', 'javascript', 'static', 'web'],
  kind: 'custom',
  options: [],
  component: async () => {
    const { default: BoilerplateView } = await import('../../components/custom/BoilerplateView');
    return { default: () => createElement(BoilerplateView, { defaultStack: 'html-css-js' }) };
  },
};

export default tool;
