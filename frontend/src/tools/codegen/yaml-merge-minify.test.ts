import { describe, expect, it } from 'vitest';
import yamlMergeMinifyTool from './yaml-merge-minify';

describe('yaml-merge-minify', () => {
  it('merges multiple YAML documents', async () => {
    const yamlInput = `
name: service
server:
  port: 3000
  host: 0.0.0.0
---
server:
  port: 8080
env: production
`;
    const result = await yamlMergeMinifyTool.run(yamlInput, {
      mode: 'merge',
      arrayStrategy: 'replace',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('name: service');
    expect(result.output).toContain('port: 8080');
    expect(result.output).toContain('host: 0.0.0.0');
    expect(result.output).toContain('env: production');
  });

  it('produces a diff summary between two YAML documents', async () => {
    const yamlInput = `
a: 1
b: old
---
a: 1
b: new
c: added
`;
    const result = await yamlMergeMinifyTool.run(yamlInput, {
      mode: 'diff',
      arrayStrategy: 'replace',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('1 added, 0 removed, 1 changed, 1 unchanged');
    expect(result.output).toContain('+ c: "added"');
    expect(result.output).toContain('~ b: "old" -> "new"');
  });

  it('minifies YAML into compact flow style', async () => {
    const result = await yamlMergeMinifyTool.run('a: 1\nb:\n  - x\n  - y', {
      mode: 'minify',
      arrayStrategy: 'replace',
    });

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('{ a: 1, b: [ x, y ] }');
  });

  it('returns an error on invalid YAML', async () => {
    const result = await yamlMergeMinifyTool.run('a: [unclosed', {
      mode: 'merge',
      arrayStrategy: 'replace',
    });

    expect(result.output).toBe('');
    expect(result.error).toMatch(/YAML syntax error/);
  });
});
