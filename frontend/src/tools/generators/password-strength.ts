import type { TextToolDefinition, ToolOptionValues } from '../types';

const COMMON_PASSWORDS = new Set([
  '123456',
  '12345678',
  '123456789',
  '1234567890',
  'password',
  'password1',
  'password123',
  'qwerty',
  'qwerty123',
  'abc123',
  'admin',
  'admin123',
  'letmein',
  'welcome',
  'monkey',
  'dragon',
  'iloveyou',
  'passw0rd',
  'sunshine',
  'princess',
  'football',
  'baseball',
  'root',
  'toor',
  'guest',
]);

const SEQUENCES = [
  'abcdefghijklmnopqrstuvwxyz',
  '01234567890',
  'qwertyuiop',
  'asdfghjkl',
  'zxcvbnm',
];

function hasSequentialRun(lower: string): boolean {
  for (const seq of SEQUENCES) {
    const rev = seq.split('').reverse().join('');
    for (let i = 0; i <= seq.length - 4; i++) {
      const sub = seq.slice(i, i + 4);
      if (lower.includes(sub)) return true;
    }
    for (let i = 0; i <= rev.length - 4; i++) {
      const sub = rev.slice(i, i + 4);
      if (lower.includes(sub)) return true;
    }
  }
  return false;
}

function formatCrackTime(seconds: number): string {
  if (seconds < 1) return 'Instant (< 1 second)';
  if (seconds < 60) return `${Math.round(seconds)} second(s)`;
  const minutes = seconds / 60;
  if (minutes < 60) return `${Math.round(minutes)} minute(s)`;
  const hours = minutes / 60;
  if (hours < 24) return `${Math.round(hours)} hour(s)`;
  const days = hours / 24;
  if (days < 365) return `${Math.round(days)} day(s)`;
  const years = days / 365.25;
  if (years < 1000) return `${Math.round(years)} year(s)`;
  if (years < 1e6) return `${(years / 1000).toFixed(1)} thousand years`;
  if (years < 1e9) return `${(years / 1e6).toFixed(1)} million years`;
  return 'Billions of years';
}

function getStrengthRating(effectiveBits: number): string {
  if (effectiveBits < 28) return 'Very Weak';
  if (effectiveBits < 45) return 'Weak';
  if (effectiveBits < 65) return 'Fair';
  if (effectiveBits < 85) return 'Strong';
  return 'Very Strong';
}

const passwordStrengthTool: TextToolDefinition = {
  id: 'password-strength',
  name: 'Password Strength Checker',
  category: 'Passwords, Tokens & Auth',
  description: 'Analyse password entropy, character classes, common patterns, and estimated crack time offline.',
  keywords: ['How Strong Is My Password?', 'password strength analyser', 'password', 'strength', 'entropy', 'security', 'crack', 'audit'],
  kind: 'text',
  resultView: { kind: 'fields' },
  inputMode: 'line',
  allowSwap: false,
  inputLabel: 'Password',
  outputLabel: 'Strength Analysis',
  inputPlaceholder: 'Enter a password to analyse (runs 100% locally)...',
  outputPlaceholder: 'Strength report will appear here...',
  options: [],
  run(input: string, _options: ToolOptionValues) {
    try {
      if (input.length === 0) {
        return { output: '' };
      }

      const hasLower = /[a-z]/.test(input);
      const hasUpper = /[A-Z]/.test(input);
      const hasDigits = /[0-9]/.test(input);
      const hasSymbols = /[^a-zA-Z0-9\s]/.test(input);
      const hasSpaces = /\s/.test(input);

      let poolSize = 0;
      if (hasLower) poolSize += 26;
      if (hasUpper) poolSize += 26;
      if (hasDigits) poolSize += 10;
      if (hasSymbols) poolSize += 32;
      if (hasSpaces) poolSize += 1;
      if (poolSize === 0) poolSize = 26;

      const rawEntropy = input.length * Math.log2(poolSize);
      const warnings: string[] = [];
      let penaltyBits = 0;

      const lower = input.toLowerCase();
      if (COMMON_PASSWORDS.has(lower)) {
        warnings.push('Matches a very common password.');
        penaltyBits += rawEntropy * 0.85;
      }

      if (/(.)\1{2,}/.test(input)) {
        warnings.push('Contains 3 or more repeated characters in a row.');
        penaltyBits += 12;
      }

      if (hasSequentialRun(lower)) {
        warnings.push('Contains a sequential or keyboard pattern (e.g. "1234", "abcd", "qwer").');
        penaltyBits += 15;
      }

      if (/^(19|20)\d{2}$/.test(input) || /(19|20)\d{2}/.test(input)) {
        warnings.push('Contains a year-like number (19xx/20xx).');
        penaltyBits += 8;
      }

      if (input.length < 8) {
        warnings.push('Shorter than 8 characters.');
      } else if (input.length < 12) {
        warnings.push('Consider using at least 12 characters.');
      }

      const uniqueChars = new Set(input).size;
      if (uniqueChars < Math.min(4, input.length)) {
        warnings.push('Very few unique characters.');
        penaltyBits += 10;
      }

      const effectiveBits = Math.max(0, Math.round((rawEntropy - penaltyBits) * 10) / 10);
      const rating = getStrengthRating(effectiveBits);

      // Offline fast GPU attack estimate: 10^10 guesses/sec, average 50% of keyspace
      const guessesPerSecond = 1e10;
      const estimatedSeconds = Math.pow(2, Math.max(0, effectiveBits - 1)) / guessesPerSecond;
      const crackTime = formatCrackTime(estimatedSeconds);

      const classes = [
        hasLower ? 'Lowercase (a-z)' : null,
        hasUpper ? 'Uppercase (A-Z)' : null,
        hasDigits ? 'Digits (0-9)' : null,
        hasSymbols ? 'Symbols' : null,
        hasSpaces ? 'Whitespace' : null,
      ].filter((c): c is string => c !== null);

      const lines = [
        `Rating: ${rating}`,
        `Length: ${input.length} characters (${uniqueChars} unique)`,
        `Character Classes: ${classes.join(', ') || 'None'} (pool: ${poolSize})`,
        `Raw Entropy: ${rawEntropy.toFixed(1)} bits`,
        `Effective Entropy: ${effectiveBits.toFixed(1)} bits`,
        `Estimated Crack Time (offline 10B/s): ${crackTime}`,
        '',
        'Warnings:',
        ...(warnings.length > 0 ? warnings.map((w) => `- ${w}`) : ['- None detected']),
      ];

      return {
        output: lines.join('\n'),
        info: `${rating} • ${effectiveBits.toFixed(1)} bits`,
      };
    } catch (err) {
      return {
        output: '',
        error: err instanceof Error ? err.message : 'Failed to analyse password.',
      };
    }
  },
};

export default passwordStrengthTool;
