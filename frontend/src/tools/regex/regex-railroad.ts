import type { CustomToolDefinition } from '../types';

const regexRailroadTool: CustomToolDefinition = {
  id: 'regex-railroad',
  name: 'Regex as a Diagram',
  category: 'Regex',
  description:
    'Visualize regular expressions as interactive SVG railroad diagrams (sequences, alternations, quantifiers, groups, and character classes).',
  keywords: ['regex railroad diagram', 'regex', 'regexp', 'railroad', 'diagram', 'svg', 'visualize', 'ast', 'parser'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/RegexRailroadView'),
};

export default regexRailroadTool;
