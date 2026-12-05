import type { TextToolDefinition } from '../types';

function formatReadingTime(words: number): string {
  if (words === 0) return '0 sec';
  const totalSeconds = Math.ceil((words / 200) * 60);
  if (totalSeconds < 60) {
    return `${totalSeconds} sec`;
  }
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return seconds > 0 ? `${minutes} min ${seconds} sec` : `${minutes} min`;
}

const wordCounterTool: TextToolDefinition = {
  id: 'word-counter',
  name: 'Word & Character Counter',
  category: 'Text Analysis & Compare',
  description:
    'Count characters, words, sentences, paragraphs, lines, UTF-8 bytes, and estimated reading time.',
  keywords: ['Word & Character Count', 'word & character counter', 'word', 'character', 'count', 'sentence', 'paragraph', 'bytes', 'reading time'],
  kind: 'text',
  allowSwap: false,
  inputPlaceholder: 'Type or paste text to analyze...',
  outputPlaceholder: 'Text statistics will appear here...',
  options: [],
  run(input: string) {
    if (!input) {
      return { output: '' };
    }

    const charsWithSpaces = input.length;
    const charsWithoutSpaces = input.replace(/\s/g, '').length;
    const trimmed = input.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const sentences = trimmed
      ? trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0).length
      : 0;
    const paragraphs = trimmed
      ? trimmed.split(/\r?\n\s*\r?\n/).filter((p) => p.trim().length > 0).length
      : 0;
    const lines = input.split(/\r?\n/).length;
    const bytes = new TextEncoder().encode(input).length;
    const readingTime = formatReadingTime(words);

    const report = [
      `Characters (with spaces):    ${charsWithSpaces}`,
      `Characters (no spaces):      ${charsWithoutSpaces}`,
      `Words:                       ${words}`,
      `Sentences:                   ${sentences}`,
      `Paragraphs:                  ${paragraphs}`,
      `Lines:                       ${lines}`,
      `Bytes (UTF-8):               ${bytes}`,
      `Reading time (200 wpm):      ${readingTime}`,
    ].join('\n');

    return {
      output: report,
      info: `${words} word${words === 1 ? '' : 's'}, ${charsWithSpaces} char${charsWithSpaces === 1 ? '' : 's'}`,
    };
  },
};

export default wordCounterTool;
