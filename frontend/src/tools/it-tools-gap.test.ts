/**
 * Tests for the tools added to close the it-tools.tech gap.
 */
import { describe, expect, it } from 'vitest';
import { parseIpv4, ipv4ToString } from './network/ipv4-converter';
import { rangeToCidrs } from './network/ipv4-range';
import { decodeSafelink } from './network/safelink-decoder';
import { numeronym } from './text/numeronym';
import { normalizeEmail } from './text/email-normalizer';
import { obfuscate } from './text/string-obfuscator';
import { checkIban } from './datetime/iban-validator';
import { evaluate } from './datetime/math-evaluator';
import { stats } from './datetime/benchmark-stats';
import { EXAMPLES } from '../data/troubleshooting-examples';
import { COMMANDS } from '../data/troubleshooting-commands';

describe('network helpers', () => {
  it('converts IPv4 between forms', () => {
    expect(parseIpv4('192.168.1.1')).toBe(3232235777);
    expect(parseIpv4('0x08080808')).toBe(0x08080808);
    expect(ipv4ToString(3232235777)).toBe('192.168.1.1');
    expect(parseIpv4('300.1.1.1')).toBeNull();
  });
  it('turns a range into minimal CIDR blocks', () => {
    const start = parseIpv4('10.0.0.0')!;
    expect(rangeToCidrs(start, parseIpv4('10.0.0.255')!)).toEqual(['10.0.0.0/24']);
    expect(rangeToCidrs(start, parseIpv4('10.0.0.2')!)).toEqual(['10.0.0.0/31', '10.0.0.2/32']);
  });
  it('unwraps an Outlook Safe Link', () => {
    const target = 'https://example.com/a?b=1';
    expect(decodeSafelink(`https://eur01.safelinks.protection.outlook.com/?url=${encodeURIComponent(target)}&data=x`)).toBe(target);
    expect(decodeSafelink('not a url')).toBeNull();
  });
});

describe('text helpers', () => {
  it('makes numeronyms', () => {
    expect(numeronym('internationalization')).toBe('i18n');
    expect(numeronym('kubernetes')).toBe('k8s');
  });
  it('normalises Gmail addresses', () => {
    expect(normalizeEmail('John.Doe+news@Gmail.com', { plus: true, dots: true, lower: true })).toBe('johndoe@gmail.com');
    expect(normalizeEmail('nope', { plus: true, dots: true, lower: true })).toBeNull();
  });
  it('masks the middle of a secret', () => {
    expect(obfuscate('sk_live_1234567890', 4, 4, '*', true)).toBe('sk_l**********7890');
  });
});

describe('number helpers', () => {
  it('validates IBANs', () => {
    expect(checkIban('GB82 WEST 1234 5698 7654 32').valid).toBe(true);
    expect(checkIban('GB82 WEST 1234 5698 7654 33').valid).toBe(false);
  });
  it('evaluates expressions safely', () => {
    expect(evaluate('2 + 3 * 4')).toBe(14);
    expect(evaluate('sqrt(16) + x', { x: 1 })).toBe(5);
    expect(() => evaluate('alert(1)')).toThrow();
  });
  it('computes benchmark statistics', () => {
    const s = stats('a', [1, 2, 3, 4, 100]);
    expect(s.median).toBe(3);
    expect(s.mean).toBe(22);
    expect(s.min).toBe(1);
  });
});

describe('troubleshooting examples', () => {
  it('has at least one Windows and one Linux example for every command', () => {
    for (const c of COMMANDS) {
      const ex = EXAMPLES[c.id] ?? [];
      expect(ex.some((x) => x.os === 'windows'), c.id).toBe(true);
      expect(ex.some((x) => x.os === 'linux'), c.id).toBe(true);
    }
  });
});
