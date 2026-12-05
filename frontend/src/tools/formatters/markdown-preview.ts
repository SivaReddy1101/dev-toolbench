import type { CustomToolDefinition } from '../types';

const markdownPreviewTool: CustomToolDefinition = {
  id: 'markdown-preview',
  name: 'Markdown Preview',
  category: 'Formatters',
  description: 'Live side-by-side Markdown editor and HTML preview.',
  keywords: ['markdown', 'md', 'preview', 'html', 'render'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/MarkdownPreviewView'),
};

export default markdownPreviewTool;
