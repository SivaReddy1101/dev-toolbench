import type { TextToolDefinition } from '../types';

const tool: TextToolDefinition = {
  id: 'csp-generator',
  name: 'Content Security Policy Generator',
  category: 'HTTP & APIs',
  description: 'Build a Content-Security-Policy (CSP) HTTP header, HTML meta tag, or Nginx directive.',
  keywords: ['Content Security Policy Header Maker', 'content-security-policy generator', 'csp', 'content-security-policy', 'security', 'header', 'xss', 'http'],
  kind: 'text',
  generatorMode: true,
  allowSwap: false,
  outputLabel: 'Generated CSP',
  outputPlaceholder: 'Content-Security-Policy header will appear here...',
  options: [
    {
      id: 'defaultSrc',
      label: 'default-src',
      type: 'text',
      defaultValue: "'self'",
      placeholder: "'self'",
    },
    {
      id: 'scriptSrc',
      label: 'script-src',
      type: 'text',
      defaultValue: "'self'",
      placeholder: "'self' https:",
    },
    {
      id: 'styleSrc',
      label: 'style-src',
      type: 'text',
      defaultValue: "'self' 'unsafe-inline'",
      placeholder: "'self' 'unsafe-inline'",
    },
    {
      id: 'imgSrc',
      label: 'img-src',
      type: 'text',
      defaultValue: "'self' data: https:",
      placeholder: "'self' data: https:",
    },
    {
      id: 'connectSrc',
      label: 'connect-src',
      type: 'text',
      defaultValue: "'self'",
      placeholder: "'self'",
    },
    {
      id: 'fontSrc',
      label: 'font-src',
      type: 'text',
      defaultValue: "'self'",
      placeholder: "'self'",
    },
    {
      id: 'objectSrc',
      label: 'object-src',
      type: 'text',
      defaultValue: "'none'",
      placeholder: "'none'",
    },
    {
      id: 'frameAncestors',
      label: 'frame-ancestors',
      type: 'text',
      defaultValue: "'none'",
      placeholder: "'none'",
    },
    {
      id: 'upgradeInsecure',
      label: 'upgrade-insecure-requests',
      type: 'boolean',
      defaultValue: true,
    },
    {
      id: 'format',
      label: 'Output Format',
      type: 'select',
      defaultValue: 'header',
      choices: [
        { value: 'header', label: 'HTTP Header' },
        { value: 'meta', label: 'HTML <meta> Tag' },
        { value: 'nginx', label: 'Nginx add_header' },
      ],
    },
  ],
  run: (_input, options) => {
    const directivePairs: Array<[string, string]> = [
      ['default-src', String(options.defaultSrc ?? '').trim()],
      ['script-src', String(options.scriptSrc ?? '').trim()],
      ['style-src', String(options.styleSrc ?? '').trim()],
      ['img-src', String(options.imgSrc ?? '').trim()],
      ['connect-src', String(options.connectSrc ?? '').trim()],
      ['font-src', String(options.fontSrc ?? '').trim()],
      ['object-src', String(options.objectSrc ?? '').trim()],
      ['frame-ancestors', String(options.frameAncestors ?? '').trim()],
    ];

    const directives = directivePairs
      .filter(([, val]) => val.length > 0)
      .map(([name, val]) => `${name} ${val}`);

    if (Boolean(options.upgradeInsecure)) {
      directives.push('upgrade-insecure-requests');
    }

    if (directives.length === 0) {
      return { output: '', error: 'Specify at least one CSP directive.' };
    }

    const policy = directives.join('; ');
    const format = String(options.format ?? 'header');

    if (format === 'meta') {
      const escaped = policy.replace(/"/g, '&quot;');
      return {
        output: `<meta http-equiv="Content-Security-Policy" content="${escaped}">`,
      };
    }

    if (format === 'nginx') {
      return {
        output: `add_header Content-Security-Policy "${policy}" always;`,
      };
    }

    return {
      output: `Content-Security-Policy: ${policy}`,
    };
  },
};

export default tool;
