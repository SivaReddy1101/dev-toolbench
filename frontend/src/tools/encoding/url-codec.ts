import type { TextToolDefinition, ToolOptionValues } from '../types';

const urlCodecTool: TextToolDefinition = {
  id: 'url-codec',
  name: 'URL Encoder & Decoder',
  category: 'Encoding & Decoding',
  description: 'Percent-encode or decode URLs and query components.',
  keywords: ['URL Encode / Decode (%20)', 'url encode / decode', 'url', 'uri', 'percent', 'encodeURIComponent', 'encodeURI', 'decode'],
  kind: 'text',
  inputPlaceholder: 'Enter URL or query component...',
  options: [
    {
      id: 'direction',
      label: 'Direction',
      type: 'select',
      defaultValue: 'encode',
      choices: [
        { value: 'encode', label: 'Encode' },
        { value: 'decode', label: 'Decode' },
      ],
    },
    {
      id: 'mode',
      label: 'Mode',
      type: 'select',
      defaultValue: 'component',
      choices: [
        { value: 'component', label: 'Component (encodeURIComponent)' },
        { value: 'full', label: 'Full URL (encodeURI)' },
      ],
    },
  ],
  run(input: string, options: ToolOptionValues) {
    if (!input) {
      return { output: '' };
    }

    const direction = options.direction === 'decode' ? 'decode' : 'encode';
    const mode = options.mode === 'full' ? 'full' : 'component';

    try {
      const output =
        direction === 'encode'
          ? mode === 'full'
            ? encodeURI(input)
            : encodeURIComponent(input)
          : mode === 'full'
            ? decodeURI(input)
            : decodeURIComponent(input);
      return { output, info: `${output.length} chars` };
    } catch {
      return {
        output: '',
        error: 'Input contains malformed percent-encoding.',
      };
    }
  },
};

export default urlCodecTool;
