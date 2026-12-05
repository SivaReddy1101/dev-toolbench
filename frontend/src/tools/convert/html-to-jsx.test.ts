import { describe, it, expect } from 'vitest';
import tool from './html-to-jsx';
import { getDefaultOptions } from '../types';

describe('html-to-jsx', () => {
  it('converts class, for, style objects, comments, and void tags to JSX', () => {
    const input =
      '<!-- Header --><div class="box" style="background-color: #fff; font-size: 14px"><label for="name">Name</label><input type="text"><br></div>';
    const res = tool.run(input, getDefaultOptions(tool));
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('{/* Header */}');
    expect(res.output).toContain('className="box"');
    expect(res.output).toContain("style={{ backgroundColor: '#fff', fontSize: '14px' }}");
    expect(res.output).toContain('htmlFor="name"');
    expect(res.output).toContain('<input type="text" />');
    expect(res.output).toContain('<br />');
  });

  it('wraps output in a fragment when wrapFragment is enabled', () => {
    const res = tool.run('<p>One</p><p>Two</p>', {
      ...getDefaultOptions(tool),
      wrapFragment: true,
    });
    expect(res.error).toBeUndefined();
    expect(res.output).toBe('<>\n<p>One</p><p>Two</p>\n</>');
  });

  it('returns an error for empty input', () => {
    const res = tool.run('   ', getDefaultOptions(tool));
    expect(res.error).toBeDefined();
    expect(res.output).toBe('');
  });
});
