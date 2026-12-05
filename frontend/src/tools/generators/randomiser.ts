import type { TextToolDefinition, ToolOptionValues } from '../types';

function randomIntInclusive(min: number, max: number): number {
  const range = max - min + 1;
  if (range <= 1) return min;

  const maxUnbiased = Math.floor(0x100000000 / range) * range;
  const buf = new Uint32Array(1);
  let value: number;
  do {
    crypto.getRandomValues(buf);
    value = buf[0];
  } while (value >= maxUnbiased);

  return min + (value % range);
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomIntInclusive(0, i);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

const randomiserTool: TextToolDefinition = {
  id: 'randomiser',
  name: 'Random Picker & Shuffler',
  category: 'Generators & IDs',
  description: 'Shuffle lines, pick random items from a list, or generate random integers in a range.',
  keywords: ['Pick Random Items / Shuffle / Random Numbers', 'randomiser', 'random', 'shuffle', 'pick', 'sample', 'numbers', 'dice', 'lottery'],
  kind: 'text',
  random: true,
  inputPlaceholder: 'Enter one item per line (ignored in Random Numbers mode)...',
  outputPlaceholder: 'Randomised output will appear here...',
  options: [
    {
      id: 'mode',
      label: 'Mode',
      type: 'select',
      defaultValue: 'shuffle',
      choices: [
        { value: 'shuffle', label: 'Shuffle lines' },
        { value: 'pick', label: 'Pick N items' },
        { value: 'numbers', label: 'Random numbers' },
      ],
    },
    {
      id: 'count',
      label: 'Count',
      type: 'number',
      defaultValue: 5,
      min: 1,
      max: 1000,
    },
    {
      id: 'min',
      label: 'Min (numbers)',
      type: 'number',
      defaultValue: 1,
    },
    {
      id: 'max',
      label: 'Max (numbers)',
      type: 'number',
      defaultValue: 100,
    },
  ],
  run(input: string, options: ToolOptionValues) {
    try {
      const mode =
        options.mode === 'pick'
          ? 'pick'
          : options.mode === 'numbers'
            ? 'numbers'
            : 'shuffle';
      const count = Number(options.count ?? 5);

      if (mode === 'numbers') {
        const min = Number(options.min ?? 1);
        const max = Number(options.max ?? 100);
        if (!Number.isInteger(count) || count < 1 || count > 1000) {
          return {
            output: '',
            error: 'Count must be a whole number between 1 and 1000.',
          };
        }
        if (!Number.isInteger(min) || !Number.isInteger(max)) {
          return {
            output: '',
            error: 'Min and Max must be whole numbers.',
          };
        }
        if (min > max) {
          return {
            output: '',
            error: 'Min must be less than or equal to Max.',
          };
        }
        if (max - min + 1 > 0x100000000) {
          return {
            output: '',
            error: 'Range between Min and Max is too large.',
          };
        }

        const nums: number[] = [];
        for (let i = 0; i < count; i++) {
          nums.push(randomIntInclusive(min, max));
        }
        return {
          output: nums.join('\n'),
          info: `${count} random integer${count === 1 ? '' : 's'} in [${min}, ${max}]`,
        };
      }

      const lines = input
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0);

      if (lines.length === 0) {
        return { output: '' };
      }

      if (mode === 'shuffle') {
        const shuffled = shuffleArray(lines);
        return {
          output: shuffled.join('\n'),
          info: `Shuffled ${shuffled.length} item${shuffled.length === 1 ? '' : 's'}`,
        };
      }

      // mode === 'pick'
      if (!Number.isInteger(count) || count < 1 || count > 1000) {
        return {
          output: '',
          error: 'Count must be a whole number between 1 and 1000.',
        };
      }
      if (count > lines.length) {
        return {
          output: '',
          error: `Cannot pick ${count} items from only ${lines.length} input line${lines.length === 1 ? '' : 's'}.`,
        };
      }

      const picked = shuffleArray(lines).slice(0, count);
      return {
        output: picked.join('\n'),
        info: `Picked ${picked.length} of ${lines.length} item${lines.length === 1 ? '' : 's'}`,
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to randomise input.',
      };
    }
  },
};

export default randomiserTool;
