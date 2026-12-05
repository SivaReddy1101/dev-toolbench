import type { TextToolDefinition, ToolOptionValues } from '../types';

const tool: TextToolDefinition = {
  id: 'conventional-commit',
  name: 'Git Commit Message Builder',
  category: 'Shell, Git & Scheduling',
  description: 'Build standardized Conventional Commit messages with type, scope, breaking changes, and body.',
  keywords: ['conventional commit builder', 'git', 'commit', 'conventional', 'feat', 'fix', 'chore', 'semver', 'changelog'],
  kind: 'text',
  generatorMode: true,
  allowSwap: false,
  options: [
    {
      id: 'type',
      label: 'Commit Type',
      type: 'select',
      defaultValue: 'feat',
      choices: [
        { value: 'feat', label: 'feat (new feature)' },
        { value: 'fix', label: 'fix (bug fix)' },
        { value: 'chore', label: 'chore (maintenance)' },
        { value: 'docs', label: 'docs (documentation)' },
        { value: 'refactor', label: 'refactor (code restructure)' },
        { value: 'test', label: 'test (tests)' },
        { value: 'ci', label: 'ci (CI/CD)' },
        { value: 'perf', label: 'perf (performance)' },
      ],
    },
    {
      id: 'scope',
      label: 'Scope (optional)',
      type: 'text',
      defaultValue: '',
      placeholder: 'api, auth, ui',
    },
    {
      id: 'subject',
      label: 'Short Description',
      type: 'text',
      defaultValue: 'add user session refresh endpoint',
    },
    {
      id: 'breaking',
      label: 'Breaking Change',
      type: 'boolean',
      defaultValue: false,
    },
    {
      id: 'breakingNote', showWhen: { option: 'breaking', is: [true] },
      label: 'BREAKING CHANGE note',
      type: 'text',
      defaultValue: '',
      placeholder: 'Requires passing refresh_token in request body',
    },
  ],
  inputLabel: 'Commit Body (optional)',
  outputLabel: 'Conventional Commit Message',
  inputPlaceholder: 'Optional detailed explanation of why this change was made...',
  run(input: string, options: ToolOptionValues) {
    const type = String(options.type || 'feat').trim();
    const scope = String(options.scope || '').trim();
    const subject = String(options.subject || '').trim();
    const breaking = Boolean(options.breaking ?? false);
    const breakingNote = String(options.breakingNote || '').trim();
    const body = input.trim();

    if (!subject) {
      return { output: '', error: 'Short Description is required for a Conventional Commit.' };
    }

    const scopePart = scope ? `(${scope})` : '';
    const bangPart = breaking ? '!' : '';
    const header = `${type}${scopePart}${bangPart}: ${subject}`;

    const parts: string[] = [header];
    if (body) {
      parts.push('', body);
    }
    if (breaking) {
      parts.push('', `BREAKING CHANGE: ${breakingNote || subject}`);
    }

    return { output: parts.join('\n') + '\n' };
  },
};

export default tool;
