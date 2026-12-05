import type { TextToolDefinition, ToolOptionValues } from '../types';

const LOREM_WORDS = [
  'lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit',
  'sed', 'do', 'eiusmod', 'tempor', 'incididunt', 'ut', 'labore', 'et', 'dolore',
  'magna', 'aliqua', 'enim', 'ad', 'minim', 'veniam', 'quis', 'nostrud',
  'exercitation', 'ullamco', 'laboris', 'nisi', 'aliquip', 'ex', 'ea', 'commodo',
  'consequat', 'duis', 'aute', 'irure', 'in', 'reprehenderit', 'voluptate',
  'velit', 'esse', 'cillum', 'fugiat', 'nulla', 'pariatur', 'excepteur', 'sint',
  'occaecat', 'cupidatat', 'non', 'proident', 'sunt', 'culpa', 'qui', 'officia',
  'deserunt', 'mollit', 'anim', 'id', 'est', 'laborum',
];

const CLASSIC_SENTENCE =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit.';

function buildSentence(wordOffset: number, wordCount: number): string {
  const words: string[] = [];
  for (let i = 0; i < wordCount; i++) {
    words.push(LOREM_WORDS[(wordOffset + i) % LOREM_WORDS.length]);
  }
  const first = words[0];
  words[0] = first.charAt(0).toUpperCase() + first.slice(1);
  return `${words.join(' ')}.`;
}

const loremIpsumTool: TextToolDefinition = {
  id: 'lorem-ipsum',
  name: 'Lorem Ipsum Generator',
  category: 'Characters & Symbols',
  description: 'Generate placeholder Lorem Ipsum paragraphs, sentences, or words.',
  keywords: ['Dummy Text (Lorem Ipsum)', 'lorem ipsum generator', 'lorem', 'ipsum', 'placeholder', 'dummy', 'text', 'generator'],
  kind: 'text',
  random: true,
  generatorMode: true,
  allowSwap: false,
  outputPlaceholder: 'Generated Lorem Ipsum will appear here...',
  options: [
    {
      id: 'unit',
      label: 'Unit',
      type: 'select',
      defaultValue: 'paragraphs',
      choices: [
        { value: 'paragraphs', label: 'Paragraphs' },
        { value: 'sentences', label: 'Sentences' },
        { value: 'words', label: 'Words' },
      ],
    },
    {
      id: 'count',
      label: 'Count',
      type: 'number',
      defaultValue: 3,
      min: 1,
      max: 100,
      step: 1,
    },
    {
      id: 'startWithClassic',
      label: 'Start with "Lorem ipsum dolor sit amet..."',
      type: 'boolean',
      defaultValue: true,
    },
  ],
  run(_input: string, options: ToolOptionValues) {
    const rawCount = Number(options.count ?? 3);
    if (!Number.isFinite(rawCount) || rawCount < 1 || rawCount > 100) {
      return {
        output: '',
        error: 'Count must be a number between 1 and 100.',
      };
    }

    const count = Math.floor(rawCount);
    const unit =
      options.unit === 'sentences' || options.unit === 'words'
        ? options.unit
        : 'paragraphs';
    const startWithClassic = options.startWithClassic !== false;

    if (unit === 'words') {
      const startIndex = startWithClassic ? 0 : 8;
      const words: string[] = [];
      for (let i = 0; i < count; i++) {
        words.push(LOREM_WORDS[(startIndex + i) % LOREM_WORDS.length]);
      }
      return {
        output: words.join(' '),
        info: `Generated ${count} word${count === 1 ? '' : 's'}`,
      };
    }

    if (unit === 'sentences') {
      const sentences: string[] = [];
      for (let i = 0; i < count; i++) {
        if (i === 0 && startWithClassic) {
          sentences.push(CLASSIC_SENTENCE);
        } else {
          sentences.push(buildSentence(i * 11 + 8, 9 + (i % 5)));
        }
      }
      return {
        output: sentences.join(' '),
        info: `Generated ${count} sentence${count === 1 ? '' : 's'}`,
      };
    }

    const paragraphs: string[] = [];
    for (let p = 0; p < count; p++) {
      const sentences: string[] = [];
      for (let s = 0; s < 4; s++) {
        if (p === 0 && s === 0 && startWithClassic) {
          sentences.push(CLASSIC_SENTENCE);
        } else {
          sentences.push(buildSentence(p * 37 + s * 11 + 8, 9 + ((p + s) % 5)));
        }
      }
      paragraphs.push(sentences.join(' '));
    }

    return {
      output: paragraphs.join('\n\n'),
      info: `Generated ${count} paragraph${count === 1 ? '' : 's'}`,
    };
  },
};

export default loremIpsumTool;
