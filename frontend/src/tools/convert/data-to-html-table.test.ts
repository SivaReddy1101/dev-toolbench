import { describe, it, expect } from 'vitest';
import tool from './data-to-html-table';
import { getDefaultOptions } from '../types';

describe('data-to-html-table', () => {
  it('converts JSON array to an HTML table and escapes HTML characters', () => {
    const input = JSON.stringify([{ name: '<script>Alice</script>', role: 'Admin' }]);
    const res = tool.run(input, getDefaultOptions(tool));
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('<table>');
    expect(res.output).toContain('<th>name</th>');
    expect(res.output).toContain('<td>&lt;script&gt;Alice&lt;/script&gt;</td>');
  });

  it('converts CSV and XML to an HTML table', () => {
    const csvRes = tool.run('a,b\n1,2', getDefaultOptions(tool));
    expect(csvRes.error).toBeUndefined();
    expect(csvRes.output).toContain('<th>a</th>');
    expect(csvRes.output).toContain('<td>2</td>');

    const xmlRes = tool.run('<rows><row><x>10</x></row></rows>', getDefaultOptions(tool));
    expect(xmlRes.error).toBeUndefined();
    expect(xmlRes.output).toContain('<th>x</th>');
    expect(xmlRes.output).toContain('<td>10</td>');
  });

  it('returns an error for invalid JSON or empty input', () => {
    const empty = tool.run('  ', getDefaultOptions(tool));
    expect(empty.error).toBeDefined();

    const badJson = tool.run('[invalid', {
      ...getDefaultOptions(tool),
      format: 'json',
    });
    expect(badJson.error).toBeDefined();
  });
});
