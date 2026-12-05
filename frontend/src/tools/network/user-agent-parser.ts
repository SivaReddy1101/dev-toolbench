import { UAParser } from 'ua-parser-js';
import type { TextToolDefinition } from '../types';

const tool: TextToolDefinition = {
  id: 'user-agent-parser',
  name: 'User-Agent Parser',
  category: 'HTTP & APIs',
  description: 'Parse HTTP User-Agent strings into browser, engine, OS, device, and CPU details.',
  keywords: ['Read a Browser User-Agent', 'user-agent parser', 'user-agent', 'ua', 'browser', 'os', 'device', 'parser', 'http'],
  kind: 'text',
  resultView: { kind: 'fields' },
  allowSwap: false,
  inputLabel: 'User-Agent String',
  outputLabel: 'Parsed Details',
  inputPlaceholder:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  outputPlaceholder: 'Parsed browser, OS, engine, and device details will appear here...',
  options: [
    {
      id: 'format',
      label: 'Output Format',
      type: 'select',
      defaultValue: 'pretty',
      choices: [
        { value: 'pretty', label: 'Formatted Summary' },
        { value: 'json', label: 'JSON' },
      ],
    },
  ],
  run: (input, options) => {
    const trimmed = input.trim();
    if (!trimmed) return { output: '' };

    try {
      const parser = new UAParser(trimmed);
      const result = parser.getResult();
      const plain = {
        ua: result.ua,
        browser: {
          name: result.browser.name ?? null,
          version: result.browser.version ?? null,
          major: result.browser.major ?? null,
          type: result.browser.type ?? null,
        },
        engine: {
          name: result.engine.name ?? null,
          version: result.engine.version ?? null,
        },
        os: {
          name: result.os.name ?? null,
          version: result.os.version ?? null,
        },
        device: {
          type: result.device.type ?? null,
          vendor: result.device.vendor ?? null,
          model: result.device.model ?? null,
        },
        cpu: {
          architecture: result.cpu.architecture ?? null,
        },
      };

      if (String(options.format ?? 'pretty') === 'json') {
        return { output: JSON.stringify(plain, null, 2) };
      }

      const lines = [
        `Browser:  ${plain.browser.name ?? 'Unknown'}${plain.browser.version ? ` ${plain.browser.version}` : ''}${plain.browser.type ? ` (${plain.browser.type})` : ''}`,
        `Engine:   ${plain.engine.name ?? 'Unknown'}${plain.engine.version ? ` ${plain.engine.version}` : ''}`,
        `OS:       ${plain.os.name ?? 'Unknown'}${plain.os.version ? ` ${plain.os.version}` : ''}`,
        `Device:   ${[plain.device.vendor, plain.device.model].filter(Boolean).join(' ') || 'Desktop / Unknown'}${plain.device.type ? ` (${plain.device.type})` : ''}`,
        `CPU Arch: ${plain.cpu.architecture ?? 'Unknown'}`,
      ];
      return { output: lines.join('\n') };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Could not parse User-Agent string.',
      };
    }
  },
};

export default tool;
