import { compare, inc, satisfies, valid, type ReleaseType } from 'semver';
import type { TextToolDefinition, ToolOptionValues } from '../types';
import { SEMVER_REFERENCE } from '../../data/references';

const tool: TextToolDefinition = {
  id: 'semver-checker',
  name: 'Semantic Version Checker',
  category: 'Shell, Git & Scheduling',
  description: 'Validate Semantic Versioning strings, test version ranges, bump versions, and compare two versions.',
  keywords: ['Version Number Checker (SemVer)', 'semver checker & bumper', 'semver', 'version', 'satisfies', 'range', 'npm', 'bump', 'compare'],
  kind: 'text',
  resultView: { kind: 'fields' },
  reference: SEMVER_REFERENCE,
  inputMode: 'line',
  options: [
    {
      id: 'range',
      label: 'Version Range (satisfies)',
      type: 'text',
      defaultValue: '^1.2.0',
      placeholder: '^1.2.0 or >=1.0.0 <2.0.0',
    },
    {
      id: 'releaseType',
      label: 'Bump Type (inc)',
      type: 'select',
      defaultValue: 'minor',
      choices: [
        { value: 'patch', label: 'patch' },
        { value: 'minor', label: 'minor' },
        { value: 'major', label: 'major' },
        { value: 'prerelease', label: 'prerelease' },
      ],
    },
    {
      id: 'compareWith',
      label: 'Compare Against Version (optional)',
      type: 'text',
      defaultValue: '1.2.0',
      placeholder: '1.2.0',
    },
  ],
  inputLabel: 'SemVer Version',
  outputLabel: 'SemVer Analysis',
  inputPlaceholder: '1.4.2',
  run(input: string, options: ToolOptionValues) {
    const raw = input.trim();
    if (!raw) {
      return { output: '', error: 'Please enter a SemVer version (e.g. 1.4.2).' };
    }

    try {
      const normalized = valid(raw);
      if (!normalized) {
        return { output: '', error: `"${raw}" is not a valid SemVer version.` };
      }

      const range = String(options.range || '').trim();
      const releaseType = String(options.releaseType || 'minor') as ReleaseType;
      const compareWithRaw = String(options.compareWith || '').trim();

      const lines: string[] = [
        `Input:      ${raw}`,
        `Valid:      ${normalized}`,
        `Next ${releaseType}: ${inc(normalized, releaseType) ?? 'N/A'}`,
      ];

      if (range) {
        const matches = satisfies(normalized, range, { includePrerelease: true });
        lines.push(`Satisfies "${range}": ${matches ? 'YES' : 'NO'}`);
      }

      if (compareWithRaw) {
        const other = valid(compareWithRaw);
        if (!other) {
          return { output: '', error: `Comparison version "${compareWithRaw}" is not a valid SemVer version.` };
        }
        const cmp = compare(normalized, other);
        const relation = cmp === 0 ? '==' : cmp > 0 ? '>' : '<';
        lines.push(`Compare:    ${normalized} ${relation} ${other} (compare=${cmp})`);
      }

      return { output: lines.join('\n') };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to evaluate SemVer.';
      return { output: '', error: msg };
    }
  },
};

export default tool;
