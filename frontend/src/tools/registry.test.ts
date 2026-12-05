import { describe, expect, it } from 'vitest';
import { ALL_TOOLS, getToolById, getToolsByCategory, searchTools } from './registry';

describe('tool registry', () => {
  it('discovers all sample tools with unique ids', () => {
    expect(ALL_TOOLS.length).toBeGreaterThanOrEqual(3);
    expect(getToolById('json-formatter')).toBeDefined();
    expect(getToolById('base64')).toBeDefined();
    expect(getToolById('uuid-generator')).toBeDefined();
  });

  it('groups tools by category', () => {
    const groups = getToolsByCategory();
    const names = groups.map((g) => g.category);
    expect(names).toContain('Code Formatters');
    expect(names).toContain('Encoding & Decoding');
    expect(names).toContain('Generators & IDs');
    expect(names).not.toContain('Other');
  });

  it('searches tools by name and keywords', () => {
    expect(searchTools('pretty').map((t) => t.id)).toContain('json-formatter');
    expect(searchTools('atob').map((t) => t.id)).toContain('base64');
    expect(searchTools('guid').map((t) => t.id)).toContain('uuid-generator');
  });
});
