import type { CustomToolDefinition } from '../types';

const regexReplaceGeneratorTool: CustomToolDefinition = {
  id: 'regex-replace-generator',
  name: 'Regex Find & Replace Generator',
  category: 'Regex',
  description:
    'Generate Find & Replace regular expressions from Input → Expected Output examples, ready for Notepad++, VS Code, JavaScript, and Python.',
  keywords: [
    'regex',
    'find and replace',
    'notepad++',
    'npp',
    'capture group',
    'transform',
    'examples',
    'replace',
    'pcre',
  ],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/RegexReplaceGenView'),
};

export default regexReplaceGeneratorTool;
