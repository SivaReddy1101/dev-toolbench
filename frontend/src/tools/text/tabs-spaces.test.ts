import { describe, expect, it } from 'vitest';
import tabsSpacesTool from './tabs-spaces';

describe('tabs-spaces', () => {
  it('converts tabs to spaces and spaces to tabs', async () => {
    const toSpaces = await tabsSpacesTool.run('\tconst x = 1;', {
      direction: 'tabs-to-spaces',
      size: 4,
    });
    expect(toSpaces.error).toBeUndefined();
    expect(toSpaces.output).toBe('    const x = 1;');

    const toTabs = await tabsSpacesTool.run('    const x = 1;', {
      direction: 'spaces-to-tabs',
      size: 4,
    });
    expect(toTabs.error).toBeUndefined();
    expect(toTabs.output).toBe('\tconst x = 1;');
  });

  it('returns an error for invalid tab size', async () => {
    const result = await tabsSpacesTool.run('\thello', {
      direction: 'tabs-to-spaces',
      size: 0,
    });

    expect(result.output).toBe('');
    expect(result.error).toMatch(/between 1 and 16/);
  });
});
