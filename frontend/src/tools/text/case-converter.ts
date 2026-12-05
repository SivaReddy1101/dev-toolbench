import type { TextToolDefinition, ToolOptionValues } from '../types';

type CaseType =
  | 'all'
  | 'camel'
  | 'snake'
  | 'kebab'
  | 'pascal'
  | 'title'
  | 'upper'
  | 'lower'
  | 'constant'
  | 'sentence'
  | 'dot'
  | 'path'
  | 'train'
  | 'cobol'
  | 'flat'
  | 'upperflat'
  | 'swap'
  | 'alternating';

function splitWords(text: string): string[] {
  const spaced = text
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/[_\-./\\]+/g, ' ')
    .trim();
  if (!spaced) return [];
  return spaced.split(/\s+/);
}

function capitalize(word: string): string {
  if (!word) return '';
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

function convertLine(line: string, target: Exclude<CaseType, 'all'>): string {
  if (target === 'upper') return line.toUpperCase();
  if (target === 'lower') return line.toLowerCase();
  if (target === 'swap') {
    return [...line].map((c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join('');
  }
  if (target === 'alternating') {
    let i = 0;
    return [...line]
      .map((c) => (/[a-z]/i.test(c) ? (i++ % 2 === 0 ? c.toLowerCase() : c.toUpperCase()) : c))
      .join('');
  }
  if (target === 'sentence') {
    return line.toLowerCase().replace(/(^\s*\p{L}|[.!?]\s+\p{L})/gu, (m) => m.toUpperCase());
  }

  const words = splitWords(line);
  if (words.length === 0) return '';

  switch (target) {
    case 'camel':
      return words
        .map((w, i) => (i === 0 ? w.toLowerCase() : capitalize(w)))
        .join('');
    case 'pascal':
      return words.map(capitalize).join('');
    case 'snake':
      return words.map((w) => w.toLowerCase()).join('_');
    case 'kebab':
      return words.map((w) => w.toLowerCase()).join('-');
    case 'title':
      return words.map(capitalize).join(' ');
    case 'constant':
      return words.map((w) => w.toUpperCase()).join('_');
    case 'dot':
      return words.map((w) => w.toLowerCase()).join('.');
    case 'path':
      return words.map((w) => w.toLowerCase()).join('/');
    case 'train':
      return words.map(capitalize).join('-');
    case 'cobol':
      return words.map((w) => w.toUpperCase()).join('-');
    case 'flat':
      return words.map((w) => w.toLowerCase()).join('');
    case 'upperflat':
      return words.map((w) => w.toUpperCase()).join('');
  }
}

const caseConverterTool: TextToolDefinition = {
  id: 'case-converter',
  name: 'Case Converter',
  category: 'Text Editing',
  description:
    'Convert text between camelCase, snake_case, kebab-case, PascalCase, Title Case, UPPER CASE, lower case, and CONSTANT_CASE.',
  keywords: ['Change Case (camelCase, snake_case…)', 'case converter', 
    'case',
    'camelCase',
    'snake_case',
    'kebab-case',
    'PascalCase',
    'Title Case',
    'CONSTANT_CASE',
  ],
  kind: 'text',
  resultView: { kind: 'fields' },
  inputPlaceholder: 'Enter text or identifier, e.g. myVariableName',
  outputPlaceholder: 'Converted text will appear here...',
  options: [
    {
      id: 'targetCase',
      label: 'Target case',
      type: 'select',
      defaultValue: 'all',
      choices: [
        { value: 'all', label: 'Show all cases' },
        { value: 'camel', label: 'camelCase' },
        { value: 'pascal', label: 'PascalCase' },
        { value: 'snake', label: 'snake_case' },
        { value: 'kebab', label: 'kebab-case' },
        { value: 'constant', label: 'CONSTANT_CASE' },
        { value: 'title', label: 'Title Case' },
        { value: 'upper', label: 'UPPER CASE' },
        { value: 'lower', label: 'lower case' },
        { value: 'sentence', label: 'Sentence case' },
        { value: 'dot', label: 'dot.case' },
        { value: 'path', label: 'path/case' },
        { value: 'train', label: 'Train-Case' },
        { value: 'cobol', label: 'COBOL-CASE' },
        { value: 'flat', label: 'flatcase' },
        { value: 'upperflat', label: 'UPPERFLATCASE' },
        { value: 'swap', label: 'sWAP cASE' },
        { value: 'alternating', label: 'aLtErNaTiNg' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const target = (options.targetCase as CaseType) || 'all';

    if (target === 'all') {
      const sample = input.trim();
      const all: [string, Exclude<CaseType, 'all'>][] = [
        ['camelCase', 'camel'],
        ['PascalCase', 'pascal'],
        ['snake_case', 'snake'],
        ['kebab-case', 'kebab'],
        ['CONSTANT_CASE', 'constant'],
        ['Train-Case', 'train'],
        ['COBOL-CASE', 'cobol'],
        ['dot.case', 'dot'],
        ['path/case', 'path'],
        ['flatcase', 'flat'],
        ['Title Case', 'title'],
        ['Sentence case', 'sentence'],
        ['UPPER CASE', 'upper'],
        ['lower case', 'lower'],
        ['sWAP cASE', 'swap'],
      ];
      const lines = all.map(([label, t]) => `${(label + ':').padEnd(14)} ${convertLine(sample, t)}`);
      return { output: lines.join('\n') };
    }

    const converted = input
      .split(/\r?\n/)
      .map((line) => convertLine(line, target))
      .join('\n');

    return { output: converted };
  },
};

export default caseConverterTool;
