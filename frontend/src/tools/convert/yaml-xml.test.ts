import { describe, it, expect } from 'vitest';
import tool from './yaml-xml';
import { getDefaultOptions } from '../types';

describe('yaml-xml', () => {
  it('converts YAML to XML', () => {
    const res = tool.run('user:\n  name: Alice\n  age: 30', getDefaultOptions(tool));
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('<user>');
    expect(res.output).toContain('<name>Alice</name>');
    expect(res.output).toContain('<age>30</age>');
  });

  it('converts XML to YAML', () => {
    const res = tool.run('<user id="1"><name>Alice</name></user>', {
      ...getDefaultOptions(tool),
      mode: 'xml-to-yaml',
    });
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('user:');
    expect(res.output).toContain('name: Alice');
  });

  it('returns an error for invalid XML or invalid YAML', () => {
    const badYaml = tool.run('a: [1, 2', getDefaultOptions(tool));
    expect(badYaml.error).toBeDefined();

    const badXml = tool.run('<user><name>Alice</user>', {
      ...getDefaultOptions(tool),
      mode: 'xml-to-yaml',
    });
    expect(badXml.error).toBeDefined();
  });
});
