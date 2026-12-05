import { describe, expect, it } from 'vitest';
import { parseCards, parseCommands, parseFields, parseList, parsePair, parseTable } from './result-view';

describe('result views', () => {
  it('reads label/value pairs in their usual shapes', () => {
    expect(parsePair('HEX:  #3B82F6')).toEqual({ label: 'HEX', value: '#3B82F6' });
    expect(parsePair('Readable      1 day')).toEqual({ label: 'Readable', value: '1 day' });
    expect(parsePair('18% of 2500               = 450')).toEqual({ label: '18% of 2500', value: '450' });
    expect(parsePair('Link: https://example.com/a')).toEqual({ label: 'Link', value: 'https://example.com/a' });
    expect(parsePair('https://example.com')).toBeNull();
    expect(parsePair('------------')).toBeNull();
    expect(parsePair('AA Normal Text (>= 4.5:1):  FAIL')).toEqual({ label: 'AA Normal Text (>= 4.5:1)', value: 'FAIL' });
  });

  it('fields with sections and notes', () => {
    const s = parseFields('=== Token Counts ===\nOpenAI:  9\n\n--- Colour 2 ---\nHEX:  #FFF\nWarnings:\n- too short');
    expect(s.map((x) => x.title)).toEqual(['Token Counts', 'Colour 2', 'Warnings']);
    expect(s[1].fields).toEqual([{ label: 'HEX', value: '#FFF' }]);
    expect(s[2].notes).toEqual(['- too short']);
  });

  it('cards from blank-line separated blocks, with ✓/✗ tone', () => {
    const c = parseCards('✓ 00:00:0C:12:34:56\n  Vendor   Cisco\n  OUI      00:00:0C\n\n✗ zz\n  Problem: bad');
    expect(c).toHaveLength(2);
    expect(c[0]).toMatchObject({ title: '00:00:0C:12:34:56', tone: 'success', fields: [{ label: 'Vendor', value: 'Cisco' }, { label: 'OUI', value: '00:00:0C' }] });
    expect(c[1].tone).toBe('danger');
  });

  it('tables with a rule line, intro fields and notes', () => {
    const t = parseTable('Workload: 10 req\n\nModel      $/1M In   Total\n-------------------------\nGPT-4o       $2.50   $45.00\nClaude Opus  $15.00  $270\n\nPrices change often.')!;
    expect(t.intro[0].fields[0]).toEqual({ label: 'Workload', value: '10 req' });
    expect(t.columns).toEqual(['Model', '$/1M In', 'Total']);
    expect(t.rows).toEqual([
      ['GPT-4o', '$2.50', '$45.00'],
      ['Claude Opus', '$15.00', '$270'],
    ]);
    expect(t.notes).toEqual(['Prices change often.']);
  });

  it('tables without a rule line or with given columns', () => {
    const t = parseTable('Original       Protanopia\n#e74c3c        #786d39\n#2ecc71        #ccbb6a')!;
    expect(t.columns).toEqual(['Original', 'Protanopia']);
    expect(t.rows[1]).toEqual(['#2ecc71', '#ccbb6a']);
    const g = parseTable('  1. paste      1   50.0%\n  2. text       1   50.0%', ['#', 'Word', 'Count', 'Share']);
    expect(g?.rows[0]).toEqual(['1. paste', '1', '50.0%', '']);
  });

  it('lists and command sheets', () => {
    expect(parseList(' a \n\n b')).toEqual(['a', 'b']);
    const c = parseCommands('# Undo\ngit reset --soft HEAD~1   # Undo the last commit\ngit reflog');
    expect(c).toEqual([{ title: 'Undo', commands: [{ command: 'git reset --soft HEAD~1', description: 'Undo the last commit' }, { command: 'git reflog', description: '' }] }]);
  });
});
