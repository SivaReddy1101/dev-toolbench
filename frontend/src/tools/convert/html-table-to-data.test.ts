import { describe, it, expect } from 'vitest';
import tool from './html-table-to-data';
import { getDefaultOptions } from '../types';

const sampleTable = `
<table>
  <thead>
    <tr><th>name</th><th>role</th></tr>
  </thead>
  <tbody>
    <tr><td>Alice &amp; Bob</td><td>Admin</td></tr>
    <tr><td>Charlie</td><td>User</td></tr>
  </tbody>
</table>
`;

describe('html-table-to-data', () => {
  it('converts HTML table to JSON', () => {
    const res = tool.run(sampleTable, getDefaultOptions(tool));
    expect(res.error).toBeUndefined();
    expect(JSON.parse(res.output)).toEqual([
      { name: 'Alice & Bob', role: 'Admin' },
      { name: 'Charlie', role: 'User' },
    ]);
  });

  it('converts HTML table to CSV and XML', () => {
    const csvRes = tool.run(sampleTable, {
      ...getDefaultOptions(tool),
      outputFormat: 'csv',
    });
    expect(csvRes.error).toBeUndefined();
    expect(csvRes.output).toBe('name,role\nAlice & Bob,Admin\nCharlie,User');

    const xmlRes = tool.run(sampleTable, {
      ...getDefaultOptions(tool),
      outputFormat: 'xml',
    });
    expect(xmlRes.error).toBeUndefined();
    expect(xmlRes.output).toContain('<rows>');
    expect(xmlRes.output).toContain('<name>Alice &amp; Bob</name>');
  });

  it('returns an error when no table rows are present', () => {
    const res = tool.run('<div>No table here</div>', getDefaultOptions(tool));
    expect(res.error).toBeDefined();
    expect(res.output).toBe('');
  });
});
