import { describe, expect, it } from 'vitest';
import promptGeneratorTool from './prompt-generator';

describe('prompt-generator', () => {
  it('generates structured XML-tagged Role/Task/Constraints/Output-Format prompt', async () => {
    const result = await promptGeneratorTool.run('', {
      role: 'TypeScript Architect',
      task: 'Design a plugin registry.',
      constraints: 'Avoid external runtime dependencies.',
      outputFormat: 'json',
      style: 'xml',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('<role>\nYou are a TypeScript Architect.\n</role>');
    expect(result.output).toContain('<task>\nDesign a plugin registry.\n</task>');
    expect(result.output).toContain('<constraints>\nAvoid external runtime dependencies.\n</constraints>');
    expect(result.output).toContain('<output_format>');
    expect(result.output).toContain('valid JSON');
  });

  it('returns an error when both role and task are empty', async () => {
    const result = await promptGeneratorTool.run('', {
      role: '   ',
      task: '',
      constraints: 'Be brief.',
      outputFormat: 'markdown',
      style: 'markdown',
    });

    expect(result.output).toBe('');
    expect(result.error).toContain('Role or a Task');
  });
});
