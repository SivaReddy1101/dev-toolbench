import { describe, it, expect } from 'vitest';
import tool from './xml-csv';
import { getDefaultOptions } from '../types';

describe('xml-csv', () => {
  it('converts XML rows to CSV', () => {
    const input =
      '<rows><row><name>Alice</name><age>30</age></row><row><name>Bob</name><age>25</age></row></rows>';
    const res = tool.run(input, getDefaultOptions(tool));
    expect(res.error).toBeUndefined();
    expect(res.output).toBe('name,age\nAlice,30\nBob,25');
  });

  it('converts CSV to XML', () => {
    const input = 'name,age\nAlice,30\nBob,25';
    const res = tool.run(input, {
      ...getDefaultOptions(tool),
      mode: 'csv-to-xml',
    });
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('<rows>');
    expect(res.output).toContain('<row>');
    expect(res.output).toContain('<name>Alice</name>');
  });

  it('returns an error for invalid XML or header-only CSV', () => {
    const badXml = tool.run('<rows><row></rows>', getDefaultOptions(tool));
    expect(badXml.error).toBeDefined();

    const headerOnly = tool.run('name,age', {
      ...getDefaultOptions(tool),
      mode: 'csv-to-xml',
    });
    expect(headerOnly.error).toBeDefined();
  });
});
