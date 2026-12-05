import { describe, it, expect } from 'vitest';
import tool from './json-xml';
import { getDefaultOptions } from '../types';

describe('json-xml', () => {
  it('converts JSON with attributes to XML', () => {
    const input = JSON.stringify({ user: { '@_id': '42', name: 'Alice' } });
    const res = tool.run(input, getDefaultOptions(tool));
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('<user id="42">');
    expect(res.output).toContain('<name>Alice</name>');
  });

  it('converts XML to JSON with custom attribute prefix', () => {
    const input = '<user id="42"><name>Alice</name></user>';
    const res = tool.run(input, {
      ...getDefaultOptions(tool),
      mode: 'xml-to-json',
      attributeNamePrefix: '$',
    });
    expect(res.error).toBeUndefined();
    expect(JSON.parse(res.output)).toEqual({
      user: { $id: '42', name: 'Alice' },
    });
  });

  it('returns an error for invalid XML or invalid JSON', () => {
    const badJson = tool.run('{bad json', getDefaultOptions(tool));
    expect(badJson.error).toBeDefined();
    expect(badJson.output).toBe('');

    const badXml = tool.run('<unclosed>', {
      ...getDefaultOptions(tool),
      mode: 'xml-to-json',
    });
    expect(badXml.error).toBeDefined();
    expect(badXml.output).toBe('');
  });
});
