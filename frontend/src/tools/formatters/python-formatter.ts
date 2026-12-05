import type { TextToolDefinition, ToolOptionValues } from '../types';
import { formatPython } from '../../utils/code-format';

const tool: TextToolDefinition = {
  id: 'python-formatter',
  name: 'Python Formatter',
  category: 'Code Formatters',
  description: 'Format Python code the way Black does, using the Ruff formatter compiled to WebAssembly: spacing, quotes, line wrapping, trailing commas. Runs offline.',
  keywords: ['Python Pretty Print (Ruff / Black style)', 'python formatter', 'python beautifier', 'black formatter', 'ruff format', 'format python', 'pep 8'],
  kind: 'text',
  inputPlaceholder: 'def greet(name,greeting = "Hi"):\n  return f"{greeting}, {name}"\nprint( greet( "Ann" ) )',
  options: [
    { id: 'lineLength', label: 'Wrap lines at', type: 'number', defaultValue: 88, min: 40, max: 240 },
    { id: 'indentWidth', label: 'Indent size', type: 'number', defaultValue: 4, min: 1, max: 8 },
    {
      id: 'quoteStyle',
      label: 'Quotes',
      type: 'select',
      defaultValue: 'double',
      choices: [
        { value: 'double', label: 'Double "…" (Black default)' },
        { value: 'single', label: "Single '…'" },
      ],
    },
  ],
  examples: [
    {
      label: 'Messy function',
      input: "import os,sys\ndef load(path,mode = 'r'):\n  with open(path,mode) as f:\n     data=f.read( )\n  return {'path':path,'size':len(data),'lines':data.count('\\n')}\nclass User :\n  def __init__(self,name):self.name=name\n",
    },
  ],
  async run(input: string, o: ToolOptionValues) {
    if (!input.trim()) return { output: '' };
    try {
      const output = await formatPython(input, {
        lineLength: Number(o.lineLength) || 88,
        indentWidth: Number(o.indentWidth) || 4,
        quoteStyle: o.quoteStyle === 'single' ? 'single' : 'double',
      });
      return { output, info: 'Formatted with Ruff' };
    } catch (err) {
      return { output: '', error: err instanceof Error ? err.message : 'Could not format this Python code.' };
    }
  },
};

export default tool;
