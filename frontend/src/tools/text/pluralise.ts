import type { TextToolDefinition, ToolOptionValues } from '../types';

const IRREGULAR: [string, string][] = [
  ['person', 'people'], ['man', 'men'], ['woman', 'women'], ['child', 'children'], ['tooth', 'teeth'],
  ['foot', 'feet'], ['mouse', 'mice'], ['goose', 'geese'], ['ox', 'oxen'], ['datum', 'data'],
  ['index', 'indices'], ['matrix', 'matrices'], ['vertex', 'vertices'], ['criterion', 'criteria'],
  ['analysis', 'analyses'], ['crisis', 'crises'], ['axis', 'axes'], ['cactus', 'cacti'], ['leaf', 'leaves'],
  ['life', 'lives'], ['knife', 'knives'], ['wife', 'wives'], ['half', 'halves'], ['status', 'statuses'],
  ['quiz', 'quizzes'], ['schema', 'schemas'], ['medium', 'media'],
];
const UNCOUNTABLE = new Set(['sheep', 'fish', 'series', 'species', 'deer', 'information', 'equipment', 'news', 'metadata', 'software', 'rice', 'money', 'feedback']);

function matchCase(source: string, word: string): string {
  if (source === source.toUpperCase() && source.length > 1) return word.toUpperCase();
  if (source[0] === source[0].toUpperCase()) return word[0].toUpperCase() + word.slice(1);
  return word;
}

export function pluralise(word: string): string {
  const w = word.toLowerCase();
  if (!w || UNCOUNTABLE.has(w)) return word;
  const irr = IRREGULAR.find(([s]) => s === w);
  if (irr) return matchCase(word, irr[1]);
  if (IRREGULAR.some(([, p]) => p === w)) return word;
  let out: string;
  if (/(s|x|z|ch|sh)$/.test(w)) out = w + 'es';
  else if (/[^aeiou]y$/.test(w)) out = w.slice(0, -1) + 'ies';
  else if (/[^aeiou]o$/.test(w) && !/(photo|piano|halo|memo|logo|demo|video|radio|zoo)$/.test(w)) out = w + 'es';
  else out = w + 's';
  return matchCase(word, out);
}

export function singularise(word: string): string {
  const w = word.toLowerCase();
  if (!w || UNCOUNTABLE.has(w)) return word;
  const irr = IRREGULAR.find(([, p]) => p === w);
  if (irr) return matchCase(word, irr[0]);
  let out = w;
  if (/[^aeiou]ies$/.test(w)) out = w.slice(0, -3) + 'y';
  else if (/(ss|x|z|ch|sh|o)es$/.test(w)) out = w.slice(0, -2);
  else if (/[^s]s$/.test(w)) out = w.slice(0, -1);
  return matchCase(word, out);
}

const tool: TextToolDefinition = {
  id: 'pluralise',
  name: 'Singular & Plural Converter',
  category: 'Text Editing',
  description: 'Turn English words (e.g. table or model names) into plurals or singulars, one per line.',
  keywords: ['Singular ↔ Plural Words', 'pluralise / singularise', 'plural', 'singular', 'pluralize', 'singularize', 'inflect', 'table name', 'english'],
  kind: 'text',
  inputPlaceholder: 'user\ncategory\nperson\nbox\nAddress',
  options: [
    {
      id: 'direction',
      label: 'Convert to',
      type: 'select',
      defaultValue: 'plural',
      choices: [
        { value: 'plural', label: 'Plural' },
        { value: 'singular', label: 'Singular' },
        { value: 'both', label: 'Show both' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input.trim()) return { output: '' };
    const dir = String(options.direction ?? 'plural');
    return {
      output: input
        .split(/\r?\n/)
        .map((line) => {
          const t = line.trim();
          if (!t) return '';
          if (dir === 'singular') return singularise(t);
          if (dir === 'both') return `${singularise(t)} → ${pluralise(singularise(t))}`;
          return pluralise(t);
        })
        .join('\n'),
      info: 'Rule-based English; check unusual words',
    };
  },
};

export default tool;
