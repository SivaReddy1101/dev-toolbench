import { describe, it, expect } from 'vitest';
import tool from './html-markdown';
import { getDefaultOptions } from '../types';

describe('html-markdown', () => {
  it('converts HTML to Markdown', () => {
    const res = tool.run('<h1>Title</h1><p>Hello <strong>world</strong></p>', getDefaultOptions(tool));
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('# Title');
    expect(res.output).toContain('Hello **world**');
  });

  it('converts Markdown to HTML', () => {
    const res = tool.run('# Title\n\nHello **world**', {
      ...getDefaultOptions(tool),
      mode: 'md-to-html',
    });
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('<h1>Title</h1>');
    expect(res.output).toContain('<strong>world</strong>');
  });

  it('returns an error on empty input', () => {
    const res = tool.run('   ', getDefaultOptions(tool));
    expect(res.error).toBeDefined();
    expect(res.output).toBe('');
  });
});
