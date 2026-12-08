import { describe, it, expect } from 'vitest';
import tool, { displayWidth } from './text-to-ascii-table';
import { getDefaultOptions, type ToolOptionValues } from '../types';

const run = async (input: string, options: ToolOptionValues = {}) =>
  (await tool.run(input, { ...getDefaultOptions(tool), ...options })).output.split('\n');

describe('text-to-ascii-table', () => {
  it('draws an ASCII table from quoted CSV', async () => {
    expect(await run('Hex,Format\n4d 5a,"Program (.exe, .dll)"')).toEqual([
      '+-------+----------------------+',
      '| Hex   | Format               |',
      '+-------+----------------------+',
      '| 4d 5a | Program (.exe, .dll) |',
      '+-------+----------------------+',
    ]);
  });

  it('auto-detects tabs, pipes and aligned spaces', async () => {
    const expected = await run('a b,c\n1,2');
    expect(await run('a b\tc\n1\t2')).toEqual(expected);
    expect(await run('| a b | c |\n|-----|---|\n| 1 | 2 |')).toEqual(expected);
    expect(await run('a b    c\n1      2')).toEqual(expected);
    expect(await run(expected.join('\n'))).toEqual(expected);
  });

  it('right-aligns numbers and honours per-column letters', async () => {
    expect(await run('item,qty\nfig,5\nplum,1200', { style: 'compact', padding: 1 })).toEqual([
      'item   qty', '----  ----', 'fig      5', 'plum  1200',
    ]);
    expect((await run('item,qty\nfig,5', { style: 'unicode', columnAlign: 'r,l' }))[3]).toBe('│  fig │ 5   │');
  });

  it('writes Markdown with alignment markers', async () => {
    expect(await run('a,n\nx|y,2', { style: 'markdown' })).toEqual([
      '| a    |   n |', '|------|----:|', '| x\\|y |   2 |',
    ]);
  });

  it('works without a header and with multi-line cells', async () => {
    expect(await run('"x\ny",z', { header: false, padding: 0 })).toEqual([
      '+-+-+', '|x|z|', '|y| |', '+-+-+',
    ]);
  });

  it('counts wide characters as two columns', async () => {
    expect(displayWidth('漢字')).toBe(4);
    expect(displayWidth('✅')).toBe(2);
    expect(displayWidth('é')).toBe(1);
    expect((await run('a\n漢字')).slice(1, 4)).toEqual(['| a    |', '+------+', '| 漢字 |']);
  });
});
