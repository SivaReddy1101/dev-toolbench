import type { TextToolDefinition, ToolOptionValues } from '../types';

const TEMPLATES: Record<string, string[]> = {
  node: [
    '# Node.js',
    'node_modules/',
    'npm-debug.log*',
    'yarn-debug.log*',
    'yarn-error.log*',
    'pnpm-debug.log*',
    '.pnpm-store/',
    'dist/',
    'build/',
    'coverage/',
    '.env',
    '.env.local',
    '.env.*.local',
  ],
  react: [
    '# React / Vite / Next.js',
    'node_modules/',
    'dist/',
    'build/',
    '.next/',
    'out/',
    '.vite/',
    'coverage/',
    '.env',
    '.env*.local',
    '*.tsbuildinfo',
  ],
  python: [
    '# Python',
    '__pycache__/',
    '*.py[cod]',
    '*$py.class',
    '.Python',
    'venv/',
    '.venv/',
    'env/',
    'dist/',
    'build/',
    '*.egg-info/',
    '.pytest_cache/',
    '.mypy_cache/',
    '.ruff_cache/',
    '.coverage',
    'htmlcov/',
    '.env',
  ],
  rust: [
    '# Rust',
    'target/',
    '**/*.rs.bk',
    '*.pdb',
    'Cargo.lock',
  ],
  go: [
    '# Go',
    'bin/',
    '*.exe',
    '*.exe~',
    '*.dll',
    '*.so',
    '*.dylib',
    '*.test',
    '*.out',
    'coverage.out',
    'vendor/',
    '.env',
  ],
  java: [
    '# Java / Maven / Gradle',
    'target/',
    'build/',
    '.gradle/',
    '*.class',
    '*.jar',
    '*.war',
    '*.ear',
    'hs_err_pid*',
  ],
  dotnet: [
    '# .NET',
    'bin/',
    'obj/',
    '*.user',
    '*.suo',
    '*.userosscache',
    '*.sln.docstates',
    '.vs/',
    'TestResults/',
    'packages/',
  ],
};

const OS_RULES: string[] = [
  '# macOS & Windows',
  '.DS_Store',
  '.AppleDouble',
  '.LSOverride',
  'Thumbs.db',
  'ehthumbs.db',
  'Desktop.ini',
  '$RECYCLE.BIN/',
];

const IDE_RULES: string[] = [
  '# IDEs & Editors',
  '.vscode/*',
  '!.vscode/extensions.json',
  '!.vscode/settings.json',
  '.idea/',
  '*.iml',
  '*.swp',
  '*.swo',
  '*~',
];

const tool: TextToolDefinition = {
  id: 'gitignore-generator',
  name: '.gitignore Generator',
  category: 'Config File Generators',
  description: 'Generate .gitignore files for Node, React, Python, Rust, Go, Java, .NET, OS, and IDEs.',
  keywords: ['.gitignore File Maker', '.gitignore generator', 'gitignore', 'git', 'ignore', 'node', 'python', 'rust', 'go', 'java', 'dotnet', 'react'],
  kind: 'text',
  generatorMode: true,
  allowSwap: false,
  options: [
    {
      id: 'stack',
      label: 'Primary Stack',
      type: 'select',
      defaultValue: 'node',
      choices: [
        { value: 'node', label: 'Node.js' },
        { value: 'react', label: 'React / Vite / Next.js' },
        { value: 'python', label: 'Python' },
        { value: 'rust', label: 'Rust' },
        { value: 'go', label: 'Go' },
        { value: 'java', label: 'Java' },
        { value: 'dotnet', label: '.NET' },
      ],
    },
    {
      id: 'includeOs',
      label: 'Include macOS & Windows',
      type: 'boolean',
      defaultValue: true,
    },
    {
      id: 'includeIde',
      label: 'Include VS Code / JetBrains / Vim',
      type: 'boolean',
      defaultValue: true,
    },
  ],
  inputLabel: 'Extra Patterns (optional, one per line)',
  outputLabel: 'Generated .gitignore',
  inputPlaceholder: '*.log\ntmp/',
  run(input: string, options: ToolOptionValues) {
    const stack = String(options.stack || 'node');
    const template = TEMPLATES[stack];
    if (!template) {
      return { output: '', error: `Unsupported stack "${stack}".` };
    }

    const sections: string[] = [template.join('\n')];

    if (options.includeOs ?? true) {
      sections.push(OS_RULES.join('\n'));
    }

    if (options.includeIde ?? true) {
      sections.push(IDE_RULES.join('\n'));
    }

    const extra = input
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
    if (extra.length > 0) {
      sections.push(['# Custom', ...extra].join('\n'));
    }

    return { output: sections.join('\n\n') + '\n' };
  },
};

export default tool;
