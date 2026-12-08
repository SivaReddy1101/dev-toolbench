import { describe, expect, it } from 'vitest';
import { getDefaultOptions } from '../types';
import chmodCalculator from './chmod-calculator';

describe('chmod-calculator', () => {
  it('converts octal 755 to symbolic rwxr-xr-x and chmod command', async () => {
    const res = await chmodCalculator.run('755', getDefaultOptions(chmodCalculator));
    expect(res.error).toBeUndefined();
    expect(res.output).toContain('Octal:    755');
    expect(res.output).toContain('Symbolic: rwxr-xr-x');
    expect(res.output).toContain('chmod 755 script.sh');
  });

  it('converts symbolic rw-r--r-- to octal 644 and rejects invalid input', async () => {
    const symRes = await chmodCalculator.run('rw-r--r--', getDefaultOptions(chmodCalculator));
    expect(symRes.error).toBeUndefined();
    expect(symRes.output).toContain('Octal:    644');

    const badRes = await chmodCalculator.run('999', getDefaultOptions(chmodCalculator));
    expect(badRes.error).toBeTruthy();
    expect(badRes.output).toBe('');
  });

  it('shows the leading special digit in symbolic form and the breakdown', async () => {
    const opts = getDefaultOptions(chmodCalculator);
    const suid = await chmodCalculator.run('4755', opts);
    expect(suid.output).toContain('Symbolic: rwsr-xr-x');
    expect(suid.output).toContain('setuid');

    const tmp = await chmodCalculator.run('1777', opts);
    expect(tmp.output).toContain('Symbolic: rwxrwxrwt');

    const zero = await chmodCalculator.run('0644', opts);
    expect(zero.output).toContain('Octal:    644');
    expect(zero.output).not.toContain('Special');

    const back = await chmodCalculator.run('rwsr-sr-T', opts);
    expect(back.error).toBeUndefined();
    expect(back.output).toContain('Octal:    7754');
  });
});
