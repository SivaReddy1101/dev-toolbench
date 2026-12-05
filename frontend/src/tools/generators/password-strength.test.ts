import { describe, expect, it } from 'vitest';
import passwordStrengthTool from './password-strength';

describe('password-strength', () => {
  it('flags common weak passwords with warnings', async () => {
    const result = await passwordStrengthTool.run('password123', {});

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('Rating: Very Weak');
    expect(result.output).toContain('Matches a very common password.');
  });

  it('rates long high-entropy passwords as Very Strong', async () => {
    const result = await passwordStrengthTool.run('K9#vP2$mQx7!Lz4@nR8&wT5^', {});

    expect(result.error).toBeUndefined();
    expect(result.output).toContain('Rating: Very Strong');
    expect(result.output).toContain('Uppercase (A-Z)');
    expect(result.output).toContain('Lowercase (a-z)');
    expect(result.output).toContain('Digits (0-9)');
    expect(result.output).toContain('Symbols');
  });

  it('returns empty output for empty input', async () => {
    const result = await passwordStrengthTool.run('', {});

    expect(result.error).toBeUndefined();
    expect(result.output).toBe('');
  });
});
