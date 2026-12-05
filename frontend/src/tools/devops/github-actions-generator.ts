import { stringify as stringifyYaml } from 'yaml';
import type { TextToolDefinition, ToolOptionValues } from '../types';

const tool: TextToolDefinition = {
  id: 'github-actions-generator',
  name: 'GitHub Actions Workflow Generator',
  category: 'Config File Generators',
  description: 'Generate GitHub Actions CI workflow YAML for Node.js, Python, or Docker builds.',
  keywords: ['GitHub Actions Workflow Maker', 'github actions ci generator', 'github', 'actions', 'ci', 'cd', 'workflow', 'yaml', 'node', 'python', 'docker'],
  kind: 'text',
  generatorMode: true,
  allowSwap: false,
  options: [
    {
      id: 'template',
      label: 'Workflow Template',
      type: 'select',
      defaultValue: 'node',
      choices: [
        { value: 'node', label: 'Node.js (Lint, Typecheck, Test, Build)' },
        { value: 'python', label: 'Python (Ruff + Pytest)' },
        { value: 'docker', label: 'Docker Build & Push (GHCR)' },
      ],
    },
    {
      id: 'branch',
      label: 'Default Branch',
      type: 'text',
      defaultValue: 'main',
    },
    {
      id: 'runtimeVersion',
      label: 'Runtime Version',
      type: 'text',
      defaultValue: '22',
      placeholder: '22 (Node) or 3.12 (Python)',
    },
  ],
  outputLabel: 'Generated .github/workflows/ci.yml',
  run(_input: string, options: ToolOptionValues) {
    const template = String(options.template || 'node');
    const branch = String(options.branch || '').trim();
    if (!branch) {
      return { output: '', error: 'Default branch name is required.' };
    }

    const version = String(options.runtimeVersion || '').trim() || (template === 'python' ? '3.12' : '22');

    const triggers = {
      push: { branches: [branch] },
      pull_request: { branches: [branch] },
    };

    let workflow: Record<string, unknown>;

    if (template === 'node') {
      workflow = {
        name: 'CI',
        on: triggers,
        jobs: {
          build: {
            'runs-on': 'ubuntu-latest',
            steps: [
              { uses: 'actions/checkout@v4' },
              {
                name: 'Setup Node.js',
                uses: 'actions/setup-node@v4',
                with: { 'node-version': version, cache: 'npm' },
              },
              { run: 'npm ci' },
              { run: 'npm test' },
              { run: 'npm run build' },
            ],
          },
        },
      };
    } else if (template === 'python') {
      workflow = {
        name: 'Python CI',
        on: triggers,
        jobs: {
          test: {
            'runs-on': 'ubuntu-latest',
            steps: [
              { uses: 'actions/checkout@v4' },
              {
                name: 'Setup Python',
                uses: 'actions/setup-python@v5',
                with: { 'python-version': version, cache: 'pip' },
              },
              { run: 'pip install -r requirements.txt' },
              { run: 'pytest' },
            ],
          },
        },
      };
    } else if (template === 'docker') {
      workflow = {
        name: 'Docker Build & Push',
        on: triggers,
        permissions: { contents: 'read', packages: 'write' },
        jobs: {
          docker: {
            'runs-on': 'ubuntu-latest',
            steps: [
              { uses: 'actions/checkout@v4' },
              { uses: 'docker/setup-buildx-action@v3' },
              {
                uses: 'docker/login-action@v3',
                with: {
                  registry: 'ghcr.io',
                  username: '${{ github.actor }}',
                  password: '${{ secrets.GITHUB_TOKEN }}',
                },
              },
              {
                uses: 'docker/build-push-action@v6',
                with: {
                  context: '.',
                  push: "${{ github.event_name != 'pull_request' }}",
                  tags: 'ghcr.io/${{ github.repository }}:latest',
                },
              },
            ],
          },
        },
      };
    } else {
      return { output: '', error: `Unsupported template "${template}".` };
    }

    return { output: stringifyYaml(workflow) };
  },
};

export default tool;
