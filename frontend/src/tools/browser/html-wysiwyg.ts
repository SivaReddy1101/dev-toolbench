import type { CustomToolDefinition } from '../types';

const tool: CustomToolDefinition = {
  id: 'html-wysiwyg',
  name: 'Rich Text → HTML Editor (WYSIWYG)',
  category: 'Browser & Device',
  description: 'Write formatted text with a toolbar (headings, bold, lists, links, tables) and get clean HTML, or paste HTML to edit it visually.',
  keywords: ['html wysiwyg editor', 'wysiwyg', 'rich text', 'html editor', 'contenteditable', 'email html'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/WysiwygView'),
};

export default tool;
