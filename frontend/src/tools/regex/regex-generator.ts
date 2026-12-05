import type { CustomToolDefinition } from '../types';

const regexGeneratorTool: CustomToolDefinition = {
  id: 'regex-generator',
  name: 'Regex Generator',
  category: 'Regex',
  description:
    'Create a regular expression without writing one: give example values (and ones that must not match) and pick a suggested pattern, or build it step by step from plain-English parts. Explains the result, tests it, and gives code for JavaScript, Python, Java, C#, PHP and Go.',
  keywords: ['Make a regex from examples', 'regex builder', 'regex generator', 'regular expression', 'regexp', 'generate', 'create', 'build', 'from examples', 'pattern', 'visual'],
  kind: 'custom',
  options: [],
  component: () => import('../../components/custom/RegexGeneratorView'),
};

export default regexGeneratorTool;
