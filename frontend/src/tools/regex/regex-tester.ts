import type { CustomToolDefinition } from '../types';
import { REGEX_REFERENCE } from '../../data/references';

const regexTesterTool: CustomToolDefinition = {
  id: 'regex-tester',
  name: 'Regex Tester',
  category: 'Regex',
  description: 'Test regular expressions with match groups and live replace.',
  keywords: ['Regex Tester (Match & Replace)', 'regex tester', 'regex', 'regexp', 'match', 'replace', 'groups', 'test'],
  kind: 'custom',
  reference: REGEX_REFERENCE,
  options: [],
  component: () => import('../../components/custom/RegexTesterView'),
};

export default regexTesterTool;
