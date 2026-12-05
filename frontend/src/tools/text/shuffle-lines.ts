import type { TextToolDefinition } from '../types';

const shuffleLinesTool: TextToolDefinition = {
  id: 'shuffle-lines',
  name: 'Line Shuffler',
  category: 'Text Editing',
  description: 'Randomly shuffle lines using the Fisher-Yates algorithm.',
  keywords: ['Shuffle Lines', 'shuffle', 'random', 'randomize', 'lines', 'fisher-yates'],
  kind: 'text',
  random: true,
  inputPlaceholder: 'Paste lines to shuffle...',
  outputPlaceholder: 'Shuffled lines will appear here...',
  options: [],
  run(input: string) {
    if (!input) {
      return { output: '' };
    }

    const lines = input.split(/\r?\n/);
    for (let i = lines.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = lines[i];
      lines[i] = lines[j];
      lines[j] = temp;
    }

    return {
      output: lines.join('\n'),
      info: `Shuffled ${lines.length} line${lines.length === 1 ? '' : 's'}`,
    };
  },
};

export default shuffleLinesTool;
