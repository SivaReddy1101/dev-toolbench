import { describe, expect, it } from 'vitest';
import regexExplainerTool from './regex-explainer';

describe('regex-explainer', () => {
  it('explains anchors, groups, character classes, quantifiers, and flags', async () => {
    const result = await regexExplainerTool.run('/^(?<user>[a-z0-9_]{3,16})$/i', {
      flags: '',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('Anchor: start of string');
    expect(result.output).toContain("Start named capturing group #1 ('user')");
    expect(result.output).toContain('Any single character in [a-z0-9_], repeated between 3 and 16 times');
    expect(result.output).toContain('Anchor: end of string');
    expect(result.output).toContain('Case-insensitive');
  });

  it('explains lookarounds and shorthand classes', async () => {
    const result = await regexExplainerTool.run('(?=.*\\d)\\w+', { flags: '' });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('Start positive lookahead');
    expect(result.output).toContain('Any digit (0–9)');
    expect(result.output).toContain('Any word character');
  });

  it('returns an error on invalid regex syntax', async () => {
    const result = await regexExplainerTool.run('/([a-z/', { flags: '' });

    expect(result.output).toBe('');
    expect(result.error).toMatch(/^Invalid regular expression:/);
  });
});
